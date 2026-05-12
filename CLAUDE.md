# 한국 박스오피스 앱 — 프로젝트 문서

## 앱 개요

KOBIS 공식 주간 박스오피스 TOP 10을 보여주고,
KMDB에서 포스터·줄거리·출연진 등 상세정보를 가져오는 한국 영화 정보 서비스.
토스 스타일의 깔끔한 모바일 퍼스트 UI.

---

## 기술 스택

| 항목 | 내용 |
|------|------|
| 프레임워크 | Next.js 16.2.4 (App Router) |
| 언어 | TypeScript |
| 스타일 | Tailwind CSS v4 (`@import "tailwindcss"`) |
| 패키지 매니저 | npm |
| 외부 API | KOBIS 오픈API, KMDb 오픈API, 한국문화정보원 미디어콘텐츠 촬영지 API |
| 이미지 | Next.js `<Image>` (unoptimized, 외부 도메인 허용) |
| 번들러 | Turbopack (기본값, Windows에서 간헐적 충돌 있음 → 아래 참고) |

---

## 환경 변수

`.env.local` 파일에 아래 두 키 필요:

```
NEXT_PUBLIC_KOBIS_API_KEY=...   # 영화진흥위원회 KOBIS 오픈API
NEXT_PUBLIC_KMDB_API_KEY=...    # 한국영화데이터베이스 KMDb 오픈API
FILMING_LOCATION_API_KEY=...    # 한국문화정보원 미디어콘텐츠 영상 촬영지 API (api.odcloud.kr)
```

- KOBIS 발급: https://www.kobis.or.kr → 오픈API 신청
- KMDB 발급: https://www.kmdb.or.kr → API 서비스 신청

> **주의**: 두 키 모두 `NEXT_PUBLIC_` 접두사로 선언되어 있으나,
> 실제 KMDB/KOBIS 호출은 서버 API 라우트(`src/app/api/`)에서만 이루어짐.
> 클라이언트 노출 위험 없음.

---

## 프로젝트 구조

```
src/
├── app/
│   ├── api/
│   │   ├── boxoffice/route.ts          # KOBIS 주간 박스오피스 프록시 (targetDt 파라미터 지원)
│   │   ├── movie-detail/route.ts       # KMDB 영화 상세정보 프록시 (±90일 날짜 범위 필터)
│   │   ├── search/route.ts             # KMDB 영화 검색 (슬라이딩 윈도우 서브스트링 병렬 검색)
│   │   └── filming-location/route.ts   # 한국문화정보원 촬영지 프록시 (제목 기반 필터, 24h 캐시)
│   ├── globals.css                 # 전역 스타일 + slide-up 애니메이션
│   ├── layout.tsx
│   └── page.tsx                    # 메인 페이지 (Header + BoxOfficeList)
├── components/
│   ├── Header.tsx                  # 헤더 + 검색 오버레이 (돋보기 버튼 → 검색창)
│   ├── WeekPicker.tsx              # 주차 선택 드롭다운 (최근 8주)
│   ├── BoxOfficeList.tsx           # 박스오피스 목록 + 비동기 로딩 + 주차 전환
│   ├── MovieCard.tsx               # 순위 카드 (포스터 2:3, 관객수, 점유율, NEW 뱃지)
│   ├── MovieDetailModal.tsx        # 상세 바텀시트 모달 (영화정보 탭 + 촬영지 탭)
│   ├── NewReleases.tsx             # 이번 주 개봉작 수평 스크롤 섹션 (rankOldAndNew=NEW 필터)
│   └── RankBadge.tsx               # TOP3 강조 배지 (금·은·동)
├── lib/
│   ├── api.ts                      # fetch 헬퍼 (fetchBoxOffice, fetchMovieDetail)
│   └── format.ts                   # 포맷 유틸
│       ├── formatNumber            # 숫자 → 한국식 천단위
│       ├── formatDate              # YYYYMMDD → YYYY.MM.DD
│       ├── formatOpenDate          # YYYYMMDD or YYYY-MM-DD → "2026년 4월 15일"
│       ├── formatWeekRange         # targetDt → "2026.04.14 ~ 2026.04.20"
│       ├── isNewRelease            # openDt 기준 7일 이내 개봉 여부 판단
│       ├── getWeekOptions          # 최근 8주 WeekOption[] 생성
│       ├── rankChange              # 순위 변동 ▲▼ 표시
│       └── stripKmdbTags           # !HS !HE 등 KMDB 내부 태그 제거
└── types/
    └── movie.ts                    # BoxOfficeItem, KMDBMovieRaw, MovieDetail,
                                    # MovieWithDetails, SearchMovieResult 타입
```

---

## 완료된 기능

### 데이터 & API
- [x] KOBIS 주간 박스오피스 TOP 10 fetch (서버사이드 프록시, 1시간 캐시)
- [x] `targetDt` 파라미터 지원 — 원하는 주차(일요일 YYYYMMDD) 데이터 조회
- [x] KMDB 영화 상세정보 fetch (포스터·줄거리·감독·출연·장르·등급·런타임, 24시간 캐시)
- [x] KMDB 검색 정확도 개선 — 개봉일 기준 **±90일 날짜 범위 필터** 적용
- [x] KMDB 줄거리 추출 — `plots.plot[]` 배열에서 **한국어 → 영어 → 첫 항목 → flat string** 순 fallback
- [x] 10개 영화 병렬 fetch (`Promise.all`), 개별 포스터 스켈레톤 로딩
- [x] KMDB 내부 태그 (`!HS`, `!HE` 등) 필터링 (`stripKmdbTags`)
- [x] 날짜 정규화 (YYYYMMDD / YYYY-MM-DD 양쪽 대응)

