import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const base = process.env.TEST_URL || "http://localhost:3271";
try {
  const p = await b.newPage({ viewport: { width: 390, height: 840 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const go = async (path) => {
    await p.goto(base + path);
    await p.locator("main").waitFor();
  };
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  p.setDefaultTimeout(10000);
  await go("/study");
  await p.getByPlaceholder("ค้นหาคำถามหรือเฉลย").fill("Widgets");
  await p.locator("article").first().waitFor();
  assert.equal(await p.locator("article").count(), 1);
  await click("ซ่อนเฉลยทั้งหมด");
  await click("แสดงเฉลยทั้งหมด");
  await p.getByLabel("บันทึกหัวข้อ").click();
  await click("จำได้แล้ว");
  await p.getByLabel("สลับโหมดสี").click();
  await go("/progress");
  await p.getByText(/กดเอง.*1\/30/).waitFor();
  assert.equal(await p.locator(".dark").count(), 1);
  await go("/cheat-sheet");
  await p.getByLabel("กรอง", { exact: true }).click();await p.getByRole("option",{name:"รายการโปรด"}).click();
  await p.emulateMedia({ media: "print" });
  const pdf = await p.pdf({ format: "A4" });
  assert.ok(pdf.length > 5000);
  assert.equal(await p.locator("article").count(), 1);
  assert.ok(!(await p.locator("header").isVisible()));
  console.log("search, save, remember, dark mode, filtered A4 print passed");
  await p.emulateMedia({ media: "screen" });
  await go("/listen?ids=s8-3,s8-4");
  const play = p.getByRole("button", { name: "เริ่มฟัง" });
  await p.waitForFunction(() =>
    window.speechSynthesis?.getVoices().some((v) => v.lang === "th-TH"),
  );
  await play.click();
  await p.getByText("ลองนึกคำตอบ…").waitFor();
  await click("พัก");
  await p.waitForTimeout(5100);
  assert.ok(await p.getByText("ลองนึกคำตอบ…").isVisible());
  await click("ฟังต่อ");
  await p.locator("p.blue").waitFor();
  await p.getByText("2 / 2 ข้อ").waitFor();
  await p.getByRole("button", { name: "หยุด" }).click();
  await p.reload();
  await p.getByText("2 / 2 ข้อ").waitFor();
  console.log(
    "Thai speech synthesis events, pause/resume during delay, next, stop, saved position passed",
  );
  await go("/boss?ids=s8-3");
  await click("ยาก · 15 วิ · 2 ♥");
  await click("เริ่มสู้บอส · 1 ข้อ");
  await p.getByText(/หมดเวลา · Widgets/).waitFor({ timeout: 19000 });
  await p.getByText("♥ 1").waitFor();
  await p.keyboard.press("Enter");
  const i = (await p.locator(".option").allTextContents()).findIndex((t) =>
    t.includes("Widgets"),
  );
  await p.keyboard.press(String(i + 1));
  await p.getByText("ดูผล", { exact: false }).waitFor();
  await p.keyboard.press("Enter");
  await p.getByText("ชนะบอสแล้ว!").waitFor();
  assert.deepEqual(errors, []);
  console.log("hard timeout, hearts, keyboard retry passed");
} finally {
  await b.close();
}
