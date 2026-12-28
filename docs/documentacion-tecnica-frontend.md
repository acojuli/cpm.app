# Documentación técnica del frontend CPM

Documento vivo. Actualizar en cada paso de implementación junto con `docs/progreso-verificacion-email.md`.

## 1. Estado del documento

- Última revisión: 2026-12-27
- Alcance: arquitectura actual, autenticación, verificación de email, API, despliegue y deudas conocidas.
- Base de contrato: `C:\dev\cpm-api\docs\prompt-frontend-verificacion.md`
- Especificación de implementación: `docs/spec-flujo-registro-verificacion.md`

## 2. Stack

- Next.js 15.5.9, Pages Router
- React 18.3.1
- TypeScript 5.9.3
- Redux Toolkit + React Redux
- Axios
- MUI 5
- Formik + Yup
- Node.js 26 en Vercel

## 3. URLs y entornos

- Frontend: `https://cpm.trading`
- API: `https://api.cpm.trading/api`
- Variable cliente: `NEXT_PUBLIC_API_URL`
- Producción por fallback: `https://api.cpm.trading/api`
- Desarrollo por fallback: `http://localhost:4000/api`

El fallback productivo no debe apuntar a Render ni al hostname directo de Railway cuando exista el dominio API personalizado.

## 4. Estructura relevante

```text
src/
  components/authentication/
    auth-guard.tsx
    guest-guard.tsx
    jwt-login.tsx
    jwt-register.tsx
  contexts/
    jwt-context.tsx
  pages/
    register.tsx
    login.tsx
    email-verification/index.tsx
    verify-email.tsx
  services/
    api-config.ts
    api-client.ts
    api-auth.ts
  slices/
    user-slice.ts
  store/
    index.ts
  types/user-data/
```

## 5. Flujo de autenticación actual

### Cliente HTTP

- `src/services/api-client.ts`
- Axios centralizado con base URL y timeout de 20 segundos.
- Header privado: `cpm_user_app_token`.
- Endpoints públicos conocidos se comparan con `endsWith` en `PUBLIC_ENDPOINTS`.
- 401 no público dispara `cpm:unauthorized`.

### Estado de sesión

- `src/contexts/jwt-context.tsx` mantiene:
  - `isInitialized`
  - `isAuthenticated`
  - `user`
- También sincroniza estado con Redux (`user-slice`).
- Token local: `accessToken`.

### Inicialización

1. Leer `accessToken` de localStorage.
2. Si existe, consultar `/users`.
3. Si responde bien, autenticar y guardar usuario.
4. Si falla, limpiar sesión.

### Guards

- `AuthGuard` protege rutas y redirige usuarios no autenticados a `/login`.
- Si encuentra `user.active === false`, redirige a `/email-verification`.

## 6. Brechas conocidas al 2026-12-27

Las siguientes brechas del contrato siguen pendientes:

1. Falta una suite de componentes específica para cooldown y respuestas 400/401/429/503 de reenvío.
2. Falta una prueba manual de extremo a extremo con una cuenta real.
3. El soporte de token mock sigue disponible; debe retirarse o aislarse explícitamente a desarrollo.
4. La verificación de una carga nueva con token ya consumido muestra error recuperable, pero el backend determina que ya no puede repetirse; esto requiere redacción UX final.
5. Hay avisos de lint histórico de formato, sin errores de compilación.

Los puntos de contrato resueltos quedan descritos en `docs/progreso-verificacion-email.md` y deben conservarse en futuras refactorizaciones.

## 7. Contrato backend que debe mantenerse

### Registro

```http
POST /api/auth/register
```

Body: `firstname`, `lastname`, `email`, `password`, `termsAccepted`.

### Login

```http
POST /api/auth/login
```

Body: `email`, `password`.

Respuesta: `token` + `user`.

### Usuario actual

```http
GET /api/users
cpm_user_app_token: TOKEN
```

Puede devolver solo:

```json
{
  "email": "ana@example.com",
  "active": false,
  "verification_required": true
}
```

