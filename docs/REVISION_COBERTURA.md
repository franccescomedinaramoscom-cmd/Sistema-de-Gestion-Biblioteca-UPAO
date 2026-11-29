# Ampliación de los casos de prueba según el ejemplo docente

- 321 CP catalogados; 236 nuevos (194 API y 42 navegador), en las 20 HU.
- Los 85 casos previos se conservan. Se agregan escenarios explícitos; una prueba técnica adicional no se confunde con un CP.
- El inventario de mensajes es una extracción estática de candidatos del código: 180 entradas, 130 coincidencias textuales y 50 por revisar (incluye interpolaciones, textos informativos, errores operativos y validaciones). No equivale a cobertura de ramas ni a ejecución.
- Verificación documental: ambos Word, Excel y catálogo coinciden en IDs, títulos, criterios, datos y expectativas. Excel también identifica archivo y riesgos.
- Se reejecutaron 47 pruebas aisladas existentes: todas aprobadas. No se pudo ejecutar la suite de integración, navegador o build con Node 24 y dependencias faltantes.
- El ejemplo muestra 3 intentos fallidos / 30 min; la regla del código vigente es 12 por IP / 10 min. No se modifica en esta ampliación. Los avisos HTML required dependen del navegador.
- Ejecutar `npm.cmd run test:caso -- CP-03-06` o `npm.cmd run test:trazabilidad`; instalar dependencias previamente. Usar `VALIDAR.cmd` para pruebas completas.
- No se cambiaron los módulos de producción ni los repositorios GitHub; los cuatro ZIP incrementales previos conservan su versión anterior. Propagar cambios una vez aprobadas las pruebas nuevas.
