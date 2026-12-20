const { test, expect } = require("@playwright/test");
const { serveSite } = require("./site");

test.beforeEach(serveSite);
test.beforeEach(async ({ page }) => {
  await page.goto("https://clinivet.test/");
  await page.evaluate(() => document.fonts.ready);
});

test("as redes sociais ficam sob os respectivos botões e continuam no fim da página", async ({ page }) => {
  const groups = page.getByRole("group", { name: "Redes sociais da Clinivet" });
  await expect(groups).toHaveCount(2);
  for (const group of await groups.all()) {
    for (const name of ["Instagram", "Facebook"]) {
      const link = group.getByRole("link", { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", `https://www.${name.toLowerCase()}.com/clinivetijui/`);
    }
  }

  for (const width of [320, 360, 390, 760, 761, 768, 896, 897, 1024, 1088, 1089, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const links = await page.locator(".intro a").evaluateAll((items) => items.map((link) => {
      const box = link.getBoundingClientRect();
      // Meça o ícone e o texto, pois a área clicável pode ocupar toda a coluna.
      const range = document.createRange();
      range.selectNodeContents(link);
      const label = range.getBoundingClientRect();
      return { top: box.top, height: box.height, center: box.x + box.width / 2, label: label.x + label.width / 2 };
    }));
    expect(links).toHaveLength(4);
    expect(links[0].top, `${width}px`).toBe(links[1].top);
    expect(links[2].top, `${width}px`).toBe(links[3].top);
    for (const i of [0, 1]) {
      expect(Math.abs(links[i].center - links[i + 2].label), `${width}px`).toBeLessThan(1);
      expect(links[i + 2].height).toBeGreaterThanOrEqual(44);
    }
  }
});

test("ampliar o texto mantém o conteúdo dentro da tela", async ({ page }) => {
  await page.locator("details").evaluate((element) => { element.open = true; });
  for (const scale of [100, 125, 200]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = size + "%"; }, scale);
    for (const width of [320, 390, 561, 768, 900, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${width}px, texto a ${scale}%`).toBe(0);
    }
  }
});

test("o aviso de cookies não encobre o foco e devolve o foco às preferências", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 720 });
  await page.locator(".intro .actions a").last().focus();
  for (const name of ["Instagram", "Facebook"]) {
    await page.keyboard.press("Tab");
    const link = page.locator(".intro").getByRole("link", { name });
    await expect(link).toBeFocused();
    const box = await link.boundingBox();
    const banner = await page.locator("[data-cookie-banner]").boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(banner.y);
  }

  const settings = page.locator("[data-cookie-settings]");
  await settings.press("Enter");
  await expect(page.getByRole("dialog").getByRole("button", { name: "Recusar" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(settings).toBeFocused();
});

async function checkAccessibility(page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const issues = await page.evaluate(async () => {
      const { violations } = await axe.run(document);
      return violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]);
    });
    expect(issues, `${width}px`).toEqual([]);
  }
}

test("axe não encontra violações na página inicial", async ({ page }) => {
  await checkAccessibility(page);
});

test("a política e o painel de cookies passam no axe e permitem ampliar o texto", async ({ page }) => {
  await page.goto("https://clinivet.test/privacidade/");
  await checkAccessibility(page);
  await page.locator("main [data-cookie-settings]").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await checkAccessibility(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  for (const width of [320, 390, 768, 896, 897, 1280]) {
    await page.setViewportSize({ width, height: 568 });
    const overflow = await page.getByRole("dialog").evaluate((dialog) => [
      document.documentElement.scrollWidth - innerWidth,
      dialog.scrollWidth - dialog.clientWidth,
    ]);
    expect(overflow, `${width}px, texto a 200%`).toEqual([0, 0]);
  }
});

test("o Instagram só carrega a pedido e acompanha a largura da página", async ({ page }) => {
  const profile = "https://www.instagram.com/clinivetijui/";
  const requests = [];
  await page.route("https://www.instagram.com/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      contentType: "text/html",
      body: `<script>
        function measure() {
          const details = { height: innerWidth < 400 ? 420 : 580 };
          parent.postMessage(JSON.stringify({ type: "MEASURE", details }), "https://clinivet.test");
        }
        addEventListener("resize", measure);
        measure();
      </script>`,
    });
  });
  await page.reload();
  await page.locator("[data-cookie-reject]").click();
  const toggle = page.locator('[aria-controls="instagram-feed"]');
  const frame = page.locator("#instagram-feed iframe");
  await toggle.scrollIntoViewIfNeeded();
  await expect(frame).toHaveCount(0);
  expect(requests).toEqual([]);

  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(frame).toHaveAttribute("title", /@clinivetijui/);
  await expect(frame).toHaveAttribute("height", "580");
  await expect(frame).not.toHaveAttribute("inert");
  expect(requests).toEqual([profile + "embed/"]);
  await expect(page.locator("#instagram-feed a")).toHaveAttribute("href", profile);

  await page.setViewportSize({ width: 320, height: 568 });
  await expect(frame).toHaveAttribute("height", "420");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(frame).toHaveCount(0);
  await expect(toggle).toBeFocused();
});

test("o link direto continua disponível se o Instagram for bloqueado", async ({ page }) => {
  await page.clock.install();
  await page.route("https://www.instagram.com/**", (route) => route.abort("blockedbyclient"));
  await page.getByRole("button", { name: "Ver publicações" }).click();
  const feed = page.locator("#instagram-feed");
  await page.clock.fastForward(8000);
  await expect(feed.getByRole("status")).toContainText("acessar o perfil");
  await expect(feed.locator("iframe")).toHaveAttribute("inert");
  await expect(feed.getByRole("link")).toBeVisible();
  await expect(feed.getByRole("link")).toHaveAttribute("href", "https://www.instagram.com/clinivetijui/");
});
