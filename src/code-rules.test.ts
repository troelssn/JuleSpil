/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(join(dir, e.name))
      : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name)
        ? [join(dir, e.name)]
        : [],
  );

describe("code rules", () => {
  it("effects never return a value by accident (useEffect(() => x()) is banned)", () => {
    // React calls whatever an effect returns as its cleanup. A browser API that starts
    // returning a Promise (scrollTo in Chrome 161) then crashes the page.
    const bad = files("src").flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .map((line, i) => ({ f, i: i + 1, line }))
        .filter(({ line }) => !/^\s*(\/\/|\*)/.test(line))
        .filter(({ line }) =>
          /use(Layout)?Effect\(\s*\(\)\s*=>\s*[^{\s]/.test(line),
        ),
    );
    expect(bad.map((b) => `${b.f}:${b.i}: ${b.line.trim()}`)).toEqual([]);
  });
});
