export function formatNumber(n: string | number): string {
  return Number(n).toLocaleString('ko-KR');
}

export function formatDate(yyyymmdd: string): string {
  if (!yyyymmdd || yyyymmdd.length < 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}.${yyyymmdd.slice(4, 6)}.${yyyymmdd.slice(6, 8)}`;
}

/**
 * KOBIS openDt("YYYYMMDD" 또는 "YYYY-MM-DD")를 한국어 날짜로 변환합니다.
 * - 일자가 00이면 "2026년 4월"
 * - 일자가 있으면  "2026년 4월 15일"
 */
export function formatOpenDate(dateStr: string): string {
  if (!dateStr) return '';
  const digits = dateStr.replace(/-/g, '').replace(/\s/g, '');
  if (digits.length < 6) return dateStr;
  const year  = digits.slice(0, 4);
  const month = parseInt(digits.slice(4, 6), 10);
  const day   = digits.length >= 8 ? parseInt(digits.slice(6, 8), 10) : 0;
  if (!year || isNaN(month) || month < 1 || month > 12) return dateStr;
  if (day > 0) return `${year}년 ${month}월 ${day}일`;
  return `${year}년 ${month}월`;
}

export function formatWeekRange(targetDt: string): string {
  if (!targetDt || targetDt.length < 8) return '';
  const end = new Date(
    parseInt(targetDt.slice(0, 4)),
    parseInt(targetDt.slice(4, 6)) - 1,
    parseInt(targetDt.slice(6, 8))
  );
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const fmt = (d: Date) =>
    `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  return `${fmt(start)} ~ ${fmt(end)}`;
}

export interface WeekOption {
  targetDt: string; // YYYYMMDD (해당 주 일요일)
  label: string;    // "2026.04.27 ~ 2026.05.03"
  sublabel: string; // "이번 주" | "1주 전" | ...
}

/** 이번 주 포함 최근 8주 옵션을 생성한다 */
export function getWeekOptions(): WeekOption[] {
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? 7 : day;
  const lastSunday = new Date(today);
  lastSunday.setDate(today.getDate() - diff);
  lastSunday.setHours(0, 0, 0, 0);

  const pad = (n: number) => String(n).padStart(2, '0');
  const toYMD = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const toDisplay = (d: Date) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;

  return Array.from({ length: 8 }, (_, i) => {
    const sunday = new Date(lastSunday);
    sunday.setDate(lastSunday.getDate() - i * 7);
    const monday = new Date(sunday);
    monday.setDate(sunday.getDate() - 6);
    return {
      targetDt: toYMD(sunday),
      label: `${toDisplay(monday)} ~ ${toDisplay(sunday)}`,
      sublabel: i === 0 ? '이번 주' : `${i}주 전`,
    };
  });
}

/** openDt(YYYYMMDD)가 오늘 기준 7일 이내 개봉이면 true */
export function isNewRelease(openDt: string): boolean {
  if (!openDt || !/^\d{8}$/.test(openDt) || openDt === '00000000') return false;
  const y = parseInt(openDt.slice(0, 4), 10);
  const m = parseInt(openDt.slice(4, 6), 10) - 1;
  const d = parseInt(openDt.slice(6, 8), 10);
  const releaseDate = new Date(y, m, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((today.getTime() - releaseDate.getTime()) / 86400000);
  return diffDays >= 0 && diffDays <= 7;
}

export function rankChange(inten: string): { label: string; color: string } {
  const n = parseInt(inten);
  if (isNaN(n) || n === 0) return { label: '-', color: 'text-gray-400' };
  if (n > 0) return { label: `▲${n}`, color: 'text-red-500' };
  return { label: `▼${Math.abs(n)}`, color: 'text-blue-500' };
}

/**
 * 숫자(원)를 "X억 X천만원" 형식으로 포맷합니다.
 * 예: 130000000000 → "1,300억원"
 */
export function formatRevenue(value: string | number): string {
  const n = Number(value) || 0;
  const uk = Math.floor(n / 100_000_000);       // 억
  const man = Math.floor((n % 100_000_000) / 10_000); // 만
  if (uk > 0 && man > 0) return `${uk.toLocaleString('ko-KR')}억 ${man.toLocaleString('ko-KR')}만원`;
  if (uk > 0) return `${uk.toLocaleString('ko-KR')}억원`;
  if (man > 0) return `${man.toLocaleString('ko-KR')}만원`;
  return `${formatNumber(value)}원`;
}

/**
 * KMDB API 응답에 포함된 내부 태그 문자열을 제거합니다.
 * 예: !HS, !HE, !HE  등 느낌표로 시작하는 2~4자 대문자 태그
 */
export function stripKmdbTags(text: string): string {
  return text
    .replace(/!H[A-Z]+\s?/g, '')  // !HS, !HE, !HI 등
    .replace(/\s{2,}/g, ' ')       // 연속 공백 정리
    .trim();
}
