// Seção Store/Loja: um cartão por app publicado, com o botão para a loja em nova aba e sem nota
// nem número de usuários. O conteúdo vem do YAML real (src/content/store/).
import { expect, test } from "@playwright/test";
import { loadCollection, localizedText } from "../support/content";
import { homePath, LOCALES, SECTION_IDS, t } from "./support";

const items = loadCollection("store").sort(
  (a, b) => Number(a.data.order ?? 0) - Number(b.data.order ?? 0),
);

for (const locale of LOCALES) {
  test.describe(`Store ${locale}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(homePath(locale));
    });

    test("a seção vem logo depois de Projetos, com o título do idioma", async ({ page }) => {
      const ids = await page
        .locator("main > section[id], main section[id]")
        .evaluateAll((nodes) => nodes.map((node) => node.id));
      const at = ids.indexOf(SECTION_IDS.store);
      expect(at).toBeGreaterThan(-1);
      expect(ids[at - 1]).toBe(SECTION_IDS.projects);
      const section = page.locator(`#${SECTION_IDS.store}`);
      await expect(section.getByRole("heading", { level: 2 })).toContainText(
        t("section.store", locale),
      );
    });

    test("um cartão por app, com frase, plataforma e o botão da loja em nova aba", async ({
      page,
    }) => {
      const section = page.locator(`#${SECTION_IDS.store}`);
      await expect(section.getByRole("heading", { level: 3 })).toHaveCount(items.length);
      for (const item of items) {
        const data = item.data;
        const card = section.getByRole("listitem").filter({
          has: page.getByRole("heading", { level: 3, name: String(data.name), exact: true }),
        });
        await expect(card).toHaveCount(1);
        await expect(card).toContainText(localizedText(data.tagline, locale));
        await expect(card).toContainText(localizedText(data.platform, locale));
        await expect(card).toContainText(t("store.available", locale));
        const install = card.locator(`a[href="${String(data.storeUrl)}"]`);
        await expect(install).toHaveAttribute("target", "_blank");
        await expect(install).toHaveAttribute("rel", /noopener/);
        if (!data.repo) await expect(card.locator('a[href*="github.com"]')).toHaveCount(0);
      }
    });
  });
}
