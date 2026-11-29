# Pruebas funcionales de Biblioteca UPAO

## Objetivo
Las pruebas que se hacen directamente sobre el código (unitarias, integración HTTP y componentes) se complementan con pruebas sobre la aplicación desplegada. El navegador realiza las acciones de un estudiante, bibliotecario o administrador y verifica el resultado. Se utiliza Playwright desde VS Code; no es necesario migrar a Java o NetBeans. Es una alternativa programada a Katalon Recorder, no una grabación de Katalon. Si el docente exige Katalon en particular, se deberá preparar y ejecutar la grabación en esa herramienta.

## Casos funcionales adicionales
Los códigos WEB complementan los 75 casos CP del informe; no sustituyen su ejecución. En cada caso se utiliza una base SQLite nueva y temporal con cuentas de prueba funcionales, nunca datos de circulación reales.

| Caso | Historia y casos principales relacionados | Datos y acciones | Resultado esperado |
|---|---|---|---|
| WEB-01 | HU-01 / CP-01-01, CP-01-04 | Ingresar como 000900001, 000900002 y 000900003 en sesiones independientes, con su contraseña asignada. Cerrar cada sesión. | Cada usuario accede al panel de su rol; el estudiante no ve el menú de gestión de estudiantes y al salir vuelve al acceso. |
| WEB-02 | HU-01 / CP-01-02 | Ingresar con 000900003 y contraseña Incorrect1. | El sistema muestra un mensaje de credenciales incorrectas y no abre el panel. |
| WEB-03 | HU-01 / CP-01-07, CP-01-08 | Intentar ingresar sin completar campos; escribir la contraseña y pulsar dos veces el botón para verla. | Los campos son obligatorios; la contraseña está oculta al inicio, se muestra y se vuelve a ocultar. |
| WEB-04 | HU-02 / CP-02-01 a CP-02-03 | Como 000900001, importar padron_nuevo.xlsx; consultar 000900050. Como 000900002, importar padron_actualizar.xlsx y consultar el mismo registro. | Ambos importan y ven el estudiante. No hay alta ni edición individual. Solo el administrador puede cambiar el estado. |
| WEB-05 | HU-03 / CP-03-01 | Registrar LIB-901, Fundamentos de programación, Ana Pérez, Ingeniería, con 3 ejemplares. | El catálogo muestra el libro y 3 de 3 copias disponibles; no aparece el enlace de evidencia. |
| WEB-06 | HU-04 / CP-04-01, CP-04-02 | Buscar LIB-101 y después un código inexistente. | Aparece únicamente el libro solicitado con su disponibilidad; la segunda búsqueda no tiene resultados. |
| WEB-07 | HU-05 a HU-08 / CP-05-01, CP-06-01, CP-07-01, CP-07-03, CP-08-01 | 000900003 solicita LIB-101. 000900002 aprueba, intenta entregar con fecha a 8 días, corrige a 7 y recibe el ejemplar en buen estado. 000900003 actualiza catálogo. | El formulario rechaza 8 días y permite 7; la solicitud pasa por pendiente, aprobada y entregada; el préstamo se devuelve y vuelven a estar disponibles 3 de 3 ejemplares. |
| WEB-08 | Ajustes administrativos (complementario) | Ingresar como 000900001 y abrir Ajustes. | Se muestran las reglas de circulación con lenguaje de usuario final, sin textos de demostración académica. |

| WEB-09 | HU-18, HU-19 | 000900003 solicita LIB-101; ambos perfiles consultan demanda y descargan el archivo. | Ambos descargan biblioteca-demanda.xlsx sin datos personales; el estudiante no accede al reporte. |

Los escenarios WEB-04 y WEB-05 comprueban el resultado visible del registro; los casos CP verifican adicionalmente reglas de negocio y persistencia. Los 75 CP cubren las 20 historias en sus niveles correspondientes. No se afirma que las 20 historias tengan una prueba de navegador propia: los nueve WEB son una selección inicial complementaria.

## Ejecutar en Visual Studio Code (Windows)
Desde la carpeta que contiene package.json, con Node 24.15.0 o superior de la rama 24 y autorización del laboratorio:

```powershell
npm.cmd ci
npm.cmd install --prefix navegador --no-audit --no-fund
npm.cmd run test:unit
npm.cmd run test:report
npm.cmd run build
$env:BROWSER_VISIBLE = '1'
npm.cmd run test:e2e
```

Por defecto, se utiliza Microsoft Edge instalado en Windows. Para usar Chrome, antes de ejecutar `test:e2e`: `$env:BROWSER_CHANNEL = 'chrome'`. Para seleccionar un ejecutable autorizado, se puede indicar su ruta con `BROWSER_PATH`. En CI de Linux se instala Chromium de Playwright mediante el workflow. La primera instalación de la herramienta genera `navegador/package-lock.json`; agregar ese archivo al repositorio para fijar las dependencias. No se modifica el lockfile raíz.

Para ejecutar todo y verificar el despliegue de prueba: `npm.cmd run release:verify`. Si una etapa falla, se detiene el proceso. Para abrir el sistema: `npm.cmd start`, en http://localhost:3000. No es necesario dejar el sistema iniciado para correr los tests WEB: cada prueba arranca y detiene su propio servidor en un puerto libre.

## Evidencias reales
- `evidencias/unitarias.html`: resultado de pruebas unitarias.
- `evidencias/pruebas.html`, `pruebas.xml`, `pruebas.txt`, `trazabilidad.csv`: suite general y 75 CP.
- `evidencias/navegador.html`, `navegador.xml`, `navegador.txt`, `navegador.csv`: nueve escenarios de navegador; capturas cuando es posible y hay fallos.
- `npm run test:smoke`: comprueba el arranque, el HTML, los recursos compilados, la API y el acceso.

No se puede declarar 100 % de aprobación cuando una prueba no fue ejecutada, se omitió o falló. La configuración DevOps solo continúa si la suite integral, los 75 CP y todos los WEB pasan. Las evidencias de esta revisión están en `docs/evidencia_revision/actual/`; los archivos anteriores son históricos.

## Colaboración y grabación
1. Subir la versión base a un repositorio privado compartido, sin bases SQLite, contraseñas reales, archivos de estudiantes reales ni node_modules. Conservar el historial real y no fabricar commits anteriores.
2. Un integrante crea una rama para una mejora pequeña (por ejemplo, HU-02: presentación del formulario); modifica el código, ejecuta las pruebas y hace commit/push. Abrir pull request, revisar y fusionar tras los resultados correctos.
3. El otro integrante hace pull de la versión integrada, mejora otra historia y repite. Mostrar las pruebas anteriores y nuevas, y las evidencias de GitHub Actions.
4. Operación recibe el artefacto compilado y arranca la versión en un entorno temporal de prueba. El workflow no publica una página permanente de Internet.
5. Grabar pantalla con el cambio, código de pruebas, reporte real, repositorio y aplicación funcionando. Incorporar al informe enlaces/capturas de la ejecución real.

## Uso de cuentas y datos
Los registros iniciales son cuentas funcionales de la aplicación académica y sus credenciales son conocidas por las pruebas. No se ha verificado que sean cuentas institucionales oficiales. No se debe desplegar esta base con contraseñas iniciales conocidas ni datos académicos reales en un servidor público. Antes de producción: configurar cuentas individuales, autenticación, HTTPS, permisos, respaldos, políticas de datos y revisar las dependencias. Las pruebas mantienen los datos aislados de la base de trabajo.
