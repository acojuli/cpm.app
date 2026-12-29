# Progreso: registro y verificación de email

## 2026-12-27 — Integración con contrato backend

### Implementado

- Registro envía `termsAccepted` después de aceptación visual.
- Login guarda token y consulta `/users` para decidir acceso.
- Logout llama `POST /auth/logout` y limpia estado local en `finally`.
- `POST /users/verify-email` envía `{ token }` en body, sin query string.
- Verificación evita duplicación bajo React Strict Mode usando una Promise compartida.
- Pantalla `/email-verification` ofrece reenvío, comprobación, email y logout.
- Reenvío incorpora cooldown de 30 segundos y estados para 429/otros errores.
- `UserDetail` acepta respuesta parcial de `/users` y normaliza balance por defecto.
- Cliente emite eventos separados para 401 y 403 `EMAIL_NOT_VERIFIED`.
- Listener global redirige 403 de contenido privado a `/email-verification` conservando sesión.
- Guards bloquean contenido privado si `active !== true`.
- Helpers de reset eliminan token de query string y lo mantienen en body.

### Tests

- Configurado Vitest + jsdom + Testing Library.
- 18 tests en 5 archivos.
- Cobertura: contrato auth, header, endpoints públicos, 401/403, registro/términos, guards y verificación anti-duplicación.
- `npm test`: pasa.
- `npx tsc --noEmit`: pasa.
- `npm run build`: pasa, 15/15 páginas.
- `npm run lint`: finaliza con avisos preexistentes de formato; sin errores.

### Pendientes

- Añadir tests específicos de componente para cooldown y respuestas 400/401/429/503 de reenvío.
- Revisar en producción que la API no se sirva desde una build anterior/caché de Vercel.
- Ejecutar una prueba manual de extremo a extremo con una cuenta real, sin exponer secretos ni tokens.
- Decidir si retirar por completo el soporte de mock o mantenerlo aislado a desarrollo.

### Archivos principales

- `src/services/api-client.ts`
- `src/services/api-auth.ts`
- `src/contexts/jwt-context.tsx`
- `src/pages/email-verification/index.tsx`
- `src/pages/verify-email.tsx`
- `src/components/authentication/verification-required-listener.tsx`
- `src/types/user-data/user-detail.ts`
- `src/types/register/register-response.ts`
