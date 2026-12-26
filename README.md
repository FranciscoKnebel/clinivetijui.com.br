# Clinivet

[![Deploy static content to Pages](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/static.yml/badge.svg)](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/static.yml)
[![Validate](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/validate.yml/badge.svg)](https://github.com/FranciscoKnebel/clinivetijui.com.br/actions/workflows/validate.yml)

[![Clinivet](logo.png)](https://clinivetijui.com.br)

Site estático em HTML, CSS e JavaScript, publicado pelo GitHub Pages.

## Desenvolvimento

```bash
npm ci
npm run lint:html  # valida o HTML das páginas
npm start          # http://localhost:3000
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
[`politica.html`](politica.html) para os links antigos. Com JavaScript, ele preserva os parâmetros e
a âncora. Sem JavaScript, o redirecionamento estático leva à seção de cookies, que inclui um
link para o início da política.

[`consent.js`](consent.js) exibe o aviso e as preferências nas duas páginas. Só confirmar uma escolha altera
o valor de `clinivet-cookie-consent` no armazenamento local. Se a gravação falhar, a página avisa
o visitante. Ao recusar, tenta apagar o aceite anterior e, se isso falhar, guardar a recusa na aba.
[`analytics.js`](analytics.js) escuta o evento
`clinivet:consent` e carrega o Google Analytics 4 apenas após o aceite.
