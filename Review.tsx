import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Eye,
  EyeOff,
  Bookmark,
  Check,
  RotateCcw,
  BookOpen,
  Timer,
  Layers,
} from "lucide-react";
import { by, link, priority } from "./data";
import { type Props, toggle } from "./storage";
import Meter from "./Meter";

export default function Review({ ids, data, save }: Props) {
  const core = ids.filter((id) => priority.includes(id));
  const [fast, mode] = useState(false),
    [test, hide] = useState(false),
    [show, reveal] = useState(false),
    [pos, set] = useState(Math.max(0, ids.indexOf(data.review || "")));
  const deck = fast ? core : ids;
  const remaining = deck.filter((x) => !data.known.includes(x));
  const id = deck[pos],
    c = by(id);
  function go(i: number) {
    set(i);
    reveal(false);
    save({ review: deck[i] || null });
  }
  function change(short: boolean) {
    mode(short);
    set(0);
    reveal(false);
    save({ review: (short ? core : ids)[0] });
  }
  return (
    <section className="panel reading">
      <div className="readingTop">
        <div>
          <small>อ่านก่อนสอบ</small>
          <strong>{fast ? "เน้นจุดสำคัญ" : "ทบทวนทีละเรื่อง"}</strong>
        </div>
        <div className="segment">
          <button aria-pressed={!fast} onClick={() => change(false)}>
            ครบ {ids.length} ข้อ
          </button>
          {core.length > 0 && core.length !== ids.length && (
            <button aria-pressed={fast} onClick={() => change(true)}>
              เน้น {core.length} ข้อ
            </button>
          )}
        </div>
      </div>
      {!c ? (
        <div className="readEnd">
          <Layers />
          <h2>อ่านครบ {deck.length} เรื่องแล้ว</h2>
          <p>
            จำได้แล้ว {deck.length - remaining.length} เรื่อง · เหลือทวน{" "}
            {remaining.length} เรื่อง
          </p>
          <div className="row">
            <button onClick={() => go(0)}>
              <RotateCcw />
              อ่านอีกครั้ง
            </button>
            {remaining.length > 0 && (
              <a className="btn" href={link("review", remaining)}>
                ทวนข้อที่ยังจำไม่ได้
              </a>
            )}
            <a className="btn primary" href={link("exam", deck)}>
              <Timer />
              ลองสอบชุดนี้
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="readCount">
            <span>{c.title}</span>
            <b>
              {pos + 1} / {deck.length}
            </b>
          </div>
          <Meter value={pos + 1} max={deck.length} label="ความคืบหน้าการอ่าน" />
          <div className="readPaper" key={id}>
            <div className="row">
              <button
                aria-pressed={test}
                onClick={() => {
                  hide(!test);
                  reveal(false);
                }}
              >
                {test ? <Eye /> : <EyeOff />}
                {test ? "อ่านพร้อมคำตอบ" : "ปิดคำตอบเพื่อฝึกจำ"}
              </button>
              <button
                aria-label="บันทึกหัวข้อ"
                aria-pressed={data.saved.includes(id)}
                onClick={() => save({ saved: toggle(data.saved, id) })}
              >
                <Bookmark />
              </button>
            </div>
            <h2>{c.prompt}</h2>
            {!test || show ? (
              <div className="readNote">
                <div className="readAnswer">
                  <b>คำตอบตามข้อสอบ (เฉลยเบื้องต้น)</b>
                  {c.exam && (
                    <div className="readOriginal">
                      <span className="letter">{c.exam.letter}</span>
                      <strong>{c.exam.original["กขคง".indexOf(c.exam.letter)]}</strong>
                    </div>
                  )}
                  {(!c.exam || c.exam.original["กขคง".indexOf(c.exam.letter)] !== c.a) && (
                    <p>{c.a}</p>
                  )}
                </div>
                <b>สรุปจำง่าย</b>
                <p>{c.note}</p>
              </div>
            ) : (
              <button className="revealNote" onClick={() => reveal(true)}>
                <Eye />
                เปิดคำตอบ
              </button>
            )}
          </div>
          <div className="readNav">
            <button
              aria-label="ก่อนหน้า"
              disabled={!pos}
              onClick={() => go(pos - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-pressed={data.known.includes(id)}
              onClick={() => save({ known: toggle(data.known, id), last: id })}
            >
              <Check />
              จำได้แล้ว
            </button>
            <button className="primary" onClick={() => go(pos + 1)}>
              {pos === deck.length - 1 ? "ดูสรุป" : "ถัดไป"}
              <ChevronRight />
            </button>
          </div>
          <div className="row readLinks">
            <a className="btn" href={link("listen", [id])}>
              <Headphones />
              ฟังข้อนี้
            </a>
            <a className="btn" href={link("listen", deck)}>
              <Headphones />
              ฟังทั้งชุด
            </a>
            <a className="btn" href={link("study", [id])}>
              <BookOpen />
              โจทย์เต็ม
            </a>
          </div>
          <small>สรุปจากบทเรียนและแนวเฉลยเบื้องต้น ไม่ใช่เฉลยทางการ</small>
        </>
      )}
    </section>
  );
}
