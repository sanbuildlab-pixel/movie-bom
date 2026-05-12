import { NextRequest, NextResponse } from 'next/server';
import { BoxOfficeItem } from '@/types/movie';

const WEEKLY_URL =
  'https://www.kobis.or.kr/kobisopenapi/webservice/rest/boxoffice/searchWeeklyBoxOfficeList.json';

/**
 * 주어진 연도·월의 마지막 일요일(YYYYMMDD) 반환
 * KOBIS targetDt는 해당 주의 일요일 날짜를 사용
 */
function lastSundayOf(year: number, month: number): string {
  // 해당 월의 마지막 날부터 역방향으로 일요일 탐색
  const lastDay = new Date(year, month, 0); // month는 1-indexed, 0 = 전월 마지막
  const dow = lastDay.getDay(); // 0=일, 1=월...
  const diffToSunday = dow === 0 ? 0 : dow; // 일요일까지 빼야 할 일수
  lastDay.setDate(lastDay.getDate() - diffToSunday);
  const yy = lastDay.getFullYear();
  const mm = String(lastDay.getMonth() + 1).padStart(2, '0');
  const dd = String(lastDay.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

async function fetchWeeklyList(apiKey: string, targetDt: string): Promise<BoxOfficeItem[]> {
  const url = `${WEEKLY_URL}?key=${apiKey}&targetDt=${targetDt}&weekGb=0&multiMovieYn=N&repNationCd=K`;
  try {
    const res = await fetch(url, { next: { revalidate: 86400 } }); // 24h 캐시
    if (!res.ok) return [];
    const data = await res.json();
    return data?.boxOfficeResult?.weeklyBoxOfficeList ?? [];
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const apiKey = process.env.NEXT_PUBLIC_KOBIS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'KOBIS API 키가 설정되지 않았습니다.' }, { status: 400 });
  }

  const targetDtParam = req.nextUrl.searchParams.get('targetDt') ?? '2025';
  const year = parseInt(targetDtParam, 10);
  const currentYear = new Date().getFullYear();

  if (isNaN(year) || year < 2004 || year > currentYear) {
    return NextResponse.json({ error: '유효하지 않은 연도입니다.' }, { status: 400 });
  }

  // 분기 말 일요일 4개 (Q1=3월, Q2=6월, Q3=9월, Q4=12월)
  // 현재 연도면 현재 달까지만
  const quarters =
    year < currentYear
      ? [3, 6, 9, 12]
      : [3, 6, 9, 12].filter((m) => m <= new Date().getMonth() + 1);

  if (quarters.length === 0) quarters.push(new Date().getMonth() + 1);

  const targetDates = quarters.map((m) => lastSundayOf(year, m));

  // 4개 주간 박스오피스 병렬 fetch
  const results = await Promise.all(
    targetDates.map((dt) => fetchWeeklyList(apiKey, dt))
  );

  // 전체 영화 합치기 — movieCd 기준 dedup, audiAcc 최대값 유지
  const movieMap = new Map<string, BoxOfficeItem>();

  for (const list of results) {
    for (const item of list) {
      // 해당 연도 개봉 영화만 포함 (openDt 앞 4자리 = 연도)
      const openYear = (item.openDt ?? '').slice(0, 4);
      if (openYear !== String(year)) continue;

      const existing = movieMap.get(item.movieCd);
      if (
        !existing ||
        parseInt(item.audiAcc) > parseInt(existing.audiAcc)
      ) {
        movieMap.set(item.movieCd, {
          ...item,
          rankOldAndNew: 'OLD',
          rankInten: '0',
          openDt: (item.openDt ?? '').replace(/-/g, ''),
        });
      }
    }
  }

  // audiAcc 내림차순 정렬 → top 10
  const sorted = Array.from(movieMap.values())
    .sort((a, b) => parseInt(b.audiAcc) - parseInt(a.audiAcc))
    .slice(0, 10)
    .map((m, i) => ({ ...m, rank: String(i + 1), rnum: String(i + 1) }));

  return NextResponse.json({ list: sorted, year });
}
