import { getAccessToken, request } from '../api/client.js';
import { errorDetail } from './auth.js';
import { openPremiumRequired } from './premium-gate.js';
import { jamClockOffset, jamTimeline } from '../core/jam-transport.js';

const jams = '/api/v1/jams';

export function wireSessionJam({ capture, prepare, unlock, playback, stop, busy, notify }) {
  const button = document.getElementById('session-jam-btn');
  if (!button) return { active: () => false, toggle: () => {} };

  const dialog = document.createElement('dialog');
  dialog.className = 'session-action-dialog';
  dialog.setAttribute('aria-labelledby', 'session-jam-title');
  dialog.innerHTML = `
    <div class="session-dialog-head"><h2 id="session-jam-title">Jam</h2>
      <button type="button" aria-label="Cerrar" data-close>×</button></div>
    <p class="session-dialog-description" data-status role="status"></p>
    <p data-own-handle hidden>Tu identificador: <strong></strong></p>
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
    <ul class="session-jam-list" data-guests aria-label="Invitados"></ul>
    <button type="button" class="cuenta-btn" data-play hidden>Reproducir Jam</button>
    <button type="button" class="cuenta-btn cuenta-btn-ghost" data-leave hidden>Desconectar este dispositivo</button>
    <button type="button" class="cuenta-btn cuenta-btn-ghost" data-end hidden>Finalizar Jam para todos</button>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const form = find('[data-invite]');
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

  function report(err) {
    error.textContent = errorDetail(err, 'No pudimos conectar con la Jam. Reintenta.');
    error.classList.remove('hidden');
  }

  function transportTarget() {
    if (!state || state.start_at_ms == null) return false;
    const now = performance.now() + serverOffset;
    return state.pause_at_ms == null && (now < state.start_at_ms || jamTimeline(state, now).playing);
  }

  function render() {
    const host = state?.is_host;
    const own = find('[data-own-handle]');
    own.hidden = !handle;
    own.querySelector('strong').textContent = handle || '';
    const status = find('[data-status]');
    const description = room
      ? (state.snapshot.name + (host ? ' · Eres anfitrión' : ' · Anfitrión: ' + (state.host_handle || 'Participante')))
      : invitations.length ? 'Invitaciones a sesiones' : 'Invita a alguien a escuchar esta sesión contigo.';
    if (status.textContent !== description) status.textContent = description;
    create.hidden = Boolean(room);
    create.textContent = hosted ? 'Abrir mi Jam' : 'Iniciar Jam con esta sesión';
    settings.hidden = !host;
    if (host && document.activeElement !== capacity) capacity.value = state.capacity;
    occupancy.hidden = !room;
    if (room) {
      const label = state.joined_count + ' de ' + state.capacity + ' plazas ocupadas · ' +
        (state.reserved - state.joined_count) + ' pendientes';
      if (occupancy.textContent !== label) occupancy.textContent = label;
    }
    form.hidden = !state?.can_invite;
    play.hidden = !host;
    play.textContent = transportTarget() ? 'Pausar Jam' : 'Reproducir Jam';
    leave.hidden = !room;
    end.hidden = !host;

    const key = JSON.stringify([Boolean(room), invitations, state?.guests, host]);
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
  }

  function syncTransport() {
    if (!room || !state) return;
    const local = performance.now();
    const transport = jamTimeline(state, local + serverOffset);
    const lostConnection = local - lastSync >= 9000;
    playback({ ...transport, playing: transport.playing && !lostConnection, snapshot: state.snapshot });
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
    const result = await request(jams + '/' + id);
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
        const result = await request(id ? jams + '/' + id + '/join' : jams, {
          method: 'POST', body: id ? undefined : capture(),
        });
        id = result.id;
        adopted = host && result.created && busy();
      }
      const sample = await readState(id);
      if (current !== revision || !prepare(sample.result.snapshot, { adopted })) return;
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
  function toggle() {
    if (!state?.is_host) {
      notify('El anfitrión controla la reproducción de la Jam.');
      return;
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
