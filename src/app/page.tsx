import BoxOfficeList from '@/components/BoxOfficeList';
import Header from '@/components/Header';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F2F4F6]">
      <Header />

      {/* Main content */}
      <main className="max-w-lg mx-auto pb-10">
        {/* Hero card */}
        <div className="mx-4 mt-4 mb-2 bg-gradient-to-br from-[#3182F6] to-[#1a5fc2] rounded-3xl px-5 py-5 text-white">
          <p className="text-xs font-medium opacity-70 mb-1">KOBIS 공식 집계</p>
          <p className="text-lg font-bold leading-snug">이번 주 극장가는<br />어떤 영화가 1위일까요?</p>
          <p className="text-xs opacity-60 mt-2">영화를 탭하면 상세 정보를 볼 수 있어요</p>
        </div>

        {/* Box office list */}
        <section className="mt-2">
          <BoxOfficeList />
        </section>

        {/* Footer */}
        <footer className="mt-8 px-5 text-center">
          <p className="text-xs text-gray-400">
            데이터 출처: <span className="font-medium">KOBIS</span> · <span className="font-medium">KMDb</span>
          </p>
          <p className="text-xs text-gray-300 mt-1">영화진흥위원회 공식 API 제공</p>
        </footer>
      </main>
    </div>
  );
}
