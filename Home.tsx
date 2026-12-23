import Meter from "./Meter";
import {
  Layers,
  Timer,
  Laptop,
  Smartphone,
  Monitor,
  ArrowRight,
  ChevronRight,
  Trophy,
  Bookmark,
  ClipboardList,
} from "lucide-react";
import { subjects, groups, cards, by, link, routes } from "./data";
import { Art } from "./Art";
import { names, Mistakes } from "./Shared";
import { initial, schema, type Props } from "./storage";
export function Home({ data: d }: Props) {
  const last = d.last && by(d.last),
    n = d.known.length,
    pct = Math.round((n / cards.length) * 100);
  return (
    <>
      <div className="hero">
        <div>
          <span className="tag">
            <Bookmark size={16} />{" "}
            {last ? "เรียนต่อจากครั้งล่าสุด" : "พร้อมเรียนรู้ไปด้วยกัน"}
          </span>
          <h1>{last ? last.title : "วันนี้มาอ่านสอบกัน!"}</h1>
          <p>{last ? last.q : `เลือกบทที่อยากทบทวน แล้วเริ่มฝึกไปทีละข้อ`}</p>
          <a className="btn" href={last ? link("study", [last.id]) : "/study"}>
            {last ? "เรียนต่อ" : "เริ่มทบทวน"}
            <ArrowRight />
          </a>
        </div>
      </div>
      <h2>โหมดการเรียน</h2>
      <div className="featurePair">
        <a className="examBanner reviewLink" href="/review">
          <Layers />
          <div>
            <strong>อ่านก่อนสอบ</strong>
            <small>อ่านสรุป · ปิดคำตอบฝึกจำ</small>
          </div>
          <ArrowRight />
        </a>
        <a className="examBanner" href="/exam">
          <Timer />
          <div>
            <strong>สอบจับเวลา</strong>
            <small>40 วินาทีต่อข้อ · แก้ตัวได้ 1 ครั้ง</small>
          </div>
          <ArrowRight />
        </a>
      </div>
      <div className="modes">
        {["ท้าทายด้วยข้อสอบ", "ถามได้ทุกข้อสงสัย", "ทบทวนด้วยเสียง", "อ่านเร็วก่อนสอบ"].map(
          (s, i) => (
            <a href={"/" + routes[i + 2]} key={s} className={"mode m" + i}>
              <Art i={i} />
              <strong>{names[i + 2]}</strong>
              <small>{s}</small>
              <ChevronRight className="corner" />
            </a>
          ),
        )}
      </div>
      <div className="columns">
        <section>
          <h2>
            {subjects[0]}{" "}
            <a href="/study">
              ดูคลังบทเรียน <ArrowRight />
            </a>
          </h2>
          <div className="panel list">
            {groups.map((group, i) => {
              const s = group.category.split(" • ")[1];
              const set = cards.filter((c) => c.group === group.id),
                Icon = [Monitor, Laptop, Smartphone][i % 3],
                k = set.filter((c) => d.known.includes(c.id)).length;
              return (
                <a
                  className="subject"
                  href={link(
                    "study",
                    set.map((c) => c.id),
                  )}
                  key={s}
                >
                  <span className={"badge m" + [1, 2, 3, 0][i % 4]}>
                    <Icon />
                  </span>
                  <div className="grow">
                    <strong>{s}</strong>
                    <small>{set.length} หัวข้อ</small>
                  </div>
                  <div className="track">
                    <small>
                      {k}/{set.length} หัวข้อ
                    </small>
                    <Meter max={set.length} value={k} label={s} />
                  </div>
                  <ChevronRight />
                </a>
              );
            })}
          </div>
        </section>
        <section>
          <h2>ภาพรวมของฉัน</h2>
          <div className="panel stats">
            <div className="row">
              <div
                className="ring"
                style={{ "--learned": pct + "%" } as React.CSSProperties}
              >
                <b>{pct}%</b>
              </div>
              <div>
                จำได้แล้ว
                <strong>
                  {n} / {cards.length} หัวข้อ
                </strong>
              </div>
            </div>
            <a href="/progress">
              <Trophy color="#efa313" />
              คะแนนดีที่สุด{" "}
              <b>
                {d.history.length
                  ? d.history.reduce((best, r) => Math.max(best, r.score), 0)
                  : "—"}
              </b>
            </a>
            <a href="/study?filter=saved">
              <Bookmark color="#2563eb" />
              หัวข้อที่บันทึก <b>{d.saved.length}</b>
            </a>
          </div>
        </section>
      </div>
      <h2>หัวข้อที่ควรทบทวน</h2>
      <div className="panel">
        <Mistakes ids={d.wrong} />
      </div>
    </>
  );
}
export function Progress({ data: d, save }: Props) {
  function replace(v: typeof d) {
    if (confirm("เขียนทับข้อมูลการเรียนทั้งหมดในเบราว์เซอร์นี้?")) save(v);
  }
  return (
    <>
      <h2>
        จำได้แล้ว (กดเอง) {d.known.length}/{cards.length}
      </h2>
      <div className="panel">
        ความแม่นยำจากคำตอบครั้งแรก
        {groups.map((g) => {
          const a = d.history
              .flatMap((r) => r.first)
              .filter((x) => by(x.id).group === g.id),
            n = a.filter((x) => !x.key).length;
          return (
            <div className="line" key={g.id}>
              {g.category} ·{" "}
              {a.length
                ? Math.round((n / a.length) * 100) +
                  "% (" +
                  n +
                  "/" +
                  a.length +
                  ")"
                : "ยังไม่ได้ฝึก"}
            </div>
          );
        })}
      </div>
      <h2>ยังตอบผิดล่าสุด</h2>
      <div className="panel">
        <Mistakes ids={d.wrong} />
      </div>
      {!!d.exams?.length && (
        <>
          <h2>ประวัติสอบจับเวลา</h2>
          <div className="panel">
            {d.exams.map((r) => (
              <div className="line" key={r.time}>
                {new Date(r.time).toLocaleString("th-TH")} · ถูก{" "}
                {r.right + r.fixed}/{r.total} ข้อ · ครั้งแรก {r.right} · แก้ตัว{" "}
                {r.fixed}
              </div>
            ))}
          </div>
        </>
      )}
      <h2>ประวัติการเล่น</h2>
      <div className="panel">
        {!d.history.length && "ยังไม่มีประวัติ"}
        {d.history.map((r) => (
          <a key={r.time} className="line" href={"/boss?result=" + r.time}>
            <ClipboardList /> {new Date(r.time).toLocaleString("th-TH")} ·{" "}
            {r.win ? "ชนะ" : "แพ้"} · {r.score} คะแนน · ถูกครั้งแรก {r.correct}/
            {r.first.length}
          </a>
        ))}
      </div>
      <h2>ข้อมูลอยู่ในเบราว์เซอร์นี้</h2>
      <div className="row">
        <a
          className="btn"
          download="TiwOil.json"
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(d))
          }
        >
          ส่งออก JSON
        </a>
        <label className="btn">
          นำเข้า JSON
          <input
            className="w-32"
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                try {
                  replace(schema.parse(JSON.parse(await f.text())));
                } catch {
                  alert("รูปแบบข้อมูลไม่ถูกต้อง");
                }
            }}
          />
        </label>
        <button onClick={() => replace(initial)}>รีเซ็ตการเรียน</button>
      </div>
    </>
  );
}