### Reenvío

```http
POST /api/users/resend-verification
cpm_user_app_token: TOKEN

{}
```

### Verificación

```http
POST /api/users/verify-email

{"token":"..."}
```

No usar query string para este token.

### Logout

```http
POST /api/auth/logout
cpm_user_app_token: TOKEN

{}
```

### Contenido privado

403 esperado:

```json
{
  "code": "EMAIL_NOT_VERIFIED"
}
```

No se debe limpiar sesión en este caso.

## 8. Arquitectura objetivo

### API

- Configuración única en `api-config.ts`.
- Cliente único en `api-client.ts`.
- Métodos de negocio en `api-auth.ts`.
- Eventos globales:
  - `cpm:unauthorized` para 401;
  - `cpm:email-verification-required` para 403 específico.

### Estado

El contexto de auth es la fuente principal para inicialización y sesión. Redux conserva compatibilidad para vistas existentes, pero debe sincronizar el mismo usuario.

El usuario no verificado es un estado válido y autenticado:

```text
token presente + active false = sesión válida, acceso privado bloqueado
```

### Navegación

- `/register`: registro.
- `/login`: login.
- `/email-verification`: espera de verificación para sesión inactiva.
- `/verify-email?token=...`: consumo del token del correo.
- Rutas privadas: requieren sesión y `active: true`.

## 9. Seguridad

- El token de sesión no se incluye en URLs ni logs.
- El token de verificación no se guarda en localStorage/sessionStorage.
- El token de verificación tampoco aparece en llamadas API por query string.
- Las rutas públicas no reciben header de sesión accidentalmente.
- Los errores 401 eliminan sesión local.
- Los errores 403 `EMAIL_NOT_VERIFIED` conservan sesión.

Nota: la implementación actual incluye una excepción de mock con `sessionStorage` para verificación local. Debe permanecer aislada de producción o retirarse al completar la integración real.

## 10. Pruebas recomendadas

### Unitarias

- Resolución de base URL.
- Clasificación de endpoints públicos.
- Normalización de errores.
- Reducción/actualización del contexto auth.

### Componentes

- Registro con términos aceptados/no aceptados.
- Login inactivo y activo.
- Pantalla de verificación pendiente.
- Cooldown de reenvío.
- Verificación anti-duplicación.
- Logout con éxito/error.

### Integración

- `POST /auth/register`.
- `POST /auth/login` seguido de `GET /users`.
- `POST /users/resend-verification` con header.
- `POST /users/verify-email` con token en body.
- `403 EMAIL_NOT_VERIFIED` sin logout.
- `401` con logout.

## 11. Validación de build y despliegue

Comandos de referencia:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm test
```

Despliegue:

- Producción desde `develop` mediante Vercel.
- Node 26.
- Confirmar en Vercel que `NEXT_PUBLIC_API_URL` esté en Production.
- Las variables `NEXT_PUBLIC_*` se incorporan durante el build; cambiar la variable requiere redeploy.

## 12. Registro de cambios

Añadir aquí cada cambio técnico relevante con fecha, archivos, pruebas y resultado.

### 2026-12-27

- Verificada la configuración API: `NEXT_PUBLIC_API_URL=https://api.cpm.trading/api`.
- Confirmado que producción puede seguir sirviendo un build antiguo si la rama/producto Vercel es incorrecto.
- Creada `docs/spec-flujo-registro-verificacion.md`.
- Adaptado registro para enviar `termsAccepted`.
- Adaptado login para consultar `/users` antes de decidir navegación.
- Añadido logout remoto con limpieza local garantizada.
- Corregido `/users/verify-email` para enviar token en body y evitar duplicación Strict Mode.
- Añadida pantalla de verificación con cooldown de reenvío y logout explícito.
- Añadidos eventos separados para 401 y 403 `EMAIL_NOT_VERIFIED`.
- Añadido listener global de verificación pendiente.
- Añadidos tipos parciales/normalización de `/users`.
- Configurado Vitest con 18 tests; tests, TypeScript y build pasan.
