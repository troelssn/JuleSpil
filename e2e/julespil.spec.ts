import { expect, test, type Page } from "@playwright/test";

/**
 * Fail the test on: an uncaught error, an error the app's safety net caught (it logs with
 * console.error and shows role=alert, so pageerror alone would miss it), a blank page,
 * or a page wider than the screen (buttons pushed off-screen, sideways scrolling).
 */
function guard(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("dialog", (d) => d.accept());
  return {
    errors,
    async check(after: string) {
      expect(errors, `JavaScript error after: ${after}`).toEqual([]);
      await expect(
        page.getByRole("alert"),
        `crash message after: ${after}`,
      ).toHaveCount(0);
      await expect(
        page.locator("main"),
        `blank page after: ${after}`,
      ).not.toBeEmpty();
      await expect(page.locator("h2").first()).toBeVisible();
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(
        overflow,
        `page wider than the screen after: ${after}`,
      ).toBeLessThanOrEqual(0);
    },
  };
}

async function setUpEvening(page: Page) {
  await page.getByRole("button", { name: /Videre: opret hold/ }).click();
  for (const n of ["Hold Rudolf", "Mormor"]) {
    await page.getByLabel("Holdnavn").fill(n);
    await page.getByRole("button", { name: "Tilføj" }).click();
  }
  await page.getByRole("button", { name: /Start spillene/ }).click();
  await expect(
    page.getByRole("heading", { name: "Aftenens spil" }),
  ).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("every ✎ and ℹ️ button works without a blank page", async ({ page }) => {
  test.setTimeout(150_000); // 15 games × (edit + details)
  const g = guard(page);
  const names = await page
    .getByRole("button", { name: /^Ret / })
    .evaluateAll((els) =>
      els.map((e) => e.getAttribute("aria-label")!.replace(/^Ret /, "")),
    );
  expect(names.length).toBeGreaterThanOrEqual(15);
  for (const name of names) {
    await page
      .getByRole("button", { name: `Ret ${name}`, exact: true })
      .click();
    await expect(page.getByRole("heading", { name: "Ret spil" })).toBeVisible();
    await g.check(`Ret ${name}`);
    await page.getByRole("button", { name: "Annullér" }).click();

    await page
      .getByRole("button", { name: `Detaljer om ${name}`, exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Udstyr");
    await g.check(`Detaljer om ${name}`);
    await dialog.getByRole("button", { name: "Luk" }).click();
    await expect(dialog).toBeHidden();
  }
});

test("a whole evening: choose games, teams, play, standings, reload", async ({
  page,
}) => {
  const g = guard(page);
  await page.getByRole("button", { name: /Udstyr til de valgte spil/ }).click();
  await expect(page.getByRole("dialog")).toContainText("fyrfadslys");
  await page.keyboard.press("Escape");

  await setUpEvening(page);
  await page.getByRole("button", { name: /^\d+.*Rul serpentinen af/ }).click();
  await page.getByRole("button", { name: /Mormor/ }).click();
  await page.getByRole("button", { name: /Hold Rudolf/ }).click();
  await page.getByRole("button", { name: "Afslut spil" }).click();
  await expect(page.getByText(/Vinder: Mormor/)).toBeVisible();
  await page.getByRole("button", { name: /Alle spil/ }).click();

  await page
    .getByRole("button", { name: "Detaljer om Pust lysene ud" })
    .click();
  await page.getByRole("button", { name: /Spil Pust lysene ud/ }).click();
  await page.getByText(/Udstyr \(/).click(); // open the equipment box
  await expect(page.getByText("Lighter eller tændstikker")).toBeVisible();
  await page.getByRole("button", { name: "Plus for Hold Rudolf" }).click();
  await page.getByRole("button", { name: "Afslut spil" }).click();

  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Stilling/ })
    .click();
  await expect(page.getByText("2 af 15 spil er spillet.")).toBeVisible();
  await g.check("standings");

  await page.reload();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Stilling/ })
    .click();
  await expect(page.getByText("2 af 15 spil er spillet.")).toBeVisible();
  await g.check("reload");
});

