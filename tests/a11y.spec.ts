import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/*
 * Runs axe-core (WCAG 2.0–2.2 A/AA rules) over every story of the static
 * Storybook build, once per locale. Stories that pin their own locale or theme
 * through `globals` keep it; the URL global only fills in the rest.
 */

interface IndexEntry {
  id: string;
  title: string;
  name: string;
  type: "story" | "docs";
}

const indexPath = path.join(import.meta.dirname, "..", "storybook-static", "index.json");
const entries = Object.values(
  (JSON.parse(readFileSync(indexPath, "utf8")) as { entries: Record<string, IndexEntry> }).entries,
).filter((e) => e.type === "story");

const locales = ["en", "id", "ar"] as const;

for (const locale of locales) {
  test.describe(`locale: ${locale}`, () => {
    for (const story of entries) {
      test(`${story.title} / ${story.name}`, async ({ page }) => {
        await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=locale:${locale}`);
        await page.locator("#storybook-root > *").first().waitFor();

        const results = await new AxeBuilder({ page })
          .include("#storybook-root")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();

        expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
      });
    }
  });
}
