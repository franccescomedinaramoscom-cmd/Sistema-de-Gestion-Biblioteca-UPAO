> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Evidencias de avance y entregables reutilizables — Jira

La captura de pantalla sirve como **evidencia complementaria**, no como entrega de código. Adjuntar en Jira un commit, una referencia de archivo, documentación de API, migración, prueba y una URL que se haya comprobado realmente. No usar URLs inventadas ni dar por publicado un proyecto alojado solo en `localhost`.

| Trabajo | Entregable reutilizable en el ZIP | Prueba / evidencia recomendada |
|---|---|---|
| HU-02 padrón académico | `server/mejoras.js`, `server/xlsx_padron.js`, `server/schema.sql`, `src/avanzado.jsx` (PanelPadron) | Excel .xlsx de ejemplo + resultados automáticos de validación y lote importado + `tests/mejoras_profesor.test.js` |
| HU-02 trazabilidad del ciclo | `estudiantes_cambios` en `server/schema.sql`, `server/app.js` y `server/mejoras.js` | Captura del historial de alumno anterior/nuevo, período, responsable |
| HU-03 ubicación de copia | `PATCH /api/ejemplares/:id/ubicacion` y `ejemplares_ubicaciones`; `src/main.jsx` | Pantalla real «Ejemplares → Ubicación», consulta posterior y auditoría |
| HU-06 asignación de copia | `server/app.js` y `src/main.jsx` | Al aprobar solicitud, ejemplar con código, estante y fila |
| HU-08 devolución dañada | `POST /api/prestamos/:id/devolver`, `src/main.jsx` | Estado mantenimiento, ejemplar no disponible, reporte de reposiciones |
| HU-11 sanción corregible | `POST /api/sanciones/:id/corregir`, `sanciones_revision` | Rechazo al bibliotecario, corrección por administrador con motivo, historial |
| HU-17 alertas de vencimiento | `GET /api/alertas/atrasos`, `src/avanzado.jsx` | Casos ayer/hoy/mañana; ninguna sanción automática por simple atraso |
| HU-18 jefe de biblioteca | `GET /api/reposiciones`, `src/avanzado.jsx` | Lista de copia perdida/dañada/baja, con código y ubicación |

## Cómo dejar Jira listo

1. Separar el **diseño de interfaz** (archivo/componente editable) de la **programación** (API, lógica, pruebas). Si el diseño está terminado, vincular el componente real, no solo un dibujo.
2. Subir a GitHub un repositorio privado del equipo, sin `data/`, `.env`, tokens ngrok ni datos reales; adjuntar el enlace de commit o pull request a la subtarea correspondiente.
3. Agregar en cada historia los casos de prueba: datos iniciales, acción, resultado esperado, resultado obtenido, ejecutor y fecha. Adjuntar resultados de `npm.cmd test` y capturas de la interfaz solo cuando corran efectivamente.
4. La aceptación y velocidad real dependen de historias **completadas y aceptadas**, no de que una parte del código exista. No reportar los 21 SP planeados del Sprint 1 como velocidad real sin evidencia de aceptación.
5. Cuando se use ngrok, dejar claro que es una demostración temporal, no un despliegue permanente. Comparte únicamente datos ficticios.
