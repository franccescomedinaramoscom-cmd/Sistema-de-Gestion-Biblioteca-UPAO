# Biblioteca UPAO — Piloto integrado de cuatro sprints / QA y DevOps

Aplicación web hecha con React, Node.js (Express) y SQLite. **Requiere compilar el frontend** en esta nueva versión: el ZIP no incluye un `dist` antiguo, para evitar mostrar formularios desactualizados. Esta copia integra las funciones de los cuatro sprints según el código disponible. Su aceptación final y su despliegue institucional no han sido certificados.

## Validación y DevOps (nuevo)

Usar Node.js 24.15.0 o una versión compatible de Node 24 y `npm.cmd ci`. Ver `GUIA_QA_DEVOPS.md`: 75 casos nuevos con identificadores CP, reporte JUnit, compilación, prueba de arranque y workflow de GitHub Actions. Esta copia se entrega con validación parcial; no afirmar que todas las pruebas pasan hasta ejecutar la suite en un entorno con dependencias completas.

## Iniciar en Windows

1. Extraer el archivo ZIP y abrir la carpeta `Biblioteca_UPAO_4_Sprints` en Visual Studio Code (la carpeta que tiene `package.json`).
2. Ejecutar **`INICIAR.bat`** con doble clic. Instala las dependencias si faltan, compila la interfaz y enciende el servidor.
3. Entrar a `http://localhost:3000`.

Desde PowerShell también puedes ejecutar:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

Solo es necesario instalar las dependencias la primera vez. Para aplicar cambios de React hay que ejecutar `npm.cmd run build` y reiniciar el servidor. Después, en el navegador, presionar **Ctrl + F5** si aparece una versión anterior.

## Compartir con ngrok

Con el servidor funcionando, abrir otra terminal y ejecutar:

```powershell
ngrok http 3000
```

También se incluye `INICIAR_Y_COMPARTIR.bat`, que abre ambas ventanas automáticamente si tienes ngrok instalado y configurado. **Mantén abiertas las dos ventanas**. Si el puerto 3000 ya está ocupado, cierra el servidor anterior con `Ctrl+C` antes de iniciar otra instancia.

**Seguridad:** el túnel de ngrok permite el acceso a quien tenga el enlace. Utiliza únicamente datos de prueba y no compartas información personal real. Cambia las contraseñas de demostración antes de publicar una versión real.

## Cuentas iniciales de prueba

| Rol | ID | Contraseña inicial |
|---|---|---|
| Estudiante | 000900003 | 12345678 |
| Bibliotecario | 000900002 | 12345678 |
| Administrador | 000900001 | 12345678 |

Las cuentas se crean la primera vez que se inicia una **base nueva**. Ya no se muestran las credenciales dentro de la pantalla pública de acceso. Al cambiar una contraseña, la anterior deja de funcionar.

## Criterio de correos institucionales en el piloto

Los ejemplos proporcionados por el equipo muestran un patrón orientativo:
**inicial del primer nombre + primer apellido + inicial del segundo apellido + número asignado + `@upao.edu.pe`**.
Por ejemplo, para un nombre ficticio «José Antonio Pérez Ramos», `jperezr906@upao.edu.pe` representa la estructura, **no un buzón verificado o asignado**.

La importación del padrón valida el correo institucional y el ciclo permitido. El correo se conserva como dato académico, pero no se utiliza para iniciar sesión. El ID debe coincidir con el código del padrón. Para cuentas nuevas, el administrador asigna una contraseña individual mediante Restablecer contraseñas, previa verificación de identidad. No existe conexión con la autenticación institucional de UPAO.

Las cuatro cuentas predefinidas ahora tienen **identidades ficticias de demostración** y correos con formato similar. No utilices cuentas institucionales personales reales con contraseñas de prueba. Al iniciar con una base de datos de la versión anterior, el servidor corrige **solo las cuatro cuentas demo originales**, si no fueron editadas. Conserva y respalda tu base de datos `data/` antes de actualizar.

## Alcance según el informe actualizado

**Sprint 1 — Acceso y catálogo (21 puntos).** HU-01 iniciar/cerrar sesión y permisos, HU-02 estudiantes, HU-03 libros y ejemplares, HU-04 búsqueda y disponibilidad.

**Sprint 2 — Solicitudes, reservas y entrega (21 puntos).** HU-05 solicitud y cancelación, HU-06 aprobación/rechazo, HU-07 registro de entregas, HU-09 cambio y restablecimiento de contraseñas.

**Sprint 3 (23 puntos):** devoluciones, historial, sanciones, renovaciones y pérdidas. **Sprint 4 (24 puntos):** personal, carreras, inventario, alertas, demanda de libros, Excel e indicadores. La interfaz ya contiene funciones de esos sprints. Esta copia agrega el acceso al historial propio y a Ajustes, y distingue las pérdidas en alertas.

## Ubicación del código

