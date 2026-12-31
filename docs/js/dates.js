// Calendar-date helpers. Dates are local calendar days held as Date at local midnight;
// stored values are 'YYYY-MM-DD' strings and times are 'HH:MM'.
export const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
// Weeks run Monday to Sunday.
export const weekStart = d => addDays(d, -((d.getDay() + 6) % 7));
export const weekEnd = d => addDays(weekStart(d), 6);
export const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
export const daysBetween = (a, b) => Math.round((b - a) / 864e5);
export const md = d => `${d.getMonth() + 1}/${d.getDate()}(${DOW[d.getDay()]})`;
export const mdLong = d => `${d.getMonth() + 1}월 ${d.getDate()}일(${DOW[d.getDay()]})`;
export const okDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const okTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const newId = (p = 't') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export function ddayText(dateStr) {
  const diff = daysBetween(today(), parse(dateStr));
  return { diff, text: diff > 0 ? `D-${diff}` : diff === 0 ? 'D-DAY' : `D+${-diff}` };
}
