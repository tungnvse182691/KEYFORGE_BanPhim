import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";
process.env.TEMP = process.env.TMP = resolve(".tmp");
mkdirSync(".tmp", { recursive: true });
const orbit = process.argv.includes("--orbit");

const server = await createServer({
  server: { host: "127.0.0.1", port: 5193, hmr: false, watch: null },
  cacheDir: ".tmp/cinema-vite",
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1500, height: 1150 },
  });
  page.on("pageerror", console.error);
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  for (const model of orbit ? ["nhom", "bien", "gach"] : ["nhom"]) {
    const folder = orbit
      ? "public/orbit" + (model === "nhom" ? "" : "/" + model)
      : "public/cinema";
    mkdirSync(folder, { recursive: true });
    await page.goto(
      server.resolvedUrls.local[0] + "scripts/cinema.html?model=" + model,
    );
    await page.waitForFunction(() => window.shoot !== undefined);
    for (const i of orbit
      ? Array.from({ length: 49 }, (_, i) => i)
      : new Set([
          0,
          96,
          48,
          24,
          72,
          ...Array.from({ length: 97 }, (_, i) => i),
        ])) {
      const data = await page.evaluate(
        ([i, orbit]) => window.shoot(i, orbit),
        [i, orbit],
      );
      const file = Buffer.from(data.split(",")[1], "base64");
      writeFileSync(folder + "/" + String(i).padStart(3, "0") + ".webp", file);
      console.log(i, file.length);
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
