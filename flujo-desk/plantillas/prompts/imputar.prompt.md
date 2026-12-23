---
agent: agent
description: "Imputar tiempo a un ticket de Desk"
---
<!-- desk:prompt (generado por flujo-desk; se reemplaza al reinstalar) -->
Imputa tiempo: ${input:horas:Horas y actividad (vacío para que calcules la propuesta)}

Sigue la sección «Flujo de trabajo con Desk» de las instrucciones del repo.

1. Saca el ticket de la rama actual o pregúntamelo.
2. Si no me has dado las horas, calcula la propuesta como dicen las reglas, con la nota «Inicio de trabajo», `list_time_entries` del ticket y las horas de los commits, y enséñame el cálculo.
3. Si la actividad no está clara, pregúntala: Development, Design, Soporte, Revisión de código, Despliegue/Infra, Documentación o Reunión.
4. Crea la imputación con `log_time` y un comentario de una línea sobre lo hecho.
5. Si te lo pido, apunta también el uso de IA del ticket como dice la regla «Uso de IA».
