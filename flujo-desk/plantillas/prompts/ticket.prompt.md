---
agent: agent
description: "Crear un ticket en Desk sin empezarlo"
---
<!-- desk:prompt (generado por flujo-desk; se reemplaza al reinstalar) -->
Crea un ticket en Desk para esto: ${input:que:Qué hay que hacer, para qué cliente y si viene de un ticket de Support}

Sigue la sección «Flujo de trabajo con Desk» de las instrucciones del repo. Proyecto por defecto: {{PROYECTO}} (id {{ID}}).

1. Tipo: Bug si algo que funcionaba falla; Feature si es nuevo o un cambio.
2. Asunto: empieza por el resultado, en menos de 80 caracteres.
3. Descripción: contexto (archivo, pantalla, error), criterios de aceptación en lista y origen.
4. Campos: `Order id` "0" y `Cliente` solo si es para un cliente, con el valor exacto de la lista. Si hay dudas, mira `get_project_options` o pregunta.
5. Si viene de un ticket de Support:
   - léelo con `get_issue` y copia su Cliente;
   - crea el nuevo con `parent_issue_id` igual al de Support. Si Desk rechaza el padre, créalo sin él y relaciónalos con `redmine_request` POST `/issues/<nuevo>/relations.json` y `{"relation": {"issue_to_id": <support>, "relation_type": "blocks"}}`;
   - pon el de Support en BLOCKED con una nota privada (`private_notes: true`): «Pasa a desarrollo en #<nuevo>».
6. Enséñame el ticket antes de crearlo con `create_issue` y espera a que diga que sí. No lo empieces.
