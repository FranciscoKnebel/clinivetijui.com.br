const { test, expect } = require("@playwright/test");
const { serveSite } = require("./site");

const home = "https://clinivet.test/";
const privacy = home + "privacidade/";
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

  await page.goto(home + "politica.html#cookies");
  await expect(page).toHaveURL(privacy + "#cookies");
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
    requests.push(route.request().url());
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
  await expect.poll(() => requests.length).toBe(2);

  await page.locator("footer [data-cookie-settings]").click();
  await expect(page.getByRole("dialog")).toContainText("Você aceitou");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await preference(page)).toBe("granted");
  expect(await disabled(page)).toBe(false);
  await settings.click();
  await dialog.getByRole("button", { name: "Recusar" }).click();
  await expect.poll(() => disabled(page)).toBe(true);
  expect(await disabled(policy)).toBe(true);
  await page.reload();
  await expect(page.locator("[data-cookie-banner]")).toBeHidden();
  expect(await preference(page)).toBe("denied");
  expect(requests).toHaveLength(2);
});

test("as preferências funcionam com o script de medição ou o armazenamento bloqueado", async ({ page }) => {
  await page.route("**/analytics.js", (route) => route.abort("blockedbyclient"));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Bloqueado", "SecurityError"); },
    });
  });
  for (const url of [home, privacy]) {
    await page.goto(url);
    await page.locator("[data-cookie-accept]").click();
    const settings = page.locator("footer [data-cookie-settings]");
    const dialog = page.getByRole("dialog");
    await settings.click();
    await expect(dialog).toContainText("Você aceitou");
    await dialog.getByRole("button", { name: "Recusar" }).click();
    await settings.click();
    await expect(dialog).toContainText("Você recusou");
    await expect(page.locator("script[data-ga4]")).toHaveCount(0);
  }
});
