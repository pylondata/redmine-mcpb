---
agent: agent
description: "Empezar a trabajar en un ticket de Desk: DOING, asignado a mí y rama creada"
---
<!-- desk:prompt (generado por flujo-desk; se reemplaza al reinstalar) -->
Empieza a trabajar en este ticket de Desk: ${input:ticket:Número del ticket o qué vas a hacer}

Sigue la sección «Flujo de trabajo con Desk» de las instrucciones del repo. Proyecto de Desk: {{PROYECTO}} (id {{ID}}).

1. Si es un número, lee el ticket con `get_issue`. Comprueba que es del proyecto {{PROYECTO}} o que está relacionado con él; si no, pregunta.
2. Si es una descripción, busca con `list_issues` tickets abiertos del proyecto {{ID}} asignados a mí que encajen. Si hay alguno, pregunta si es ese. Si no, prepara uno como en `/ticket`, enséñamelo y créalo cuando te diga que sí.
3. Con `update_issue`: estado DOING, assignee `me`, start_date hoy y nota «Inicio de trabajo».
4. Comprueba que el árbol de trabajo está limpio. Actualiza la rama principal y crea la rama `<ticket>-<descripcion-corta>` (minúsculas, guiones, máximo 5 palabras).
5. Termina resumiendo el ticket en tres líneas: qué hay que conseguir, criterios de aceptación y cliente si lo hay.
