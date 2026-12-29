# Especiales Premium — ampliación basada en demanda, 29/12/2026

## Alcance

Cuatro presets originales, sin reutilizar grabaciones, melodías ni identidad de los enlaces consultados. Cada base es la frecuencia del oído izquierdo en la familia Estándar; la derecha es la base más el batido. Otras familias de afinación conservan su comportamiento previo y pueden cambiar la base efectiva. No son tonos binaurales puros de 111/174/285/432 Hz de diferencia: son portadoras audibles con diferencias pequeñas.

| Prioridad de producto | ID | Izquierda / derecha (Hz) | Diferencia | Señal pública de interés (vistas acumuladas, no volumen de búsqueda) |
|---|---|---:|---:|---|
| 1 | especial-432 | 432 / 434 | 2 Hz | [432 Hz para dormir, en español](https://www.youtube.com/watch?v=28zfntX-RvI), ~3,86 M vistas |
| 2 | especial-111 | 111 / 115 | 4 Hz | [111 Hz meditación](https://www.youtube.com/watch?v=l_RteEP_pOI), ~10,54 M |
| 3 | especial-174 | 174 / 177 | 3 Hz | [174 Hz sesión sonora](https://www.youtube.com/watch?v=MK9PMr71ty4), ~3,00 M |
| 4 | especial-285 | 285 / 295 | 10 Hz | [285 Hz sesión sonora](https://www.youtube.com/watch?v=cVReJPYjGnk), ~2,55 M |

Cifras públicas de los resultados consultados el 29 de diciembre de 2026. Los videos se publicaron en años anteriores; sus vistas son acumuladas e incluyen tráfico mundial y distintos factores de recomendación. No es un ranking de búsquedas chilenas, ni garantía de demanda de pago. Se prioriza 432 por señal directa en español; 111/174/285 aportan variedad real al catálogo. Las diferencias binaurales elegidas son decisiones de diseño del preset, no valores clínicamente validados.

## No duplicar el catálogo existente

- 417, 528 y 963 Hz ya son Premium. Interés observado: [417 Hz, ~71,66 M](https://www.youtube.com/watch?v=8sYK7lm3UKg), [528 Hz, ~46,43 M](https://www.youtube.com/watch?v=1MPRbX7ACh8), [963 Hz, ~5,72 M](https://www.youtube.com/watch?v=hDniHSg1638). Conservar sus IDs, base, beat, colores y permisos. La descripción y el HUD separan ahora intención de uso de hipótesis no establecida.
- 40 Hz de diferencia ya existe en **Aprendizaje** (280/320 Hz). [Video temático, ~51,16 M](https://www.youtube.com/watch?v=1_G60OdEzXs). Se hace explícito el valor y se elimina la afirmación de mejora cognitiva de su ficha, conservándolo libre. No vender la misma combinación como novedad Premium.
- El selector 432 Hz · Estándar representa la afinación de referencia, no una portadora fija común a todos los perfiles. El nuevo 432 Hz tiene base propia 432. La interfaz de estado muestra el valor efectivo si se cambia de familia.
- Ruido marrón: [24,77 M](https://www.youtube.com/watch?v=TKHjJnEaVrQ) para descanso; [19,54 M](https://www.youtube.com/watch?v=RfocDdUn9tI) para descanso/estudio. El mezclador ya usa ruido marrón internamente en capas de río, océano y fuego, pero no ofrece una capa de ruido marrón puro. Para ofrecerla habría que extender motor web, puente/Android, almacenamiento y snapshots; queda como propuesta posterior, no fingir que es una frecuencia ni un control ya implementado.

## Evidencia científica y copy

- [Ingendoh, Posny, Heine (2023), revisión sistemática, DOI 10.1371/journal.pone.0286023](https://pubmed.ncbi.nlm.nih.gov/37205669/): resultados de sincronización de actividad eléctrica cerebral inconclusos — 5 estudios compatibles, 8 contradictorios, 1 mixto. No extrapolar del nombre de una banda a un efecto psicológico.
- [Leistiko et al. (2023), DOI 10.1007/s12144-023-04681-3](https://pubmed.ncbi.nlm.nih.gov/37359672/): no encontró mejora de atención o ansiedad con binaural 40 Hz en 58 participantes sanos.
- El interés público no demuestra reparación celular ni ADN, tratamiento de dolor, activación pineal, sanación, mejora de memoria o sueño, ni efectos especiales de una portadora. Los parámetros internos de modelo y visualización no son mediciones de la persona. Mantener el volumen cómodo; no describir estas sesiones como tratamiento ni sustituto de atención profesional. Se conservan los nombres de IDs históricos para que sus favoritos/sesiones sigan reconocibles.

## SEO y medición

Etiquetas de intención a contrastar: «frecuencia 432 hz», «111 hz para meditar», «174 hz frecuencia», «285 hz frecuencia», «sonidos para concentración», «ruido marrón para estudiar». [Comparación de Google Trends Chile 12 meses](https://trends.google.com/trends/explore?date=today%2012-m&geo=CL&q=432%20hz,528%20hz,417%20hz,40%20hz,963%20hz); no se obtuvieron valores numéricos de la serie. Contrastarlas en Search Console e impresiones/conversiones existentes con consentimiento; no crear métricas sensibles por técnica de uso. Evitar páginas duplicadas masivas y afirmaciones médicas. No se añadieron slugs SSR nuevos: los enlaces fijos actuales de sesión ya conservan valores efectivos, mientras un slug de perfil requiere considerar autorización y familia de afinación.

## Verificación local del candidato

Base de partida: faec7dfa9cb54059d00e2f107a6070fe03ad4db2. Diagnósticos científicos 164/164, pruebas Node 39/39 (incluyen 3 nuevas), build Vite correcto. Prueba de navegador real local: invitado y cuenta Free ficticia no pueden activar las cuatro tarjetas (se abre el control de acceso correspondiente); selección Premium ficticia verifica iconos, valores de cada perfil y reafinación; el botón de guardado genera la configuración exacta en la petición simulada, compartir genera el enlace fijo con la selección y valores reales; WebAudio en Chromium inicia y pausa correctamente; invitado receptor conserva la mezcla compartida en pausa sin adquirir el preset Premium. Todos los endpoints son simulados y no se envía ningún dato a producción. La app no dispone de un sistema i18n en este catálogo, por lo que la ficha usa su idioma establecido (español).

## Integración posterior (bloque B2)

El candidato integrado unifica las selecciones de presets mediante el control de autorización, incluidas tarjetas, teclado, historial y controles del reproductor. La verificación de cuenta pendiente impide reproducir un preset sujeto a Premium antes de resolver el acceso. Las pruebas locales con cuentas ficticias verificaron rechazo de invitados/gratuitos, acceso autorizado, restauración, respuesta tardía y conservación de enlaces fijos gratuitos. Esto protege los flujos normales de interfaz; no promete DRM en un sintetizador local ni certifica los permisos del servidor. La autorización del backend, la facturación y la versión instalada de Android se revisan separadamente en el gate de seguridad. No se realizaron cobros, escrituras en producción ni pruebas con clientes reales.
