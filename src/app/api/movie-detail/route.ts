import { NextRequest, NextResponse } from 'next/server';
import { KMDBMovieRaw, MovieDetail } from '@/types/movie';
import { stripKmdbTags } from '@/lib/format';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query');
  const openDt = searchParams.get('openDt') ?? ''; // YYYYMMDD

  if (!query) {
    return NextResponse.json({ error: 'query 파라미터가 필요합니다.' }, { status: 400 });
  }

  const apiKey = process.env.NEXT_PUBLIC_KMDB_API_KEY;
  if (!apiKey || apiKey === '여기에_KMDB키_입력') {
    return NextResponse.json({ error: 'KMDB API 키가 설정되지 않았습니다.' }, { status: 400 });
  }

  // 개봉일 기준 ±90일 범위로 검색 정확도 향상 (전체 연도 범위보다 훨씬 정밀)
  const dateFilter: Record<string, string> = {};
  if (/^\d{8}$/.test(openDt)) {
    const y = parseInt(openDt.slice(0, 4), 10);
    const m = parseInt(openDt.slice(4, 6), 10) - 1;
    const d = parseInt(openDt.slice(6, 8), 10);
    const base = new Date(y, m, d);
    const from = new Date(base); from.setDate(from.getDate() - 90);
    const to   = new Date(base); to.setDate(to.getDate() + 90);
    const fmt = (dt: Date) =>
      `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`;
    dateFilter.releaseDts = fmt(from);
    dateFilter.releaseDte = fmt(to);
  } else if (openDt.length >= 4) {
    // 연도만 알 때 fallback
    const year = openDt.slice(0, 4);
    dateFilter.releaseDts = `${year}0101`;
    dateFilter.releaseDte = `${year}1231`;
  }

  const params = new URLSearchParams({
    ServiceKey: apiKey,
    collection: 'kmdb_new2',
    detail: 'Y',
    query: query,
    listCount: '5',
    ...dateFilter,
  });

  const url = `https://api.koreafilm.or.kr/openapi-data2/wisenut/search_api/search_json2.jsp?${params}`;

  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) throw new Error(`KMDB 응답 오류: ${res.status}`);
    const data = await res.json();

    const items: KMDBMovieRaw[] = data?.Data?.[0]?.Result ?? [];
    if (items.length === 0) {
      return NextResponse.json({ detail: null });
    }

    const movie = items[0];
    const posters = movie.posters ? movie.posters.split('|').filter(Boolean) : [];
    const stills = movie.stills ? movie.stills.split('|').filter(Boolean) : [];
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
    const plot = stripKmdbTags(rawPlot);

    const detail: MovieDetail = {
      DOCID: movie.DOCID,
      poster: posters[0] ?? '',
      still: stills[0] ?? '',
      genre: stripKmdbTags(movie.genre ?? ''),
      plot,
      director: directors.join(', '),
      cast: actors.join(', '),
      runtime: movie.runtime ?? '',
      rating: stripKmdbTags(movie.rating ?? ''),
      nation: stripKmdbTags(movie.nation ?? ''),
      prodYear: movie.prodYear ?? '',
      titleEng: stripKmdbTags(movie.titleEng ?? ''),
    };

    return NextResponse.json({ detail });
  } catch (err) {
    const message = err instanceof Error ? err.message : '알 수 없는 오류';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
