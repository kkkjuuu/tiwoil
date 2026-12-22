import { shuffle } from "./data";
export function start(ids: string[], level: number) {
  return {
    queue: shuffle(ids),
    ids,
    hp: ids.length,
    life: [Infinity, 3, 2][level],
    seconds: [0, 30, 15][level],
    score: 0,
    combo: 0,
    attempts: [] as { id: string; key: number }[],
    locked: false,
    order: shuffle([0, 1, 2, 3]),
  };
}
export type Game = ReturnType<typeof start>;
export const over = (g: Game) => !g.hp || !g.life;
export function answer(g: Game, key: number) {
  if (g.locked || over(g)) return g;
  const ok = key === 0,
    first = g.attempts.length < g.ids.length,
    id = g.queue[0];
  return {
    ...g,
    locked: true,
    attempts: [...g.attempts, { id, key }],
    score: g.score + (ok && first ? 100 + Math.min(g.combo, 5) * 10 : 0),
    hp: g.hp - Number(ok),
    life: g.life - Number(!ok),
    combo: ok ? g.combo + 1 : 0,
    queue: [...g.queue.slice(1), ...(ok ? [] : [id])],
  };
}
export function next(g: Game) {
  return !g.locked || over(g)
    ? g
    : { ...g, locked: false, order: shuffle([0, 1, 2, 3]) };
}
export function summary(g: Game) {
  const first = g.attempts.slice(0, g.ids.length);
  return {
    time: Date.now(),
    ids: g.ids,
    win: !g.hp,
    score: g.score,
    first,
    miss: first.filter((x) => x.key !== 0).map((x) => x.id),
    correct: first.filter((x) => !x.key).length,
  };
}
