# Correspondencia con rúbrica de Construcción de Software II 2026B

Esta matriz resume los criterios del documento de evaluación compartido (145 puntos). No asigna una calificación. Documentado no significa que la evidencia de ejecución ya esté adjunta.

| Criterio | Peso | Evidencia de código/documentación | Pendiente para sustentar nivel excelente |
| --- | ---: | --- | --- |
| Arquitectura hexagonal | 10 | Capas frontend, API, helper de acceso, adaptador Supabase y diagrama. | Aislar dominio/casos de uso tras puertos; diagrama correspondiente a interfaces y pruebas. |
| Integración entre microservicios | 20 | Frontend Vercel consume API Render vía HTTPS rewrite; API consulta Supabase. | API es independiente, pero no hay varios microservicios de dominio. Documentar contrato versionado, flujo real completo, errores y evidencia. Los ejemplos de Inventario/Identidad de la hoja no son componentes reales de este proyecto. |
| Gestión ágil del producto | 10 | Historias y criterios iniciales en gestion-agil.md. | Añadir prioridad acordada, HU verificables, sprints, entregas, impedimentos, decisiones y retrospectiva con evidencia. |
| Diseño de interfaz UI | 5 | Componentes compartidos, navegación responsive y diálogos accesibles. | Adjuntar diseño acordado y capturas desplegadas; comparar con el diseño vigente. |
| Experiencia UX | 10 | Formularios, estados, mensajes y flujos principales. | Probar con participantes; registrar observaciones e iteraciones. |
| Datos y persistencia | 10 | Diez migraciones SQL, FK, UNIQUE, CHECK, trigger de límite y RLS. | Registrar ejecución reproducible, índices justificados y pruebas de integridad/rollback. |
| Contratos API y documentación técnica | 15 | Rutas, métodos, autorización, DTOs principales y formato de respuesta documentados. | OpenAPI/Swagger vigente, Postman importable, errores por endpoint y validación cruzada. |
| Patrones y buenas prácticas | 5 | Cliente API, contexto de sesión/rol, Zod, RLS y token firmado. | Pruebas/diagrama que demuestren beneficio; no reclamar hexagonal completa sin puertos y casos de uso aislados. |
| Autenticación centralizada y seguridad | 10 | Supabase Auth, cookies SSR, roles de API y políticas RLS. | Evidenciar 401/403, expiración/suspensión y pruebas por rol. No incluir secretos reales en evidencia. |
| Pruebas V&V | 15 | Matriz positiva/negativa propuesta y comandos lint/build. | Ejecutar y adjuntar F08 trazables a HU, logs/capturas, correcciones y regresión. No hay suite de tests actualmente. |
| Trabajo en equipo e integración interequipos | 10 | Contrato y repositorios separados. | Añadir responsables, acuerdos, PRs revisadas, fechas, bloqueos y consumo por otro equipo. |
| Despliegue cloud y DevOps | 10 | Vercel frontend, Render backend y endpoint de salud. | Adjuntar logs de build/deploy, disponibilidad y evidencia de acceso desde entorno externo. |
| Sustentación del proyecto | 15 | Esta documentación apoya el recorrido técnico. | Preparar demo reproducible, explicar arquitectura/API/persistencia/pruebas y distribuir participación. |

## Mínimos antes de la entrega

1. SHA del frontend y backend presentados.
2. Evidencia HTTP Vercel → Render, operación autenticada y denegación 401/403.
3. OpenAPI y colección Postman coincidentes con contrato desplegado.
4. Logs de lint/build y casos V&V positivos/negativos ejecutados.
5. Evidencia de sprint, participación del equipo y demo reproducible.
