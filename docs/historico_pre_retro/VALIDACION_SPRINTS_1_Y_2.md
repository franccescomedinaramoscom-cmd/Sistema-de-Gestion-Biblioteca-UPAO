> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Revisión técnica realizada sobre el ZIP recibido

- Se localizó el aviso amarillo «MVP · Sprint 2» en la captura, pero no apareció el texto en el código fuente ni en el JavaScript compilado del ZIP recibido. Se preparó una interfaz de esta entrega sin ese distintivo; para ver los cambios es necesario compilar y actualizar el navegador.
- La navegación principal se redujo a las pantallas pertinentes a los Sprints 1 y 2 del informe nuevo. Se añadió la gestión de restablecimiento administrativo de contraseñas sin mostrar otras funciones del Sprint 4.
- Se dejó de mostrar el botón de devolución, que pertenece al Sprint 3 en el informe actualizado. No se borró el código previo de los otros sprints.
- Se retiró de la pantalla pública el bloque que mostraba cuentas y contraseñas de prueba. Las credenciales se conservan en la documentación de desarrollo.
- Se incorporó una ruta de consulta para recuperar cuentas que requiere el rol administrador y no devuelve contraseñas ni hashes.
- Las cinco pruebas independientes de reglas básicas (`tests/reglas_basicas.test.js`) finalizaron correctamente en este entorno.
- Se comprobó el inicio de datos en SQLite con 4 cuentas, 6 títulos y 18 copias, además de hashes en lugar de contraseñas sin cifrar.
- Se comprobó sintaxis del código JavaScript del servidor y del JavaScript compilado con `node --check`.

**Limitación de esta revisión:** el entorno de elaboración no pudo descargar dependencias npm por falta de resolución de red; por ello no fue posible volver a ejecutar la suite completa de integración ni compilar aquí el JSX modificado. El ZIP incluye `package-lock.json`, `dist` de respaldo y un iniciador de Windows que instala dependencias y compila los archivos fuente. Antes de presentar el trabajo como completamente validado, ejecuta `npm.cmd install`, `npm.cmd run build` y `npm.cmd test` en tu computadora.

**La aplicación está pensada como piloto académico, no como servicio público de producción.** Evita utilizar datos personales reales al compartirla por ngrok.
