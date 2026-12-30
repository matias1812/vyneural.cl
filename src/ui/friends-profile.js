import { tr, onLanguageChange } from '../core/language.js';
import { friendSubject, listFriends, sendFriendRequest, acceptFriend, removeFriend,
  blockFriend, unblockFriend } from '../api/friends.js';
import { confirmModal } from './confirm-modal.js';
import './friends.css';
import { copyJamHandle } from './friend-clipboard.js';

const copy = {
  title: ['Amigos', 'Friends'],
  description: ['Agrega a alguien por su identificador de Jam. La amistad solo existe si la otra persona acepta.',
    'Add someone using their Jam ID. You become friends only if the other person accepts.'],
  handle: ['Nombre y código de Jam', 'Jam name and code'],
  send: ['Enviar solicitud', 'Send request'],
  block: ['Bloquear', 'Block'],
  refresh: ['Actualizar lista', 'Refresh list'],
  accepted: ['Mis amigos', 'My friends'],
  incoming: ['Solicitudes recibidas', 'Incoming requests'],
  outgoing: ['Solicitudes enviadas', 'Outgoing requests'],
  blocked: ['Bloqueados', 'Blocked accounts'],
  copy: ['Copiar', 'Copy'],
  copied: ['Identificador copiado.', 'ID copied.'],
  copyFailed: ['No se pudo copiar automáticamente.', 'Could not copy automatically.'],
  empty: ['No hay elementos.', 'Nothing here yet.'],
  loading: ['Consultando…', 'Loading…'],
  unavailable: ['No pudimos consultar Amigos. Reintenta.', 'Could not load Friends. Try again.'],
  invalid: ['Escribe un nombre y código completos, por ejemplo Nombre#0000.', 'Enter a full name and code, for example Name#0000.'],
  acceptedOk: ['Solicitud aceptada.', 'Request accepted.'],
  sent: ['Solicitud enviada.', 'Request sent.'],
  removed: ['Relación eliminada.', 'Relationship removed.'],
  declined: ['Solicitud rechazada.', 'Request declined.'],
  cancelled: ['Solicitud cancelada.', 'Request cancelled.'],
  blockedOk: ['Cuenta bloqueada.', 'Account blocked.'],
  unblocked: ['Cuenta desbloqueada.', 'Account unblocked.'],
  accept: ['Aceptar', 'Accept'],
  reject: ['Rechazar', 'Decline'],
  cancel: ['Cancelar solicitud', 'Cancel request'],
  remove: ['Eliminar amigo', 'Remove friend'],
  unblock: ['Desbloquear', 'Unblock'],
  unknown: ['No encontramos una cuenta disponible o la relación cambió.', 'The account is unavailable or the relationship changed.'],
  conflict: ['La solicitud ya existe o no está disponible ahora.', 'The request already exists or is currently unavailable.'],
  limited: ['Demasiados intentos. Espera un minuto.', 'Too many attempts. Wait a minute.'],
  auth: ['Tu sesión venció. Inicia sesión otra vez.', 'Your session expired. Sign in again.'],
  blockTitle: ['¿Bloquear esta cuenta?', 'Block this account?'],
  blockText: ['Se eliminarán la amistad y solicitudes pendientes; no podrán enviarse nuevas invitaciones a Jam. Las sesiones ya conectadas no se interrumpen.', 'The friendship and pending requests will be removed. Future Jam invitations are blocked. Already joined sessions continue.'],
  removeTitle: ['¿Eliminar este amigo?', 'Remove this friend?'],
  removeText: ['La amistad se eliminará para ambas cuentas. Podrán enviarse una solicitud nueva.', 'The friendship will be removed for both accounts. A new request is still possible.'],
};
const t = key => tr(...copy[key]);
const empty = () => ({ accepted: [], incoming: [], outgoing: [], blocked: [] });
const valid = value => /^[^#\r\n]{1,128}#[0-9]{4}$/.test(value);
const categories = ['accepted', 'incoming', 'outgoing', 'blocked'];

export function friendsApiError(error) {
  return t(({ 401:'auth', 403:'auth', 404:'unknown', 409:'conflict', 422:'invalid', 429:'limited' })[error?.status] || 'unavailable');
}

export function wireFriendsProfile() {
  const root = document.getElementById('cuenta-friends-card');
  if (!root) return;
  const form = root.querySelector('form');
  const input = form.elements.handle;
  const idCard = document.getElementById('cuenta-jam-handle');
  const idCopy = document.getElementById('jam-handle-copy');
  const idStatus = document.getElementById('jam-handle-status');
  const paintId = () => {
    if (!idCard) return;
    idCard.querySelector('#jam-handle-label').textContent = tr('Tu identificador de Jam', 'Your Jam ID');
    idCard.querySelector('#jam-handle-hint').textContent = tr('Comparte solo este nombre y código; no necesitas compartir tu correo.', 'Share only this name and code; you do not need to share your email.');
    idCopy.textContent = t('copy');
    input.placeholder = tr('Nombre#0000', 'Name#0000');
  };
  if (idCopy) idCopy.onclick = async () => {
    const value = idCard.querySelector('strong').textContent;
    if (value) idStatus.textContent = t(await copyJamHandle(value) ? 'copied' : 'copyFailed');
  };

  const status = root.querySelector('[role=status]');
  const error = root.querySelector('[role=alert]');
  let lists = empty(), loaded = false, busy = false, generation = 0, statusKey = null;
  function message(key, isError = false) {
    if (!isError) { statusKey = key; status.textContent = key ? t(key) : ''; }
    else { error.textContent = key ? t(key) : ''; error.hidden = !key; }
  }
  function setBusy(value) {
    busy = value;
    root.setAttribute('aria-busy', String(value));
    for (const el of root.querySelectorAll('button,input')) el.disabled = value;
  }
  function paint() {
    paintId();
    for (const el of root.querySelectorAll('[data-friends-text]')) el.textContent = t(el.dataset.friendsText);
    if (statusKey) status.textContent = t(statusKey);
    for (const category of categories) {
      const section = root.querySelector('[data-friends-group="' + category + '"]');
      const ul = section.querySelector('ul');
      const count = section.querySelector('[data-count]');
      count.textContent = loaded ? String(lists[category].length) : '–';
      ul.replaceChildren();
      if (!lists[category].length) {
        const li = document.createElement('li'); li.textContent = t(loaded ? 'empty' : 'loading'); ul.append(li);
      }
      for (const item of lists[category]) {
        const li = document.createElement('li'), label = document.createElement('span');
        label.textContent = item.handle; li.append(label);
        const actions = document.createElement('div'); actions.className = 'friends-actions';
        const action = (key, operation, success, confirmation = null) => {
          const button = document.createElement('button');
          button.type = 'button'; button.className = 'cuenta-item-btn cuenta-item-btn-ghost';
          button.textContent = t(key); button.setAttribute('aria-label', t(key) + ': ' + item.handle); button.disabled = busy;
          button.onclick = () => perform(operation, success, confirmation);
          actions.append(button);
        };
        const copyButton = document.createElement('button');
        copyButton.type = 'button'; copyButton.className = 'cuenta-item-btn cuenta-item-btn-ghost';
        copyButton.textContent = t('copy'); copyButton.setAttribute('aria-label', t('copy') + ': ' + item.handle);
        copyButton.disabled = busy; copyButton.onclick = async () => message(await copyJamHandle(item.handle) ? 'copied' : 'copyFailed');
        actions.append(copyButton);
        if (category === 'incoming') {
          action('accept', subject => acceptFriend(item.id, subject), 'acceptedOk');
          action('reject', subject => removeFriend(item.id, subject), 'declined');
        } else if (category === 'outgoing') {
          action('cancel', subject => removeFriend(item.id, subject), 'cancelled');
        } else if (category === 'accepted') {
          action('remove', subject => removeFriend(item.id, subject), 'removed', { title:'removeTitle', text:'removeText', label:'remove' });
        }
        if (category === 'blocked') action('unblock', subject => unblockFriend(item.id, subject), 'unblocked');
        else action('block', subject => blockFriend(item.handle, subject), 'blockedOk', { title:'blockTitle', text:'blockText', label:'block' });
        li.append(actions); ul.append(li);
      }
    }
  }
  async function fetchList(subject, current) {
    const value = await listFriends(subject);
    if (generation !== current || friendSubject() !== subject) return;
    lists = Object.fromEntries(categories.map(c => [c, Array.isArray(value?.[c]) ? value[c] : []]));
    loaded = true;
    if (lists.incoming.length) root.querySelector('[data-friends-group=incoming]').open = true;
    paint();
  }
  async function perform(operation, success, confirmation = null) {
    const subject = friendSubject(), current = generation;
    if (busy || !subject) return;
    setBusy(true);
    try {
      if (confirmation && !await confirmModal({
        title: t(confirmation.title), text: t(confirmation.text), confirmLabel: t(confirmation.label), danger: true,
      })) return;
      if (generation !== current || friendSubject() !== subject) return;
      error.hidden = true; message('loading');
      if (operation) await operation(subject);
      if (generation !== current || friendSubject() !== subject) return;
      if (success) message(success); else message(null);
      await fetchList(subject, current);
    } catch (err) {
      if (generation === current && friendSubject() === subject) {
        message(null); error.textContent = friendsApiError(err); error.hidden = false;
      }
    } finally {
      if (generation === current && friendSubject() === subject) setBusy(false);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!valid(value)) { message('invalid', true); return; }
    perform(async subject => { await sendFriendRequest(value, subject); if (friendSubject() === subject) input.value = ''; }, 'sent');
  });
  form.querySelector('[data-friends-block]').onclick = () => {
    const value = input.value.trim();
    if (!valid(value)) { message('invalid', true); return; }
    perform(async subject => { await blockFriend(value, subject); if (friendSubject() === subject) input.value = ''; }, 'blockedOk',
      { title:'blockTitle', text:'blockText', label:'block' });
  };
  root.querySelector('[data-friends-refresh]').onclick = () => perform(null, null);
  function reset() {
    generation++;
    lists = empty(); loaded = false; statusKey = null; status.textContent = ''; error.hidden = true; error.textContent = '';
    input.value = ''; if (idStatus) idStatus.textContent = ''; if (idCard) { idCard.hidden = true; idCard.querySelector('strong').textContent = ''; } setBusy(false); root.hidden = !friendSubject(); paint();
    if (!root.hidden) perform(null, null);
  }
  document.addEventListener('vyneural:auth', reset);
  onLanguageChange(paint);
  reset();
}
