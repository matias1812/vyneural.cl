# Embudo Vyneural — 29 diciembre 2026

## Objetivo
Convertir el interés inicial en escucha voluntaria y después en una decisión informada sobre Premium. No obligar a crear una cuenta, no adelantar la compra a la primera escucha, no afirmar efectos médicos ni fabricar urgencia, descuentos, reseñas o tasas.

| Etapa | Qué recibe el usuario | Acción principal | Señales existentes |
|---|---|---|---|
| TOFU — descubrimiento | Reels de frecuencias/respiración, páginas de búsqueda de sueño, estudio y meditación | Probar sin cuenta; guía rápida opcional | Visitantes medidos, sin cuenta, enlaces reproducidos |
| MOFU — uso y confianza | Guía de escucha y respiración, repetir última sesión, compartir, favoritos y cuenta gratuita si aporta valor | Probar, repetir, guardar próximos favoritos | Oyentes medidos, identidades que repiten, altas reales |
| BOFU — decisión | Comparación gratuita/Premium, planes con precio vigente, condiciones de renovación y soporte | Elegir plan con decisión explícita | Identidades que ven Premium, que inician pago y compradores reales |

La nueva tarjeta de administración agrupa las señales y enlaza a las secciones detalladas. Las señales son agregados independientes, no una secuencia de personas ni un embudo de conversión atribuible. Se conservan métricas de cohortes maduras por separado. Sin estadísticas aceptadas no se registran nuevos eventos; no se agregan píxeles, cookies o datos de salud. Altas y pagos siguen siendo registros comerciales, independientes del consentimiento estadístico.

## Activación orgánica sin coste (propuesta, no publicación automática)
1. TOFU: Reel de respiraciones guiadas y de nuevas frecuencias. CTA a la portada o a /como-usar. Mostrar una experiencia real, sin prometer efectos clínicos.
2. MOFU: Reel «Tu momento, a tu manera». CTA a probar y repetir, guías de /dormir, /meditar y /estudiar. Una invitación voluntaria a guardar favoritos después de escuchar.
3. BOFU: Reel de actualización. CTA a /premium para comparar lo incluido; no enviar a checkout directo. Precio y cupones siempre según datos vigentes del sistema, sin falsa escasez.

Comparar reels al mismo número de horas desde publicación con alcance, guardados y compartidos; mirar separadamente escucha consentida, retorno y compras. Con poco tráfico no declarar ganador ni dividir contadores independientes. No se envían campañas Brevo, ni se cambia su configuración o consentimiento; revisar permiso confirmado y autorización de Matías antes de cualquier envío.

## Alcance técnico
Solo frontend web; copia aislada de a7a3ab0. No cambios de backend, pagos, precios, Android, audio, catálogo, consentimiento ni SDK de medición. Las rutas de sueño/estudio/meditación conservan deep links de presets (preseleccionados, pausados), con guía opcional. La portada mantiene identidad y editor, con CTA gratuito y guía; Premium conserva comparador dinámico y retorno gratuito. En la web, las ofertas integradas de portada/resumen esperan al menos una sesión previa de 30 segundos de audio efectivo registrada en el historial local existente. No se crea un identificador nuevo; el permiso estadístico sigue controlando cualquier envío. La navegación Premium y las acciones explícitas de acceso Premium permanecen disponibles desde el inicio; el onboarding gratuito no se bloquea. El comportamiento nativo se conserva. Las traducciones ES/EN se amplían con claves estáticas. Pruebas sintéticas, sin escrituras a producción.

Revisión 2: se elimina el modal automático de bienvenida **solo en web/PWA**. La tarjeta compacta de portada muestra el precio mensual vigente con su período real, invita a comparar planes y no interrumpe la sesión. El modal nativo y las barreras explícitas de Premium se conservan. Se desconecta el observador anterior al repintar para evitar duplicados simultáneos. La atribución por campaña queda pendiente; no se incorporan identificadores nuevos.

Revisión visual: el botón de acceso de Rutina y el selector ES/EN presentaban etiquetas sin caja de texto en el mismo Chromium tanto en a7a3ab0 como en el candidato (defecto preexistente observado; no causado por el embudo). El CTA de Rutina usa ahora el estilo explícito de botones principales, con 44 px de altura mínima; el selector hereda la tipografía del sitio y conserva su tamaño/aria. Se refuerzan las pruebas de texto visible y apertura del inicio de sesión.

### Comprobación final de la revisión 3
- Mismo Chromium, misma página y datos ficticios: el baseline a7a3ab0 mostraba CTA de Rutina de 4×4 px y etiquetas ES/EN sin caja de texto; el candidato muestra CTA 212×44 px con texto de 172×19 px y selector ES/EN legible en la captura de 390 px.
- Compilación Vite, 164 diagnósticos y 17 scripts Node de scripts/ en verde. Recorrido de idioma completo en español/inglés, cambio durante escucha, Rutina y modal de sesión, planes sin alteración de precios, perfil y WebView simulada.
- Recorrido web real >30 s y recarga: aparece tarjeta de precio sin abrir modal, flujo ES escritorio/EN móvil, sin escrituras con consentimiento rechazado. Ocho casos de precio (incluido modal nativo simulado), panel admin y seis casos de viaje Premium con respuestas simuladas.
- El código de pagos/backend/Android no se modificó. La versión nativa física, ingresos reales y mejora cuantitativa de conversión no se afirman. Producción y origin/main se conservan en a7a3ab0 hasta aprobación explícita.

- Registro/2FA simulados y medición (aceptado/rechazado/legacy), invitaciones con consentimiento, deduplicación y sesión real de 34 s completaron la séptima prueba de navegador. 7/7 scripts browser pasaron.
