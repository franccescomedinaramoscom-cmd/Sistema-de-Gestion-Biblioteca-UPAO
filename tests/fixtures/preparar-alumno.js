import {cifrar} from '../../server/util.js';
// Exclusivamente en bases temporales de pruebas: no es una ruta de la aplicación.
export function prepararAlumno(db,d){return Number(db.prepare("INSERT INTO usuarios(codigo,nombres,apellidos,correo,clave,rol,carrera_id,ciclo) VALUES(?,?,?,?,?,'estudiante',?,?)").run(d.codigo,d.nombres,d.apellidos,d.correo,cifrar(d.clave),d.carrera_id,d.ciclo).lastInsertRowid);}