### 검색
- [x] 헤더 우측 돋보기 버튼 → 전체화면 검색 오버레이
- [x] 350ms 디바운스 + KMDB 실시간 영화 검색
- [x] **슬라이딩 윈도우 서브스트링 검색** — 입력어를 2·3글자 부분 문자열로 분해해 최대 8개 병렬 쿼리
- [x] DOCID 기준 중복 제거 + 최신 제작연도순 정렬
- [x] 검색 결과 클릭 시 상세 모달 표시 (`isSearchResult` 모드 — 박스오피스 통계 숨김)

### UI — 목록 화면
- [x] 토스 스타일 헤더 + 히어로 카드
- [x] 순위 카드: 포스터(2:3 비율, 48×72px), 순위 뱃지(TOP3 금·은·동), 순위 변동(▲▼)
- [x] **NEW 뱃지** — `openDt` 기준 오늘로부터 **7일 이내** 개봉 시 표시 (제목 옆 인라인)
- [x] **주차 선택 드롭다운** (`WeekPicker`) — 최근 8주 목록, 선택 시 해당 주 KOBIS 데이터 재조회
- [x] 스켈레톤 로딩 애니메이션 (초기 로드·주차 전환 시)
- [x] 에러 상태 UI + 재시도 버튼
- [x] KOBIS OFFICIAL 집계 기준 라벨

### UI — 상세 모달
- [x] 바텀시트 스타일 (모바일) / 센터 다이얼로그 (sm 이상)
- [x] 상단 네이비 영역: 포스터(140×210px) + 제목·영문제목·NEW뱃지·장르 태그·등급·런타임
- [x] **줄거리** — 장르/등급 바로 아래, 통계 카드 위에 배치
  - RAF 기반 DOM 오버플로 감지 → **실제로 3줄 넘을 때만** "더보기 ▼" 버튼 표시
  - 펼치기 / 접기 ▲ 토글
  - 줄거리 없는 경우 섹션 전체 숨김
- [x] 주간관객 / 점유율 / 누적관객 통계 카드 3개 (검색 결과 모드에서는 숨김)
- [x] 정보 목록: 개봉일·국가·제작연도·감독·출연·상영스크린·상영횟수 (미니멀)
- [x] 예고편 텍스트 링크 (YouTube 검색)
- [x] CGV / 롯데시네마 / 메가박스 outline 예매 버튼
- [x] ESC 키 / 바깥 클릭 닫기, body scroll lock

---

## 알려진 이슈

### 버그
- [ ] **Turbopack Windows 충돌** — `globals.css` PostCSS 처리 시 `0xc0000142` DLL 초기화 실패 (간헐적)
  - **임시 해결**: `.next` 폴더 삭제 후 `npm run dev` 재시작
  - **근본 원인**: Turbopack + `@tailwindcss/postcss` + Windows 조합 버그

- [ ] **부분 검색 정확도 한계** — "슈퍼마리오" 검색 시 "슈퍼 마리오 갤럭시" 미출력 케이스 존재
  - 슬라이딩 윈도우로 "슈퍼", "퍼마" 등 2글자 서브스트링 검색 중이나,
    KMDB 자체 인덱싱 방식에 따라 일부 영화가 누락될 수 있음
  - 추가 개선 방향: 초성 검색, 외래어 변환(슈퍼마리오 → Super Mario) 병행 고려

- [ ] **포스터 없는 영화** — KMDB 포스터 미등록 또는 검색 실패 시 빈 아이콘만 표시
  - Fallback 이미지 또는 제목 텍스트 카드 미구현

### 미완성
- [ ] 주간 / 주말 / 주중 필터 탭 (현재 주간 고정, `weekGb=0/1/2`)
- [ ] 다크 모드
- [ ] SEO 메타태그 / OG 이미지 (`generateMetadata`)
- [ ] PWA / 오프라인 지원

---

## 다음 할 일 (우선순위 순)

1. **앱 배포**
   - Vercel 또는 원하는 플랫폼에 배포
   - 환경 변수(`NEXT_PUBLIC_KOBIS_API_KEY`, `NEXT_PUBLIC_KMDB_API_KEY`) 배포 환경에 등록

2. **포스터 Fallback 이미지**
   - 포스터 없는 영화에 기본 이미지 또는 제목 텍스트 카드 표시

3. **검색 정확도 추가 개선**
   - 영문 제목 병행 검색 (예: "슈퍼마리오" → "Super Mario")
   - 초성 검색 지원 검토

4. **주간/주말/주중 필터 탭**
   - 헤더 아래 탭 UI (`weekGb=0/1/2` 파라미터 전환)

5. **SEO 개선**
   - `generateMetadata` 동적 메타태그
   - OG 이미지 (포스터 활용)

6. **Turbopack 충돌 근본 해결**
   - `@tailwindcss/postcss` 버전 고정 또는 Next.js 패치 업데이트 대기

---

## 개발 서버 실행

```bash
npm run dev
# → http://localhost:3000
```

> **Turbopack 런타임 에러 발생 시**
> ```bash
> rm -rf .next && npm run dev
> ```
