import Meter from "./Meter";
import { useState, useEffect, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Timer,
  RotateCcw,
  Play,
  Trophy,
  Check,
  X,
} from "lucide-react";
import { by, shuffle, choices, link } from "./data";
import {
  makeExam,
  grade,
  tally,
  LIMIT,
  REVEAL,
  type ExamState,
} from "./examEngine";
import type { Props } from "./storage";

const sounds = {
  start: [392, 523, 784],
  tick: [820],
  correct: [660, 988],
  miss: [330, 220],
  timeout: [440, 330, 196],
  retry: [523, 659],
  finish: [523, 659, 784, 1047],
};
export default function Exam({
  ids,
  data,
  save,
  play,
}: Props & { play: (x: boolean) => void }) {
  const [game, set] = useState<ExamState>(),
    [left, clock] = useState(40),
    [sound, enable] = useState(data.sfx !== false);
  const audio = useRef<AudioContext | null>(null),
    end = useRef(0),
    lock = useRef(false),
    nextAt = useRef(0),
    lastTick = useRef(40);
  function fx(name: keyof typeof sounds, on = sound) {
    if (!on || !window.AudioContext) return;
    try {
      const ctx = (audio.current ??= new AudioContext());
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      sounds[name].forEach((hz, i) => {
        const o = ctx.createOscillator(),
          gain = ctx.createGain(),
          t = ctx.currentTime + i * 0.105;
        o.type = name === "miss" ? "triangle" : "sine";
        o.frequency.value = hz;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(
          name === "tick" ? 0.035 : 0.085,
          t + 0.009,
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          t + (name === "tick" ? 0.09 : 0.28),
        );
        o.connect(gain).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.3);
      });
    } catch {
      /* Sound is optional. */
    }
  }
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
    },
    [],
  );
  function present(s: ExamState) {
    lock.current = false;
    end.current = Date.now() + LIMIT;
    lastTick.current = 40;
    clock(40);
    set({ ...s, locked: false });
    window.scrollTo(0, 0);
  }
  function begin() {
    fx("start");
    play(true);
    present(makeExam(shuffle(game?.ids ?? ids)));
  }
  function submit(key: number) {
    if (!game || lock.current || game.locked || !game.queue.length) return;
    lock.current = true;
    const k = Date.now() >= end.current ? -1 : key;
    const next = grade(game, k);
    nextAt.current = Date.now() + REVEAL;
    fx(k < 0 ? "timeout" : k === 0 ? "correct" : "miss");
    if (k < 0) clock(0);
    set(next);
  }
  useEffect(() => {
    if (!game || (!game.queue.length && !game.locked)) return;
    const s = game;
    function exit(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", exit);
    if (s.locked) {
      const t = setTimeout(
        () => {
          if (!s.queue.length) {
            const { right, fixed } = tally(s);
            const wrong = new Set(data.wrong);
            for (const a of [...s.first, ...s.retry]) {
              if (a.key) wrong.add(a.id);
              else wrong.delete(a.id);
            }
            save({
              wrong: [...wrong],
              exams: [
                { time: Date.now(), total: s.ids.length, right, fixed },
                ...(data.exams || []),
              ],
            });
            fx("finish");
            set({ ...s, locked: false });
            window.scrollTo(0, 0);
          } else {
            if (s.first.length === s.ids.length && !s.retry.length) fx("retry");
            present(s);
          }
        },
        Math.max(0, nextAt.current - Date.now()),
      );
      return () => {
        clearTimeout(t);
        window.removeEventListener("beforeunload", exit);
      };
    }
    function keys(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (/^[1-4]$/.test(e.key)) {
        const c = by(s.queue[0]);
        submit(optionKeys(c.id)[+e.key - 1]);
      }
    }
    window.addEventListener("keydown", keys);
    const timer = setInterval(() => {
      const n = Math.max(0, Math.ceil((end.current - Date.now()) / 1000));
      if (n !== lastTick.current) {
        lastTick.current = n;
        clock(n);
        if (n > 0 && n <= 5) fx("tick");
      }
      if (!n) submit(-1);
    }, 100);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("beforeunload", exit);
    };
  });
  const mute = (
    <button
      className="sound"
      aria-label={sound ? "ปิดเสียง" : "เปิดเสียง"}
      title={sound ? "ปิดเสียง" : "เปิดเสียง"}
      onClick={() => {
        enable(!sound);
        save({ sfx: !sound });
        if (!sound) fx("correct", true);
        else void audio.current?.suspend().catch(() => {});
      }}
    >
      {sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  if (!game)
    return (
      <section className="panel exam intro">
        <div className="examBar">
          <b>สอบจับเวลา · {ids.length} ข้อ</b>
          {mute}
        </div>
        <div className="examIcon">
          <Timer />
        </div>
        <h1>พร้อมทำข้อสอบไหม?</h1>
        <p>
          ตอบทีละข้อใน 40 วินาที ดูเฉลย 2 วินาทีแล้วไปต่ออัตโนมัติ
          <br />
          ข้อที่ผิดหรือหมดเวลาจะกลับมาให้ลองอีก 1 ครั้งท้ายชุด
        </p>
        <button className="primary" onClick={begin}>
          <Play />
          เริ่มสอบ · {ids.length} ข้อ
        </button>
        <small>เลือกคำตอบด้วยการแตะ หรือกด 1–4</small>
      </section>
    );
  const { right, fixed, score, wrong } = tally(game);
  if (!game.locked && !game.queue.length)
    return (
      <section className="panel exam intro">
        <div className="examBar">
          <b>สรุปผลการสอบ</b>
          {mute}
        </div>
        <div className="examIcon">
          <Trophy />
        </div>
        <h1>
          ตอบถูก {score} / {game.ids.length} ข้อ
        </h1>
        <p>คะแนนรวมหลังแก้ตัว · {Math.round((score / game.ids.length) * 100)}%</p>
        <div className="breakdown">
          <div>
            ถูกครั้งแรก<b>{right}</b>
          </div>
          <div>
            แก้ตัวถูก<b>{fixed}</b>
          </div>
          <div>
            ยังผิด<b>{wrong.length}</b>
          </div>
        </div>
        <button className="primary" onClick={begin}>
          <RotateCcw />
          ทำใหม่อีกครั้ง
        </button>{" "}
        <button
          onClick={() => {
            set(undefined);
            play(false);
          }}
        >
          เลือกชุดใหม่
        </button>
        {game.retry.length > 0 && (
          <>
            <h2>ทบทวนข้อที่พลาด</h2>
            {game.retry.map((a) => (
              <a className="line" key={a.id} href={link("study", [a.id])}>
                <b>
                  {a.key ? "ยังผิด" : "แก้ตัวถูก"} · {by(a.id).q}
                </b>
                <div className="blue">{by(a.id).a}</div>
              </a>
            ))}
          </>
        )}
      </section>
    );
  const attempt = game.retry.at(-1) ?? game.first.at(-1);
  const c = by(game.locked ? attempt!.id : game.queue[0]),
    keys = optionKeys(c.id),
    answer = game.locked ? attempt!.key : null;
  const index = game.first.length + game.retry.length + Number(!game.locked),
    retry = index > game.ids.length;
  const step = retry ? index - game.ids.length : index,
    total = retry ? game.ids.length - right : game.ids.length;
  return (
    <section className="panel exam activeExam">
      <div className="examBar">
        <b>
          {retry ? "แก้ตัว" : "ข้อ"} {step} / {total}
        </b>
        <span className={left <= 5 ? "urgent" : ""}>
          <Timer />
          {left} วิ
        </span>
        {mute}
        <button
          onClick={() => {
            if (confirm("ออกจากการสอบและทิ้งรอบนี้?")) {
              set(undefined);
              play(false);
            }
          }}
        >
          ออก
        </button>
      </div>
      <Meter
        key={"timer" + index}
        value={left}
        max={LIMIT / 1000}
        countdown
        paused={game.locked}
        label="เวลาที่เหลือ (วินาที)"
      />
      <div key={index} className="examCard">
        <small>{c.title}</small>
        <h2>{c.q}</h2>
        {keys.map((k, i) => (
          <button
            key={i}
            className={
              "examChoice " +
              (game.locked ? (k === 0 ? "yes" : answer === k ? "no" : "") : "")
            }
            disabled={game.locked}
            onClick={() => submit(k)}
          >
            <span className="letter">{"กขคง"[i]}</span>
            {c.exam?.original[i] ?? choices(c)[k].text}
            {game.locked && (k === 0 ? <Check /> : answer === k ? <X /> : null)}
          </button>
        ))}
      </div>
      {game.locked && (
        <div
          role="status"
          className={"examFeedback " + (answer === 0 ? "yes" : "no")}
        >
          <b>
            {answer === 0 ? "ถูกต้อง!" : answer === -1 ? "หมดเวลา" : "ยังไม่ถูก"} ·
            เฉลย {"กขคง"[keys.indexOf(0)]}. {c.a}
          </b>
          <div>{c.why}</div>
        </div>
      )}
    </section>
  );
}
function optionKeys(id: string) {
  const exam = by(id).exam;
  if (!exam) return [0, 1, 2, 3];
  let wrong = 0;
  return exam.original.map((_, i) => ("กขคง"[i] === exam.letter ? 0 : ++wrong));
}
