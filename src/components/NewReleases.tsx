'use client';

import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { MovieWithDetails } from '@/types/movie';
import { fetchBoxOffice, fetchMovieDetail } from '@/lib/api';
import { formatOpenDate } from '@/lib/format';
import MovieDetailModal from './MovieDetailModal';

export default function NewReleases() {
  const [newMovies, setNewMovies] = useState<MovieWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState<MovieWithDetails | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { list } = await fetchBoxOffice();
      // rankOldAndNew === 'NEW' 인 영화만 필터
      const newItems = list.filter((m) => m.rankOldAndNew === 'NEW');
      if (newItems.length === 0) {
        setNewMovies([]);
        return;
      }

      // 일단 포스터 없이 표시
      const initial: MovieWithDetails[] = newItems.map((m) => ({ ...m }));
      setNewMovies(initial);

      // 포스터·상세 정보 병렬 fetch
      await Promise.all(
        newItems.map(async (item) => {
          try {
            const detail = await fetchMovieDetail(item.movieNm, item.openDt);
            setNewMovies((prev) =>
              prev.map((m) =>
                m.movieCd === item.movieCd ? { ...m, detail: detail ?? undefined } : m
              )
            );
          } catch {
            // 상세 fetch 실패 시 포스터 없이 표시
          }
        })
      );
    } catch {
      setNewMovies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // 이번 주 NEW 영화가 없으면 섹션 자체를 숨김
  if (!loading && newMovies.length === 0) return null;

  return (
    <>
      <section className="mt-4 mb-1">
        {/* 섹션 헤더 */}
        <div className="flex items-center gap-2 px-5 mb-3">
          <span className="text-base font-bold text-gray-800">🎬 이번 주 개봉작</span>
          {!loading && (
            <span className="text-xs font-semibold text-white bg-[#3182F6] px-2 py-0.5 rounded-full">
              {newMovies.length}편
            </span>
          )}
        </div>

        {/* 수평 스크롤 카드 */}
        <div className="flex gap-3 px-5 overflow-x-auto pb-2 scrollbar-none">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : newMovies.map((movie) => (
                <NewReleaseCard
                  key={movie.movieCd}
                  movie={movie}
                  onClick={() => setSelectedMovie(movie)}
                />
              ))}
        </div>
      </section>

      <MovieDetailModal
        movie={selectedMovie}
        onClose={() => setSelectedMovie(null)}
        isSearchResult
      />
    </>
  );
}

/* ── 개봉작 카드 ── */
function NewReleaseCard({
  movie,
  onClick,
}: {
  movie: MovieWithDetails;
  onClick: () => void;
}) {
  const poster = movie.detail?.poster;
  const genres = movie.detail?.genre
    ? movie.detail.genre.split(',').map((g) => g.trim()).filter(Boolean).slice(0, 2)
    : [];

  return (
    <button
      onClick={onClick}
      className="shrink-0 w-32 flex flex-col text-left focus:outline-none group"
    >
      {/* 포스터 */}
      <div className="relative w-32 h-48 rounded-2xl overflow-hidden bg-gray-200 shadow-sm group-hover:shadow-md transition-shadow">
        {poster ? (
          <Image
            src={poster}
            alt={movie.movieNm}
            fill
            className="object-cover"
            sizes="128px"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
            <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
          </div>
        )}

        {/* NEW 뱃지 */}
        <span className="absolute top-2 left-2 text-[10px] font-bold text-white bg-[#3182F6] px-1.5 py-0.5 rounded-full leading-none shadow">
          NEW
        </span>
      </div>

      {/* 제목 */}
      <p className="mt-2 text-xs font-bold text-gray-800 line-clamp-1 w-full">
        {movie.movieNm}
      </p>

      {/* 개봉일 */}
      {movie.openDt && movie.openDt !== '00000000' && (
        <p className="text-[10px] text-gray-400 mt-0.5">
          {formatOpenDate(movie.openDt)}
        </p>
      )}

      {/* 장르 태그 */}
      {genres.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {genres.map((g) => (
            <span
              key={g}
              className="text-[9px] font-medium text-[#3182F6] bg-blue-50 px-1.5 py-0.5 rounded-full leading-none"
            >
              {g}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

/* ── 스켈레톤 ── */
function SkeletonCard() {
  return (
    <div className="shrink-0 w-32">
      <div className="w-32 h-48 rounded-2xl bg-gray-200 animate-pulse" />
      <div className="h-3 bg-gray-200 rounded animate-pulse mt-2 w-5/6" />
      <div className="h-2.5 bg-gray-100 rounded animate-pulse mt-1.5 w-2/3" />
    </div>
  );
}
