---
name: two-context-e2e
description: Escribir o depurar un test E2E de Playwright con dos usuarios a la vez (presencia,
  invitaciones, sesión tándem, extensión, notas de voz). Usar cuando pidan "test con dos
  navegadores", "E2E de la sesión", o un spec en e2e/ falle por tiempos o por estado compartido.
---

# E2E con dos contextos

## Cuándo usarla
- Un flujo necesita dos personas conectadas al mismo tiempo.

## Pasos
1. En el spec: `const a = await createReadyUser({ native: "es", learning: "en" })` y
   `const b = await createReadyUser({ native: "en", learning: "es" })` de `e2e/helpers.js`;
   `await createMatch(a, b)` si el flujo empieza entre amigos.
2. `const ctxA = await loginContext(browser, a)` y lo mismo para B; `ctxA.newPage()`.
3. Navegá con `page.goto("/amigos")` y esperá estados con `expect(locator).toHaveAttribute(
   "data-status", "available")`, nunca con `waitForTimeout`.
4. Para los tiempos (fase, fin, extensión) confiá en los valores de `playwright.config.js`
   (`SESSION_DURATION_SEC=20`, etc.) y en `expect(...).toBeVisible({ timeout: 30000 })`.
5. Cerrá ambos contextos al final del test.

## Verificar
```bash
npm run db:test:prepare && npm run test:e2e -- e2e/<spec>.spec.js   # expect: exit 0, 0 failed
```

## No hacer
- No compartas un contexto entre usuarios (comparten cookies).
- No uses `page.waitForTimeout` para esperar eventos del servidor.
- No llames a la API de Anthropic ni a SMTP desde E2E.
