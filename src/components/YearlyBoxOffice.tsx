'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { MovieWithDetails } from '@/types/movie';
import { fetchMovieDetail } from '@/lib/api';
import { formatNumber, formatRevenue, formatOpenDate } from '@/lib/format';
import RankBadge from './RankBadge';
import MovieDetailModal from './MovieDetailModal';

/* ── 연도 범위 ── */
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from(
  { length: CURRENT_YEAR - 2015 + 1 },
  (_, i) => CURRENT_YEAR - i   // 최신 연도부터
);

export default function YearlyBoxOffice() {
  const [year, setYear] = useState(CURRENT_YEAR);
  const [movies, setMovies] = useState<MovieWithDetails[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set());
  const [selectedMovie, setSelectedMovie] = useState<MovieWithDetails | null>(null);

  const load = useCallback(async (targetYear: number) => {
    setStatus('loading');
    setErrorMsg('');
    setMovies([]);

    try {
      const res = await fetch(`/api/yearly-boxoffice?targetDt=${targetYear}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? '데이터를 불러오지 못했습니다.');
      }
      const { list } = await res.json();
      const initial: MovieWithDetails[] = list.map((m: MovieWithDetails) => ({ ...m }));
      setMovies(initial);
      setStatus('idle');

      // 포스터·상세 정보 병렬 fetch
      const pending = new Set<string>(list.map((m: MovieWithDetails) => m.movieCd));
      setLoadingDetails(new Set(pending));

      await Promise.all(
        list.map(async (item: MovieWithDetails) => {
          try {
            const detail = await fetchMovieDetail(item.movieNm, item.openDt);
            setMovies((prev) =>
              prev.map((m) => m.movieCd === item.movieCd ? { ...m, detail: detail ?? undefined } : m)
            );
          } finally {
            setLoadingDetails((prev) => {
              const next = new Set(prev);
              next.delete(item.movieCd);
              return next;
            });
          }
        })
      );
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : '알 수 없는 오류');
    }
  }, []);

  useEffect(() => { load(year); }, [load, year]);

  const handleYearChange = (y: number) => {
    setYear(y);
    load(y);
  };

  /* ── 로딩 스켈레톤 ── */
  if (status === 'loading' && movies.length === 0) {
    return (
      <div className="px-4 py-3">
        <YearSelector year={year} years={YEARS} onChange={handleYearChange} />
        <div className="flex flex-col gap-1 mt-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4 bg-white rounded-2xl">
              <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse shrink-0" />
              <div className="w-12 h-[72px] rounded-lg bg-gray-200 animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
                <div className="h-3 bg-gray-100 rounded animate-pulse w-1/3" />
                <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ── 에러 ── */
  if (status === 'error') {
    return (
      <div className="px-4 py-3">
        <YearSelector year={year} years={YEARS} onChange={handleYearChange} />
        <div className="flex flex-col items-center justify-center py-20 gap-4 mt-4">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
            <svg className="w-7 h-7 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-gray-700 font-semibold">데이터를 불러올 수 없어요</p>
            <p className="text-sm text-gray-400 mt-1">{errorMsg}</p>
          </div>
          <button
            onClick={() => load(year)}
            className="mt-2 px-5 py-2.5 bg-[#3182F6] text-white text-sm font-semibold rounded-xl hover:bg-[#1a5fc2] transition-colors"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="px-4 py-3">
        {/* 연도 선택 + 라벨 */}
        <div className="flex items-center justify-between mb-3">
          <YearSelector year={year} years={YEARS} onChange={handleYearChange} />
          <span className="text-xs text-[#3182F6] font-medium">KOBIS 공식 집계</span>
        </div>

        {/* 집계 기준 안내 */}
        <p className="text-[11px] text-gray-400 mb-3 px-1">
          {year}년 한국영화 TOP 10 · 누적 관객수 기준
        </p>

        {/* 카드 리스트 */}
        <div className="flex flex-col gap-1">
          {movies.map((movie) => (
            <YearlyMovieCard
              key={movie.movieCd}
              movie={movie}
              loading={loadingDetails.has(movie.movieCd)}
              onClick={() => setSelectedMovie(movie)}
            />
          ))}
        </div>

        {movies.length > 0 && (
          <p className="text-[11px] text-gray-300 text-center mt-6">
            출처: 영화진흥위원회(KOBIS) 연간 박스오피스
          </p>
        )}
      </div>

      <MovieDetailModal
        movie={selectedMovie}
        onClose={() => setSelectedMovie(null)}
        isSearchResult
      />
    </>
  );
}

/* ── 연도 선택 드롭다운 ── */
function YearSelector({
  year,
  years,
  onChange,
}: {
  year: number;
  years: number[];
  onChange: (y: number) => void;
}) {
  return (
    <div className="relative inline-flex items-center gap-1.5">
      <span className="text-base font-bold text-gray-800">🏆</span>
      <select
        value={year}
        onChange={(e) => onChange(Number(e.target.value))}
        className="appearance-none bg-transparent text-base font-bold text-gray-800 pr-5 cursor-pointer focus:outline-none"
      >
        {years.map((y) => (
          <option key={y} value={y}>{y}년</option>
        ))}
      </select>
      {/* 드롭다운 화살표 */}
      <svg
        className="pointer-events-none absolute right-0 w-4 h-4 text-gray-400"
        fill="none" viewBox="0 0 24 24" stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

/* ── 연간 영화 카드 ── */
function YearlyMovieCard({
  movie,
  loading,
  onClick,
}: {
  movie: MovieWithDetails;
  loading: boolean;
  onClick: () => void;
}) {
  const hasPoster = !!movie.detail?.poster;

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 px-5 py-4 bg-white hover:bg-gray-50 active:bg-gray-100 transition-colors duration-150 rounded-2xl group text-left"
    >
      {/* 순위 뱃지 */}
      <div className="shrink-0 w-10 flex flex-col items-center">
        <RankBadge rank={movie.rank} />
      </div>

      {/* 포스터 2:3 */}
      <div className="shrink-0 w-12 h-[72px] rounded-lg overflow-hidden bg-gray-100 relative">
        {loading ? (
          <div className="w-full h-full bg-gray-200 animate-pulse" />
        ) : hasPoster ? (
          <Image
            src={movie.detail!.poster}
            alt={movie.movieNm}
            fill
            className="object-cover"
            sizes="48px"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-6 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
          </div>
        )}
      </div>

      {/* 정보 */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-gray-900 truncate leading-tight">
              {movie.movieNm}
            </p>
            {movie.detail?.genre && (
              <p className="text-xs text-gray-400 mt-0.5 truncate">{movie.detail.genre}</p>
            )}
            {movie.openDt && movie.openDt !== '00000000' && (
              <p className="text-xs text-gray-400 mt-0.5">
                개봉 {formatOpenDate(movie.openDt)}
              </p>
            )}
          </div>
          <svg className="w-4 h-4 text-gray-300 shrink-0 mt-0.5 group-hover:text-gray-400 transition-colors"
            fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>

        {/* 누적 관객 + 매출 */}
        <div className="flex items-center gap-3 mt-2">
          <span className="text-xs text-gray-500">
            👥 <span className="font-semibold text-gray-800">{formatNumber(movie.audiAcc)}</span>명
          </span>
          <span className="text-gray-200">|</span>
          <span className="text-xs text-gray-500">
            💰 <span className="font-medium text-gray-700">{formatRevenue(movie.salesAcc)}</span>
          </span>
        </div>
      </div>
    </button>
  );
}
