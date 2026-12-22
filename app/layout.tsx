import "@fontsource-variable/noto-sans-thai";
import "./style.css";
import "./polish.css";
import "./chat.css";
import "./exam.css";
import "./motion.css";
export const metadata = {
  title: "TiwOil • เพื่อนอ่านสอบ",
  description: "ทบทวนบทเรียน ฝึกสู้บอส และติดตามผลการเรียน",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
