# Aviso Android: nuevas versiones de Google Play

El aviso es Android nativo y no una ventana de la web. Usa Play In-App Updates
2.1.0, modalidad Flexible, y la disponibilidad que reporta Google Play para
esta instalación. No compara una versión codificada, ni consulta otra API
para adivinar si existe una nueva versión. Si se instaló mediante sideload,
Play falta, la operación falla o no hay actualización elegible, no se avisa.

El banner aparece de manera discreta en el home con la app en primer plano,
sin sesión activa o pausada, rutina, Jam ni otro diálogo. Respeta ES/EN/PT/FR/DE/IT mediante el idioma resuelto de la web, se
puede posponer y desaparece automáticamente. El usuario decide descargar y,
si termina la descarga, cuando esté de nuevo en un estado seguro decide
reiniciar. No hay instalación automática ni inmediata ni reinicio en segundo
plano. No toca pagos, audio, navegación, cuentas ni estadísticas. El aviso
normal se consulta como máximo cada seis horas; hay ventana de consulta de
30 segundos para la descarga pendiente (o la transición a DOWNLOADED).
Cada versión dispone de 24h de cooldown para ofrecer la descarga y 1h para
ofrecer reiniciar tras la descarga.

## Verificación local

- Gradle: JDK 17, :app:testDebugUnitTest; UpdatePolicyTest JVM. La compilación
  usa las dependencias oficiales reales; no genera ni firma AAB.
- Node: node --test scripts/native-update-gate.test.mjs.
- El paquete que lo publique deberá regenerar los assets de Vite y luego
  compilar el AAB desde ese mismo árbol; este parche no cambia versionCode.
- Falta prueba de dispositivo instalado desde Google Play. Probar en un
  track interno autorizado, sin utilizar usuarios reales: una versión
  anterior instalada mediante Play, otra versión posterior disponible,
  sesión activa/pausada/Jam (sin aviso), home inactivo (aviso), posponer,
  volver sin duplicado, aceptar descarga, continuar usando audio, esperar
  descarga, no reiniciar durante sesión, aceptar reinicio cuando esté idle.
  Probar también una instalación lateral y cuenta no elegible (sin aviso).
  El emulador sin Play no demuestra la disponibilidad real ni la actualización.

Referencia: https://developer.android.com/guide/playcore/in-app-updates/kotlin-java
