import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [1366, 390]) {
    const p = await b.newPage({ viewport: { width, height: 900 } });
    p.setDefaultTimeout(30000);
    p.on("pageerror", (e) => console.error(e));
    await p.goto("http://localhost:5173/");
    await p.waitForSelector("h1");
    await p.waitForTimeout(800);
    await p.screenshot({ path: "docs/site" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.getByText("Request a trial").first().click();
    await p.locator("dialog select[name=course]").waitFor();
    await p.keyboard.press("Escape");
    await p.getByText("Sign in").first().click();
    await p.locator("input[type=password]").waitFor();
    await p.keyboard.press("Escape");
    await p.getByRole("button", { name: "Two-Wheeler", exact: true }).click();
    assert.equal(await p.locator(".course").count(), 1);
    console.log("public passed", width);
  }
} finally {
  await b.close();
}
