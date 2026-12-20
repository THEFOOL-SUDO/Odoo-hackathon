import { chromium } from "playwright";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: 930 },
      reducedMotion: width === 390 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(4500);
    p.on("pageerror", console.error);
    await p.goto("http://localhost:5173/");
    await p.waitForSelector("h1");
    await p.waitForTimeout(900);
    await p.screenshot({ path: tmpdir() + "/gear" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const click = async (text) =>
      p.getByText(text, { exact: true }).first().click();
    await click("Report breakdown");
    await click("Confirm and reassign");
    await p
      .getByText(/Reassigned to Car 4/)
      .first()
      .waitFor();
    await p.getByText(/Review pending change/).click();
    await click("Preview learner approval");
    await p
      .getByText(/Accept /)
      .first()
      .click();
    await p.reload();
    await p.waitForSelector("h1");
    assert(
      !(await p.evaluate(() =>
        JSON.parse(localStorage["firstgear-v1"]).lessons.some((x) => x.pending),
      )),
    );
    await click("New lesson");
    await p.locator("input[name=time]").fill("13:00");
    await click("Book lesson");
    await p.locator("dialog").waitFor({ state: "hidden" });
    await click("New lesson");
    await p.locator("input[name=time]").fill("13:00");
    await click("Book lesson");
    await p.getByRole("alert").waitFor();
    await p.keyboard.press("Escape");
    await click("Mark instructor absent");
    await click("Confirm and reassign");
    await p
      .getByText(/Reassigned to Neha Kulkarni/)
      .first()
      .waitFor();
    console.log("Passed", width);
  }
} finally {
  await browser.close();
}
