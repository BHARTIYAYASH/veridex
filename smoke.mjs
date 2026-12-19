import { chromium, expect } from "@playwright/test";
import { mkdir, access } from "node:fs/promises";
import { once } from "node:events";
import { app, Claim } from "./server/app.js";
import { connect } from "./server/db.js";

await access("dist/index.html");
const close = await connect(true);
const server = app.listen(0, "127.0.0.1");
let browser;
try {
  await once(server, "listening");
  for (const [title, kind] of [
    ["Longer onboarding improves retention", null],
    ["Shorter release cycles reduce incidents", "Challenges"],
    ["Code reviews catch more defects in small changes", "Supports"],
    ["Async updates reduce meeting time", "Context"],
  ]) {
    await Claim.create({
      title,
      sources: kind
        ? [{ title: "Pilot report", url: "https://example.org/pilot", kind }]
        : [],
      conclusion: kind === "Supports" ? "Supported in the pilot team." : "",
    });
  }
  browser = await chromium.launch({ channel: "msedge" });
  const p = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  p.setDefaultTimeout(6000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  const save = async () => {
    await click("Save");
    await expect(p.getByRole("dialog")).toHaveCount(0);
  };
  await p.goto("http://127.0.0.1:" + server.address().port);
  await click("New claim");
  const title = "Hybrid work improves team productivity";
  await fill("title", title);
  await save();
  for (const [kind, label, note] of [
    [
      "Supports",
      "Quarterly delivery report",
      "The pilot team completed more projects after introducing two focus days.",
    ],
    [
      "Challenges",
      "Engineering team interviews",
      "Several engineers reported longer waits for cross-team decisions.",
    ],
    [
      "Context",
      "Workplace survey methodology",
      "The pilot covered experienced employees across three offices.",
    ],
  ]) {
    await click("Add evidence");
    await fill("title", label);
    await fill("url", "https://example.org/" + kind);
    await p.locator("select[name=kind]").selectOption(kind);
    await fill("note", note);
    await save();
  }
  await click("Review claim");
  await fill(
    "conclusion",
    "Delivery improved in the pilot, but coordination costs varied by team.",
  );
  await save();
  await p.reload();
  await expect(
    p.getByText("Delivery improved", { exact: false }),
  ).toBeVisible();
  await click("Map view");
  await mkdir("docs", { recursive: true });
  await p.screenshot({ path: "docs/demo.png", fullPage: true });
  await click("List view");
  p.on("dialog", (d) => d.accept());
  await click("Remove Quarterly delivery report");
  await expect(p.getByText("Delivery improved", { exact: false })).toHaveCount(
    0,
  );
  await click("Delete claim");
  await expect(p.getByText(title, { exact: false })).toHaveCount(0);
  console.log("Browser workflow passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
