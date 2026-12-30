import { request } from '../api/client.js';
import { friendSubject } from '../api/friends.js';
import { tr, onLanguageChange } from '../core/language.js';
import './jam-handle.css';

const strings = {
  edit: ['Cambiar código', 'Change code', {pt:'Alterar código',fr:'Modifier le code',de:'Code ändern',it:'Modifica codice'}],
  label: ['Código de cuatro dígitos', 'Four-digit code', {pt:'Código de quatro dígitos',fr:'Code à quatre chiffres',de:'Vierstelliger Code',it:'Codice a quattro cifre'}],
  hint: ['El nombre se conserva. Los identificadores anteriores seguirán funcionando.', 'Your name stays the same. Previous identifiers will still work.', {pt:'O nome permanece. Os identificadores anteriores continuam funcionando.',fr:'Le nom est conservé. Les anciens identifiants restent valides.',de:'Der Name bleibt. Frühere Kennungen funktionieren weiterhin.',it:'Il nome rimane invariato. Gli identificatori precedenti restano validi.'}],
  save: ['Guardar código', 'Save code', {pt:'Salvar código',fr:'Enregistrer le code',de:'Code speichern',it:'Salva codice'}],
  saving: ['Guardando…', 'Saving…', {pt:'Salvando…',fr:'Enregistrement…',de:'Wird gespeichert…',it:'Salvataggio…'}],
  ok: ['Código guardado.', 'Code saved.', {pt:'Código salvo.',fr:'Code enregistré.',de:'Code gespeichert.',it:'Codice salvato.'}],
  invalid: ['Ingresa exactamente cuatro dígitos.', 'Enter exactly four digits.', {pt:'Digite exatamente quatro dígitos.',fr:'Saisissez exactement quatre chiffres.',de:'Genau vier Ziffern eingeben.',it:'Inserisci esattamente quattro cifre.'}],
  conflict: ['Ese identificador no está disponible o alcanzaste el límite de cambios.', 'That ID is unavailable or you have reached the change limit.', {pt:'Identificador indisponível ou limite de alterações atingido.',fr:'Identifiant indisponible ou limite de modifications atteinte.',de:'Kennung nicht verfügbar oder Änderungslimit erreicht.',it:'Identificatore non disponibile o limite di modifiche raggiunto.'}],
  limited: ['Demasiados intentos. Espera un minuto.', 'Too many attempts. Wait a minute.', {pt:'Muitas tentativas. Aguarde um minuto.',fr:'Trop de tentatives. Attendez une minute.',de:'Zu viele Versuche. Warte eine Minute.',it:'Troppi tentativi. Attendi un minuto.'}],
  error: ['No pudimos guardar el código. Reintenta.', 'Could not save the code. Try again.', {pt:'Não foi possível salvar o código. Tente novamente.',fr:'Impossible d’enregistrer le code. Réessayez.',de:'Code konnte nicht gespeichert werden. Versuche es erneut.',it:'Impossibile salvare il codice. Riprova.'}],
};
const t = key => tr(...strings[key]);
const valid = value => /^[0-9]{4}$/.test(value);

export function wireJamHandle(onSaved) {
  const editor = document.getElementById('jam-code-editor');
  if (!editor) return;
  const form = editor.querySelector('form');
  const input = form.elements.code;
  const button = form.querySelector('[type=submit]');
  const status = form.querySelector('[data-jam-code-status]');
  let busy = false, message = '';
  const setMessage = key => {
    message = key;
    status.textContent = message ? t(message) : '';
    status.classList.toggle('jam-code-error', !!message && message !== 'ok');
  };
  const paint = () => {
    for (const item of editor.querySelectorAll('[data-jam-code-text]')) item.textContent = t(item.dataset.jamCodeText);
    if (busy) button.textContent = t('saving');
    setMessage(message);
  };
  editor.addEventListener('toggle', () => {
    if (!editor.open || busy) return;
    const handle = editor.closest('.friend-handle-card').querySelector('strong').textContent;
    input.value = handle.split('#').at(-1);
    setMessage('');
  });
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (busy) return;
    const subject = friendSubject();
    if (!subject) return setMessage('error');
    const code = input.value.trim();
    if (!valid(code)) return setMessage('invalid');
    busy = true; button.disabled = input.disabled = true; setMessage(''); paint();
    try {
      const data = await request('/api/v1/users/me/jam-handle', {
        method: 'PATCH', body: {code}, expectedSubject: subject,
      });
      if (friendSubject() !== subject) return;
      if (!data?.jam_handle || !data.jam_handle.endsWith('#' + code)) return setMessage('error');
      onSaved(data.jam_handle, subject);
      setMessage('ok');
    } catch (err) {
      if (friendSubject() === subject) setMessage(({409:'conflict',422:'invalid',429:'limited'})[err?.status] || 'error');
    } finally {
      busy = false; button.disabled = input.disabled = false; paint();
    }
  });
  onLanguageChange(paint); paint();
}
