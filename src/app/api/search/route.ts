import { NextRequest, NextResponse } from 'next/server';
import { KMDBMovieRaw, SearchMovieResult } from '@/types/movie';
import { stripKmdbTags } from '@/lib/format';

/**
 * 검색어에서 2글자·3글자 슬라이딩 윈도우 서브스트링을 생성한다.
 * "슈퍼마" → ["슈퍼마", "슈퍼", "퍼마"]
 * 최대 8개 쿼리로 제한해 API 호출 수를 통제한다.
 */
function generateQueries(query: string): string[] {
  const normalized = query.replace(/\s+/g, ''); // 공백 제거본
  const seen = new Set<string>();
  const add = (s: string) => { if (s.length >= 2) seen.add(s); };

  add(query.trim());   // 원본
  add(normalized);     // 공백 제거

  // 2글자·3글자 슬라이딩 윈도우 (공백 제거본 기준)
  for (let len = 2; len <= 3; len++) {
    for (let i = 0; i <= normalized.length - len; i++) {
      add(normalized.slice(i, i + len));
    }
  }

  return [...seen].slice(0, 8); // 최대 8개 병렬 요청
}

async function fetchKMDB(apiKey: string, query: string): Promise<KMDBMovieRaw[]> {
  const params = new URLSearchParams({
    ServiceKey: apiKey,
    collection: 'kmdb_new2',
    detail: 'Y',
    query,
    listCount: '10',
  });
  const url = `https://api.koreafilm.or.kr/openapi-data2/wisenut/search_api/search_json2.jsp?${params}`;
  try {
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const data = await res.json();
    return data?.Data?.[0]?.Result ?? [];
  } catch {
    return [];
  }
}

function normalizeMovie(movie: KMDBMovieRaw): SearchMovieResult {
  const posters = movie.posters ? movie.posters.split('|').filter(Boolean) : [];
  const directors = movie.directors?.director
    ?.map((d) => stripKmdbTags(d.directorNm))
    .filter(Boolean) ?? [];
  const actors = movie.actors?.actor
    ?.slice(0, 5)
    .map((a) => stripKmdbTags(a.actorNm))
    .filter(Boolean) ?? [];
  const plotArr = movie.plots?.plot ?? [];
  const rawPlot =
    plotArr.find((p) => p.plotLang === '한국어')?.plotText ??
    plotArr.find((p) => p.plotLang === '영어')?.plotText ??
    plotArr[0]?.plotText ??
    (typeof movie.plot === 'string' ? movie.plot : '');

  return {
    DOCID: movie.DOCID,
    title: stripKmdbTags(movie.title ?? ''),
    titleEng: stripKmdbTags(movie.titleEng ?? ''),
    prodYear: movie.prodYear ?? '',
    poster: posters[0] ?? '',
    genre: stripKmdbTags(movie.genre ?? ''),
    plot: stripKmdbTags(rawPlot),
    director: directors.join(', '),
    cast: actors.join(', '),
    runtime: movie.runtime ?? '',
    rating: stripKmdbTags(movie.rating ?? ''),
    nation: stripKmdbTags(movie.nation ?? ''),
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query')?.trim() ?? '';

  if (!query) return NextResponse.json({ results: [] });

  const apiKey = process.env.NEXT_PUBLIC_KMDB_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'KMDB API 키가 없습니다.' }, { status: 400 });
  }

  const queries = generateQueries(query);

  try {
    const allItems = await Promise.all(queries.map((q) => fetchKMDB(apiKey, q)));

    // DOCID 기준 중복 제거
    const seen = new Set<string>();
    const merged: KMDBMovieRaw[] = [];
    for (const items of allItems) {
      for (const item of items) {
        if (item.DOCID && !seen.has(item.DOCID)) {
          seen.add(item.DOCID);
          merged.push(item);
        }
      }
    }

    // 최신 연도순 정렬
    merged.sort((a, b) => parseInt(b.prodYear || '0', 10) - parseInt(a.prodYear || '0', 10));

    return NextResponse.json({ results: merged.map(normalizeMovie) });
  } catch (err) {
    const message = err instanceof Error ? err.message : '알 수 없는 오류';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
