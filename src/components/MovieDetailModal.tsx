'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { MovieWithDetails, FilmingLocation } from '@/types/movie';
import { formatNumber, formatOpenDate, isNewRelease } from '@/lib/format';

interface Props {
  movie: MovieWithDetails | null;
  onClose: () => void;
  isSearchResult?: boolean;
}

type Tab = 'info' | 'filming';

export default function MovieDetailModal({ movie, onClose, isSearchResult }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLParagraphElement>(null);
  const [plotExpanded, setPlotExpanded] = useState(false);
  const [isPlotLong, setIsPlotLong] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('info');

  // 촬영지 상태
  const [locations, setLocations] = useState<FilmingLocation[]>([]);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  // 모달 열릴 때 초기화
  useEffect(() => {
    if (movie) {
      setPlotExpanded(false);
      setIsPlotLong(false);
      setActiveTab('info');
      setLocations([]);
      setLocError(null);
    }
  }, [movie]);

  // 줄거리 길이 감지
  useEffect(() => {
    if (!movie?.detail?.plot) return;
    const raf = requestAnimationFrame(() => {
      if (plotRef.current) {
        setIsPlotLong(plotRef.current.scrollHeight > plotRef.current.clientHeight + 1);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [movie?.detail?.plot]);

  // body 스크롤 잠금
  useEffect(() => {
    if (!movie) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [movie]);

  // ESC 키 닫기
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // 촬영지 탭 클릭 시 fetch
  const fetchLocations = useCallback(async (title: string) => {
    setLocLoading(true);
    setLocError(null);
    try {
      const res = await fetch(`/api/filming-location?title=${encodeURIComponent(title)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? '촬영지 데이터를 불러오지 못했습니다.');
      setLocations(data.locations ?? []);
    } catch (err) {
      setLocError(err instanceof Error ? err.message : '오류가 발생했습니다.');
    } finally {
      setLocLoading(false);
    }
  }, []);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === 'filming' && movie && locations.length === 0 && !locLoading && !locError) {
      fetchLocations(movie.movieNm);
    }
  };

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

          {/* 왼쪽: 포스터 */}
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

        {/* ── 탭 바 ── */}
        <div className="flex shrink-0 bg-white border-b border-gray-100">
          <TabButton label="영화 정보" active={activeTab === 'info'} onClick={() => handleTabChange('info')} />
          <TabButton label="📍 촬영지" active={activeTab === 'filming'} onClick={() => handleTabChange('filming')} />
        </div>

        {/* ── 하단 스크롤 영역 ── */}
        <div className="overflow-y-auto flex-1 bg-white">

          {/* ───── 영화 정보 탭 ───── */}
          {activeTab === 'info' && (
            <>
              {/* 줄거리 */}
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

              {/* 통계 카드 */}
              {!isSearchResult && (
                <div className="grid grid-cols-3 gap-3 px-4 pt-4 pb-3">
                  <StatCard label="주간 관객" value={`${formatNumber(movie.audiCnt)}명`} />
                  <StatCard label="점유율"   value={`${movie.salesShare}%`} />
                  <StatCard label="누적 관객" value={`${formatNumber(movie.audiAcc)}명`} />
                </div>
              )}

              {/* 정보 목록 */}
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

              {/* 예고편 + 예매 버튼 */}
              <div className="px-4 pb-5">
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

                <div className="grid grid-cols-3 gap-2">
                  <BookingButton href={cgvUrl}   label="CGV"       border="border-[#E30613] text-[#E30613] hover:bg-[#E30613]" />
                  <BookingButton href={lotteUrl} label="롯데시네마" border="border-[#E4002B] text-[#E4002B] hover:bg-[#E4002B]" />
                  <BookingButton href={megaUrl}  label="메가박스"   border="border-[#352876] text-[#352876] hover:bg-[#352876]" />
                </div>
              </div>
            </>
          )}

          {/* ───── 촬영지 탭 ───── */}
          {activeTab === 'filming' && (
            <div className="p-4">
              {locLoading && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="w-8 h-8 border-2 border-[#3182F6] border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm text-gray-400">촬영지 정보를 불러오는 중...</p>
                </div>
              )}

              {locError && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <p className="text-sm text-red-400">{locError}</p>
                  <button
                    onClick={() => fetchLocations(movie.movieNm)}
                    className="text-xs font-semibold text-[#3182F6] hover:text-[#1a5fc2]"
                  >
                    다시 시도
                  </button>
                </div>
              )}

              {!locLoading && !locError && locations.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <span className="text-3xl">🎬</span>
                  <p className="text-sm text-gray-400 text-center">
                    등록된 촬영지 정보가 없어요.<br />
                    <span className="text-xs text-gray-300">한국문화정보원 데이터 기준</span>
                  </p>
                </div>
              )}

              {!locLoading && !locError && locations.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-400 mb-3">
                    총 <span className="font-semibold text-[#3182F6]">{locations.length}</span>곳의 촬영지가 있어요
                  </p>
                  {locations.map((loc) => (
                    <LocationCard key={loc.id} loc={loc} />
                  ))}
                  <p className="text-[10px] text-gray-300 text-center pt-2">
                    출처: 한국문화정보원 미디어콘텐츠 영상 촬영지 데이터
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── 탭 버튼 ── */
function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-3 text-sm font-semibold transition-colors border-b-2 ${
        active
          ? 'text-[#3182F6] border-[#3182F6]'
          : 'text-gray-400 border-transparent hover:text-gray-600'
      }`}
    >
      {label}
    </button>
  );
}

/* ── 촬영지 카드 ── */
function LocationCard({ loc }: { loc: FilmingLocation }) {
  const mapUrl = loc.lat && loc.lng
    ? `https://map.kakao.com/link/map/${encodeURIComponent(loc.placeName)},${loc.lat},${loc.lng}`
    : `https://map.kakao.com/link/search/${encodeURIComponent(loc.address || loc.placeName)}`;

  return (
    <div className="bg-gray-50 rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-800 truncate">{loc.placeName}</p>
          {loc.placeType && (
            <span className="inline-block text-[10px] font-medium text-[#3182F6] bg-blue-50 px-1.5 py-0.5 rounded-full mt-0.5">
              {loc.placeType}
            </span>
          )}
        </div>
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-[#3182F6] bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-xl transition-colors"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          지도
        </a>
      </div>

      {loc.address && (
        <p className="text-xs text-gray-500 mb-2 flex items-start gap-1">
          <span className="shrink-0 mt-0.5">📌</span>
          {loc.address}
        </p>
      )}

      {loc.description && (
        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">{loc.description}</p>
      )}

      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2.5">
        {loc.hours && (
          <span className="text-[11px] text-gray-400">🕐 {loc.hours}</span>
        )}
        {loc.closed && (
          <span className="text-[11px] text-gray-400">🚫 휴무: {loc.closed}</span>
        )}
        {loc.phone && (
          <a href={`tel:${loc.phone}`} className="text-[11px] text-[#3182F6]">
            📞 {loc.phone}
          </a>
        )}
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
