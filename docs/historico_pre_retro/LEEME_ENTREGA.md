# Biblioteca UPAO — padrón, ID y plazo de 7 días

## Reglas vigentes
- Ingreso con ID de 9 dígitos que comienza con 000 (columna `codigo`, texto) y contraseña individual para los tres roles. El correo no es un identificador de acceso.
- El administrador y el bibliotecario importan el padrón Excel. Ningún rol puede registrar o editar estudiantes individualmente. Los dos roles de personal pueden consultarlos y consultar sus cambios académicos.
- Solo el administrador puede desactivar/reactivar. Se rechaza la desactivación si hay préstamos sin devolver; se cancelan solicitudes abiertas, se liberan reservas y se revocan sesiones al desactivar. No se elimina historial.
- El padrón conserva el estado de los estudiantes existentes, aparezcan o no en el archivo. Los nuevos quedan activos para préstamos; para entrar al portal requieren contraseña individual asignada tras verificar identidad por el administrador (HU-09). No hay conexión al sistema de autenticación real de UPAO.
- Préstamo inicial máximo: siete días calendario, para entregas de solicitudes y préstamos presenciales. Se conserva la renovación independiente de HU-12 hasta confirmar la política.
- Los datos anteriores se conservan. Respaldar `data/` con el servidor detenido antes de aplicar cambios. Nunca sustituir datos reales con las bases temporales de pruebas.

## Abrir y verificar desde VS Code
Con Node.js 24.15.0 o compatible de la rama 24 y en la carpeta de package.json:

```powershell
npm.cmd ci
npm.cmd install --prefix navegador --no-audit --no-fund
npm.cmd run test:unit
npm.cmd run release:verify
npm.cmd start
```

Abrir http://localhost:3000. Si necesitas ver las pruebas web, configurar `$env:BROWSER_VISIBLE = '1'` antes de release:verify. No arrancar manualmente el servidor para las pruebas de navegador: se abren instancias temporales independientes. Si un comando falla, detenerse y revisar la salida. La extensión Node Test Runner de VS Code es opcional. Las cuentas de una base recién creada son 000900001, 000900002, 000900003 y 000900004; contraseña inicial de prueba 12345678. No son cuentas institucionales reales.

## Archivos y resultados
- `src/` y `server/`: código de aplicación.
- `tests/` y `navegador/`: pruebas separadas; se conservan 75 códigos CP y 9 escenarios WEB.
- `docs/Informe_Biblioteca_UPAO_ID_9_Digitos.docx`: informe actualizado.
- `docs/Matriz_Riesgos_Biblioteca_UPAO.xlsx`: matriz anterior conservada, no recalificada en esta revisión.
- `docs/evidencia_revision/id_9_digitos/resultados_aislados.txt`: ejecución aislada real (45/45, incluye 22 unitarias) con Node 22.16.0. La integración completa sigue pendiente.
- `.github/workflows/ci-cd.yml`: flujo CI/CD de prueba, pendiente de ejecución real en GitHub. Las evidencias anteriores son históricas.

La instalación integral, las pruebas HTTP/DOM, las pruebas en navegador y la compilación siguen pendientes de ejecución en un entorno con Node 24 y dependencias. No se acredita 100% integral. Las decisiones de esta versión se basan en las instrucciones escritas del usuario; no fue posible transcribir fiablemente los audios. Confirmar con el docente las reglas de renovación, pérdida, bloqueo de acceso y política de bajas.

## Libros más solicitados
Administrador y bibliotecario pueden consultar y descargar el reporte en Excel (.xlsx). Una fila por título, orden por solicitudes registradas (todos los estados y atenciones presenciales), filtro por fecha de solicitud, entregadas y existencias actuales. No se exportan nombres ni identificadores de estudiantes. El reporte de reposición por daños/pérdidas permanece separado; tampoco incluye el ID del estudiante en su archivo. Las solicitudes rechazadas antes de registrarse no se cuentan.
