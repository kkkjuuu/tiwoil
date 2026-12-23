import { z } from "zod";
import { by, cards } from "./data";
const id = z.string().refine((s) => !!by(s)),
  ids = z
    .array(id)
    .max(cards.length)
    .refine((a) => new Set(a).size === a.length);
const round = z
  .object({
    time: z.number().int().nonnegative(),
    ids: ids.refine((a) => a.length > 0),
    win: z.boolean(),
    score: z.number().int().nonnegative(),
    first: z
      .array(z.object({ id, key: z.number().int().min(-1).max(3) }))
      .min(1)
      .max(cards.length),
    miss: ids,
    correct: z.number().int().nonnegative(),
  })
  .refine(
    (r) =>
      r.first.every(
        (x, i) =>
          r.ids.includes(x.id) && r.first.findIndex((y) => y.id === x.id) === i,
      ) &&
      r.correct === r.first.filter((x) => !x.key).length &&
      r.miss.join() ===
        r.first
          .filter((x) => x.key)
          .map((x) => x.id)
          .join(),
  );
export type Round = z.infer<typeof round>;
export const schema = z
  .object({
    version: z.literal(1),
    dark: z.boolean(),
    sfx: z.boolean().optional(),
    exams: z
      .array(
        z
          .object({
            time: z.number().int().nonnegative(),
            total: z.number().int().positive(),
            right: z.number().int().nonnegative(),
            fixed: z.number().int().nonnegative(),
          })
          .refine((e) => e.right + e.fixed <= e.total),
      )
      .optional(),
    saved: ids,
    known: ids,
    wrong: ids,
    last: id.nullable(),
    history: z.array(round),
    review: id.nullable().optional(),
    position: id.nullable(),
    playlist: ids,
    aiRate: z
      .number()
      .refine((n) => [0.75, 0.85, 0.9, 1, 1.1, 1.25, 1.5, 2].includes(n))
      .optional(),
    rate: z
      .number()
      .refine((n) => [0.75, 0.85, 0.9, 1, 1.1, 1.25, 1.5, 2].includes(n)),
    delay: z.number().refine((n) => [0, 2, 5, 10].includes(n)),
    voice: z.string().max(500),
    level: z.number().int().min(0).max(2),
    size: z.number().refine((n) => [5, 10, 20, 99999].includes(n)),
  })
  .strict();
export type Data = z.infer<typeof schema>;
export const initial: Data = {
  version: 1,
  dark: false,
  saved: [],
  known: [],
  wrong: [],
  last: null,
  history: [],
  position: null,
  playlist: [],
  rate: 1,
  delay: 5,
  voice: "",
  level: 0,
  size: 10,
};
export type Props = {
  data: Data;
  save: (patch: Partial<Data>) => void;
  ids: string[];
  round?: Round;
};
export function toggle(a: string[], id: string) {
  return a.includes(id) ? a.filter((x) => x !== id) : [...a, id];
}
