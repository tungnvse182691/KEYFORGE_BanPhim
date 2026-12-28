import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".tmp", { recursive: true });
process.env.TEMP = process.env.TMP = process.cwd() + "/.tmp";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  for (const [name, width, height] of [
    ["desktop", 1440, 900],
    ["mobile", 390, 844],
  ]) {
    const page = await b.newPage({ viewport: { width, height } });
    page.on("pageerror", (e) => console.log(e.message.slice(0, 350)));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 250));
    });
    await page.goto("http://localhost:5173");
    await page.waitForSelector("canvas", { timeout: 30000 });
    await page.waitForTimeout(6000);
    console.log(
      name,
      await page.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
    await page.screenshot({
      path: "screenshots/stage0-hero-" + name + ".png",
      timeout: 60000,
    });
    await page.close();
  }
} finally {
  await b.close();
}
