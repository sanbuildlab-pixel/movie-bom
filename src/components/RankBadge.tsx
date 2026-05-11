'use client';

interface Props {
  rank: string;
}

const TOP3_COLORS = [
  'bg-[#3182F6] text-white',
  'bg-[#4D9FF5] text-white',
  'bg-[#74B8F7] text-white',
];

export default function RankBadge({ rank }: Props) {
  const n = parseInt(rank);
  const colorClass = n <= 3 ? TOP3_COLORS[n - 1] : 'bg-gray-100 text-gray-500';

  return (
    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${colorClass}`}>
      {rank}
    </span>
  );
}
