// Hand-written, bounded UI dictionary. Only original, explicitly captured
// static markup and trusted UI-renderer strings may use staticText().
import { tr } from './language.js';
const rows = `El origen|The beginning
Ayuda|Help
Estudio|Study
Guía|Guide
El efecto binaural|The binaural effect
Son una|They are a
Ir al generador|Go to the generator
Foco profundo|Deep focus
Energía|Energy
Vitalidad|Vitality
Limitado por el navegador|Limited by the browser
No garantizado|Not guaranteed
Alarmas exactas|Exact alarms
Transparencia|Transparency
página de cuenta|account page
Verificado|Verified
Android no permite que las apps escriban en la app de Reloj. La hora la dispara el sistema y|Android does not allow apps to write to the Clock app. The system triggers the time and
¿Necesito audífonos para que funcione?|Do I need headphones for it to work?
Sí, es imprescindible. El efecto binaural se produce cuando cada oído recibe una sola frecuencia ligeramente distinta. Sin audífonos estéreo, ambos oídos escuchan la mezcla y el efecto desaparece.|Yes, they are essential. The binaural effect occurs when each ear receives a single, slightly different frequency. Without stereo headphones, both ears hear the mixture and the effect disappears.
¿Qué es la portadora y qué es el ritmo?|What are the carrier and the beat?
La portadora es la frecuencia base que suena en ambos oídos (define el tono). El ritmo (o latido) es la diferencia entre lo que oye cada oído: 10 Hz de ritmo con portadora 220 Hz significa 220 Hz en un oído y 230 Hz en el otro. El efecto binaural depende solo del ritmo; la portadora cambia el timbre.|The carrier is the base frequency that plays in both ears (it defines the tone). The rhythm (or beat) is the difference between what each ear hears: a 10 Hz beat with a 220 Hz carrier means 220 Hz in one ear and 230 Hz in the other. The binaural effect depends only on the beat; the carrier changes the timbre.
¿Para qué sirve crear una cuenta?|What is the benefit of creating an account?
Con una cuenta, tus favoritos, frecuencias personalizadas, alarmas, itinerarios y el estado de las notificaciones viven en la nube y viajan entre web, PWA y APK. Es opcional y gratuita: sin cuenta, todo sigue funcionando local.|With an account, your favorites, custom frequencies, alarms, itineraries and notification status live in the cloud and move between the web, PWA and APK. It is optional and free: everything still works locally without an account.
¿Por qué me piden confirmar el correo al registrarme?|Why am I asked to confirm my email when registering?
Para proteger tu cuenta: si olvidás la contraseña, el correo confirmado es la vía segura para recuperarla. Te llega un enlace de confirmación (revisá el spam). Podés reenviarlo desde tu página de cuenta.|To protect your account: if you forget your password, a confirmed email is the secure way to recover it. You receive a confirmation link (check your spam folder). You can resend it from your account page.
Olvidé mi contraseña, ¿cómo la recupero?|I forgot my password. How do I recover it?
En el modal de inicio de sesión tocá “¿Olvidaste tu contraseña?”. Te enviamos un enlace válido por 30 minutos para crear una nueva. Al restablecerla, cerramos la sesión en todos tus dispositivos por seguridad.|In the sign-in dialog, tap “Forgot your password?”. We send you a link valid for 30 minutes to create a new one. When it is reset, you are signed out of all your devices for security.
Cambié mi contraseña y me cerró la sesión en otros dispositivos. ¿Por qué?|I changed my password and was signed out on other devices. Why?
Es una medida de seguridad: al cambiar la contraseña (o restablecerla), invalidamos las sesiones antiguas para que solo los dispositivos donde vuelvas a iniciar sesión con la nueva clave accedan a tu cuenta.|It is a security measure: when you change or reset your password, we invalidate old sessions so that only devices where you sign in again with the new password can access your account.
¿Qué diferencia hay entre una alarma y un itinerario?|What is the difference between an alarm and an itinerary?
Una alarma es un recordatorio a una hora concreta (una vez o con repetición). Un itinerario es una secuencia planificada: una lista de frecuencias con su duración, en orden. En tu página de cuenta, cada itinerario tiene una vista de horario con sus pasos y sus alarmas.|An alarm is a reminder at a specific time (once or recurring). An itinerary is a planned sequence: an ordered list of frequencies with their durations. On your account page, each itinerary has a schedule view with its steps and alarms.
¿Las alarmas suenan solas en la web?|Do alarms go off automatically on the web?
En la web/PWA, la alarma es un dato sincronizado: la ejecución depende del cliente (notificación local cuando la pestaña o la PWA está activa). La APK es la única que garantiza avisos con la app cerrada y pantalla bloqueada.|On the web/PWA, the alarm is synchronized data: execution depends on the client (local notification when a tab or the PWA is active). Only the APK guarantees notifications with the app closed and the screen locked.
¿Cómo funcionan las notificaciones push?|How do push notifications work?
Con sesión iniciada podés activar push desde tu página de cuenta. El servidor guarda la suscripción de tu dispositivo y te avisa aunque cierres la pestaña (requiere HTTPS; en localhost funciona igual). Un aviso push nunca reproduce audio solo: vos decidís con un gesto.|After signing in, you can enable push from your account page. The server stores your device's subscription and notifies you even if you close the tab (HTTPS required; localhost works too). A push notification never plays audio on its own: you decide with a gesture.
¿Por qué no me llegan las notificaciones?|Why am I not receiving notifications?
Revisá: (1) que el dispositivo esté suscrito en tu página de cuenta (dice “este dispositivo ya está suscrito”), (2) que el navegador no tenga bloqueado el permiso de notificaciones, y (3) que estés en un contexto seguro (HTTPS o localhost).|Check: (1) that your device is subscribed on your account page (it says “this device is already subscribed”), (2) that the browser has not blocked notification permission, and (3) that you are in a secure context (HTTPS or localhost).
¿Qué es un itinerario sin pasos?|What is an itinerary with no steps?
Un itinerario puede existir solo como ancla de horario: sin pasos, funciona como un aviso de “arrancá tu sesión” a la hora que definas. Con pasos, además muestra la secuencia completa con sus duraciones.|An itinerary can exist only as a schedule anchor: without steps, it works as a “start your session” reminder at your selected time. With steps, it also displays the complete sequence with its durations.
¿En qué se diferencia la APK de la web?|How does the APK differ from the website?
La cuenta, los favoritos y la sincronización son idénticos en todas las plataformas. La APK suma lo que la web no puede garantizar: audio nativo en segundo plano y con pantalla bloqueada, controles en la pantalla de bloqueo, alarmas exactas con la app cerrada y recuperación ante cierres forzados. Funciona sin internet.|Accounts, favorites and synchronization are identical on every platform. The APK adds what the website cannot guarantee: native background and lock-screen audio, lock-screen controls, exact alarms with the app closed and recovery after forced shutdowns. It works offline.
¿Las alarmas de la APK aparecen en la app de Reloj del teléfono?|Do APK alarms appear in the phone's Clock app?
No. Android no permite que las apps escriban en la app de Reloj. La hora la dispara el sistema y Vyneural muestra su propia notificación a esa hora.|No. Android does not allow apps to write to the Clock app. The system triggers the time and Vyneural displays its own notification at that time.
Mi teléfono (Xiaomi, Huawei, Samsung) no me avisa. ¿Qué hago?|My phone (Xiaomi, Huawei, Samsung) does not notify me. What should I do?
Si cerrás la app con “Eliminar” desde recientes o la forzás a detener, Android congela sus alarmas. Es una limitación de los fabricantes, no de la app: no fuerces el cierre y desactivá la optimización agresiva de batería para Vyneural si la ofrece tu teléfono.|If you close the app with “Remove” from recent apps or force it to stop, Android freezes its alarms. This is a manufacturer limitation, not an app limitation: do not force it to close and disable aggressive battery optimization for Vyneural if your phone offers it.
La alarma llega pero sin sonido ni vibración (Honor/Magic OS y otros)|The alarm arrives without sound or vibration (Honor/Magic OS and others)
En algunos teléfonos (confirmado en Honor/Magic OS) Android baja la importancia del canal de alarma apenas concedés el permiso de notificaciones, sin que hayas descartado ninguna — es distinto al caso de cierre forzado de arriba. Si la app te muestra un aviso de “Las alarmas están silenciadas”, tocalo para ir directo al arreglo. Si no lo ves: abrí Ajustes del sistema → Apps → Vyneural → Notificaciones → canal “Alarmas Vyneural” → subí la Importancia a Urgente o Alta, y de paso desactivá la optimización de batería para Vyneural. Esto también puede pasar en Xiaomi (MIUI), Oppo (ColorOS) y OnePlus (OxygenOS).|On some phones (confirmed on Honor/Magic OS), Android reduces the alarm channel importance as soon as you grant notification permission, even if you have not dismissed any notifications — this is different from the forced shutdown case above. If the app shows an “Alarms are muted” notice, tap it to go directly to the fix. If not, open System Settings → Apps → Vyneural → Notifications → the “Vyneural Alarms” channel → raise Importance to Urgent or High, and disable battery optimization for Vyneural. This may also happen on Xiaomi (MIUI), Oppo (ColorOS) and OnePlus (OxygenOS).
Vyneural me avisa que un permiso quedó desactivado. ¿Qué significa?|Vyneural tells me that a permission has been disabled. What does this mean?
La app revisa, cada vez que abrís cualquier página, que los permisos que ya habías concedido sigan intactos — a veces el sistema (o el propio fabricante) se los saca solo, sin que hagas nada. El aviso puede ser por notificaciones revocadas, No Molestar sin permitir la alarma, canal en importancia baja (ver pregunta de arriba), alarmas exactas desautorizadas o la optimización de batería reactivada. Tocá “Arreglarlo” en el aviso para ir directo a la pantalla del sistema que lo resuelve; si lo cerrás, vuelve a aparecer a las 24 horas si el problema sigue.|Every time you open any page, the app checks that previously granted permissions are still intact — sometimes the system (or manufacturer) removes them without any action on your part. The notice may indicate revoked notifications, Do Not Disturb blocking the alarm, low channel importance (see the question above), revoked exact alarms or battery optimization being reactivated. Tap “Fix it” in the notice to go directly to the system screen where you can resolve it; if you dismiss it, the notice returns after 24 hours if the problem persists.
delta|delta
Las ondas|The waves
theta|theta
alfa|alpha
beta|beta
gamma|gamma
La|The
963 Hz|963 Hz
sonidos de ambiente|ambient sounds
Vyneural|Vyneural
gratuita|free
Web Audio API|Web Audio API
Vyneural Premium|Vyneural Premium
@vyneural.cl|@vyneural.cl
Ritmos binaurales en tiempo real y visualizadores reactivos. Tu espacio de meditación instantánea. Sin registro, 100% online y gratis.|Real-time binaural beats and responsive visualizers. Your instant meditation space. No registration, 100% online and free.
Solfeggio|Solfeggio
portadora|carrier
ritmo binaural|binaural beat
o|or
Relajación|Relaxation
210 Hz|210 Hz
216 Hz|216 Hz
Rango|Range
Delta|Delta
0,5 – 4 Hz|0.5 – 4 Hz
Theta|Theta
4 – 8 Hz|4 – 8 Hz
8 – 13 Hz|8 – 13 Hz
Beta|Beta
13 – 30 Hz|13 – 30 Hz
Gamma|Gamma
30 – 50 Hz|30 – 50 Hz
resonancia de Schumann|Schumann resonance
latido|beat
528 Hz|528 Hz
y|and
136,1 Hz|136.1 Hz
La afinación de referencia de Vyneural es|Vyneural's reference tuning is
A = 432 Hz|A = 432 Hz
Elige|Choose
Capacidad|Capability
Web / PWA|Web / PWA
APK Android|Android APK
github.com/matias1812/vyneural.cl|github.com/matias1812/vyneural.cl
Disponible|Available
En vivo|Live
Notificaciones push|Push notifications
APK|APK
AlarmManager|AlarmManager
Vyneural muestra su propia notificación|Vyneural displays its own notification
a esa hora.|at that time.
alarmas exactas|exact alarms
Página|Page
Cerrar|Close
Límite de participantes (incluido el anfitrión)|Participant limit (including host)
Guardar límite|Save limit
Iniciar Jam con esta sesión|Start Jam with this session
Invitaciones|Invitations
Nombre y código|Name and code
Invitados|Guests
Reproducir Jam|Play Jam
Desconectar este dispositivo|Disconnect this device
Finalizar Jam para todos|End Jam for everyone
Usamos almacenamiento esencial y, si aceptas, estadísticas de uso para mejorar Vyneural.|We use essential storage and, if you accept, usage statistics to improve Vyneural.
Generador|Generator
Beneficios|Benefits
Sobre nosotros|About us
Privacidad|Privacy
Código abierto|Open source
Preguntas frecuentes|Frequently asked questions
Inicio|Home
Mi cuenta|My account
Tu rutina|Your routine
Rutina|Routine
Perfil|Profile
Android|Android
Permisos|Permissions
Panel de admin|Admin panel
Abrir menú|Open menu
Cerrar menú|Close menu
Navegación principal|Main navigation
Navegación de la aplicación|App navigation
Menú de la aplicación|App menu
Saltar al contenido|Skip to content
Migajas de pan|Breadcrumbs
Sintonizando frecuencias|Tuning frequencies
Ondas binaurales|Binaural beats
Gratis|Free
Duerme, medita y concéntrate con el sonido|Sleep, meditate and focus with sound
Ondas binaurales generadas en tiempo real en tu dispositivo. Elige tu objetivo, ponte audífonos y encuentra un ritmo cómodo para tu práctica de hoy.|Binaural beats generated live on your device. Choose your goal, put on headphones and find a comfortable rhythm for today's practice.
Comenzar ahora ↓|Get started ↓
Comenzar ahora|Get started
Ver beneficios|See benefits
Explora ondas binaurales y respiración guiada a tu ritmo. Elige tu objetivo, ponte audífonos y empieza a escuchar gratis, sin crear una cuenta.|Explore binaural beats and guided breathing at your own pace. Choose your goal, put on headphones and start listening free, no account needed.
Escuchar gratis ↓|Listen free ↓
Cómo empezar|How to get started
¿Ya tienes un sonido favorito? Crea una cuenta gratuita para sincronizar los próximos que guardes.|Found a favorite sound? Create a free account to sync future favorites you save.
Haz que tu próxima sesión sea más fácil|Make your next session easier
Puedes repetir tu última sesión gratis. Con una cuenta gratuita sincronizas los favoritos que guardes al iniciar sesión.|Repeat your last session for free. A free account syncs favorites you save after signing in.
Encuentra tu ritmo, sin compromiso|Find your rhythm, no commitment
Prueba una frecuencia y, si quieres, activa la respiración guiada desde la configuración. Puedes repetir o compartir tu sesión gratis.|Try a frequency and, if you want, enable guided breathing in settings. Repeat or share your session for free.
Probar una sesión gratis|Try a free session
¿Ya tienes una rutina que quieres conservar?|Already have a routine you want to keep?
Compara lo que incluye Premium|Compare what Premium includes
¿Es tu primera vez? Mira la guía rápida|First time? Read the quick guide
Si ya encontraste una sesión que disfrutas, Premium te permite conservar tus mezclas, explorar frecuencias especiales y organizar tu rutina. Escuchar gratis sigue disponible sin cuenta.|If you've found a session you enjoy, Premium lets you keep your mixes, explore special frequencies and organize your routine. Free listening remains available without an account.
26 presets gratuitos, respiración guiada, ambientes, repetir tu última sesión y compartir configuraciones.|26 free presets, guided breathing, ambient sounds, repeat your last session and share settings.
Frecuencias especiales, personalización, guardar varias sesiones con su configuración, itinerarios y alarmas.|Special frequencies, customization, save multiple sessions with their settings, itineraries and alarms.
¿Dudas antes de elegir un plan?|Questions before choosing a plan?
26 presets gratis|26 free presets
Sin cuenta|No account required
43 estados de frecuencia|43 frequency states
En tu dispositivo|On your device
Confianza|Trust
¿Quieres guardar tus próximos favoritos entre dispositivos?|Want to keep future favorites across devices?
Crear cuenta gratis|Create free account
Elige tu objetivo|Choose your goal
Empieza por los más elegidos o filtra por tu objetivo.|Start with popular choices or filter by goal.
Filtrar por objetivo|Filter by goal
⭐ Destacados|⭐ Featured
😴 Dormir|😴 Sleep
🧘 Meditar|🧘 Meditate
🌿 Relajarse|🌿 Relax
🧠 Concentrarse|🧠 Focus
📚 Aprender|📚 Learn
✨ Especiales|✨ Specials
Favoritos|Favorites
Tus favoritos te acompañan|Take your favorites with you
Los favoritos actuales quedan en este dispositivo. Con una cuenta gratuita puedes sincronizar los que guardes después de iniciar sesión.|Your current favorites stay on this device. A free account syncs favorites you save after signing in.
No ahora|Not now
Ajusta tu frecuencia|Adjust your frequency
Cargar una frecuencia guardada|Load a saved frequency
— Elegí una de tu cuenta —|— Select one from your account —
Portadora: 220 Hz|Carrier: 220 Hz
Portada: 220 Hz|Carrier: 220 Hz
Ritmo binaural: 10 Hz|Binaural beat: 10 Hz
Forma de onda|Waveform
Nombre para guardarla|Name to save it
(opcional)|(optional)
Guardar|Save
Luz de la cimática|Cymatics light
Movimiento de la luz|Light movement
Estática|Static
Color de la luz|Light color
Rendimiento y FPS|Performance and FPS
Monitor de cuadros y memoria|Frame and memory monitor
Panel Científico (EEG)|Scientific panel (EEG)
Variables internas del modelo|Internal model variables
Modo experimental|Experimental mode
Comparar condiciones de estímulo|Compare stimulus conditions
Permisos de la web|Web permissions
Notificaciones y audio en segundo plano|Notifications and background audio
Compartir|Share
Envía el enlace de esta sesión|Send a link to this session
Historial de sesiones|Session history
Tu práctica del día y las últimas sesiones|Today's practice and recent sessions
Chat de soporte|Support chat
Disponible también en pantalla completa|Also available in fullscreen
La mascota del reproductor, reacciona a la sesión activa|The player's mascot, it reacts to the active session
Frecuencia 1 ·|Frequency 1 ·
Cerebro · latido|Brain · beat
Frecuencia 2 ·|Frequency 2 ·
🧘 Meditación|🧘 Meditation
Respiración guiada|Guided breathing
Desactivada · opcional|Disabled · optional
Activada|Enabled
Configurar|Configure
Lista para empezar|Ready to start
Sigue a tu ritmo, sin forzar.|Follow a comfortable rhythm without forcing it.
Pausar guía|Pause guide
Reanudar guía|Resume guide
Guía en pausa|Guide paused
En pausa|Paused
Sigue solo un ritmo cómodo. Puedes omitir las pausas; detente si sientes mareo o molestias.|Only follow a comfortable rhythm. You may skip holds; stop if you feel dizzy or uncomfortable.
Repetir última|Repeat last
Guardar sesión|Save session
🧭 Rutina|🧭 Routine
Duración, ambiente, respiración y frecuencias|Duration, ambience, breathing and frequencies
Duración|Duration
Ambiente|Ambience
elige varios|choose several
Ninguno|None
Lluvia|Rain
Río|River
Bosque|Forest
Pájaros|Birds
Océano|Ocean
Fuego|Fire
Mezclador|Mixer
Activar guía visual durante la sesión|Enable visual guide during the session
Ritmo de respiración|Breathing rhythm
Elige un ritmo suave. Las técnicas con pausas son opcionales y no deben producir esfuerzo. La guía es visual y no altera la frecuencia ni el volumen.|Choose a gentle rhythm. Breath holds are optional and should not require effort. The guide is visual and does not alter frequency or volume.
Portadora|Carrier
cada estado se afina a esta familia|each state is tuned to this family
432 Hz · Estándar|432 Hz · Standard
220 Hz · Estándar impuesto|220 Hz · Fixed standard
963 Hz · Solfeggio divino|963 Hz · Divine Solfeggio
136.1 Hz · Ancestral|136.1 Hz · Ancestral
Portadora muy grave: con audífonos de gama baja el latido puede ser difícil de percibir.|Very low carrier: the beat may be hard to perceive on some headphones.
se aplica a la frecuencia elegida|applies to the chosen frequency
Condición experimental|Experimental condition
la misma del modo experimental|same as experimental mode
Binaural|Binaural
Tono puro|Pure tone
Estéreo · 4 Hz|Stereo · 4 Hz
Diferencia estéreo|Stereo difference
Ruido|Noise
Sin estímulo|No stimulus
Recordatorios programados|Scheduled reminders
Tus alarmas de sesión. Editalas con el ✎ de la lista; para agregar una nueva, armala en tu rutina.|Your session alarms. Edit them using ✎ in the list; add a new one in your routine.
Agregar en tu rutina|Add to your routine
📋 Ver mi rutina|📋 View my routine
¿Cómo funciona Vyneural?|How does Vyneural work?
Cada oído recibe una frecuencia|Each ear receives a frequency
ligeramente diferente.|that is slightly different.
El cerebro percibe la diferencia|The brain perceives the difference
entre ambas como un latido suave.|between them as a gentle beat.
Vyneural combina ese sonido|Vyneural combines that sound
con ambientes y visuales inmersivos.|with ambient sounds and immersive visuals.
Diseñado para acompañar momentos de calma, foco o descanso. No promete curar y no sustituye el consejo médico.|Designed to accompany calm, focus or rest. It makes no promise of healing and is not a substitute for medical advice.
Ver tabla de frecuencias de referencia|See reference frequency table
Banda|Band
Δf (latido)|Δf (beat)
Estado asociado|Associated state
Nota|Note
Sueño profundo y reparador|Deep, restful sleep
Usado para dormir; efecto no confirmado en ensayos.|Used for sleep; effect not confirmed in trials.
Meditación, creatividad, sueño ligero|Meditation, creativity, light sleep
Popular en meditación; evidencia mixta.|Popular in meditation; mixed evidence.
Alfa|Alpha
Relajación, calma|Relaxation, calm
Relajación percibida; sin efecto confirmado.|Perceived relaxation; no confirmed effect.
Concentración, alerta, estudio|Focus, alertness, study
Asociado a concentración; evidencia preliminar.|Associated with focus; preliminary evidence.
Aprendizaje, memoria|Learning, memory
Menos estudiado; asociación sensorial.|Less studied; sensory association.
Calma y conexión|Calm and connection
Frecuencia natural de la Tierra; valor simbólico.|Earth's natural resonance; symbolic value.
Tabla orientativa: la investigación sobre los efectos de las ondas binaurales es limitada y con resultados mixtos. Estas frecuencias no sustituyen el consejo médico.|Reference table: research into binaural beats is limited and has mixed findings. These frequencies are not a substitute for medical advice.
Úsalo con cabeza|Use mindfully
🎧 Usa auriculares: sin ellos no se produce el efecto binaural.|🎧 Wear headphones: without them the binaural effect does not occur.
🔉 Mantén un volumen seguro y cómodo.|🔉 Keep the volume safe and comfortable.
🚫 No lo uses mientras conduces o manejas maquinaria.|🚫 Do not use while driving or operating machinery.
🩺 No sustituye atención médica ni tratamiento profesional.|🩺 Not a replacement for medical care or professional treatment.
📚 Fuentes:|📚 Sources:
qué son las ondas binaurales|what are binaural beats
¿Listo para tu primera sesión?|Ready for your first session?
Gratis, sin cuenta y listo en segundos. Solo necesitas unos audífonos.|Free, no account and ready in seconds. All you need are headphones.
💬 La comunidad opina|💬 Community reviews
Valoraciones de personas que usan Vyneural. Dejá la tuya si te ayudó.|Reviews from Vyneural users. Leave yours if you found it helpful.
Tu valoración|Your rating
Publicar comentario|Post comment
Sin comentarios todavía. ¡Sé el primero en dejar tu valoración!|No comments yet. Be the first to leave a review!
✅ Sesión terminada|✅ Session complete
Frecuencia|Frequency
Integridad de audio|Audio integrity
Ver historial|View history
Continúa tu práctica en otros dispositivos|Continue practicing on other devices
Con una cuenta gratuita puedes sincronizar los próximos favoritos que guardes al iniciar sesión. El historial de esta sesión sigue en este dispositivo.|With a free account you can sync favorites saved after signing in. This session's history remains on this device.
¿Qué necesitas ahora?|What do you need now?
Elige y Vyneural te prepara una sesión lista en un clic.|Choose and Vyneural prepares a session in one click.
Dormir|Sleep
Ondas delta para un descanso profundo|Delta waves for deep rest
Relajarme|Relax
Alfa para soltar el día con calma|Alpha for winding down calmly
Concentrarme|Focus
Beta para estudiar, leer o trabajar|Beta for studying, reading or working
Meditar|Meditate
Theta para calma y claridad interior|Theta for calm and inner clarity
Explorar|Explore
Navega por todos los estados a tu gusto|Explore all states at your own pace
Recomendado para ti|Recommended for you
Comenzar sesión ▶|Start session ▶
Elegir otro|Choose another
⏰ Tenías una sesión pendiente|⏰ You had a pending session
Reproducir ahora ▶|Play now ▶
Ahora no|Not now
📲 Instala Vyneural.cl para tenerla siempre a mano.|📲 Install Vyneural.cl for easy access.
Instalar|Install
Notificaciones|Notifications
Notificaciones nuevas|New notifications
Hora del recordatorio|Reminder time
Se repite|Repeats
(vacío = una sola vez)|(empty = once)
Frecuencia a activar|Frequency to play
Frecuencia base (Hz)|Base frequency (Hz)
Ritmo binaural (Hz)|Binaural beat (Hz)
Senoidal (suave)|Sine (smooth)
Triangular|Triangle
Diente de sierra|Sawtooth
Cuadrada|Square
Duración de la sesión|Session duration
15 minutos|15 minutes
20 minutos|20 minutes
25 minutos|25 minutes
30 minutos|30 minutes
60 minutos|60 minutes
Sin límite|No limit
Cancelar edición|Cancel editing
Guardar cambios|Save changes
¿La app va a estar cerrada? Respalda el aviso en tu calendario:|Will the app be closed? Back up the reminder in your calendar:
Descargar .ics|Download .ics
⚙️ Ajustes de alarma|⚙️ Alarm settings
📳 Vibración|📳 Vibration
Predeterminada|Default
Corta|Short
Larga|Long
Pulsos|Pulses
🔊 Sonido|🔊 Sound
Predeterminado|Default
⏰ Posponer|⏰ Snooze
Permitir posponer|Allow snooze
Minutos al posponer|Snooze minutes
Historial|History
Aún no hay sesiones registradas. Cuando termines una sesión, aparecerá aquí.|No sessions recorded yet. Your completed sessions will appear here.
Respaldo de tus datos|Data backup
Descargar respaldo|Download backup
Restaurar respaldo|Restore backup
Condición|Condition
Latido Δf|Beat Δf
Semilla|Seed
Ejecutar simulación ▶|Run simulation ▶
⬇ Exportar JSON (reproducible)|⬇ Export JSON (reproducible)
Permisos habilitados en Vyneural|Permissions enabled in Vyneural
Activar permisos|Enable permissions
Desactivar|Disable
Abrir ajustes de notificación|Open notification settings
Autorizar alarmas exactas|Allow exact alarms
Quitar restricción de batería|Remove battery restriction
Revisar inicio automático|Review autostart
Ver más detalles|See more details
Plataforma|Platform
Control del reproductor (Media Session)|Player control (Media Session)
Pantalla activa (Wake Lock)|Keep screen active (Wake Lock)
Notificaciones push (servidor)|Push notifications (server)
Optimización de batería|Battery optimization
Inicio automático (fabricante)|Autostart (manufacturer)
Girá tu teléfono|Rotate your phone
Las gotas se disfrutan en vertical. Poné el celular de pie para seguir con tu sesión.|The drops are best viewed vertically. Turn your phone upright to continue.
Política de privacidad|Privacy policy
Aceptar estadísticas|Accept statistics
Solo lo esencial en esta visita|Essential only this visit
No volver a preguntar|Do not ask again
Explora|Explore
Qué son las ondas binaurales|What are binaural beats
Cómo usar|How to use
Hoja de ruta|Roadmap
Estados|States
Meditación|Meditation
Sueño profundo|Deep sleep
Concentración|Focus
Resonancia Schumann|Schumann resonance
Sitio|Site
Contacto|Contact
Términos de uso|Terms of use
Política de reembolso|Refund policy
Política de suscripción|Subscription policy
Aviso médico|Medical disclaimer
Cookies|Cookies
Gestionar cookies|Manage cookies
Vyneural · Hecho con|Vyneural · Made with
Desplegado con Vercel|Deployed with Vercel
Las ondas binaurales son una herramienta de relajación y no sustituyen el consejo médico. Usa audífonos: sin ellos no se produce el efecto binaural. No las uses mientras conduces o manejas maquinaria.|Binaural beats are a relaxation tool and not a substitute for medical advice. Wear headphones: without them the binaural effect does not occur. Do not use while driving or operating machinery.
Las ondas binaurales son una herramienta de relajación y no sustituyen el consejo médico. Usa audífonos: sin ellos no se produce el efecto binaural.|Binaural beats are a relaxation tool and not a substitute for medical advice. Wear headphones: without them the binaural effect does not occur.
Tu perfil, tu práctica y tus preferencias, en un solo lugar.|Your profile, practice and preferences, in one place.
Iniciá sesión para ver tu cuenta|Sign in to view your account
Crear una cuenta es gratis y opcional. Sincroniza tus favoritos y frecuencias entre dispositivos y te habilita las notificaciones push de tus recordatorios. Sin cuenta, la app sigue funcionando igual, todo local.|An account is free and optional. Sync favorites and frequencies across devices and enable reminder push notifications. The app still works locally without an account.
Iniciar sesión|Sign in
Crear cuenta|Create account
Cargando…|Loading…
Reintentar|Retry
Cerrar sesión|Sign out
Mi suscripción|My subscription
Consultando…|Checking…
🗓️ Mis itinerarios|🗓️ My itineraries
Ver mi semana|View my week
Mi práctica|My practice
Preferencias|Preferences
Seguridad|Security
Administra tus datos personales y la sincronización.|Manage your personal details and synchronization.
Datos personales|Personal details
Editar perfil|Edit profile
La sincronización es aditiva: si el servidor no está disponible, todo sigue guardado en este dispositivo.|Sync is additive: if the server is unavailable, everything remains saved on this device.
Reenviar correo de confirmación|Resend confirmation email
Confirmar mi correo|Confirm my email
Nombre|Name
Correo|Email
Contraseña actual|Current password
Cambiar tu correo requiere confirmar tu contraseña actual.|Changing your email requires your current password.
Cancelar|Cancel
Premium y referidos|Premium and referrals
Gestiona tu suscripción, pagos y beneficios.|Manage your subscription, payments and benefits.
Consultando tu plan…|Checking your plan…
Ver planes|View plans
Activar cobro automático|Enable automatic renewal
Actualizar tarjeta|Update card
Gestionar en Google Play|Manage in Google Play
🎟️ Código de referido|🎟️ Referral code
Buscar|Search
Activar|Activate
Ya canjeé el código, verificar ahora|I've redeemed the code; verify now
Tus favoritos, frecuencias, alarmas y rutinas.|Your favorites, frequencies, alarms and routines.
✦ Mis sesiones guardadas|✦ My saved sessions
Mis itinerarios →|My itineraries →
Reutiliza tus mezclas con duración, frecuencias y ambientes. Añádelas a cualquier itinerario desde aquí.|Reuse your mixes with duration, frequencies and ambience. Add them to an itinerary from here.
Preparar última sesión|Prepare last session
Guarda una sesión completa desde el generador con Premium y aparecerá aquí.|Save a complete session from the generator with Premium and it will appear here.
Ver todas|View all
⭐ Favoritos en la nube|⭐ Cloud favorites
Todavía no sincronizaste favoritos. Tocá la estrella de un estado en el generador con la sesión iniciada y aparecerá acá.|No synced favorites yet. Tap the star on a state while signed in and it will appear here.
Ver todos|View all
🎚️ Mis frecuencias|🎚️ My frequencies
⏰ Mis alarmas|⏰ My alarms
Sin alarmas sincronizadas. Las alarmas de la web/PWA son datos: la ejecución siempre depende del cliente.|No synced alarms. Web/PWA alarms are data; execution depends on the client.
🗺️ Tus itinerarios|🗺️ Your itineraries
Planifica cada día, organiza tus sesiones guardadas y consulta los próximos horarios.|Plan each day, organize saved sessions and see upcoming times.
Abrir mi agenda semanal|Open weekly schedule
Personaliza los avisos, correos y estadísticas de uso.|Customize notifications, emails and usage statistics.
🔔 Notificaciones push|🔔 Push notifications
Consultando el estado del servidor…|Checking server status…
Activar notificaciones|Enable notifications
Elige qué quieres recibir|Choose what to receive
Ofertas, ejercicios o novedades. Elige tus temas y confirma por separado la suscripción al correo.|Offers, exercises or news. Choose your topics and confirm your email subscription separately.
Editar preferencias|Edit preferences
Estadísticas de uso|Usage statistics
Correos de Vyneural|Vyneural emails
Seguridad y privacidad|Security and privacy
Protege tu cuenta, administra tus dispositivos y tus datos.|Protect your account, manage your devices and data.
📱 Dispositivos|📱 Devices
🔒 Cambiar contraseña|🔒 Change password
Exige tu contraseña actual (re-autenticación). Al cambiarla, cerramos la sesión en todos tus dispositivos.|Requires your current password (re-authentication). Changing it signs you out on all devices.
Contraseña nueva|New password
Repetir contraseña nueva|Repeat new password
Mínimo 8 caracteres, con letras y números.|At least 8 characters with letters and numbers.
Actualizar contraseña|Update password
🛡️ Verificación en dos pasos|🛡️ Two-step verification
Consultando el estado de tu cuenta…|Checking your account status…
Activar verificación en dos pasos|Enable two-step verification
Copiar|Copy
Código de la app|App code
Confirmar y activar|Confirm and enable
Regenerar códigos de recuperación|Regenerate recovery codes
Copiar todos|Copy all
Descargar .txt|Download .txt
Ya los guardé|I've saved them
Código de recuperación|Recovery code
Usar un código de recuperación|Use a recovery code
Generar códigos nuevos|Generate new codes
📦 Tus datos|📦 Your data
Exportar mis datos|Export my data
⚠️ Zona de peligro|⚠️ Danger zone
Eliminar mi cuenta y mis datos|Delete my account and data
Organiza tu semana.|Organize your week.
Planifica tus sesiones, consulta tus itinerarios por día y revisa tus próximos recordatorios.|Plan sessions, view daily itineraries and check upcoming reminders.
Ver itinerarios|View itineraries
＋ Agregar recordatorio|＋ Add reminder
Iniciá sesión para ver tu rutina|Sign in to view your routine
Tus recordatorios e itinerarios se sincronizan con tu cuenta en la web y en la app de Android. Crear una cuenta es gratis y toma un minuto.|Your reminders and itineraries sync with your account on web and Android. Creating an account is free and takes a minute.
Iniciar sesión / Crear cuenta|Sign in / Create account
📊 Resumen de hoy|📊 Today's overview
hoy|today
🧭 Mis itinerarios|🧭 My itineraries
＋ Crear itinerario|＋ Create itinerary
Elige un día para ver o planificar sus sesiones. Puedes iniciar la secuencia completa, editar los horarios y cambiar el orden de los pasos.|Choose a day to view or plan sessions. Start the complete sequence, edit times and reorder steps.
Elige un día y añade esta sesión al itinerario, o crea uno nuevo.|Choose a day and add this session to the itinerary, or create a new one.
Quitar selección|Clear selection
Todavía no tenés itinerarios.|No itineraries yet.
Crea tu primer itinerario eligiendo un día y añadiendo tus sesiones.|Create your first itinerary by selecting a day and adding your sessions.
Próximas sesiones|Upcoming sessions
Tu horario completo: recordatorios de este dispositivo y las próximas sesiones de tus itinerarios, en orden.|Your full schedule: this device's reminders and upcoming itinerary sessions, in order.
Alarmas del sistema en Android|System alarms on Android
Todavía no tenés recordatorios.|No reminders yet.
Creá uno acá abajo: elegí el estado o una frecuencia personalizada y la hora.|Create one below: choose a state or a custom frequency and time.
＋ Crear recordatorio|＋ Create reminder
Estado|State
Portadora (Hz)|Carrier (Hz)
Ritmo (Hz)|Beat (Hz)
Hora|Time
Duración (min)|Duration (min)
Repetir|Repeat
Sin días marcados, el recordatorio es de una sola vez.|With no days selected, the reminder runs once.
Alarma|Alarm
Vibración|Vibration
Sonido|Sound
Guardar recordatorio|Save reminder
¿Cómo funcionan las alarmas?|How do alarms work?
En la app de Android:|In the Android app:
En la web/PWA:|On web/PWA:
Repetición semanal:|Weekly repeat:
Ver el estado honesto de las alarmas|Check the actual alarm status
Día de la semana|Day of the week
Sin día fijo (secuencia suelta)|No fixed day (standalone sequence)
Lunes|Monday
Martes|Tuesday
Miércoles|Wednesday
Jueves|Thursday
Viernes|Friday
Sábado|Saturday
Domingo|Sunday
Descripción|Description
Pasos — recordatorios de sesión de ese día|Steps — session reminders for that day
🎨 Personalizar|🎨 Customize
este paso se afina a esta familia|this step is tuned to this family
(opcional, podés elegir varios)|(optional, choose several)
Usar esta frecuencia|Use this frequency
Horario|Schedule
🔔 Avisarme con notificación a esa hora|🔔 Notify me at that time
⏰ Que suene como alarma (despierta el teléfono, ideal para dormir/madrugar)|⏰ Sound as an alarm (wakes the phone, useful for sleep/waking early)
＋ Añadir paso|＋ Add step
Sin pasos todavía. Un itinerario sin pasos funciona como alarma de horario: al activarse te avisa de arrancar la sesión.|No steps yet. An itinerary without steps works as a scheduled alarm: it reminds you to start the session.
Crear itinerario|Create itinerary
✦ Ofertas Vyneural Premium|✦ Vyneural Premium offers
Tu ritmo, a tu medida.|Your rhythm, your way.
Explora las frecuencias especiales y guarda tus mezclas para tus próximas sesiones. Puedes seguir escuchando gratis sin crear una cuenta.|Explore special frequencies and save mixes for your next sessions. Keep listening for free without an account.
Ver planes Premium|View Premium plans
Volver a escuchar gratis|Keep listening for free
¿Qué cambia con Premium?|What's different with Premium?
Gratis · a tu ritmo|Free · at your pace
Presets básicos, ambientes, repetir tu última sesión y compartir configuraciones.|Basic presets, ambient sounds, repeat your last session and share settings.
Premium · tu biblioteca|Premium · your library
Especiales, personalización, biblioteca de sesiones, itinerarios y alarmas.|Special presets, customization, session library, itineraries and alarms.
Todos los planes Premium incluyen lo mismo|All Premium plans include the same features
Frecuencias personalizadas y presets Especiales (Solfeggio, Schumann y más).|Custom frequencies and Special presets (Solfeggio, Schumann and more).
Elección del color de la luz de la cimática.|Choose the cymatics light color.
Guardar varias sesiones en tu cuenta para volver a ellas.|Save multiple sessions in your account to revisit them.
Itinerarios completos, alarmas ilimitadas y soporte asistido 1 a 1.|Full itineraries, unlimited alarms and one-to-one support.
Cargando planes…|Loading plans…
Compara cuánto pagarías según el tiempo de uso|Compare how much you'd pay based on use
Elige el período que quieres cubrir. Verás el total de pagos completos.|Choose the period to cover. See the total of whole payments.
Períodos mensuales:|Monthly periods:
Mensual|Monthly
Anual|Annual
De por vida|Lifetime
Ver plan|View plan
Precios web actuales; sin cupones ni prorrateos. No inicia una compra ni cancela una renovación.|Current web prices; no coupons or prorating. This does not start a purchase or cancel a renewal.
¿Dudas antes de comprar?|Questions before buying?
Mensual y anual se renuevan automáticamente. De por vida se paga una vez. Si ya compraste, inicia sesión con tu cuenta original antes de volver a pagar.|Monthly and annual renew automatically. Lifetime is a one-time payment. If you already purchased, sign into your original account before paying again.
Hablar con soporte|Talk to support
Tu cuenta Premium|Your Premium account
Crea tu cuenta gratis al elegir un plan y disfruta Premium en todos tus dispositivos.|Create a free account when choosing a plan and enjoy Premium across your devices.
Cerrar|Close
Contraseña|Password
Correo electrónico|Email address
Mostrar contraseña|Show password
Ocultar contraseña|Hide password
¿Olvidaste tu contraseña?|Forgot your password?
Recordar contraseña|Remember password
Recuperar contraseña|Recover password
Registrar|Register
Nombre de usuario|Username
Volver|Back
Reenviar correo|Resend email
Confirmar contraseña|Confirm password
Compartir sesión|Share session
Compartir por WhatsApp|Share via WhatsApp
Copiar enlace|Copy link
Más opciones|More options
Quien reciba el enlace puede abrir la configuración y empezar cuando quiera.|Anyone receiving the link can open the settings and start when ready.
Guardar esta sesión|Save this session
Enlace de sesión copiado|Session link copied
Copia este enlace:|Copy this link:
Guardar en tu cuenta|Save to your account
Conversación de soporte|Support conversation
Enviar|Send
Cerrar chat|Close chat
Escribe un mensaje|Write a message
Soporte|Support
Chat de ayuda|Help chat
Relajarse|Relax
Concentrarse|Focus
Aprender|Learn
Especiales|Specials
Descanso profundo|Deep rest
Suelta el estrés|Unwind
Foco y productividad|Focus and productivity
Memoria y retención|Memory and retention
Resonancias únicas y a tu medida|Unique resonances, your way
Autenticación|Authentication
Iniciar sesión o crear cuenta|Sign in or create account
vos@ejemplo.com|you@example.com
ej: meditador88 (letras, números, . _ -)|e.g. meditator88 (letters, numbers, . _ -)
Nombre para mostrar|Display name
Cómo te llamamos|What should we call you?
Repetir contraseña|Repeat password
Código de referido|Referral code
Ingresá el email de tu cuenta y te enviamos un enlace para restablecer la contraseña (válido por 30 minutos).|Enter your account email and we'll send a password reset link (valid for 30 minutes).
Enviar enlace|Send link
← Volver a iniciar sesión|← Back to sign in
Revisá tu correo|Check your email
Te enviamos un enlace de confirmación.|We've sent a confirmation link.
¿No llegó? Reenviar|Didn't receive it? Resend
Entendido|Got it
Tu cuenta tiene verificación en dos pasos. Abrí tu app de autenticación e ingresá el código de 6 dígitos.|Your account uses two-step verification. Open your authenticator app and enter its 6-digit code.
Código de verificación|Verification code
Es uno de los que guardaste al activar la verificación en dos pasos. Cada uno sirve una sola vez.|Use one of the codes saved when enabling two-step verification. Each works once.
Verificar|Verify
Confirmá tu correo|Confirm your email
Para proteger tu cuenta, tenés que confirmar el correo antes de iniciar sesión. Te enviamos el enlace de confirmación.|To protect your account, confirm your email before signing in. We've sent the confirmation link.
Sin backend configurado la app sigue funcionando igual: esta cuenta es opcional y solo sincroniza tus datos.|The app still works without a configured backend: the account is optional and only syncs your data.
Tu cuenta sincroniza favoritos, frecuencias y rutinas entre dispositivos.|Your account syncs favorites, frequencies and routines across devices.
Nombre de la sesión|Session name
Guarda esta mezcla en tu cuenta para repetirla o añadirla a un itinerario.|Save this mix to your account to repeat it or add it to an itinerary.
Guardar en mi cuenta|Save to my account
Cerrar oferta|Close offer
Explora Especiales, personaliza tus frecuencias y guarda tus mezclas para volver a ellas cuando quieras.|Explore Special presets, customize frequencies and save mixes for later.
Comparar planes Premium|Compare Premium plans
Seguir escuchando gratis|Keep listening for free
Predefinidas|Presets
Mis sesiones guardadas|My saved sessions
Mis frecuencias|My frequencies
Pausar sesión|Pause session
Comenzar sesión|Start session
Pantalla completa|Fullscreen
Salir de pantalla completa|Exit fullscreen
Aviso de privacidad y cookies|Privacy and cookies notice
🍪 Guardamos tus preferencias y sesiones en tu navegador. Si aceptas, también enviamos|🍪 We save your preferences and sessions in your browser. If you accept, we also send
estadísticas de uso|usage statistics
(actividad, plataforma, banda de frecuencia, duración de las reproducciones, fallos técnicos de inicio, invitaciones de registro visibles y uso del registro/acceso) para mejorar la app. Sin cuenta se agrupan por un identificador aleatorio; con cuenta, la actividad se vincula a esa cuenta. También medimos visitas a páginas públicas y rendimiento con Vercel. No enviamos audio, datos del formulario ni contenidos privados. Puedes usar la app sin aceptar.|(activity, platform, frequency band, playback duration, technical start failures, visible sign-up invitations, and sign-up/access use) to improve the app. Without an account, they are grouped by a random identifier; with an account, activity is linked to that account. We also measure public page visits and performance with Vercel. We don't send audio, form data or private content. You can use the app without accepting.
Ya estás usando Vyneural|You're already using Vyneural
La app está instalada en este dispositivo y funciona sin conexión.|The app is installed on this device and works offline.
Acceso mes a mes|Month-to-month access
Un año de acceso|One year of access
Acceso para siempre|Lifetime access
Se renueva solo cada 30 días — cancelás cuando quieras desde tu cuenta.|Auto-renews every 30 days — cancel anytime from your account.
Se renueva solo cada año — cancelás cuando quieras desde tu cuenta.|Auto-renews each year — cancel anytime from your account.
Un pago único. No se renueva porque no vence nunca.|A one-time payment. It never expires or renews.
Renovación automática; gestiona o cancela tu suscripción en Google Play.|Auto-renewal; manage or cancel your subscription in Google Play.
Ya la tenés|You already have it
Ya sos Premium|You're already Premium
Auto-renovación activa|Auto-renewal active
gestionar o cancelar|manage or cancel
Seguir con Premium|Continue with Premium
Activar plan mensual|Activate monthly plan
Activar plan anual|Activate annual plan
Obtener Premium de por vida|Get Lifetime Premium
Oferta anual|Annual offer
Oferta mensual|Monthly offer
Oferta de por vida|Lifetime offer
Precio web de referencia|Reference web price
Precio actual|Current price
Precio de por vida|Lifetime price
Precio por período|Price per period
Acceso Premium|Premium access
Todas las experiencias Premium.|All Premium experiences.
Todas las funciones Premium incluidas.|All Premium features included.
Precio web de referencia en CLP. Google Play muestra el precio final.|Reference web price in CLP. Google Play shows the final price.
Pago único|One-time payment
Acceso a todas las funciones Premium.|Access to all Premium features.
Pago único, acceso de por vida|One-time payment, lifetime access
Menos de $100 al día|Less than $100 a day
💬 Chat de soporte|💬 Support chat
Hablá en vivo con el equipo de Vyneural. Te contestamos apenas podamos — quedate tranquilo, tu conversación sigue acá si cerrás y volvés más tarde.|Chat live with the Vyneural team. We'll reply as soon as we can — your conversation stays here if you close it and return later.
Escribí tu mensaje…|Write your message…
Cerrar y calificar|Close and rate
¿Cómo fue la atención? Tu conversación se cierra al calificar.|How was the support? Your conversation closes when you submit your rating.
Valoración en estrellas|Star rating
1 estrella|1 star
2 estrellas|2 stars
3 estrellas|3 stars
4 estrellas|4 stars
5 estrellas|5 stars
Finalizar sin comentario|Finish without comment
Volver al chat|Back to chat
El chat en vivo es para cuentas Premium. Contanos qué pasó y te respondemos por correo apenas podamos.|Live chat is for Premium accounts. Tell us what happened and we'll respond by email as soon as we can.
Contanos qué problema encontraste…|Tell us what went wrong…
Enviar reporte|Send report
Sincronizando…|Syncing…
Las ondas binaurales reproducen dos frecuencias ligeramente distintas, una en cada oído. Se percibe su diferencia como un latido. Puedes explorar delta durante el descanso, theta durante la meditación, alfa para una pausa, beta para estudiar o gamma para experimentar otros ritmos. La investigación es limitada y sus resultados son mixtos; no garantiza inducir un estado mental. También hay frecuencias especiales inspiradas en la resonancia de Schumann (7,83 Hz).|Binaural beats play two slightly different frequencies, one in each ear. The difference is perceived as a beat. Explore delta during rest, theta during meditation, alpha for a pause, beta while studying or gamma to experiment with other rhythms. Research is limited and findings are mixed; it does not guarantee inducing a mental state. Special frequencies are also inspired by the Schumann resonance (7.83 Hz).
Además puedes combinar varios sonidos de ambiente a la vez —lluvia, río, bosque, pájaros, océano o fuego— generados en tiempo real y sincronizados con el latido de las ondas, para que todo respire en la misma armonía.|You can also combine several ambient sounds at once — rain, river, forest, birds, ocean or fire — generated in real time and synchronized with the beat, so everything breathes in harmony.
La portadora (frecuencia base de cada oído) cambia el timbre y la sensación subjetiva del sonido; el Δf determina la frecuencia del latido, no un resultado neurológico garantizado. La afinación de referencia de Vyneural es A = 432 Hz: las familias de portadora (528 Hz y 963 Hz Solfeggio, 136,1 Hz ancestral) se escalan sobre esa referencia, de modo que cada estado conserva su tono relativo — los presets graves suenan más graves y los agudos más agudos, siempre con el mismo latido. Su percepción depende de la frecuencia, los audífonos y cada persona. Las frecuencias de la escala Solfeggio tienen valor simbólico o cultural, sin evidencia científica de propiedades curativas ni de activación de la glándula pineal. Elige la que resuene contigo y disfruta la experiencia a tu ritmo.|The carrier (base frequency in each ear) changes the timbre and subjective sound; Δf determines the beat frequency, not a guaranteed neurological outcome. Vyneural's reference tuning is A = 432 Hz: carrier families (528 Hz and 963 Hz Solfeggio, 136.1 Hz ancestral) are scaled to that reference, so each state keeps its relative pitch — low presets sound lower and high presets higher, always with the same beat. Perception depends on frequency, headphones and the individual. Solfeggio frequencies have symbolic or cultural value, without scientific evidence of healing properties or pineal gland activation. Choose what resonates with you and enjoy at your own pace.
Frecuencias binaurales generadas en tiempo real en tu dispositivo con Web Audio API. La cuenta y las estadísticas son opcionales; no se graba audio.|Binaural frequencies generated live on your device with Web Audio API. Accounts and statistics are optional; audio is not recorded.
Frecuencias binaurales generadas en tiempo real en tu navegador con la Web Audio API.|Binaural frequencies generated live in your browser with Web Audio API.
Descargá una copia de tus preferencias, favoritos, historial, alarmas y recordatorios. Sirve para restaurarlos en otro dispositivo o si el navegador borra los datos.|Download a copy of your preferences, favorites, history, alarms and reminders. Restore them on another device or if browser data is cleared.
Vyneural usa estos permisos para seguir sonando limpio fuera de la app (pantalla bloqueada o en segundo plano) y para avisarte de los recordatorios.|Vyneural uses these permissions for reliable playback outside the app (locked screen or background) and to notify you of reminders.
La alarma no aparece en la app Reloj de tu teléfono:|The alarm does not appear in your phone's Clock app:
Android no permite escribir en la app de Reloj. La hora la dispara el reloj del sistema y Vyneural muestra su propia notificación a esa hora.|Android does not allow writing to the Clock app. The system clock triggers the alarm and Vyneural displays its own notification at that time.
En Xiaomi, Huawei o Samsung:|On Xiaomi, Huawei or Samsung:
si cierras la app con “Eliminar” desde recientes o la fuerzas a detener, Android puede no entregar la notificación. No fuerces el cierre: sal con la tecla atrás o con “Inicio”.|if you swipe the app away from recents or force-stop it, Android may not deliver the notification. Avoid force-stopping it; exit using Back or Home.
⚠️ Con la app cerrada o congelada, la notificación local no puede dispararse (límite del navegador). El respaldo del calendario sí avisa a la hora exacta. Las notificaciones con la app cerrada (Web Push) requieren sesión y servidor configurado (este texto se actualiza según el estado real).|⚠️ If the app is closed or frozen, local notifications cannot fire (browser limitation). Calendar backup can notify at the exact time. Notifications with the app closed (Web Push) require a session and configured server (this text updates according to actual status).
Compara la respuesta del modelo reducido a distintas condiciones de estímulo. Todo es|Compare the reduced model's response to different stimulus conditions. All of it is
simulación sintética|synthetic simulation
(etiquetada) y reproducible con semilla.|(labeled) and reproducible using a seed.
Sin frecuencias guardadas. Se crean desde el modo "Personalizado" del|No saved frequencies. Create them using Custom mode in the
generador|generator
o al armar un paso de tu|or when creating a step in your
itinerario|itinerary
La suscripción es opcional. Te enviaremos un correo para que la confirmes; solo después recibirás novedades y contenido. Puedes darte de baja aquí cuando quieras.|Subscribing is optional. We'll send a confirmation email; only after confirming will you receive news and content. Unsubscribe here whenever you like.
Dónde usás Vyneural y en qué estado están las notificaciones de cada uno. Cada dispositivo reporta su propio estado (APK nativa, web o PWA); tocá ✕ para olvidarlo.|See where you use Vyneural and each device's notification status. Each device reports its own state (native APK, web or PWA); tap ✕ to forget it.
Sumá un segundo paso al iniciar sesión: además de tu contraseña, un código de 6 dígitos que genera una app de autenticación en tu teléfono (Google Authenticator, Authy, 1Password, Aegis y cualquier otra compatible con TOTP). Si alguien llega a tener tu contraseña, no le alcanza.|Add a second step when signing in: besides your password, a 6-digit code from an authenticator app on your phone (Google Authenticator, Authy, 1Password, Aegis or another TOTP-compatible app). Knowing your password alone won't be enough.
Escaneá el código QR de arriba con tu app de autenticación, o abrí tu app y agregá una cuenta nueva con|Scan the QR code above using your authenticator app, or open it and add a new account with
este enlace|this link
(en el teléfono, el enlace la abre directo).|(on your phone, the link opens it directly).
Si tenés que ingresarla a mano, usá esta clave:|If entering it manually, use this key:
Tipo: basada en tiempo (TOTP) · 6 dígitos · 30 segundos.|Type: time-based (TOTP) · 6 digits · 30 seconds.
Ingresá el código que te muestra la app para confirmar.|Enter the code your app shows to confirm.
Cada vez que inicies sesión te vamos a pedir el código de tu app. Si perdés el teléfono, usá uno de tus códigos de recuperación.|Every time you sign in we'll ask for your app's code. If you lose your phone, use one of your recovery codes.
⚠️ Guardá estos códigos ahora.|⚠️ Save these codes now.
No los vas a poder volver a ver.|You won't be able to view them again.
Cada uno te deja entrar una sola vez si perdés el acceso a tu app de autenticación.|Each lets you sign in once if you lose access to your authenticator.
Para desactivarla te pedimos tu contraseña y un código: el de tu app, o uno de recuperación sin usar si ya no tenés el teléfono.|To disable it, we require your password and a code: from your app, or an unused recovery code if you no longer have your phone.
Genera un set nuevo de 10 códigos. Los anteriores dejan de servir de inmediato.|Generate a new set of 10 codes. The previous ones stop working immediately.
las alarmas se programan mediante el reloj del sistema (AlarmManager). Con los permisos necesarios, pueden sonar con la app cerrada, la pantalla bloqueada y tras un reinicio.|alarms are scheduled through the system clock (AlarmManager). With the required permissions, they can sound with the app closed, the screen locked, and after a reboot.
el recordatorio de dispositivo suena mientras la página está abierta; para avisos con la pestaña cerrada, usá el respaldo de calendario (Google Calendar o .ics) desde el modal de recordatorios. El horario de un|a device reminder sounds while the page is open; for alerts with the tab closed, use calendar backup (Google Calendar or .ics) from the reminders modal. An
es distinto: lo manda el servidor como notificación push a la hora justa, con o sin la pestaña abierta (necesita permiso de notificaciones activado).|schedule differs: the server sends a push notification at the chosen time, whether the tab is open or closed (requires notification permission).
Android utiliza las alarmas del sistema; los itinerarios sincronizados funcionan con tu cuenta en cualquiera de las plataformas.|Android uses system alarms; synced itineraries work with your account on any platform.
Un itinerario ES un día: adentro van los recordatorios de sesión de ese día (cada uno con su horario). No podés repetir el mismo día en dos itinerarios.|An itinerary IS one day: it contains that day's session reminders (each with its time). You can't use the same day in two itineraries.
Todo paso necesita un horario (desmarcá el aviso de arriba si preferís que quede solo agendado, sin notificación). Se repite cada semana en el día del itinerario; si el itinerario no tiene día, es de una sola vez.|Every step needs a time (uncheck the alert above if you only want it scheduled, without notification). It repeats weekly on the itinerary day; if the itinerary has no day, it runs once.`;
const pairs = rows.split('\n').map(row => row.split('|'));
const dictionary = new Map(pairs);
// Long-form articles are needed only on their own public information routes.
// Core UI and navigation retain every shared label; no remote translation.
let publicCatalogPromise;
export function loadPublicTranslations() {
  return publicCatalogPromise ??= import('./language-public-catalog.js').then(({PUBLIC_TRANSLATIONS}) => {
    for (const [key,value] of PUBLIC_TRANSLATIONS) {
      if (!dictionary.has(key)) dictionary.set(key,value);
    }
  }).catch(error => { publicCatalogPromise=undefined; throw error; });
}
export const normalizeStaticText = value => String(value ?? '').replace(/\s+/g, ' ').trim();
export function knownTranslation(value) { return dictionary.get(normalizeStaticText(value)); }
export function staticText(value) { return tr(value, knownTranslation(value) || value); }
