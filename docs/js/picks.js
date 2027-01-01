// 추천 영양제: who gets what, why and how much. Adults only. Shop links live in the supplement_picks table.
// Who and why: the user's guide of 2027-01-01. Amounts: 2025 한국인 영양소 섭취기준. Claims and cautions: 식약처 건강기능식품 wording.
export const AGES = [['19', '19~29세'], ['30', '30~49세'], ['50', '50~64세'], ['65', '65세 이상']];
export const SEXES = [['f', '여성'], ['m', '남성']];

// In order of priority, one list per tier: 필수, 추천, 권장.
const TIERS = ['필수', '추천', '권장'];
const D = ['비타민D', '성인 혈중 비타민D 부족률 43%'], D20 = ['비타민D', '19~29세 혈중 비타민D 부족률 68.7%'];
const CA_F = ['칼슘', '평균 섭취량이 기준의 62%'], CA_M = ['칼슘', '평균 섭취량이 기준의 69%'], FE = ['철분', '평균 섭취량이 기준의 71%'];
const OMEGA = ['오메가3', '생선을 적게 먹을 때'], BVIT = ['비타민B', '술이 잦거나 식사가 불규칙할 때'], LUTEIN = ['루테인', '황반변성 같은 눈 질환이 있을 때'], BIO = ['유산균', '꾸준히 먹는 효과는 근거가 제한적'];
const MG_F = ['마그네슘', '평균 섭취량이 기준의 95%라 부족할 때만'], MG_M = ['마그네슘', '평균 섭취량이 기준의 97%라 부족할 때만'];
const OLD = [[['비타민D', '충분섭취량이 하루 15µg으로 늘어남']], [['칼슘', '뼈 손실 예방, 평균 섭취량이 기준의 62~69%'], ['비타민B12', '나이가 들면 흡수가 줄어듦'], OMEGA], [BIO, LUTEIN]];
const LIST = {
  f19: [[D20], [FE, ['엽산', '평균 섭취량이 기준의 68%'], CA_F], [['비타민C', '평균 섭취량이 기준의 70%'], BIO]],
  f30: [[D], [FE, CA_F], [OMEGA, MG_F]],
  f50: [[D, ['칼슘', '폐경 뒤 뼈 손실, 평균 섭취량이 기준의 62%']], [OMEGA, MG_F], [BVIT, LUTEIN]],
  m19: [[D20], [['비타민C', '평균 섭취량이 기준의 73%'], CA_M], [MG_M, BVIT, BIO]],
  m30: [[D], [OMEGA, MG_M], [BVIT, LUTEIN]],
  m50: [[D], [CA_M, OMEGA], [MG_M, LUTEIN]],
  f65: OLD, m65: OLD,
};
const PREGNANT = [[['엽산', '임신 최소 1개월 전부터 하루 400µg']], [['철분', '임신 중 권장량이 하루 9mg 늘어남'], D], [['오메가3', '태아 발달 효과는 근거가 제한적'], CA_F]];

// The other common ones follow as 권장. Iron stays out for men and from 50 on, and pregnancy gets only what is safe to add.
const MULTI = ['종합비타민', '끼니를 거르거나 골고루 먹지 못할 때'], VITC = ['비타민C', '채소와 과일을 적게 먹을 때'], ZINC = ['아연', '고기와 해산물을 적게 먹을 때'], Q10 = ['코엔자임Q10', '항산화나 혈압 관리가 필요할 때'];
const moreFor = p => p.pregnant ? [BIO] : [MULTI, OMEGA, VITC, p.sex === 'f' ? MG_F : MG_M, p.sex === 'f' ? CA_F : CA_M, BIO, p.age !== '65' && BVIT, ZINC, LUTEIN, p.age >= '50' && Q10].filter(Boolean);

