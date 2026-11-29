> **Documento histórico.** Para las reglas actuales, utilizar `LEEME_ENTREGA.md`: ingreso con ID, importación exclusiva de estudiantes mediante Excel, cambio de estado solo por administrador y máximo inicial de 7 días.

# Correos institucionales — ajuste del piloto (28/10/2026)

Se revisó HU-02 para que los alumnos registren **el correo que efectivamente les asignó la UPAO**.
El formato de prueba es: **inicial del primer nombre + primer apellido + inicial del segundo apellido + número + @upao.edu.pe**.
Los números son asignados, no deben generarse automáticamente. La regla es un patrón propuesto a partir de dos ejemplos, no una verificación oficial del estándar completo de la universidad.

## Cuentas ficticias de demostración

| Rol | Correo de demostración | Clave de demostración |
|---|---|---|
| Administrador | crojass901@upao.edu.pe | 12345678 |
| Bibliotecario | ltorresv902@upao.edu.pe | 12345678 |
| Estudiante | fmedinar903@upao.edu.pe | 12345678 |
| Segunda estudiante | vcastrol904@upao.edu.pe | 12345678 |

**Son usuarios ficticios para mostrar el formato; no afirmamos que esos buzones pertenezcan a personas matriculadas.** No están asociados a cuentas de correo real de la UPAO.

## Abrir la versión nueva

En la carpeta `Biblioteca_UPAO_4_Sprints`:

```powershell
$env:Path = "$env:USERPROFILE\node-portable\node-v24.21.0-win-x64;$env:Path"
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd start
```

Si traes tu base anterior, respalda antes de copiar `data/biblioteca.sqlite` y los archivos -wal/-shm con el servidor anterior apagado. La migración limitada de correos demo se realiza al iniciar. No elimina estudiantes reales ni modifica contraseñas.

En Jira para HU-02 adjunta una captura del formulario con el ejemplo, otra del mensaje de rechazo por un correo que no corresponda a los apellidos, y otra con el registro válido. Incluye el resultado de `npm.cmd test`.

## Ayuda en el formulario
Cuando el personal escribe nombre y ambos apellidos, el formulario muestra el **prefijo esperado** (por ejemplo, `kmedinar`). No agrega un número arbitrario ni crea cuentas universitarias: el correo completo se introduce manualmente y el servidor comprueba su estructura y que no esté duplicado. La verificación institucional de titularidad requeriría una integración autorizada.
