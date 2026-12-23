---
agent: agent
description: "Cerrar un ticket de Desk después de fusionar el PR"
---
<!-- desk:prompt (generado por flujo-desk; se reemplaza al reinstalar) -->
Cierra el ticket de este trabajo: ${input:ticket:Número del ticket (vacío = el de la rama actual)}

Sigue la sección «Flujo de trabajo con Desk» de las instrucciones del repo.

1. Saca el ticket del nombre de la rama o del número que te he dado.
2. Comprueba que el PR está fusionado, con `gh pr view` o preguntándome. Si no lo está, para y dímelo.
3. Con `update_issue`: estado DONE y una nota con el resumen del cambio para alguien que no lo ha visto, el enlace al PR y la fecha o versión de despliegue si la sé (pregúntamela).
4. Apunta el uso de IA del ticket como dice la regla «Uso de IA»: ejecuta `node .github/desk/coste-ia.mjs <ticket> --json`, enséñame el resumen y, cuando te diga que sí, escríbelo en Desk.
5. Propón la imputación final y pregunta antes de crearla con `log_time`.
6. Si el ticket tiene padre o relación con un ticket del proyecto Support, añade en ese ticket una nota privada para Atención al cliente con la solución explicada sin tecnicismos, y propón pasarlo de BLOCKED a TODO.
