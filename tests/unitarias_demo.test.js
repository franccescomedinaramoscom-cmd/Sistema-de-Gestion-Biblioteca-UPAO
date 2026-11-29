// Demostración de pruebas unitarias: se llama a las funciones REALES del backend.
// UT = prueba complementaria; no sustituye a los CP de aceptación del informe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claveValida, correo, entero, fechaReal, masDias } from '../server/util.js';

// HU-02 / HU-09: contraseña válida y excepciones de validación.
test('UT-01 | Contraseña válida de 8 caracteres', () => {
  assert.equal(claveValida('Abc12345'), 'Abc12345');
});
test('UT-02 | Contraseña válida de 10 caracteres', () => {
  assert.equal(claveValida('Abc1234567'), 'Abc1234567');
});
test('UT-03 | Contraseña de 7 caracteres rechazada', () => {
  assert.throws(() => claveValida('Abc1234'), { status: 400 });
});
test('UT-04 | Contraseña de 11 caracteres rechazada', () => {
  assert.throws(() => claveValida('Abc12345678'), { status: 400 });
});
test('UT-05 | Contraseña con símbolo rechazada', () => {
  assert.throws(() => claveValida('Abc1234!'), { status: 400 });
});
// HU-02: correo y ciclo; el formato individual completo se prueba en otras suites.
test('UT-06 | Correo institucional normalizado', () => {
  assert.equal(correo('ALUMNO101@UPAO.EDU.PE'), 'alumno101@upao.edu.pe');
});
test('UT-07 | Correo externo rechazado', () => {
  assert.throws(() => correo('alumno@example.com'), { status: 400 });
});
test('UT-08 | Ciclo 14 válido para un plan de 14', () => {
  assert.equal(entero(14, 'Ciclo', 1, 14), 14);
});
test('UT-09 | Ciclo 11 inválido para un plan de 10', () => {
  assert.throws(() => entero(11, 'Ciclo', 1, 10), { status: 400 });
});
// HU-07 / HU-12: funciones de fecha, no prueban por sí solas un préstamo completo.
test('UT-10 | Fecha de calendario inexistente', () => {
  assert.equal(fechaReal('2026-02-30'), false);
});
test('UT-11 | Siete días adicionales desde la fecha anterior', () => {
  assert.equal(masDias('2026-11-28', 7), '2026-12-05');
});
