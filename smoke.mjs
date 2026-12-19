import { chromium, expect } from "@playwright/test";
import { mkdir, access } from "node:fs/promises";
import { once } from "node:events";
import { app } from "./server/app.js";
import { connect } from "./server/db.js";

await access("dist/index.html");
const close = await connect(true);
const server = app.listen(0, "127.0.0.1");
let browser;
try {
  await once(server, "listening");
  browser = await chromium.launch({ channel: "msedge" });
  const p = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  p.setDefaultTimeout(25000);
  p.on("pageerror", (error) => console.error(error.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  const save = async () => {
    await click("Save");
    await expect(p.getByRole("dialog")).toHaveCount(0);
  };
  await p.goto("http://127.0.0.1:" + server.address().port);
  await mkdir("docs", { recursive: true });
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await p.screenshot({
      path: "docs/" + name + ".png",
      animations: "disabled",
      fullPage: true,
    });
  };
  await expect(p.getByRole("button", { name: "Save a copy" })).toBeVisible();
  await shot("demo");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await p.setViewportSize({ width: 1440, height: 1050 });
  const search = p.getByRole("searchbox");
  await search.fill("absent-claim-99898");
  await expect(p.getByText("No matching claims")).toBeVisible();
  await search.fill("");
  await click("Filter Supports");
  await click("Filter Supports");
  await click("Map view");
  await shot("map");
  await click("List view");
  const download = p.waitForEvent("download");
  await click("Export report");
  expect(await (await download).failure()).toBeNull();
  await click("Save a copy");
  await expect(p.getByRole("button", { name: "Claim actions" })).toBeVisible();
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
  await click("Inspect Quarterly delivery report");
  await click("Remove source");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Remove source", exact: true })
    .click();
  await expect(p.getByText("Delivery improved", { exact: false })).toHaveCount(
    0,
  );
  await click("Claim actions");
  await click("Delete claim");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Delete claim", exact: true })
    .click();
  await expect(p.getByText(title, { exact: false })).toHaveCount(0);
  console.log("Browser workflow passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
