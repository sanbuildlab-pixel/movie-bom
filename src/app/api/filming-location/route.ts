import { NextRequest, NextResponse } from 'next/server';

const BASE_URL =
  'https://api.odcloud.kr/api/15111405/v1/uddi:d8741b9c-f484-4ea8-8f54-bd21ab62de14';

// 전체 영화 촬영지 목록 (서버 메모리 캐시) — 빌드/재시작 시 초기화
let movieCache: FilmingLocationRaw[] | null = null;
let cacheTime = 0;
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24시간

export async function GET(req: NextRequest) {
  const apiKey = process.env.FILMING_LOCATION_API_KEY;
  if (!apiKey || apiKey === '여기에_촬영지API키_입력') {
    return NextResponse.json({ error: '촬영지 API 키가 설정되지 않았습니다.' }, { status: 400 });
  }

  const title = req.nextUrl.searchParams.get('title');
  if (!title) {
    return NextResponse.json({ error: '영화 제목(title)이 필요합니다.' }, { status: 400 });
  }

  try {
    // 캐시 유효하면 재사용
    if (!movieCache || Date.now() - cacheTime > CACHE_TTL_MS) {
      movieCache = await fetchAllMovieLocations(apiKey);
      cacheTime = Date.now();
    }

    // 제목 유사도 매칭 (공백 제거, 소문자 정규화)
    const normalize = (s: string) => s.replace(/\s/g, '').toLowerCase();
    const keyword = normalize(title);

    const filtered = movieCache.filter((item) =>
      normalize(item['제목'] ?? '').includes(keyword) ||
      normalize(keyword).includes(normalize(item['제목'] ?? '').slice(0, 4))
    );

    return NextResponse.json({
      locations: filtered.map(mapLocation),
      total: filtered.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '알 수 없는 오류';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/* ── 영화 타입 전체 fetch (273건 → 3번 요청) ── */
async function fetchAllMovieLocations(apiKey: string): Promise<FilmingLocationRaw[]> {
  const PER_PAGE = 100;

  // 1페이지 먼저 → totalCount 파악
  const first = await fetchPage(apiKey, 1, PER_PAGE);
  const total: number = first.matchCount ?? 0;
  const all: FilmingLocationRaw[] = [...(first.data ?? [])];

  const totalPages = Math.ceil(total / PER_PAGE);

  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        fetchPage(apiKey, i + 2, PER_PAGE).then((r) => r.data ?? [])
      )
    );
    rest.forEach((page) => all.push(...page));
  }

  return all;
}

async function fetchPage(apiKey: string, page: number, perPage: number) {
  const params = new URLSearchParams({
    page: String(page),
    perPage: String(perPage),
    returnType: 'JSON',
    serviceKey: apiKey,
    // cond[미디어타입::EQ]=movie → 영화만 필터 (약 273건)
    'cond[미디어타입::EQ]': 'movie',
  });

  const res = await fetch(`${BASE_URL}?${params}`, {
    next: { revalidate: 86400 }, // Next.js fetch 캐시 24h
  });

  if (!res.ok) throw new Error(`촬영지 API 오류: ${res.status}`);
  return res.json();
}

/* ── Raw 응답 타입 ── */
interface FilmingLocationRaw {
  연번?: number;
  제목?: string;
  장소명?: string;
  장소타입?: string;
  장소설명?: string;
  주소?: string;
  위도?: string;
  경도?: string;
  미디어타입?: string;
  영업시간?: string;
  브레이크타임?: string;
  휴무일?: string;
  전화번호?: string;
  최종작성일?: string;
}

/* ── 정제 함수 ── */
function mapLocation(raw: FilmingLocationRaw) {
  return {
    id: raw.연번 ?? 0,
    title: raw.제목 ?? '',
    placeName: raw.장소명 ?? '',
    placeType: raw.장소타입 ?? '',
    description: raw.장소설명 ?? '',
    address: raw.주소 ?? '',
    lat: raw.위도 ?? '',
    lng: raw.경도 ?? '',
    mediaType: raw.미디어타입 ?? '',
    hours: raw.영업시간 ?? '',
    breakTime: raw.브레이크타임 ?? '',
    closed: raw.휴무일 ?? '',
    phone: raw.전화번호 ?? '',
    updatedAt: raw.최종작성일 ?? '',
  };
}
