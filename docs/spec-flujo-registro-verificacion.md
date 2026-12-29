# Especificación: registro y verificación de email del frontend

## 1. Propósito

Definir la implementación completa y verificable del flujo de registro, login, verificación de email, reenvío, logout y bloqueo de contenido privado para CPM.

Esta especificación se basa en el contrato confirmado en `C:\dev\cpm-api\docs\prompt-frontend-verificacion.md`.

## 2. Infraestructura

- Frontend: `https://cpm.trading`
- API: `https://api.cpm.trading/api`
- Variable pública: `NEXT_PUBLIC_API_URL=https://api.cpm.trading/api`
- Framework frontend: Next.js + React
- Railway Free puede estar dormido: ante timeout/red de transporte se permite un reintento automático antes de mostrar error.

No se deben conservar URLs de Render o Railway como fallback productivo cuando exista el dominio API personalizado.

## 3. Requisitos funcionales

### 3.1 Registro

El frontend envía:

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "firstname": "Ana",
  "lastname": "Prueba",
  "email": "ana@example.com",
  "password": "Password1!",
  "termsAccepted": true
}
```

Reglas:

1. `termsAccepted` solo se envía como `true` después de que el usuario acepte visualmente los términos.
2. Se valida la contraseña con la política del backend.
3. El email, nombre y apellido se normalizan con `trim()`.
4. Una respuesta 201 con `emailSent: true` continúa al login o pantalla de verificación según el flujo definido.
5. Una respuesta 201 con `emailSent: false` informa que la cuenta fue creada, permite login y reenvío.
6. Se muestran mensajes específicos para 400, 409 y 429.

### 3.2 Login y estado de sesión

Login:

```http
POST /api/auth/login
```

Respuesta:

```json
{
  "token": "...",
  "user": {
    "active": false,
    "email": "ana@example.com"
  }
}
```

Reglas:

1. Guardar el token como `accessToken` en localStorage.
2. Enviar el token exclusivamente como header `cpm_user_app_token`.
3. No usar `Authorization: Bearer`.
4. Después de login, consultar `GET /api/users`.
5. Si `active === false`, conservar la sesión pero mostrar únicamente la pantalla de verificación.
6. Si `active === true`, permitir la navegación privada.
7. No cargar datos privados de plataforma antes de confirmar `active: true`.

### 3.3 Inicialización de sesión

En cada carga de la aplicación:

1. Si no existe token, finalizar inicialización como no autenticado.
2. Si existe token, consultar `GET /api/users`.
3. Si responde 200, poblar estado de autenticación y Redux con el usuario.
4. Si responde 401, borrar el token, limpiar el usuario y redirigir a login cuando se acceda a una ruta privada.
5. La aplicación no debe mostrar contenido privado mientras la inicialización esté pendiente.

### 3.4 Pantalla exclusiva de verificación

Ruta: `/email-verification`.

Solo para una sesión autenticada con `user.active === false`.

La pantalla muestra únicamente:

- aviso de verificación pendiente;
- email a verificar;
- botón “Reenviar email”;
- botón “Ya verifiqué mi email” para refrescar `/users`;
- botón “Cerrar sesión”.

No se muestran navegación ni contenido privado mientras `active` sea `false`.

#### Reenvío

```http
POST /api/users/resend-verification
cpm_user_app_token: TOKEN
Content-Type: application/json

{}
```

Estados:

- 200: mensaje de éxito;
- 400: informar que la cuenta ya está verificada y refrescar estado;
- 401: limpiar sesión y volver a login;
- 429: mostrar cooldown/rate limit;
- 503: informar que no se pudo enviar y permitir reintento posterior.

Agregar cooldown local visible después de un envío exitoso o 429 para evitar reintentos continuos.

### 3.5 Verificación desde el correo

Ruta: `/verify-email?token=...`.

Llamada requerida, una sola vez:

```http
POST /api/users/verify-email
Content-Type: application/json
```

```json
{
  "token": "..."
}
```

Restricciones:

1. El token nunca se envía en query string a la API.
2. No se registra en consola, analytics ni almacenamiento persistente.
3. Evitar la ejecución duplicada causada por React Strict Mode con un ref o control equivalente.
4. Al recargar, una verificación ya consumida no debe repetirse automáticamente sin control explícito.
5. Mostrar estados `loading`, `success` y `error`.
6. En éxito, refrescar `/users` si existe sesión.
7. Si hay sesión, navegar a la ruta privada solicitada solo después de `active: true`.
8. Si no hay sesión, mostrar opción clara para continuar al login; no iniciar sesión automáticamente.

### 3.6 Logout

```http
POST /api/auth/logout
cpm_user_app_token: TOKEN
Content-Type: application/json

