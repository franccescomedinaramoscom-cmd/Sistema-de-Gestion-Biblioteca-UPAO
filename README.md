# Biblioteca UPAO — INTEGRAL | revisión docente 28/11/2026

Aplicación integral de las 20 historias y cuatro sprints. Correcciones locales, no publicadas. 321 CP documentados y verificados estáticamente. 47/47 aisladas corresponden a la revisión anterior (Node 22.16.0 SQLite experimental). HTTP, DOM, navegador, build y CI revisión pendientes. No sumar resultados acumulados entre entregas.

## Ejecutar en Windows
Descomprimir y abrir esta carpeta (raíz con package.json). Node 24.15.0. CMD o PowerShell:

```cmd
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Abrir http://localhost:3000. Cuentas de demostración: administrador 000900001, bibliotecario 000900002, estudiantes 000900003 y 000900004; contraseña de laboratorio 12345678. No exponer estas cuentas a Internet ni usar datos reales. Para conservar datos, respaldar la base SQLite antes de actualizar; nunca copiar una base de pruebas sobre la base operativa. La migración de vigencia es aditiva, no borra usuarios.

## Validación
```cmd
npm.cmd ci --prefix navegador
node navegador/node_modules/playwright-core/cli.js install chromium
npm.cmd run test:trazabilidad
npm.cmd run test:report
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run test:smoke
```

`docs/INDICE_PRUEBAS.md` contiene IDs, rutas y riesgos; `docs/casos-trazables.json` es el catálogo técnico. Ejecutar un CP individual con `npm.cmd run test:caso -- CP-01-02`. El verificador detecta CP ausentes, duplicados, huérfanos y resultados JUnit faltantes. Además: python scripts/verificar_documentos.py contrasta Word y Excel.

## Reglas de la revisión
- La vigencia académica depende del padrón oficial completo confirmado desde HU-02. El modo incremental/parcial no cambia ausentes. Alumnos antiguos conservan identidad e historial; no recuperan acceso por un cambio de contraseña o bloqueo levantado. Solo personal autorizado consulta su información.
- En la integral se conservan préstamos y sanciones; se cancelan solicitudes abiertas de antiguos y liberan reservas, se bloquean nuevas entregas/renovaciones y se permiten devoluciones por personal autorizado.
- Duplicidad de libro por código: caso propio, mensaje y DB; ejemplar duplicado y permisos por separado desde HU-03. No se añade ISBN obligatorio.
- Mantener límite inicial de 7 días y regla de renovación anterior, sujetos a aclaración; no cambiar 12 fallos/10 min sin confirmación docente.
- El job de QA persistente es optativo y requiere servidor y secretos; `docs/DESPLIEGUE_QA.md` explica cómo configurarlo. No se ha ejecutado.

`docs/historico_pre_retro/` contiene documentación y evidencias anteriores; no usar como requisitos vigentes. `evidencias/validacion_revision/` contiene las ejecuciones aisladas de la revisión anterior. `evidencias/validacion_detallada/` contiene las comprobaciones estáticas actuales.

## Ampliación detallada
Ver docs/REVISION_COBERTURA.md. Reejecución: 47/47 aisladas existentes; 321 CP codificados, no 321 aprobados.
