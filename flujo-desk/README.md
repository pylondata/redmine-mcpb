# Flujo de trabajo con Desk en VS Code

Con esto, GitHub Copilot puede trabajar con Desk desde VS Code:
- crea tickets;
- los mueve a DOING, REVIEW y DONE;
- prepara la rama y el PR;
- propone las horas.

Sigue la metodología de 2027. Son dos piezas:

1. **El servidor MCP `desk` en tu VS Code.** Se hace una vez por persona, con tu propia clave.
2. **Las instrucciones y las skills en cada repo.** Se hace una vez por repo y se sube a GitHub para todo el equipo.

Desk solo responde desde las IPs autorizadas de la oficina.

## 1. Configurar VS Code (cada persona, unos 5 minutos)

Requisitos: Node.js 20.11 o posterior (`node -v`) y git.

```bash
cd ~/Repositorios
git clone https://github.com/pylondata/redmine-mcpb.git   # si aún no lo tienes
cd redmine-mcpb
node flujo-desk/configurar-vscode.mjs
```

El script:
- construye el servidor;
- añade la entrada `desk` a tu `mcp.json` de usuario de VS Code, con copia de seguridad.

No escribe tu clave en ningún archivo: VS Code te la pide la primera vez y la guarda cifrada. La clave está en Desk → Mi cuenta → Clave de acceso a la API → Mostrar.

Después, en VS Code:
1. Abre el chat de Copilot en modo **Agent** y comprueba en **Herramientas** que aparece `desk`.
2. Prueba: «¿Qué tickets tengo asignados en Desk?».

Opciones del script:
- `--comprobar`: enseña lo que haría sin cambiar nada.
- `--forzar`: sustituye un servidor `desk` anterior, por ejemplo el de `@onozaty/redmine-mcp-server`.
- `--insiders`: para VS Code Insiders.

Si cambias de versión de Node con nvm, vuelve a ejecutarlo con `--forzar`.

**Actualizar el servidor:** desde la carpeta `redmine-mcpb`, ejecuta `git pull && npm ci --ignore-scripts && npm run build` y reinicia el servidor en VS Code.

## 2. Instalar el flujo en un repo (una vez por repo)

```bash
cd ~/Repositorios/redmine-mcpb
node flujo-desk/instalar-en-repo.mjs --comprobar ../monitoring-control ../marketplace2   # ver qué cambia
node flujo-desk/instalar-en-repo.mjs ../monitoring-control ../marketplace2
```

Para cada repo:
- Reconoce el proyecto de Desk por el nombre del remoto `origin`, según `proyectos.tsv`. Si el repo no está en la lista, añádelo o usa `--proyecto=<id>`.
- Añade o actualiza la sección «Flujo de trabajo con Desk» en `.github/copilot-instructions.md`. Va entre marcas `desk:inicio` y `desk:fin`, sin tocar el resto del archivo.
- Crea las skills de agente `.github/skills/{empezar,ticket,revision,cerrar,imputar}/SKILL.md`, que se lanzan con `/empezar`, `/revision`… en el chat de Copilot. Solo se usan cuando las pides (`disable-model-invocation: true`). No pisa una skill con el mismo nombre que no haya generado él.
- Borra los prompts `.github/prompts/*.prompt.md` que generaron versiones anteriores; los demás prompts no los toca.
- Copia `coste-ia.mjs` a `.github/desk/coste-ia.mjs`, para medir el uso de IA de cada ticket.
- Añade una línea en `AGENTS.md` o `CLAUDE.md`, si existen.

No hace commit: revisa el diff y súbelo con el comando que te propone, con el mensaje `docs: flujo de trabajo con Desk refs #0`.

Para cambiar las reglas, edita `plantillas/` en este repo y vuelve a ejecutar el script en cada repo: reemplaza la sección y las skills que generó antes.

## Uso diario en VS Code (chat de Copilot, modo Agent)

| Comando | Qué hace |
|---|---|
| `/empezar 1523` o `/empezar arreglar el filtro de fechas` | Ticket a DOING, asignado a ti, y rama `1523-...` |
| `/ticket ...` | Crea un ticket sin empezarlo; si viene de Support, lo enlaza y bloquea el de Support |
| `/revision` | Revisa los `refs #`, sube la rama, prepara el PR, pasa a REVIEW, enseña el uso de IA y propone horas |
| `/cerrar` | Tras fusionar: DONE con nota de cierre, uso de IA, horas y aviso en el ticket de Support |
| `/imputar` | Imputa horas al ticket de la rama |

## Uso de IA por ticket

`coste-ia.mjs` lee las sesiones de agente de Copilot guardadas en `~/.copilot/session-state` de cada ordenador y suma lo que se gastó en el ticket. Cada sesión se parte en turnos (de un mensaje de la persona al siguiente) y un turno cuenta para el ticket cuando algo en él lo señala: `refs #<ticket>`, el enlace o una llamada a Desk de ese ticket, `/empezar <ticket>` u otro comando del flujo, la rama `<ticket>-…` o, una vez conocidos, su PR o su worktree. Un turno que señala varios tickets se reparte a partes iguales, y los turnos que no señalan ninguno no cuentan: una sesión que se usa durante semanas solo carga al ticket sus turnos. Da tokens (entrada, caché leída, caché escrita y salida), créditos de Copilot, su coste a tarifa en USD (1 crédito = 0,01 USD) y los modelos. Solo lee; no envía nada.

```bash
node .github/desk/coste-ia.mjs 1523          # resumen
node .github/desk/coste-ia.mjs 1523 --json   # para el agente
```

`/cerrar` lo ejecuta y apunta el resultado en el ticket: una nota privada «Uso de IA (persona, Copilot)» y, si existen en Desk, los campos `Coste IA (USD)` (decimal), `Tokens IA` (entero) y `Modelos IA` (texto). Esos campos los crea un administrador de Desk en Administración › Campos personalizados › Peticiones, para todos los proyectos y tipos, sin obligatorio. No mide el uso de Claude en el chat.

