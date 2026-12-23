---
name: ticket
description: "Crea un ticket en Desk sin empezarlo, también como subtarea de un ticket de Support que necesita desarrollo. Úsala cuando: /ticket, crear ticket, apuntar en Desk, abrir incidencia, pasar a desarrollo el #N de Support."
disable-model-invocation: true
---
<!-- desk:skill (generado por flujo-desk/instalar-en-repo.mjs; se reemplaza al reinstalar) -->
# Crear un ticket en Desk

Sigue la sección «Flujo de trabajo con Desk» de `.github/copilot-instructions.md`. Proyecto por defecto: {{PROYECTO}} (id {{ID}}).

Lo que va detrás de `/ticket` dice qué hay que hacer, para qué cliente y si viene de un ticket de Support. Si falta lo esencial, pregunta.

1. Tipo: Bug si algo que funcionaba falla; Feature si es nuevo o un cambio.
2. Asunto: empieza por el resultado, en menos de 80 caracteres.
3. Descripción: contexto (archivo, pantalla, error), criterios de aceptación en lista y origen.
4. Campos: `Order id` "0" y `Cliente` solo si es para un cliente, con el valor exacto de la lista. Si hay dudas, mira `get_project_options` o pregunta.
5. Si viene de un ticket de Support:
   - léelo con `get_issue` y copia su Cliente;
   - crea el nuevo con `parent_issue_id` igual al de Support. Si Desk rechaza el padre, créalo sin él y relaciónalos con `redmine_request` POST `/issues/<nuevo>/relations.json` y `{"relation": {"issue_to_id": <support>, "relation_type": "blocks"}}`;
   - pon el de Support en BLOCKED con una nota «Pasa a desarrollo en #<nuevo>», privada (`private_notes: true`) si el ticket lo creó el cliente por correo.
6. Enséñame el ticket antes de crearlo con `create_issue` y espera a que diga que sí. No lo empieces.
