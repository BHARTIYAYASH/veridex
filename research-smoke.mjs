import { chromium, expect } from "@playwright/test";
import { app } from "./server/app.js";
import { connect } from "./server/db.js";
import { once } from "node:events";
import { zipSync, strToU8 } from "fflate";
import { existsSync } from "node:fs";
const close = await connect(true);
const server = app.listen(0, "127.0.0.1");
let browser;
try {
  await once(server, "listening");
  browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({
    viewport: { width: 1380, height: 980 },
  });
  const errors = [];
  page.on("pageerror", (err) => {
    console.error(err.message);
    errors.push(err);
  });
  page.on("console", (message) => {
    if (message.type() === "error") console.log(message.text());
  });
  page.setDefaultTimeout(35000);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const dialog = page.getByRole("dialog");
  const saved = () => expect(dialog).toHaveCount(0, { timeout: 10000 });
  const popup = await browser.newPage();
  await popup.setContent(
    "<p>The street has trees. The study found cooling in summer.</p>",
  );
  const pdf = await popup.pdf();
  await popup.close();
  const word = Buffer.from(
    zipSync({
      "word/document.xml": strToU8(
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Trees provide shade.</w:t></w:r></w:p></w:body></w:document>',
      ),
    }),
  );
  await page.goto("http://127.0.0.1:" + server.address().port);
  await click("Save a copy");
  await btn("Claim actions").waitFor();
  await page.getByRole("button", { name: /^Argument map/ }).click();
  const files = [
    ["study.pdf", pdf, /street has trees/],
    ["study.docx", word, /Trees provide shade/],
  ];
  if (existsSync(".cache/word-sample.doc"))
    files.push(["study.doc", null, /Word 97/]);
  for (const [name, buffer, expected] of files) {
    await click("Extract points");
    await page
      .getByLabel("Import document")
      .setInputFiles(
        buffer
          ? { name, mimeType: "application/octet-stream", buffer }
          : ".cache/word-sample.doc",
      );
    try {
      await expect(dialog.getByLabel("Passage", { exact: true })).toHaveValue(
        expected,
        { timeout: 18000 },
      );
    } catch (e) {
      console.error(await dialog.innerText());
      throw e;
    }
    console.log(name, "text extracted");
    await click("Close");
  }
  await click("Extract points");
  await dialog
    .getByLabel("Passage", { exact: true })
    .fill(
      "Urban trees reduce summer temperatures in cities. However, shade varies.",
    );
  await click("Review sentences");
  await click("Rank by relevance");
  await page.getByText("#1 ·", { exact: false }).first().waitFor();
  await dialog.getByLabel("Select sentence 1").check();
  await click("Analyze selected with local AI");
  await page.getByText(/Local AI ·/).waitFor();
  await click("Add points");
  await saved();
  await click("Research");
  await click("Check evidence");
  await page.locator(".finding").waitFor();
  console.log("Saved check", await page.locator(".finding").innerText());
  await click("Find sources");
  await page.locator(".hit button").first().waitFor();
  await click("Check evidence");
  await page.locator(".finding").waitFor();
  console.log("Web check", await page.locator(".finding").innerText());
  if (process.argv.includes("--capture")) {
    await page.screenshot({ path: "docs/research.png", animations: "disabled" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const title = await page.locator(".hit a").first().textContent();
  await btn("Add to evidence").first().click();
  await click("Save");
  await saved();
  await page.reload();
  await expect(btn("Inspect " + title.trim())).toBeVisible();
  expect(errors).toEqual([]);
  console.log("Research workflow passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
