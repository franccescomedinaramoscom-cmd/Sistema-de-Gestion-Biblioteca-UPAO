# Índice de casos principales — revisión detallada

Todas las pruebas están codificadas. La ejecución integral de esta revisión está pendiente.

| ID | Historia | Escenario | Archivo | Riesgos |
|---|---|---|---|---|
| CP-01-01 | HU-01 | Ingreso con ID de los tres roles | tests/casos_historias.test.js | R-04,R-02 |
| CP-01-02 | HU-01 | Credenciales incorrectas o cuenta inactiva | tests/casos_historias.test.js | R-04,R-02 |
| CP-01-03 | HU-01 | Campos vacíos | tests/casos_historias.test.js | R-04,R-02 |
| CP-01-04 | HU-01 | Permisos y cierre de sesión | tests/casos_historias.test.js | R-04,R-02 |
| CP-01-05 | HU-01 | Límite de intentos fallidos | tests/casos_historias.test.js | R-04,R-02 |
| CP-01-06 | HU-01 | Caducidad y hash de credenciales | tests/casos_historias.test.js | R-04,R-02 |
| CP-01-07 | HU-01 | Contraseña enmascarada y alternancia voluntaria | tests/interfaz_casos.test.js | R-04,R-02 |
| CP-01-08 | HU-01 | Campos obligatorios en pantalla | tests/interfaz_casos.test.js | R-04,R-02 |
| CP-01-09 | HU-01 | ID vacío enviado al servidor | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-10 | HU-01 | Contraseña vacía | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-11 | HU-01 | ID inexistente | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-12 | HU-01 | ID sin ceros iniciales | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-13 | HU-01 | ID con letras | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-14 | HU-01 | ID numérico en lugar de texto | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-15 | HU-01 | Cuenta académica antigua | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-16 | HU-01 | Perfil sin sesión | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-17 | HU-01 | Sesión caducada | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-18 | HU-01 | Petición sin token CSRF | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-19 | HU-01 | Mensaje de bloqueo por exceso de intentos | tests/casos_detallados.test.js | R-04,R-02 |
| CP-01-20 | HU-01 | ID obligatorio en formulario | navegador/funcional.test.mjs | R-04,R-02 |
| CP-01-21 | HU-01 | Contraseña obligatoria en formulario | navegador/funcional.test.mjs | R-04,R-02 |
| CP-01-22 | HU-01 | Contraseña incorrecta en pantalla | navegador/funcional.test.mjs | R-04,R-02 |
| CP-02-01 | HU-02 | Importar un estudiante nuevo | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-02 | HU-02 | Impedir registro y edición manual | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-03 | HU-02 | Desactivar y reactivar por administrador | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-04 | HU-02 | Importar el padrón académico | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-05 | HU-02 | Rechazar archivos incorrectos y accesos sin permiso | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-06 | HU-02 | Conservar estados al importar otro padrón | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-07 | HU-02 | Padrón completo: vigentes y antiguos | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-08 | HU-02 | Reincorporación sin duplicar ni desbloquear | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-09 | HU-02 | Validación de padrón completo y protección de cargas parciales | tests/casos_historias.test.js | R-06,R-01,R-04 |
| CP-02-10 | HU-02 | Período inválido | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-11 | HU-02 | Modalidad inválida | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-12 | HU-02 | Padrón completo sin confirmación | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-13 | HU-02 | Archivo no seleccionado | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-14 | HU-02 | CSV renombrado como XLSX | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-15 | HU-02 | XLSX corrupto sin directorio | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-16 | HU-02 | Importación repetida del mismo período | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-17 | HU-02 | Importar período anterior al vigente | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-18 | HU-02 | Alta manual por personal | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-19 | HU-02 | Editar estudiante manualmente | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-20 | HU-02 | Estado de cuenta no booleano | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-21 | HU-02 | Cambiar estado de alumno inexistente | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-22 | HU-02 | Bloqueo manual con préstamo abierto | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-23 | HU-02 | Acceso no autorizado a /padron/lotes | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-24 | HU-02 | Fila con ID sin prefijo | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-25 | HU-02 | Fila con carrera inexistente | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-26 | HU-02 | Fila con ciclo fuera de rango | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-27 | HU-02 | Código y correo repetidos en archivo | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-28 | HU-02 | Hoja Padron ausente | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-29 | HU-02 | Cabecera código incorrecta | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-30 | HU-02 | Archivo sin estudiantes | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-31 | HU-02 | Archivo con fórmula en F2 | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-32 | HU-02 | Correo externo de estudiante | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-33 | HU-02 | Correo institucional con prefijo incorrecto | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-34 | HU-02 | Estudiante sin segundo apellido | tests/casos_detallados.test.js | R-06,R-01,R-04 |
| CP-02-35 | HU-02 | Rechazo de extensión CSV en pantalla | navegador/funcional.test.mjs | R-06,R-01,R-04 |
| CP-02-36 | HU-02 | Rechazo de Excel mayor a 5 MB en pantalla | navegador/funcional.test.mjs | R-06,R-01,R-04 |
| CP-02-37 | HU-02 | Importación rechazada con detalle de fila | navegador/funcional.test.mjs | R-06,R-01,R-04 |
| CP-02-38 | HU-02 | Confirmación de padrón completo | navegador/funcional.test.mjs | R-06,R-01,R-04 |
| CP-02-39 | HU-02 | Mensaje completo de importación exitosa | navegador/funcional.test.mjs | R-06,R-01,R-04 |
| CP-02-40 | HU-02 | Bloquear cuenta: confirmación y mensaje | navegador/funcional.test.mjs | R-06,R-04 |
| CP-03-01 | HU-03 | Crear título con autores y copias | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-02 | HU-03 | Rechazar datos de libro inválidos | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-03 | HU-03 | Ubicación e historial | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-04 | HU-03 | Baja conserva el registro | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-05 | HU-03 | Editar y agregar ejemplares | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-06 | HU-03 | Rechazar código de libro duplicado | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-07 | HU-03 | Rechazar código de ejemplar duplicado | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-08 | HU-03 | Impedir modificaciones no autorizadas del catálogo | tests/casos_historias.test.js | R-12,R-04 |
| CP-03-09 | HU-03 | Código de libro corto | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-10 | HU-03 | Código de libro demasiado largo | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-11 | HU-03 | Título vacío | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-12 | HU-03 | Título demasiado largo | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-13 | HU-03 | Sin autores | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-14 | HU-03 | Más de 20 autores | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-15 | HU-03 | Autor vacío | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-16 | HU-03 | Autores repetidos sin distinguir mayúsculas | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-17 | HU-03 | Categoría no válida | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-18 | HU-03 | Año no entero | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-19 | HU-03 | Descripción supera 500 caracteres | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-20 | HU-03 | Cantidad decimal | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-21 | HU-03 | Cantidad cero | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-22 | HU-03 | Cantidad superior a 100 | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-23 | HU-03 | Cantidad negativa | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-24 | HU-03 | Editar libro con código de otro título | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-25 | HU-03 | Editar libro inexistente | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-26 | HU-03 | Agregar copia a libro inexistente | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-27 | HU-03 | Editar código de copia inexistente | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-28 | HU-03 | Cambiar estado de copia inexistente | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-29 | HU-03 | Ubicar copia inexistente | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-30 | HU-03 | Código de copia inválido | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-31 | HU-03 | Agregar copia con código repetido | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-32 | HU-03 | Estado inválido de ejemplar | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-33 | HU-03 | Sala demasiado corta | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-34 | HU-03 | Estante vacío | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-35 | HU-03 | Fila vacía | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-36 | HU-03 | Editar código de copia reservada | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-37 | HU-03 | Cambiar estado de copia prestada | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-38 | HU-03 | Cambiar ubicación de copia dada de baja | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-39 | HU-03 | Guardar ubicación sin cambios | tests/casos_detallados.test.js | R-12,R-04 |
| CP-03-40 | HU-03 | Duplicado en pantalla como en la demostración | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-41 | HU-03 | Cancelar registro de libro | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-42 | HU-03 | Añadir y quitar autor en formulario | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-43 | HU-03 | Límite de veinte autores en interfaz | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-44 | HU-03 | Libro registrado: mensaje de éxito | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-45 | HU-03 | Libro editado: mensaje de éxito | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-46 | HU-03 | Agregar copia: mensaje de éxito | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-47 | HU-03 | Ubicación guardada: mensaje de éxito | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-48 | HU-03 | Editar código de copia: mensaje de éxito | navegador/funcional.test.mjs | R-12,R-04 |
| CP-03-49 | HU-03 | Estado de ejemplar: mensaje de éxito | navegador/funcional.test.mjs | R-12,R-04 |
| CP-04-01 | HU-04 | Búsqueda por título, código y segundo autor | tests/casos_historias.test.js | R-12,R-04 |
| CP-04-02 | HU-04 | Sin resultados y sin copias disponibles | tests/casos_historias.test.js | R-12,R-04 |
| CP-04-03 | HU-04 | Actualizar disponibilidad y solo lectura | tests/casos_historias.test.js | R-12,R-04 |
| CP-04-04 | HU-04 | Consulta supera 200 caracteres | tests/casos_detallados.test.js | R-12,R-04 |
| CP-04-05 | HU-04 | Filtro categoría inexistente | tests/casos_detallados.test.js | R-12,R-04 |
| CP-04-06 | HU-04 | Buscar segundo autor sin acentos | tests/casos_detallados.test.js | R-12,R-04 |
| CP-04-07 | HU-04 | Búsqueda sin resultados y restablecimiento | navegador/funcional.test.mjs | R-12,R-04 |
| CP-04-08 | HU-04 | Filtrar categoría y volver a todas | navegador/funcional.test.mjs | R-12,R-04 |
| CP-05-01 | HU-05 | Solicitud pendiente y privacidad | tests/casos_historias.test.js | R-07,R-04 |
| CP-05-02 | HU-05 | Duplicado y cancelación de reserva | tests/casos_historias.test.js | R-07,R-04 |
| CP-05-03 | HU-05 | Límite de tres operaciones abiertas | tests/casos_historias.test.js | R-07,R-04 |
| CP-05-04 | HU-05 | No solicitar sin disponibilidad | tests/casos_historias.test.js | R-07,R-04 |
| CP-05-05 | HU-05 | Solicitar libro inexistente | tests/casos_detallados.test.js | R-07,R-04 |
| CP-05-06 | HU-05 | Solicitar título sin existencias | tests/casos_detallados.test.js | R-07,R-04 |
| CP-05-07 | HU-05 | Solicitud duplicada abierta | tests/casos_detallados.test.js | R-07,R-04 |
| CP-05-08 | HU-05 | Cancelar solicitud ajena | tests/casos_detallados.test.js | R-07,R-04 |
| CP-05-09 | HU-05 | Cancelar solicitud ya cancelada | tests/casos_detallados.test.js | R-07,R-04 |
| CP-05-10 | HU-05 | Superar cupo con solicitudes pendientes | tests/casos_detallados.test.js | R-07,R-04 |
| CP-05-11 | HU-05 | Confirmación de solicitud pendiente | navegador/funcional.test.mjs | R-07,R-04 |
| CP-05-12 | HU-05 | Cancelar diálogo de cancelación de solicitud | navegador/funcional.test.mjs | R-07,R-04 |
| CP-05-13 | HU-05 | Confirmar cancelación de solicitud | navegador/funcional.test.mjs | R-07,R-04 |
| CP-06-01 | HU-06 | Aprobar reserva sin entregar | tests/casos_historias.test.js | R-07,R-12 |
| CP-06-02 | HU-06 | Competencia por última copia | tests/casos_historias.test.js | R-07,R-12 |
| CP-06-03 | HU-06 | Rechazo justificado | tests/casos_historias.test.js | R-07,R-12 |
| CP-06-04 | HU-06 | Liberar reserva de estudiante antiguo | tests/casos_historias.test.js | R-07,R-12 |
| CP-06-05 | HU-06 | Resolver solicitud inexistente | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-06 | HU-06 | Acción de decisión inválida | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-07 | HU-06 | Rechazar sin motivo válido | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-08 | HU-06 | Resolver solicitud ya aprobada | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-09 | HU-06 | Aprobar cuando se agotó la última copia | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-10 | HU-06 | Aprobar solicitud de alumno no vigente | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-11 | HU-06 | Acceso no autorizado a /solicitudes/999999/resolver | tests/casos_detallados.test.js | R-07,R-12 |
| CP-06-12 | HU-06 | Aprobar: mensaje exacto y reserva | navegador/funcional.test.mjs | R-07,R-12 |
| CP-06-13 | HU-06 | Rechazar: mensaje exacto y motivo | navegador/funcional.test.mjs | R-07,R-12 |
| CP-07-01 | HU-07 | Entrega aprobada y no duplicada | tests/casos_historias.test.js | R-07,R-12,R-01 |
| CP-07-02 | HU-07 | Préstamo presencial reutiliza solicitud | tests/casos_historias.test.js | R-07,R-12,R-01 |
| CP-07-03 | HU-07 | Fecha y estudiante inactivo | tests/casos_historias.test.js | R-07,R-12,R-01 |
| CP-07-04 | HU-07 | Protecciones de copia y alumno | tests/casos_historias.test.js | R-07,R-12,R-01 |
| CP-07-05 | HU-07 | Cupo en préstamo presencial | tests/casos_historias.test.js | R-07,R-12,R-01 |
| CP-07-06 | HU-07 | Conservar préstamo de estudiante antiguo y bloquear nuevas entregas | tests/casos_historias.test.js | R-07,R-12,R-01 |
| CP-07-07 | HU-07 | Entregar solicitud inexistente | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-08 | HU-07 | Entregar sin aprobar | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-09 | HU-07 | Entregar a alumno no vigente | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-10 | HU-07 | Entregar ejemplar que dejó de estar reservado | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-11 | HU-07 | Fecha anterior a hoy | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-12 | HU-07 | Fecha superior a siete días | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-13 | HU-07 | Fecha inexistente | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-14 | HU-07 | Préstamo presencial a estudiante inexistente | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-15 | HU-07 | Préstamo presencial sin copias | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-16 | HU-07 | Elegir copia distinta de una reserva | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-17 | HU-07 | Préstamo directo al superar tres préstamos | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-18 | HU-07 | Acceso no autorizado a /prestamos | tests/casos_detallados.test.js | R-07,R-12 |
| CP-07-19 | HU-07 | Entrega: mensaje exacto | navegador/funcional.test.mjs | R-07,R-12 |
| CP-07-20 | HU-07 | Préstamo presencial: mensaje exacto | navegador/funcional.test.mjs | R-07,R-12 |
| CP-08-01 | HU-08 | Devolución en buen estado | tests/casos_historias.test.js | R-12,R-09,R-01 |
| CP-08-02 | HU-08 | Devolución con mantenimiento | tests/casos_historias.test.js | R-12,R-09,R-01 |
| CP-08-03 | HU-08 | Doble devolución y persistencia | tests/casos_historias.test.js | R-12,R-09,R-01 |
| CP-08-04 | HU-08 | Devolver préstamo de estudiante antiguo atrasado y dañado | tests/casos_historias.test.js | R-12,R-09,R-01 |
| CP-08-05 | HU-08 | Devolver préstamo inexistente | tests/casos_detallados.test.js | R-12,R-09 |
| CP-08-06 | HU-08 | Condición de devolución inválida | tests/casos_detallados.test.js | R-12,R-09 |
| CP-08-07 | HU-08 | Segunda devolución del mismo préstamo | tests/casos_detallados.test.js | R-12,R-09 |
| CP-08-08 | HU-08 | Devolver libro con pérdida pendiente | tests/casos_detallados.test.js | R-12,R-09 |
| CP-08-09 | HU-08 | Acceso no autorizado a /prestamos/999999/devolver | tests/casos_detallados.test.js | R-12,R-09 |
| CP-08-10 | HU-08 | Devolución: mensaje exacto | navegador/funcional.test.mjs | R-12,R-09 |
| CP-09-01 | HU-09 | Cambio de contraseña e invalidación | tests/casos_historias.test.js | R-04,R-02 |
| CP-09-02 | HU-09 | Validaciones independientes de cambio | tests/casos_historias.test.js | R-04,R-02 |
| CP-09-03 | HU-09 | Restablecimiento administrativo | tests/casos_historias.test.js | R-04,R-02 |
| CP-09-04 | HU-09 | Ayuda de contraseña olvidada | tests/interfaz_casos.test.js | R-04,R-02 |
| CP-09-05 | HU-09 | Contraseña actual incorrecta | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-06 | HU-09 | Nueva contraseña corta | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-07 | HU-09 | Nueva contraseña con símbolo | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-08 | HU-09 | Confirmación diferente | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-09 | HU-09 | Reutilizar contraseña anterior | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-10 | HU-09 | Restablecer cuenta inexistente | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-11 | HU-09 | Restablecer sin verificar identidad | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-12 | HU-09 | Restablecer con confirmación distinta | tests/casos_detallados.test.js | R-04,R-02 |
| CP-09-13 | HU-09 | Ayuda de recuperación: texto exacto | navegador/funcional.test.mjs | R-04,R-02 |
| CP-09-14 | HU-09 | Restablecer contraseña: mensaje y nueva sesión | navegador/funcional.test.mjs | R-04,R-02 |
| CP-09-15 | HU-09 | Permiso específico /usuarios/recuperacion | tests/casos_detallados.test.js | R-04,R-02 |
| CP-10-01 | HU-10 | Historial privado | tests/casos_historias.test.js | R-04,R-01 |
| CP-10-02 | HU-10 | Filtro por código y fecha | tests/casos_historias.test.js | R-04,R-01 |
| CP-10-03 | HU-10 | Historial después de devolución | tests/casos_historias.test.js | R-04,R-01 |
| CP-10-04 | HU-10 | Historial accesible desde menú estudiante | tests/interfaz_casos.test.js | R-04,R-01 |
| CP-10-05 | HU-10 | Historial de otra persona | tests/casos_detallados.test.js | R-04,R-01 |
| CP-10-06 | HU-10 | Personal consulta sin código | tests/casos_detallados.test.js | R-04,R-01 |
| CP-10-07 | HU-10 | Historial de estudiante inexistente | tests/casos_detallados.test.js | R-04,R-01 |
| CP-10-08 | HU-10 | Fecha inicial inválida en /historial | tests/casos_detallados.test.js | R-04,R-01 |
| CP-10-09 | HU-10 | Fecha final inválida en /historial | tests/casos_detallados.test.js | R-04,R-01 |
| CP-10-10 | HU-10 | Rango de fechas invertido en /historial | tests/casos_detallados.test.js | R-04,R-01 |
| CP-10-11 | HU-10 | Historial vacío: texto exacto | navegador/funcional.test.mjs | R-04,R-01 |
| CP-11-01 | HU-11 | Sanción vigente bloquea nuevas operaciones | tests/casos_historias.test.js | R-09,R-04 |
| CP-11-02 | HU-11 | Devolución durante sanción | tests/casos_historias.test.js | R-09,R-04 |
| CP-11-03 | HU-11 | Corrección por administrador con motivo | tests/casos_historias.test.js | R-09,R-04 |
| CP-11-04 | HU-11 | Alerta no crea sanción | tests/casos_historias.test.js | R-09,R-04 |
| CP-11-05 | HU-11 | Sancionar estudiante inexistente | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-06 | HU-11 | Sanción sin motivo | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-07 | HU-11 | Fecha de sanción inválida | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-08 | HU-11 | Fecha de sanción anterior | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-09 | HU-11 | Sanción vigente duplicada | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-10 | HU-11 | Solicitud estando sancionado | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-11 | HU-11 | Sanción inexistente al levantar | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-12 | HU-11 | Motivo corto de levantamiento | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-13 | HU-11 | Repetir levantamiento | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-14 | HU-11 | Sanción inexistente al corregir | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-15 | HU-11 | Motivo corto de corrección | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-16 | HU-11 | Repetir corrección | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-17 | HU-11 | Acceso no autorizado a /sanciones | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-18 | HU-11 | Permiso específico /alertas/atrasos | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-19 | HU-11 | Alerta de atraso no crea sanción | tests/casos_detallados.test.js | R-09,R-04 |
| CP-11-20 | HU-11 | Corrección de sanción: nota exacta | tests/casos_detallados.test.js | R-09,R-04 |
| CP-12-01 | HU-12 | Renovación y límite | tests/casos_historias.test.js | R-07,R-09 |
| CP-12-02 | HU-12 | Demanda de otro estudiante | tests/casos_historias.test.js | R-07,R-09 |
| CP-12-03 | HU-12 | Vencimiento y sanción | tests/casos_historias.test.js | R-07,R-09 |
| CP-12-04 | HU-12 | Renovar préstamo inexistente | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-05 | HU-12 | Renovar préstamo devuelto | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-06 | HU-12 | Renovar préstamo vencido | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-07 | HU-12 | Renovar préstamo de alumno antiguo | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-08 | HU-12 | Renovar con otro alumno esperando | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-09 | HU-12 | Renovar por encima del límite | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-10 | HU-12 | Acceso no autorizado a /renovaciones | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-11 | HU-12 | Máximo de renovaciones negativo | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-12 | HU-12 | Máximo de renovaciones superior a cinco | tests/casos_detallados.test.js | R-07,R-09 |
| CP-12-13 | HU-12 | Renovación: mensaje exacto | navegador/funcional.test.mjs | R-07,R-09 |
| CP-13-01 | HU-13 | Pérdida y bloqueo | tests/casos_historias.test.js | R-12,R-01 |
| CP-13-02 | HU-13 | Recuperación deteriorada y repetición | tests/casos_historias.test.js | R-12,R-01 |
| CP-13-03 | HU-13 | Umbral de detección opcional | tests/casos_historias.test.js | R-12,R-01 |
| CP-13-04 | HU-13 | Registrar pérdida de préstamo cerrado | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-05 | HU-13 | Registrar pérdida duplicada | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-06 | HU-13 | Pérdida sin motivo | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-07 | HU-13 | Recuperar pérdida inexistente | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-08 | HU-13 | Recuperación con condición inválida | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-09 | HU-13 | Solicitud con pérdida no resuelta | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-10 | HU-13 | Acceso no autorizado a /perdidas | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-11 | HU-13 | Días para pérdida igual a cero | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-12 | HU-13 | Días para pérdida superior a 365 | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-13 | HU-13 | Detección de pérdida no booleana | tests/casos_detallados.test.js | R-12,R-01 |
| CP-13-14 | HU-13 | Registrar pérdida: mensaje exacto | navegador/funcional.test.mjs | R-12,R-01 |
| CP-13-15 | HU-13 | Recuperar pérdida bueno | navegador/funcional.test.mjs | R-12,R-01 |
| CP-13-16 | HU-13 | Recuperar pérdida mantenimiento | navegador/funcional.test.mjs | R-12,R-01 |
| CP-14-01 | HU-14 | Alta y permisos del personal | tests/casos_historias.test.js | R-04,R-02 |
| CP-14-02 | HU-14 | Editar y desactivar cuenta con sesión | tests/casos_historias.test.js | R-04,R-02 |
| CP-14-03 | HU-14 | Último administrador activo | tests/casos_historias.test.js | R-04,R-02 |
| CP-14-04 | HU-14 | Nombres vacíos | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-05 | HU-14 | Apellidos vacíos | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-06 | HU-14 | ID inválido | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-07 | HU-14 | Correo no institucional | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-08 | HU-14 | Rol de estudiante no permitido | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-09 | HU-14 | Confirmación de clave distinta | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-10 | HU-14 | Código del personal duplicado | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-11 | HU-14 | Editar cuenta inexistente | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-12 | HU-14 | Estado de personal inválido | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-13 | HU-14 | Desactivar último administrador | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-14 | HU-14 | Acceso no autorizado a /personal | tests/casos_detallados.test.js | R-04,R-02 |
| CP-14-15 | HU-14 | Registrar personal: mensaje exacto | navegador/funcional.test.mjs | R-04,R-02 |
| CP-15-01 | HU-15 | Crear carrera y auditar | tests/casos_historias.test.js | R-06,R-01 |
| CP-15-02 | HU-15 | Rango de ciclos y edición protegida | tests/casos_historias.test.js | R-06,R-01 |
| CP-15-03 | HU-15 | Cambiar carrera mediante padrón con ciclo permitido | tests/casos_historias.test.js | R-06,R-01 |
| CP-15-04 | HU-15 | Nombre demasiado corto | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-05 | HU-15 | Ciclos decimales | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-06 | HU-15 | Cero ciclos | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-07 | HU-15 | Más de veinte ciclos | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-08 | HU-15 | Carrera duplicada | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-09 | HU-15 | Editar carrera inexistente | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-10 | HU-15 | Guardar carrera sin modificaciones | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-11 | HU-15 | Acceso no autorizado a /carreras/gestion | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-12 | HU-15 | Permiso específico /carreras/historial | tests/casos_detallados.test.js | R-06,R-01 |
| CP-15-13 | HU-15 | Reducción de ciclos por debajo de alumno registrado | tests/casos_detallados.test.js | R-06,R-01 |
| CP-16-01 | HU-16 | Conteo por estado | tests/casos_historias.test.js | R-12 |
| CP-16-02 | HU-16 | Atraso no duplica y devolución actualiza | tests/casos_historias.test.js | R-12 |
| CP-16-03 | HU-16 | Permisos de inventario | tests/casos_historias.test.js | R-12 |
| CP-16-04 | HU-16 | Acceso no autorizado a /inventario | tests/casos_detallados.test.js | R-12 |
| CP-16-05 | HU-16 | Inventario de un libro con baja y mantenimiento | tests/casos_detallados.test.js | R-12 |
| CP-16-06 | HU-16 | Inventario: cantidades iniciales | navegador/funcional.test.mjs | R-12,R-04 |
| CP-16-07 | HU-16 | Permiso específico /reposiciones | tests/casos_detallados.test.js | R-12,R-04 |
| CP-16-08 | HU-16 | Permiso específico /reposiciones/csv | tests/casos_detallados.test.js | R-12,R-04 |
| CP-16-09 | HU-16 | Reporte de reposición por mantenimiento | tests/casos_detallados.test.js | R-12,R-04 |
| CP-17-01 | HU-17 | Ayer, hoy y mañana | tests/casos_historias.test.js | R-09,R-12 |
| CP-17-02 | HU-17 | Devolución elimina vencido | tests/casos_historias.test.js | R-09,R-12 |
| CP-17-03 | HU-17 | Pérdida distinguida de atraso | tests/casos_historias.test.js | R-09,R-12 |
| CP-17-04 | HU-17 | Acceso no autorizado a /vencidos | tests/casos_detallados.test.js | R-09,R-12 |
| CP-17-05 | HU-17 | Vencimiento de hoy no es atraso | tests/casos_detallados.test.js | R-09,R-12 |
| CP-17-06 | HU-17 | Alertas: texto sin sanción automática | navegador/funcional.test.mjs | R-09,R-12 |
| CP-18-01 | HU-18 | Demanda por libro y fechas | tests/casos_historias.test.js | R-10,R-12 |
| CP-18-02 | HU-18 | Rango inválido, vacío y permisos | tests/casos_historias.test.js | R-10,R-12 |
| CP-18-03 | HU-18 | Reposiciones sin duplicados | tests/casos_historias.test.js | R-10,R-12 |
| CP-18-04 | HU-18 | Fecha inicial inválida en /reportes | tests/casos_detallados.test.js | R-10 |
| CP-18-05 | HU-18 | Fecha final inválida en /reportes | tests/casos_detallados.test.js | R-10 |
| CP-18-06 | HU-18 | Rango de fechas invertido en /reportes | tests/casos_detallados.test.js | R-10 |
| CP-18-07 | HU-18 | Acceso no autorizado a /reportes | tests/casos_detallados.test.js | R-10 |
| CP-18-08 | HU-18 | Reporte de rango sin solicitudes | tests/casos_detallados.test.js | R-10 |
| CP-18-09 | HU-18 | Reporte sin solicitudes: estado vacío | navegador/funcional.test.mjs | R-10 |
| CP-19-01 | HU-19 | Excel de demanda para ambos perfiles | tests/casos_historias.test.js | R-10,R-04 |
| CP-19-02 | HU-19 | Excel sin datos personales ni fórmulas | tests/casos_historias.test.js | R-10,R-04 |
| CP-19-03 | HU-19 | Excel sin solicitudes | tests/casos_historias.test.js | R-10,R-04 |
| CP-19-04 | HU-19 | Fecha inicial inválida en /reportes/xlsx | tests/casos_detallados.test.js | R-10,R-04 |
| CP-19-05 | HU-19 | Fecha final inválida en /reportes/xlsx | tests/casos_detallados.test.js | R-10,R-04 |
| CP-19-06 | HU-19 | Rango de fechas invertido en /reportes/xlsx | tests/casos_detallados.test.js | R-10,R-04 |
| CP-19-07 | HU-19 | Acceso no autorizado a /reportes/xlsx | tests/casos_detallados.test.js | R-10,R-04 |
| CP-19-08 | HU-19 | Exportar Excel sin resultados | tests/casos_detallados.test.js | R-10,R-04 |
| CP-19-09 | HU-19 | Descarga Excel vacía: aviso exacto | navegador/funcional.test.mjs | R-10,R-04 |
| CP-20-01 | HU-20 | Indicadores con datos controlados | tests/casos_historias.test.js | R-10,R-12 |
| CP-20-02 | HU-20 | Sin circulación con catálogo existente | tests/casos_historias.test.js | R-10,R-12 |
| CP-20-03 | HU-20 | Actualización y período de devolución | tests/casos_historias.test.js | R-10,R-12 |
| CP-20-04 | HU-20 | Fecha inicial inválida en /indicadores | tests/casos_detallados.test.js | R-10,R-12 |
| CP-20-05 | HU-20 | Fecha final inválida en /indicadores | tests/casos_detallados.test.js | R-10,R-12 |
| CP-20-06 | HU-20 | Rango de fechas invertido en /indicadores | tests/casos_detallados.test.js | R-10,R-12 |
| CP-20-07 | HU-20 | Acceso no autorizado a /indicadores | tests/casos_detallados.test.js | R-10,R-12 |
| CP-20-08 | HU-20 | Indicadores: vencido forma parte de abiertos | tests/casos_detallados.test.js | R-10,R-12 |
| CP-20-09 | HU-20 | Indicadores: aclaración de vencidos | navegador/funcional.test.mjs | R-10,R-12 |
| CP-20-10 | HU-20 | Permiso específico /indicadores | tests/casos_detallados.test.js | R-10,R-12 |
