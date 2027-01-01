// Common supplements with a usual time of day. A starting point only: every slot can be changed.
// [name, slot, how to take it, other words that match a typed name]
export const SUPPLEMENTS = [
  ['종합비타민', 'morning', '식후', ['멀티비타민']],
  ['유산균', 'morning', '식전, 제품 안내 우선', ['프로바이오틱스']],
  ['비타민B', 'morning', '식후, 늦은 밤은 피하기', ['비콤', '비타민B군', '비타민B컴플렉스']],
  ['비타민C', 'morning', '식후', []],
  ['아연', 'morning', '식후, 철분과 시간 띄우기', []],
  ['비타민D', 'noon', '식후', []],
  ['오메가3', 'noon', '식후', ['오메가', '크릴오일', 'rTG오메가3']],
  ['루테인', 'noon', '식후', ['루테인지아잔틴']],
  ['철분', 'noon', '식간, 칼슘·커피와 2시간 띄우기', []],
  ['칼슘', 'evening', '식후, 철분과 2시간 띄우기', []],
  ['마그네슘', 'night', '속이 불편하면 저녁 식후', []],
];
// Found by typing only.
const MORE = [
  ...['피크노제놀', '코엔자임Q10/코큐텐/CoQ10', '비타민A', '비타민E/토코페롤', '비타민K/비타민K2', '아스타잔틴', '커큐민/강황', '밀크씨슬/실리마린', '감마리놀렌산/달맞이꽃종자유', '쏘팔메토', '보스웰리아',
    '글루코사민', '콘드로이친', 'MSM/엠에스엠', '은행잎추출물/징코', '레시틴', '포스파티딜세린', '폴리코사놀', '레스베라트롤', '퀘르세틴', '프로폴리스', '스피루리나', '클로렐라', '빌베리', '크랜베리',
    '석류', '이소플라본', '회화나무열매추출물', '녹차추출물/카테킨', '가르시니아', '바나바잎추출물', '여주', '크롬', '셀레늄/셀렌', '요오드', '구리', '망간', '칼륨', '홍국', '알로에', '히알루론산', '세라마이드',
    '상어연골', '초록입홍합', '우슬', '양배추/비타민U', '매스틱', '효소', '맥주효모', 'NMN', '알파리포산', '차가버섯', '노니', '흑마늘', '옥타코사놀', '단백질/프로틴', '피토스테롤'].map(n => [n, 'morning', '식후']),
  ...['비타민B1/티아민', '비타민B2/리보플라빈', '비타민B3/나이아신', '비타민B5/판토텐산', '비타민B6/피리독신', '비타민B12/코발라민', '비오틴', '홍삼', '인삼', '로열젤리', '마카'].map(n => [n, 'morning', '식후, 늦은 밤은 피하기']),
  ...['엽산', '콜라겐/피쉬콜라겐/저분자콜라겐', '글루타치온', '아르기닌', '시트룰린', '프리바이오틱스', '포스트바이오틱스', '크레아틴', 'BCAA', '이노시톨', '카르니틴', 'NAC/엔아세틸시스테인'].map(n => [n, 'morning', '제품 안내 우선']),
  ...['차전자피/식이섬유'].map(n => [n, 'morning', '물과 함께 충분히, 다른 약과 시간 띄우기']),
  ...['테아닌', '감태추출물', '락티움', '가바/GABA', '타트체리', '글리신', '트립토판'].map(n => [n, 'night', '제품 안내 우선']),
  // Medicines carry no slot: the label or the pharmacy bag decides.
  ...['타이레놀/아세트아미노펜', '이부프로펜/부루펜', '덱시부프로펜', '나프록센/탁센', '아스피린', '피록시캄', '판콜', '판피린', '콜대원', '테라플루', '지르텍/세티리진', '클라리틴/로라타딘', '알레그라/펙소페나딘', '몬테루카스트/싱귤레어',
    '베아제', '훼스탈', '겔포스', '개비스콘', '우루사', '둘코락스', '인사돌', '이가탄', '아로나민골드', '임팩타민', '비맥스', '벤포벨', '센시아', '피임약', '피나스테리드/프로페시아', '두타스테리드/아보다트', '미녹시딜', '판시딜',
    '멜라토닌', '혈압약', '당뇨약', '고지혈증약', '갑상선약', '위장약', '항생제', '진통제', '감기약', '소화제', '변비약', '비염약', '한약', '공진단', '경옥고', '암로디핀', '로사르탄', '텔미사르탄', '발사르탄', '프로프라놀롤',
    '아토르바스타틴/리피토', '로수바스타틴/크레스토', '피타바스타틴', '에제티미브', '클로피도그렐/플라빅스', '메트포르민', '피오글리타존', '시타글립틴/자누비아', '레보티록신/씬지로이드', '오메프라졸', '에스오메프라졸/넥시움', '란소프라졸', '판토프라졸', '파모티딘', '레바미피드/무코스타', '이소트레티노인/이소티논'].map(n => [n, null, '']),
].map(([n, slot, how]) => { const [name, ...words] = n.split('/'); return [name, slot, how, words]; });

const ALL = [...SUPPLEMENTS, ...MORE], flat = t => t.toLowerCase().replace(/\s/g, '');
const wordsOf = s => [s[0], ...s[3]].map(flat);
// The longest matching word wins, so 비타민B12 is not taken for 비타민B.
export const findSupplement = name => {
  const n = flat(name); let best, len = 0;
  ALL.forEach(s => wordsOf(s).forEach(w => { if (w.length > len && n.includes(w)) { best = s; len = w.length; } }));
  return best;
};

// Typed Hangul is compared key by key, so 핔 on the way to 피크 still matches, and ㅍㅋ finds 피크노제놀.
const LEAD = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const VOWEL = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
const TAIL = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const split = c => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? [c] : [LEAD[Math.floor(n / 588)], VOWEL[Math.floor(n % 588 / 28)], TAIL[n % 28]]; };
const keys = t => [...t].map(c => split(c).join('')).join(''), leads = t => [...t].map(c => split(c)[0]).join('');

// Names that start with the typed text first, then names that hold it further in.
export function searchSupplements(text) {
  const q = flat(text); if (!q) return [];
  const [of, k] = /^[ㄱ-ㅎ]+$/.test(q) ? [leads, q] : [keys, keys(q)];
  const at = s => Math.min(...wordsOf(s).map(w => { const i = [...w].findIndex((_, j) => of(w.slice(j)).startsWith(k)); return i < 0 ? 99 : i; }));
  return ALL.map(s => [at(s), s]).filter(x => x[0] < 99).sort((a, b) => (a[0] > 0) - (b[0] > 0)).map(x => x[1]);
}
