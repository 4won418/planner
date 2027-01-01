// Checks a list of products before it is saved. All or nothing, so a wrong row is fixed and sent again.
export const SUPPLEMENTS_OK = ['비타민D', '오메가3', '유산균', '마그네슘', '철분', '엽산', '칼슘', '비타민B', '비타민B12', '비타민C', '루테인', '종합비타민', '아연', '코엔자임Q10'];
const HOSTS = ['link.coupang.com', 'www.coupang.com'];
const text = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const whole = (v, max) => v == null || (Number.isInteger(v) && v > 0 && v <= max);
const shopUrl = v => { try { const u = new URL(v); return v.length <= 1000 && u.protocol === 'https:' && HOSTS.includes(u.host) && !u.username && !u.password; } catch { return false; } };
const picture = v => { try { const u = new URL(v); return v.length <= 1000 && u.protocol === 'https:' && /^([a-z0-9-]+\.)+(coupangcdn|coupang)\.com$/.test(u.host) && !u.username && !u.password; } catch { return false; } };
const realDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

export function checkPicks(body, today) {
  if (!Array.isArray(body) || !body.length || body.length > 50) return { rows: [], errors: ['제품 목록은 1~50개 배열이어야 합니다.'] };
  const errors = [], seen = new Set();
  const rows = body.map((r, i) => {
    const wrong = !r || typeof r !== 'object' ? '항목이 객체가 아님'
      : !SUPPLEMENTS_OK.includes(r.supplement) ? `supplement는 다음 중 하나: ${SUPPLEMENTS_OK.join(', ')}`
      : !['가성비', '효능'].includes(r.type) ? 'type은 가성비 또는 효능'
      : seen.has(r.supplement + r.type) ? '같은 supplement와 type이 두 번 있음'
      : !text(r.product, 100) ? 'product는 1~100자'
      : r.reason != null && r.reason !== '' && !text(r.reason, 80) ? 'reason은 80자까지'
      : !whole(r.price, 10000000) ? 'price는 원 단위 정수'
      : !whole(r.count, 10000) ? 'count는 전체 개수 정수'
      : !shopUrl(r.url) ? 'url은 https://link.coupang.com 또는 https://www.coupang.com 주소'
      : r.image != null && r.image !== '' && !picture(r.image) ? 'image는 쿠팡 이미지 주소(https://….coupangcdn.com/…)'
      : !realDate(r.checked_at) || r.checked_at > today ? 'checked_at은 오늘까지의 YYYY-MM-DD' : '';
    if (wrong) { errors.push(`${i + 1}번째: ${wrong}`); return null; }
    seen.add(r.supplement + r.type);
    return { supplement: r.supplement, type: r.type, product: r.product.trim(), reason: (r.reason ?? '').trim(), price: r.price ?? null, count: r.count ?? null, url: r.url, image: r.image || null, checked_at: r.checked_at };
  });
  return { rows: errors.length ? [] : rows, errors };
}
