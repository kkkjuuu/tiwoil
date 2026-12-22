import Meter from "./Meter";
import Picker from "./Picker";
import { useEffect, useState, useRef } from "react";
import {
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
  const token = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    remaining = useRef(0),
    end = useRef(0),
    again = useRef(false),
    utter = useRef<SpeechSynthesisUtterance | null>(null),
    resumeFn = useRef(() => {});
  const c = by(order[index]),
    voice = voices.find((v) => v.voiceURI === d.voice) || voices[0];
  function cancel() {
    token.current++;
    clearTimeout(timer.current);
    utter.current = null;
    window.speechSynthesis?.cancel();
  }
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    function load() {
      list(
        synth
          .getVoices()
          .filter((v) => /^th(-TH)?$/i.test(v.lang.replace("_", "-"))),
      );
    }
    load();
    synth.addEventListener("voiceschanged", load);
    window.addEventListener("pagehide", cancel);
    return () => {
      synth.removeEventListener("voiceschanged", load);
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
    if (!play || !voice) return;
    const n = token.current;
    set("play");
    function speak(answer: boolean) {
      if (n !== token.current) return;
      const item = by(a[i]);
      mark(answer ? "a" : "q");
      const u = new SpeechSynthesisUtterance(answer ? item.a : item.q);
      utter.current = u;
      u.lang = "th-TH";
      u.voice = voice;
      u.rate = d.rate;
      u.onerror = () => {
        if (token.current === n) {
          stop();
          warn("เล่นเสียงไม่ได้ ลองเปลี่ยนเสียงหรืออ่านข้อความแทน");
        }
      };
      u.onend = () => {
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
      window.speechSynthesis.speak(u);
    }
    resumeFn.current = () => speak(true);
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
      else window.speechSynthesis.resume();
    } else {
      set("pause");
      if (part === "wait") {
        clearTimeout(timer.current);
        remaining.current = Math.max(0, end.current - Date.now());
      } else window.speechSynthesis.pause();
    }
  }
  return (
    <div className="panel">
      {!voice && (
        <p role="status">
          โหมดอ่านข้อความ · ไม่พบเสียงไทย ให้ติดตั้งเสียงภาษาไทยในระบบอ่านข้อความของอุปกรณ์
          แล้วเปิดหน้านี้ใหม่
        </p>
      )}
      {error}
      <div className="row">
        <Picker
          aria-label="เสียง"
          disabled={!voice}
          value={voice?.voiceURI || ""}
          onChange={(e) => {
            stop();
            save({ voice: e.target.value });
          }}
        >
          {!voice && <option>ไม่มีเสียงไทย</option>}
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
          value={d.rate}
          onChange={(e) => {
            stop();
            save({ rate: +e.target.value });
          }}
        >
          {[0.75, 1, 1.25, 1.5, 2].map((n) => (
            <option key={n} value={n}>
              {n}x
            </option>
          ))}
        </Picker>
      </div>
      {index + 1} / {order.length} ข้อ
      <Meter value={index + 1} max={order.length} label="ความคืบหน้าการฟัง" />
      <h2 className={part === "q" ? "blue" : ""}>{c.q}</h2>
      <p className={part === "a" ? "blue" : ""}>
        {part === "wait" ? "ลองนึกคำตอบ…" : c.a}
      </p>
      <div className="row">
        <button
          aria-label="ก่อนหน้า"
          disabled={!index}
          onClick={() => go(index - 1, state === "play")}
        >
          <SkipBack />
        </button>
        <button
          disabled={!voice || (state === "play" && !part)}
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
    </div>
  );
}
