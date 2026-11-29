CREATE TABLE IF NOT EXISTS carreras (
 id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL UNIQUE, ciclos INTEGER NOT NULL CHECK(ciclos BETWEEN 1 AND 20)
);
CREATE TABLE IF NOT EXISTS usuarios (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 codigo TEXT NOT NULL UNIQUE COLLATE NOCASE,
 nombres TEXT NOT NULL, apellidos TEXT NOT NULL,
 correo TEXT NOT NULL UNIQUE COLLATE NOCASE,
 clave TEXT NOT NULL,
 rol TEXT NOT NULL CHECK(rol IN ('estudiante','bibliotecario','administrador')),
 carrera_id INTEGER REFERENCES carreras(id), ciclo INTEGER,
 activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0,1))
);
-- Registro permanente de modificaciones académicas: no borra ni reescribe cambios anteriores.
CREATE TABLE IF NOT EXISTS carreras_cambios (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 carrera_id INTEGER NOT NULL REFERENCES carreras(id),
 accion TEXT NOT NULL CHECK(accion IN ('creada','actualizada')),
 nombre_anterior TEXT,
 nombre_nuevo TEXT NOT NULL,
 ciclos_anteriores INTEGER,
 ciclos_nuevos INTEGER NOT NULL,
 modificado_por INTEGER NOT NULL REFERENCES usuarios(id),
 fecha TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS carreras_cambios_por_carrera ON carreras_cambios(carrera_id,id DESC);
CREATE TABLE IF NOT EXISTS libros (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 codigo TEXT NOT NULL UNIQUE COLLATE NOCASE,
 titulo TEXT NOT NULL, autor TEXT NOT NULL, categoria TEXT NOT NULL,
 anio INTEGER, descripcion TEXT NOT NULL DEFAULT ''
);
-- Cada autor tiene su propia fila y orden dentro del libro.
-- Se conserva libros.autor para compatibilidad con los registros existentes.
CREATE TABLE IF NOT EXISTS libro_autores (
 libro_id INTEGER NOT NULL REFERENCES libros(id) ON DELETE CASCADE,
 posicion INTEGER NOT NULL CHECK(posicion BETWEEN 1 AND 20),
 nombre TEXT NOT NULL,
 PRIMARY KEY(libro_id,posicion)
);
-- Migración: conservar el autor original de libros ya creados.
INSERT OR IGNORE INTO libro_autores(libro_id,posicion,nombre)
 SELECT l.id,1,l.autor FROM libros l
 WHERE TRIM(l.autor)<>'' AND NOT EXISTS
 (SELECT 1 FROM libro_autores a WHERE a.libro_id=l.id);
CREATE INDEX IF NOT EXISTS libro_autores_nombre ON libro_autores(nombre);

CREATE TABLE IF NOT EXISTS ejemplares (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 libro_id INTEGER NOT NULL REFERENCES libros(id),
 codigo TEXT NOT NULL UNIQUE COLLATE NOCASE,
 estado TEXT NOT NULL DEFAULT 'disponible'
 CHECK(estado IN ('disponible','reservado','prestado','mantenimiento','baja'))
);
CREATE TABLE IF NOT EXISTS solicitudes (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 estudiante_id INTEGER NOT NULL REFERENCES usuarios(id), libro_id INTEGER NOT NULL REFERENCES libros(id),
 ejemplar_id INTEGER REFERENCES ejemplares(id),
 estado TEXT NOT NULL DEFAULT 'pendiente'
 CHECK(estado IN ('pendiente','aprobada','rechazada','entregada','cancelada')),
 fecha TEXT NOT NULL, decision_fecha TEXT, decidido_por INTEGER REFERENCES usuarios(id),
 motivo TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS solicitud_unica ON solicitudes(estudiante_id,libro_id)
 WHERE estado IN ('pendiente','aprobada');
CREATE TABLE IF NOT EXISTS prestamos (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 solicitud_id INTEGER NOT NULL UNIQUE REFERENCES solicitudes(id),
 estudiante_id INTEGER NOT NULL REFERENCES usuarios(id),
 ejemplar_id INTEGER NOT NULL REFERENCES ejemplares(id),
 fecha TEXT NOT NULL, vence TEXT NOT NULL, devolucion TEXT,
 entregado_por INTEGER NOT NULL REFERENCES usuarios(id),
 recibido_por INTEGER REFERENCES usuarios(id),
 condicion TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ejemplar_prestado_unico ON prestamos(ejemplar_id)
 WHERE devolucion IS NULL;
CREATE TABLE IF NOT EXISTS sesiones (
 token TEXT PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
 vence TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ejemplares_por_libro ON ejemplares(libro_id);
CREATE INDEX IF NOT EXISTS solicitudes_por_estudiante ON solicitudes(estudiante_id);

-- Sprints 3 y 4: seguimiento de sanciones, renovaciones y pérdidas.
CREATE TABLE IF NOT EXISTS sanciones (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 estudiante_id INTEGER NOT NULL REFERENCES usuarios(id),
 motivo TEXT NOT NULL, fecha TEXT NOT NULL, hasta TEXT NOT NULL,
 creada_por INTEGER NOT NULL REFERENCES usuarios(id),
 levantada_en TEXT, levantada_por INTEGER REFERENCES usuarios(id)
);
CREATE INDEX IF NOT EXISTS sanciones_alumno ON sanciones(estudiante_id, hasta);
CREATE TABLE IF NOT EXISTS renovaciones (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 prestamo_id INTEGER NOT NULL REFERENCES prestamos(id),
 fecha TEXT NOT NULL, vence_anterior TEXT NOT NULL, vence_nuevo TEXT NOT NULL,
 responsable_id INTEGER NOT NULL REFERENCES usuarios(id)
);
CREATE INDEX IF NOT EXISTS renovaciones_prestamo ON renovaciones(prestamo_id);
CREATE TABLE IF NOT EXISTS perdidas (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 prestamo_id INTEGER NOT NULL UNIQUE REFERENCES prestamos(id),
 motivo TEXT NOT NULL, fecha TEXT NOT NULL,
 registrada_por INTEGER REFERENCES usuarios(id),
 automatica INTEGER NOT NULL DEFAULT 0,
 resuelta_en TEXT, resuelta_por INTEGER REFERENCES usuarios(id),
 condicion TEXT
);
CREATE TABLE IF NOT EXISTS ajustes (
 clave TEXT PRIMARY KEY, valor TEXT NOT NULL
);
INSERT OR IGNORE INTO ajustes (clave,valor) VALUES ('renovaciones_max','1');
INSERT OR IGNORE INTO ajustes (clave,valor) VALUES ('perdida_auto','0');
INSERT OR IGNORE INTO ajustes (clave,valor) VALUES ('perdida_dias','30');

-- Mejoras acordadas tras la retroalimentación. Historiales inmutables: no se modifican al editar registros actuales.
CREATE TABLE IF NOT EXISTS padron_lotes (
 id INTEGER PRIMARY KEY AUTOINCREMENT, periodo TEXT NOT NULL, hash TEXT NOT NULL, total INTEGER NOT NULL,
 creado_por INTEGER NOT NULL REFERENCES usuarios(id), fecha TEXT NOT NULL,
 UNIQUE(periodo,hash)
);
CREATE TABLE IF NOT EXISTS estudiantes_cambios (
 id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER NOT NULL REFERENCES usuarios(id),
 periodo TEXT, fuente TEXT NOT NULL CHECK(fuente IN ('padron','manual')),
 lote_id INTEGER REFERENCES padron_lotes(id),
 carrera_anterior INTEGER REFERENCES carreras(id), carrera_nueva INTEGER REFERENCES carreras(id),
 ciclo_anterior INTEGER, ciclo_nuevo INTEGER,
 datos_anteriores TEXT, datos_nuevos TEXT, motivo TEXT NOT NULL,
 modificado_por INTEGER NOT NULL REFERENCES usuarios(id), fecha TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS estudiante_cambios_alumno ON estudiantes_cambios(estudiante_id,id DESC);
CREATE TABLE IF NOT EXISTS ejemplares_ubicaciones (
 id INTEGER PRIMARY KEY AUTOINCREMENT,ejemplar_id INTEGER NOT NULL REFERENCES ejemplares(id),
 sala_anterior TEXT,estante_anterior TEXT,fila_anterior TEXT,
 sala_nueva TEXT NOT NULL,estante_nuevo TEXT NOT NULL,fila_nueva TEXT NOT NULL,
 responsable_id INTEGER NOT NULL REFERENCES usuarios(id),fecha TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sanciones_revision (
 id INTEGER PRIMARY KEY AUTOINCREMENT,sancion_id INTEGER NOT NULL REFERENCES sanciones(id),
 accion TEXT NOT NULL,motivo TEXT NOT NULL,responsable_id INTEGER NOT NULL REFERENCES usuarios(id),fecha TEXT NOT NULL
);
