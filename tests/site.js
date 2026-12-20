const { join } = require("node:path");

// Sirva o site localmente em todas as abas, sem enviar dados a serviços externos.
async function serveSite({ context }) {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "https://clinivet.test") return route.abort();
    const path = url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname;
    return route.fulfill({ path: join(__dirname, "..", path) });
  });
}

module.exports = { serveSite };
