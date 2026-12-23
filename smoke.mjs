import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const base = process.env.TEST_URL || "http://localhost:3271";
  for (const width of [360, 1340]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 },
    });
    await context.addInitScript(() =>
      Object.defineProperty(window, "speechSynthesis", { value: undefined }),
    );
    const p = await context.newPage(),
      errors = [];
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => errors.push(e.message));
    const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
    const click = (t) => p.getByText(t, { exact: false }).first().click();
    const go = async (url) => {
      await p.goto(base + url);
      await p.locator("main").waitFor();
    };
    for (const url of [
      "/",
      "/study?ids=s8-3",
      "/listen","/review",
      "/cheat-sheet",
      "/tutor",
      "/progress",
      "/boss",
    ]) {
      await go(url);
      await p.reload();
      await p.locator("main").waitFor();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + url,
      );
      if (url.includes("study")) await see("Widgets");
      if (url === "/listen") await see("AI · เสียงหญิง");
    }
    await go("/boss?ids=s8-3");
    await click("เริ่มสู้บอส");
    await p.locator(".option").filter({ hasNotText: "Widgets" }).first().click();
    await click("ข้อต่อไป");
    await p.locator(".option").filter({ hasText: "Widgets" }).click();
    await click("ดูผล");
    await see("ชนะบอสแล้ว");
    const result = p.url();
    for (const [name, path] of [
      ["ถาม AI", "tutor"],
      ["ฟังชุดนี้", "listen"],
      ["เปิดชีทชุดนี้", "cheat-sheet"],
    ]) {
      await click(name);
      await p.waitForURL("**/" + path + "?**");
      await see("1 หัวข้อ");
      assert.equal(new URL(p.url()).searchParams.get("ids"), "s8-3");
      if (path === "tutor") {
        await click("ผิดตรงไหน");
        await see("ใช้บทเรียนในเครื่องแทน");
      }
      await click("กลับไปผลรอบนี้");
      await p.waitForURL(result);
    }
    await click("ฝึกข้อที่พลาด");
    await click("เริ่มสู้บอส");
    await p.locator(".option").filter({ hasText: "Widgets" }).click();
    await click("ดูผล");
    await see("ดีขึ้น 1 ข้อ");
    await see("พร้อมออฟไลน์");
    await context.setOffline(true);
    await go("/study?ids=s8-3");
    await see("Widgets");
    await p.reload();
    await see("Widgets");
    assert.deepEqual(errors, []);
    console.log(
      width,
      "passed: routes, reload, no voice, retry, three handoffs, fallback, offline",
    );
    await context.close();
  }
} finally {
  await browser.close();
}
