// WCAG contrast of the theme colors, read from the real stylesheet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");

function colors(selector: string) {
  const start = css.indexOf(selector);
  assert.notEqual(start, -1, `${selector} not found`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
  );
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const text = ["ink", "muted", "syn-keyword", "syn-string", "syn-number", "syn-comment",
  "syn-function", "syn-type", "syn-property"];

for (const [name, selector] of [["light", ":root {"], ["dark", ':root[data-theme="dark"]']]) {
  test(`${name} theme text is readable (4.5:1)`, () => {
    const c = colors(selector);
    const pairs = [
      ...text.map((t) => [t, "paper"]),
      ["ink", "side"],
      ["muted", "side"],
      ["on-accent", "accent"],
    ];
    const low = pairs
      .map(([fg, bg]) => ({ pair: `${fg} on ${bg}`, ratio: +ratio(c[fg], c[bg]).toFixed(2) }))
      .filter((p) => p.ratio < 4.5);
    assert.deepEqual(low, []);
  });
}
