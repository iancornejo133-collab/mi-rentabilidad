# Mi Rentabilidad

Calculadora de rentabilidad para emprendedores. Pago único, acceso privado por cuenta.
Next.js (App Router) · TypeScript · Tailwind · Supabase (Auth + Postgres + RLS) · Mercado Pago · Vercel.

> **Tu negocio, tus números.**

## 1. Requisitos

- Node.js 20 o superior (probado con 22/24) y npm.
- Cuenta en [Supabase](https://supabase.com), [Vercel](https://vercel.com), [GitHub](https://github.com) y [Mercado Pago Developers](https://www.mercadopago.com.ar/developers).

## 2. Instalación local

```bash
npm install
cp .env.example .env.local     # en Windows: copy .env.example .env.local
# completá las variables (secciones 3 y 5)
npm run dev                    # http://localhost:3000
```

Comandos de calidad:

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # tests de fórmulas, formato y firma de webhook
npm run build       # build de producción
```

## 3. Supabase

1. Creá un proyecto en Supabase (región São Paulo para menor latencia desde Argentina).
2. **SQL Editor** → pegá y ejecutá `supabase/migrations/0001_init.sql`.
3. **Project Settings → API**: copiá `Project URL`, `anon public` y `service_role` a `.env.local`.
   La `service_role` es SECRETA: solo servidor, nunca con prefijo `NEXT_PUBLIC`.
4. **Authentication → Sign In / Providers → Email**: **desactivá "Allow new users to sign up"**.
   Así no existe registro público; las cuentas solo se crean por compra o por invitación del admin.
5. **Authentication → URL Configuration**: `Site URL` = tu dominio (o `http://localhost:3000`) y agregá en *Redirect URLs*
   `https://TU-DOMINIO/**` y `http://localhost:3000/**`.
6. **Authentication → Email Templates**: cambiá el enlace de estas dos plantillas:
   - *Invite user*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/actualizar-clave`
   - *Reset password*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/actualizar-clave`
7. Recomendado en producción: configurar SMTP propio (Authentication → SMTP) porque el servicio de email por defecto tiene límites bajos.

## 4. Crear el administrador inicial

El rol `ADMIN` **no se puede asignar desde el navegador**: el rol `authenticated` no tiene permiso de escritura sobre `profiles.role`.

1. Authentication → Users → **Add user** (tu email y una contraseña, marcá "Auto confirm user").
2. En el SQL Editor (corre como `postgres`):

```sql
update public.profiles set role = 'ADMIN' where lower(email) = lower('tu-email@dominio.com');
```

3. Ingresá en `/login`. Verás el enlace "Administración". Los ADMIN acceden a la calculadora sin licencia.

## 5. Mercado Pago

1. [Tus integraciones](https://www.mercadopago.com.ar/developers/panel/app) → **Crear aplicación** (Checkout Pro).
2. Copiá el **Access Token** a `MP_ACCESS_TOKEN` (para pruebas, el de *credenciales de prueba*).
3. **Webhooks** → configurar notificaciones:
   - URL: `https://TU-DOMINIO/api/webhooks/mercadopago`
   - Evento: **Pagos**
   - Copiá la **clave secreta** a `MP_WEBHOOK_SECRET`.
4. Precio: `LICENSE_PRICE_ARS` o desde el panel `/admin` (el valor del panel tiene prioridad).

### Probar pagos en sandbox

1. Usá el Access Token de **prueba** y `MP_USE_SANDBOX=true` en las variables de entorno.
2. Creá usuarios de prueba (vendedor y comprador) en *Cuentas de prueba* de Mercado Pago y pagá con una
   [tarjeta de prueba](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/additional-content/your-integrations/test/cards).
3. El webhook necesita una URL pública HTTPS: probalo sobre un deploy de Vercel (Preview) o con un túnel (ngrok / Cloudflare Tunnel) apuntando a tu `localhost`.
4. Verificá: la orden pasa a `APPROVED`, aparece una fila en `purchases` y llega el email de invitación.
5. Para producción: Access Token de producción y **sin** `MP_USE_SANDBOX`.

### Cómo se protege el flujo de compra

- El precio lo fija el servidor; el navegador solo envía el email.
- El acceso se habilita **solo** desde el webhook, nunca por la URL de retorno.
- Se valida la firma `x-signature` (HMAC-SHA256, con tolerancia de 10 min), se consulta el pago real a la API de MP y se compara orden, monto y moneda.
- `purchases.mp_payment_id` es `UNIQUE`: reenvíos del webhook no duplican compras ni licencias.
- La identidad del comprador se verifica por **invitación al email** (solo entra quien controla esa casilla). Si ya tenía cuenta, la licencia se asocia a esa cuenta.

## 6. Deploy en Vercel

1. Subí el proyecto a un repositorio de GitHub (el `.gitignore` ya excluye `.env*`).
2. Vercel → **Add New → Project** → importá el repo (framework: Next.js, sin cambiar nada).
3. En **Environment Variables** cargá todas las de `.env.example` (Production y Preview).
   `NEXT_PUBLIC_SITE_URL` debe ser la URL final (con `https://`).
4. **Deploy**. Luego actualizá la `Site URL` de Supabase y la URL del webhook de Mercado Pago con el dominio real.

### Dominio propio

Vercel → Project → **Settings → Domains** → agregá tu dominio y creá en tu DNS el registro que Vercel indica
(CNAME para subdominios, A para el dominio raíz). Después actualizá `NEXT_PUBLIC_SITE_URL`, la Site URL de Supabase y el webhook de MP, y redeployá.

## 7. Seguridad (resumen)

- RLS en todas las tablas; cada usuario solo ve y modifica sus filas, y solo con licencia activa.
- `licenses`, `purchases`, `payment_orders`, `audit_logs` y `app_settings` solo se escriben desde el servidor con service role.
- `profiles.role` no es modificable por usuarios (permisos de columna).
- Middleware redirige a `/login` sin sesión; el layout verifica sesión + licencia en el servidor; `/admin` verifica rol en servidor.
- Validación con Zod en servidor, rate limiting en checkout, webhook y alta de accesos, cabeceras de seguridad, auditoría de acciones administrativas.
- Rate limiting actual en memoria (por instancia serverless). Para tráfico alto, migrá a Upstash Redis o Vercel KV.

## 8. Estructura

```
src/lib/calc          Fórmulas financieras puras + tests
src/lib/mp-signature  Verificación de firma de webhook + tests
src/app/(app)         Dashboard, calculadora, productos, descuentos, gastos (licencia requerida)
src/app/admin         Panel de administración (rol ADMIN)
src/app/api           Checkout y webhook de Mercado Pago
supabase/migrations   Esquema SQL versionado
```