- `src/main.jsx`: pantalla de acceso, estudiantes, catálogo, solicitudes y préstamos, más recuperación administrativa.
- `src/avanzado.jsx`: pantalla de «Mi cuenta» para cambiar contraseña. Contiene también módulos de seguimiento y reportes visibles según el rol.
- `src/styles.css`: diseño y colores de las pantallas.
- `server/app.js`: inicio de sesión, permisos, estudiantes, libros, solicitudes, aprobación, entrega y listado limitado de usuarios para recuperación.
- `server/avanzado.js`: cambio y restablecimiento de contraseñas y módulos posteriores.
- `server/db.js`, `server/schema.sql`, `server/seed.js`: persistencia, tablas y cuentas iniciales.
- `tests/`: comprobaciones automáticas.

## Cómo comprobar

```powershell
npm.cmd test
```

Las pruebas de integración necesitan dependencias instaladas. Además se puede ejecutar la prueba pequeña de reglas sin Express:

```powershell
node --test tests/reglas_basicas.test.js
```

Revisa `GUIA_PRUEBAS_SPRINTS_1_Y_2.md` para hacer el recorrido completo y tomar capturas. Los estados en Jira deben reflejar el trabajo y las pruebas **realmente realizadas**.

## Conservar tu base de datos actual

**No reemplaces ni borres tu carpeta `data` si ya tienes registros.** Primero cierra el servidor viejo (`Ctrl+C`). Haz una copia de `data/biblioteca.sqlite` y de los archivos `data/biblioteca.sqlite-wal` y `data/biblioteca.sqlite-shm` si existen. Puedes copiar estos archivos a la misma carpeta `data` de esta nueva versión, con el servidor apagado. Antes de hacerlo, guarda un respaldo del proyecto original.


## Cambios de la retroalimentación (22/10/2026)

- **HU-01:** accesos de estudiante, bibliotecario y administrador; corregido el ícono del menú «Restablecer contraseñas». El servidor valida los permisos.
- **HU-03:** se puede agregar más de un autor desde el formulario real. Los autores se guardan en `libro_autores` en orden; el campo histórico `libros.autor` se conserva por compatibilidad. Las bases existentes migran sus datos sin borrarse.
- **HU-03:** al abrir «Ejemplares» aparece «Editar código» en copias no reservadas ni prestadas. El servidor comprueba unicidad.
- **Evidencias reales:** se agregan enlaces profundos para abrir el formulario funcional después de iniciar sesión, sin saltarse permisos.
- **Pruebas:** `tests/retroalimentacion_profesor.test.js` verifica roles, varios autores, búsqueda, edición de ejemplares y bloqueos.

### Enlaces a formularios para pegar en Jira

Reemplaza `https://TU-DOMINIO-NGROK` por el enlace HTTPS actual de ngrok:

- `https://TU-DOMINIO-NGROK/?vista=estudiantes` → consulta de estudiantes (bibliotecario o administrador).
- `https://TU-DOMINIO-NGROK/?vista=catalogo&accion=nuevo-libro` → formulario real de libro con autores (bibliotecario).
- `https://TU-DOMINIO-NGROK/?vista=catalogo` → catálogo y búsqueda (cualquier cuenta activa).
- `https://TU-DOMINIO-NGROK/?vista=solicitudes` → bandeja de solicitudes (personal autorizado).
- `https://TU-DOMINIO-NGROK/?vista=prestamos` → registro de préstamos (personal autorizado).
- `https://TU-DOMINIO-NGROK/?vista=recuperacion` → recuperación de contraseña (administrador).

**El profesor debe iniciar sesión con una cuenta de prueba del rol correspondiente.** Estos enlaces muestran páginas de verdad, no capturas. Sigue siendo imprescindible adjuntar pruebas, resultados, fecha, versión y criterios de aceptación a las tareas en Jira. Consulta `EVIDENCIAS_REALES_JIRA_Y_VELOCIDAD.md`.

### ¿Está en producción?

No se ha configurado despliegue institucional permanente. `localhost` sirve para desarrollar y ngrok expone temporalmente una copia local para revisión. Un sprint cerrado en Jira no prueba que el sistema esté publicado permanentemente. No utilices datos personales reales ni las claves de demostración en un servicio de producción.

### Importante al iniciar esta revisión

