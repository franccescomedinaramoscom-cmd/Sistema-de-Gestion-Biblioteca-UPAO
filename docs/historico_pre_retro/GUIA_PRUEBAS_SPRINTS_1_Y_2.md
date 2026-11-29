> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Revisión de los Sprints 1 y 2 — Biblioteca UPAO

Documento de apoyo para probar el sistema con ejemplos y capturas reales. Las historias, puntos y distribución corresponden a la versión más reciente del informe del proyecto.

## Sprint 1 — Acceso y catálogo

### HU-01 — Acceso por roles (5 SP)
**Código:** `server/app.js` (login, sesión, permisos y logout), `src/main.jsx` (formulario de acceso).

- Entrar con cada una de las tres cuentas de prueba y comprobar sus pantallas.
- Probar una contraseña incorrecta, una cuenta inactiva y el cierre de sesión.
- Intentar entrar como estudiante a una ruta de administración y comprobar que el servidor lo impide.
- **Capturas sugeridas:** login, menú de estudiante, menú de bibliotecario y acceso rechazado.

### HU-02 — Gestión de estudiantes (5 SP)
**Código:** `server/app.js` (rutas `/api/estudiantes`) y `src/main.jsx` (`FormularioEstudiante`).

- Registrar un estudiante con código y correo institucional únicos, carrera y ciclo válido, clave de 8 a 10 letras o números.
- Intentar repetir código/correo, usar un ciclo fuera del plan y una contraseña con símbolos.
- Editar un registro, desactivarlo y comprobar que no pueda iniciar sesión.
- **Capturas sugeridas:** formulario, registro guardado y aviso de validación.

### HU-03 — Libros y ejemplares (8 SP)
**Código:** `server/app.js` (rutas `/api/libros`, `/api/ejemplares`) y `src/main.jsx` (`FormularioLibro`, listado de ejemplares).

- Registrar un título con tres copias. Revisar que cada una tenga código propio.
- Intentar cantidad negativa/decimal y código repetido; no debe guardarse.
- Dar de baja una copia libre: se conserva en el registro pero ya no figura disponible.
- **Capturas sugeridas:** registrar libro, ficha y sus ejemplares.

### HU-04 — Búsqueda y disponibilidad (3 SP)
**Código:** `server/app.js` (`listarLibros`) y `src/main.jsx` (`librosFiltrados`).

- Buscar por título y autor, aplicar un filtro de categoría y comprobar las copias disponibles.
- Buscar un título inexistente; mostrar mensaje sin resultados.
- Comprobar que el estudiante no pueda modificar el catálogo.
- **Capturas sugeridas:** catálogo, búsqueda filtrada y resultado vacío.

## Sprint 2 — Solicitudes, reservas y entrega

### HU-05 — Solicitar y cancelar (5 SP)
**Código:** `server/app.js` (rutas `/api/solicitudes`) y `src/main.jsx` (Mis solicitudes).

- Solicitar un libro. Debe quedar pendiente y no reservar físicamente una copia.
- Intentar repetir la solicitud del mismo título; debe rechazar el duplicado.
- Cancelar el pedido y verificar que no queda una reserva activa.
- **Capturas sugeridas:** solicitud pendiente y cancelación.

### HU-06 — Aprobar y rechazar (5 SP)
**Código:** `server/app.js` (`/api/solicitudes/:id/resolver`) y `src/main.jsx` (Solicitudes).

- Aprobar una solicitud y comprobar que cambia a aprobada y reserva un ejemplar disponible.
- Rechazar otra solicitud con motivo; comprobar que se guarde y no reduzca inventario.
- Intentar aprobar simultáneamente dos pedidos para una última copia; solo uno debe reservarla.
- **Capturas sugeridas:** bandeja de solicitudes, copia reservada y rechazo con motivo.

### HU-07 — Entregar y prestar (8 SP)
**Código:** `server/app.js` (`entregar`, `/api/prestamos/directo`) y `src/main.jsx` (Entregar y Préstamo presencial).

- Registrar la entrega de una copia aprobada, con su fecha límite. Debe cambiar a prestada.
- Repetir la entrega; el sistema debe evitar un segundo préstamo.
- Probar préstamo presencial. Si existía una solicitud abierta, se reutiliza.
- No admitir una fecha límite anterior a hoy, un estudiante inactivo o superar el límite de tres.
- **Capturas sugeridas:** entrega aprobada, préstamo registrado y rechazo de duplicado.

### HU-09 — Cambiar y restablecer contraseñas (3 SP)
**Código:** `server/avanzado.js` (`/api/cuenta/cambiar-clave`, `/api/usuarios/:id/restablecer`), `server/app.js` (`/api/usuarios/recuperacion`), `src/avanzado.jsx` y `src/main.jsx`.

- Desde «Mi cuenta», cambiar la clave actual por otra de 8 a 10 caracteres alfanuméricos.
- Comprobar que la sesión anterior cierra y que la clave vieja ya no sirve.
- Con administrador, abrir «Restablecer contraseñas», verificar la identidad y establecer una nueva clave a otra cuenta.
- La opción «¿Olvidaste tu contraseña?» solo muestra indicaciones; no envía un correo inexistente.
- **Capturas sugeridas:** Mi cuenta, aviso de recuperación y pantalla del administrador.

## Validación y seguimiento

La suma es **21 SP para Sprint 1 + 21 SP para Sprint 2 = 42 SP**. La nueva distribución difiere de la anterior, que incluía HU-08 en Sprint 2. Ajusta las historias de Jira si vas a trabajar con este informe actualizado.

Si un caso de prueba no funciona, anótalo y corrígelo antes de marcarlo como terminado. Estas instrucciones son una lista de comprobaciones, no resultados inventados.
