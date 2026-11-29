# Guía rápida — padrón académico Excel (.xlsx)

**Único formato de importación:** Excel `.xlsx` real (no admite CSV, XLS antiguo ni cambiar la extensión de un CSV).

1. Inicia Biblioteca UPAO e ingresa como **administrador o bibliotecario**.
2. Abre **Importar padrón académico** y selecciona el archivo Excel autorizado. La plantilla local está en `ejemplos/`.
3. Abre el Excel y edita la hoja **Padron**. No cambies el nombre de esa hoja, ni los encabezados de la primera fila, ni el orden de las seis columnas: `codigo | nombres | apellidos | correo | carrera | ciclo`. La hoja **Guia** es informativa.
4. En la columna `codigo` escribe el **código único** del estudiante (trátalo como texto para conservar ceros iniciales). El correo debe ser institucional y concordar con los nombres/apellidos conforme a la regla académica de demostración. La `carrera` debe existir previamente y el `ciclo` debe estar entre 1 y el máximo de la carrera.
5. Guarda como **Libro de Excel (.xlsx)**. No uses CSV.
6. De vuelta en el sistema, elige el período y sube el archivo Excel. Pulsa **Importar Excel y actualizar estudiantes** una sola vez. El sistema valida todo el archivo en un mismo proceso y aplica todos los cambios automáticamente cuando no hay errores. **No se pide confirmar ni activar a cada estudiante.**
7. Si un código o correo aparece dos veces en el Excel, ya pertenece a otra cuenta, una carrera no existe o un ciclo no corresponde, el sistema muestra las filas con error y **no guarda ningún registro del lote**. Corrige el Excel y vuelve a cargarlo. Se registra el lote, fecha, responsable y los cambios académicos por estudiante.

### Ejemplo del cambio de ciclo

En la base de demostración, `000900003` está en ciclo **5**. En el Excel de ejemplo figura ciclo **6**, así que en el resumen del lote aparecerá como **actualizar**. `000900050` es **nuevo** y se incorporará activo al padrón para fines de biblioteca. El archivo académico no contiene contraseñas ni verifica la identidad para iniciar sesión por web. El sistema no modifica a alumnos ausentes del archivo.

### Reglas y límites

- Máximo **2,000 estudiantes**, archivo de hasta **5 MB**, hoja `Padron`, seis columnas exactas.
- Los códigos y correos no deben repetirse, ni en el Excel ni en el sistema.
- Los estudiantes nuevos quedan activos para el padrón y las operaciones de biblioteca. No se asignan contraseñas compartidas ni se solicita activación manual uno por uno. Para ingresar a esta aplicación, el administrador asigna una contraseña individual en Restablecer contraseñas después de verificar identidad. No se reutilizan contraseñas institucionales reales.
- El número de ciclo no sube por calendario: viene del padrón académico de cada período.
- Si vuelves a importar los mismos datos para el mismo período, el sistema rechaza el lote duplicado.
- Las cuentas y correos son **ficticios de demostración**; no son matrículas oficiales reales.
- No se envían correos automáticos de vencimiento.

Solo el administrador puede desactivar o reactivar cuentas; la importación conserva el estado existente. No se permite editar o crear estudiantes manualmente.
