import Header from '@/components/Header';
import MainContent from '@/components/MainContent';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F2F4F6]">
      <Header />
      <main>
        <MainContent />
      </main>
    </div>
  );
}
