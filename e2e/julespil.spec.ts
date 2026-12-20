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
  await page
    .getByRole("button", { name: /Videre: opret hold/ })
    .first()
    .click();
  for (const n of ["Hold Rudolf", "Mormor"]) {
    await page.getByLabel("Holdnavn").fill(n);
    await page.getByRole("button", { name: "Tilføj" }).click();
  }
  await page.getByRole("button", { name: /Start julespillene/ }).click();
  await expect(
    page.getByRole("heading", { name: "Aftenens spil" }),
  ).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("every ℹ️ button works, and there is nothing to edit", async ({
  page,
}) => {
  const g = guard(page);
  await expect(page.getByRole("button", { name: /^Ret / })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Nyt spil/ })).toHaveCount(0);
  const names = await page
    .getByRole("button", { name: /^Detaljer om / })
    .evaluateAll((els) =>
      els.map((e) =>
        e.getAttribute("aria-label")!.replace(/^Detaljer om /, ""),
      ),
    );
  expect(names).toHaveLength(8);
  for (const name of names) {
    // Equipment is on the card itself.
    await expect(
      page.getByRole("list", { name: `Udstyr til ${name}` }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: `Detaljer om ${name}`, exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Udstyr");
    await expect(dialog.getByRole("button", { name: /Ret/ })).toHaveCount(0);
    await g.check(`Detaljer om ${name}`);
    await dialog.getByRole("button", { name: "Luk" }).click();
    await expect(dialog).toBeHidden();
    // Wait until the page can scroll again before tapping the next ℹ️ (WebKit flake).
    await expect(page.locator("body")).not.toHaveClass(/no-scroll/);
  }
});

test("a whole evening: choose games, teams, play, standings, reload", async ({
  page,
}) => {
  const g = guard(page);
  await setUpEvening(page);
  await page.getByRole("button", { name: /^\d+.*Ram koppen/ }).click();
  await page.getByRole("button", { name: /Mormor/ }).click();
  await page.getByRole("button", { name: /Hold Rudolf/ }).click();
  await page.getByRole("button", { name: "Afslut spil" }).click();
  await expect(page.getByText(/Vinder: Mormor/)).toBeVisible();
  await page.getByRole("button", { name: /Alle spil/ }).click();

  await page.getByRole("button", { name: "Detaljer om Snup koppen" }).click();
  await page.getByRole("button", { name: /Spil Snup koppen/ }).click();
  await expect(page.getByText("1 plastikkop pr. par")).toBeVisible(); // equipment shown, no folding
  await page.getByRole("button", { name: "Plus for Hold Rudolf" }).click();
  await page.getByRole("button", { name: "Afslut spil" }).click();

  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Stilling/ })
    .click();
  await expect(page.getByText("2 af 8 spil er spillet.")).toBeVisible();
  await g.check("standings");

  await page.reload();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Stilling/ })
    .click();
  await expect(page.getByText("2 af 8 spil er spillet.")).toBeVisible();
  await g.check("reload");
});

test("game buttons are big, and names fit beside ▶", async ({ page }) => {
  const g = guard(page);
  await setUpEvening(page);
  const tiles = page.locator(".game-tile");
  await expect(tiles).toHaveCount(8);
  const sizes = await tiles.evaluateAll((els) =>
    els.map((e) => {
      const name = e.querySelector(".name") as HTMLElement;
      const status = e.querySelector(".status")!.getBoundingClientRect();
      const info = e
        .parentElement!.querySelector(".icon-btn")!
        .getBoundingClientRect();
      return {
        text: name.textContent,
        height: e.getBoundingClientRect().height,
        nameOverflows: name.scrollWidth > name.clientWidth + 1,
        nameRight: name.getBoundingClientRect().right,
        statusLeft: status.left,
        statusRight: status.right,
        infoLeft: info.left,
        tileOverflows: e.scrollWidth > e.clientWidth + 1,
        info: [info.width, info.height],
      };
    }),
  );
  for (const t of sizes) {
    expect(t.height, t.text!).toBeGreaterThanOrEqual(72);
    expect(t.nameOverflows, `${t.text} runs out of its box`).toBe(false);
    expect(t.nameRight, `${t.text} runs over ▶`).toBeLessThanOrEqual(
      t.statusLeft,
    );
    expect(t.tileOverflows, `${t.text} pushes its button wider`).toBe(false);
    expect(t.statusRight, `${t.text} pushes ▶ under ℹ️`).toBeLessThanOrEqual(
      t.infoLeft,
    );
    expect(t.info[0]).toBeGreaterThanOrEqual(44);
    expect(t.info[1]).toBeGreaterThanOrEqual(44);
  }
  // "Kop-hænder" stays on one line.
  const kop = page.locator(".game-tile .name", { hasText: "Kop-hænder" });
  const lines = await kop.evaluate(
    (e) =>
      e.getBoundingClientRect().height /
      parseFloat(getComputedStyle(e).lineHeight),
  );
  expect(lines).toBeLessThan(1.6);
  await g.check("game list");
});

