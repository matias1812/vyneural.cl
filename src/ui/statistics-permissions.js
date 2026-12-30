// One shared statistics control for the generator and the site/profile modal.
// The v5 consent is the only authority. No account or device-permission changes.
import { STATISTICS_CONSENT_KEY } from '../core/stats-consent.js';
import { tr, onLanguageChange, getLanguage } from '../core/language.js';
import './statistics-permissions.css';

import { statisticsPermissionState, setStatisticsPermission, STATISTICS_DIAGNOSTICS_KEY } from '../core/statistics-permission.js';
const text={
  title:()=>tr('Cookies y estadísticas opcionales','Cookies and optional statistics',{pt:'Cookies e estatísticas opcionais',fr:'Cookies et statistiques facultatives',de:'Cookies und optionale Statistiken',it:'Cookie e statistiche facoltative'}),
  description:()=>tr('En este dispositivo. Si aceptas, medimos actividad, reproducciones y rendimiento público para mejorar Vyneural. El almacenamiento esencial, audio y notificaciones funcionan sin estadísticas.','On this device. If you accept, we measure activity, playback and public-page performance to improve Vyneural. Essential storage, audio and notifications work without statistics.',{pt:'Neste dispositivo. Se aceitar, medimos atividade, reprodução e desempenho público para melhorar o Vyneural. O armazenamento essencial, áudio e notificações funcionam sem estatísticas.',fr:'Sur cet appareil. Si vous acceptez, nous mesurons activité, lecture et performances publiques pour améliorer Vyneural. Le stockage essentiel, l’audio et les notifications fonctionnent sans statistiques.',de:'Auf diesem Gerät. Bei Zustimmung messen wir Aktivität, Wiedergabe und öffentliche Seitenleistung zur Verbesserung von Vyneural. Notwendiger Speicher, Audio und Benachrichtigungen funktionieren ohne Statistiken.',it:'Su questo dispositivo. Se accetti, misuriamo attività, riproduzione e prestazioni pubbliche per migliorare Vyneural. Archivio essenziale, audio e notifiche funzionano senza statistiche.'}),
  active:()=>tr('Activadas','Enabled',{pt:'Ativadas',fr:'Activées',de:'Aktiviert',it:'Attive'}),
  off:()=>tr('Desactivadas','Disabled',{pt:'Desativadas',fr:'Désactivées',de:'Deaktiviert',it:'Disattivate'}),
  visit:()=>tr('Solo lo esencial esta visita','Essential only this visit',{pt:'Só o essencial nesta visita',fr:'Essentiel pour cette visite',de:'Nur notwendige Daten bei diesem Besuch',it:'Solo essenziali per questa visita'}),
  pending:()=>tr('Pendiente de confirmar','Confirmation pending',{pt:'Confirmação pendente',fr:'Confirmation en attente',de:'Bestätigung ausstehend',it:'Conferma in attesa'}),
  unavailable:()=>tr('Almacenamiento no disponible','Storage unavailable',{pt:'Armazenamento indisponível',fr:'Stockage indisponible',de:'Speicher nicht verfügbar',it:'Archivio non disponibile'}),
  accept:()=>tr('Aceptar estadísticas','Accept statistics',{pt:'Aceitar estatísticas',fr:'Accepter les statistiques',de:'Statistiken akzeptieren',it:'Accetta statistiche'}),
  reject:()=>tr('Desactivar estadísticas','Disable statistics',{pt:'Desativar estatísticas',fr:'Désactiver les statistiques',de:'Statistiken deaktivieren',it:'Disattiva statistiche'}),
  none:()=>tr('Aún no hay un envío confirmado desde este dispositivo.','No confirmed delivery from this device yet.',{pt:'Ainda não há envio confirmado deste dispositivo.',fr:'Aucun envoi confirmé depuis cet appareil.',de:'Noch keine bestätigte Übertragung von diesem Gerät.',it:'Nessun invio confermato da questo dispositivo.'}),
  queued:()=>tr('Hay estadísticas pendientes de envío en este dispositivo.','Statistics are queued for delivery on this device.',{pt:'Há estatísticas pendentes de envio neste dispositivo.',fr:'Des statistiques sont en attente d’envoi sur cet appareil.',de:'Auf diesem Gerät warten Statistiken auf die Übertragung.',it:'Ci sono statistiche in attesa di invio su questo dispositivo.'}),
  sent:()=>tr('El servidor confirmó el último envío.','The server acknowledged the last delivery.',{pt:'O servidor confirmou o último envio.',fr:'Le serveur a confirmé le dernier envoi.',de:'Der Server hat die letzte Übertragung bestätigt.',it:'Il server ha confermato l’ultimo invio.'}),
  retry:()=>tr('El último envío no fue confirmado; puede reintentarse.','The last delivery was not acknowledged; it may be retried.',{pt:'O último envio não foi confirmado; poderá ser reenviado.',fr:'Le dernier envoi n’a pas été confirmé ; il peut être retenté.',de:'Letzte Übertragung nicht bestätigt; erneuter Versuch möglich.',it:'L’ultimo invio non è stato confermato; può essere ritentato.'}),
  noSend:()=>tr('No se enviarán estadísticas opcionales.','Optional statistics will not be sent.',{pt:'Estatísticas opcionais não serão enviadas.',fr:'Aucune statistique facultative ne sera envoyée.',de:'Optionale Statistiken werden nicht gesendet.',it:'Le statistiche facoltative non verranno inviate.'}),
  error:()=>tr('No se guardó la preferencia. Revisa el almacenamiento del navegador.','Your preference was not saved. Check browser storage.',{pt:'A preferência não foi salva. Verifique o armazenamento do navegador.',fr:'Préférence non enregistrée. Vérifiez le stockage du navigateur.',de:'Einstellung nicht gespeichert. Browserspeicher prüfen.',it:'Preferenza non salvata. Controlla l’archivio del browser.'}),
};
const mounted=new WeakMap();
export function installStatisticsPermission(modal){
  if(!modal)return;
  const existing=mounted.get(modal);if(existing){existing();return;}
  const details=modal.querySelector('#perm-details');if(!details)return;
  const box=document.createElement('section');box.className='perm-diff-box statistics-permission';box.setAttribute('data-i18n-skip','');
  box.setAttribute('aria-labelledby','perm-stats-title');
  box.innerHTML=`<div class="statistics-permission-head"><h4 id="perm-stats-title"></h4><b id="perm-stats-state" class="perm-state" role="status" aria-live="polite"></b></div>
  <p id="perm-stats-desc" class="perm-intro"></p><p id="perm-stats-delivery" class="statistics-permission-delivery"></p>
  <div class="perm-actions statistics-permission-actions"><button type="button" id="perm-stats-accept" class="perm-test" aria-describedby="perm-stats-desc"></button><button type="button" id="perm-stats-reject" class="perm-test" aria-describedby="perm-stats-desc"></button></div>
  <p id="perm-stats-error" class="statistics-permission-error" role="alert" hidden></p>`;
  details.insertAdjacentElement('beforebegin',box);
  const $=id=>box.querySelector('#'+id), accept=$('perm-stats-accept'),reject=$('perm-stats-reject'),failure=$('perm-stats-error');
  function render(){
    let state;try{state=statisticsPermissionState(localStorage);}catch{state={mode:'unavailable',delivery:'none'};}
    box.lang=getLanguage();$('perm-stats-title').textContent=text.title();$('perm-stats-desc').textContent=text.description();
    const status=$('perm-stats-state');status.textContent=text[state.mode]();status.className='perm-state '+(state.mode==='active'?'ok':state.mode==='off'?'bad':'warn');
    $('perm-stats-delivery').textContent=state.mode==='active'?text[state.delivery]():text.noSend();
    accept.textContent=text.accept();reject.textContent=text.reject();
    accept.classList.toggle('hidden',state.mode==='active');reject.classList.toggle('hidden',state.mode==='off');
    accept.disabled=reject.disabled=state.mode==='unavailable';
    if(!failure.hidden)failure.textContent=text.error();
  }
  function change(accepted){
    let saved=false;try{saved=setStatisticsPermission(localStorage,accepted);}catch{}
    // Existing analytics transport and SDK listeners handle purge/change and
    // consented activity. No separate switch or server profile is introduced.
    document.dispatchEvent(new CustomEvent('vyneural:cookie-consent-changed'));
    failure.hidden=saved;failure.textContent=saved?'':text.error();render();
    const next=accepted?reject:accept;if(!next.classList.contains('hidden')&&!next.disabled)next.focus();
  }
  accept.addEventListener('click',()=>change(true));reject.addEventListener('click',()=>change(false));
  document.addEventListener('vyneural:cookie-consent-changed',render);
  document.addEventListener('vyneural:statistics-delivery',()=>{if(!modal.classList.contains('hidden'))render();});
  window.addEventListener('storage',event=>{if(event.key===null||event.key===STATISTICS_CONSENT_KEY||event.key===STATISTICS_DIAGNOSTICS_KEY)render();});
  onLanguageChange(render);mounted.set(modal,render);render();
}
