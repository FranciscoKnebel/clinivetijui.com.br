const { test, expect } = require("@playwright/test");
const { serveSite } = require("./site");

test.beforeEach(serveSite);

async function openPage(page, path = "/") {
  await page.goto("https://clinivet.test" + path);
  await page.evaluate(() => document.fonts.ready);
}

test("as redes sociais ficam sob os respectivos botões e continuam no fim da página", async ({ page }) => {
  await openPage(page);
  const groups = page.getByRole("group", { name: "Redes sociais da Clinivet" });
  await expect(groups).toHaveCount(2);
  await expect(page.locator("main > :last-child").getByRole("group", { name: "Redes sociais da Clinivet" })).toBeVisible();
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
      expect(links[i + 2].top, `${width}px`).toBeGreaterThanOrEqual(links[i].top + links[i].height);
      expect(Math.abs(links[i].center - links[i + 2].label), `${width}px`).toBeLessThan(1);
      expect(links[i + 2].height).toBeGreaterThanOrEqual(44);
    }
  }
});

test("ampliar o texto mantém o conteúdo dentro da tela", async ({ page }) => {
  await openPage(page);
  await page.locator("details").evaluate((element) => { element.open = true; });
  for (const scale of [100, 125, 200]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = size + "%"; }, scale);
    for (const width of [320, 390, 561, 768, 900, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => {
        const hero = document.querySelector(".hero").getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(".intro"));
        const text = range.getBoundingClientRect();
        return Math.max(document.documentElement.scrollWidth - innerWidth, hero.left - text.left, text.right - hero.right);
      });
      expect(overflow, `${width}px, texto a ${scale}%`).toBeLessThan(1);
    }
  }
});

test("o aviso de cookies não encobre o foco e devolve o foco às preferências", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 720 });
  await openPage(page);
  await page.locator(".intro .actions a").last().focus();
  for (const name of ["Instagram", "Facebook"]) {
    await page.keyboard.press("Tab");
    const link = page.locator(".intro").getByRole("link", { name });
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline-style", "solid");
    const box = await link.boundingBox();
    const banner = await page.locator("[data-cookie-banner]").boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(banner.y);
  }

  const settings = page.locator("[data-cookie-settings]");
  await settings.press("Enter");
  await expect(page.getByRole("dialog").getByRole("button", { name: "Recusar" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(settings).toBeFocused();
});

async function checkAccessibility(page) {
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
  await openPage(page);
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  await checkAccessibility(page);
});

test("a política usa a imagem menor em tela grande de densidade simples", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openPage(page, "/privacidade/");
  const image = page.locator(".hero img");
  await expect(image).toHaveJSProperty("currentSrc", "https://clinivet.test/images/pets-700.webp");
});

test("a política e o painel de cookies passam no axe e permitem ampliar o texto", async ({ page }) => {
  await openPage(page, "/privacidade/");
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  await checkAccessibility(page);
  await page.locator("main [data-cookie-settings]").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await checkAccessibility(page);
  await page.keyboard.press("Escape");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  for (const width of [320, 390, 768, 1280, 1792, 1793]) {
    await page.setViewportSize({ width, height: 568 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.locator("main [data-cookie-settings]").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading")).toBeInViewport();
    await expect(dialog.locator("#cookie-description")).toBeInViewport();
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await page.keyboard.press("Escape");
  }
});

test("o Instagram só carrega a pedido e acompanha a largura da página", async ({ page }) => {
  const profile = "https://www.instagram.com/clinivetijui/";
  const requests = [];
  await page.clock.install();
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
  await openPage(page);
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
  await page.clock.fastForward(9000);
  await expect(page.locator("#instagram-feed [role=status]")).toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(frame).toHaveCount(0);
  await expect(toggle).toBeFocused();
});

test("o link direto continua disponível se o Instagram for bloqueado", async ({ page }) => {
  await page.clock.install();
  await page.route("https://www.instagram.com/**", (route) => route.abort("blockedbyclient"));
  await openPage(page);
  await page.getByRole("button", { name: "Ver publicações" }).click();
  const feed = page.locator("#instagram-feed");
  await page.clock.fastForward(8000);
  await expect(feed.getByRole("status")).toContainText("acessar o perfil");
  await expect(feed.locator("iframe")).toHaveAttribute("inert");
  await expect(feed.getByRole("link")).toBeVisible();
  await expect(feed.getByRole("link")).toHaveAttribute("href", "https://www.instagram.com/clinivetijui/");
});

test("Escape só fecha o menu quando o foco está na navegação", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPage(page);
  await page.locator("[data-cookie-reject]").click();
  const menu = page.getByRole("button", { name: "Menu principal" });
  const settings = page.locator("footer [data-cookie-settings]");
  await menu.click();
  await settings.press("Enter");
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await page.locator("#menu a").first().press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
});

test("o mapa bloqueado permite nova tentativa com foco visível", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  let attempts = 0;
  await page.route("https://www.google.com/maps/embed**", (route) => {
    if (++attempts === 1) return route.abort("blockedbyclient");
    return route.fulfill({ contentType: "text/html", body: "<button>Ampliar</button>" });
  });
  await openPage(page);
  await page.locator("[data-cookie-reject]").click();
  expect(attempts).toBe(0);
  await page.getByRole("link", { name: /Apple Maps/ }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Carregar mapa" })).toBeFocused();
  await page.keyboard.press("Enter");
  const retry = page.getByRole("button", { name: "Recarregar mapa" });
  await expect.poll(() => attempts).toBe(1);
  await expect(retry).toBeFocused();
  await expect(retry).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page.frameLocator(".map iframe").getByRole("button", { name: "Ampliar" })).toBeVisible();
  await expect(retry).toBeFocused();
  expect(attempts).toBe(2);
});

test("o aviso de cookies não cobre o conteúdo na impressão", async ({ page }) => {
  for (const path of ["/", "/privacidade/"]) {
    await openPage(page, path);
    const banner = page.locator("[data-cookie-banner]");
    await expect(banner).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(banner).toBeHidden();
    await expect(page.locator("body")).toHaveCSS("padding-bottom", "0px");
    await page.emulateMedia({ media: "screen" });
  }
});

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("o endereço usa uma coluna e o link antigo chega aos cookies", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("https://clinivet.test/");
    await expect(page.locator(".map")).toBeHidden();
    const section = await page.locator(".location-inner").boundingBox();
    const details = await page.locator(".location-inner > div").first().boundingBox();
    expect(details.width).toBe(section.width);
    await page.goto("https://clinivet.test/politica.html#cookies");
    await expect(page).toHaveURL("https://clinivet.test/privacidade/#cookies");
    await expect(page.locator("#cookies-title")).toBeInViewport();
    await page.getByRole("link", { name: /Voltar ao início da política/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  });
});
