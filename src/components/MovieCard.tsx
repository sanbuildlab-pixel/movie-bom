'use client';

import Image from 'next/image';
import { MovieWithDetails } from '@/types/movie';
import RankBadge from './RankBadge';
import { formatNumber, formatOpenDate, rankChange, isNewRelease } from '@/lib/format';

interface Props {
  movie: MovieWithDetails;
  onClick: () => void;
  loading?: boolean;
}

export default function MovieCard({ movie, onClick, loading }: Props) {
  const change = rankChange(movie.rankInten);
  const hasPoster = !!movie.detail?.poster;

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 px-5 py-4 bg-white hover:bg-gray-50 active:bg-gray-100 transition-colors duration-150 rounded-2xl group text-left"
    >
      {/* Rank */}
      <div className="shrink-0 w-10 flex flex-col items-center">
        <RankBadge rank={movie.rank} />
        {movie.rankOldAndNew === 'OLD' && (
          <span className={`text-[11px] font-medium mt-1 ${change.color}`}>{change.label}</span>
        )}
      </div>

      {/* Poster — 2:3 세로형 고정 (w=48px, h=72px) */}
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

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-[15px] font-semibold text-gray-900 truncate leading-tight">
                {movie.movieNm}
              </p>
              {isNewRelease(movie.openDt) && (
                <span className="shrink-0 text-[10px] font-bold text-white bg-[#3182F6] px-1.5 py-0.5 rounded-full leading-none">
                  NEW
                </span>
              )}
            </div>
            {movie.detail?.genre && (
              <p className="text-xs text-gray-400 mt-0.5 truncate">{movie.detail.genre}</p>
            )}
            <p className="text-xs text-gray-400 mt-0.5">개봉 {formatOpenDate(movie.openDt)}</p>
          </div>
          <svg className="w-4 h-4 text-gray-300 shrink-0 mt-0.5 group-hover:text-gray-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>

        <div className="flex items-center gap-3 mt-2">
          <span className="text-xs text-gray-500">
            <span className="font-medium text-gray-700">{formatNumber(movie.audiCnt)}</span>명
          </span>
          <span className="text-xs text-gray-300">|</span>
          <span className="text-xs text-gray-500">
            점유율 <span className="font-medium text-gray-700">{movie.salesShare}%</span>
          </span>
        </div>
      </div>
    </button>
  );
}
