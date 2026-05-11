export interface BoxOfficeItem {
  rnum: string;
  rank: string;
  rankInten: string;
  rankOldAndNew: 'NEW' | 'OLD';
  movieCd: string;
  movieNm: string;
  openDt: string;
  salesAmt: string;
  salesShare: string;
  salesInten: string;
  salesChange: string;
  salesAcc: string;
  audiCnt: string;
  audiInten: string;
  audiChange: string;
  audiAcc: string;
  scrnCnt: string;
  showCnt: string;
}

export interface KMDBMovieRaw {
  DOCID: string;
  title: string;
  titleEng: string;
  prodYear: string;
  directors: { director: { directorNm: string; directorEnNm: string }[] };
  actors: { actor: { actorNm: string; actorEnNm: string }[] };
  nation: string;
  company: string;
  genre: string;
  runtime: string;
  rating: string;
  plot: string; // 구형 flat string (fallback용)
  plots?: { plot?: { plotLang: string; plotText: string }[] }; // KMDB 실제 구조
  posters: string;
  stills: string;
  openYear: string;
}

export interface MovieDetail {
  DOCID: string;
  poster: string;
  still: string;
  genre: string;
  plot: string;
  director: string;
  cast: string;
  runtime: string;
  rating: string;
  nation: string;
  prodYear: string;
  titleEng: string;
}

export interface MovieWithDetails extends BoxOfficeItem {
  detail?: MovieDetail;
}

export interface SearchMovieResult {
  DOCID: string;
  title: string;
  titleEng: string;
  prodYear: string;
  poster: string;
  genre: string;
  plot: string;
  director: string;
  cast: string;
  runtime: string;
  rating: string;
  nation: string;
}
