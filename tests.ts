import { test } from "node:test";
import assert from "node:assert/strict";
import { cards, subjects, groups, choices, link } from "./data";
import { start, next, answer, summary, over } from "./game";
import { schema, initial } from "./storage";
import { tutor } from "./tutorService";
import { POST } from "./app/api/tutor/route";
const ids = cards.map((c) => c.id);
test("1 subject, 3 groups, 30 unique IDs and 4 choices each", () => {
  assert.deepEqual(
    [subjects.length, groups.length, cards.length, new Set(ids).size],
    [1, 3, 30, 30],
  );
  for (const c of cards) {
    const a = choices(c);
    assert.ok(c.quizPrompt && c.why);
    assert.equal(a.length, 4);
    assert.equal(new Set(a.map((x) => x.text.trim())).size, 4);
    assert.equal(a.filter((x) => x.text === c.short).length, 1);
    assert.equal(a.find((x) => x.key === 0)?.text, c.short);
  }
});
test("combo cap and score", () => {
  let g = start(ids.slice(0, 7), 1);
  for (let i = 0; i < 7; i++) g = next(answer(g, 0));
  assert.equal(g.score, 900);
  assert.ok(over(g));
});
test("timeout locks once, retry queued after initial questions, loss", () => {
  const g = start(ids.slice(0, 2), 2),
    a = answer(g, -1);
  assert.equal(a.life, 1);
  assert.equal(a.queue[0], g.queue[1]);
  assert.equal(a.queue[1], g.queue[0]);
  assert.equal(answer(a, -1), a);
  assert.ok(over(answer(next(a), 2)));
});
test("one card, retry awards no points, mistake retained", () => {
  const g = answer(next(answer(start([ids[0]], 0), 3)), 0);
  assert.equal(g.score, 0);
  assert.equal(g.hp, 0);
  assert.equal(summary(g).correct, 0);
  assert.deepEqual(summary(g).miss, [ids[0]]);
  for (const p of ["listen", "tutor", "cheat-sheet"])
    assert.equal(
      link(p, summary(g).miss, "123"),
      "/" + p + "?ids=s7-1&round=123",
    );
});
test("reject unknown ids and duplicate progress", () => {
  assert.ok(schema.safeParse(initial).success);
  for (const known of [["fake"], [ids[0], ids[0]]])
    assert.ok(!schema.safeParse({ ...initial, known }).success);
});
const request = (id = ids[0]) =>
  new Request("http://localhost/api/tutor", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      message: "ผิดตรงไหน",
      ids: [id],
      miss: [{ id, key: 1 }],
      history: [],
    }),
  });
const cfg = { key: "test", model: "test" },
  ok = async () => true,
  broken = async () => {
    throw Error();
  };
test("no key", async () => {
  assert.equal((await tutor(request(), {}, ok, broken)).status, 503);
  const saved = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    assert.equal((await POST(request())).status, 503);
  } finally {
    if (saved) process.env.GROQ_API_KEY = saved;
  }
});
test("provider failure, invalid id, limit", async () => {
  assert.equal((await tutor(request(), cfg, ok, broken)).status, 502);
  assert.equal((await tutor(request("bad"), cfg, ok, broken)).status, 400);
  assert.equal(
    (await tutor(request(), cfg, async () => false, broken)).status,
    429,
  );
});
test("server context and reference filtering", async () => {
  const r = await tutor(request(), cfg, ok, async (s) => {
    assert.equal(JSON.parse(s)[0].chosen, cards[0].wrong[0]);
    return JSON.stringify({ answer: "test", refs: [ids[0], "bad"] });
  });
  assert.deepEqual((await r.json()).refs, [ids[0]]);
});
import { grade, makeExam, tally, LIMIT, REVEAL } from "./examEngine";
test("40 seconds, 2 second reveal and exactly one retry even after timeout", () => {
  assert.equal(LIMIT, 40000);
  assert.equal(REVEAL, 2000);
  let s = grade(makeExam(["a", "b", "c"]), -1);
  assert.equal(grade(s, 0), s);
  for (const key of [0, 1, 0, 2]) s = grade({ ...s, locked: false }, key);
  assert.deepEqual(s.queue, []);
  assert.deepEqual(tally(s), { right: 1, fixed: 1, score: 2, wrong: ["c"] });
  assert.equal(grade({ ...s, locked: false }, 0).retry.length, 2);
});
test("provider rate limit and quota are separate", async () => {
  for (const code of ["rate_limit_exceeded", "insufficient_quota"]) {
    const r = await tutor(request(), cfg, ok, async () => {
      throw {
        status: 429,
        code,
        headers: new Headers({ "retry-after": "12" }),
      };
    });
    const data = await r.json();
    assert.equal(data.reason, code === "insufficient_quota" ? "quota" : "rate");
    if (data.reason === "rate") assert.equal(data.seconds, 12);
  }
});
import { readFileSync } from "node:fs";
test("all review cards have summaries and four MP3 clips", () => {
  for (const c of cards) {
    assert.ok(c.prompt && c.note);
    for (const gender of ["m", "f"])
      for (const kind of ["prompt", "note"]) {
        const buf = readFileSync(
          "public/audio/" + gender + "/" + c.id + "-" + kind + ".mp3",
        );
        assert.ok(buf.length > 3000);
      }
  }
});
