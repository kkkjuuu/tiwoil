import review from "./review.json";
import groups from "./lessons.json";
import extra from "./extra.json";
export { groups };
export const routes = [
  "",
  "study",
  "boss",
  "tutor",
  "listen",
  "cheat-sheet",
  "progress",
  "exam",
  "review",
];
export const subjects = [
  ...new Set(groups.map((g) => g.category.split(" • ")[0])),
];
export const cards = groups.flatMap((g) =>
  g.cards.map((c) => {
    const info = extra[c.id as keyof typeof extra];
    return {
      ...c,
      ...info,
      ...review[c.id as keyof typeof review],
      exam: "original" in info ? info : null,
      short: c.a.split(" (หาก")[0],
      group: g.id,
      subject: g.category.split(" • ")[0],
      title: g.category.split(" • ")[1],
    };
  }),
);
// Priority order for the short review; other topics remain available in full mode.
export const priority = [
  "s7-3",
  "s7-5",
  "s7-7",
  "s8-1",
  "s8-8",
  "s8-9",
  "s9-1",
  "s9-9",
  "s9-10",
];
export type Card = (typeof cards)[number];
export const by = (id: string) => cards.find((c) => c.id === id)!;
export const link = (page: string, ids: string[], round = "") =>
  "/" + page + "?ids=" + ids.join(",") + (round ? "&round=" + round : "");
export const search = (c: Card, s: string) =>
  (c.q + c.a + c.title + c.prompt + c.note)
    .toLowerCase()
    .includes(s.trim().toLowerCase());
export function choices(c: Card) {
  return [c.short, ...c.wrong].map((text, key) => ({ text, key }));
}
export function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
