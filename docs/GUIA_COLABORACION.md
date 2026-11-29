# Biblioteca UPAO — guía de entrega y demostración

## Qué pide el profesor (interpretación de las fotos y mensajes)
1. Una ficha por historia de usuario con código, título, prioridad, puntos, descripción, criterios y tabla de casos, datos y resultado esperado.
2. Automatizar esos casos y ejecutar también las pruebas previas después de integrar cada cambio. Conservar resultados reales.
3. Matriz de riesgos con integridad, disponibilidad, confidencialidad, valoración financiera 60%, operativa 30%, imagen 10% y respuesta. Escala 1–3 propuesta, confirmar con el docente.
4. Un repositorio compartido donde cada integrante reciba el último avance, haga un cambio pequeño, pruebe, guarde e integre. Operación recibe la versión y comprueba el despliegue. Grabar todo.

## Qué está comprobado y qué no
- 20 historias, 75 identificadores principales con títulos iguales entre Word y código; 71 API/SQLite y 4 DOM simulado. El archivo `docs/casos-trazables.json` refleja las tablas del Word.
- 23 pruebas aisladas aprobadas en una nueva ejecución con Node 22.16.0. Son pruebas de reglas y lógica SQLite; NO prueban las 75 filas principales. Los dos casos aislados con código CP son evidencia complementaria.
- Padrón entregado idéntico al fixture de prueba; 4 filas, 2 altas, 2 actualizaciones, 4 registros de auditoría; repetición rechazada.
- Matriz de 15 riesgos, ponderación y fórmulas verificadas estáticamente; valores estimados académicos, no mediciones.
- Bloqueo actual: 12 fallos por IP en 10 minutos; el ejemplo docente dice 3 fallos y 30 minutos. No se alteró la regla sin confirmación.
- La instalación completa, pruebas HTTP/DOM y build siguen pendientes en este entorno: DNS de registry.npmjs.org no disponible; Node 22 no satisface los requisitos de esta copia (Node 24.15.0 o compatible de rama 24).
- No se ejecutó el workflow de GitHub ni se publicó un servicio permanente; el workflow realiza un despliegue temporal para prueba. No hay historial Git original incluido en el ZIP. No inventar commits históricos ni adjudicar cambios a compañeros que no los realizaron.

## Paso 1 — validar la base antes de publicar (Windows/PowerShell)
Abrir la carpeta que contiene package.json. No copiar el prefijo PS de la terminal. Usar una copia nueva con datos ficticios.

```powershell
node -v
npm.cmd ci
npm.cmd install --prefix navegador --no-audit --no-fund
npm.cmd run test:trazabilidad
npm.cmd run release:verify
```
Si falla, detenerse y corregir. Si pasa, ejecutar `npm.cmd start` y abrir la URL mostrada. Detener con Ctrl+C. Los archivos `evidencias/pruebas.txt`, `pruebas.xml` y `trazabilidad.csv` se regeneran; el CSV exige que las 75 pruebas principales consten como aprobadas. Un caso que no se ejecuta no se considera aprobado. El reporte de pruebas incluye el commit si existe. Revisar `npm.cmd audit` sin forzar actualizaciones.

## Paso 2 — repositorio compartido (una sola vez)
Crear en GitHub un repositorio privado vacío, invitar al compañero como colaborador (acepta la invitación). Si ya existe un repositorio del proyecto, usarlo y no ejecutar git init de nuevo. No subir datos reales, credenciales ni bases SQLite. Revisar git status y .gitignore antes de cada commit. Los archivos demo del ZIP deben mantenerse ficticios.

En la carpeta nueva y solo si no existe Git:
```powershell
git init -b main
git status --short
git add .
git commit -m "chore: incorporar biblioteca UPAO como version base"
git remote add origin URL_DEL_REPOSITORIO_PRIVADO
git push -u origin main
```
Sustituir URL_DEL_REPOSITORIO_PRIVADO por la URL real. El compañero usa `git clone URL_DEL_REPOSITORIO_PRIVADO`. En GitHub > Actions se revisa la ejecución; si se dispone de protección de ramas, exigir el job integrar antes de fusionar PR. No simular autorías.

## Paso 3 — primera mejora real (integrante A)
```powershell
git switch main
git pull --ff-only
git switch -c feat/hu01-mejora-login
```
En `src/main.jsx`, modificar el encabezado de bienvenida `Encuentra el libro que necesitas.` por `Encuentra y solicita tu próximo libro.`; añadir una aserción DOM que compruebe ese nuevo texto en CP-01-08. Guardar. Ejecutar `npm.cmd run release:verify`, revisar reporte y abrir el sistema. Si falla, no integrar. Si pasa:
```powershell
git add src/main.jsx tests/interfaz_casos.test.js
git commit -m "feat(auth): HU-01 mejorar bienvenida y comprobar texto"
git push -u origin feat/hu01-mejora-login
```
Abrir Pull Request a main. El compañero revisa el cambio, comprueba Actions y fusiona solo cuando esté verde. Mostrar el commit y el artefacto en la grabación.

## Paso 4 — segunda mejora real (integrante B)
En su propia copia:
```powershell
git switch main
git pull --ff-only
git switch -c test/hu02-padron
```
En `tests/padron_entregado.test.js`, añadir una aserción tras el rechazo de repetición: los totales de usuarios, lotes y auditorías siguen iguales. Es una mejora de la prueba de HU-02, no una reconstrucción falsa de su desarrollo original. Ejecutar `npm.cmd run release:verify`; revisar que también pasa HU-01. Guardar el cambio:
```powershell
git add tests/padron_entregado.test.js
git commit -m "test(padron): HU-02 verificar que la repeticion no altera datos"
git push -u origin test/hu02-padron
```
Abrir PR, revisar, fusionar. Los dos integrantes siguen con el resto de HU mediante cambios reales, de acuerdo con el backlog y sus dependencias. Si el profesor exige una entrega separada por cada HU, usar ramas y PR por cada mejora real; no dividir artificialmente un commit pasado para fingir el desarrollo.

## Paso 5 — evidencia de operación y grabación
En Actions, el job integrar instala, ejecuta pruebas, guarda reportes y compila. El job operacion-prueba recibe el artefacto y arranca una instancia temporal con base de demostración independiente; verifica HTML, bundle, API y sesión. Descargar los artefactos evidencias-pruebas y evidencia-operacion. Grabar: versión inicial, cambio A, commit, PR, pruebas, merge; pull B, cambio B, pruebas de regresión, PR, merge, despliegue de prueba, pantalla final. Para servicio público o despliegue permanente hace falta definir y autorizar infraestructura; el piloto local no lo sustituye.

## Si falla una entrega
No fusionar ni desplegar. Leer el primer fallo de pruebas.txt y el CP correspondiente en trazabilidad.csv. Corregir con un nuevo commit. Si se necesita revertir una integración ya publicada, usar git revert del commit adecuado y volver a pasar CI; para datos, restaurar únicamente un respaldo consistente y autorizado. No borrar bases de trabajo.

**Actualización:** el comando `release:verify` incluye ahora los ocho escenarios en navegador real. Consulta `docs/PRUEBAS_NAVEGADOR.md` (o `PRUEBAS_NAVEGADOR.md` desde la carpeta docs).
