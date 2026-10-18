---
name: add-content-seed
description: Agregar o corregir contenido sembrado (preguntas del test de nivel, banco de preguntas
  de conversación, tarjetas, logros, intereses). Usar cuando pidan "más preguntas", "nuevas
  tarjetas", "corregir una traducción", "agregar un logro" o tocar db/content/*.json.
---

# Agregar contenido sembrado

## Cuándo usarla
- Hay que sumar o corregir filas en `db/content/*.json` o en `db/seeds/01_catalog.js`.

## Pasos
1. Editá el JSON correspondiente respetando el formato de §4 del blueprint ("Seed data"). Cada
   fila lleva una `key` estable, única y en kebab-case (por ejemplo `tq-en-music-beginner-01`).
2. Nunca cambies la `key` de una fila existente: el seed hace upsert por `key` y una key nueva
   duplica contenido.
3. Para preguntas de conversación, mantené al menos 5 por combinación interés × idioma × nivel.
4. Corré `npm run db:seed` dos veces y confirmá que los conteos no cambian en la segunda.

## Verificar
```bash
npm run format && npm run lint                                        # expect: exit 0
npm run db:test:prepare && npm test -- server/test/content.test.js    # expect: exit 0, 0 failed
```

## No hacer
- No borres filas que ya se usaron en sesiones (`session_suggestions` las referencia).
- No metas texto en un idioma distinto del campo `language` de la fila.
