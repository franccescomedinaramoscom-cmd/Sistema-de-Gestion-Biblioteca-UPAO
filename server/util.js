import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export function error(mensaje, status = 400) {
  const e = new Error(mensaje); e.status = status; throw e;
}
export function exigir(condicion, mensaje, status = 400) {
  if (!condicion) error(mensaje, status);
}
export function claveValida(clave) {
  exigir(typeof clave === 'string' && /^[A-Za-z0-9]{8,10}$/.test(clave),
    'La contraseña debe tener de 8 a 10 caracteres, solo letras o números (sin espacios ni símbolos).');
  return clave;
}
export function cifrar(clave) {
  const sal = randomBytes(16).toString('hex');
  return sal + ':' + scryptSync(clave, sal, 64).toString('hex');
}
export function verificar(clave, hash) {
  if (typeof clave !== 'string' || typeof hash !== 'string' || !hash.includes(':')) return false;
  const [sal, esperado] = hash.split(':');
  try {
    const a = scryptSync(clave, sal, 64); const b = Buffer.from(esperado, 'hex');
    return a.length === b.length && timingSafeEqual(a, b);
  } catch { return false; }
}
export const hashToken = token => createHash('sha256').update(token).digest('hex');
export const tokenNuevo = () => randomBytes(32).toString('hex');
export function texto(valor, campo, min = 2, max = 200) {
  exigir(typeof valor === 'string' && valor.trim().length >= min && valor.trim().length <= max && !/[<>\x00-\x1f]/.test(valor),
    `Revisa ${campo}: debe tener entre ${min} y ${max} caracteres.`);
  return valor.trim().replace(/ +/g, ' ');
}
export function codigo(valor, campo = 'código') {
  const c = String(valor ?? '').trim().toUpperCase();
  exigir(/^[A-Z0-9][A-Z0-9-]{2,29}$/.test(c), `El ${campo} debe tener entre 3 y 30 letras, números o guiones.`);
  return c;
}
export function correo(valor) {
  const c = String(valor ?? '').trim().toLowerCase();
  exigir(/^[a-z0-9]+([._+-][a-z0-9]+)*@upao\.edu\.pe$/.test(c), 'Usa un correo institucional @upao.edu.pe.');
  return c;
}
// Formato propuesto para el piloto, derivado de los ejemplos compartidos por el equipo.
// No valida si la universidad realmente asignó ese buzón ni si pertenece al estudiante.
export function correoEstudiante(valor, nombres, apellidos) {
  const mail = correo(valor);
  const limpiar = s => String(s).trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const primerosNombres = limpiar(nombres).split(/\s+/).filter(Boolean);
  const apes = limpiar(apellidos).split(/\s+/).filter(Boolean);
  exigir(primerosNombres.length > 0 && apes.length >= 2,
    'Ingresa ambos apellidos del estudiante para comprobar el formato del correo institucional.');
  const prefijo = primerosNombres[0][0] + apes[0] + apes[1][0];
  const patron = new RegExp('^' + prefijo + '[0-9]+@upao\\.edu\\.pe$');
  exigir(patron.test(mail),
    `El correo no coincide con el formato configurado: ${prefijo} + número + @upao.edu.pe. Ingresa el correo que la UPAO le asignó realmente.`);
  return mail;
}

export function entero(valor, campo, minimo = 1, maximo = 999) {
  exigir((typeof valor === 'number' && Number.isInteger(valor)) ||
    (typeof valor === 'string' && /^\d+$/.test(valor)), `${campo}: ingresa un número entero.`);
  const n = Number(valor);
  exigir(n >= minimo && n <= maximo, `${campo}: permitido de ${minimo} a ${maximo}.`);
  return n;
}
export function hoy() {
  // Fechas del piloto según Perú, para evitar que cambien de día por UTC.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function masDias(fecha, dias) {
  const d = new Date(fecha + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10);
}
export const fechaHora = () => new Date().toISOString();

export function fechaReal(fecha) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const d = new Date(fecha + 'T12:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === fecha;
}

// Plazo máximo de un préstamo inicial, en días calendario.
export const DIAS_MAX_PRESTAMO = 7;
export function validarVencimientoPrestamo(vence, fechaEntrega = hoy()) {
  exigir(fechaReal(vence) && vence >= fechaEntrega && vence <= masDias(fechaEntrega, DIAS_MAX_PRESTAMO),
    `La fecha de devolución debe estar entre hoy y los próximos ${DIAS_MAX_PRESTAMO} días.`, 400);
  return vence;
}

// Identificador institucional del proyecto: texto de nueve dígitos, prefijo 000.
export function idUsuarioValido(valor) {
  return typeof valor === 'string' && /^000[0-9]{6}$/.test(valor);
}
export function idUsuario(valor) {
  exigir(idUsuarioValido(valor), 'El ID debe tener 9 dígitos y comenzar con 000.');
  return valor;
}
