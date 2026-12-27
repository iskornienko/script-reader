import { chromium } from "playwright";
import { context } from "esbuild";
import assert from "node:assert/strict";
const server = await context({});
const { port } = await server.serve({ servedir: "dist", host: "127.0.0.1" });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  await page.goto("http://127.0.0.1:" + port);
  page.setDefaultTimeout(8000);
  await page.getByText("7 cues · ready").waitFor();
  await page.click("#play");
  await page.waitForFunction(
    () => document.querySelector("audio").currentTime > 0,
  );
  await page.click("#play");
  await page.locator("input[type=number]").nth(1).fill("6000");
  await page.keyboard.press("Tab");
  await page.getByText(/Overlap ·/).waitFor();
  assert.equal(await page.locator("[data-overlap=true]").count(), 2);
  await page.setInputFiles("#load", "examples/breath.csv");
  await page.getByText("2 cues · ready").waitFor();
  await Promise.all([page.waitForEvent("download"), page.click("#wav")]);
  await page.click("#example");
  await page.getByText("7 cues · ready").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  if (process.env.CAPTURE) await page.screenshot({ path: "preview.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.dispose();
}