test.describe("with snow and animations, as most people see it", () => {
  test.use({ reducedMotion: "no-preference" });
  test("taps reach the buttons through the snow", async ({ page }) => {
    const g = guard(page);
    await expect(page.locator(".snow span").first()).toBeAttached();
    const info = page.getByRole("button", { name: "Detaljer om Kop-hænder" });
    const hit = await info.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(
        r.x + r.width / 2,
        r.y + r.height / 2,
      );
      return el === top || el.contains(top);
    });
    expect(hit).toBe(true);
    await info.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await g.check("details with animation");
    await page.getByRole("dialog").getByRole("button", { name: "Luk" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await setUpEvening(page);
    await page.getByRole("button", { name: /^\d+.*Kop-hænder/ }).click();
    await expect(
      page.getByRole("button", { name: "Afslut spil" }),
    ).toBeVisible();
    await g.check("game screen with animation");
  });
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
    // A phone that had the old 15 games, incl. one that was cut, mid-evening.
    JSON.stringify({
      players: [
        { id: "a", name: "Mor", emoji: "🎅" },
        { id: "b", name: "Far", emoji: "🤶" },
      ],
      games: [
        { id: "minefelt", name: "Minefelt", selected: true },
        { id: "kop-haender", name: "Kop-hænder", selected: false },
      ],
      results: { minefelt: { order: ["a", "b"], points: {}, finished: true } },
    }),
  ]) {
    await page.evaluate((s) => localStorage.setItem("julespil-v1", s), saved);
    await page.reload();
    if (await page.getByRole("button", { name: "Vælg spil" }).isVisible())
      await page.getByRole("button", { name: "Vælg spil" }).click();
    await expect(page.getByRole("checkbox")).toHaveCount(8);
    await expect(page.getByText("Minefelt")).toHaveCount(0);
    await page
      .getByRole("button", { name: /^Detaljer om / })
      .first()
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await g.check(`details with saved ${saved.slice(0, 30)}`);
    await page.keyboard.press("Escape");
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

test("on the smallest phone the name wraps with no star alone on a line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const h1 = page.locator(".top h1");
  const lines = await h1.evaluate(
    (e) =>
      e.getBoundingClientRect().height /
      parseFloat(getComputedStyle(e).lineHeight),
  );
  expect(lines).toBeGreaterThan(1.5); // really wraps here
  // Each star + word is one piece: a single box, so it was not split over two lines.
  expect(
    await h1
      .locator(".nowrap")
      .evaluateAll((spans) => spans.map((sp) => sp.getClientRects().length)),
  ).toEqual([1, 1]);
});

test("no screen is wider than the device (buttons stay reachable)", async ({
  page,
}) => {
  const g = guard(page);
  await expect(page).toHaveTitle("Familie julespillet");
  await g.check("step 1: choose games"); // long equipment text used to push ℹ️ off-screen
  // "Point · 👥 2 pr. hold" must not be cut to "2 …" on a small phone.
  expect(
    await page
      .locator(".selectable .sub")
      .evaluateAll(
        (es) => es.filter((e) => e.scrollWidth > e.clientWidth + 1).length,
      ),
  ).toBe(0);
  await expect(
    page.getByRole("button", { name: "Detaljer om Kop-hænder" }),
  ).toBeInViewport();
  await setUpEvening(page);
  await g.check("game list");
  await page.getByRole("button", { name: /^\d+.*Kop-hænder/ }).click();
  await g.check("game screen with equipment");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Stilling/ })
    .click();
  await g.check("standings");
});
