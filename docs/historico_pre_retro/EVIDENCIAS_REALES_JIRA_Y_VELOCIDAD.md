> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Biblioteca UPAO — Retroalimentación docente y plan de mejoras
**Reunión registrada:** 22 de octubre de 2026 · **Fuente:** audio de 41,6 s y notas proporcionadas por el equipo.

## 1. Qué se escucha y qué proviene de las notas

**En el audio:** el profesor observa que al abrir una evidencia donde debería encontrar un *formulario*, aparece una **imagen**. Explica que necesita el **formulario real para poder hacer la tarea**. Más adelante responde una duda sobre la velocidad del sprint: sumar los puntos de trabajo entregado y relacionarlos con el tiempo utilizado.

**En las notas del equipo (no están todas esas frases en este audio de 41,6 s):** 23 al 7 para llegar al MVP; HU-01 exige estudiante, bibliotecario y administrador; revisar qué significa sprint terminado y producción; evidencias consultables desde Jira; varios autores de un libro; códigos individuales de ejemplar; cálculo de velocidad real. El período «23 al 7» se interpreta provisionalmente como **23/10–07/11/2026**, pero el profesor debe confirmar las fechas exactas y el alcance de ese hito.

## 2. Cambios ya incorporados en el proyecto

| Observación | Código corregido | Cómo verificar |
|---|---|---|
| Acceso de tres roles / error en administrador | `src/main.jsx` (`iconos.recuperacion`), `server/app.js` | Iniciar sesión con cada rol y revisar los menús; `npm.cmd test` valida permisos del servidor |
| Formulario real en lugar de solo imagen | `src/main.jsx` (rutas `?vista=` y `?accion=`) | Abrir la URL completa de ngrok; después del inicio de sesión debe mostrarse el formulario editable |
| Autores múltiples | `src/main.jsx` (`FormularioLibro`), `server/app.js` (`datosLibro`, `guardarAutores`, `listarLibros`), `server/schema.sql` (`libro_autores`) | Registrar un libro con dos autores; comprobar que ambos aparecen y que se puede buscar por cualquiera |
| Edición de código individual | `src/main.jsx` (modal de ejemplar), `server/app.js` (`PUT /api/ejemplares/:id`) | Abrir «Ejemplares», «Editar código», guardar y comprobar cambio sin duplicados |
| No alterar préstamo al editar copia | `server/app.js` | Intentar cambiar código de un ejemplar reservado/prestado: debe rechazar la operación |
| Pruebas verificables | `tests/retroalimentacion_profesor.test.js` | Ejecutar `npm.cmd test`; guardar captura de la salida y versión usada |

La nueva tabla `libro_autores` conserva el orden de los autores y **no destruye** la columna histórica `libros.autor`. La tabla de libros y ejemplares ya existía: no se debe presentarla como nueva si el profesor pregunta qué ha cambiado realmente.

## 3. Cómo registrar evidencia comprobable en Jira

No se ha modificado tu Jira automáticamente. Para cada subtarea marcada **Done** adjunta al menos:

1. **Enlace a la funcionalidad real** de la versión presentada, con la URL pública HTTPS actual. El profesor necesita entrar con credenciales de demostración autorizadas y probar la función, no solo ver una captura.
2. **Evidencia técnica**: archivo y función, fragmento de código o enlace a un commit/PR, y explicación breve de qué hace. En una tarea de diseño, adjunta modelo de datos/diagrama o decisión de diseño además del formulario.
3. **Prueba reproducible**: acción, datos de prueba, resultado esperado y resultado real (PASS/FAIL), fecha de verificación. Adjunta el resultado de `npm.cmd test` cuando corresponda.
4. **Vinculación**: historia de usuario, criterio de aceptación (CA), responsable, estado y fecha del sprint.

Ejemplo para «Construir formulario de libros»: **URL** `https://DOMINIO-ACTUAL-NGROK/?vista=catalogo&accion=nuevo-libro` · **código** `src/main.jsx`, `FormularioLibro` · **prueba** registrar libro de dos autores con dos ejemplares distintos · **resultado** registrar solo si realmente pasó la prueba.

### Acceso directo a formularios (reemplaza el dominio)

| Historia / tarea | Enlace real desde Jira | Credencial o rol necesario |
|---|---|---|
| HU-01 — ingresar al sistema | `https://DOMINIO-ACTUAL-NGROK/` | Cualquiera de los tres roles |
| HU-02 — registrar estudiante | `https://DOMINIO-ACTUAL-NGROK/?vista=estudiantes&accion=nuevo-estudiante` | Bibliotecario o administrador |
| HU-03 — registrar libro y autores | `https://DOMINIO-ACTUAL-NGROK/?vista=catalogo&accion=nuevo-libro` | Bibliotecario |
| HU-03 — abrir ejemplares y editar código | `https://DOMINIO-ACTUAL-NGROK/?vista=catalogo` → «Ejemplares» | Bibliotecario |
| HU-04 — buscar y consultar disponibilidad | `https://DOMINIO-ACTUAL-NGROK/?vista=catalogo` | Estudiante o personal |
| HU-05 — realizar solicitudes | `https://DOMINIO-ACTUAL-NGROK/?vista=catalogo` → «Solicitar» | Estudiante |
| HU-05 — ver / cancelar solicitud | `https://DOMINIO-ACTUAL-NGROK/?vista=mis` | Estudiante |
| HU-06 — aprobar o rechazar | `https://DOMINIO-ACTUAL-NGROK/?vista=solicitudes` | Bibliotecario |
| HU-07 — préstamo y entrega | `https://DOMINIO-ACTUAL-NGROK/?vista=solicitudes` / `?vista=prestamos` | Bibliotecario |
| HU-09 — restablecimiento | `https://DOMINIO-ACTUAL-NGROK/?vista=recuperacion` | Administrador |
| HU-09 — cambio de contraseña propio | `https://DOMINIO-ACTUAL-NGROK/?vista=cuenta` | Titular de cuenta |

