import { getAccessToken, request } from '../api/client.js';
import { errorDetail } from './auth.js';
import { openPremiumRequired } from './premium-gate.js';
import { jamClockOffset, jamConfigurationAt, jamSessionAt } from '../core/jam-transport.js';
import { listFriends, sendFriendRequest, friendSubject } from '../api/friends.js';
import { tr, onLanguageChange } from '../core/language.js';
import { copyJamHandle } from './friend-clipboard.js';
import './friends.css';
import { mountJamConfiguration } from './jam-config.js';
import { captureTrustedLabels } from './language-ui.js';

const jams = '/api/v1/jams';

export function wireSessionJam({ capture, prepare, unlock, playback, stop, busy, notify }) {
  const button = document.getElementById('session-jam-btn');
  if (!button) return { active: () => false, toggle: () => {} };

  const dialog = document.createElement('dialog');
  dialog.className = 'session-action-dialog jam-dialog';
  dialog.setAttribute('aria-labelledby', 'session-jam-title');
  dialog.innerHTML = `
    <div class="session-dialog-head"><h2 id="session-jam-title">Jam</h2>
      <button type="button" aria-label="Cerrar" data-close>×</button></div>
    <div class="jam-dialog-body">
    <p class="session-dialog-description" data-status role="status"></p>
    <p data-own-handle hidden><span data-id-label>Tu identificador:</span> <strong></strong>
      <button type="button" class="cuenta-item-btn cuenta-item-btn-ghost" data-jam-copy>Copiar</button></p>
    <p class="auth-error hidden" role="alert"></p>
    <form class="cuenta-form" data-settings hidden>
      <label>Límite de participantes (incluido el anfitrión)
        <input type="number" name="capacity" min="2" max="10" step="1" value="4" required>
      </label>
      <button type="submit" class="cuenta-btn cuenta-btn-ghost">Guardar límite</button>
    </form>
    <p data-capacity role="status" hidden></p>
    <button type="button" class="cuenta-btn" data-create hidden>Iniciar Jam con esta sesión</button>
    <ul class="session-jam-list" data-invitations aria-label="Invitaciones"></ul>
    <form class="cuenta-form" data-invite hidden>
      <label>Nombre y código<input name="handle" placeholder="matias torres#0000" maxlength="133" required autocapitalize="none" spellcheck="false"></label>
      <button class="cuenta-btn" type="submit">Invitar</button>
    </form>
    <details class="jam-social-box" data-jam-social hidden open>
      <summary data-friends-heading>Amigos</summary>
      <form class="cuenta-form jam-friend-form" data-friend-invite hidden>
        <label><span data-friend-select-label>Invitar amigo</span><select name="friend" required></select></label>
        <div class="jam-friend-actions">
          <button type="submit" class="cuenta-btn" data-invite-friend-label>Invitar</button>
          <button type="button" class="cuenta-btn cuenta-btn-ghost" data-refresh-friends>Actualizar</button>
        </div>
      </form>
      <details class="jam-add-friend" data-add-friend-details open><summary data-add-friend-heading>Agregar amigo</summary>
      <form class="cuenta-form" data-add-friend>
        <label><span data-add-friend-label>Agregar por nombre y código</span>
          <input name="friendHandle" maxlength="133" required autocomplete="off" spellcheck="false" placeholder="Nombre#0000">
        </label>
        <button type="submit" class="cuenta-btn cuenta-btn-ghost" data-send-request>Enviar solicitud</button>
      </form>
      </details>
      <p class="session-dialog-description" data-friends-hint>Las solicitudes se gestionan en Perfil. Solo puedes invitar desde la lista si aceptaron ser amigos.</p>
      <p class="session-dialog-description" data-friends-status role="status"></p>
    </details>
    <ul class="session-jam-list" data-guests aria-label="Invitados"></ul>
    <button type="button" class="cuenta-btn" data-play hidden>Reproducir Jam</button>
    <button type="button" class="cuenta-btn cuenta-btn-ghost" data-leave hidden>Desconectar este dispositivo</button>
    <button type="button" class="cuenta-btn cuenta-btn-ghost" data-end hidden>Finalizar Jam para todos</button>
    </div>`;
  document.body.append(dialog);
  captureTrustedLabels(dialog);
  const find = selector => dialog.querySelector(selector);
  const form = find('[data-invite]');
  const social = find('[data-jam-social]');
  const inviteFriend = find('[data-friend-invite]');
  const addFriend = find('[data-add-friend]');
  const friendSelect = inviteFriend.elements.friend;
  const friendStatus = find('[data-friends-status]');
  let friendChoices = [];
  let lastFriendRoom = null;
  let friendsLoaded = false;
  let friendLoadRevision = 0;
  function paintFriendChoices() {
    const selected = friendSelect.value;
    const placeholder = document.createElement('option');
    placeholder.value = ''; placeholder.textContent = tr('Selecciona un amigo', 'Select a friend');
    friendSelect.replaceChildren(placeholder);
    for (const item of friendChoices) {
      const option = document.createElement('option'); option.value = item.id; option.textContent = item.handle;
      friendSelect.append(option);
    }
    if (friendChoices.some(item => item.id === selected)) friendSelect.value = selected;
    inviteFriend.querySelector('[type=submit]').disabled = !friendChoices.length;
  }
  function paintFriendLanguage() {
    const labels = {
      '[data-id-label]': ['Tu identificador:', 'Your ID:'], '[data-jam-copy]': ['Copiar','Copy'],
      '[data-friends-heading]': ['Amigos','Friends'], '[data-friend-select-label]': ['Invitar amigo','Invite friend'],
      '[data-invite-friend-label]': ['Invitar','Invite'], '[data-refresh-friends]': ['Actualizar','Refresh'],
      '[data-add-friend-heading]': ['Agregar amigo','Add friend'],
      '[data-add-friend-label]': ['Agregar por nombre y código','Add by name and code'],
      '[data-send-request]': ['Enviar solicitud','Send request'],
      '[data-friends-hint]': ['Las solicitudes se gestionan en Perfil. Solo puedes invitar desde la lista si aceptaron ser amigos.',
        'Manage requests in Profile. Only accepted friends appear in this list.'],
    };
    for (const [selector, texts] of Object.entries(labels)) find(selector).textContent = tr(...texts);
    addFriend.elements.friendHandle.placeholder = tr('Nombre#0000', 'Name#0000');
    paintFriendChoices();
  }
  async function refreshFriends() {
    const subject = friendSubject(), current = ++friendLoadRevision;
    if (!subject) return;
    friendStatus.textContent = tr('Consultando amigos…','Loading friends…');
    try {
      const list = await listFriends(subject);
      if (current !== friendLoadRevision || friendSubject() !== subject) return;
      friendChoices = Array.isArray(list?.accepted) ? list.accepted : [];
      friendsLoaded = true; paintFriendChoices();
      friendStatus.textContent = friendChoices.length ? '' : tr('Todavía no tienes amigos aceptados.','You have no accepted friends yet.');
    } catch {
      if (current === friendLoadRevision && friendSubject() === subject) {
        friendChoices = []; friendsLoaded = true; paintFriendChoices();
        friendStatus.textContent = tr('No pudimos cargar amigos. Actualiza para reintentar.','Could not load friends. Refresh to retry.');
      }
    }
  }
  paintFriendLanguage();
  onLanguageChange(()=>{paintFriendLanguage(); if(dialog.open) render();});
  const settings = find('[data-settings]');
  const capacity = settings.elements.capacity;
  const occupancy = find('[data-capacity]');
  const error = find('[role="alert"]');
  const create = find('[data-create]');
  const play = find('[data-play]');
  const leave = find('[data-leave]');
  const end = find('[data-end]');
  let room;
  let state;
  let hosted;
  let handle;
  let invitations = [];
  let pending;
  let revision = 0;
  let nextInboxCheck = 0;
  let canInvite;
  let transportTimer;
  let scheduledAt;
  let serverOffset;
  let rosterKey;
  let lastSync = 0;
  let appliedConfigRevision;
  const sharedConfig = mountJamConfiguration(play, payload => run(async current => {
    try {
      await request(jams + '/' + room.id + '/configuration', {method:'PATCH', body:payload});
      if (current !== revision) return;
      await refresh();
      notify('Configuraci\u00f3n compartida programada.');
    } catch (err) {
      if (current === revision) await refresh().catch(() => {});
      throw err;
    }
  }).finally(render));

  function report(err) {
    error.textContent = errorDetail(err, 'No pudimos conectar con la Jam. Reintenta.');
    error.classList.remove('hidden');
  }

  function transportTarget() {
    if (!state) return false;
    const now = performance.now() + serverOffset;
    const active = jamConfigurationAt(state, now);
    if (active.start_at_ms == null) return false;
    return active.pause_at_ms == null && (now < active.start_at_ms || jamSessionAt(state, now).playing);
  }

  function render() {
    const active = state && jamConfigurationAt(state, performance.now() + serverOffset);
    const host = active?.is_host;
    const connected = performance.now() - lastSync < 9000;
    sharedConfig.render(active, active?.pending_config, connected);
    const own = find('[data-own-handle]');
    own.hidden = !handle;
    own.querySelector('strong').textContent = handle || '';
    const status = find('[data-status]');
    const description = room
      ? (active.snapshot.name + (host ? ' · Eres anfitrión' : ' · Anfitrión: ' + (state.host_handle || 'Participante')))
      : invitations.length ? tr('Invitaciones a sesiones','Session invitations') : tr('Invita a alguien a escuchar esta sesión contigo.','Invite someone to listen to this session with you.');
    if (status.textContent !== description) status.textContent = description;
    create.hidden = Boolean(room);
    create.textContent = hosted ? tr('Abrir mi Jam','Open my Jam') : tr('Iniciar Jam con esta sesión','Start Jam with this session');
    settings.hidden = !host;
    if (host && document.activeElement !== capacity) capacity.value = state.capacity;
    occupancy.hidden = !room;
    if (room) {
      const label = state.joined_count + ' de ' + state.capacity + ' plazas ocupadas · ' +
        (state.reserved - state.joined_count) + ' pendientes';
      if (occupancy.textContent !== label) occupancy.textContent = label;
    }
    form.hidden = !state?.can_invite;
    social.hidden = !friendSubject();
    inviteFriend.hidden = !state?.can_invite;
    const currentRoom = room?.id || null;
    if (currentRoom !== lastFriendRoom) {
      // Keep playback controls easy to reach, without preventing reopening.
      find('[data-add-friend-details]').open = !currentRoom;
      lastFriendRoom = currentRoom;
    }
    if (!social.hidden && dialog.open && !friendsLoaded && !friendLoadRevision) refreshFriends();
    play.hidden = !host;
    play.disabled = Boolean(active?.pending_config || (room && !connected));
    play.textContent = transportTarget() ? tr('Pausar Jam','Pause Jam') : tr('Reproducir Jam','Play Jam');
    leave.hidden = !room;
    end.hidden = !host;

    const key = JSON.stringify([Boolean(room), invitations, state?.guests, host, Boolean(active?.pending_config)]);
    if (key === rosterKey) return;
    rosterKey = key;
    const invitationList = find('[data-invitations]');
    invitationList.replaceChildren();
    if (!room) {
      for (const invitation of invitations) {
        const row = document.createElement('li');
        const join = document.createElement('button');
        join.type = 'button';
        join.className = 'cuenta-btn';
        join.textContent = 'Unirse a ' + invitation.name + (invitation.host ? ' · ' + invitation.host : '');
        join.onclick = () => connect(invitation.id, false);
        row.append(join);
        invitationList.append(row);
      }
    }
    find('[data-guests]').replaceChildren(...(state?.guests ?? []).map(guest => {
      const row = document.createElement('li');
      row.textContent = (guest.handle || 'Invitado') + (guest.joined ? ' · Se unió' : ' · Pendiente');
      if (host && guest.joined && guest.handle) {
        const transfer = document.createElement('button');
        transfer.type = 'button';
        transfer.disabled = Boolean(active?.pending_config);
        transfer.className = 'cuenta-btn cuenta-btn-ghost';
        transfer.textContent = 'Pasar control a ' + guest.handle;
        transfer.onclick = () => run(async current => {
          const { host_handle: newHost } = await request(jams + '/' + room.id + '/host', {
            method: 'POST', body: { handle: guest.handle },
          });
          if (current !== revision) return;
          notify(newHost + ' ahora controla la Jam.');
          await refresh();
        });
        row.append(transfer);
      }
      if (host && !guest.owner) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'cuenta-btn cuenta-btn-ghost';
        remove.textContent = (guest.joined ? 'Expulsar a ' : 'Retirar invitación de ') + (guest.handle || 'invitado');
        remove.onclick = () => run(async current => {
          await request(jams + '/' + room.id + '/guests/' + guest.id, { method: 'DELETE' });
          if (current === revision) await refresh();
        });
        row.append(remove);
      }
      return row;
    }));
  }

  function disconnect() {
    clearTimeout(transportTimer);
    scheduledAt = undefined;
    if (room) stop();
    room = undefined;
    state = undefined;
    appliedConfigRevision = undefined;
  }

  function syncTransport() {
    if (!room || !state) return;
    const local = performance.now();
    const transport = jamSessionAt(state, local + serverOffset);
    const lostConnection = local - lastSync >= 9000;
    const configChanged = appliedConfigRevision !== transport.configRevision;
    playback({ ...transport, playing: transport.playing && !lostConnection, configChanged });
    appliedConfigRevision = transport.configRevision;
    const next = Math.min(transport.next == null ? Infinity : transport.next - serverOffset,
      lostConnection ? Infinity : lastSync + 9000);
    if (Number.isFinite(next) && scheduledAt != null && Math.abs(scheduledAt - next) < 30) return;
    clearTimeout(transportTimer);
    scheduledAt = undefined;
    if (Number.isFinite(next)) {
      scheduledAt = next;
      transportTimer = setTimeout(() => {
        scheduledAt = undefined;
        syncTransport();
        render();
      }, Math.max(1, Math.ceil(next - local)));
    }
  }

  async function readState(id) {
    const sentAt = performance.now();
    const result = await request(jams + '/' + id + '?config_protocol=1');
    const receivedAt = performance.now();
    return { result, receivedAt, offset: jamClockOffset(result.server_time_ms, sentAt, receivedAt) };
  }

  function applyState({ result, receivedAt, offset }) {
    state = result;
    // Smooth clock samples so latency jitter does not keep moving a deadline.
    serverOffset = serverOffset == null ? offset : serverOffset * .75 + offset * .25;
    lastSync = receivedAt;
    syncTransport();
    render();
  }

  async function refresh() {
    const current = revision;
    if (!room) {
      const result = await request(jams);
      if (current !== revision) return;
      nextInboxCheck = Date.now() + 15000;
      if (handle === result.handle && hosted === result.hosted && canInvite === result.can_invite && JSON.stringify(invitations) === JSON.stringify(result.invitations)) return;
      canInvite = result.can_invite;
      ({ handle, hosted, invitations } = result);
      button.querySelector('small').textContent = invitations.some(invitation => !invitation.joined)
        ? 'Invitación pendiente' : 'En grupo';
      render();
      return;
    }
    const sample = await readState(room.id);
    if (current !== revision || !room) return;
    applyState(sample);
  }

  async function run(action, showError = true) {
    const current = revision;
    if (pending && !showError) return;
    if (pending) await pending;
    if (pending || current !== revision || !getAccessToken()) return;
    if (showError) error.classList.add('hidden');
    pending = (async () => {
      try {
        await action(current);
      } catch (err) {
        if (current !== revision) return;
        if (!room) nextInboxCheck = Date.now() + 15000;
        if (room && err.status === 404 && !showError) {
          disconnect();
          render();
          notify('La Jam terminó.');
        } else if (showError) report(err);
      } finally {
        pending = undefined;
      }
    })();
    await pending;
  }

  function connect(id, host) {
    if (id && busy()) {
      notify('Termina tu sesión actual antes de entrar a la Jam.');
      return;
    }
    try { unlock(); } catch (err) { report(err); return; }
    run(async current => {
      let adopted = false;
      if (!id || !host) {
        const snapshot = id ? undefined : capture();
        if (!id && !snapshot) return;
        const result = await request(id ? jams + '/' + id + '/join' : jams, {
          method: 'POST', body: snapshot,
        });
        id = result.id;
        adopted = host && result.created && busy();
      }
      const sample = await readState(id);
      const effective = jamConfigurationAt(sample.result, sample.receivedAt + sample.offset);
      if (current !== revision || !prepare(effective.snapshot, { adopted })) return;
      appliedConfigRevision = effective.config_revision ?? 0;
      room = { id };
      serverOffset = undefined;
      applyState(sample);
    });
  }

  create.onclick = () => {
    if (!hosted && canInvite === false) {
      dialog.close();
      openPremiumRequired('Inicia una Jam e invita a otras personas con Vyneural Premium.');
      return;
    }
    connect(hosted, true);
  };
  settings.onsubmit = event => {
    event.preventDefault();
    const value = capacity.valueAsNumber;
    run(async current => {
      await request(jams + '/' + room.id + '/settings', {
        method: 'PATCH', body: { capacity: value },
      });
      if (current !== revision) return;
      await refresh();
      notify('Límite de la Jam actualizado.');
    });
  };
  form.onsubmit = event => {
    event.preventDefault();
    run(async current => {
      const result = await request(jams + '/' + room.id + '/invite', {
        method: 'POST', body: { handle: form.elements.handle.value.trim() },
      });
      if (current !== revision) return;
      form.reset();
      notify('Invitación enviada a ' + result.handle);
      await refresh();
    });
  };
  find('[data-jam-copy]').onclick = async () => {
    notify(await copyJamHandle(handle) ? tr('Identificador copiado.','ID copied.') : tr('No se pudo copiar.','Could not copy.'));
  };
  find('[data-refresh-friends]').onclick = () => refreshFriends();
  addFriend.onsubmit = event => {
    event.preventDefault();
    const subject = friendSubject(), value = addFriend.elements.friendHandle.value.trim();
    if (!/^[^#\r\n]{1,128}#[0-9]{4}$/.test(value)) {
      friendStatus.textContent = tr('Escribe un nombre y código completos.','Enter a full name and code.'); return;
    }
    run(async current => {
      await sendFriendRequest(value, subject);
      if (current !== revision || friendSubject() !== subject) return;
      addFriend.reset(); notify(tr('Solicitud enviada.','Request sent.'));
      await refreshFriends();
    });
  };
  inviteFriend.onsubmit = event => {
    event.preventDefault();
    const subject = friendSubject(), friendshipId = friendSelect.value, roomId = room?.id;
    if (!subject || !friendshipId || !roomId || !state?.can_invite) return;
    run(async current => {
      const result = await request(jams + '/' + roomId + '/invite-friend', {
        method: 'POST', body: { friendship_id: friendshipId }, expectedSubject: subject,
      });
      if (current !== revision || friendSubject() !== subject) return;
      notify(tr('Invitación enviada a ','Invitation sent to ') + result.handle);
      await refresh();
    });
  };
  function toggle() {
    if (!state?.is_host) {
      notify('El anfitrión controla la reproducción de la Jam.');
      return;
    }
    if (state.pending_config && performance.now() + serverOffset < state.pending_config.effective_at_ms) {
      notify('Espera a que se apliquen los cambios.'); return;
    }
    try { unlock(); } catch (err) { report(err); return; }
    run(async current => {
      await request(jams + '/' + room.id, { method: 'PATCH', body: { playing: !transportTarget() } });
      if (current === revision) await refresh();
    });
  }
  play.onclick = toggle;
  leave.onclick = () => {
    revision += 1;
    disconnect();
    render();
    run(refresh);
  };
  end.onclick = () => run(async current => {
    await request(jams + '/' + room.id, { method: 'DELETE' });
    if (current !== revision) return;
    disconnect();
    render();
    await refresh();
  });
  find('[data-close]').onclick = () => dialog.close();
  button.onclick = () => {
    if (!getAccessToken()) { window.__vyneuralAuth?.open('login'); return; }
    render();
    dialog.showModal();
    refreshFriends();
    run(refresh);
  };
  document.addEventListener('vyneural:auth', () => {
    revision += 1;
    disconnect();
    hosted = undefined;
    handle = undefined;
    canInvite = undefined;
    invitations = [];
    nextInboxCheck = 0;
    friendLoadRevision++; friendChoices = []; friendsLoaded = false; paintFriendChoices(); addFriend.reset(); friendStatus.textContent = "";
    button.querySelector('small').textContent = 'En grupo';
    if (dialog.open) dialog.close();
    run(refresh, false);
  });
  setInterval(() => {
    if (room || (!document.hidden && Date.now() >= nextInboxCheck)) run(refresh, false);
  }, 750);
  run(refresh, false);
  return { active: () => Boolean(room), toggle };
}
