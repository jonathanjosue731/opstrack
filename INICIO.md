# OPS-001 · Preparar y comprobar el entorno

**Solicitud del jefe de mantenimiento.** Cada turno debe poder consultar las fallas pendientes y saber cómo se resolvieron las anteriores, incluso después de reiniciar el servicio.

## 1. Ejecuta la aplicación

Extrae el ZIP. En la carpeta que contiene package.json abre PowerShell o la terminal de VS Code. Usa Node.js 24.x actualizado (desde 24.12) y Git. Puedes conseguirlos en https://nodejs.org/ y https://git-scm.com/. Para este primer ejercicio basta con Node.

    node --version
    npm test
    npm start

Si tu PowerShell bloquea npm.ps1, usa npm.cmd test y npm.cmd start. Si aparece EADDRINUSE hay otro proceso usando el puerto 3000. Detén la instancia anterior antes de continuar.

## 2. Verifica el cambio de turno

1. Abre http://127.0.0.1:3000 y comprueba que hay tres incidencias de ejemplo.
2. Registra «Sin señal de velocidad» en el winche de proa con prioridad alta. Anota el ID.
3. Detén el proceso con Ctrl+C, ejecuta npm start de nuevo y recarga la página. Busca el mismo ID.
4. Cierra el ticket. Intenta primero una nota de dos letras y luego «Se corrigió el registro del simulador». Comprueba el filtro Cerradas.
5. Consulta http://127.0.0.1:3000/health y anota la versión en una segunda terminal con PowerShell.

    Invoke-RestMethod http://127.0.0.1:3000/health

Los datos persisten en data/ops.db. El indicador de salud comprueba lectura de la tabla. No garantiza que se puedan escribir cambios.

## 3. Compara con Docker

Si tienes Docker Desktop con contenedores Linux, detén Node antes de usar el mismo puerto.

    docker compose up --build --wait
    docker compose ps
    docker compose logs web

Crea una incidencia en el contenedor. Ejecuta docker compose down y luego docker compose up --wait. La incidencia debe seguir disponible porque el volumen tickets sobrevive al reemplazo del contenedor. Evita la opción -v si quieres conservarlo. Docker y Node local tienen almacenes separados.

## 4. Crea tu historial

Desde la carpeta extraída, verifica que no tengas datos privados. Crea un repositorio vacío en GitHub llamado opstrack. Reemplaza TU_USUARIO por tu cuenta.

    git init -b main
    git add .
    git status
    git commit -m "chore: import OpsTrack starter and CI workflow"
    git remote add origin https://github.com/TU_USUARIO/opstrack.git
    git push -u origin main

Revisa la ejecución en Actions. Guarda en docs/OPS-001.md las versiones utilizadas, el resultado real, un problema encontrado y cómo lo resolviste. Identifica la base como generada con asistencia de IA y separa tus cambios. Evita publicar datos de clientes o credenciales.

## OPS-002 · Tu primer pull request

Crea un issue en GitHub. El supervisor solicita impedir que se cierren incidencias con explicaciones de menos de 12 caracteres. La descripción inicial debe seguir aceptando cinco.

    git switch -c feat/resolution-length

En test.ts agrega una prueba que envíe una resolución de 11 caracteres y espere HTTP 400. Usa un ticket propio para esa prueba o ejecútala antes del cierre válido. Ejecuta npm test y explica el fallo. Modifica la validación de server.ts y el mensaje de error. Agrega el caso válido de 12 caracteres y verifica que una descripción de cinco siga funcionando.

    npm test
    git add server.ts test.ts docs/OPS-001.md
    git commit -m "feat: require a detailed incident resolution"
    git push -u origin feat/resolution-length

Abre un pull request hacia main, vincula el issue, describe el riesgo y adjunta evidencia de las pruebas. Revisa los cambios y el resultado de Actions antes de integrar. Si trabajas solo, documenta tu propia revisión.

**Pregunta de entrevista**. Si el proceso sigue vivo pero no puede leer la base, ¿debería recibir tráfico? Explica cómo separarías las comprobaciones de vida y disponibilidad.
