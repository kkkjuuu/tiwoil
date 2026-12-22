export const LIMIT = 40000,
  REVEAL = 2000;
export type Attempt = { id: string; key: number };
export function makeExam(ids: string[]) {
  return {
    ids,
    queue: ids,
    first: [] as Attempt[],
    retry: [] as Attempt[],
    locked: false,
  };
}
export type ExamState = ReturnType<typeof makeExam>;
export function grade(s: ExamState, key: number) {
  if (s.locked || !s.queue.length) return s;
  const [id, ...rest] = s.queue,
    item = { id, key };
  const retry = s.first.length === s.ids.length;
  return {
    ...s,
    locked: true,
    first: retry ? s.first : [...s.first, item],
    retry: retry ? [...s.retry, item] : s.retry,
    queue: !retry && key !== 0 ? [...rest, id] : rest,
  };
}
export function tally(s: ExamState) {
  const right = s.first.filter((a) => a.key === 0).length;
  const fixed = s.retry.filter((a) => a.key === 0).length;
  return {
    right,
    fixed,
    score: right + fixed,
    wrong: s.retry.filter((a) => a.key !== 0).map((a) => a.id),
  };
}
