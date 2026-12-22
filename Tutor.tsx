import { Art } from "./Art";
import {
  Bot,
  BookOpen,
  SendHorizontal,
  Trash2,
  SquarePen,
  Brain,
  Lightbulb,
  MessagesSquare,
  SearchCheck,
  BookMarked,
  Square,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { by, link, search, shuffle } from "./data";
import type { Props } from "./storage";
type Msg = {
  role: "user" | "assistant";
  content: string;
  refs?: string[];
  local?: boolean;
};
export default function Tutor({ ids, round, data }: Props) {
  const [chat, set] = useState<Msg[]>([]),
    [text, input] = useState(""),
    [busy, loading] = useState(false),
    [error, warn] = useState(""),
    [quiz, ask] = useState<string[]>([]),
    [last, retry] = useState(""),
    [find, query] = useState("");
  const feed = useRef<HTMLDivElement>(null),
    box = useRef<HTMLTextAreaElement>(null),
    [local, showLocal] = useState(false);
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat, busy, error]);
  const ctrl = useRef<AbortController | null>(null),
    key = "chat:" + ids.join() + ":" + (round?.time || "");
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) {
        const s = JSON.parse(saved);
        set(s.chat);
        ask(s.quiz);
      }
    } catch {}
    return () => {
      ctrl.current?.abort();
    };
  }, [key]);
  function update(a: Msg[], q: string[]) {
    set(a);
    ask(q);
    try {
      sessionStorage.setItem(key, JSON.stringify({ chat: a, quiz: q }));
    } catch {
      warn("ไม่สามารถบันทึกแชตได้");
    }
  }
  function reset() {
    update([], []);
    showLocal(false);
    query("");
    box.current?.focus();
    warn("");
    input("");
    retry("");
  }

  function advance(a: Msg[]) {
    const next = quiz.slice(1);
    if (next.length)
      a.push({
        role: "assistant",
        content:
          "ข้อ " +
          (4 - next.length) +
          "/3 · " +
          (ids.length === 1
            ? next.length === 2
              ? "เพราะอะไรจึงตอบเช่นนั้น?"
              : "ช่วยสรุปเป็นวิธีจำหนึ่งประโยค"
            : by(next[0]).quizPrompt),
        local: true,
      });
    update(a, next);
  }
  function reveal(message: string) {
    const c = by(quiz[0]);
    if (!c) return;
    input("");
    warn("");
    retry("");
    showLocal(false);
    advance([
      ...chat,
      { role: "user", content: message },
      {
        role: "assistant",
        local: true,
        refs: [c.id],
        content: "เฉลยจากบทเรียน: " + c.a + "\n" + c.why,
      },
    ]);
  }

  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  const focusId =
    quiz[0] ||
    chat
      .slice()
      .reverse()
      .find((m) => m.refs?.some((id) => ids.includes(id)))
      ?.refs?.find((id) => ids.includes(id)) ||
    ids.find((id) => chat.at(-1)?.content.endsWith(by(id).quizPrompt)) ||
    (ids.length === 1 ? ids[0] : undefined);
  function explain(message: string) {
    if (!focusId) return;
    const c = by(focusId);
    warn("");
    retry("");
    input("");
    showLocal(false);
    update(
      [
        ...chat,
        { role: "user", content: message },
        {
          role: "assistant",
          local: true,
          refs: [c.id],
          content:
            "จากบทเรียนในเครื่อง · " +
            c.why +
            "\nเฉลย: " +
            c.a +
            (quiz.length ? "\nลองตอบด้วยคำของตัวเอง หรือกดดูเฉลยและไปต่อ" : ""),
        },
      ],
      quiz,
    );
  }
  async function send(message: string) {
    if (
      !ctrl.current &&
      focusId &&
      /^อธิบายง่ายs*ๆ$/.test(message.trim()) &&
      (quiz.length || wait || chat.at(-1)?.local)
    ) {
      explain(message);
      return;
    }

    if (
      quiz.length &&
      !ctrl.current &&
      /^(จำไม่ได้|ไม่รู้|ไม่ทราบ|นึกไม่ออก|ข้าม|ดูเฉลย|เฉลย|ตอบไม่ได้)(ครับ|ค่ะ|คะ|อะ|อ่ะ)?[.!?]*$/.test(
        message.replace(/\s/g, ""),
      )
    ) {
      reveal(message);
      return;
    }

    if (!message.trim() || ctrl.current) return;
    if (message === "ถามกลับ 3 ข้อ" && !quiz.length) {
      input("");
      warn("");
      retry("");
      const a = shuffle(ids),
        q = Array.from({ length: 3 }, (_, i) => a[i % a.length]);
      update(
        [
          ...chat,
          { role: "user", content: message },
          {
            role: "assistant",
            content: "ข้อ 1/3 · " + by(q[0]).quizPrompt,
            local: true,
          },
        ],
        q,
      );
      return;
    }
    if (wait) {
      warn("พักการส่งคำถาม AI ชั่วคราว");
      retry(message);
      return;
    }
    const ac = new AbortController();
    ctrl.current = ac;
    loading(true);
    input("");
    showLocal(false);
    const timeout = setTimeout(() => ac.abort(), 32000);
    warn("");
    retry(message);
    try {
      if (!navigator.onLine) throw Error("ออฟไลน์");
      const res = await fetch("/api/tutor", {
        method: "POST",
        signal: ac.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          ids,
          quiz: quiz[0],
          miss: round
            ? round.first.filter((x) => x.key !== 0 && ids.includes(x.id))
            : ids
                .filter((id) => data.wrong.includes(id))
                .flatMap(
                  (id) =>
                    data.history
                      .find((r) => r.miss.includes(id))
                      ?.first.filter((x) => x.id === id) || [],
                ),
          history: chat.slice(-6).map(({ role, content }) => ({
            role,
            content: content.slice(0, 1500),
          })),
        }),
      });
      if (!res.ok) {
        const { reason, seconds } = await res.json().catch(() => ({}));
        if (reason === "rate") setWait(seconds || 30);
        const hints: Record<string, string> = {
          quota: "โควตา Groq API ไม่พอ · ตรวจเครดิตและวงเงินของโปรเจกต์",
          auth: "Groq ปฏิเสธคีย์หรือสิทธิ์ใช้โมเดล",
          rate: "Groq รับคำขอมากเกินไป รอสักครู่แล้วลองใหม่",
          redis: "เชื่อมต่อระบบจำกัดคำขอไม่ได้",
          format: "รูปแบบคำตอบไม่ครบ ลองถามอีกครั้ง",
          timeout: "AI ใช้เวลาตอบนานเกินไป",
          provider: "เชื่อมต่อ Groq ไม่สำเร็จ",
        };
        throw Error(
          hints[reason] ||
            (res.status === 503
              ? "ยังไม่ได้ตั้งค่า Groq API หรือ Upstash"
              : res.status === 429
                ? "คำขอถี่เกินไป กรุณารอสักครู่"
                : res.status === 400
                  ? "ข้อมูลไม่ถูกต้อง กรุณาเลือกชุดบทเรียนใหม่"
                  : "บริการ AI ไม่พร้อม"),
        );
      }
      const r = await res.json(),
        a: Msg[] = [
          ...chat,
          { role: "user", content: message },
          { role: "assistant", content: r.answer, refs: r.refs },
        ];
      advance(a);
    } catch (e) {
      if (ac.signal.aborted) input(message);
      warn(
        ac.signal.aborted
          ? "ยกเลิกแล้ว"
          : e instanceof Error
            ? e.message
            : "เชื่อมต่อไม่ได้",
      );
    } finally {
      clearTimeout(timeout);
      ctrl.current = null;
      loading(false);
    }
  }
  const tools = [Lightbulb, Brain, BookMarked, SearchCheck, MessagesSquare];
  const matches = ids.map(by).filter((c) => search(c, find));
  const pending = (busy || error) && last;
  const messages: Msg[] = pending
    ? [...chat, { role: "user", content: last }]
    : chat;
  return (
    <section className="chatWindow" aria-label="ห้องแชตติวเตอร์">
      <div className="chatHead">
        <span className="botIcon">
          <Bot />
        </span>
        <div className="chatName">
          <strong>TiwOil AI</strong>
          <small>
            {busy
              ? "กำลังตอบ…"
              : quiz.length
                ? "แบบฝึกหัดทีละข้อ"
                : ids.length === 1
                  ? by(ids[0]).q
                  : "ผู้ช่วยทบทวนวิชาคอมพิวเตอร์"}
          </small>
        </div>
        <button
          title="เริ่มแชตใหม่"
          aria-label="เริ่มแชตใหม่"
          disabled={busy}
          onClick={reset}
        >
          <SquarePen />
        </button>
        <button
          title="ล้างประวัติ"
          aria-label="ล้างประวัติ"
          disabled={busy}
          onClick={() => {
            if (confirm("ลบประวัติแชตทั้งหมดในแท็บนี้?")) {
              reset();
              Object.keys(sessionStorage)
                .filter((k) => k.startsWith("chat:"))
                .forEach((k) => sessionStorage.removeItem(k));
            }
          }}
        >
          <Trash2 />
        </button>
      </div>
      <div className="chatFeed" role="log" ref={feed} aria-label="ข้อความ">
        {!messages.length && !error && (
          <div className="welcome">
            <Art i={1} />
            <h2>วันนี้อยากให้ช่วยติวเรื่องไหน?</h2>
            <p>
              {ids.length === 1
                ? by(ids[0]).q
                : "พิมพ์คำถาม หรือเลือกคำแนะนำด้านล่างเพื่อเริ่มคุย"}
            </p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={"msg " + m.role}>
            {m.role === "assistant" && (
              <span className="botIcon">
                {m.local ? <BookOpen /> : <Bot />}
              </span>
            )}
            <div className="bubble">
              {m.local && <small>แบบฝึกจากบทเรียน</small>}
              {m.content}
              {m.refs
                ?.filter((id) => by(id))
                .map((id) => (
                  <a
                    key={id}
                    href={link("study", [id], String(round?.time || ""))}
                  >
                    <BookOpen />
                    {by(id).q}
                  </a>
                ))}
            </div>
          </div>
        ))}
        {busy && (
          <div className="msg assistant" role="status">
            <span className="botIcon">
              <Bot />
            </span>
            <div className="bubble dots" aria-label="กำลังตอบ">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
        {error && (
          <div role="alert" className="chatError">
            <b>{error}</b>
            <div>
              {last && (
                <button disabled={wait > 0} onClick={() => send(last)}>
                  {wait ? "ลองใหม่ใน " + wait + " วิ" : "ลองใหม่"}
                </button>
              )}
              {focusId && !quiz.length && (
                <button onClick={() => explain("อธิบายง่าย ๆ")}>
                  อธิบายจากบทเรียน
                </button>
              )}
              <button onClick={() => showLocal(true)}>
                ใช้บทเรียนในเครื่องแทน
              </button>
            </div>
          </div>
        )}
      </div>
      {local && (
        <div className="localPane">
          <div>
            <b>บทเรียนในเครื่อง · ไม่ใช่ AI</b>
            <button onClick={() => showLocal(false)} aria-label="ปิดการค้นหา">
              <X />
            </button>
          </div>
          <input
            placeholder="ค้นหาในชุดนี้"
            value={find}
            onChange={(e) => query(e.target.value)}
          />
          <section>
            {!matches.length && "ไม่พบหัวข้อนี้"}
            {matches.map((c) => (
              <a
                className="line"
                key={c.id}
                href={link("study", [c.id], String(round?.time || ""))}
              >
                {c.q}
                <span className="blue">{c.a}</span>
              </a>
            ))}
          </section>
        </div>
      )}
      <div className="compose">
        {!quiz.length ? (
          <div className="prompts">
            {[
              "อธิบายง่าย ๆ",
              "ช่วยคิดวิธีจำ",
              "ขอตัวอย่าง",
              "ผิดตรงไหน",
              "ถามกลับ 3 ข้อ",
            ].map((t, i) => {
              const Icon = tools[i];
              return (
                <button key={t} disabled={busy} onClick={() => send(t)}>
                  <Icon />
                  {t}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="prompts">
            <button disabled={busy} onClick={() => explain("อธิบายง่าย ๆ")}>
              อธิบายง่าย ๆ
            </button>
            <button disabled={busy} onClick={() => reveal("จำไม่ได้")}>
              ดูเฉลยและไปต่อ
            </button>
            <button
              disabled={busy}
              onClick={() => {
                warn("");
                retry("");
                update(chat, []);
              }}
            >
              จบแบบฝึก
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <button
            type="button"
            aria-label="ค้นหาบทเรียนในเครื่อง"
            title="ค้นหาบทเรียนในเครื่อง"
            onClick={() => showLocal(!local)}
          >
            <BookOpen />
          </button>
          <textarea
            rows={1}
            ref={box}
            aria-label="ข้อความถึงติวเตอร์"
            placeholder={quiz.length ? "ตอบ หรือพิมพ์ จำไม่ได้" : "ถามติวเตอร์…"}
            value={text}
            maxLength={800}
            onChange={(e) => input(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                send(text);
              }
            }}
          />
          {busy ? (
            <button
              key="stop"
              type="button"
              aria-label="ยกเลิก"
              onClick={() => ctrl.current?.abort()}
            >
              <Square />
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              aria-label="ส่ง"
              disabled={!text.trim()}
            >
              <SendHorizontal />
            </button>
          )}
        </form>
        <small>ข้อความและบทเรียนที่เกี่ยวข้องจะส่งให้ Groq</small>
      </div>
    </section>
  );
}
