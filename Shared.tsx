import {
  Layers,
  Timer,
  Swords,
  Bot,
  Headphones,
  NotepadText,
  BookOpen,
  ChartNoAxesColumn,
  LayoutDashboard,
} from "lucide-react";
import { routes, link, by, choices } from "./data";
import type { Round } from "./storage";
export const names = [
  "หน้าหลัก",
  "คลังบทเรียน",
  "สู้บอส",
  "ติวเตอร์ AI",
  "ฟังบทเรียน",
  "ชีทสรุป",
  "ความคืบหน้า",
  "สอบจับเวลา",
  "อ่านก่อนสอบ",
];
export const icons = [
  LayoutDashboard,
  BookOpen,
  Swords,
  Bot,
  Headphones,
  NotepadText,
  ChartNoAxesColumn,
  Timer,
  Layers,
];
export function Actions({
  ids,
  round,
  skip,
}: {
  ids: string[];
  round?: Round;
  skip?: string;
}) {
  return (
    <div className="row actions">
      {[8, 7, 2, 3, 4, 5].map((i) => {
        const Icon = icons[i];
        return (
          routes[i] !== skip && (
            <a key={i} href={link(routes[i], ids, String(round?.time || ""))}>
              <Icon />
              {round && i < 7
                ? ["", "", "ฝึกข้อที่พลาด", "ถาม AI", "ฟังชุดนี้", "เปิดชีทชุดนี้"][i]
                : names[i]}
            </a>
          )
        );
      })}
    </div>
  );
}
export function Mistakes({ ids, round }: { ids: string[]; round?: Round }) {
  return ids.length ? (
    <>
      <Actions ids={ids} round={round} />
      {ids.map((id) => (
        <a
          className="line"
          key={id}
          href={link("study", [id], String(round?.time || ""))}
        >
          <b>{by(id).q}</b>
          {round && (
            <small>
              คำตอบครั้งแรก:{" "}
              {choices(by(id))[round.first.find((x) => x.id === id)?.key ?? -1]
                ?.text || "หมดเวลา"}
            </small>
          )}
          <div className="blue">เฉลย: {by(id).a}</div>
        </a>
      ))}
    </>
  ) : (
    <p>ไม่มีข้อที่พลาด</p>
  );
}
