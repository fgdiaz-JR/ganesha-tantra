# Matriz de integración y evidencias

Registrar las interacciones que exige la rúbrica. Estado REAL significa que la interacción existe entre servicios en despliegue; no significa que todos los casos de aceptación estén probados. No presentar MOCK como integración final.

| Proveedor | Consumidor | Endpoint / puerto | Contrato | Estado | Evidencia disponible o pendiente |
| --- | --- | --- | --- | --- | --- |
| Frontend Vercel | API Render | GET /api/v1/auth (HTTPS/443) | JSON data con user null y role null sin sesión. | REAL | HTTP 200 observado en producción el 2026-11-28. Capturar evidencia por release. |
| Frontend Vercel | API Render | /api/v1/* con cookie Supabase | JSON data/error; multipart para archivos. | REAL | Rewrite configurado; registrar petición autenticada y respuesta. |
| API Render | Supabase Auth | SDK SSR auth.getUser() | Sesión cookie; usuario y rol. | REAL | Health respondió 200; flujos de login/expiración pendientes de evidenciar. |
| API Render | Supabase PostgreSQL | SDK Supabase/PostgREST HTTPS | Filas según tablas, restricciones y RLS. | REAL | Código y migraciones; adjuntar prueba positiva/negativa de RLS. |
| API Render / navegador | Supabase Storage | API signed upload y SDK Storage | Token temporal y rutas por bucket. | REAL | Código implementado; adjuntar carga y lectura reales. |

## Registro de ejecución

| Fecha UTC | Commit frontend | Commit backend | Proveedor | Consumidor | Endpoint | Respuesta observada | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28 | 6118d68 | extracción inicial pendiente | Vercel | Render | GET /api/v1/auth | HTTP 200 por Vercel y Render; sesión anónima | REAL | Adjuntar capturas/logs saneados al entregar. |

No pegues cookies, JWT, emails, URLs firmadas vigentes ni datos personales. Enlaza artifacts restringidos o guarda evidencias saneadas.
