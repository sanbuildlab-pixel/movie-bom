'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { MovieWithDetails, BoxOfficeItem } from '@/types/movie';
import { fetchBoxOffice, fetchMovieDetail } from '@/lib/api';
import { getWeekOptions } from '@/lib/format';
import MovieCard from './MovieCard';
import MovieDetailModal from './MovieDetailModal';
import WeekPicker from './WeekPicker';

export default function BoxOfficeList() {
  const [movies, setMovies] = useState<MovieWithDetails[]>([]);
  const [targetDt, setTargetDt] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<MovieWithDetails | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set());

  const weekOptions = useMemo(() => getWeekOptions(), []);

  const loadDetails = useCallback(async (list: BoxOfficeItem[]) => {
    const initialMovies: MovieWithDetails[] = list.map((m) => ({ ...m }));
    setMovies(initialMovies);

    const pending = new Set(list.map((m) => m.movieCd));
    setLoadingDetails(new Set(pending));

    await Promise.all(
      list.map(async (item) => {
        try {
          const detail = await fetchMovieDetail(item.movieNm, item.openDt);
          setMovies((prev) =>
            prev.map((m) => (m.movieCd === item.movieCd ? { ...m, detail: detail ?? undefined } : m))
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
  }, []);

  const load = useCallback(async (dt?: string) => {
    setStatus('loading');
    setErrorMsg('');
    setMovies([]);
    try {
      const { list, targetDt: serverDt } = await fetchBoxOffice(dt);
      setTargetDt(serverDt);
      await loadDetails(list);
      setStatus('idle');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : '데이터를 불러오지 못했습니다.');
    }
  }, [loadDetails]);

  useEffect(() => { load(); }, [load]);

  const handleWeekChange = useCallback((dt: string) => {
    setTargetDt(dt);
    load(dt);
  }, [load]);

  const handleCardClick = (movie: MovieWithDetails) => {
    setSelectedMovie(movie);
  };

  const handleModalClose = () => setSelectedMovie(null);

  if (status === 'loading' && movies.length === 0) {
    return <LoadingSkeleton />;
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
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
          onClick={() => load()}
          className="mt-2 px-5 py-2.5 bg-[#3182F6] text-white text-sm font-semibold rounded-xl hover:bg-[#1a5fc2] transition-colors"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Week label + picker */}
      {targetDt && (
        <div className="flex items-center justify-between px-5 py-3 mb-1">
          <WeekPicker
            selectedDt={targetDt}
            options={weekOptions}
            onChange={handleWeekChange}
          />
          <span className="text-xs text-[#3182F6] font-medium">KOBIS 공식 집계</span>
        </div>
      )}

      {/* List */}
      <div className="flex flex-col gap-1 px-4">
        {movies.map((movie) => (
          <MovieCard
            key={movie.movieCd}
            movie={movie}
            onClick={() => handleCardClick(movie)}
            loading={loadingDetails.has(movie.movieCd)}
          />
        ))}
      </div>

      {/* Modal */}
      <MovieDetailModal movie={selectedMovie} onClose={handleModalClose} />
    </>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-1 px-4 mt-4">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4 bg-white rounded-2xl">
          <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse shrink-0" />
          <div className="w-12 h-[68px] rounded-lg bg-gray-200 animate-pulse shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
            <div className="h-3 bg-gray-100 rounded animate-pulse w-1/3" />
            <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
