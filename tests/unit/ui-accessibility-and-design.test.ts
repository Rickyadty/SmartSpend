import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const rootDir = path.resolve(__dirname, "../..");

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function walkTsxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkTsxFiles(full));
    } else if (entry.name.endsWith(".tsx")) {
      files.push(full);
    }
  }
  return files;
}

describe("WCAG AA contrast for DESIGN.md tokens", () => {
  it("meets >= 4.5:1 contrast for all text color combinations", () => {
    const textPairs: Array<[string, string, string]> = [
      ["text on bg", "#0A1F4D", "#E4E6EF"],
      ["muted text on bg", "#4A5573", "#E4E6EF"],
      ["white on primary navy", "#FFFFFF", "#0A1F4D"],
      ["success on bg", "#17663A", "#E4E6EF"],
      ["success on badge", "#17663A", "#d9ebe1"],
      ["warning on bg", "#7A4B00", "#E4E6EF"],
      ["warning on badge", "#7A4B00", "#f2e5ce"],
      ["danger on bg", "#A32020", "#E4E6EF"],
      ["danger on badge", "#A32020", "#f2dadb"],
    ];

    for (const [label, fg, bg] of textPairs) {
      const ratio = contrastRatio(fg, bg);
      expect(
        ratio,
        `${label} (${fg} on ${bg}) contrast ${ratio.toFixed(2)}:1 < 4.5:1`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("meets >= 3:1 contrast for control borders", () => {
    const ratio = contrastRatio("#6B7492", "#E4E6EF");
    expect(ratio).toBeGreaterThanOrEqual(3);
  });
});

describe("design consistency and accessibility invariants", () => {
  it("contains zero em dashes or banned AI buzzwords in UI TSX files", () => {
    const files = [
      ...walkTsxFiles(path.join(rootDir, "app")),
      ...walkTsxFiles(path.join(rootDir, "components")),
    ];

    const buzzwords = [
      "AI Powered",
      "Revolutionary",
      "Next Generation",
      "Seamless",
      "Cutting Edge",
    ];

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      expect(source, `Found em dash in ${file}`).not.toContain("\u2014");
      for (const word of buzzwords) {
        expect(
          source.toLowerCase(),
          `Found buzzword "${word}" in ${file}`
        ).not.toContain(word.toLowerCase());
      }
    }
  });

  it("configures Bahasa Indonesia lang, Plus Jakarta Sans, focus rings, reduced motion, and ARIA live", () => {
    const layout = fs.readFileSync(path.join(rootDir, "app/layout.tsx"), "utf8");
    expect(layout).toContain('lang="id"');
    expect(layout).toContain("Plus_Jakarta_Sans");

    const css = fs.readFileSync(path.join(rootDir, "app/globals.css"), "utf8");
    for (const token of [
      "#E4E6EF",
      "#0A1F4D",
      "#4A5573",
      "#A9B7E3",
      "#6B7492",
      "#17663A",
      "#7A4B00",
      "#A32020",
      "focus-visible",
      "prefers-reduced-motion",
    ]) {
      expect(css).toContain(token);
    }

    const assistant = fs.readFileSync(
      path.join(rootDir, "components/agent/assistant-client.tsx"),
      "utf8"
    );
    expect(assistant).toContain('aria-live="polite"');

    const shell = fs.readFileSync(
      path.join(rootDir, "components/layout/app-shell.tsx"),
      "utf8"
    );
    expect(shell).toContain("aria-current");
  });
});
