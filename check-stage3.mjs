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
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    if (["warning", "error"].includes(m.type()))
      console.log(m.type(), m.text().slice(0, 250));
  });
  await p.goto(url + path);
  return p;
}
async function shot(p, name) {
  await p.waitForTimeout(1800);
  await fit(p);
  await p.screenshot({ path: "screenshots/stage3-" + name + ".png" });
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
const sizes = [
  [1024, 768],
  [390, 844],
  [360, 740],
  [1440, 900],
];
async function fit(p) {
  await p.evaluate(() => document.fonts.ready);
  const [view, doc] = await p.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  assert.equal(doc, view, p.url() + " width " + doc + " > " + view);
}
async function widths(p) {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    await fit(p);
  }
  console.log("Widths OK", p.url());
}
try {
  if (run("fallback")) {
    const p = await open("/404", true);
    await p.locator('main a[href="/"]').waitFor();
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith("webgl")
          ? null
          : original.call(this, type, ...args);
      };
    });
    await p.goto(url);
    await p
      .locator(".hero")
      .getByText(/Hình minh họa 2D/)
      .waitFor();
    const toggle = p.locator("header [aria-expanded]");
    await toggle.click();
    assert.equal(
      await p.evaluate(
        () => getComputedStyle(document.documentElement).overflow,
      ),
      "hidden",
    );
    await p.keyboard.press("Escape");
    await p.locator('header [aria-expanded="false"]').waitFor();
    await p.goto(url + "/studio");
    await p
      .locator(".st-view")
      .getByText(/Hình minh họa 2D/)
      .waitFor();
    await p
      .locator(".st-panel")
      .getByRole("button", { name: "Thêm vào giỏ" })
      .click();
    await p.locator("dialog .bag-view").click();
    await p.locator(".bag-counter").waitFor();
    await fit(p);
    await p.close();
    console.log("404, menu and 2D fallback OK");
  }
  if (run("shop")) {
    const p = await open("/shop");
    const cards = p.locator(".board-card h3");
    await cards.first().waitFor();
    await widths(p);
    await shot(p, "shop-desktop");
    await p.getByRole("button", { name: "75%", exact: true }).click();
    await p.getByLabel("Sắp xếp", { exact: true }).selectOption("1");
    const prices = (await p.locator(".board-buy strong").allTextContents()).map(
      (s) => Number(s.replace(/\D/g, "")),
    );
    console.log("75%", prices);
    assert(
      prices.length >= 2 &&
        prices.every((v, i) => i === 0 || prices[i - 1] <= v),
    );
    assert(
      (await p.locator(".board-meta").allTextContents()).every((s) =>
        s.includes("75%"),
      ),
    );
    await p.getByRole("searchbox").fill("nhom");
    assert.deepEqual(await cards.allTextContents(), ["KEYFORGE 75 Nhôm"]);
    await cards.first().click();
    await p.locator(".board-detail").waitFor();
    await widths(p);
    await shot(p, "product-desktop");
    await p.locator(".board-controls .btn").click();
    await p.locator("dialog .bag-view").click();
    const qty = p.locator(".bag-counter output");
    assert.equal(await qty.innerText(), "1");
    await p.getByRole("button", { name: /^Tăng số lượng/ }).click();
    assert.equal(await qty.innerText(), "2");
    assert.equal(
      await p.locator(".bag-costs dd").last().innerText(),
      "4.980.000₫",
    );
    await widths(p);
    await shot(p, "cart-desktop");
    await p.getByRole("button", { name: /^Giảm số lượng/ }).click();
    assert.equal(await qty.innerText(), "1");
    await p.getByRole("button", { name: /^Xóa/ }).click();
    await p.locator(".bag-empty").waitFor();
    console.log("Cart OK");
    await p.close();
  }
  if (run("scroll")) {
    const p = await open();
    await p.locator(".hero canvas").waitFor();
    await p.waitForTimeout(3200);
    await shot(p, "home-desktop");
    for (const n of [0, 25, 50, 75, 100, 75, 50, 25, 0]) {
      await scroll(p, n);
      if (n === 50) await shot(p, "scroll-50");
    }
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(800);
    await widths(p);
    await p.close();
  }
  if (run("mobile")) {
    const p = await open("", true);
    await p.locator(".hero canvas").waitFor();
    await p.waitForTimeout(3200);
    await shot(p, "home-mobile");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".static-view").waitFor();
    assert.equal(await p.locator(".anatomy-copy article:visible").count(), 6);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.goto(url + "/studio");
    await p.locator(".st-view canvas").waitFor();
    await p.waitForTimeout(2800);
    await shot(p, "studio-mobile");
    await widths(p);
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
    const sw = p.locator(".st-panel fieldset").last().locator("button").nth(1);
    const switchLabel = "Xúc giác";
    await sw.click();
    await p
      .locator(".st-panel fieldset")
      .last()
      .locator("button[aria-pressed=true]")
      .filter({ hasText: switchLabel })
      .waitFor();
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
    for (const s of [
      "TKL",
      "Xanh rêu",
      "Kem và rêu",
      switchLabel,
      "3.390.000₫",
    ])
      assert(drawer.includes(s));
    await p.locator('dialog a[href="/checkout"]').click();
    await p.locator("#checkout").waitFor();
    await widths(p);
    await shot(p, "checkout-desktop");
    await click("Đặt hàng");
    const alerts = await p.locator("#checkout [role=alert]").allTextContents();
    console.log(alerts);
    assert.equal(alerts.length, 4);
    assert(alerts.every((s) => s.includes("Nhập")));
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
    const order = await p.locator("h1").innerText();
    assert.match(order, /KF-\d+/);
    await p.reload();
    await p.locator(".bag-status").waitFor();
    assert.equal(await p.locator("h1").innerText(), order);
    await widths(p);
    console.log("checkout OK", order);
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log("No console errors");
} finally {
  await browser.close();
}