{}
```

Reglas:

1. Intentar logout remoto cuando exista token.
2. Borrar siempre token y estado local en un bloque `finally`.
3. Limpiar Redux.
4. Redirigir a `/login` desde acciones visibles o rutas protegidas.
5. Un error 401/503 del logout remoto no debe dejar estado local de sesión.

### 3.7 Protección de rutas privadas

Una ruta privada solo renderiza contenido cuando:

```text
isAuthenticated === true
&& user.active === true
```

Casos:

- no inicializado: splash/loading;
- no autenticado: redirigir a `/login?returnUrl=...`;
- autenticado y no verificado: redirigir a `/email-verification?returnUrl=...`;
- autenticado y verificado: renderizar contenido.

### 3.8 Manejo global de 403

Ante una respuesta privada:

```json
{
  "error": "Debés verificar tu email para acceder a la plataforma",
  "code": "EMAIL_NOT_VERIFIED"
}
```

1. No borrar la sesión.
2. Emitir evento global específico, por ejemplo `cpm:email-verification-required`.
3. Actualizar/refrescar el usuario si es necesario.
4. Reemplazar contenido privado por la pantalla/ruta de verificación.
5. Distinguir este caso de 401, que sí invalida sesión.

## 4. Cliente HTTP único

### Base URL

```ts
process.env.NEXT_PUBLIC_API_URL ||
  (NODE_ENV === "production"
    ? "https://api.cpm.trading/api"
    : "http://localhost:4000/api")
```

### Headers

- `Content-Type: application/json` salvo FormData.
- `cpm_user_app_token` cuando exista sesión y el endpoint lo requiera.
- No incluir token en endpoints públicos ni en verificación/reset por token.

### Errores

Normalizar mensajes para red, timeout, 400, 401, 403, 409, 429 y 503. El 401 dispara logout global; `EMAIL_NOT_VERIFIED` dispara el evento de verificación sin borrar sesión.

## 5. Tipos requeridos

Actualizar `UserDetail` para soportar respuestas parciales:

- `email`
- `active`
- `verification_required`

Los campos de plataforma detallados deben permanecer opcionales para no fingir que `/users` siempre devuelve un perfil completo.

Actualizar el payload de registro para incluir `termsAccepted: boolean`.

## 6. Estrategia de implementación por pasos

1. Contrato y tipos de API.
2. Cliente HTTP único, eventos globales y logout.
3. Registro y login adaptados.
4. Pantalla exclusiva de verificación y reenvío.
5. Verificación segura y anti-duplicación.
6. Guards privados y manejo `EMAIL_NOT_VERIFIED`.
7. Tests unitarios/componentes.
8. Validación de producción y despliegue.

Cada paso debe actualizar `docs/documentacion-tecnica-frontend.md` y `docs/progreso-verificacion-email.md`.

## 7. Casos de prueba mínimos

### Registro

- Envía `termsAccepted: true` solo con checkbox aceptado.
- Construye `POST .../auth/register` correctamente.
- 201 con `emailSent: false` muestra aviso útil.
- 409 muestra email existente.
- 429 muestra rate limit.

### Login

- Guarda token.
- Envía `cpm_user_app_token` a `/users`.
- Usuario inactivo queda autenticado y bloqueado fuera de contenido privado.
- Usuario activo entra a la plataforma.

### Verificación pendiente

- Muestra email, reenvío y logout exclusivamente.
- Cooldown bloquea reenvíos.
- 400, 401, 429 y 503 se manejan por separado.

### Verificación del enlace

- Se envía una sola vez con token en body.
- No aparece token en URL de API ni logs.
- Usuario autenticado refresca estado.
- Usuario no autenticado continúa a login.
- Token inválido/consumido muestra error recuperable.

### Protección

- Recarga con token inválido limpia sesión.
- Usuario inactivo no renderiza dashboard.
- 403 `EMAIL_NOT_VERIFIED` conserva token y muestra verificación.
- Logout local y remoto limpian sesión en todos los casos.

## 8. Comandos de validación

```bash
npm run lint
npx tsc --noEmit
npm run build
npm test
```

Registrar cualquier limitación o comando no disponible. No convertir advertencias existentes de lint en criterios de bloqueo si no fueron introducidas por el cambio, salvo que el build falle.

## 9. Criterios de aceptación

- Registro respeta el contrato completo.
- Usuario inactivo no ve contenido privado.
- Login, recarga y logout funcionan.
- Verificación se consume una sola vez y usa body.
- Reenvío gestiona todos los estados requeridos.
- 403 específico no elimina la sesión.
- El header es exactamente `cpm_user_app_token`.
- La base productiva es `https://api.cpm.trading/api`.
- No se incluyen secretos ni tokens en logs.
- Build productivo validado en Node 26.
