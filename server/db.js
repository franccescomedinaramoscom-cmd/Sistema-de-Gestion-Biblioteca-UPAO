import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// La base se guarda en la computadora, no se pierde al cerrar el navegador.
const archivo = resolve(process.env.DB_PATH || 'data/biblioteca.sqlite');
mkdirSync(dirname(archivo), { recursive: true });
export const db = new DatabaseSync(archivo);
db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
// SQLite no admite ADD COLUMN IF NOT EXISTS; esta migración conserva las bases anteriores.
for (const campo of ['sala','estante','fila']) {
  const existe = db.prepare('PRAGMA table_info(ejemplares)').all().some(c => c.name===campo);
  if (!existe) db.exec(`ALTER TABLE ejemplares ADD COLUMN ${campo} TEXT NOT NULL DEFAULT ''`);
}

// Vigencia académica independiente de la habilitación de la cuenta.
if (!db.prepare('PRAGMA table_info(usuarios)').all().some(c=>c.name==='vigente')) db.exec('ALTER TABLE usuarios ADD COLUMN vigente INTEGER NOT NULL DEFAULT 1 CHECK(vigente IN (0,1))');
if (!db.prepare('PRAGMA table_info(padron_lotes)').all().some(c=>c.name==='modo')) db.exec("ALTER TABLE padron_lotes ADD COLUMN modo TEXT NOT NULL DEFAULT 'incremental' CHECK(modo IN ('incremental','completo'))");
export const uno = (sql, ...args) => db.prepare(sql).get(...args);
export const varios = (sql, ...args) => db.prepare(sql).all(...args);
export const ejecutar = (sql, ...args) => db.prepare(sql).run(...args);

// Una operación completa: si falla en medio, deshace todos los cambios.
export function transaccion(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultado = fn();
    db.exec('COMMIT');
    return resultado;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// Ajuste conservador de un ejemplo antiguo con dos coautores conocidos.
// Solo interviene el libro de demostración original si aún conserva la fila combinada.
const ejemplo = db.prepare("SELECT id FROM libros WHERE codigo='LIB-104' AND autor='Stuart Russell y Peter Norvig'").get();
if (ejemplo) {
  const filas=db.prepare('SELECT posicion,nombre FROM libro_autores WHERE libro_id=? ORDER BY posicion').all(ejemplo.id);
  if(filas.length===1 && filas[0].nombre==='Stuart Russell y Peter Norvig') {
    db.prepare('UPDATE libro_autores SET nombre=? WHERE libro_id=? AND posicion=1').run('Stuart Russell',ejemplo.id);
    db.prepare('INSERT INTO libro_autores(libro_id,posicion,nombre) VALUES(?,?,?)').run(ejemplo.id,2,'Peter Norvig');
  }
}
