/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The app is called "Familie julespillet" (2026-12-19). The web address stays /JuleSpil/.
const NAME = "Familie julespillet";

describe("app name", () => {
  it("is used for the home-screen app (manifest)", () => {
    const m = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
    expect([m.name, m.short_name]).toEqual([NAME, NAME]);
    expect(m.start_url).toBe("/JuleSpil/");
  });

  it("is the browser tab title and the iPhone home-screen title", () => {
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain(`<title>${NAME}</title>`);
    expect(html).toContain(
      `<meta name="apple-mobile-web-app-title" content="${NAME}" />`,
    );
  });
});
