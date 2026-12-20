# Clinivet

[![Deploy static content to Pages](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/static.yml/badge.svg)](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/static.yml)
[![Validate](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/validate.yml/badge.svg)](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/validate.yml)

[![Alt text](logo.png "Clinivet")](https://clinivetijui.com.br)

Site estático em HTML, CSS e JavaScript, publicado pelo GitHub Pages.

## Desenvolvimento

```bash
npm ci
npm start          # http://localhost:3000
npm run lint:html  # valida o HTML das páginas
```

O workflow `Validate` verifica HTML, links internos, layout e acessibilidade em cada pull request.
Para rodar os testes de navegador localmente, instale o Chromium do Playwright uma vez e execute os testes.

```bash
npx playwright install --only-shell chromium
npm test
```

Para incluir Firefox e WebKit, use `npx playwright install` e `npm test -- --browser=all`.

## Contatos

Cada QR Code contém o mesmo vCard oferecido para download. Ao alterar os dados de contato,
atualize o HTML e os arquivos em `contatos/`. Gere as imagens novamente na raiz do projeto.

```bash
for card in contatos/*.vcf; do
  npx --yes qrcode@1.5.4 -s 6 -o "${card%.vcf}.png" < "$card"
done
```

## Privacidade e cookies

A política fica em [`/privacidade/`](privacidade/index.html). Mantenha o redirecionamento em
[`politica.html`](politica.html) para os links antigos.

[`consent.js`](consent.js) exibe o aviso e as preferências nas duas páginas. Só confirmar uma escolha altera
o valor de `clinivet-cookie-consent` no armazenamento local. [`analytics.js`](analytics.js) escuta o evento
`clinivet:consent` e carrega o Google Analytics 4 apenas após o aceite.
