# Biblioteca UPAO — guía de verificación y demostración

Esta es una copia propuesta del proyecto. No reemplaza tus archivos originales ni tu base real. Usa datos ficticios, en una carpeta independiente. No se incluye node_modules, dist ni la base local.

## Ejecutar en Windows

Abre la carpeta Biblioteca_UPAO_4_Sprints (la que contiene package.json) en VS Code. Usa Node 24.15.0 o compatible de la rama 24.

```powershell
node -v
npm.cmd ci
npm.cmd install --prefix navegador --no-audit --no-fund
npm.cmd run release:verify
npm.cmd start
```

Ejecuta el último comando únicamente si el anterior termina correctamente. Abre la dirección mostrada por el servidor (normalmente http://localhost:3000). El comando release:verify ejecuta pruebas, produce evidencias/pruebas.txt y evidencias/pruebas.xml, compila y verifica un arranque temporal. Para solo casos nuevos: npm.cmd run test:casos. Para regresión completa: npm.cmd test. Revisa npm.cmd audit antes de cualquier publicación; no fuerces actualizaciones sin pruebas.

## Evidencia y límites

Se prepararon 75 casos trazables: 71 de API/SQLite y 4 DOM/React con API simulada. Se conservan las pruebas anteriores y se añadieron dos comprobaciones aisladas. En el entorno de revisión, 23 pruebas aisladas pasaron; npm ci no pudo instalar todas las dependencias, por lo que las pruebas HTTP/DOM y el build no pudieron validarse completamente. Los registros en docs/evidencia_revision/ son resultados reales, no una certificación. Los fallos de carga no equivalen a defectos funcionales. El Excel exacto se comprobó en una base temporal: cuatro filas, dos nuevas, dos actualizadas, cuatro auditorías y rechazo de repetición. El ejemplo docente de bloqueo 3 intentos/30 minutos no coincide con la regla implementada de 12 fallos por IP/10 minutos; confirmar antes de cambiarla.

## Demostración DevOps grabada

1. Ejecuta la versión original de esta copia y muestra la pantalla de inicio (datos demo). Detén el servidor con Ctrl+C.
2. En src/main.jsx busca `Encuentra el libro que necesitas.` y reemplázalo por `Encuentra y solicita tu próximo libro.` Guarda.
3. Ejecuta `npm.cmd run release:verify`. Si falla, corrige el error y repite; no declares aprobado.
4. Ejecuta `npm.cmd start`, abre el sistema y verifica el texto y un flujo funcional. Conserva el reporte y graba el cambio, pruebas, compilación y arranque.
5. Si tienes repositorio autorizado, trabaja en rama, realiza commit y push/PR. El workflow `.github/workflows/ci-cd.yml` separa integrar (test, reporte, build, artefacto) de operacion-prueba (instalación de producción, arranque temporal y smoke). Descarga las evidencias y registra el commit. El workflow no publica un servidor permanente y no fue ejecutado aquí.
6. Para revertir una entrega, detén el servicio y recupera el artefacto anterior y, cuando corresponda, el respaldo SQLite consistente. Nunca borres la base activa ni copies datos reales a un repositorio público.

El informe Word incorpora las fichas de las veinte historias; el Excel de riesgos usa ponderaciones 60/30/10 y escala propuesta 1–3. Confirma la escala, cantidad de riesgos y política de bloqueo con el docente. La aceptación final requiere una ejecución completa en tu entorno, la evidencia de despliegue y la validación del equipo.

**Actualización:** el comando `release:verify` incluye ahora los ocho escenarios en navegador real. Consulta `docs/PRUEBAS_NAVEGADOR.md` (o `PRUEBAS_NAVEGADOR.md` desde la carpeta docs).
