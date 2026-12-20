import { chromium, expect } from "@playwright/test";
import { access } from "node:fs/promises";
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
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  const save = async () => {
    await click("Save");
    await expect(p.getByRole("dialog")).toHaveCount(0);
  };
  await p.goto("http://127.0.0.1:" + server.address().port);
  const capture = process.argv.includes("--capture");
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (!capture) return;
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
  await expect(p.locator(".source-list article")).toHaveCount(3);
  await click("Filter Supports");
  await expect(p.locator(".source-list article")).toHaveCount(6);
  await click("Map view");
  await shot("map");
  await click("List view");
  const download = p.waitForEvent("download");
  await click("Export report");
  expect(await (await download).failure()).toBeNull();
  await click("Save a copy");
  await expect(p.getByRole("button", { name: "Claim actions" })).toBeVisible();
  const dialog = p.getByRole("dialog");
  const closed = () => expect(dialog).toHaveCount(0);
  await p.getByRole("button", { name: /^Argument map/ }).click();
  await expect(p.locator(".tree li")).toHaveCount(5);
  await expect(p.getByRole("status")).toHaveCount(0);
  await shot("arguments");
  await click("Debate");
  const debate = p.locator(".debate");
  for (const width of [1440, 390, 320]) {
    await p.setViewportSize({ width, height: 920 });
    for (const mode of [
      "Flowchart",
      "Clashes",
      "Matrix",
      "Radar",
      "Timeline",
      "Cue cards",
    ]) {
      await click(mode);
      await expect(
        debate.getByRole("button", { name: mode, exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await p.evaluate(() => document.fonts.ready);
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        mode + " at " + width,
      ).toBe(true);
      if (process.argv.includes("--capture-debate") && width === 1440) {
        await debate.screenshot({
          path: "docs/debate-" + mode.toLowerCase().replace(" ", "-") + ".png",
          animations: "disabled",
        });
      }
    }
  }
  await p.setViewportSize({ width: 1440, height: 1050 });
  await click("Flowchart");
  await expect(debate.locator(".debate-flow-node")).toHaveCount(4);
  await debate.getByRole("button", { name: /Dense canopies/ }).click();
  await expect(debate.locator(".debate-flow-node")).toHaveCount(1);
  await click("Clashes");
  await debate.getByLabel("Unanswered only").check();
  await expect(debate.locator(".clash-pair")).toHaveCount(1);
  await click("Write a rebuttal");
  await expect(dialog.locator("[name=kind]")).toHaveValue("Rebuttal");
  await p.keyboard.press("Escape");
  await closed();
  await click("Matrix");
  await debate.getByRole("button", { name: /Select source 2,/ }).click();
  await expect(debate.locator(".citation-key")).toContainText("Tree canopies");
  await click("Open source 2 for point 2");
  await expect(dialog).toContainText("Tree canopies");
  await p.keyboard.press("Escape");
  await closed();
  await click("Radar");
  await debate.locator("summary").filter({ hasText: "Replies" }).click();
  await expect(debate.locator("details[open]")).toContainText("Dense canopies");
  await click("Timeline");
  await click("3 min");
  await expect(p.getByRole("timer")).toHaveText("3:00 left");
  await click("Start rehearsal");
  await expect(p.getByRole("timer")).toHaveText(/2:5/);
  await click("Pause");
  await click("Reset timer");
  await expect(p.getByRole("timer")).toHaveText("3:00 left");
  await click("Cue cards");
  await click("Focus mode");
  await p.keyboard.press("ArrowRight");
  await expect(debate.locator(".cue-slide")).toContainText("Tree shade");
  await debate.locator(".cue-slide button").first().click();
  await expect(dialog).toBeVisible();
  await p.keyboard.press("Escape");
  await closed();
  await expect(debate).toHaveClass(/debate-focus/);
  await p.keyboard.press("Escape");
  await expect(debate).not.toHaveClass(/debate-focus/);
  await p.getByRole("button", { name: /^Argument map/ }).click();
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("arguments-mobile");
  await p.setViewportSize({ width: 1440, height: 1050 });
  await p.locator(".refs button").first().click();
  await expect(dialog.getByText("Cited by")).toBeVisible();
  await click("Edit source");
  await fill("title", "Corrected canopy study");
  await save();
  await expect(p.locator(".refs button").first()).toContainText(
    "Corrected canopy study",
  );
  await click("Reply to point 2");
  await expect(dialog.locator("[name=kind]")).toHaveValue("Rebuttal");
  await fill("text", "Check nighttime cooling separately.");
  await dialog.getByRole("checkbox").first().check();
  await click("Save point");
  await closed();
  await expect(p.locator(".tree li")).toHaveCount(6);
  await expect(
    p
      .locator(".checks")
      .getByText("Unanswered objections")
      .locator("..")
      .locator("b"),
  ).toHaveText("0");
  await click("Edit point 2.1");
  await fill("text", "Measure overnight heat separately.");
  await click("Save point");
  await closed();
  await click("Extract points");
  await dialog.locator("input[type=file]").setInputFiles({
    name: "research.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("Trees cast shade. However, humidity also matters."),
  });
  await expect(dialog.getByLabel("Passage", { exact: true })).toHaveValue(
    /humidity/,
  );
  await dialog.getByLabel("Link to source").selectOption({ index: 1 });
  await click("Review sentences");
  await dialog.getByLabel("Select sentence 2").check();
  await expect(dialog.getByLabel("Kind 2")).toHaveValue("Counterclaim");
  await dialog.getByLabel("Point 2").fill("Humidity may change comfort.");
  await click("Add points");
  await closed();
  await p.reload();
  await p.getByRole("button", { name: /^Argument map/ }).click();
  await expect(p.getByText("Measure overnight heat separately.")).toBeVisible();
  await expect(p.getByText("Humidity may change comfort.")).toBeVisible();
  await expect(p.getByText("However, humidity also matters.")).toBeVisible();
  await click("Delete point 3");
  await dialog.getByRole("button", { name: "Delete point" }).click();
  await closed();
  await expect(p.locator(".tree li")).toHaveCount(6);
  await click("New claim");
  const title = "Hybrid work improves team productivity";
  await fill("title", title);
  await save();
  await click("Debate");
  await expect(debate).toContainText("Start a line of reasoning");
  await click("Radar");
  await expect(debate).toContainText("Add a point or save a source");
  await click("Evidence");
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
  await click("History");
  await expect(
    p.getByText("Delivery improved", { exact: false }),
  ).toBeVisible();
  await click("Use as draft");
  await expect(dialog.locator("textarea")).toHaveValue(/Delivery improved/);
  await save();
  await expect(p.locator(".decision").first()).toContainText(
    "Delivery improved",
  );
  await click("Claim actions");
  await click("Delete claim");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Delete claim", exact: true })
    .click();
  await expect(p.getByText(title, { exact: false })).toHaveCount(0);

  // Hold the response until the user has started a different task.
  await click("Example library");
  const release = Promise.withResolvers();
  await p.route(
    "**/api/claims/examples/sample",
    async (route) => {
      const response = await route.fetch();
      await release.promise;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  await click("Save a copy");
  const draft = "Keep this unsaved title";
  try {
    await click("New claim");
    await fill("title", draft);
    await expect(dialog.getByText("Save", { exact: true })).toBeDisabled();
  } finally {
    release.resolve();
  }
  await expect(p.getByText("Copy saved to your workspace")).toBeVisible();
  await expect(dialog.locator("[name=title]")).toHaveValue(draft);
  await click("Cancel");
  await click("My workspace");
  await expect(p.locator(".claims .claim")).toHaveCount(2);
  expect(errors).toEqual([]);
  console.log("Browser workflow passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
