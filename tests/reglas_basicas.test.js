import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claveValida, cifrar, verificar, correo, correoEstudiante, entero, codigo, fechaReal, masDias, validarVencimientoPrestamo, DIAS_MAX_PRESTAMO, idUsuario, idUsuarioValido } from '../server/util.js';

// Estas reglas se comprueban sin tocar la base de datos del usuario.
test('Contraseñas de 8 a 10 caracteres alfanuméricos', () => {
  assert.equal(claveValida('Abc12345'), 'Abc12345');
  assert.equal(claveValida('1234567890'), '1234567890');
  for (const clave of ['Abc1234', '12345678901', 'Abc1234!', 'Abc 12345']) {
    assert.throws(() => claveValida(clave));
  }
});

test('La contraseña se guarda protegida y puede comprobarse', () => {
  const hash = cifrar('Abc12345');
  assert.notEqual(hash, 'Abc12345');
  assert.ok(verificar('Abc12345', hash));
  assert.equal(verificar('Otra123', hash), false);
});

test('Correo institucional y códigos únicos normalizados', () => {
  assert.equal(correo('Alumno101@UPAO.EDU.PE'), 'alumno101@upao.edu.pe');
  assert.equal(codigo('lib-101'), 'LIB-101');
  assert.throws(() => correo('alumno@gmail.com'));
});

test('Los ciclos deben ser enteros dentro del plan', () => {
  assert.equal(entero('12','Ciclo',1,14),12);
  assert.throws(() => entero('11','Ciclo',1,10));
  assert.throws(() => entero('1.5','Ciclo',1,10));
});

test('Las fechas de vencimiento se verifican sin adelantar días', () => {
  assert.equal(fechaReal('2026-02-30'),false);
  assert.equal(fechaReal('2028-02-29'),true);
  assert.equal(masDias('2026-10-14',7),'2026-10-21');
});

// Este patrón es un ejemplo del piloto; la validez real la determina la universidad.
test('Formato de correo de estudiante relacionado con ambos apellidos', () => {
  assert.equal(correoEstudiante('kmedinar2@upao.edu.pe','Kelbil Franccesco','Medina Ramos'), 'kmedinar2@upao.edu.pe');
  assert.equal(correoEstudiante('ldiazp10@upao.edu.pe','Leonardo Mauro','Diaz Polo'), 'ldiazp10@upao.edu.pe');
  assert.equal(correoEstudiante('JPEREZR2@UPAO.EDU.PE','José Antonio','Pérez Ramos'), 'jperezr2@upao.edu.pe');
  assert.equal(correoEstudiante('adiazp10@upao.edu.pe','Ana María','Díaz Polo'), 'adiazp10@upao.edu.pe');
  assert.throws(() => correoEstudiante('cualquiernombre@upao.edu.pe','José Antonio','Pérez Ramos'));
  assert.throws(() => correoEstudiante('jperezr2@upao.edu.pe','José Antonio','Pérez'));
});

const entrega = '2026-11-25';
test('HU-07 | Préstamo inicial: acepta 5 y exactamente 7 días', () => {
  assert.equal(DIAS_MAX_PRESTAMO, 7);
  for (const fecha of ['2026-11-30','2026-12-02']) assert.equal(validarVencimientoPrestamo(fecha, entrega), fecha);
});
test('HU-07 | Préstamo inicial: rechaza 8, 29, 36 y 90 días', () => {
  for (const dias of [8,29,36,90]) assert.throws(() => validarVencimientoPrestamo(masDias(entrega,dias), entrega), {status:400});
});
test('HU-07 | Préstamo inicial: rechaza fecha anterior o inexistente', () => {
  for (const fecha of ['2026-11-24','2026-11-31','no-es-fecha']) assert.throws(() => validarVencimientoPrestamo(fecha, entrega), {status:400});
});

test('HU-01 | ID válido conserva los tres ceros iniciales',()=>{
 assert.equal(idUsuario('000900003'),'000900003');
 assert.equal(idUsuarioValido('000000001'),true);
});
test('HU-01 / HU-02 / HU-14 | Rechaza ID sin prefijo, letras, espacios y longitud incorrecta',()=>{
 for(const valor of ['900003','00090003','0009000030','001900003','00090000A',' 000900003','000900003 ',900003,null,'']) {
  assert.equal(idUsuarioValido(valor),false); assert.throws(()=>idUsuario(valor),{status:400});
 }
});
