import { uno, ejecutar } from './db.js';
import { cifrar, exigir } from './util.js';

export function datosIniciales() {
  if (uno('SELECT id FROM usuarios LIMIT 1')) {
    // Migración conservadora de las cuatro cuentas iniciales de la versión anterior.
    // Se mantiene la clave, el id interno, los préstamos y el historial.
    const anteriores = [
      ['ADM001','000900001','administrador','Carlos','crojass901@upao.edu.pe'],
      ['BIB001','000900002','bibliotecario','Lucía','ltorresv902@upao.edu.pe'],
      ['EST001','000900003','estudiante','Franccesco','fmedinar903@upao.edu.pe'],
      ['EST002','000900004','estudiante','Valeria','vcastrol904@upao.edu.pe'],
    ];
    for (const [anterior,nuevo,rol,nombres,correo] of anteriores) {
      const u=uno('SELECT id FROM usuarios WHERE codigo=? AND rol=? AND nombres=? AND correo=?',anterior,rol,nombres,correo);
      if (!u) continue;
      exigir(!uno('SELECT id FROM usuarios WHERE codigo=? AND id<>?',nuevo,u.id),'ID inicial en conflicto. Revisa la base de datos antes de migrar.');
      ejecutar('UPDATE usuarios SET codigo=? WHERE id=?',nuevo,u.id);
    }

    // Actualiza solo las 4 cuentas DE DEMOSTRACIÓN anteriores si siguen intactas.
    // No modifica contraseñas, usuarios reales ni otras cuentas registradas.
    for (const [codigo,nombres,apellidosAnterior,correoAnterior,apellidosNuevos,correoNuevo] of [
      ['000900001','Carlos','Rojas','admindemo@upao.edu.pe','Rojas Salas','crojass901@upao.edu.pe'],
      ['000900002','Lucía','Torres','bibliotecariodemo@upao.edu.pe','Torres Vega','ltorresv902@upao.edu.pe'],
      ['000900003','Franccesco','Medina','estudiantedemo@upao.edu.pe','Medina Ramos','fmedinar903@upao.edu.pe'],
      ['000900004','Valeria','Castro','valeriademo@upao.edu.pe','Castro León','vcastrol904@upao.edu.pe'],
    ]) {
      const ocupado=uno('SELECT id FROM usuarios WHERE correo=?',correoNuevo);
      if (!ocupado) ejecutar('UPDATE usuarios SET apellidos=?,correo=? WHERE codigo=? AND nombres=? AND apellidos=? AND correo=?',
        apellidosNuevos,correoNuevo,codigo,nombres,apellidosAnterior,correoAnterior);
    }
    return;
  }
  const carreras = [
    ['Ingeniería de Sistemas e Inteligencia Artificial',10],
    ['Medicina Humana',14], ['Derecho',12], ['Enfermería',10], ['Arquitectura',10]
  ];
  for (const [nombre, ciclos] of carreras)
    ejecutar('INSERT INTO carreras(nombre,ciclos) VALUES(?,?)', nombre, ciclos);
  const personas = [
    ['000900001','Carlos','Rojas Salas','crojass901@upao.edu.pe','administrador',null,null],
    ['000900002','Lucía','Torres Vega','ltorresv902@upao.edu.pe','bibliotecario',null,null],
    ['000900003','Franccesco','Medina Ramos','fmedinar903@upao.edu.pe','estudiante',1,5],
    ['000900004','Valeria','Castro León','vcastrol904@upao.edu.pe','estudiante',1,4],
  ];
  for (const [codigo,nombres,apellidos,mail,rol,carrera,ciclo] of personas)
    ejecutar('INSERT INTO usuarios(codigo,nombres,apellidos,correo,clave,rol,carrera_id,ciclo) VALUES(?,?,?,?,?,?,?,?)',
      codigo,nombres,apellidos,mail,cifrar('12345678'),rol,carrera,ciclo);
  const libros = [
    ['LIB-101','Ingeniería de software','Ian Sommerville','Ingeniería',2016],
    ['LIB-102','Fundamentos de bases de datos','Abraham Silberschatz','Tecnología',2020],
    ['LIB-103','Redes de computadoras','Andrew S. Tanenbaum','Tecnología',2021],
    ['LIB-104','Inteligencia artificial: un enfoque moderno','Stuart Russell y Peter Norvig','Ingeniería',2021],
    ['LIB-105','Cien años de soledad','Gabriel García Márquez','Literatura',1967],
    ['LIB-106','Administración','Stephen Robbins','Negocios',2018],
  ];
  for (const [codigo,titulo,autor,categoria,anio] of libros) {
    const r = ejecutar('INSERT INTO libros(codigo,titulo,autor,categoria,anio) VALUES(?,?,?,?,?)',codigo,titulo,autor,categoria,anio);
    const libroId=Number(r.lastInsertRowid);
    const autores=codigo==='LIB-104'?['Stuart Russell','Peter Norvig']:[autor];
    autores.forEach((nombre,i)=>ejecutar('INSERT INTO libro_autores(libro_id,posicion,nombre) VALUES(?,?,?)',libroId,i+1,nombre));
    for (let i=1; i<=3; i++) ejecutar('INSERT INTO ejemplares(libro_id,codigo) VALUES(?,?)',libroId,`${codigo}-${String(i).padStart(3,'0')}`);
  }
}
