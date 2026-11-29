> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Mejoras Biblioteca UPAO – retroalimentación del 28/10/2026

**Fuente:** dos grabaciones de la conversación del equipo con el docente, 14:55 y 15:28. **Exclusión acordada:** NO se enviarán notificaciones por correo de vencimiento.

## Qué se implementó

1. **Padrón semestral:** `Administrador → Importar padrón académico`. Acepta únicamente Excel `.xlsx` con hoja `Padron`. Columnas: `codigo,nombres,apellidos,correo,carrera,ciclo`. Las cabeceras van en la primera fila y las columnas A–F; el archivo puede editarse directamente en Excel. El administrador elige `2027-I`, carga el archivo y pulsa Importar Excel una sola vez, sin confirmación manual. Se bloquean códigos/correos duplicados, carreras desconocidas, ciclos fuera del plan y archivos superiores a 2000 alumnos o 5 MB. Al importar se usa una transacción SQLite; las filas incorrectas impiden todo el lote. Reaplicar exactamente el mismo archivo y período es un conflicto. **Nunca se desactiva a los ausentes, ni se incrementan automáticamente los ciclos.** Los nuevos quedan activos para la gestión de biblioteca sin confirmación individual; al no contener credenciales el Excel, se conserva un secreto aleatorio no comunicado para impedir acceso web no acreditado. Esta protección implica un procedimiento de alta institucional aún pendiente para producción real (p. ej., SSO UPAO).
2. **Historia académica:** `Estudiantes → Historial`. Conserva origen (`padron` o edición manual), período, responsable, fecha y campos anterior/nuevo. Los registros anteriores a la actualización no se recrean ni inventan. Los cambios normales de nombre/carrera/ciclo se conservan.
3. **Ubicación física por ejemplar:** `Catálogo → Ejemplares → Ubicación`. Cada copia recibe sala, estante y fila propios; los cambios quedan en `ejemplares_ubicaciones` y se exponen junto al ejemplar cuando se aprueban/consultan solicitudes. Una misma obra puede tener copias en ubicaciones distintas. No se puede editar ubicación de una copia dada de baja.
4. **Alertas de atrasos:** `Bibliotecario → Préstamos vencidos`, basado en fecha de vencimiento y devoluciones registradas en la zona horaria Lima. El vencimiento es distinto de una sanción. Antes de imponerla el personal verifica la devolución física. No se generan sanciones automáticas por el mero atraso.
5. **Sanción corregible:** `Administrador → Corregir sanciones`; la corrección exige motivo de al menos ocho caracteres y conserva en SQLite la sanción anterior, responsable de la corrección y fecha. El bibliotecario puede registrar sanciones según el sistema previo; el administrador resuelve reclamaciones.
6. **Reporte de reposiciones:** `Administrador → Libros por reponer`: copia única en estado `mantenimiento`/`baja` o pérdida sin resolver, título, código, ubicación y **estudiante vinculado a una incidencia de daño/pérdida, si existe** (esto NO prueba responsabilidad por daños). No se genera ni se autoriza una compra automáticamente.
7. **Autores de demostración:** la obra inicial `LIB-104` conserva a Stuart Russell y Peter Norvig como dos autores separados, incluso al abrir una base de ejemplo antigua sin modificar otros títulos.
8. **Devolución visible:** `Bibliotecario → Préstamos → Devolver`. Permite indicar `bueno` o `mantenimiento`; el segundo estado aparece en la consulta de reposiciones. Conserva reglas del servidor sobre repetición y préstamos abiertos.
9. **Jira y pruebas:** archivo `EVIDENCIAS_VERIFICABLES_JIRA.md` con rutas, criterios, comandos y sugerencia de referencia Git. Tests añadidos `tests/mejoras_profesor.test.js` (10 comprobaciones automáticas de las mejoras).

## Aspectos aún no cubiertos (no confundir con completado)

- No hay sincronización real con Banner ni verificación de datos académicos oficiales; la biblioteca recibe un archivo autorizado de prueba. El correo debe seguir el formato configurado y no está verificado por UPAO.
- La carga de `.xlsx` está implementada con una hoja `Padron` y seis cabeceras exactas. No admite `.csv`, `.xls` ni macros. Límite: 2000 alumnos/5 MB por lote. Para una escala institucional harían falta procesos autorizados por lotes, reintentos y trazabilidad administrativa.
- No se envían correos automáticos, por petición expresa del equipo.
- No se integra con compras, multas ni sanciones institucionales externas. No se publican datos académicos públicamente por ngrok; utilizar datos ficticios y una red autorizada.
- No se han publicado enlaces públicos ni repositorios reales desde este ZIP. Las evidencias Jira requieren que el equipo publique una versión autorizada y agregue enlaces reales a cada tarea.
- La distribución vigente de historias, SP y estimaciones del informe es una **línea base**. Las mejoras son refinamientos pendientes de la estimación, asignación y aceptación del equipo: NO se agregan ficticiamente a la velocidad real.

## Instalación y prueba local

```
# En PowerShell, desde la carpeta del package.json
$env:Path = "$env:USERPROFILE\node-portable\node-v24.21.0-win-x64;$env:Path"
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd start
```

Luego abrir `http://localhost:3000`. En bases existentes, **respaldar `data/biblioteca.sqlite` con el servidor detenido** antes de actualizar. El esquema crea las nuevas tablas y migra las columnas sala/estante/fila sin eliminar registros. Ejecutar pruebas sobre base temporal, no sobre una base en uso.

## Pruebas ejecutadas en entorno de preparación

- 11/11 comprobaciones de `tests/mejoras_profesor.test.js` aprobadas (importación, errores, roles, cambio de ciclo, ubicación, alertas, reposiciones y sanción corregida).
- 6/6 comprobaciones de `tests/reglas_basicas.test.js` aprobadas.
- Validación sintáctica de archivos JavaScript y parseo JSX: sin errores.
- **Límite:** en este entorno no fue posible instalar todas las dependencias de npm; no se pudo ejecutar la batería funcional completa del servidor con Express ni la compilación final Vite. Ejecutar en Windows antes de cerrar las historias en Jira.
