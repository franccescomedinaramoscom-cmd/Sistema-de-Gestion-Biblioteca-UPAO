# Biblioteca UPAO: demostración de pruebas desde VS Code

Esta versión conserva el sistema de la entrega anterior, las 20 HU, sus 75 CP principales, el informe Word, la matriz Excel y el flujo de GitHub Actions. Agrega 11 pruebas unitarias complementarias (UT), tareas del editor y reportes HTML generados desde la ejecución. No cambia la lógica de negocio ni la política de intentos de login.

## 1. Abrir y comprobar
Extraer el ZIP en una carpeta nueva y abrir exactamente `Biblioteca_UPAO_4_Sprints` en VS Code (Archivo > Abrir carpeta). Debe verse `package.json` en la raíz. Utilizar Node 24.15.0 o compatible de rama 24 para la suite completa. Abrir Terminal > Nueva terminal, escribir solo los comandos, sin el prefijo PS.

```powershell
node -v
npm.cmd ci
npm.cmd install --prefix navegador --no-audit --no-fund
```

No utilizar datos reales ni publicar credenciales de demostración. Si la instalación falla, conservar el error y no continuar con el despliegue.

## 2. Demostración equivalente a NetBeans + JUnit
En VS Code, abrir Extensiones (Ctrl+Shift+X), buscar `node:test runner` (ID `connor4312.nodejs-testing`), instalar y abrir la vista Testing (icono de matraz). Si no aparecen pruebas, pulsar Refresh Tests o recargar la ventana. Ejecutar primero `tests/unitarias_demo.test.js` desde Testing. Las marcas verdes/rojas son resultados de la ejecución local; el comportamiento de descubrimiento depende de la extensión y la versión del editor. No se ha probado la extensión en el entorno de revisión.

Alternativa que no requiere extensión: Ctrl+Shift+P > Tasks: Run Task > `02 · Pruebas unitarias (demostración)` o ejecutar:

```powershell
npm.cmd run test:unit
```

Se ejecutan 11 pruebas UT nuevas y 6 reglas básicas. Abrir `evidencias/unitarias.html` en el navegador para ver el resumen gráfico generado; los archivos `unitarias.txt` y `unitarias.xml` permiten conservar evidencias. El reporte HTML archivado en docs/evidencia_revision es de la ejecución de revisión, no de tu PC.

Ejemplo: UT-03 llama a `claveValida` de `server/util.js` con una clave de 7 caracteres y comprueba una excepción de validación con status 400, equivalente conceptual a `assertThrows` de JUnit. Estas pruebas complementan HU-02, HU-07, HU-09 y HU-12; no reemplazan las pruebas de aceptación CP.

## 3. Ejecutar los casos de las 20 historias

```powershell
npm.cmd run test:trazabilidad
npm.cmd run test:report
```

La primera orden comprueba correspondencia estática entre identificadores y archivos; la segunda ejecuta la suite completa. Revisar `evidencias/pruebas.html`, `pruebas.txt`, `pruebas.xml`, `trazabilidad.csv`. Deben aprobarse los 75 CP principales; una prueba omitida o no ejecutada no cuenta como aprobada. Las UT nuevas no alteran el total de 75 CP del Word. El panel gráfico de VS Code no sustituye este control de trazabilidad. Las pruebas de interfaz usan DOM simulado, no un navegador real.

## 4. Verificar entrega y desplegar localmente

```powershell
npm.cmd run release:verify
npm.cmd start
```

Ejecutar `start` solo si la verificación termina correctamente. La tarea de verificación realiza pruebas, compilación y arranque temporal independiente con comprobaciones HTTP. Abrir la URL que indica el servidor. Ctrl+C detiene el servidor. Las tareas de VS Code también permiten elegir estas acciones sin recordar comandos.

## 5. DevOps colaborativo
Seguir `docs/GUIA_COLABORACION.md`: repositorio privado compartido, rama por mejora, pruebas, commit, push, PR, revisión, merge, pull del compañero y siguiente mejora. GitHub Actions ejecuta CI y operación de prueba, conserva reportes y no continúa si falla la validación. No se ha ejecutado en un repositorio real; no es despliegue permanente. Grabar evidencias reales de ambos integrantes. No reconstruir una autoría histórica falsa.

## 6. Estado real de esta revisión
- Node 22.16.0 disponible en el entorno de revisión: 17/17 pruebas unitarias aprobadas; 34/34 pruebas aisladas aprobadas (incluyen esas 17, no sumarlas). Los 11 UT complementarios se agregaron a la copia. Evidencia en `docs/evidencia_revision/`.
- Trazabilidad estática: 75 CP y 20 HU. Suite integral ejecutada con código de salida 1: faltan dependencias como Express y esbuild; 75 CP principales figuran no ejecutados en este intento. No es certificación integral. La copia anterior tampoco tenía una validación de build completa en este entorno.
- Se agregaron configuraciones del editor y reportes; el panel de la extensión, Node 24, compilación, funcionamiento en navegador y GitHub Actions quedan por comprobar en la computadora del equipo.
- Informe y matriz de riesgos se conservan sin cambios. La valoración de riesgos es académica. El ejemplo de bloqueo docente (3 intentos/30 minutos) y la política actual (12 por IP/10 minutos) siguen pendientes de confirmación.

**Actualización:** el comando `release:verify` incluye ahora los ocho escenarios en navegador real. Consulta `docs/PRUEBAS_NAVEGADOR.md` (o `PRUEBAS_NAVEGADOR.md` desde la carpeta docs).
