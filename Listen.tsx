import Meter from "./Meter";
import Picker from "./Picker";
import { useEffect, useState, useRef } from "react";
import {
  Headphones,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Play,
  Pause,
  Square,
} from "lucide-react";
import { by, shuffle } from "./data";
import type { Props } from "./storage";
export default function Listen({ ids, data: d, save }: Props) {
  const [order, sort] = useState(() =>
    d.playlist.length === ids.length && ids.every((x) => d.playlist.includes(x))
      ? d.playlist
      : ids,
  );
  const [index, move] = useState(Math.max(0, order.indexOf(d.position || ""))),
    [voices, list] = useState<SpeechSynthesisVoice[]>([]),
    [repeat, loop] = useState(false),
    [state, set] = useState("stop"),
    [part, mark] = useState(""),
    [error, warn] = useState("");
  const aiSpeed = useRef(d.aiRate ?? 1);
  const player = useRef<HTMLAudioElement | null>(null);
  const token = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    remaining = useRef(0),
    end = useRef(0),
    again = useRef(false),
    utter = useRef<SpeechSynthesisUtterance | null>(null),
    resumeFn = useRef(() => {});
  const c = by(order[index]),
    voice = voices.find((v) => v.voiceURI === d.voice),
    ai = voice ? null : d.voice === "ai-m" ? "m" : "f";
  function cancel() {
    token.current++;
    if (player.current) {
      const audio = player.current;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    clearTimeout(timer.current);
    utter.current = null;
    window.speechSynthesis?.cancel();
  }
  useEffect(() => {
    const synth = window.speechSynthesis;

    function load() {
      list(
        synth
          .getVoices()
          .filter((v) => /^th(-TH)?$/i.test(v.lang.replace("_", "-"))),
      );
    }
    if (synth) load();
    synth?.addEventListener("voiceschanged", load);
    window.addEventListener("pagehide", cancel);
    return () => {
      synth?.removeEventListener("voiceschanged", load);
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, []);
  function stop() {
    cancel();
    mark("");
    set("stop");
  }
  function go(i: number, play = true, a = order) {
    stop();
    warn("");
    move(i);
    save({ position: a[i], playlist: a });
    if (!play) return;
    const n = token.current;
    set("play");
    function speak(answer: boolean) {
      if (n !== token.current) return;
      const item = by(a[i]);
      mark(answer ? "a" : "q");
      const ended = () => {
        if (token.current !== n) return;
        if (answer) {
          if (i + 1 < a.length) go(i + 1, true, a);
          else if (again.current) go(0, true, a);
          else stop();
        } else if (d.delay) {
          mark("wait");
          wait(d.delay * 1000, n);
        } else speak(true);
      };

      if (ai) {
        const audio = (player.current ??= new Audio());
        const failed = () => {
          if (n === token.current) {
            stop();
            warn("โหลดเสียง AI ไม่ได้ ลองเชื่อมต่ออินเทอร์เน็ตหรือเปลี่ยนเสียง");
          }
        };
        audio.onended = ended;
        audio.onerror = failed;
        audio.src =
          "/audio/" +
          ai +
          "/" +
          item.id +
          "-" +
          (answer ? "note" : "prompt") +
          ".mp3?v=clear2";
        audio.preservesPitch = true;
        audio.playbackRate = aiSpeed.current;
        audio.play().catch(failed);
        return;
      }
      const u = new SpeechSynthesisUtterance(answer ? item.a : item.q);
      utter.current = u;
      u.lang = "th-TH";
      u.voice = voice ?? null;
      u.rate = d.rate;
      u.onerror = () => {
        if (token.current === n) {
          stop();
          warn("เล่นเสียงไม่ได้ ลองเปลี่ยนเสียงหรืออ่านข้อความแทน");
        }
      };
      u.onend = ended;
      window.speechSynthesis.speak(u);
    }
    resumeFn.current = () => speak(true);
    if (ai) {
      speak(false);
      return;
    }
    timer.current = setTimeout(() => {
      if (token.current === n) {
        window.speechSynthesis.resume();
        speak(false);
      }
    }, 100);
  }
  function wait(ms: number, n: number) {
    end.current = Date.now() + ms;
    timer.current = setTimeout(() => {
      if (n === token.current) resumeFn.current();
    }, ms);
  }
  function pause() {
    if (state === "pause") {
      set("play");
      if (part === "wait") wait(remaining.current, token.current);
      else if (ai) {
        const n = token.current;
        player.current?.play().catch(() => {
          if (n === token.current) stop();
        });
      } else window.speechSynthesis.resume();
    } else {
      set("pause");
      if (part === "wait") {
        clearTimeout(timer.current);
        remaining.current = Math.max(0, end.current - Date.now());
      } else if (ai) player.current?.pause();
      else window.speechSynthesis.pause();
    }
  }
  return (
    <div className="panel listening">
      <div className="readingTop">
        <div>
          <small>
            {ai ? "เสียง AI ภาษาไทย · อ่านชัด" : "เสียงจากอุปกรณ์ · ข้อสอบต้นฉบับ"}
          </small>
          <strong>
            {ai ? (ai === "m" ? "เสียงชาย" : "เสียงหญิง") : voice?.name}
          </strong>
        </div>
        <div
          className={
            "waveBox " + (state === "play" && part !== "wait" ? "speaking" : "")
          }
        >
          <Headphones />
          {Array.from({ length: 12 }, (_, i) => (
            <i
              key={i}
              style={{
                animationDelay: -i * 0.13 + "s",
                height: [10, 16, 27, 18, 33, 22, 12][i % 7],
              }}
            />
          ))}
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <Picker
          aria-label="เสียง"

          value={voice?.voiceURI || "ai-" + ai}
          onChange={(e) => {
            stop();
            warn("");
            save({ voice: e.target.value });
          }}
        >
          <option value="ai-f">AI · เสียงหญิง</option>
          <option value="ai-m">AI · เสียงชาย</option>
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name}
            </option>
          ))}
        </Picker>
        <Picker
          aria-label="เว้นให้คิด"
          value={d.delay}
          onChange={(e) => {
            stop();
            save({ delay: +e.target.value });
          }}
        >
          {[0, 2, 5, 10].map((n) => (
            <option key={n} value={n}>
              {n ? "เว้น " + n + " วินาที" : "สรุปต่อเนื่อง"}
            </option>
          ))}
        </Picker>
        <Picker
          aria-label="ความเร็ว"
          value={ai ? (d.aiRate ?? 1) : d.rate}
          onChange={(e) => {
            const rate = +e.target.value;
            if (ai) {
              aiSpeed.current = rate;
              if (player.current) player.current.playbackRate = rate;
              save({ aiRate: rate });
            } else {
              stop();
              save({ rate });
            }
          }}
        >
          {[0.75, 0.85, 0.9, 1, 1.1, 1.25, 1.5, 2].map((n) => (
            <option key={n} value={n}>
              {n}x
            </option>
          ))}
        </Picker>
      </div>
      <div className="readCount">
        <span>{c.title}</span>
        <b>
          {index + 1} / {order.length} ข้อ
        </b>
      </div>
      <Meter value={index + 1} max={order.length} label="ความคืบหน้าการฟัง" />
      <h2 className={part === "q" ? "blue" : ""}>{ai ? c.prompt : c.q}</h2>
      <p className={part === "a" ? "blue" : ""}>
        {part === "wait"
          ? "ลองนึกคำตอบ…"
          : part === "q" && d.delay
            ? "ฟังคำถามแล้วลองตอบในใจ"
            : ai
              ? c.note
              : c.a}
      </p>
      <div className="row playback">
        <button
          aria-label="ก่อนหน้า"
          disabled={!index}
          onClick={() => go(index - 1, state === "play")}
        >
          <SkipBack />
        </button>
        <button
          disabled={state === "play" && !part}
          className="primary"
          onClick={() => (state === "stop" ? go(index) : pause())}
        >
          {state === "play" ? <Pause /> : <Play />}
          {state === "stop" ? "เริ่มฟัง" : state === "play" ? "พัก" : "ฟังต่อ"}
        </button>
        <button aria-label="หยุด" onClick={stop}>
          <Square />
        </button>
        <button
          aria-label="ถัดไป"
          disabled={index === order.length - 1}
          onClick={() => go(index + 1, state === "play")}
        >
          <SkipForward />
        </button>
        <button
          onClick={() => {
            const a = shuffle(ids);
            sort(a);
            go(0, state === "play", a);
          }}
        >
          <Shuffle />
          สุ่ม
        </button>
        <button
          aria-pressed={repeat}
          onClick={() => {
            again.current = !repeat;
            loop(!repeat);
          }}
        >
          <Repeat />
          ซ้ำชุด
        </button>
      </div>
      <small>เลือกเสียง AI เพื่อฟังฉบับสรุป หรือเลือกเสียงของอุปกรณ์เพื่อฟังข้อสอบเดิม</small>
    </div>
  );
}
