# B7 · Catálogo ampliado de respiración visual

La guía acompaña una sesión sonora mediante una secuencia visual opcional; no mide la respiración, no fuerza la respiración y no es una intervención clínica. Los nombres son de producto y las duraciones se muestran como segundos de cada fase.

| ID estable | Español | Inglés | Inhala / Mantén / Exhala / Pausa (s) | Situación |
|---|---|---|---|---|
| steady-3 | Pulso suave | Gentle pulse | 3 / — / 3 / — | Existente |
| steady-4 | Equilibrio | Balance | 4 / — / 4 / — | Existente y predeterminado |
| steady-5 | Serenidad | Serenity | 5 / — / 5 / — | Existente |
| long-exhale | Calma sostenida | Steady calm | 4 / — / 6 / — | Existente |
| gentle-exhale | Ola serena | Gentle wave | 3 / — / 5 / — | Existente |
| brief-hold | Pausa tranquila | Quiet pause | 4 / 2 / 6 / — | Existente |
| gentle-box | Cadencia | Cadence | 3 / 1 / 4 / 1 | Existente |
| box-4 | Cuadrada clásica | Classic box | 4 / 4 / 4 / 4 | Existente |
| breeze-2-4 | Brisa | Breeze | 2 / — / 4 / — | Nueva |
| flow-3-4 | Flujo | Flow | 3 / — / 4 / — | Nueva |
| tide-4-5 | Marea | Tide | 4 / — / 5 / — | Nueva |
| horizon-5-6 | Horizonte | Horizon | 5 / — / 6 / — | Nueva |
| descent-3-6 | Descenso | Descent | 3 / — / 6 / — | Nueva |
| soft-box-3 | Cuadrada suave | Gentle box | 3 / 3 / 3 / 3 | Nueva |

Se preservan ID, orden y tiempos de las ocho recetas anteriores, así como el formato v1 del snapshot y su único campo opcional `breathing`, una ID conocida. Ni las duraciones arbitrarias ni el código del enlace son ejecutables. El reproductor y su gate no cambian. Apagar las guías u omitir las pausas sigue siendo posible. La guía muestra indicaciones de retención opcional en ambos idiomas: solo mantener si es cómodo, retomar la respiración cuando sea necesario. Si aparece mareo o incomodidad, detener la actividad y respirar normalmente.

## Fuentes clínicas consultadas y alcance

- [NHS: Breathing exercises for stress](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) (revisado 12 junio 2026): respiración regular y cómoda, sin forzar; propone contar hasta cinco si resulta cómodo. Orienta la variedad de opciones suaves, no demuestra un efecto específico de cada combinación de segundos.
- [American Lung Association: COPD Basics, sección Control Your Breathing, p. 15](https://www.lung.org/getmedia/84a3f3d9-7af3-48d0-aafd-fc9ff2fdcd11/COPD-Basics-Steps-To-Take-When-Living-With-COPD.pdf#page=15): ejemplo con cuenta de dos para inspirar y cuatro para expirar en el contexto clínico de respiración con labios fruncidos. Brisa solo toma esa relación temporal, no reproduce ni prescribe esa técnica clínica; Vyneural no trata la EPOC.
- [Balban et al., 2023, Cell Reports Medicine, DOI 10.1016/j.xcrm.2022.100895, PMID 36630953](https://pubmed.ncbi.nlm.nih.gov/36630953/) ([resumen institucional](https://med.stanford.edu/content/sm/stresshealthcenter/publications.html)): ensayo de respiraciones estructuradas incluyó respiración cuadrada y ejercicios con exhalación prolongada. No supone equivalencia con las recetas ni su eficacia individual.

Los nombres no prometen curación, sueño, reducción clínica de una enfermedad, concentración ni cambios fisiológicos. Las nuevas opciones son variaciones de ritmo elegibles para bienestar general, no seis protocolos estudiados. No se añaden hiperventilación, retenciones prolongadas ni suspiros cíclicos; estos últimos exigen representar con precisión la doble inhalación y no son necesarios en esta ampliación.

## Pruebas

- Contrato de 14 IDs, idiomas, tiempos, límites de retención, fases, estados de reloj, conservación de todas las mezclas v1 guardadas y compartidas.
- Se actualizan las expectativas de los recorridos existentes exclusivamente para la nueva cantidad y nombres de interfaz; sus aserciones de audio, control, geometría y persistencia se mantienen.
- Recorrido de catálogo en navegador con servicios simulados, sin peticiones de producción, selección de las 14 recetas, cambio de idioma, valores de audio intactos y restauración del enlace fijo sin autoplay.

### Resultado aislado (base 5c553da)

- 164/164 diagnósticos científicos y 61/61 pruebas Node aprobados, incluidas las comprobaciones de catálogo ampliado; build Vite correcto.
- Chromium oficial (Chrome for Testing 151.0.7922.34) en el entorno aislado: recorrido de catálogo aprobado (14 opciones ES/EN, selector real, persistencia, audio intacto y enlace fijo restaurado en pausa). Recorrido previo de respiración también aprobado: reproducción y fases, pausa independiente, pausa de audio, ocultar y detener, recarga, enlace v1 histórico, guardado Premium con API simulada, cuenta y recuperación, vista móvil/immersive, movimiento reducido y rechazo de consentimiento.
- Se debe repetir la prueba en el candidato integrado con el nuevo visualizador, antes de publicar. Sin pruebas Android físicas ni producción.
