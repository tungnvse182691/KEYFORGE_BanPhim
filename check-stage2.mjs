import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".tmp", { recursive: true });
process.env.TEMP = process.env.TMP = process.cwd() + "/.tmp";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const url = "http://localhost:5173";
const errors = [];
const run = (name) => process.argv.length === 2 || process.argv.includes(name);
async function open(path = "", mobile = false) {
  const p = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    hasTouch: mobile,
  });
  p.setDefaultTimeout(60000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.goto(url + path);
  return p;
}
async function shot(p, name) {
  await p.waitForTimeout(1800);
  await p.screenshot({ path: "screenshots/stage2-" + name + ".png" });
  console.log(name);
}
async function scroll(p, percent) {
  await p.locator(".anatomy").evaluate((s, t) => {
    const f = s.querySelector(".anatomy-frame");
    window.scrollTo(
      0,
      scrollY +
        s.getBoundingClientRect().top -
        parseFloat(getComputedStyle(f).top) +
        ((s.offsetHeight - f.clientHeight) * t) / 100,
    );
  }, percent);
  await p.waitForFunction(
    (t) =>
      Math.abs(
        new DOMMatrix(
          getComputedStyle(document.querySelector(".anatomy-track i"))
            .transform,
        ).a -
          t / 100,
      ) < 0.001,
    percent,
  );
  console.log(
    await p
      .locator(".anatomy-copy article")
      .evaluateAll((els) =>
        els
          .filter((e) => +getComputedStyle(e).opacity > 0.4)
          .map((e) => e.innerText),
      ),
  );
}
try {
  if (run("scroll")) {
    const p = await open();
    await p.locator(".anatomy canvas").waitFor();
    for (const n of [0, 25, 50, 75, 100]) {
      await scroll(p, n);
      if (!n) await p.waitForTimeout(3500);
      await shot(p, "scroll-" + n);
    }
    await scroll(p, 62);
    await p.getByRole("heading", { name: "PCB", exact: true }).waitFor();
    await p.close();
  }
  if (run("studio")) {
    const p = await open("/studio");
    const click = async (name) => {
      const button = p.getByRole("button", { name, exact: true });
      const option = await button.getAttribute("aria-pressed");
      await button.click();
      if (option !== null)
        await p
          .getByRole("button", { name, exact: true, pressed: true })
          .waitFor();
    };
    const count = async () =>
      Number(
        await p
          .locator("[data-key-count]")
          .first()
          .getAttribute("data-key-count"),
      );
    const price = () => p.locator(".st-panel dd").last().innerText();
    await p.locator(".st-view canvas").waitFor();
    await click("65%");
    const a = await count();
    assert.equal(await price(), "2.490.000₫");
    await click("TKL");
    const b = await count();
    console.log("keys", a, b);
    assert(b > a && a > 0);
    assert.equal(await price(), "3.190.000₫");
    await click("Xanh rêu");
    await click("Kem và rêu");
    await click("Tactile");
    assert.equal(await price(), "3.390.000₫");
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(2600);
    await shot(p, "studio-desktop");
    await click("Lưu cấu hình");
    await click("65%");
    await p.reload();
    await p.locator(".st-saved button").first().click();
    await p
      .getByRole("button", { name: "TKL", exact: true, pressed: true })
      .waitFor();
    assert.equal(await price(), "3.390.000₫");
    await p.locator(".st-saved button").last().click();
    await click("Thêm vào giỏ");
    const drawer = await p.getByRole("dialog").innerText();
    console.log(drawer);
    for (const s of ["TKL", "Xanh rêu", "Kem và rêu", "Tactile", "3.390.000₫"])
      assert(drawer.includes(s));
    await p.locator('dialog a[href="/checkout"]').click();
    for (const [key, value] of Object.entries({
      name: "Nguyễn Kiểm Thử",
      email: "test@example.com",
      phone: "0901234567",
      address: "123 Đường Mẫu, Quận 1",
    }))
      await p.locator('[name="' + key + '"]').fill(value);
    await click("Đặt hàng");
    await p.waitForURL("**/order/*");
    await p.locator(".bag-status").waitFor();
    assert((await p.locator("main").innerText()).includes("3.390.000₫"));
    console.log("checkout OK");
    await p.close();
  }
  if (run("mobile")) {
    const p = await open("/studio", true);
    await p.locator(".st-view canvas").waitFor();
    await p.waitForTimeout(2800);
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
    await shot(p, "studio-mobile");
    await p.goto(url);
    await scroll(p, 75);
    await p.waitForTimeout(2800);
    await p.screenshot({ path: ".tmp/mobile-scroll.png" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".static-view").waitFor();
    assert.equal(await p.locator(".anatomy-copy article:visible").count(), 6);
    await p.locator(".preset").first().click();
    await p.locator(".st-panel h2").filter({ hasText: "Sương mai" }).waitFor();
    console.log(
      "preset",
      await p.locator(".st-view").getAttribute("aria-label"),
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