Los archivos de `dist/` del ZIP anterior se retiraron porque están desactualizados. En la carpeta del proyecto ejecuta:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd start
```

Si `node` solo está disponible en modo portátil, primero activa su carpeta en `$env:Path`. `INICIAR.bat` detecta la ruta portátil usada anteriormente. Conserva la carpeta `data/` de tu instalación anterior si ya tienes registros; **no sobrescribas la base actual con archivos de otra computadora**.

## Ajuste solicitado el 28/10/2026: carreras y trazabilidad

- Se retiró la tarjeta de instrucciones «¿Cómo funciona?» del inicio, sin modificar las estadísticas ni las últimas solicitudes.
- En **Estudiantes**, el **administrador** dispone del botón **Administrar carreras** para agregar o editar nombres y número máximo de ciclos (1–20), consultar el total de carreras y el historial de cambios. El bibliotecario solo consulta estudiantes; no modifica datos académicos ni estados.
- El servidor impide nombres duplicados, máximos inválidos y reducir ciclos por debajo del mayor ciclo de un estudiante existente. El identificador de la carrera se mantiene, por lo que no se pierden sus vínculos con estudiantes.
- Desde esta versión, cada alta o modificación real guarda fecha, responsable y valores anteriores/nuevos en `carreras_cambios`; no hay borrado físico de carreras. Las modificaciones previas a esta versión no pueden reconstruirse retroactivamente.
- Consulta **`CAMBIOS_CARRERAS_Y_TRAZABILIDAD.md`** para pasos, capturas de Jira y validaciones. La suite probada terminó con **41/41 pruebas aprobadas**; se requiere compilar `dist` en Windows con `npm.cmd run build`.

---

## Incremento tras reunión del profesor (28/10/2026)

Esta versión agrega **importación académica semestral**, **historial de ciclo por alumno**, **ubicación y cambios de sala/estante/fila por ejemplar**, **alertas de vencimiento**, **corrección auditada de sanciones** y **reporte de reposiciones con exportación CSV**. Se conserva la gestión y reglas de préstamos existentes. **No se envían correos de aviso de vencimiento.**

**Prueba del padrón:** entra como administrador o bibliotecario y abre «Importar padrón académico». Selecciona el período, carga el Excel .xlsx y pulsa «Importar Excel y actualizar estudiantes» una sola vez. El servidor revisa códigos, correos, carrera y ciclo; si hay errores, rechaza el lote completo. Plantilla lista para editar en `ejemplos/padron_2027-I_EJEMPLO.xlsx`. Las carreras deben existir; los registros nuevos quedan activos en el padrón y para préstamos, sin confirmación individual. El ingreso web requiere una contraseña individual asignada por el administrador tras verificar identidad. No se conecta a las credenciales institucionales reales.

**Prueba de ubicaciones:** bibliotecario → «Catálogo de libros» → «Ejemplares» → «Ubicación»; luego «Historial ubicación» para ver los cambios. Las solicitudes aprobadas muestran la ubicación de su copia. En «Préstamos» se puede registrar devolución física.

**Prueba de vencimientos y sanciones:** bibliotecario → «Préstamos vencidos» (solo alerta), «Sanciones»; administrador → «Corregir sanciones», con motivo y registros de auditoría. No se impone sanción automáticamente por una alerta.

**Jefatura:** administrador → «Libros por reponer» → «Exportar revisión a CSV». La lista identifica copias perdidas, dañadas o de baja, sin órdenes de compra ni atribución automática de culpa.

**Pruebas:** `npm.cmd test` con Node 24 e instalación completa; además `node --test tests/mejoras_profesor.test.js tests/reglas_basicas.test.js` verifica de manera aislada 16 casos sin Express. Consulta `MEJORAS_RETRO_28_OCTUBRE.md` y `EVIDENCIAS_VERIFICABLES_JIRA.md` para límites y evidencias que debes adjuntar en Jira.

**Nota de protección de datos:** no compartas con ngrok un padrón académico real sin autorización institucional. El proyecto es un piloto local y no está integrado a Banner ni a un sistema de identidad universitario.

## Pruebas de navegador y entrega final en VS Code

Consultar [Pruebas funcionales de Biblioteca UPAO](docs/PRUEBAS_NAVEGADOR.md) para ejecutar los casos en el navegador real, los reportes y el proceso de integración. El informe corregido se encuentra en `docs/Informe_Biblioteca_UPAO_ID_9_Digitos.docx`. Se conserva el formato de casos del profesor; los escenarios WEB adicionales están en la guía. El despliegue de GitHub Actions es temporal, no una publicación institucional.

### Plazo de préstamo
El préstamo inicial tiene un máximo de 7 días calendario desde su entrega. La misma regla aplica a solicitudes aprobadas y préstamos presenciales. La renovación autorizada de HU-12 se mantiene como operación separada. Los vencimientos ya registrados no se modifican automáticamente.

## Libros más solicitados
Administrador y bibliotecario pueden consultar y descargar el reporte en Excel (.xlsx). Una fila por título, orden por solicitudes registradas (todos los estados y atenciones presenciales), filtro por fecha de solicitud, entregadas y existencias actuales. No se exportan nombres ni identificadores de estudiantes. El reporte de reposición por daños/pérdidas permanece separado; tampoco incluye el ID del estudiante en su archivo. Las solicitudes rechazadas antes de registrarse no se cuentan.

### Formato institucional de ID
Todos los usuarios de este proyecto usan nueve dígitos de texto, con prefijo 000. Los cuatro ID iniciales son ficticios y las contraseñas son exclusivamente locales. No se conecta al Campus Virtual ni se deben introducir contraseñas institucionales. El padrón usa la columna `codigo` como texto; no quitar los ceros iniciales. Los códigos de libros y ejemplares mantienen su formato.
Fuente de referencia: https://descubre.upao.edu.pe/matriculas.php (consultada 27/11/2026).
Para una base anterior, la migración cambia únicamente las cuatro cuentas iniciales reconocidas, preserva la contraseña y los registros. Cualquier otro código antiguo debe revisarse y asociarse al ID correcto de forma autorizada antes de usarlo. Hacer copia de seguridad.
