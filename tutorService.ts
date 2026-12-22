import { z } from "zod";
import { by, cards, choices } from "./data";
const id = z
  .string()
  .max(40)
  .refine((s) => !!by(s));
const body = z
  .object({
    ids: z.array(id).min(1).max(cards.length),
    message: z.string().trim().min(1).max(800),
    history: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string().max(1500),
        }),
      )
      .max(6),
    miss: z
      .array(z.object({ id, key: z.number().int().min(-1).max(3) }))
      .max(cards.length),
    quiz: id.optional(),
  })
  .strict();
export async function tutor(
  req: Request,
  config: { key?: string; model?: string },
  allow: () => Promise<boolean>,
  ask: (context: string, input: string) => Promise<string>,
) {
  const fail = (status: number) => Response.json({ error: status }, { status });
  if (!config.key || !config.model) return fail(503);
  if (
    !req.headers.get("content-type")?.includes("application/json") ||
    Number(req.headers.get("content-length")) > 32000
  )
    return fail(400);
  const raw = await req.text();
  if (raw.length > 24000) return fail(400);
  const p = body.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!p.success) return fail(400);
  const { ids, message, miss, history, quiz } = p.data;
  if (
    miss.some((x) => !ids.includes(x.id)) ||
    (quiz && !ids.includes(quiz)) ||
    new Set(ids).size !== ids.length
  )
    return fail(400);
  let stage = "redis";
  try {
    if (!(await allow())) return fail(429);
    stage = "provider";
    const words = Array.from(
      new Intl.Segmenter("th", { granularity: "word" }).segment(message),
    )
      .filter((w) => w.isWordLike && w.segment.length > 1)
      .map((w) => w.segment);
    function score(id: string) {
      const c = by(id);
      return quiz === id
        ? 999
        : words.filter((w) => (c.q + c.a).includes(w)).length;
    }
    const context = ids
      .sort((a, b) => score(b) - score(a))
      .slice(0, 8)
      .map((id) => {
        const { q, a, why } = by(id),
          x = miss.find((m) => m.id === id);
        return {
          id,
          q,
          a,
          why,
          chosen: x ? choices(by(id))[x.key]?.text || "หมดเวลา" : undefined,
        };
      });
    const output = await ask(
      JSON.stringify(context),
      JSON.stringify({ history, message, grading: quiz }),
    );
    stage = "format";
    const result = z
      .object({
        answer: z.string().min(1).max(2200),
        refs: z.array(z.string()).max(8),
      })
      .parse(JSON.parse(output));
    const checked = [
      ...new Set(result.refs.filter((id) => context.some((c) => c.id === id))),
    ];
    return Response.json(
      {
        answer: result.answer,
        refs:
          checked.length || context.length !== 1 ? checked : [context[0].id],
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const e = err as {
      status?: number;
      code?: string;
      type?: string;
      headers?: Headers;
      name?: string;
    };
    const reason =
      stage !== "provider"
        ? stage
        : e?.type === "insufficient_quota" ||
            e?.code === "insufficient_quota" ||
            e?.code === "billing_hard_limit_reached"
          ? "quota"
          : e?.status === 429
            ? "rate"
            : [401, 403, 404].includes(e?.status || 0)
              ? "auth"
              : e?.name === "APIConnectionTimeoutError"
                ? "timeout"
                : "provider";
    if (reason === "rate") {
      const delay = Number(e.headers?.get?.("retry-after"));
      const seconds =
        Number.isFinite(delay) && delay > 0 ? Math.ceil(delay) : 30;
      return Response.json(
        { error: 429, reason, seconds },
        { status: 429, headers: { "Retry-After": String(seconds) } },
      );
    }
    return Response.json({ error: 502, reason }, { status: 502 });
  }
}
