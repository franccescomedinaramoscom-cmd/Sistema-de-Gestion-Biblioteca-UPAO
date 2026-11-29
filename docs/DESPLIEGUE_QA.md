# Despliegue automático QA (configuración pendiente)

El pipeline existente conserva el smoke test aislado. El nuevo job `desplegar-qa` es optativo y solo se ejecuta en push a main tras aprobar ambos jobs. No se ha aprovisionado ni validado un servidor remoto. Usar solo datos ficticios, red privada/VPN o acceso restringido; no exponer cuentas demo a Internet. Activar en un único repositorio por servidor, preferentemente aplicación integral, para no mezclar esquemas de incrementos.

## Preparar un servidor Linux de QA
- Usuario dedicado sin privilegios root, Node 24.15.0 en PATH, npm, curl, sqlite3, systemd de usuario y flock. Habilitar persistencia del servicio de usuario (`loginctl enable-linger` por administrador autorizado). Configurar SSH con llave exclusiva y huella del servidor verificada fuera de banda.
- Crear `~/.config/systemd/user/biblioteca-qa.service`:

```ini
[Unit]
Description=Biblioteca UPAO QA
[Service]
WorkingDirectory=%h/biblioteca-qa/current
Environment=DB_PATH=%h/biblioteca-qa/data/biblioteca.sqlite
Environment=PORT=3000
ExecStart=/usr/bin/node server/index.js
Restart=on-failure
[Install]
WantedBy=default.target
```

Ajustar ExecStart a la ruta absoluta real de Node 24.15.0. `systemctl --user daemon-reload`; `systemctl --user enable biblioteca-qa.service`. El puerto queda en localhost. Para la exposición, acceder por túnel SSH autorizado `ssh -L 3000:127.0.0.1:3000 usuario@servidor` y abrir http://localhost:3000. No se requiere abrir el puerto a Internet. Si se utiliza proxy HTTPS privado, configurar `COOKIE_SECURE=1`, HTTPS y control de acceso.

## GitHub
En Settings > Secrets and variables > Actions, registrar `QA_HOST`, `QA_USER`, `QA_SSH_KEY`, `QA_KNOWN_HOSTS` (clave host SSH fijada). Crear variable `DEPLOY_ENABLED=true` solo al tener servidor. Nunca incluir secretos en código. Proteger main y controlar permisos de colaboradores.

## Validación
Ejecutar pipeline con cambio pequeño; job debe mostrar `DESPLIEGUE QA OK` y `/api/version` debe devolver el SHA del commit. Comprobar además cambio funcional en navegador y conservación de registros. Introducir una prueba que falle en rama de QA y verificar que no se despliega (no falsear pruebas). El script conserva datos fuera de releases, hace respaldo SQLite y revierte enlace de aplicación si falla la verificación; una restauración de datos requiere revisión manual. No se afirma despliegue productivo.
