// Common supplements with a usual time of day. A starting point only: every slot can be changed.
// [name, slot, how to take it, words that match a typed name]
export const SUPPLEMENTS = [
  ['종합비타민', 'morning', '식후', ['종합비타민', '멀티비타민']],
  ['유산균', 'morning', '식전, 제품 안내 우선', ['유산균', '프로바이오틱스']],
  ['비타민B', 'morning', '식후, 늦은 밤은 피하기', ['비타민b', '비타민 b', '비콤']],
  ['비타민C', 'morning', '식후', ['비타민c', '비타민 c']],
  ['아연', 'morning', '식후, 철분과 시간 띄우기', ['아연']],
  ['비타민D', 'noon', '식후', ['비타민d', '비타민 d']],
  ['오메가3', 'noon', '식후', ['오메가']],
  ['루테인', 'noon', '식후', ['루테인']],
  ['철분', 'noon', '식간, 칼슘·커피와 2시간 띄우기', ['철분']],
  ['칼슘', 'evening', '식후, 철분과 2시간 띄우기', ['칼슘']],
  ['마그네슘', 'night', '속이 불편하면 저녁 식후', ['마그네슘']],
];
export const findSupplement = name => {
  const n = name.toLowerCase();
  return SUPPLEMENTS.find(s => s[3].some(w => n.includes(w)));
};
