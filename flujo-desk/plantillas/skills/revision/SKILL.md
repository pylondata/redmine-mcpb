---
name: revision
description: "Pide revisión del trabajo de la rama actual: revisa los refs #, sube la rama, abre el PR [#ticket], pasa el ticket de Desk a REVIEW, enseña el uso de IA y propone horas. Úsala cuando: /revision, pedir revisión, abrir PR del ticket, pasar a REVIEW."
disable-model-invocation: true
---
<!-- desk:skill (generado por flujo-desk/instalar-en-repo.mjs; se reemplaza al reinstalar) -->
# Pedir revisión de un ticket de Desk

Sigue la sección «Flujo de trabajo con Desk» de `.github/copilot-instructions.md`.

1. Saca el número del ticket del nombre de la rama (`<ticket>-...`) o de lo que va detrás de `/revision`. Si no lo hay, pregúntamelo.
2. Revisa los commits de la rama respecto a la principal. Avisa de los que no terminan en `refs #<ticket>` y propón cómo arreglarlo; no reescribas la historia sin permiso.
3. Sube la rama y prepara el PR. Si el repo tiene la skill `pull-request`, sigue sus pasos y añade lo de Desk: título `[#<ticket>] <resumen>` y, en la descripción, el enlace https://desk.pylondata.es/issues/<ticket>, qué cambia y qué se ha probado. Ábrelo con `gh pr create` si está disponible; si no, dame el texto.
4. Con `update_issue`: estado REVIEW y nota con el enlace al PR.
5. Ejecuta en el terminal `node .github/desk/coste-ia.mjs <ticket>` y enséñame el uso de IA hasta ahora (sesiones, tokens, coste y modelos). En REVIEW no se apunta nada en Desk.
6. Propón la imputación de tiempo según las reglas y pregunta antes de crearla con `log_time`.
