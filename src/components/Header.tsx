'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { SearchMovieResult, MovieWithDetails } from '@/types/movie';
import MovieDetailModal from './MovieDetailModal';

export default function Header() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchMovieResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<MovieWithDetails | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openSearch = () => setIsSearchOpen(true);

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    setQuery('');
    setResults([]);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSearch();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [closeSearch]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?query=${encodeURIComponent(value.trim())}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  };

  const clearQuery = () => {
    setQuery('');
    setResults([]);
    inputRef.current?.focus();
  };

  const handleResultClick = (result: SearchMovieResult) => {
    const movie: MovieWithDetails = {
      rnum: '', rank: '', rankInten: '0', rankOldAndNew: 'OLD',
      movieCd: result.DOCID,
      movieNm: result.title,
      openDt: result.prodYear ? `${result.prodYear}0101` : '',
      salesAmt: '0', salesShare: '0', salesInten: '0', salesChange: '0', salesAcc: '0',
      audiCnt: '0', audiInten: '0', audiChange: '0', audiAcc: '0',
      scrnCnt: '0', showCnt: '0',
      detail: {
        DOCID: result.DOCID,
        poster: result.poster,
        still: '',
        genre: result.genre,
        plot: result.plot,
        director: result.director,
        cast: result.cast,
        runtime: result.runtime,
        rating: result.rating,
        nation: result.nation,
        prodYear: result.prodYear,
        titleEng: result.titleEng,
      },
    };
    setSelectedMovie(movie);
    closeSearch();
  };

  const showResults = searching || results.length > 0 || (query.trim().length > 0 && !searching);

  return (
    <>
      {/* ── 기본 헤더 ── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-lg mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎬</span>
            <h1 className="text-[17px] font-bold text-gray-900">박스오피스</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#3182F6] font-semibold bg-blue-50 px-2.5 py-1 rounded-full">
              주간 TOP 10
            </span>
            <button
              onClick={openSearch}
              aria-label="영화 검색"
              className="w-9 h-9 rounded-full hover:bg-gray-100 active:bg-gray-200 flex items-center justify-center transition-colors"
            >
              <svg className="w-[19px] h-[19px] text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* ── 검색 오버레이 ── */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col">
          {/* 배경 딤 */}
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={closeSearch}
          />

          {/* 검색 패널 */}
          <div className="relative bg-white shadow-xl">
            {/* 검색 입력창 */}
            <div className="max-w-lg mx-auto px-4 h-14 flex items-center gap-3">
              <svg className="w-5 h-5 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="영화 제목을 입력하세요"
                className="flex-1 text-[15px] text-gray-900 placeholder-gray-400 outline-none bg-transparent"
              />
              {query && (
                <button
                  onClick={clearQuery}
                  className="w-5 h-5 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center shrink-0 transition-colors"
                  aria-label="지우기"
                >
                  <svg className="w-3 h-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
              <button
                onClick={closeSearch}
                className="text-sm text-gray-500 hover:text-gray-800 transition-colors shrink-0 pl-1"
              >
                취소
              </button>
            </div>

            {/* 검색 결과 */}
            {showResults && (
              <div className="max-w-lg mx-auto border-t border-gray-100 max-h-[65vh] overflow-y-auto">
                {searching ? (
                  <div className="flex items-center justify-center py-10">
                    <div className="w-5 h-5 border-2 border-gray-200 border-t-[#3182F6] rounded-full animate-spin" />
                  </div>
                ) : results.length > 0 ? (
                  results.map((result) => (
                    <button
                      key={result.DOCID}
                      onClick={() => handleResultClick(result)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors text-left border-b border-gray-50 last:border-0"
                    >
                      {/* 미니 포스터 */}
                      <div className="shrink-0 w-10 h-[60px] rounded-lg overflow-hidden bg-gray-100 relative">
                        {result.poster ? (
                          <Image
                            src={result.poster}
                            alt={result.title}
                            fill
                            className="object-cover"
                            sizes="40px"
                            unoptimized
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* 영화 정보 */}
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold text-gray-900 truncate leading-tight">
                          {result.title}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5 truncate">
                          {[result.prodYear && `${result.prodYear}년`, result.genre]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {result.director && (
                          <p className="text-xs text-gray-400 truncate">감독 {result.director}</p>
                        )}
                      </div>

                      <svg className="w-4 h-4 text-gray-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <svg className="w-9 h-9 mb-2 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <p className="text-sm font-medium">검색 결과가 없어요</p>
                    <p className="text-xs mt-1 opacity-70">다른 제목으로 검색해보세요</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 검색 결과에서 선택한 영화 상세 모달 */}
      <MovieDetailModal
        movie={selectedMovie}
        onClose={() => setSelectedMovie(null)}
        isSearchResult
      />
    </>
  );
}
