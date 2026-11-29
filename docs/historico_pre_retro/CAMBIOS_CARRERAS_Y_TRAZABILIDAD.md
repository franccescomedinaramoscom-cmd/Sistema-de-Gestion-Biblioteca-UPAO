> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Biblioteca UPAO — Cambios solicitados en Estudiantes (28/10/2026)

## 1. Retiro de la tarjeta amarilla

Se quitó **únicamente** la tarjeta «¿Cómo funciona?» del Resumen (la que explicaba tres pasos para solicitar un préstamo). Se conserva la tarjeta «Últimas solicitudes», ahora ocupando el ancho disponible, y no se alteran los demás bloques del panel.

## 2. Administración de carreras dentro de Estudiantes

1. Ingresa como **administrador**. Desde el menú abre **Estudiantes**.
2. Pulsa **Administrar carreras**, junto a **Nuevo estudiante**.
3. En la ventana se muestra el **número total de carreras** almacenadas.
4. Para agregar: escribe el nombre de la carrera y el número máximo de ciclos (entero entre **1 y 20**), y pulsa **Agregar carrera**.
5. Para modificar: busca la carrera en la tabla y pulsa **Editar**. Puedes corregir el nombre o cambiar el límite de ciclos. Pulsa **Guardar cambios**.
6. Abre **Ver historial de cambios** para consultar fecha, responsable y datos anteriores y nuevos.

La opción está oculta para estudiantes y bibliotecarios y las rutas administrativas del servidor también comprueban el rol. El bibliotecario **sí puede seguir registrando y editando estudiantes**, pero no gestionar carreras.

## 3. Reglas de integridad y trazabilidad

- **No se permiten nombres duplicados**, incluso si difiere el uso de mayúsculas.
- El máximo de ciclos es un número **entero entre 1 y 20**.
- Si hay estudiantes en un ciclo más alto (p. ej., ciclo 12), no se puede bajar la carrera a un máximo de 10, aunque esas cuentas estén inactivas.
- Al renombrar la carrera, **se conserva su ID y todos los estudiantes vinculados**. Los estudiantes ven el nombre actualizado automáticamente, sin perder el registro.
- Cada creación o cambio real de nombre/ciclos se registra en `carreras_cambios` con **fecha, responsable y valor anterior/nuevo**. Un cambio fallido o enviar los mismos valores no crea una entrada engañosa.
- **No se borran carreras** en esta entrega. El borrado físico rompería la trazabilidad académica; si en un futuro se necesita dejar de ofrecer una carrera, correspondería implementar desactivación/archivo controlado.
- La cantidad de carreras se calcula con la lista almacenada, no se ingresa a mano.

**Importante:** el historial registra las modificaciones realizadas **a partir de esta versión**. No inventa cambios históricos de las carreras preexistentes.

## 4. Código para evidencias de Jira

- `src/main.jsx`: componente `GestionCarreras` y botón visible únicamente para el rol administrador en Estudiantes.
- `src/styles.css`: estilos de la ventana y ajuste de ancho de «Últimas solicitudes».
- `server/avanzado.js`: rutas `GET /api/carreras/gestion`, `GET /api/carreras/historial`, `POST /api/carreras` y `PATCH /api/carreras/:id`.
- `server/schema.sql`: tabla de auditoría `carreras_cambios`.
- `tests/carreras_trazabilidad.test.js`: pruebas de permisos, alta, edición, máximo de ciclos, vínculos de estudiantes y persistencia del historial.

**Capturas sugeridas:** (a) pantalla Estudiantes de administrador mostrando el botón, (b) formulario real para agregar/editar, (c) listado y total, (d) rechazo al bajar ciclos por debajo de uno ocupado, (e) historial con cambio y responsable, (f) terminal con `npm.cmd test`.

## 5. Instalar y ejecutar en Windows

Con el ZIP descomprimido, abre `Biblioteca_UPAO_4_Sprints` desde VS Code. Si usas el Node.js portátil de las prácticas anteriores, activa la ruta y ejecuta:

```powershell
$env:Path = "$env:USERPROFILE\node-portable\node-v24.21.0-win-x64;$env:Path"
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd start
```

En Chrome: `http://localhost:3000`. Usa la cuenta **administrador** de demostración (`crojass901@upao.edu.pe`, clave inicial `12345678`) solo en el entorno de prueba.

**Antes de cambiar de carpeta/proyecto, haz una copia de `data/`** con el servidor apagado. Si migras registros de una versión anterior, copia la base SQLite completa (y sus archivos WAL/SHM si existen, con el servidor cerrado). Esta entrega no incorpora bases de datos personales ni credenciales reales.

## 6. Comprobación realizada

Se ejecutó la suite del servidor: **41 pruebas aprobadas, 0 fallidas**, incluidas cuatro pruebas nuevas de carreras. Una base de datos anterior se abrió conservando el número de cuentas y creó correctamente la tabla de historial. El JSX se analizó sin errores de sintaxis. **No se generó un `dist` nuevo desde este entorno** por la ausencia de dependencias binarias de Rollup para Linux; compila con `npm.cmd run build` en tu PC antes de iniciar.

Esta funcionalidad corresponde conceptualmente a **HU-15 (Configurar carreras y ciclos)**, aunque se ha adelantado su acceso a la pantalla Estudiantes a petición del profesor. Si la adjuntas a Jira, registra el cambio de alcance y sus evidencias sin dar por terminadas otras historias del Sprint 4.
