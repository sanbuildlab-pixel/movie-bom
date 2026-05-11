import { NextRequest, NextResponse } from 'next/server';

function getLastSunday(): string {
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? 7 : day;
  const lastSunday = new Date(today);
  lastSunday.setDate(today.getDate() - diff);
  return lastSunday.toISOString().slice(0, 10).replace(/-/g, '');
}

export async function GET(req: NextRequest) {
  const apiKey = process.env.NEXT_PUBLIC_KOBIS_API_KEY;
  if (!apiKey || apiKey === '여기에_KOBIS키_입력') {
    return NextResponse.json({ error: 'KOBIS API 키가 설정되지 않았습니다.' }, { status: 400 });
  }

  const param = req.nextUrl.searchParams.get('targetDt');
  const targetDt = param && /^\d{8}$/.test(param) ? param : getLastSunday();
  const url = `http://www.kobis.or.kr/kobisopenapi/webservice/rest/boxoffice/searchWeeklyBoxOfficeList.json?key=${apiKey}&targetDt=${targetDt}&weekGb=0`;

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error(`KOBIS 응답 오류: ${res.status}`);
    const data = await res.json();
    const list = data?.boxOfficeResult?.weeklyBoxOfficeList ?? [];
    return NextResponse.json({ list, targetDt });
  } catch (err) {
    const message = err instanceof Error ? err.message : '알 수 없는 오류';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
