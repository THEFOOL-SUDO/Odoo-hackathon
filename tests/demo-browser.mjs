import { chromium } from "playwright";
import fs from "node:fs";
const list = fs
  .readFileSync(
    process.env.LOCALAPPDATA + "/FirstGear/demo-credentials.txt",
    "utf8",
  )
  .trim()
  .split("\n")
  .slice(5);
const b = await chromium.launch({ channel: "msedge" });
try {
  for (const line of list) {
    const [role, email, password] = line.split(" | ");
    const p = await b.newPage({ viewport: { width: 1366, height: 880 } });
    await p.goto("http://localhost:5173/portal");
    await p.locator("input[name=email]").fill(email);
    await p.locator("input[name=password]").fill(password);
    await p.locator("form button").first().click();
    await p.locator(".portal").waitFor({ timeout: 15000 });
    await p.getByText(/Sample data only/).waitFor();
    const tab = {
      Owner: "Reports",
      Admin: "Schedule",
      Learner: "Billing",
      Instructor: "Progress",
      Guardian: "Overview",
    }[role];
    await p.getByRole("button", { name: tab, exact: true }).click();
    await p.waitForTimeout(1300);
    await p.screenshot({ path: "docs/" + role + ".png" });
    console.log(role, tab, "verified");
    await p.getByText("Sign out").click();
    await p.locator(".portal").waitFor({ state: "hidden" });
    await p.close();
  }
} finally {
  await b.close();
}