**Condición:** el enlace sólo funciona mientras el servidor y ngrok estén activos. No compartas registros reales o contraseñas privadas. El acceso por rol se verifica en el servidor, no se elimina al usar el enlace.

## 4. Velocidad real del sprint (no inventar resultados)

En el informe se planificaron estos puntos de historia de usuario (SP):

| Sprint | Historias | Puntos planificados | Puntos realmente aceptados | Velocidad real |
|---|---|---:|---|---|
| Sprint 1 | HU-01 (5), HU-02 (5), HU-03 (8), HU-04 (3) | **21** | **Completar según Jira** | SP aceptados en el sprint |
| Sprint 2 | HU-05 (5), HU-06 (5), HU-07 (8), HU-09 (3) | **21** | **Completar según Jira** | SP aceptados en el sprint |

**Fórmula Scrum:** velocidad del sprint = suma de los story points de las historias **aceptadas como Done** dentro del sprint (no se suman subtareas ni tareas incompletas).

**Solo si las cuatro HU del Sprint 1 fueron aceptadas:** velocidad = 5+5+8+3 = **21 SP por sprint**. Con un sprint de dos semanas, equivale a **10,5 SP por semana** como promedio descriptivo. Si HU-03 no fue aceptada: 5+5+3 = **13 SP**. Ninguno de esos ejemplos confirma la velocidad real del equipo: hay que revisar el cierre y la aceptación en Jira.

Conviene documentar también duración real de la ejecución, SP completados y los que pasaron al siguiente sprint; la velocidad no se calcula simplemente por horas trabajadas ni debe confundirse con productividad personal.

## 5. MVP, cierre de sprint y producción

- El informe previo definía **HU-01 a HU-04** como primera entrega funcional / MVP del Sprint 1. Si el profesor ha redefinido el alcance para el hito «23 al 7», **debe actualizarse formalmente el backlog y el Sprint Goal** antes de etiquetar el MVP.
- Una HU se marca **Done** cuando hay funcionalidad implementada, sus CA cumplen y fue aceptada, **no** porque exista una captura o se cerró una fecha.
- «Sprint terminado» no es lo mismo que «aplicación desplegada en producción». Para afirmar producción real faltan un servidor estable, dominio, HTTPS, almacenamiento persistente, copias de seguridad, cuentas protegidas, pruebas y acceso permanente.
- `ngrok` sirve para revisión práctica de la demostración; no garantiza disponibilidad 24/7, ni convierte por sí mismo la aplicación en producción.
- A la presentación: distinguir **función desarrollada**, **función verificada**, **historia aceptada** y **función publicada**.

## 6. Plan para el siguiente hito (interpretación de las notas)

1. **HU-01:** revisar inicio de sesión de los tres roles y corregir estados en Jira; capturar evidencia de la prueba real de cada rol.
2. **HU-02 y HU-03:** enlazar en Jira formularios reales; mostrar edición de estudiante, registro multiautor y códigos únicos de ejemplar.
3. **HU-04 a HU-07/HU-09:** revisar el circuito funcional: catálogo → solicitud → aprobación/rechazo → entrega y recuperación de contraseña, conforme al sprint al que pertenezcan.
4. **QA y velocidad:** ejecutar suite automatizada, dejar evidencia y calcular SP aceptados a partir del cierre de Jira.
5. **Despliegue:** decidir con el profesor si basta demo por ngrok para sustentar o exige un servidor permanente. No marcar «producción» sin este último.

## 7. Comandos de comprobación

```powershell
# En la carpeta donde está package.json
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd start
```

Abre `http://localhost:3000`. Si compartirás la aplicación, ejecuta `ngrok http 3000` desde otra terminal y copia el HTTPS real. Repite las pruebas en esa dirección pública, porque una captura de `localhost` no demuestra que otra persona tenga acceso.

**Nota del proceso de revisión:** en la sesión de preparación de este ZIP, las pruebas automáticas del servidor se ejecutaron con Node.js 22.16.0 en un ambiente aislado y pasaron 34/34; la compilación visual con Vite debe realizarse en tu Windows porque la copia local de dependencias incluye ejecutables de Windows, no el compilador Linux correspondiente. La evidencia de aceptación y la puesta en producción no han sido verificadas.
