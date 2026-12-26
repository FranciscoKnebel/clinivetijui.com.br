const { test, expect } = require("@playwright/test");
const { serveSite } = require("./site");

const home = "https://clinivet.test/";
const privacy = home + "privacidade/";
const tagURL = "https://www.googletagmanager.com/gtag/js?id=G-VC1H3NBJ1R";
const commands = (page) => page.evaluate(() => window.dataLayer.map((args) => Array.from(args)));
const preference = (page) => page.evaluate(() => localStorage.getItem("clinivet-cookie-consent"));
const disabled = (page) => page.evaluate(() => window["ga-disable-G-VC1H3NBJ1R"]);

test.beforeEach(serveSite);

test("o rodapé, o aviso e os links antigos abrem a nova política", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(home);
  const link = page.locator("footer").getByRole("link", { name: "Política de Privacidade" });
  await expect(link).toHaveAttribute("href", "/privacidade/");
  await page.getByRole("link", { name: "Saiba mais" }).click();
  await expect(page).toHaveURL(privacy + "#cookies");
  await expect(page.locator("#cookies-title")).toBeInViewport();
  await page.locator("[data-cookie-reject]").click();
  await page.getByRole("button", { name: "Menu principal" }).click();
  await page.getByRole("link", { name: "Início", exact: true }).click();
  await expect(page).toHaveURL(home);
  await link.click();
  await expect(page).toHaveURL(privacy);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Política de Privacidade");
  await expect(link).toHaveAttribute("aria-current", "page");
  await expect(page.locator('main a[href="/politica.pdf"]')).toBeVisible();
  await expect(page.locator('main a[href="/formulario.pdf"]')).toBeVisible();

  await page.goto(home + "politica.html?origem=site#cookies");
  await expect(page).toHaveURL(privacy + "?origem=site#cookies");
  await expect(page.locator("#cookies-title")).toBeInViewport();
});

test("é possível consultar e fechar as preferências mesmo antes da primeira escolha", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 690 });
  await page.goto(home);
  const banner = page.locator("[data-cookie-banner]");
  const settings = page.locator("footer [data-cookie-settings]");
  const dialog = page.getByRole("dialog", { name: "Preferências de cookies" });
  await settings.click();
  await expect(dialog).toContainText("ainda não definiu");
  await expect(banner).toBeHidden();
  await dialog.getByRole("button", { name: "Fechar sem alterar" }).click();
  await expect(banner).toBeVisible();
  await expect(settings).toBeFocused();
  const button = await settings.boundingBox();
  expect(button.y + button.height).toBeLessThanOrEqual((await banner.boundingBox()).y);
  expect(await preference(page)).toBeNull();
  await expect(page.locator("script[data-ga4]")).toHaveCount(0);
});

test("só confirmar uma nova escolha altera a medição nas duas páginas e nas demais abas", async ({ page, context }) => {
  const requests = [];
  await context.route("https://www.googletagmanager.com/**", (route) => {
    requests.push([route.request().frame().url(), route.request().url()]);
    return route.fulfill({ contentType: "application/javascript", body: "" });
  });
  await page.goto(home);
  await page.locator("[data-cookie-reject]").click();
  const policy = await context.newPage();
  await policy.goto(privacy);
  const settings = policy.locator("main [data-cookie-settings]");
  const dialog = policy.getByRole("dialog");
  await settings.click();
  await expect(dialog).toContainText("Você recusou");
  expect(await preference(policy)).toBe("denied");
  expect(requests).toEqual([]);
  await dialog.getByRole("button", { name: "Aceitar" }).click();
  await expect.poll(() => disabled(page)).toBe(false);
  await expect.poll(() => requests.slice().sort()).toEqual([[home, tagURL], [privacy, tagURL]]);
  for (const tab of [page, policy]) {
    expect(await commands(tab)).toEqual([
      ["consent", "default", expect.objectContaining({ analytics_storage: "denied" })],
      ["consent", "update", { analytics_storage: "granted" }],
      ["js", expect.any(Date)],
      ["config", "G-VC1H3NBJ1R"],
    ]);
  }

  await page.locator("footer [data-cookie-settings]").click();
  await expect(page.getByRole("dialog")).toContainText("Você aceitou");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await preference(page)).toBe("granted");
  expect(await disabled(page)).toBe(false);
  await page.reload();
  await expect.poll(() => requests.length).toBe(3);
  expect(requests[2]).toEqual([home, tagURL]);
  expect(await disabled(page)).toBe(false);
  await settings.click();
  await dialog.getByRole("button", { name: "Recusar" }).click();
  await expect.poll(() => disabled(page)).toBe(true);
  expect(await disabled(policy)).toBe(true);
  for (const tab of [page, policy]) {
    expect((await commands(tab)).at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
  }
  await page.reload();
  await expect(page.locator("[data-cookie-banner]")).toBeHidden();
  expect(await preference(page)).toBe("denied");
  expect(requests).toHaveLength(3);
});

async function blockStorageWrites(page) {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException("Sem espaço", "QuotaExceededError"); };
  });
}

