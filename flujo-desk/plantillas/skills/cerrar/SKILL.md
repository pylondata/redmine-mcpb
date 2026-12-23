---
name: cerrar
description: "Cierra un ticket de Desk después de fusionar su PR: DONE con nota de cierre, uso de IA, horas y aviso en el ticket de Support. Úsala cuando: /cerrar, cerrar ticket, PR fusionado, pasar a DONE."
disable-model-invocation: true
---
<!-- desk:skill (generado por flujo-desk/instalar-en-repo.mjs; se reemplaza al reinstalar) -->
# Cerrar un ticket de Desk

Sigue la sección «Flujo de trabajo con Desk» de `.github/copilot-instructions.md`.

1. Saca el ticket de lo que va detrás de `/cerrar` o del nombre de la rama.
2. Comprueba que el PR está fusionado, con `gh pr view` o preguntándome. Si no lo está, para y dímelo.
3. Con `update_issue`: estado DONE y una nota con el resumen del cambio para alguien que no lo ha visto, el enlace al PR y la fecha o versión de despliegue si la sé (pregúntamela).
4. Apunta el uso de IA del ticket como dice la regla «Uso de IA»: ejecuta `node .github/desk/coste-ia.mjs <ticket> --json`, enséñame el resumen y, cuando te diga que sí, escríbelo en Desk.
5. Propón la imputación final y pregunta antes de crearla con `log_time`.
6. Si el ticket tiene padre o relación con un ticket del proyecto Support, añade en ese ticket una nota para Atención al cliente con la solución explicada sin tecnicismos (privada si lo creó el cliente por correo), y propón pasarlo de BLOCKED a TODO.
