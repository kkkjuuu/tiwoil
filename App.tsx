"use client";
import { SlidersHorizontal, ChevronDown } from "lucide-react";
import Review from "./Review";
import Exam from "./Exam";
import Picker from "./Picker";
import { useState, useEffect, useRef } from "react";
import {
  Moon,
  Sun,
  GraduationCap,
  CloudCheck,
  CloudDownload,
  Ellipsis,
  Search,
  ArrowLeft,
} from "lucide-react";
import {
  by,
  cards,
  groups,
  subjects,
  routes,
  search,
  link,
  priority,
} from "./data";
import { initial, schema, type Data } from "./storage";
import { names, icons, Actions } from "./Shared";
import { Home, Progress } from "./Home";
import Study from "./Study";
import Boss from "./Boss";
import Listen from "./Listen";
import Tutor from "./Tutor";
export default function App({ page }: { page: string }) {
  const [data, set] = useState(initial),
    ref = useRef(initial),
    [params, init] = useState<URLSearchParams>(),
    [error, warn] = useState(""),
    [offline, status] = useState("เตรียมออฟไลน์"),
    [menu, more] = useState(false),
    [playing, play] = useState(false);
  function save(patch: Partial<Data>) {
    const d = { ...ref.current, ...patch };
    ref.current = d;
    set(d);
    try {
      localStorage.setItem("tiw-computer", JSON.stringify(d));
    } catch {
      warn("บันทึกไม่ได้ กรุณาส่งออกข้อมูลที่หน้าความคืบหน้า");
    }
  }
  async function cache() {
    try {
      status("กำลังดาวน์โหลด");
      if (process.env.NODE_ENV !== "production") {
        status("ออฟไลน์เฉพาะ Production");
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const sw = await navigator.serviceWorker.ready;
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) =>
        status(e.data ? "พร้อมออฟไลน์" : "ลองดาวน์โหลดใหม่");
      sw.active?.postMessage("sync", [ch.port2]);
    } catch {
      status("ลองดาวน์โหลดใหม่");
    }
  }
  useEffect(() => {
    let d = initial;
    try {
      d = schema.parse(
        JSON.parse(localStorage.getItem("tiw-computer") || "null") ??
          previousProgress(),
      );
    } catch {
      warn("โหลดข้อมูลไม่ได้ กรุณาตรวจพื้นที่เบราว์เซอร์หรือนำเข้าใหม่");
    }
    ref.current = d;
    set(d);
    init(new URLSearchParams(location.search));
    cache();
  }, []);
  if (!params)
    return (
      <div className="boot" role="status">
        กำลังเปิดบทเรียน…
      </div>
    );
  const ready = offline.startsWith("พร้อม"),
    idx = routes.indexOf(page);
  const nav = (i: number) => {
    const Icon = icons[i];
    return (
      <a
        key={i}
        aria-current={idx === i ? "page" : undefined}
        href={"/" + routes[i]}
      >
        <Icon />
        {names[i]}
      </a>
    );
  };
  return (
    <div className={data.dark ? "shell dark" : "shell"}>
      <aside className={menu ? "visible" : ""}>
        <a className="logo" href="/">
          <span>
            <GraduationCap />
          </span>
          TiwOil
        </a>
        <nav>
          {[0, 1].map(nav)}
          <small>โหมดการเรียน</small>
          {[8, 7, 2, 3, 4, 5].map(nav)}
          <hr />
          {nav(6)}
        </nav>
        <div className="bottom">
          ข้อมูลการเรียนบันทึกไว้
          <br />
          ในเบราว์เซอร์นี้
        </div>
      </aside>
      {menu && (
        <button
          className="veil"
          aria-label="ปิดเมนู"
          onClick={() => more(false)}
        />
      )}
      <nav className="mobile">
        {[0, 1, 7, 2].map(nav)}
        <button onClick={() => more(!menu)}>
          <Ellipsis />
          เพิ่มเติม
        </button>
      </nav>
      <main className={page === "tutor" ? "tutorPage" : ""}>
        <header>
          <strong>{idx === 0 ? "TiwOil" : names[idx]}</strong>
          <button className="status" onClick={cache}>
            {ready ? <CloudCheck /> : <CloudDownload />}
            <span>{offline}</span>
          </button>
          <button
            aria-label="สลับโหมดสี"
            onClick={() => save({ dark: !data.dark })}
          >
            {data.dark ? <Sun /> : <Moon />}
          </button>
        </header>
        {error && <p role="alert">{error}</p>}
        {!page ? (
          <Home data={data} save={save} ids={[]} />
        ) : page === "progress" ? (
          <Progress data={data} save={save} ids={[]} />
        ) : (
          <Workspace {...{ data, save, params, page, playing, play }} />
        )}
      </main>
    </div>
  );
}
function Workspace({
  data,
  save,
  params,
  page,
  playing,
  play,
}: {
  data: Data;
  save: (p: Partial<Data>) => void;
  params: URLSearchParams;
  page: string;
  playing: boolean;
  play: (b: boolean) => void;
}) {
  const sheet = page === "cheat-sheet",
    boss = page === "boss",
    result = params.get("result"),
    round = data.history.find((r) => String(r.time) === params.get("round"));
  const [scope, change] = useState(() =>
    params.has("ids")
      ? [
          ...new Set(
            params
              .get("ids")!
              .split(",")
              .filter((id) => by(id)),
          ),
        ]
      : page === "listen" && data.playlist.length
        ? data.playlist
        : cards.map((c) => c.id),
  );
  const [showFilters, displayFilters] = useState(false);
  const [filter, limit] = useState(params.get("filter") || ""),
    [q, query] = useState(""),
    [quick, fast] = useState(false),
    [topic, pick] = useState(""),
    [marked, mark] = useState<string[]>([]);
  const pool = cards.filter(
    (c) =>
      scope.includes(c.id) &&
      search(c, q) &&
      (filter === "saved"
        ? data.saved.includes(c.id)
        : filter === "wrong"
          ? data.wrong.includes(c.id)
          : filter === "unknown"
            ? !data.known.includes(c.id)
            : true),
  );
  const ids = pool
    .filter(
      (c) =>
        (!topic || c.id === topic) &&
        (!quick ||
          pool
            .filter((x) => x.group === c.group)
            .sort(
              (a, b) =>
                Number(priority.includes(b.id)) -
                Number(priority.includes(a.id)),
            )
            .indexOf(c) < 3),
    )
    .map((c) => c.id);
  const props = { data, save, ids, round };
  const selected = groups
    .filter((g) => g.cards.every((c) => scope.includes(c.id)))
    .map((g) => g.id);
  const sub = subjects.find(
    (s) =>
      cards.filter((c) => c.subject === s).length === scope.length &&
      scope.every((id) => by(id).subject === s),
  );
  const single =
    selected.length === 1 &&
    groups.find((g) => g.id === selected[0])?.cards.length === scope.length;
  function reset(a: string[]) {
    change(a);
    limit("");
    query("");
    pick("");
  }
  const chosen = ids.filter((id) => marked.includes(id));
  function transfer() {
    return (
      <Actions ids={chosen.length ? chosen : ids} round={round} skip={page} />
    );
  }
  return (
    <>
      {!playing && !result && (
        <>
          {page === "tutor" && (
            <div className="contextBar">
              {round && (
                <a className="btn" href={"/boss?result=" + round.time}>
                  <ArrowLeft />
                  กลับไปผลรอบนี้
                </a>
              )}
              <button
                aria-expanded={showFilters}
                onClick={() => displayFilters(!showFilters)}
              >
                <SlidersHorizontal />
                <span>
                  {topic
                    ? by(topic)?.q
                    : single
                      ? by(scope[0])?.title
                      : "เลือกบทเรียนและหัวข้อ"}
                </span>
                <ChevronDown />
              </button>
              <small>{ids.length} หัวข้อ</small>
            </div>
          )}
          <div
            hidden={page === "tutor" && !showFilters}
            className={"panel tools filterPanel " + page}
          >
            {scope.length === 1 && by(scope[0]) && (
              <div className="row">
                <b>
                  {by(scope[0]).subject} · {by(scope[0]).title}
                </b>
                <button
                  onClick={() =>
                    reset(
                      cards
                        .filter((c) => c.group === by(scope[0]).group)
                        .map((c) => c.id),
                    )
                  }
                >
                  เปิดทั้งบท
                </button>
              </div>
            )}
            {round && page !== "tutor" && (
              <a className="btn" href={"/boss?result=" + round.time}>
                <ArrowLeft />
                กลับไปผลรอบนี้
              </a>
            )}
            <div className="row">
              {subjects.length > 1 && (
                <Picker
                  aria-label="วิชา"
                  value={scope.length === cards.length ? "" : sub || "-"}
                  onChange={(e) =>
                    reset(
                      cards
                        .filter(
                          (c) =>
                            !e.target.value || c.subject === e.target.value,
                        )
                        .map((c) => c.id),
                    )
                  }
                >
                  <option value="">ทุกวิชา</option>
                  <option value="-" disabled>
                    ชุดที่เลือก ({scope.length})
                  </option>
                  {subjects.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Picker>
              )}
              {!boss && (
                <Picker
                  aria-label="หมวด"
                  value={single ? selected[0] : ""}
                  onChange={(e) =>
                    reset(
                      cards
                        .filter(
                          (c) =>
                            !e.target.value ||
                            e.target.value === "all" ||
                            c.group === e.target.value,
                        )
                        .map((c) => c.id),
                    )
                  }
                >
                  <option value="">เลือกบทเรียน</option>
                  <option value="all">ทุกบทเรียน</option>
                  {groups.map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.category.split(" • ")[1]}
                    </option>
                  ))}
                </Picker>
              )}
              <Picker
                aria-label="กรอง"
                value={filter}
                onChange={(e) => {
                  limit(e.target.value);
                  pick("");
                }}
              >
                <option value="">ทุกหัวข้อ</option>
                <option value="saved">รายการโปรด</option>
                <option value="unknown">ยังจำไม่ได้</option>
                <option value="wrong">ยังตอบผิด</option>
              </Picker>
              {!boss && (
                <label className="search">
                  <Search />
                  <input
                    value={q}
                    placeholder="ค้นหาคำถามหรือเฉลย"
                    onChange={(e) => {
                      query(e.target.value);
                      pick("");
                    }}
                  />
                </label>
              )}
              {page === "tutor" && (
                <Picker
                  aria-label="เลือกหัวข้อ"
                  value={topic}
                  onChange={(e) => pick(e.target.value)}
                >
                  <option value="">เลือกหัวข้อสนทนา</option>
                  {pool.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.q}
                    </option>
                  ))}
                </Picker>
              )}
              <button onClick={() => reset(cards.map((c) => c.id))}>
                ล้างตัวกรอง
              </button>
            </div>
            {boss && (
              <div className="row chapters">
                {groups.map((g) => (
                  <button
                    key={g.id}
                    aria-pressed={selected.includes(g.id)}
                    onClick={() =>
                      change(
                        selected.includes(g.id)
                          ? scope.filter((id) => by(id).group !== g.id)
                          : [
                              ...new Set([
                                ...scope,
                                ...g.cards.map((c) => c.id),
                              ]),
                            ],
                      )
                    }
                  >
                    {g.category.split(" • ")[1]}
                  </button>
                ))}
                <button onClick={() => change([])}>ไม่เลือกทั้งหมด</button>
              </div>
            )}
            {sheet && (
              <div className="row">
                <button aria-pressed={quick} onClick={() => fast(true)}>
                  อ่านเร็ว 5 นาที
                </button>
                <button aria-pressed={!quick} onClick={() => fast(false)}>
                  ครบทุกหัวข้อ
                </button>
              </div>
            )}
            <div className="row">
              <b>{ids.length} หัวข้อ</b>
              {!!chosen.length && (
                <button onClick={() => mark([])}>
                  เลือก {chosen.length} ข้อ · ล้าง
                </button>
              )}
              {!!ids.length && (
                <details className="switchModes" open={!!chosen.length}>
                  <summary>
                    {chosen.length ? "ฝึกชุดที่เลือก" : "เปิดชุดนี้ในโหมดอื่น"}
                  </summary>
                  {transfer()}
                </details>
              )}
            </div>
            {page === "tutor" && (
              <button className="primary" onClick={() => displayFilters(false)}>
                กลับไปแชต
              </button>
            )}
          </div>
        </>
      )}
      {!ids.length && !result && !playing ? (
        <div className="panel">
          ไม่พบหัวข้อที่ตรงกัน{" "}
          <a
            className="btn"
            href={link(
              page,
              cards.map((c) => c.id),
            )}
          >
            ดูทุกหัวข้อ
          </a>
        </div>
      ) : page === "review" ? (
        <Review key={ids.join()} {...props} />
      ) : page === "exam" ? (
        <Exam {...props} play={play} />
      ) : boss ? (
        <Boss {...props} play={play} result={result} />
      ) : page === "listen" ? (
        <Listen key={ids.join()} {...props} />
      ) : page === "tutor" ? (
        <Tutor key={ids.join()} {...props} />
      ) : (
        <Study
          key={ids.join()}
          {...props}
          marked={marked}
          mark={mark}
          sheet={sheet}
        />
      )}
    </>
  );
}

function previousProgress() {
  const d: Data = JSON.parse(localStorage.getItem("tiw") || "null") ?? initial;
  const keep = (id: string) => !!by(id);
  return {
    ...d,
    saved: d.saved.filter(keep),
    known: d.known.filter(keep),
    wrong: d.wrong.filter(keep),
    playlist: d.playlist.filter(keep),
    last: d.last && by(d.last) ? d.last : null,
    position: d.position && by(d.position) ? d.position : null,
    history: d.history.filter((r) => r.ids.every(keep)),
  };
}
