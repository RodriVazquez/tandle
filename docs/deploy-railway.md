# Despliegue en Railway

Estos pasos los ejecuta **una persona del equipo**; el agente no despliega ni toca cuentas. Forman
parte del checklist de lanzamiento (§20.1 del blueprint).

## 1. Proyecto y base de datos

1. En Railway: **New Project → Deploy from GitHub repo** y elegí este repositorio (rama `main`).
2. Agregá el plugin **PostgreSQL** al proyecto.
3. En el servicio de la app, creá la variable `DATABASE_URL` **por referencia** a la del plugin
   (`${{Postgres.DATABASE_URL}}`), no copiando el valor.
4. Verificá que la base sea UTF8 (los emojis del seed fallan con otra codificación). Desde la
   consola de datos del plugin:

   ```sql
   select pg_encoding_to_char(encoding) from pg_database where datname = current_database();
   ```

   Tiene que devolver `UTF8`.

## 2. Volumen para archivos subidos

Avatares y notas de voz se guardan en disco. En el servicio de la app: **Settings → Volumes → New
Volume**, montado en `/data`.

## 3. Variables de entorno

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `APP_URL` | `https://<dominio>` (el dominio público de Railway o el propio) |
| `DATABASE_URL` | referencia al plugin Postgres (paso 1) |
| `SESSION_SECRET` | aleatorio de 48 bytes: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` |
| `UPLOAD_DIR` | `/data/uploads` |
| `MAIL_TRANSPORT` | `smtp` |
| `SMTP_HOST` / `SMTP_PORT` | los de Brevo (confirmalos en el panel de Brevo → SMTP & API) |
| `SMTP_USER` / `SMTP_PASS` | login y clave SMTP de Brevo |
| `MAIL_FROM` | remitente **verificado** en Brevo, por ejemplo `Tandem Match <no-reply@<dominio>>` |
| `ANTHROPIC_API_KEY` | clave de la consola de Anthropic (con tope de gasto configurado) |
| `CLOUDFLARE_TURN_KEY_ID` / `CLOUDFLARE_TURN_API_TOKEN` | panel de Cloudflare → Realtime → TURN keys |

El resto de las variables de `.env.example` tienen default y no hace falta definirlas. Si falta
alguna obligatoria, el servidor no arranca y el log nombra cada variable faltante.

## 4. Build, deploy y arranque

En **Settings → Deploy** del servicio:

- **Build command:** `npm ci && npm run build`
- **Pre-deploy command:** `npm run db:migrate` (las migraciones corren antes de cada deploy, **nunca
  al arrancar** el servidor)
- **Start command:** `npm start`
- **Healthcheck path:** `/api/health`
- **Réplicas:** exactamente una. La presencia, las invitaciones y los relojes de sesión viven en
  memoria (Socket.IO sin Redis), así que una segunda instancia rompe el tiempo real:

```
replicas: 1
```

## 5. Contenido inicial

Después del primer deploy, una sola vez, desde la consola del servicio (o `railway run`):

```bash
npm run db:seed
```

El seed es idempotente: correrlo de nuevo no duplica nada. Para dar rol admin a una cuenta ya
registrada: `npm run admin:promote -- persona@mail.com`.

## 6. Verificación

- `https://<dominio>/api/health` responde `{"data":{"ok":true,"db":"up"}}`.
- Registrarse llega por mail (Brevo) y el link de verificación abre la app.
- Una videollamada entre dos redes distintas conecta (TURN de Cloudflare).

## 7. Rollback

En **Deployments**, elegí un deploy anterior que funcionaba → **Redeploy**. Si el deploy nuevo
agregó una migración, revertirla es una decisión del equipo: nunca se edita una migración que ya
corrió; se agrega una nueva.

## Si se recorta el tutor IA

Si el equipo decide no entregar el tutor IA (pasos 54–56), producción **igual necesita**
`ANTHROPIC_API_KEY` con un valor de relleno (por ejemplo `sk-ant-sin-uso`): `server/config.js` está
congelado y la exige en producción. Las rutas del tutor simplemente no existen, así que esa clave
nunca se usa.