test("edit a game and see the change everywhere", async ({ page }) => {
  const g = guard(page);
  await page
    .getByRole("button", { name: "Ret Kop-hænder", exact: true })
    .click();
  await page.getByLabel(/Udstyr/).fill("Spand\nVatkugler");
  await page.getByLabel("Navn").fill("Kop-hænder 2");
  await page.getByRole("button", { name: "Gem" }).click();
  await expect(
    page.locator("li", { hasText: "Kop-hænder 2" }).getByText(/🧰 2 ting/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Detaljer om Kop-hænder 2" }).click();
  await expect(page.getByRole("dialog").getByRole("listitem")).toHaveText([
    "Spand",
    "Vatkugler",
  ]);
  await g.check("edit");
});

test("old or broken saved data never gives a blank page", async ({ page }) => {
  const g = guard(page); // once, before any reload, so errors while loading count too
  for (const saved of [
    "{oops",
    JSON.stringify({
      games: [{ id: "q" }],
      players: [{ id: "a" }],
      results: { q: "x" },
    }),
    JSON.stringify({
      players: [{ id: "a", name: "Mor", emoji: "🎅" }],
      games: [
        {
          id: "pebernodder",
          name: "Pebernødde-sug",
          emoji: "🍪",
          description: "",
          mode: "point",
          selected: true,
        },
      ],
      results: {},
    }),
  ]) {
    await page.evaluate((s) => localStorage.setItem("julespil-v1", s), saved);
    await page.reload();
    if (await page.getByRole("button", { name: "Vælg spil" }).isVisible())
      await page.getByRole("button", { name: "Vælg spil" }).click();
    await page.getByRole("button", { name: /^Ret / }).first().click();
    await expect(page.getByRole("heading", { name: "Ret spil" })).toBeVisible();
    await g.check(`edit with saved ${saved.slice(0, 30)}`);
  }
});

test("random tapping (fixed seeds) never crashes or blanks the page", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const g = guard(page);
  for (const seed of [1, 2, 3]) {
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    let rnd = seed * 7919;
    const r = (n: number) => {
      rnd = (rnd * 9301 + 49297) % 233280;
      return Math.floor((rnd / 233280) * n);
    };
    const trail: string[] = [];
    for (let i = 0; i < 60; i++) {
      // With a details panel open, only what is inside it can be tapped.
      const dialog = page.getByRole("dialog");
      const scope = (await dialog.count()) ? dialog : page.locator("body");
      const fields = scope.locator(
        "input:not([type=checkbox]):visible, textarea:visible",
      );
      const nFields = await fields.count();
      if (nFields && r(4) === 0)
        await fields
          .nth(r(nFields))
          .fill(["Hold " + i, "", "x".repeat(r(45))][r(3)]);
      const targets = scope.locator(
        "button:not([disabled]):visible, input[type=checkbox]:visible",
      );
      const n = await targets.count();
      expect(n, "no buttons left").toBeGreaterThan(0);
      const t = targets.nth(r(n));
      trail.push(
        ((await t.getAttribute("aria-label")) ?? (await t.textContent()) ?? "")
          .trim()
          .slice(0, 25),
      );
      await t.click({ timeout: 1000 }).catch(() => {});
      await g.check(`seed ${seed}: ${trail.slice(-5).join(" > ")}`);
    }
  }
});

test("no screen is wider than the device (buttons stay reachable)", async ({
  page,
}) => {
  const g = guard(page);
  await g.check("step 1: choose games"); // long equipment text used to push ℹ️/✎ off-screen
  await expect(
    page.getByRole("button", { name: "Detaljer om Kop-hænder" }),
  ).toBeInViewport();
  await page.getByRole("button", { name: /Udstyr til de valgte spil/ }).click();
  await g.check("equipment list");
  await page.keyboard.press("Escape");
  await setUpEvening(page);
  await g.check("game list");
  await page.getByRole("button", { name: /^\d+.*Kop-hænder/ }).click();
  await page.getByText(/Udstyr \(/).click();
  await g.check("game screen with equipment open");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Stilling/ })
    .click();
  await g.check("standings");
});
