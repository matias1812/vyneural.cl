// Offline, reviewed short UI labels. Missing entries retain the Spanish original.
const rows = `
Home|Início|Accueil|Startseite|Home
Profile|Perfil|Profil|Profil|Profilo
Routine|Rotina|Routine|Routine|Routine
My routine|Minha rotina|Ma routine|Meine Routine|La mia routine
My account|Minha conta|Mon compte|Mein Konto|Il mio account
Account|Conta|Compte|Konto|Account
Sign in|Entrar|Se connecter|Anmelden|Accedi
Sign out|Sair|Se déconnecter|Abmelden|Esci
Create account|Criar conta|Créer un compte|Konto erstellen|Crea account
Create an account|Criar uma conta|Créer un compte|Konto erstellen|Crea un account
Register|Cadastrar-se|S’inscrire|Registrieren|Registrati
Log in|Entrar|Se connecter|Anmelden|Accedi
Email|E-mail|E-mail|E-Mail|Email
Password|Senha|Mot de passe|Passwort|Password
Name|Nome|Nom|Name|Nome
Save|Salvar|Enregistrer|Speichern|Salva
Cancel|Cancelar|Annuler|Abbrechen|Annulla
Close|Fechar|Fermer|Schließen|Chiudi
Continue|Continuar|Continuer|Weiter|Continua
Back|Voltar|Retour|Zurück|Indietro
Next|Próximo|Suivant|Weiter|Avanti
Settings|Configurações|Paramètres|Einstellungen|Impostazioni
Configure|Configurar|Configurer|Konfigurieren|Configura
Frequency|Frequência|Fréquence|Frequenz|Frequenza
Frequencies|Frequências|Fréquences|Frequenzen|Frequenze
Volume|Volume|Volume|Lautstärke|Volume
Duration|Duração|Durée|Dauer|Durata
Play|Reproduzir|Lire|Abspielen|Riproduci
Pause|Pausar|Pause|Pause|Pausa
Paused|Pausado|En pause|Pausiert|In pausa
Stop|Parar|Arrêter|Stoppen|Interrompi
Resume|Retomar|Reprendre|Fortsetzen|Riprendi
Share|Compartilhar|Partager|Teilen|Condividi
Save session|Salvar sessão|Enregistrer la séance|Sitzung speichern|Salva sessione
Repeat last|Repetir última|Répéter la dernière|Letzte wiederholen|Ripeti ultima
Free|Grátis|Gratuit|Kostenlos|Gratis
Premium|Premium|Premium|Premium|Premium
Favorites|Favoritos|Favoris|Favoriten|Preferiti
History|Histórico|Historique|Verlauf|Cronologia
Notifications|Notificações|Notifications|Benachrichtigungen|Notifiche
Permissions|Permissões|Autorisations|Berechtigungen|Autorizzazioni
About us|Sobre nós|À propos|Über uns|Chi siamo
FAQ|Perguntas frequentes|FAQ|FAQ|FAQ
Contact|Contato|Contact|Kontakt|Contatti
Help|Ajuda|Aide|Hilfe|Aiuto
Learn more|Saiba mais|En savoir plus|Mehr erfahren|Scopri di più
Download|Baixar|Télécharger|Herunterladen|Scarica
Open source|Código aberto|Code source ouvert|Open Source|Open source
Privacy|Privacidade|Confidentialité|Datenschutz|Privacy
Terms|Termos|Conditions|Bedingungen|Condizioni
Accept all|Aceitar tudo|Tout accepter|Alle akzeptieren|Accetta tutto
Reject|Recusar|Refuser|Ablehnen|Rifiuta
Statistics|Estatísticas|Statistiques|Statistiken|Statistiche
Necessary|Necessários|Nécessaires|Notwendig|Necessari
Save preferences|Salvar preferências|Enregistrer les préférences|Einstellungen speichern|Salva preferenze
Guided breathing|Respiração guiada|Respiration guidée|Geführte Atmung|Respirazione guidata
Inhale|Inspirar|Inspirer|Einatmen|Inspira
Hold|Segurar|Retenir|Halten|Trattieni
Exhale|Expirar|Expirer|Ausatmen|Espira
Rest|Descansar|Repos|Ruhe|Riposo
Balanced|Equilibrada|Équilibrée|Ausgeglichen|Equilibrata
Enabled|Ativada|Activée|Aktiviert|Attiva
Disabled|Desativada|Désactivée|Deaktiviert|Disattiva
Ready to start|Pronto para começar|Prêt à commencer|Bereit zum Start|Pronto per iniziare
Pause guide|Pausar guia|Mettre le guide en pause|Anleitung pausieren|Metti in pausa la guida
Resume guide|Retomar guia|Reprendre le guide|Anleitung fortsetzen|Riprendi la guida
Focus|Foco|Concentration|Fokus|Concentrazione
Relaxation|Relaxamento|Relaxation|Entspannung|Rilassamento
Sleep|Sono|Sommeil|Schlaf|Sonno
Meditation|Meditação|Méditation|Meditation|Meditazione
Vitality|Vitalidade|Vitalité|Vitalität|Vitalità
Study|Estudar|Étudier|Lernen|Studiare
Calm|Calma|Calme|Ruhe|Calma
Rain|Chuva|Pluie|Regen|Pioggia
Ocean|Oceano|Océan|Ozean|Oceano
Wind|Vento|Vent|Wind|Vento
Forest|Floresta|Forêt|Wald|Foresta
White noise|Ruído branco|Bruit blanc|Weißes Rauschen|Rumore bianco
Pink noise|Ruído rosa|Bruit rose|Rosa Rauschen|Rumore rosa
Brown noise|Ruído marrom|Bruit brun|Braunes Rauschen|Rumore marrone
Ambient sounds|Sons ambientes|Sons ambiants|Umgebungsgeräusche|Suoni ambientali
Waveform|Forma de onda|Forme d’onde|Wellenform|Forma d’onda
Sine|Senoidal|Sinusoïde|Sinus|Sinusoide
Triangle|Triangular|Triangle|Dreieck|Triangolare
Square|Quadrada|Carrée|Rechteck|Quadra
Sawtooth|Dente de serra|Dents de scie|Sägezahn|Dente di sega
Session name|Nome da sessão|Nom de la séance|Sitzungsname|Nome della sessione
Carrier (Hz)|Portadora (Hz)|Porteuse (Hz)|Träger (Hz)|Portante (Hz)
Beat (Hz)|Batimento (Hz)|Battement (Hz)|Schwebung (Hz)|Battimento (Hz)
Condition|Condição|Condition|Bedingung|Condizione
Duration in seconds (0 = unlimited)|Duração em segundos (0 = ilimitado)|Durée en secondes (0 = illimitée)|Dauer in Sekunden (0 = unbegrenzt)|Durata in secondi (0 = illimitata)
Ambient volume (%)|Volume ambiente (%)|Volume ambiant (%)|Umgebungslautstärke (%)|Volume ambientale (%)
Shared configuration|Configuração compartilhada|Configuration partagée|Gemeinsame Konfiguration|Configurazione condivisa
Ambient mix|Mix de ambientes|Mix ambiant|Umgebungsmix|Mix ambientale
Apply changes for everyone|Aplicar alterações para todos|Appliquer à tous|Änderungen für alle übernehmen|Applica modifiche per tutti
Changes scheduled…|Alterações agendadas…|Modifications programmées…|Änderungen geplant…|Modifiche programmate…
Saving…|Salvando…|Enregistrement…|Speichern…|Salvataggio…
Offline. Wait before editing.|Sem conexão. Aguarde para editar.|Hors ligne. Attendez avant de modifier.|Offline. Bitte vor dem Bearbeiten warten.|Offline. Attendi prima di modificare.
Changes apply to all compatible devices at the same time. Master volume stays personal.|As alterações são aplicadas simultaneamente a todos os dispositivos compatíveis. O volume principal é pessoal.|Les modifications s’appliquent simultanément à tous les appareils compatibles. Le volume principal reste personnel.|Änderungen gelten gleichzeitig für alle kompatiblen Geräte. Die Hauptlautstärke bleibt individuell.|Le modifiche si applicano simultaneamente a tutti i dispositivi compatibili. Il volume principale resta personale.
Friends|Amigos|Amis|Freunde|Amici
Add friend|Adicionar amigo|Ajouter un ami|Freund hinzufügen|Aggiungi amico
Invite by name and code|Convidar por nome e código|Inviter par nom et code|Mit Namen und Code einladen|Invita per nome e codice
Invite|Convidar|Inviter|Einladen|Invita
Join|Participar|Rejoindre|Beitreten|Partecipa
Create Jam|Criar Jam|Créer un Jam|Jam erstellen|Crea Jam
Join Jam|Entrar no Jam|Rejoindre un Jam|Jam beitreten|Partecipa al Jam
Leave Jam|Sair do Jam|Quitter le Jam|Jam verlassen|Lascia il Jam
Copy|Copiar|Copier|Kopieren|Copia
Copied|Copiado|Copié|Kopiert|Copiato
Generator|Gerador|Générateur|Generator|Generatore
Sleep, meditate and focus with sound|Durma, medite e concentre-se com som|Dormez, méditez et concentrez-vous avec le son|Schlafen, meditieren und konzentrieren mit Klang|Dormi, medita e concentrati con il suono
43 frequency states|43 estados de frequência|43 états de fréquence|43 Frequenzzustände|43 stati di frequenza
26 free presets|26 predefinições gratuitas|26 préréglages gratuits|26 kostenlose Voreinstellungen|26 preset gratuiti
On your device|No seu dispositivo|Sur votre appareil|Auf deinem Gerät|Sul tuo dispositivo
Keep listening for free|Continue ouvindo gratuitamente|Continuer à écouter gratuitement|Kostenlos weiterhören|Continua ad ascoltare gratis
Explore|Explorar|Explorer|Entdecken|Esplora
Share session|Compartilhar sessão|Partager la séance|Sitzung teilen|Condividi sessione
Repeat last session|Repetir última sessão|Répéter la dernière séance|Letzte Sitzung wiederholen|Ripeti ultima sessione
Language|Idioma|Langue|Sprache|Lingua
Automatic|Automático|Automatique|Automatisch|Automatico
Some details and legal originals remain in Spanish.|Alguns detalhes e textos legais originais permanecem em espanhol.|Certains détails et textes juridiques originaux restent en espagnol.|Einige Details und Rechtstexte bleiben auf Spanisch.|Alcuni dettagli e testi legali originali restano in spagnolo.
Gentle pulse|Pulso suave|Pulsation douce|Sanfter Puls|Battito dolce
Balance|Equilíbrio|Équilibre|Gleichgewicht|Equilibrio
Serenity|Serenidade|Sérénité|Gelassenheit|Serenità
Steady calm|Calma sustentada|Calme constant|Anhaltende Ruhe|Calma costante
Gentle wave|Onda suave|Vague douce|Sanfte Welle|Onda dolce
Quiet pause|Pausa tranquila|Pause paisible|Ruhige Pause|Pausa tranquilla
Cadence|Cadência|Cadence|Kadenz|Cadenza
Classic box|Quadrada clássica|Carrée classique|Klassische Boxatmung|Quadrata classica
Breeze|Brisa|Brise|Brise|Brezza
Flow|Fluxo|Flux|Fluss|Flusso
Tide|Maré|Marée|Gezeiten|Marea
Horizon|Horizonte|Horizon|Horizont|Orizzonte
Descent|Descida|Descente|Abstieg|Discesa
Gentle box|Quadrada suave|Carrée douce|Sanfte Boxatmung|Quadrata dolce
Follow the rising line|Siga a linha ascendente|Suivez la ligne ascendante|Folge der steigenden Linie|Segui la linea in salita
Follow the falling line|Siga a linha descendente|Suivez la ligne descendante|Folge der fallenden Linie|Segui la linea in discesa
Only hold if comfortable; breathe if needed.|Segure apenas se for confortável; respire se precisar.|Retenez uniquement si cela reste confortable ; respirez si nécessaire.|Halte nur an, wenn es angenehm ist; atme bei Bedarf.|Trattieni solo se è confortevole; respira se necessario.
Optional pause; do not force it|Pausa opcional; sem forçar|Pause facultative ; ne forcez pas|Optionale Pause; nicht erzwingen|Pausa facoltativa; non forzare
Deep sleep|Sono profundo|Sommeil profond|Tiefschlaf|Sonno profondo
Energy|Energia|Énergie|Energie|Energia
Creativity|Criatividade|Créativité|Kreativität|Creatività
Learning|Aprendizagem|Apprentissage|Lernen|Apprendimento
Schumann resonance|Ressonância Schumann|Résonance de Schumann|Schumann-Resonanz|Risonanza di Schumann
Light sleep|Sono leve|Sommeil léger|Leichter Schlaf|Sonno leggero
Depth|Profundidade|Profondeur|Tiefe|Profondità
Intuition|Intuição|Intuition|Intuition|Intuizione
Clarity|Clareza|Clarté|Klarheit|Chiarezza
Alertness|Alerta|Vigilance|Wachheit|Vigilanza
Memory|Memória|Mémoire|Gedächtnis|Memoria
Harmony|Harmonia|Harmonie|Harmonie|Armonia
Wake up|Despertar|Réveil|Aufwachen|Risveglio
Deep focus|Foco profundo|Concentration profonde|Tiefe Konzentration|Concentrazione profonda
Renewal|Renovação|Renouveau|Erneuerung|Rinnovamento
Inner silence|Silêncio interior|Silence intérieur|Innere Stille|Silenzio interiore
Clear vision|Visão clara|Vision claire|Klare Sicht|Visione chiara
Peace|Paz|Paix|Frieden|Pace
Custom|Personalizado|Personnalisé|Benutzerdefiniert|Personalizzato
Design your own frequency|Crie sua própria frequência|Créez votre propre fréquence|Gestalte deine eigene Frequenz|Crea la tua frequenza
Release|Liberação|Libération|Loslassen|Liberazione
Change|Mudança|Changement|Veränderung|Cambiamento
Transformation|Transformação|Transformation|Transformation|Trasformazione
Connection|Conexão|Connexion|Verbindung|Connessione
Expression|Expressão|Expression|Ausdruck|Espressione
Divine|Divino|Divin|Göttlich|Divino
Presence|Presença|Présence|Präsenz|Presenza
3737 Hz · Stillness|3737 Hz · Quietude|3737 Hz · Quiétude|3737 Hz · Stille|3737 Hz · Quiete
Stereo sine tones: 3737 Hz left, 3741 Hz right, 4 Hz difference. Reduced level; listen at a comfortable volume. Perceived beats and specific effects are not guaranteed.|Tons senoidais estéreo: 3737 Hz à esquerda, 3741 Hz à direita, diferença de 4 Hz. Nível reduzido; ouça em volume confortável. Não há garantia de perceber batimentos ou efeitos específicos.|Sons sinusoïdaux stéréo : 3737 Hz à gauche, 3741 Hz à droite, écart de 4 Hz. Niveau réduit ; écoutez à un volume confortable. La perception de battements et les effets spécifiques ne sont pas garantis.|Stereo-Sinustöne: 3737 Hz links, 3741 Hz rechts, 4 Hz Differenz. Reduzierter Pegel; hören Sie in angenehmer Lautstärke. Wahrgenommene Beats und spezifische Wirkungen sind nicht garantiert.|Toni sinusoidali stereo: 3737 Hz a sinistra, 3741 Hz a destra, differenza di 4 Hz. Livello ridotto; ascolta a un volume confortevole. Battimenti percepiti ed effetti specifici non sono garantiti.
Left: 3737 Hz · Right: 3741 Hz · Stereo difference: 4 Hz|Esquerda: 3737 Hz · Direita: 3741 Hz · Diferença estéreo: 4 Hz|Gauche : 3737 Hz · Droite : 3741 Hz · Écart stéréo : 4 Hz|Links: 3737 Hz · Rechts: 3741 Hz · Stereodifferenz: 4 Hz|Sinistra: 3737 Hz · Destra: 3741 Hz · Differenza stereo: 4 Hz
Stereo · 4 Hz|Estéreo · 4 Hz|Stéréo · 4 Hz|Stereo · 4 Hz|Stereo · 4 Hz
Stereo difference|Diferença estéreo|Écart stéréo|Stereodifferenz|Differenza stereo
This fixed preset is available in Premium Specials only.|Este preset fixo está disponível apenas em Especiais Premium.|Ce préréglage fixe est disponible uniquement dans Spéciaux Premium.|Dieses feste Preset ist nur in Premium-Spezial verfügbar.|Questo preset fisso è disponibile solo in Speciali Premium.
Tonal depth|Profundidade tonal|Profondeur tonale|Klangtiefe|Profondità tonale
Sound immersion|Imersão sonora|Immersion sonore|Klangimmersion|Immersione sonora
Your routine, your way|Sua rotina, do seu jeito|Votre routine, à votre façon|Deine Routine, auf deine Art|La tua routine, a modo tuo
Compare plans|Comparar planos|Comparer les offres|Tarife vergleichen|Confronta i piani
Monthly|Mensal|Mensuel|Monatlich|Mensile
Annual|Anual|Annuel|Jährlich|Annuale
Lifetime|Vitalício|À vie|Lebenslang|A vita
Payment|Pagamento|Paiement|Zahlung|Pagamento
Subscription|Assinatura|Abonnement|Abonnement|Abbonamento
Manage subscription|Gerenciar assinatura|Gérer l’abonnement|Abonnement verwalten|Gestisci abbonamento
Forgot password?|Esqueceu a senha?|Mot de passe oublié ?|Passwort vergessen?|Password dimenticata?
Confirm password|Confirmar senha|Confirmer le mot de passe|Passwort bestätigen|Conferma password
Remove|Remover|Supprimer|Entfernen|Rimuovi
Delete|Excluir|Supprimer|Löschen|Elimina
Edit|Editar|Modifier|Bearbeiten|Modifica
Loading…|Carregando…|Chargement…|Laden…|Caricamento…
Try again|Tentar novamente|Réessayer|Erneut versuchen|Riprova
Benefits|Benefícios|Bienfaits|Vorteile|Benefici
Frequently asked questions|Perguntas frequentes|Questions fréquentes|Häufig gestellte Fragen|Domande frequenti
Your routine|Sua rotina|Votre routine|Deine Routine|La tua routine
Admin panel|Painel administrativo|Panneau administrateur|Administrationsbereich|Pannello amministrativo
Open menu|Abrir menu|Ouvrir le menu|Menü öffnen|Apri menu
Close menu|Fechar menu|Fermer le menu|Menü schließen|Chiudi menu
Main navigation|Navegação principal|Navigation principale|Hauptnavigation|Navigazione principale
App navigation|Navegação do aplicativo|Navigation de l’application|App-Navigation|Navigazione dell’app
App menu|Menu do aplicativo|Menu de l’application|App-Menü|Menu dell’app
Skip to content|Pular para o conteúdo|Aller au contenu|Zum Inhalt springen|Vai al contenuto
Breadcrumbs|Trilha de navegação|Fil d’Ariane|Brotkrümelnavigation|Percorso di navigazione
Tuning frequencies|Sintonizando frequências|Réglage des fréquences|Frequenzen abstimmen|Sintonizzazione delle frequenze
Binaural beats|Batimentos binaurais|Battements binauraux|Binaurale Beats|Battiti binaurali
Get started|Começar|Commencer|Loslegen|Inizia
Get started →|Começar →|Commencer →|Loslegen →|Inizia →
Listen free →|Ouvir grátis →|Écouter gratuitement →|Kostenlos hören →|Ascolta gratis →
See benefits|Ver benefícios|Voir les bienfaits|Vorteile ansehen|Scopri i benefici
How to get started|Como começar|Comment commencer|Erste Schritte|Come iniziare
Binaural beats generated live on your device. Choose your goal, put on headphones and find a comfortable rhythm for today's practice.|Batimentos binaurais gerados em tempo real no seu dispositivo. Escolha seu objetivo, coloque fones de ouvido e encontre um ritmo confortável para a prática de hoje.|Battements binauraux générés en direct sur votre appareil. Choisissez votre objectif, mettez un casque et trouvez un rythme confortable pour votre pratique du jour.|Binaurale Beats werden live auf deinem Gerät erzeugt. Wähle dein Ziel, setze Kopfhörer auf und finde einen angenehmen Rhythmus für deine heutige Übung.|Battiti binaurali generati in tempo reale sul tuo dispositivo. Scegli il tuo obiettivo, indossa le cuffie e trova un ritmo confortevole per la pratica di oggi.
Explore binaural beats and guided breathing at your own pace. Choose your goal, put on headphones and start listening free, no account needed.|Explore batimentos binaurais e respiração guiada no seu ritmo. Escolha seu objetivo, coloque fones e ouça grátis, sem conta.|Explorez les battements binauraux et la respiration guidée à votre rythme. Choisissez votre objectif, mettez un casque et écoutez gratuitement, sans compte.|Entdecke binaurale Beats und geführte Atmung in deinem Tempo. Wähle dein Ziel, setze Kopfhörer auf und höre kostenlos, ohne Konto.|Esplora i battiti binaurali e la respirazione guidata al tuo ritmo. Scegli il tuo obiettivo, indossa le cuffie e ascolta gratis, senza account.
Forgot your password?|Esqueceu sua senha?|Mot de passe oublié ?|Passwort vergessen?|Hai dimenticato la password?
Sign in / Create account|Entrar / Criar conta|Se connecter / Créer un compte|Anmelden / Konto erstellen|Accedi / Crea account
Organize your week.|Organize sua semana.|Organisez votre semaine.|Organisiere deine Woche.|Organizza la tua settimana.
Try a free session|Experimente uma sessão grátis|Essayer une séance gratuite|Kostenlose Sitzung ausprobieren|Prova una sessione gratuita
Compare what Premium includes|Compare o que Premium inclui|Comparer les avantages Premium|Premium-Leistungen vergleichen|Confronta i vantaggi Premium
Follow a comfortable rhythm. You can skip holds; stop if you feel dizzy or uncomfortable.|Siga um ritmo confortável. Você pode pular as pausas; pare se sentir tontura ou desconforto.|Suivez un rythme confortable. Vous pouvez ignorer les pauses ; arrêtez en cas de vertige ou d’inconfort.|Folge einem angenehmen Rhythmus. Du kannst Haltephasen überspringen; höre bei Schwindel oder Unwohlsein auf.|Segui un ritmo confortevole. Puoi saltare le pause; fermati in caso di vertigini o fastidio.
Follow your own pace, without forcing.|Siga seu próprio ritmo, sem forçar.|Suivez votre rythme, sans forcer.|Folge deinem eigenen Rhythmus, ohne Zwang.|Segui il tuo ritmo, senza forzare.
Accept|Aceitar|Accepter|Akzeptieren|Accetta
Decline|Recusar|Refuser|Ablehnen|Rifiuta
Your Jam ID|Seu ID de Jam|Votre identifiant Jam|Deine Jam-ID|Il tuo ID Jam
Jam name and code|Nome e código Jam|Nom et code Jam|Jam-Name und Code|Nome e codice Jam
Send request|Enviar solicitação|Envoyer une demande|Anfrage senden|Invia richiesta
Block|Bloquear|Bloquer|Blockieren|Blocca
Refresh list|Atualizar lista|Actualiser la liste|Liste aktualisieren|Aggiorna elenco
My friends|Meus amigos|Mes amis|Meine Freunde|I miei amici
Incoming requests|Solicitações recebidas|Demandes reçues|Eingehende Anfragen|Richieste ricevute
Outgoing requests|Solicitações enviadas|Demandes envoyées|Gesendete Anfragen|Richieste inviate
Blocked accounts|Contas bloqueadas|Comptes bloqués|Blockierte Konten|Account bloccati
ID copied.|ID copiado.|Identifiant copié.|ID kopiert.|ID copiato.
Could not copy automatically.|Não foi possível copiar automaticamente.|Impossible de copier automatiquement.|Automatisches Kopieren nicht möglich.|Impossibile copiare automaticamente.
Nothing here yet.|Nada por aqui ainda.|Rien pour le moment.|Noch nichts vorhanden.|Ancora niente.
Loading.|Carregando.|Chargement.|Laden.|Caricamento.
Could not load Friends. Try again.|Não foi possível carregar amigos. Tente novamente.|Impossible de charger les amis. Réessayez.|Freunde konnten nicht geladen werden. Erneut versuchen.|Impossibile caricare gli amici. Riprova.
Request accepted.|Solicitação aceita.|Demande acceptée.|Anfrage angenommen.|Richiesta accettata.
Request sent.|Solicitação enviada.|Demande envoyée.|Anfrage gesendet.|Richiesta inviata.
Relationship removed.|Relação removida.|Relation supprimée.|Beziehung entfernt.|Relazione rimossa.
Request declined.|Solicitação recusada.|Demande refusée.|Anfrage abgelehnt.|Richiesta rifiutata.
Request cancelled.|Solicitação cancelada.|Demande annulée.|Anfrage storniert.|Richiesta annullata.
Account blocked.|Conta bloqueada.|Compte bloqué.|Konto blockiert.|Account bloccato.
Account unblocked.|Conta desbloqueada.|Compte débloqué.|Konto entsperrt.|Account sbloccato.
Cancel request|Cancelar solicitação|Annuler la demande|Anfrage stornieren|Annulla richiesta
Remove friend|Remover amigo|Supprimer un ami|Freund entfernen|Rimuovi amico
Unblock|Desbloquear|Débloquer|Entsperren|Sblocca
Block this account?|Bloquear esta conta?|Bloquer ce compte ?|Dieses Konto blockieren?|Bloccare questo account?
Remove this friend?|Remover esse amigo?|Supprimer cet ami ?|Diesen Freund entfernen?|Rimuovere questo amico?
Too many attempts. Wait a minute.|Muitas tentativas. Aguarde um minuto.|Trop de tentatives. Attendez une minute.|Zu viele Versuche. Warte eine Minute.|Troppi tentativi. Attendi un minuto.
Your session expired. Sign in again.|Sua sessão expirou. Entre novamente.|Votre session a expiré. Reconnectez-vous.|Deine Sitzung ist abgelaufen. Melde dich erneut an.|La sessione è scaduta. Accedi di nuovo.
Add someone using their Jam ID. You become friends only if the other person accepts.|Adicione alguém com seu ID de Jam. A amizade só é criada se a outra pessoa aceitar.|Ajoutez quelqu’un avec son identifiant Jam. Vous devenez amis seulement si cette personne accepte.|Füge jemanden mit der Jam-ID hinzu. Ihr werdet erst Freunde, wenn die andere Person annimmt.|Aggiungi qualcuno tramite il suo ID Jam. Diventate amici solo se l’altra persona accetta.
Share only this name and code; you do not need to share your email.|Compartilhe apenas este nome e código; não é necessário compartilhar seu e-mail.|Partagez uniquement ce nom et ce code ; vous n’avez pas besoin de partager votre e-mail.|Teile nur diesen Namen und Code; deine E-Mail-Adresse ist nicht nötig.|Condividi solo questo nome e codice; non devi condividere la tua email.
Frequency 1 ·|Frequência 1 ·|Fréquence 1 ·|Frequenz 1 ·|Frequenza 1 ·
Frequency 2 ·|Frequência 2 ·|Fréquence 2 ·|Frequenz 2 ·|Frequenza 2 ·
Brain · beat|Cérebro · batimento|Cerveau · battement|Gehirn · Schwebung|Cervello · battimento
We use essential storage and, if you accept, usage statistics to improve Vyneural.|Usamos armazenamento essencial e, se você aceitar, estatísticas de uso para melhorar o Vyneural.|Nous utilisons un stockage essentiel et, si vous acceptez, des statistiques d’usage pour améliorer Vyneural.|Wir nutzen notwendigen Speicher und mit deiner Zustimmung Nutzungsstatistiken, um Vyneural zu verbessern.|Usiamo la memorizzazione essenziale e, se accetti, statistiche d’uso per migliorare Vyneural.
Privacy and cookies notice|Aviso de privacidade e cookies|Avis de confidentialité et cookies|Datenschutz- und Cookie-Hinweis|Informativa sulla privacy e sui cookie
Privacy policy|Política de privacidade|Politique de confidentialité|Datenschutzerklärung|Informativa sulla privacy
Accept statistics|Aceitar estatísticas|Accepter les statistiques|Statistiken akzeptieren|Accetta statistiche
Essential only for this visit|Só o essencial nesta visita|L’essentiel pour cette visite|Nur notwendige für diesen Besuch|Solo essenziali per questa visita
Do not ask again|Não perguntar novamente|Ne plus demander|Nicht mehr fragen|Non chiedere più
Manage cookies|Gerenciar cookies|Gérer les cookies|Cookies verwalten|Gestisci cookie
How has your experience with Vyneural been?|Como tem sido sua experiência com o Vyneural?|Comment se passe votre expérience avec Vyneural ?|Wie war deine Erfahrung mit Vyneural?|Com’è stata la tua esperienza con Vyneural?
Your feedback, positive or critical, helps us improve. It is completely optional.|Sua opinião, positiva ou crítica, nos ajuda a melhorar. É totalmente opcional.|Votre avis, positif ou critique, nous aide à nous améliorer. Il est entièrement facultatif.|Dein Feedback, positiv oder kritisch, hilft uns, besser zu werden. Es ist vollkommen freiwillig.|La tua opinione, positiva o critica, ci aiuta a migliorare. È del tutto facoltativa.
Write a review on Vyneural|Escrever uma avaliação no Vyneural|Écrire un avis sur Vyneural|Bewertung auf Vyneural schreiben|Scrivi una recensione su Vyneural
Review on Google Play ↗|Avaliar no Google Play ↗|Donner un avis sur Google Play ↗|Auf Google Play bewerten ↗|Recensisci su Google Play ↗
Not now|Agora não|Pas maintenant|Jetzt nicht|Non ora
Your rating|Sua avaliação|Votre note|Deine Bewertung|La tua valutazione
Review for the website|Avaliação para o site|Avis pour le site|Bewertung für die Website|Recensione per il sito
I agree to publish my rating and review on Vyneural with my public account name (if I have no display name or username, the part of my email before @).|Concordo em publicar minha avaliação e comentário no Vyneural com o nome público da minha conta (se não tiver nome de perfil nem nome de usuário, a parte do meu e-mail antes de @).|J’accepte la publication de ma note et de mon avis sur Vyneural avec le nom public de mon compte (si je n’ai ni nom de profil ni nom d’utilisateur, la partie de mon e-mail avant @).|Ich stimme zu, meine Bewertung und Rezension auf Vyneural zusammen mit meinem öffentlichen Kontonamen zu veröffentlichen (falls kein Profil- oder Benutzername vorhanden ist, der Teil meiner E-Mail-Adresse vor @).|Acconsento a pubblicare la mia valutazione e recensione su Vyneural con il nome pubblico del mio account (se non ho né nome del profilo né nome utente, la parte della mia email prima di @).
Publish on Vyneural|Publicar no Vyneural|Publier sur Vyneural|Auf Vyneural veröffentlichen|Pubblica su Vyneural
Publishing on the website requires an account with a verified email. You can review on Google Play without using this form.|Publicar no site exige uma conta com e-mail verificado. Você pode avaliar no Google Play sem usar este formulário.|La publication sur le site nécessite un compte avec un e-mail vérifié. Vous pouvez donner un avis sur Google Play sans utiliser ce formulaire.|Zum Veröffentlichen auf der Website ist ein Konto mit bestätigter E-Mail erforderlich. Du kannst Google Play ohne dieses Formular bewerten.|Per pubblicare sul sito serve un account con email verificata. Puoi recensire su Google Play senza usare questo modulo.
This review is used only if you choose to publish it on Vyneural. Google Play opens its own listing and you decide what to share there.|Este comentário só é utilizado se você optar por publicá-lo no Vyneural. O Google Play abre sua própria página e você decide o que compartilhar lá.|Cet avis est utilisé uniquement si vous choisissez de le publier sur Vyneural. Google Play ouvre sa propre fiche et vous décidez quoi y partager.|Die Rezension wird nur verwendet, wenn du sie auf Vyneural veröffentlichen möchtest. Google Play öffnet seinen eigenen Eintrag; du entscheidest, was du dort teilst.|Questa recensione viene utilizzata solo se scegli di pubblicarla su Vyneural. Google Play apre la propria scheda e decidi tu cosa condividere lì.
Thank you for your feedback. It has been published on Vyneural.|Obrigado pela sua opinião. Ela foi publicada no Vyneural.|Merci pour votre avis. Il a été publié sur Vyneural.|Danke für dein Feedback. Es wurde auf Vyneural veröffentlicht.|Grazie per la tua opinione. È stata pubblicata su Vyneural.
We could not confirm publication. Check the reviews before trying again.|Não foi possível confirmar a publicação. Verifique as avaliações antes de tentar novamente.|Nous n’avons pas pu confirmer la publication. Vérifiez les avis avant de réessayer.|Die Veröffentlichung konnte nicht bestätigt werden. Prüfe die Rezensionen vor einem weiteren Versuch.|Non abbiamo potuto confermare la pubblicazione. Controlla le recensioni prima di riprovare.
Choose 1 to 5 stars, write 3 to 1000 characters and confirm public publication.|Escolha de 1 a 5 estrelas, escreva de 3 a 1000 caracteres e confirme a publicação pública.|Choisissez de 1 à 5 étoiles, écrivez de 3 à 1000 caractères et confirmez la publication publique.|Wähle 1 bis 5 Sterne, schreibe 3 bis 1000 Zeichen und bestätige die öffentliche Veröffentlichung.|Scegli da 1 a 5 stelle, scrivi da 3 a 1000 caratteri e conferma la pubblicazione pubblica.
Select a friend|Selecione um amigo|Sélectionner un ami|Freund auswählen|Seleziona un amico
Your ID:|Seu ID:|Votre identifiant :|Deine ID:|Il tuo ID:
Invite friend|Convidar amigo|Inviter un ami|Freund einladen|Invita amico
Refresh|Atualizar|Actualiser|Aktualisieren|Aggiorna
Add by name and code|Adicionar por nome e código|Ajouter par nom et code|Mit Namen und Code hinzufügen|Aggiungi con nome e codice
Manage requests in Profile. Only accepted friends appear in this list.|Gerencie solicitações no Perfil. Só amigos aceitos aparecem nesta lista.|Gérez les demandes dans le profil. Seuls les amis acceptés figurent dans cette liste.|Verwalte Anfragen im Profil. Nur bestätigte Freunde erscheinen in dieser Liste.|Gestisci le richieste nel profilo. Solo gli amici accettati appaiono in questo elenco.
Loading friends…|Carregando amigos…|Chargement des amis…|Freunde werden geladen…|Caricamento amici…
You have no accepted friends yet.|Você ainda não tem amigos aceitos.|Vous n’avez pas encore d’amis acceptés.|Du hast noch keine bestätigten Freunde.|Non hai ancora amici accettati.
Could not load friends. Refresh to retry.|Não foi possível carregar os amigos. Atualize para tentar novamente.|Impossible de charger les amis. Actualisez pour réessayer.|Freunde konnten nicht geladen werden. Aktualisiere, um es erneut zu versuchen.|Impossibile caricare gli amici. Aggiorna per riprovare.
Could not copy.|Não foi possível copiar.|Impossible de copier.|Kopieren nicht möglich.|Impossibile copiare.
Enter a full name and code.|Insira nome e código completos.|Saisissez un nom et un code complets.|Gib den vollständigen Namen und Code ein.|Inserisci nome e codice completi.
Invitation sent to|Convite enviado para|Invitation envoyée à|Einladung gesendet an|Invito inviato a
Combined frequency must not exceed 20000 Hz.|A frequência combinada não pode exceder 20000 Hz.|La fréquence combinée ne doit pas dépasser 20000 Hz.|Die kombinierte Frequenz darf 20000 Hz nicht überschreiten.|La frequenza combinata non deve superare 20000 Hz.
Binaural|Binaural|Binaural|Binaural|Binaurale
Pure tone|Tom puro|Son pur|Reinton|Tono puro
Noise|Ruído|Bruit|Rauschen|Rumore
Amplitude modulation|Modulação de amplitude|Modulation d’amplitude|Amplitudenmodulation|Modulazione di ampiezza
No stimulus|Sem estímulo|Sans stimulus|Kein Reiz|Nessuno stimolo
River|Rio|Rivière|Fluss|Fiume
Birds|Pássaros|Oiseaux|Vögel|Uccelli
Fire|Fogo|Feu|Feuer|Fuoco
Participant limit (including host)|Limite de participantes (incluindo anfitrião)|Limite de participants (hôte compris)|Teilnehmerlimit (einschließlich Host)|Limite partecipanti (host incluso)
Save limit|Salvar limite|Enregistrer la limite|Limit speichern|Salva limite
Start Jam with this session|Iniciar Jam com esta sessão|Démarrer un Jam avec cette séance|Jam mit dieser Sitzung starten|Avvia Jam con questa sessione
Invitations|Convites|Invitations|Einladungen|Inviti
Name and code|Nome e código|Nom et code|Name und Code|Nome e codice
Guests|Convidados|Invités|Gäste|Ospiti
Play Jam|Reproduzir Jam|Lire le Jam|Jam abspielen|Riproduci Jam
Pause Jam|Pausar Jam|Mettre le Jam en pause|Jam pausieren|Metti in pausa Jam
Disconnect this device|Desconectar este dispositivo|Déconnecter cet appareil|Dieses Gerät trennen|Disconnetti questo dispositivo
End Jam for everyone|Encerrar Jam para todos|Terminer le Jam pour tous|Jam für alle beenden|Termina Jam per tutti
Open my Jam|Abrir meu Jam|Ouvrir mon Jam|Mein Jam öffnen|Apri il mio Jam
Session invitations|Convites de sessão|Invitations aux séances|Sitzungseinladungen|Inviti alle sessioni
Invite someone to listen to this session with you.|Convide alguém para ouvir esta sessão com você.|Invitez quelqu’un à écouter cette séance avec vous.|Lade jemanden ein, diese Sitzung mit dir anzuhören.|Invita qualcuno ad ascoltare questa sessione con te.
You are the host|Você é o anfitrião|Vous êtes l’hôte|Du bist Host|Sei l’host
Host:|Anfitrião:|Hôte :|Host:|Host:
Participant|Participante|Participant|Teilnehmer|Partecipante
Essential only this visit|Só o essencial nesta visita|L’essentiel pour cette visite|Nur notwendige für diesen Besuch|Solo essenziali per questa visita
`;
const normalize = value => String(value ?? '').replace(/\s+/g,' ').trim();
const table = new Map(rows.split('\n').map(line=>line.trim()).filter(Boolean).map(row=>{
  const [en,pt,fr,de,it] = row.split('|');
  return [normalize(en), {pt,fr,de,it}];
}));
export const additionalLocaleCount = table.size;
export function additionalTranslation(english, locale) {
  if (typeof english !== 'string') return undefined;
  const key = normalize(english);
  let result = table.get(key)?.[locale];
  if (!result) {
    // Preserve the fixed decorations and frequency units of trusted preset labels.
    const match = key.match(/^(\d+ Hz · )(.+)$/u);
    if (match && table.has(match[2])) result = match[1] + table.get(match[2])[locale];
  }
  if (!result) return undefined;
  return english.match(/^\s*/)[0] + result + english.match(/\s*$/)[0];
}