test("recusar após um aceite não restaura a permissão se a gravação falhar", async ({ page, context }) => {
  await page.goto(home);
  await page.locator("[data-cookie-accept]").click();
  expect(await preference(page)).toBe("granted");
  const policy = await context.newPage();
  await policy.goto(privacy);
  expect(await disabled(policy)).toBe(false);
  await blockStorageWrites(page);
  await page.locator("[data-cookie-settings]").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Recusar" }).click();
  await expect(dialog).toContainText("Não foi possível salvar");
  expect(await disabled(page)).toBe(true);
  await expect.poll(() => disabled(policy)).toBe(true);
  expect(await preference(page)).toBeNull();
  await dialog.getByRole("button", { name: "Fechar" }).click();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  expect(await disabled(page)).toBe(true);
  await page.reload();
  expect(await disabled(page)).toBe(true);
  await expect(page.locator("[data-cookie-banner]")).toBeVisible();
});

test("um aceite que não pôde ser salvo vale apenas para a página atual", async ({ page }) => {
  await page.goto(home);
  await page.locator("[data-cookie-reject]").click();
  await blockStorageWrites(page);
  await page.locator("[data-cookie-settings]").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Aceitar" }).click();
  await expect(dialog).toContainText("Não foi possível salvar");
  expect(await disabled(page)).toBe(false);
  expect(await preference(page)).toBe("denied");
  await page.reload();
  expect(await disabled(page)).toBe(true);
});

test("a recusa prevalece na aba mesmo se o aceite antigo não puder ser apagado", async ({ page }) => {
  await page.goto(home);
  await page.locator("[data-cookie-accept]").click();
  await page.evaluate(() => {
    const fail = () => { throw new DOMException("Somente leitura", "SecurityError"); };
    Object.defineProperty(window, "localStorage", {
      value: { getItem: localStorage.getItem.bind(localStorage), setItem: fail, removeItem: fail },
    });
  });
  await page.locator("[data-cookie-settings]").click();
  await page.getByRole("dialog").getByRole("button", { name: "Recusar" }).click();
  expect(await preference(page)).toBe("granted");
  await page.goto(privacy);
  expect(await disabled(page)).toBe(true);
  await page.locator("main [data-cookie-settings]").click();
  await page.getByRole("dialog").getByRole("button", { name: "Aceitar" }).click();
  await page.reload();
  expect(await disabled(page)).toBe(false);
});

test("uma falha na tag permite tentar de novo após novo consentimento", async ({ page }) => {
  let attempts = 0;
  await page.route(tagURL, (route) => {
    if (++attempts === 1) return route.abort();
    return route.fulfill({ contentType: "application/javascript", body: "window.tagLoaded = true;" });
  });
  await page.goto(home);
  await page.locator("[data-cookie-accept]").click();
  await expect.poll(() => attempts).toBe(1);
  await expect(page.locator("script[data-ga4]")).toHaveCount(0);
  for (const name of ["Recusar", "Aceitar"]) {
    await page.locator("[data-cookie-settings]").click();
    await page.getByRole("dialog").getByRole("button", { name }).click();
  }
  await expect.poll(() => page.evaluate(() => window.tagLoaded)).toBe(true);
  expect(attempts).toBe(2);
  expect((await commands(page)).filter(([command]) => command === "config")).toHaveLength(1);
});

test("limpar a decisão em outra aba mantém o controle em foco acima do aviso", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 690 });
  await page.goto(home);
  await page.locator("[data-cookie-reject]").click();
  const other = await context.newPage();
  await other.goto(privacy);
  await page.bringToFront();
  const settings = page.locator("footer [data-cookie-settings]");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.locator('footer a[href="formulario.pdf"]').press("Tab");
  await expect(settings).toBeFocused();
  await expect(settings).toHaveCSS("outline-style", "solid");
  await other.evaluate(() => localStorage.clear());
  const banner = page.locator("[data-cookie-banner]");
  await expect(banner).toBeVisible();
  await expect(settings).toBeFocused();
  await expect.poll(async () => {
    const box = await settings.boundingBox();
    return box.y + box.height <= (await banner.boundingBox()).y;
  }).toBe(true);
});

for (const [storage, analytics] of [[true, false], [false, true], [false, false]]) {
  test(`preferências com armazenamento ${storage ? "ativo" : "bloqueado"} e medição ${analytics ? "ativa" : "bloqueada"}`, async ({ page }) => {
    if (!analytics) await page.route("**/analytics.js", (route) => route.abort("blockedbyclient"));
    if (!storage) {
      await page.addInitScript(() => {
        for (const area of ["localStorage", "sessionStorage"]) {
          Object.defineProperty(window, area, {
            get() { throw new DOMException("Bloqueado", "SecurityError"); },
          });
        }
      });
    }
    for (const url of [home, privacy]) {
      await page.goto(url);
      await page.locator("[data-cookie-accept]").click();
      const settings = page.locator("footer [data-cookie-settings]");
      const dialog = page.getByRole("dialog");
      if (!storage) {
        await expect(dialog).toContainText("Não foi possível salvar");
        await dialog.getByRole("button", { name: "Fechar" }).click();
      }
      await settings.click();
      await expect(dialog).toContainText("Você aceitou");
      if (analytics) expect(await disabled(page)).toBe(false);
      await dialog.getByRole("button", { name: "Recusar" }).click();
      if (storage) await settings.click();
      await expect(dialog).toContainText("Você recusou");
      if (analytics) expect(await disabled(page)).toBe(true);
      else await expect(page.locator("script[data-ga4]")).toHaveCount(0);
      if (storage) await page.evaluate(() => localStorage.clear());
    }
  });
}
