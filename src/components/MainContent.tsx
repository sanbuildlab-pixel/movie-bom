'use client';

import { useState } from 'react';
import BoxOfficeList from './BoxOfficeList';
import NewReleases from './NewReleases';
import YearlyBoxOffice from './YearlyBoxOffice';

type Tab = 'weekly' | 'yearly';

export default function MainContent() {
  const [activeTab, setActiveTab] = useState<Tab>('weekly');

  return (
    <div className="max-w-lg mx-auto pb-10">
      {/* Hero card — 주간 탭에서만 표시 */}
      {activeTab === 'weekly' && (
        <div className="mx-4 mt-4 mb-2 bg-gradient-to-br from-[#3182F6] to-[#1a5fc2] rounded-3xl px-5 py-5 text-white">
          <p className="text-xs font-medium opacity-70 mb-1">KOBIS 공식 집계</p>
          <p className="text-lg font-bold leading-snug">
            이번 주 극장가는<br />어떤 영화가 1위일까요?
          </p>
          <p className="text-xs opacity-60 mt-2">영화를 탭하면 상세 정보를 볼 수 있어요</p>
        </div>
      )}

      {/* 역대 탭 hero */}
      {activeTab === 'yearly' && (
        <div className="mx-4 mt-4 mb-2 bg-gradient-to-br from-[#1a1a2e] to-[#2d2d44] rounded-3xl px-5 py-5 text-white">
          <p className="text-xs font-medium opacity-70 mb-1">KOBIS 공식 집계</p>
          <p className="text-lg font-bold leading-snug">
            역대 한국영화<br />누적 관객수 순위
          </p>
          <p className="text-xs opacity-60 mt-2">연도를 선택해 해당 연도 TOP 10을 확인하세요</p>
        </div>
      )}

      {/* ── 탭 바 (sticky, 헤더 h-14 아래에 붙음) ── */}
      <div className="sticky top-14 z-30 bg-[#F2F4F6] pt-2 pb-0 mx-0">
        <div className="mx-4 bg-white rounded-2xl flex p-1 gap-1 shadow-sm">
          <TabButton
            label="주간 TOP 10"
            active={activeTab === 'weekly'}
            onClick={() => setActiveTab('weekly')}
          />
          <TabButton
            label="🏆 역대 순위"
            active={activeTab === 'yearly'}
            onClick={() => setActiveTab('yearly')}
          />
        </div>
      </div>

      {/* ── 콘텐츠 ── */}
      {activeTab === 'weekly' && (
        <>
          <NewReleases />
          <section className="mt-2">
            <BoxOfficeList />
          </section>
        </>
      )}

      {activeTab === 'yearly' && (
        <section className="mt-3">
          <YearlyBoxOffice />
        </section>
      )}

      {/* Footer */}
      <footer className="mt-8 px-5 text-center">
        <p className="text-xs text-gray-400">
          데이터 출처:{' '}
          <span className="font-medium">KOBIS</span> ·{' '}
          <span className="font-medium">KMDb</span> ·{' '}
          <span className="font-medium">한국문화정보원</span>
        </p>
        <p className="text-xs text-gray-300 mt-1">
          영화진흥위원회 · 한국영화데이터베이스 · 문화정보원 공식 API 제공
        </p>
      </footer>
    </div>
  );
}

/* ── 탭 버튼 ── */
function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
        active
          ? 'bg-[#3182F6] text-white shadow-sm'
          : 'text-gray-400 hover:text-gray-600'
      }`}
    >
      {label}
    </button>
  );
}
