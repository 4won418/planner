// The dog in the garden: a loop of drawn poses, played by the browser from two kinds of keyframes (where it is, which pose shows).
const SIZE = 31.4, FEET = 90; // width in % of the scene; the paws stand at 90 % of the picture
export const POSES = ['sit', 'stand', 'happy', 'walk1', 'walk2', 'lie', 'sleep', 'back'];
// places: x, y of the paws in % of the scene, and how large the dog looks there
const HOME = [59.5, 73.6, 1], DOOR = [51, 63.5, .9], LEFT = [36.5, 60.5, .86], FRONT = [38.5, 66.5, .93]; // FRONT: before a dog house or swing on the left
const STEP = .24; // seconds a walking or wagging picture stays
// [poses, seconds, place, place to walk to, facing right]
const playOf = LEFT => [
  [['sit'], 6, HOME], [['stand', 'happy'], 1.92, HOME], [['walk1', 'walk2'], 2.4, HOME, DOOR], [['stand'], .8, DOOR], [['back'], 4, DOOR], [['stand'], .7, DOOR],
  [['walk1', 'walk2'], 2.88, DOOR, LEFT], [['stand'], .6, LEFT], [['sit'], 3.5, LEFT], [['lie'], 3, LEFT], [['sleep'], 8, LEFT], [['lie'], 1.6, LEFT], [['stand', 'happy'], 1.44, LEFT],
  [['walk1', 'walk2'], 2.88, LEFT, DOOR, true], [['walk1', 'walk2'], 2.4, DOOR, HOME, true], [['stand', 'happy'], 1.44, HOME, null, true], [['lie'], 5, HOME],
];
const at = ([x, y, s], lift, right) => `translate(${((x - HOME[0]) / SIZE * 100).toFixed(2)}%, ${((y - HOME[1] - lift) / SIZE * 100).toFixed(2)}%) scale(${right ? -s : s}, ${s})`;

export function timeline(side) {
  const play = playOf(side === 'kennel' || side === 'swing' ? FRONT : LEFT), total = play.reduce((n, p) => n + p[1], 0), move = [], show = []; // show: [offset, pose]
  let t = 0;
  for (const [poses, sec, from, to, right] of play) {
    const n = poses.length > 1 ? Math.round(sec / STEP) : 1;
    for (let i = 0; i < n; i++) {
      const k = i / n, p = to ? from.map((v, j) => v + (to[j] - v) * k) : from;
      show.push([(t + sec * k) / total, poses[i % poses.length]]);
      move.push({ offset: (t + sec * k) / total, transform: at(p, to && i % 2 ? .5 : 0, right), easing: to ? 'linear' : 'step-end' });
    }
    t += sec;
  }
  move.push({ offset: 1, transform: move[0].transform });
  return { ms: total * 1000, move, show };
}

const lines = {};
export function dogEl(side) {
  const box = document.createElement('div'); box.className = 'dog';
  Object.assign(box.style, { width: `${SIZE}%`, left: `${HOME[0] - SIZE / 2}%`, top: `${HOME[1] - SIZE * FEET / 100}%`, transformOrigin: `50% ${FEET}%` });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const line = lines[side] ||= timeline(side);
  // startTime 0 is one clock for every redraw, so the dog goes on where it was
  const play = (node, frames) => { node.animate(frames, { duration: line.ms, iterations: Infinity }).startTime = 0; };
  for (const pose of still ? ['sit'] : POSES) {
    const i = document.createElement('img'); i.src = `garden/dog-${pose}.webp`; i.alt = ''; i.decoding = 'sync';
    if (!still) {
      const frames = line.show.map(([offset, p]) => ({ offset, opacity: p === pose ? 1 : 0, easing: 'step-end' }));
      play(i, [...frames, { offset: 1, opacity: frames[0].opacity }]);
    }
    box.append(i);
  }
  if (!still) play(box, line.move);
  return box;
}
