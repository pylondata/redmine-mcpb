---
agent: agent
description: "Pedir revisión: sube la rama, prepara el PR y pasa el ticket a REVIEW"
---
<!-- desk:prompt (generado por flujo-desk; se reemplaza al reinstalar) -->
Prepara la revisión del trabajo de la rama actual.

Sigue la sección «Flujo de trabajo con Desk» de las instrucciones del repo.

1. Saca el número del ticket del nombre de la rama (`<ticket>-...`). Si no lo tiene, pregúntamelo.
2. Revisa los commits de la rama respecto a la principal. Avisa de los que no terminan en `refs #<ticket>` y propón cómo arreglarlo; no reescribas la historia sin permiso.
3. Sube la rama. Prepara el PR con título `[#<ticket>] <resumen>` y descripción con el enlace https://desk.pylondata.es/issues/<ticket>, qué cambia y qué se ha probado. Ábrelo con `gh pr create` si está disponible; si no, dame el texto.
4. Con `update_issue`: estado REVIEW y nota con el enlace al PR.
5. Ejecuta en el terminal `node .github/desk/coste-ia.mjs <ticket>` y enséñame el uso de IA hasta ahora (sesiones, tokens, coste y modelos). En REVIEW no se apunta nada en Desk.
6. Propón la imputación de tiempo según las reglas y pregunta antes de crearla con `log_time`.
