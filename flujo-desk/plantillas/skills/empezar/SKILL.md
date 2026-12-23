---
name: empezar
description: "Empieza a trabajar en un ticket de Desk: lo pasa a DOING, te lo asigna y crea la rama <ticket>-... Recibe el número del ticket o una descripción de lo que vas a hacer. Úsala cuando: /empezar, empezar ticket, empezar a trabajar en #N, coger un ticket."
disable-model-invocation: true
---
<!-- desk:skill (generado por flujo-desk/instalar-en-repo.mjs; se reemplaza al reinstalar) -->
# Empezar un ticket de Desk

Sigue la sección «Flujo de trabajo con Desk» de `.github/copilot-instructions.md`. Proyecto de Desk de este repo: {{PROYECTO}} (id {{ID}}).

Lo que va detrás de `/empezar` es un número de ticket o una descripción. Si no hay nada, pregunta.

1. Si es un número, lee el ticket con `get_issue`. Comprueba que es del proyecto {{PROYECTO}} o que está relacionado con él; si no, pregunta.
2. Si es una descripción, busca con `list_issues` tickets abiertos del proyecto {{ID}} asignados a mí que encajen. Si hay alguno, pregunta si es ese. Si no, prepara uno como en la skill `ticket`, enséñamelo y créalo cuando te diga que sí.
3. Con `update_issue`: estado DOING, assignee `me`, start_date hoy y nota «Inicio de trabajo».
4. Comprueba que el árbol de trabajo está limpio. Actualiza la rama principal y crea la rama `<ticket>-<descripcion-corta>` (minúsculas, guiones, máximo 5 palabras).
5. Termina resumiendo el ticket en tres líneas: qué hay que conseguir, criterios de aceptación y cliente si lo hay.
