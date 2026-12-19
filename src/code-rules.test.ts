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

/** Effects whose arrow returns an expression (or are async), also when split over lines. */
const BAD_EFFECT =
  /use(?:Layout)?Effect\(\s*(?:async\s*\(\)\s*=>|\(\)\s*=>\s*(?!\{)\S)/g;

const stripComments = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/\/\/[^\n]*/g, "");

function findBadEffects(src: string) {
  const code = stripComments(src);
  return [...code.matchAll(BAD_EFFECT)].map(
    (m) => code.slice(0, m.index).split("\n").length,
  );
}

describe("code rules", () => {
  it("the rule itself catches one-line, multi-line and async effects", () => {
    expect(
      findBadEffects("useEffect(() => window.scrollTo(0, 0), [a]);"),
    ).toEqual([1]);
    expect(
      findBadEffects(
        "x\nuseEffect(\n  () =>\n    window.scrollTo(0, 0),\n  [a, b],\n);",
      ),
    ).toEqual([2]);
    expect(findBadEffects("useEffect(async () => { await x(); });")).toEqual([
      1,
    ]);
    expect(findBadEffects("useLayoutEffect(() => f());")).toEqual([1]);
    expect(findBadEffects("useEffect(() => {\n  f();\n}, []);")).toEqual([]);
    expect(findBadEffects("// useEffect(() => f())")).toEqual([]);
  });

  it("no effect in the app returns a value by accident", () => {
    // React calls whatever an effect returns as its cleanup. A browser API that starts
    // returning a Promise (scrollTo in Chrome 161) then crashes the page (PR #4).
    const bad = files("src").flatMap((f) =>
      findBadEffects(readFileSync(f, "utf8")).map((line) => `${f}:${line}`),
    );
    expect(bad).toEqual([]);
  });
});
