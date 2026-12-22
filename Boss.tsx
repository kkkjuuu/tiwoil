import Meter from "./Meter";
import { useEffect, useRef, useState } from "react";
import { by, choices, link, shuffle, subjects } from "./data";
import { start, answer, next, over, summary, type Game } from "./game";
import { Monster } from "./Art";
import { Mistakes } from "./Shared";
import type { Props } from "./storage";
export default function Boss({
  ids,
  data,
  save,
  round,
  play,
  result,
}: Props & { play: (b: boolean) => void; result: string | null }) {
  const [g, set] = useState<Game>(),
    [time, tick] = useState(0),
    deadline = useRef(0),
    locked = useRef(false),
    leaving = useRef(false);
  const count = Math.min(ids.length, data.size);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (g?.locked)
      feedback.current?.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    else if (g) window.scrollTo(0, 0);
  }, [g]);
  function show(x: Game) {
    locked.current = false;
    deadline.current = Date.now() + x.seconds * 1000;
    tick(x.seconds);
    set(x);
  }
  function submit(key: number) {
    if (!g || locked.current || g.locked) return;
    locked.current = true;
    const a = answer(g, g.seconds && Date.now() >= deadline.current ? -1 : key);
    const wrong = new Set(data.wrong),
      x = a.attempts.at(-1)!;
    if (x.key === 0) wrong.delete(x.id);
    else wrong.add(x.id);
    save({
      wrong: [...wrong],
      ...(over(a) ? { history: [summary(a), ...data.history] } : {}),
    });
    set(a);
  }
  function advance() {
    if (!g?.locked) return;
    if (over(g)) {
      leaving.current = true;
      location.replace("/boss?result=" + data.history[0].time);
    } else show(next(g));
  }
  useEffect(() => {
    if (!g) return;
    function keys(e: KeyboardEvent) {
      if (e.repeat) return;
      if (e.key === "Enter" && g?.locked) {
        e.preventDefault();
        advance();
      } else if (/^[1-4]$/.test(e.key)) submit(g!.order[+e.key - 1]);
    }
    function exit(e: BeforeUnloadEvent) {
      if (!leaving.current && !over(g!)) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("keydown", keys);
    window.addEventListener("beforeunload", exit);
    const timer =
      g.seconds && !g.locked
        ? setInterval(() => {
            const t = Math.max(
              0,
              Math.ceil((deadline.current - Date.now()) / 1000),
            );
            tick(t);
            if (!t) submit(-1);
          }, 150)
        : undefined;
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("beforeunload", exit);
    };
  });
  if (result) {
    const r = data.history.find((h) => String(h.time) === result);
    if (!r) return <a href="/boss">ไม่พบรอบนี้ เริ่มใหม่</a>;
    const previous = data.history
      .slice(data.history.indexOf(r) + 1)
      .find((h) =>
        [h.ids, h.miss].some(
          (a) =>
            a.length === r.ids.length && a.every((id) => r.ids.includes(id)),
        ),
      );
    const delta = previous
      ? r.correct -
        (previous.ids.length === r.ids.length ? previous.correct : 0)
      : null;
    return (
      <div className="panel">
        <h1>{r.win ? "ชนะบอสแล้ว!" : "หัวใจหมด ลองอีกครั้ง"}</h1>
        <h2>
          {r.score} คะแนน · แม่นยำ{" "}
          {Math.round((100 * r.correct) / r.first.length)}%
        </h2>
        <p>
          ครั้งแรก: ถูก {r.correct} · ผิด {r.miss.length} · ยังไม่ได้ตอบ{" "}
          {r.ids.length - r.first.length}
        </p>
        {delta !== null && (
          <p>เทียบชุดเดิม: {delta >= 0 ? "ดีขึ้น " + delta : "ลดลง " + -delta} ข้อ</p>
        )}
        <div className="row">
          <a className="btn primary" href={link("boss", r.ids, String(r.time))}>
            ลองใหม่ทั้งชุด
          </a>
          <a className="btn" href="/boss">
            เลือกชุดใหม่
          </a>
        </div>
        <h2>ข้อที่พลาดในรอบนี้</h2>
        <Mistakes ids={r.miss} round={r} />
      </div>
    );
  }
  if (!g)
    return (
      <div className="panel arena">
        <Monster kind={subjects.indexOf(by(ids[0]).subject)} />
        <h2>ตั้งค่าการต่อสู้</h2>
        <small>จำนวนข้อในรอบ</small>
        <div className="row">
          {[5, 10, 20, 99999].map((n) => (
            <button
              aria-pressed={data.size === n}
              key={n}
              onClick={() => save({ size: n })}
            >
              {n === 99999 ? "ทั้งหมด" : n + " ข้อ"}
            </button>
          ))}
        </div>
        <small>ระดับความยาก</small>
        <div className="row levels">
          {[
            "ฝึกฝน · ไม่จำกัดเวลาและหัวใจ",
            "ปกติ · 30 วิ · 3 ♥",
            "ยาก · 15 วิ · 2 ♥",
          ].map((t, i) => (
            <button
              aria-pressed={data.level === i}
              key={t}
              onClick={() => save({ level: i })}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          className="primary"
          onClick={() => {
            show(start(shuffle(ids).slice(0, count), data.level));
            play(true);
          }}
        >
          เริ่มสู้บอส · {count} ข้อ
        </button>
        {round && count !== ids.length && <p>เลือกทั้งหมดเพื่อเปรียบเทียบกับชุดเดิม</p>}
      </div>
    );
  const x = g.attempts.at(-1),
    c = by(g.locked ? x!.id : g.queue[0]),
    opts = choices(c);
  return (
    <div className="panel arena">
      <div className="row">
        <b>
          HP {g.hp}/{g.ids.length}
        </b>
        <b>♥ {g.life === Infinity ? "∞" : g.life}</b>
        <b>{g.seconds ? time + " วิ" : "ไม่จับเวลา"}</b>
        <b>
          {g.score} คะแนน · ×{g.combo}
        </b>
        <button
          onClick={() => {
            if (over(g)) advance();
            else if (confirm("ทิ้งรอบนี้หรือไม่?")) {
              set(undefined);
              play(false);
            }
          }}
        >
          ออก
        </button>
      </div>
      <Meter value={g.hp} max={g.ids.length} label="พลังบอส" />
      <div className={g.locked ? (x?.key === 0 ? "hit" : "dodge") : ""}>
        <Monster kind={subjects.indexOf(c.subject)} />
      </div>
      <p>
        {g.attempts.length + Number(!g.locked) > g.ids.length
          ? "ช่วงแก้ตัว"
          : c.title}
      </p>
      <h2 key={c.id}>{c.quizPrompt}</h2>
      {g.order.map((key, i) => (
        <button
          key={i}
          className={
            "option " +
            (g.locked ? (key === 0 ? "good" : x?.key === key ? "bad" : "") : "")
          }
          disabled={g.locked}
          onClick={() => submit(key)}
        >
          <span className="letter">{"กขคง"[i]}</span>
          <span>{opts[key].text}</span>
        </button>
      ))}
      {g.locked && (
        <div role="status" ref={feedback}>
          <b>
            {x?.key === 0 ? "ถูกต้อง" : x?.key === -1 ? "หมดเวลา" : "ยังไม่ถูก"} ·{" "}
            {c.a}
          </b>
          <p>{c.why}</p>
          <button className="primary" onClick={advance}>
            {over(g) ? "ดูผล" : "ข้อต่อไป"} ↵
          </button>
        </div>
      )}
    </div>
  );
}
