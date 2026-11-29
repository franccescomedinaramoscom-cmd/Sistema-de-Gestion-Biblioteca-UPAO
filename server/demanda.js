import {varios} from './db.js';
// Una fila por título; subconsultas agregadas evitan multiplicar las solicitudes por las copias.
// Cuenta solicitudes registradas (incluye canceladas/rechazadas y el registro de atención presencial).
export function consultarDemanda(desde='',hasta=''){
 return varios(`WITH demanda AS (
 SELECT libro_id,COUNT(*) AS solicitudes,SUM(CASE WHEN estado='entregada' THEN 1 ELSE 0 END) AS entregadas
 FROM solicitudes WHERE (?='' OR substr(fecha,1,10)>=?) AND (?='' OR substr(fecha,1,10)<=?) GROUP BY libro_id
 ), stock AS (SELECT libro_id,SUM(CASE WHEN estado<>'baja' THEN 1 ELSE 0 END) AS ejemplares,
 SUM(CASE WHEN estado='disponible' THEN 1 ELSE 0 END) AS disponibles FROM ejemplares GROUP BY libro_id)
 SELECT l.codigo,l.titulo,d.solicitudes,d.entregadas,COALESCE(s.ejemplares,0) AS ejemplares,COALESCE(s.disponibles,0) AS disponibles
 FROM demanda d JOIN libros l ON l.id=d.libro_id LEFT JOIN stock s ON s.libro_id=l.id
 ORDER BY d.solicitudes DESC,l.titulo COLLATE NOCASE,l.codigo`,desde,desde,hasta,hasta);
}