const INFO = {
  비타민D: { good: '칼슘 흡수, 뼈 건강', care: '고칼슘혈증이 있거나 약을 먹는다면 먼저 상담하세요.',
    dose: p => `${p.age === '65' ? 600 : 400}IU, 최대 4,000IU` },
  오메가3: { good: '혈중 중성지질과 혈행 개선, 건조한 눈', care: '항응고제, 항혈소판제, 혈압약을 먹는다면 먼저 상담하세요.',
    dose: () => 'EPA와 DHA를 합쳐 500~2,240mg' },
  유산균: { good: '장 건강, 배변활동', care: '질환이 있거나 약을 먹는다면 먼저 상담하세요.', dose: () => '1억~100억 CFU' },
  마그네슘: { good: '신경과 근육 기능, 에너지 이용', care: '콩팥 질환이 있으면 먼저 상담하세요. 많이 먹으면 설사할 수 있어요.',
    dose: p => `권장 ${p.sex === 'f' ? 280 : p.age === '19' ? 360 : 380}mg(음식 포함), 영양제로는 350mg까지` },
  철분: { good: '산소 운반과 혈액 생성', care: '부족하지 않으면 먹지 마세요. 빈혈 검사로 먼저 확인하세요.',
    dose: p => `${p.pregnant ? '임신 중 권장 21' : '권장 12'}mg(음식 포함), 최대 45mg` },
  엽산: { good: '세포와 혈액 생성, 태아 신경관 발달', care: '합성 엽산은 하루 1,000µg을 넘기지 마세요.',
    dose: p => `${p.pregnant ? '임신 중 권장 620' : '권장 400'}µg(음식 포함). 임신 가능성이 있으면 영양제로 400µg` },
  칼슘: { good: '뼈와 치아 형성, 골다공증 위험 감소', care: '신장결석이 있었다면 먼저 상담하세요. 음식으로 부족한 만큼만 드세요.',
    dose: p => `권장 ${p.sex === 'm' ? 800 : p.age === '50' || p.age === '65' ? 750 : 650}mg(음식 포함), 최대 ${{ m19: '3,000', m: '2,500', f19: '2,500', f: '2,000' }[p.sex + (p.age === '19' ? '19' : '')]}mg` },
  비타민B: { good: '에너지 대사, 단백질 이용', care: '고함량 제품을 오래 먹지 마세요. 손발이 저리면 중단하고 상담하세요.',
    dose: p => `권장 비타민B6 ${p.sex === 'f' ? 1.4 : 1.5}mg, B12 2.4µg(음식 포함)` },
  비타민B12: { good: '엽산 대사', care: '당뇨약이나 위산을 줄이는 약을 오래 먹는다면 먼저 상담하세요.', dose: () => '권장 2.4µg(음식 포함)' },
  비타민C: { good: '항산화, 철 흡수', care: '신장결석이 있었다면 먼저 상담하세요. 많이 먹으면 설사할 수 있어요.', dose: () => '권장 100mg(음식 포함), 최대 2,000mg' },
  종합비타민: { good: '여러 비타민과 미네랄 보충', care: '다른 영양제와 성분이 겹치면 최대량을 넘을 수 있어요.', dose: () => '제품 라벨에 적힌 양' },
  아연: { good: '면역 기능, 세포 분열', care: '오래 많이 먹으면 구리가 부족해질 수 있어요.',
    dose: p => `권장 ${p.sex === 'm' ? (p.age === '65' ? 9 : 10) : p.age === '65' ? 7 : 8}mg(음식 포함), 최대 35mg` },
  코엔자임Q10: { good: '항산화, 높은 혈압 감소', care: '항응고제나 혈압약을 먹는다면 먼저 상담하세요.', dose: () => '90~100mg' },
  루테인: { good: '황반색소밀도 유지, 눈 건강', care: '흡연자는 먼저 상담하세요. 많이 먹으면 피부가 노랗게 보일 수 있어요.', dose: () => '10~20mg' },
};
export const NAMES = Object.keys(INFO);

export const okProfile = p => !!p && AGES.some(a => a[0] === p.age) && SEXES.some(s => s[0] === p.sex);
export const canBePregnant = p => p.sex === 'f' && (p.age === '19' || p.age === '30');
export function picksFor(profile) {
  const p = { ...profile, pregnant: !!profile.pregnant && canBePregnant(profile) };
  const tiers = p.pregnant ? PREGNANT : LIST[p.sex + p.age], has = new Set(tiers.flat().map(x => x[0]));
  return [tiers[0], tiers[1], [...tiers[2], ...moreFor(p).filter(x => !has.has(x[0]))]].flatMap((list, n) => list.map(([name, why]) =>
    ({ name, why, tier: TIERS[n], good: INFO[name].good, care: p.pregnant && name === '철분' ? '먹는 시기와 양은 산부인과에서 확인하세요.' : INFO[name].care, dose: INFO[name].dose(p) })));
}

// One table row as shown on a card. A price older than 30 days is not shown.
export function shopRow(r, now = new Date()) {
  let url; try { url = new URL(r.url); } catch { return null; }
  if (url.protocol !== 'https:' || !['link.coupang.com', 'www.coupang.com'].includes(url.host)) return null;
  const [y, m, d] = r.checked_at.split('-').map(Number), fresh = now - new Date(y, m - 1, d) < 31 * 864e5;
  const won = n => `${Math.round(n).toLocaleString('ko-KR')}원`;
  const unit = [r.count > 1 && `1개당 ${won(r.price / r.count)}`, `${m}월 ${d}일 확인`].filter(Boolean).join(' · ');
  const image = /^https:\/\/([a-z0-9-]+\.)+(coupangcdn|coupang)\.com\//.test(r.image || '') ? r.image : '';
  return { type: r.type, name: r.product, why: r.reason, price: r.price && fresh ? won(r.price) : '', unit: r.price && fresh ? unit : '', image, url: url.href, partner: url.host === 'link.coupang.com' };
}
