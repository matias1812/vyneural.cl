# Identidad y evolución de Vyneural
Directriz de Matías, 28 de diciembre de 2026: «que no pierdas la identidad de la web» y seguir mejorando la medición, adquisición, experiencia y seguridad de forma incremental.

## Identidad que se conserva
- Vyneural.cl es una experiencia de audio binaural, no un panel empresarial ni una plataforma genérica. La reproducción, el generador de frecuencias, los ambientes, el campo de ondas, la cimática y las visualizaciones son sus protagonistas.
- Mantener logotipo original, lenguaje de frecuencias y ondas, estética oscura, tipografía y diseño actuales. Colores base de `src/style.css`: fondo #0b0d1a, texto #eef0ff, secundario #9aa0c3, acento #a78bfa y gradiente con índigo #6366f1. Reutilizar las variables y componentes del proyecto, no sustituirlos por una plantilla ni cambiar logo, colores o tono sin decisión explícita.
- Panel admin es una herramienta interna de la misma identidad (indicadores, fondos/ondas discretos en la misma paleta, no un rediseño del producto público). WebGL es ligero y decorativo cuando no expresa datos reales; respeta movimiento reducido, contexto perdido, visibilidad y fallback. No sacrificar lectura ni batería.
- El uso sin cuenta conserva reproducción y preferencias locales. Mostrar invitaciones de registro donde aportan valor, sin ventanas automáticas, bloqueo, presión, falsas urgencias ni promesas de sincronización de datos históricos inexistentes. Consentimiento opcional con alternativas reales.
- Cada ajuste de crecimiento respeta lo que el producto ofrece realmente, separando planes de pago, marketing y estadísticas. No añadir tracking de rechazo ni recogida de credenciales, huellas, texto privado, URL completas ni geolocalización precisa.

## Método de trabajo y pruebas
1. Baseline reproducible y copia aislada, una mejora medible a la vez. No cambiar más archivos de los necesarios.
2. Mantener los controles de reproducción, sesiones, visuales, autenticación/2FA, ayuda, preferencias, pagos y panel operativo. No cambiar un motor físico, licencia o ruta de compra para arreglar la interfaz.
3. Pruebas desktop y móvil, accesibilidad y estados vacíos, datos de prueba claramente etiquetados. Validar API + frontend, navegador sin sesión/con sesión, consentimiento aceptado/rechazado, pérdida de WebGL y compatibilidad con API antigua.
4. No declarar listas funciones ni capturas sin verificar resultados. No escribir datos sintéticos en producción. Confirmar estado de cada despliegue y mantener el punto de recuperación.
5. Priorizar resultados observables: integridad de reproducción/telemetría, onboarding, primera escucha, retención, registro y activación; después fuentes agregadas y rendimiento. Distinguir registros reales de señales consentidas, mostrar cero o «sin datos» según corresponda y no atribuir causalidad cuando no hay vínculo autorizado.
