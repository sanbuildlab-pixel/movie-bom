'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { MovieWithDetails } from '@/types/movie';
import { formatNumber, formatOpenDate, isNewRelease } from '@/lib/format';

interface Props {
  movie: MovieWithDetails | null;
  onClose: () => void;
  isSearchResult?: boolean;
}

export default function MovieDetailModal({ movie, onClose, isSearchResult }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLParagraphElement>(null);
  const [plotExpanded, setPlotExpanded] = useState(false);
  const [isPlotLong, setIsPlotLong] = useState(false);

  useEffect(() => {
    if (movie) {
      setPlotExpanded(false);
      setIsPlotLong(false);
    }
  }, [movie]);

  // 줄거리가 3줄 초과인지 DOM 기준으로 판단 (RAF로 렌더 후 측정)
  useEffect(() => {
    if (!movie?.detail?.plot) return;
    const raf = requestAnimationFrame(() => {
      if (plotRef.current) {
        setIsPlotLong(plotRef.current.scrollHeight > plotRef.current.clientHeight + 1);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [movie?.detail?.plot]);

  useEffect(() => {
    if (!movie) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [movie]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!movie) return null;

  const d = movie.detail;
  const genres = d?.genre ? d.genre.split(',').map((g) => g.trim()).filter(Boolean) : [];
  const title = movie.movieNm;

  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' 공식 예고편')}`;
  const cgvUrl     = `https://www.cgv.co.kr/search/?query=${encodeURIComponent(title)}`;
  const lotteUrl   = `https://www.lottecinema.co.kr/NLCHS/Search?searchText=${encodeURIComponent(title)}`;
  const megaUrl    = `https://www.megabox.co.kr/search?query=${encodeURIComponent(title)}`;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-slide-up">

        {/* ── 상단: 포스터(좌) + 정보(우) ── */}
        <div className="relative flex bg-[#1a1a2e] shrink-0">

          {/* X 닫기 버튼 */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors"
            aria-label="닫기"
          >
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* 왼쪽: 포스터 (140×210, 2:3) — 뱃지 없음 */}
          <div className="relative shrink-0 w-[140px] h-[210px]">
            {d?.poster ? (
              <Image
                src={d.poster}
                alt={title}
                fill
                className="object-cover"
                sizes="140px"
                unoptimized
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-white/5">
                <svg className="w-10 h-10 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                    d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                </svg>
              </div>
            )}
          </div>

          {/* 오른쪽: 제목 + NEW 뱃지 · 영문 · 장르 · 등급 · 런타임 */}
          <div className="flex-1 min-w-0 flex flex-col justify-end px-4 py-4 pr-10">

            {/* 제목 + NEW 뱃지 (제목 오른쪽 inline) */}
            <div className="flex items-start gap-2">
              <h2 className="text-lg font-bold text-white leading-snug flex-1 min-w-0 line-clamp-2">
                {title}
              </h2>
              {isNewRelease(movie.openDt) && (
                <span className="shrink-0 mt-0.5 text-[10px] font-bold text-white bg-[#3182F6] px-1.5 py-0.5 rounded-full leading-none">
                  NEW
                </span>
              )}
            </div>

            {d?.titleEng && (
              <p className="text-xs text-white/50 mt-1 truncate">{d.titleEng}</p>
            )}
            {genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {genres.map((g) => (
                  <span key={g} className="text-[11px] font-medium text-[#7eb3f8] bg-white/10 px-2 py-0.5 rounded-full">
                    {g}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 mt-2.5">
              {d?.rating && (
                <span className="text-[11px] text-white/60 bg-white/10 px-2 py-0.5 rounded-md">{d.rating}</span>
              )}
              {d?.runtime && (
                <span className="text-[11px] text-white/60 bg-white/10 px-2 py-0.5 rounded-md">{d.runtime}분</span>
              )}
            </div>
          </div>
        </div>

        {/* ── 하단 스크롤 영역 ── */}
        <div className="overflow-y-auto flex-1 bg-white">

          {/* 줄거리 — 장르/등급 태그 바로 아래, 통계 카드 위에 배치. 없으면 섹션 숨김 */}
          {d?.plot && (
            <div className="px-4 pt-4 pb-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">줄거리</h3>
              <p
                ref={plotRef}
                className={`text-sm text-gray-500 leading-relaxed ${plotExpanded ? '' : 'line-clamp-3'}`}
              >
                {d.plot}
              </p>
              {isPlotLong && (
                <button
                  onClick={() => setPlotExpanded((v) => !v)}
                  className="mt-1.5 text-xs font-semibold text-[#3182F6] hover:text-[#1a5fc2] transition-colors"
                >
                  {plotExpanded ? '접기 ▲' : '더보기 ▼'}
                </button>
              )}
            </div>
          )}

          {/* 통계 카드 — 검색 결과에서는 박스오피스 데이터 없음 */}
          {!isSearchResult && (
            <div className="grid grid-cols-3 gap-3 px-4 pt-4 pb-3">
              <StatCard label="주간 관객" value={`${formatNumber(movie.audiCnt)}명`} />
              <StatCard label="점유율"   value={`${movie.salesShare}%`} />
              <StatCard label="누적 관객" value={`${formatNumber(movie.audiAcc)}명`} />
            </div>
          )}

          {/* 정보 목록 — 아이콘 없이 미니멀 */}
          <div className={`mx-4 mb-4 bg-gray-50 rounded-2xl divide-y divide-gray-100 overflow-hidden ${isSearchResult && !d?.plot ? 'mt-4' : ''}`}>
            {(movie.openDt && movie.openDt !== '00000000') && (
              <InfoRow label="개봉일" value={formatOpenDate(movie.openDt)} />
            )}
            {d?.nation   && <InfoRow label="국가"    value={d.nation} />}
            {d?.prodYear && <InfoRow label="제작연도" value={`${d.prodYear}년`} />}
            {d?.director && <InfoRow label="감독"    value={d.director} />}
            {d?.cast     && <InfoRow label="출연"    value={d.cast} />}
            {!isSearchResult && <InfoRow label="상영 스크린" value={`${formatNumber(movie.scrnCnt)}개`} />}
            {!isSearchResult && <InfoRow label="상영 횟수"  value={`${formatNumber(movie.showCnt)}회`} />}
          </div>

          {/* 예고편 + 예매 버튼 영역 */}
          <div className="px-4 pb-5">

            {/* 예고편: 텍스트 링크 스타일 */}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-gray-400 hover:text-gray-600 transition-colors mb-3"
            >
              <svg className="w-3.5 h-3.5 text-[#FF0000] shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
              <span className="text-xs">예고편 보기</span>
            </a>

            {/* 예매 버튼 3개 — outline 스타일 */}
            <div className="grid grid-cols-3 gap-2">
              <BookingButton href={cgvUrl}   label="CGV"       border="border-[#E30613] text-[#E30613] hover:bg-[#E30613]" />
              <BookingButton href={lotteUrl} label="롯데시네마" border="border-[#E4002B] text-[#E4002B] hover:bg-[#E4002B]" />
              <BookingButton href={megaUrl}  label="메가박스"   border="border-[#352876] text-[#352876] hover:bg-[#352876]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 서브 컴포넌트 ── */

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-xl px-3 py-2.5 text-center">
      <p className="text-[11px] text-gray-400 font-medium">{label}</p>
      <p className="text-sm font-bold text-gray-800 mt-0.5">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 gap-4">
      <span className="text-sm text-[#888] shrink-0 whitespace-nowrap">{label}</span>
      <span className="text-sm font-medium text-gray-700 text-right break-keep">{value}</span>
    </div>
  );
}

function BookingButton({ href, label, border }: { href: string; label: string; border: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center py-2 rounded-xl border text-xs font-semibold transition-colors hover:text-white ${border}`}
    >
      {label}
    </a>
  );
}
