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

O workflow `Validate` roda a validação de HTML e a checagem de links internos em cada pull request.

## Analytics

O Google Analytics 4 é carregado apenas depois que o visitante aceita o aviso de cookies. Para ativar a medição,
substitua o placeholder `G-XXXXXXXXXX` em [`analytics.js`](analytics.js) pelo ID de medição da propriedade GA4.
