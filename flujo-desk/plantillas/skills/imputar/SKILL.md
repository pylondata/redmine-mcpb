---
name: imputar
description: "Imputa tiempo a un ticket de Desk, con las horas que le digas o calculando una propuesta a partir de la nota de inicio y los commits. Úsala cuando: /imputar, imputar horas, apuntar tiempo, log time."
disable-model-invocation: true
---
<!-- desk:skill (generado por flujo-desk/instalar-en-repo.mjs; se reemplaza al reinstalar) -->
# Imputar tiempo en Desk

Sigue la sección «Flujo de trabajo con Desk» de `.github/copilot-instructions.md`.

Lo que va detrás de `/imputar` puede traer las horas, la actividad y el ticket.

1. Saca el ticket de la rama actual o pregúntamelo.
2. Si no me has dado las horas, calcula la propuesta como dicen las reglas, con la nota «Inicio de trabajo», `list_time_entries` del ticket y las horas de los commits, y enséñame el cálculo.
3. Si la actividad no está clara, pregúntala: Development, Design, Soporte, Revisión de código, Despliegue/Infra, Documentación o Reunión.
4. Crea la imputación con `log_time` y un comentario de una línea sobre lo hecho.
5. Si te lo pido, apunta también el uso de IA del ticket como dice la regla «Uso de IA».
