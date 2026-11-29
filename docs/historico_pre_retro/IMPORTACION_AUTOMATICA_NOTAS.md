> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Cambio solicitado: padrón automático sin confirmación individual

**Justificación:** el archivo de matrícula llega del área académica. El administrador de la biblioteca no debe registrar, aprobar ni habilitar alumnos uno por uno.

**Flujo actual:** Administrador → Importar padrón académico → período → seleccionar Excel .xlsx → **Importar Excel y actualizar estudiantes**. Un clic valida códigos/correos únicos y su correspondencia con las cuentas, el formato institucional, la existencia de la carrera y el rango de ciclo; cuando todo es correcto, aplica el lote entero mediante una única transacción SQLite. No existe segundo botón de confirmación. Si hay filas erróneas, muestra el número de fila y no modifica ninguna cuenta. Queda historial de importaciones y cambios por estudiante.

**Estudiantes nuevos:** aparecen activos en el padrón y pueden ser seleccionados para la gestión de préstamos. Los estudiantes existentes conservan su estado, incluso si fueron desactivados manualmente; los ausentes del archivo no se desactivan. La importación no incrementa ciclos por calendario. El sistema impide reutilizar el mismo archivo con el mismo período y no permite que dos estudiantes compartan un código o correo.

**Límite de autenticación:** el Excel solo contiene datos académicos, no claves ni pruebas de identidad. Se almacena para cada usuario nuevo un secreto aleatorio no comunicado, por lo que esos alumnos **no podrán entrar personalmente al portal todavía** aunque su registro académico esté activo. Para producción, conectar autenticación institucional o un procedimiento seguro de entrega masiva de credenciales; no asignar 12345678 a todo el padrón ni permitir recuperación solo con código/correo público. Las cuentas de demostración originales siguen funcionando.

**Formato:** archivo `.xlsx` auténtico, hoja `Padron`, columnas `codigo, nombres, apellidos, correo, carrera, ciclo`, hasta 2,000 alumnos por archivo y 5 MB.

**Pruebas independientes:** `node --test tests/mejoras_profesor.test.js tests/padron_automatico.test.js tests/reglas_basicas.test.js` (21 aprobadas durante esta revisión). La compilación visual completa debe comprobarse en la computadora con dependencias instaladas.
