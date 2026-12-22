import {
  Bookmark,
  Check,
  Printer,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Link2,
  Ellipsis,
  ArrowUp,
} from "lucide-react";
import { useState, useEffect } from "react";
import { by, groups, link } from "./data";
import { toggle, type Props } from "./storage";
import { Actions } from "./Shared";
export default function Study({
  data: d,
  save,
  ids,
  round,
  sheet,
  marked,
  mark,
}: { sheet: boolean; marked: string[]; mark: (a: string[]) => void } & Props) {
  const [picked, choose] = useState<Record<string, string>>({});
  const [expanded, expand] = useState<string[]>([]);
  const current = ids.length === 1 && !sheet ? ids[0] : null;
  useEffect(() => {
    if (current && d.last !== current) save({ last: current });
  }, [current, d.last, save]);
  const [open, set] = useState<string[]>(sheet || ids.length === 1 ? ids : []),
    all = ids.every((x) => open.includes(x));
  return (
    <>
      <div className="row tools">
        <button
          onClick={() => {
            set(all ? [] : ids);
            choose({});
          }}
        >
          {all ? <EyeOff /> : <Eye />}
          {all ? "ซ่อน" : "แสดง"}เฉลยทั้งหมด
        </button>
        <button onClick={() => window.print()}>
          <Printer />
          พิมพ์ / PDF
        </button>
      </div>
      {groups.map((g) => {
        const list = ids.map(by).filter((c) => c.group === g.id);
        return (
          list.length > 0 && (
            <section key={g.id}>
              <h2 className="chapter">{g.category.split(" • ")[1]}</h2>
              {list[0].exam && (
                <p className="subnote">เฉลยเบื้องต้น · ไฟล์ข้อสอบไม่มีเฉลยทางการ</p>
              )}
              {sheet && (
                <div className="tablehead">
                  <b>คำสำคัญ</b>
                  <b>คำตอบสั้น</b>
                  <b>จุดจำ / มักสับสน</b>
                </div>
              )}
              {list.map((c) => {
                const id = c.id,
                  show = open.includes(id);
                return (
                  <article
                    key={id}
                    className={sheet ? "sheet" : "panel lesson"}
                  >
                    <button
                      className="question"
                      aria-expanded={show}
                      onClick={() => {
                        set(toggle(open, id));
                        choose({ ...picked, [id]: "" });
                        save({ last: id });
                      }}
                    >
                      <strong>
                        <em className="num">{id.split("-")[1]}</em>
                        {c.q}
                      </strong>
                      <span>{show ? <ChevronUp /> : <ChevronDown />}</span>
                    </button>
                    {!sheet && c.exam && (
                      <div className="practice">
                        {c.exam.original.map((o, i) => {
                          const letter = "กขคง"[i],
                            right = c.exam?.letter === letter,
                            selected = picked[id] === letter;
                          return (
                            <button
                              key={i}
                              className={
                                show && right
                                  ? "right"
                                  : show && selected
                                    ? "missed"
                                    : ""
                              }
                              aria-pressed={selected}
                              onClick={() => {
                                choose({ ...picked, [id]: letter });
                                if (!show) set([...open, id]);
                                save({ last: id });
                              }}
                            >
                              <span className="letter">{letter}</span>
                              <span>{o}</span>
                              {show && right && <Check />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {show ? (
                      <>
                        <b className="blue" role="status">
                          {!sheet &&
                            (picked[id]
                              ? picked[id] === c.exam?.letter
                                ? "ถูกต้อง · "
                                : "ยังไม่ถูก · เฉลย "
                              : "เฉลย ")}
                          {!sheet && c.exam ? c.exam.letter + ". " : ""}
                          {sheet ? c.short : c.a}
                        </b>
                        {(sheet || c.exam) && <p>{c.why}</p>}
                      </>
                    ) : (
                      sheet && <span>แตะเพื่อดู</span>
                    )}
                    <div className="row controls">
                      {!sheet && (
                        <button
                          className="reveal"
                          aria-expanded={show}
                          onClick={() => {
                            set(toggle(open, id));
                            choose({ ...picked, [id]: "" });
                            save({ last: id });
                          }}
                        >
                          {show ? "ซ่อนเฉลย" : "ดูเฉลย"}
                        </button>
                      )}
                      {sheet ? (
                        <a
                          className="btn"
                          href={link("study", [id], String(round?.time || ""))}
                        >
                          อ่านเต็ม
                        </a>
                      ) : (
                        <>
                          <button
                            aria-label="บันทึกหัวข้อ"
                            aria-pressed={d.saved.includes(id)}
                            onClick={() => save({ saved: toggle(d.saved, id) })}
                          >
                            <Bookmark />
                          </button>
                          <button
                            aria-pressed={d.known.includes(id)}
                            onClick={() =>
                              save({ known: toggle(d.known, id), last: id })
                            }
                          >
                            <Check />
                            จำได้แล้ว
                          </button>
                        </>
                      )}
                      <button
                        aria-pressed={marked.includes(id)}
                        onClick={() => mark(toggle(marked, id))}
                      >
                        {marked.includes(id) ? "เลือกแล้ว" : "+ เข้าชุด"}
                      </button>
                      <button
                        className="moreTools"
                        aria-label="เครื่องมือสำหรับข้อนี้"
                        aria-expanded={expanded.includes(id)}
                        onClick={() => expand(toggle(expanded, id))}
                      >
                        <Ellipsis />
                      </button>
                      {expanded.includes(id) && (
                        <div className="moreBox">
                          {!sheet && (
                            <a
                              className="btn"
                              href={link(
                                "study",
                                [id],
                                String(round?.time || ""),
                              )}
                            >
                              <Link2 />
                              ลิงก์ข้อนี้
                            </a>
                          )}
                          <Actions
                            ids={[id]}
                            skip={sheet ? "cheat-sheet" : ""}
                            round={round}
                          />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              <button
                className="toTop"
                aria-label="กลับขึ้นด้านบน"
                onClick={() =>
                  window.scrollTo({
                    top: 0,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  })
                }
              >
                <ArrowUp /> กลับขึ้นด้านบน
              </button>
            </section>
          )
        );
      })}
    </>
  );
}
