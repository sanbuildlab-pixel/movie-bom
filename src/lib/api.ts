import { BoxOfficeItem, MovieDetail } from '@/types/movie';

export async function fetchBoxOffice(targetDt?: string): Promise<{ list: BoxOfficeItem[]; targetDt: string }> {
  const params = targetDt ? `?targetDt=${targetDt}` : '';
  const res = await fetch(`/api/boxoffice${params}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? '박스오피스 데이터를 불러오지 못했습니다.');
  }
  return res.json();
}

export async function fetchMovieDetail(
  movieNm: string,
  openDt: string
): Promise<MovieDetail | null> {
  const params = new URLSearchParams({ query: movieNm });
  if (openDt) params.set('openDt', openDt); // 전체 날짜 전달로 ±90일 범위 검색
  const res = await fetch(`/api/movie-detail?${params}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.detail ?? null;
}
