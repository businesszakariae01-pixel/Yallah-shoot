(function () {
  const APP_DEPLOY_VERSION = '20261226-69';
  const DEPLOY_VERSION_KEY = 'mini_ligue_deploy_version';
  try {
    const oldVersion = localStorage.getItem(DEPLOY_VERSION_KEY);
    if (oldVersion && oldVersion !== APP_DEPLOY_VERSION) {
      localStorage.setItem(DEPLOY_VERSION_KEY, APP_DEPLOY_VERSION);
      window.location.reload();
      return;
    }
    localStorage.setItem(DEPLOY_VERSION_KEY, APP_DEPLOY_VERSION);
  } catch (e) {}
  const STORAGE_KEY = 'mini_ligue_yalla_v1';
  const LIVE_SYNC_URL = 'https://yallah-shoot-default-rtdb.firebaseio.com/state.json';
  const LIVE_MATCHES_URL = 'https://yallah-shoot-default-rtdb.firebaseio.com/state/matches.json';
  const LIVE_UPDATED_URL = 'https://yallah-shoot-default-rtdb.firebaseio.com/state/updatedAt.json';
  const LIVE_TEAMS_URL = 'https://yallah-shoot-default-rtdb.firebaseio.com/state/teams.json';
  const LAN_SYNC_URL = window.location.protocol === 'http:' && window.location.port === '8000'
    ? '/api/state'
    : '';
  const SYNC_URL = LAN_SYNC_URL || LIVE_SYNC_URL;
  let lastSyncUpdatedAt = 0;
  let syncInitialized = false;
  let syncInProgress = false;
  let syncFailureReported = false;
  let pendingLocalWrite = 0;

  const DEFAULT_TEAMS = [
    { id: 't1', name: 'Dream Team',     code: 'DRM', color: '#155e4d', logo: 'images/dream-team.jpg', players: [] },
    { id: 't2', name: "IORI'S",         code: 'IOR', color: '#0c4a6e', logo: 'images/ioris.jpg' },
    { id: 't3', name: 'Golden Fang FC', code: 'GFG', color: '#166534', logo: 'images/golden-fang.jpg' },
    { id: 't4', name: 'Blaugrana',      code: 'BLG', color: '#1e3a8a', logo: 'images/blaugrana.jpg' },
    { id: 't5', name: 'The Eagles',     code: 'EAG', color: '#18181b', logo: 'images/the-eagles.jpg' },
    { id: 't6', name: 'Wolfset',        code: 'WLF', color: '#78350f', logo: 'images/wolfset.jpg' }
  ];

  // 15 matchs à 0 — Vendredi (15:00-17:00) & Samedi (10:00-12:00)
  const DEFAULT_MATCHES = [
    // Journée 1
    { id: 'm1', round: 1, date: 'Ven 25/12/2026', time: '15:00', slot: '15:00 - 16:00', pitch: 'Terrain 1', homeId: 't1', awayId: 't2', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm2', round: 1, date: 'Ven 25/12/2026', time: '16:00', slot: '16:00 - 17:00', pitch: 'Terrain 1', homeId: 't3', awayId: 't4', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm3', round: 1, date: 'Sam 26/12/2026', time: '10:00', slot: '10:00 - 12:00', pitch: 'Terrain 1', homeId: 't5', awayId: 't6', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    // Journée 2
    { id: 'm4', round: 2, date: 'Ven 01/01/2027', time: '15:00', slot: '15:00 - 16:00', pitch: 'Terrain 1', homeId: 't1', awayId: 't3', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm5', round: 2, date: 'Ven 01/01/2027', time: '16:00', slot: '16:00 - 17:00', pitch: 'Terrain 1', homeId: 't2', awayId: 't5', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm6', round: 2, date: 'Sam 02/01/2027', time: '10:00', slot: '10:00 - 12:00', pitch: 'Terrain 1', homeId: 't4', awayId: 't6', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    // Journée 3
    { id: 'm7', round: 3, date: 'Ven 08/01/2027', time: '15:00', slot: '15:00 - 16:00', pitch: 'Terrain 1', homeId: 't1', awayId: 't5', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm8', round: 3, date: 'Ven 08/01/2027', time: '16:00', slot: '16:00 - 17:00', pitch: 'Terrain 1', homeId: 't2', awayId: 't4', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm9', round: 3, date: 'Sam 09/01/2027', time: '10:00', slot: '10:00 - 12:00', pitch: 'Terrain 1', homeId: 't3', awayId: 't6', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    // Journée 4
    { id: 'm10', round: 4, date: 'Ven 15/01/2027', time: '15:00', slot: '15:00 - 16:00', pitch: 'Terrain 1', homeId: 't1', awayId: 't4', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm11', round: 4, date: 'Ven 15/01/2027', time: '16:00', slot: '16:00 - 17:00', pitch: 'Terrain 1', homeId: 't2', awayId: 't6', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm12', round: 4, date: 'Sam 16/01/2027', time: '10:00', slot: '10:00 - 12:00', pitch: 'Terrain 1', homeId: 't3', awayId: 't5', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    // Journée 5
    { id: 'm13', round: 5, date: 'Ven 22/01/2027', time: '15:00', slot: '15:00 - 16:00', pitch: 'Terrain 1', homeId: 't1', awayId: 't6', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm14', round: 5, date: 'Ven 22/01/2027', time: '16:00', slot: '16:00 - 17:00', pitch: 'Terrain 1', homeId: 't2', awayId: 't3', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] },
    { id: 'm15', round: 5, date: 'Sam 23/01/2027', time: '10:00', slot: '10:00 - 12:00', pitch: 'Terrain 1', homeId: 't4', awayId: 't5', homeScore: null, awayScore: null, status: 'upcoming', phase: 'À venir', elapsedSec: 0, liveStartedAt: null, events: [] }
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function migrateLegacyMatchDates(matches) {
    if (!Array.isArray(matches)) return matches;
    const dates = {
      m1: 'Ven 25/12/2026', m2: 'Ven 25/12/2026', m3: 'Sam 26/12/2026',
      m4: 'Ven 01/01/2027', m5: 'Ven 01/01/2027', m6: 'Sam 02/01/2027',
      m7: 'Ven 08/01/2027', m8: 'Ven 08/01/2027', m9: 'Sam 09/01/2027',
      m10: 'Ven 15/01/2027', m11: 'Ven 15/01/2027', m12: 'Sam 16/01/2027',
      m13: 'Ven 22/01/2027', m14: 'Ven 22/01/2027', m15: 'Sam 23/01/2027'
    };
    return matches.map(match => {
      if (!dates[match.id]) return match;
      return {
        ...match,
        date: dates[match.id],
        slot: match.slot || match.time || '',
        time: match.time || ''
      };
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (Array.isArray(p.teams) && Array.isArray(p.matches)) return {
          teams: p.teams,
          matches: migrateLegacyMatchDates(p.matches)
        };
      }
    } catch (e) {}
    return { teams: clone(DEFAULT_TEAMS), matches: clone(DEFAULT_MATCHES) };
  }

  const liveChannel = (typeof BroadcastChannel !== 'undefined')
    ? new BroadcastChannel('mini_ligue_yalla_live')
    : null;

  function saveState(broadcast = true) {
    const payload = {
      teams: state.teams,
      matches: state.matches,
      updatedAt: Math.max(Date.now(), lastSyncUpdatedAt + 1)
    };
    pendingLocalWrite = payload.updatedAt;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
    if (broadcast && liveChannel) {
      try { liveChannel.postMessage(payload); } catch (e) {}
    }
    if (broadcast && SYNC_URL && typeof fetch === 'function') {
      lastSyncUpdatedAt = payload.updatedAt;
      if (LAN_SYNC_URL) {
        fetch(SYNC_URL, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          pendingLocalWrite = 0;
          syncFailureReported = false;
          setSyncStatus('Synchronisation active entre appareils.', true);
        }).catch(error => {
          pendingLocalWrite = 0;
          if (!syncFailureReported) console.error('Échec de synchronisation :', error);
          syncFailureReported = true;
          setSyncStatus('Serveur local indisponible. Vérifiez que serve.ps1 est lancé.', false);
        });
      } else {
        Promise.all([
          fetch(LIVE_TEAMS_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload.teams)
          }),
          fetch(LIVE_MATCHES_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload.matches)
          })
        ]).then(async responses => {
          if (responses.some(response => !response.ok)) throw new Error('Firebase write failed');
          await fetch(LIVE_UPDATED_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload.updatedAt)
          });
          pendingLocalWrite = 0;
          syncFailureReported = false;
          setSyncStatus('Synchronisation active entre appareils.', true);
        }).catch(error => {
          pendingLocalWrite = 0;
          if (!syncFailureReported) console.error('Échec de synchronisation :', error);
          syncFailureReported = true;
          setSyncStatus('Synchronisation indisponible. Vérifiez la connexion et les règles Firebase.', false);
        });
      }
    }
  }

  function setSyncStatus(message, connected) {
    const status = document.getElementById('liveSyncStatus');
    if (!status || !SYNC_URL) return;
    status.textContent = message;
    status.classList.toggle('text-emerald-700', connected);
    status.classList.toggle('text-red-600', !connected);
  }

  function applyRemoteState(payload) {
    if (pendingLocalWrite) return;
    const remoteTeams = Array.isArray(payload.teams) ? payload.teams : state.teams;
    const remoteMatches = migrateLegacyMatchDates(
      Array.isArray(payload.matches) ? payload.matches : []
    );
    const remoteState = JSON.stringify({ teams: remoteTeams, matches: remoteMatches });
    const currentState = JSON.stringify({ teams: state.teams, matches: state.matches });
    if (remoteState !== currentState) {
      state = { teams: remoteTeams, matches: remoteMatches };
      lastSyncUpdatedAt = Number(payload.updatedAt) || lastSyncUpdatedAt;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        teams: state.teams,
        matches: state.matches,
        updatedAt: lastSyncUpdatedAt
      }));
      renderCurrent();
      if (activeMatchId) renderMatchDetail();
      if (syncInitialized) showToast('Mise à jour en direct reçue !');
    } else if (Number(payload.updatedAt) > lastSyncUpdatedAt) {
      lastSyncUpdatedAt = Number(payload.updatedAt);
    }
  }

  function startFirebaseLiveStream() {
    if (LAN_SYNC_URL || typeof EventSource === 'undefined') return;
    const stream = new EventSource(LIVE_MATCHES_URL);
    stream.addEventListener('put', event => {
      try {
        const message = JSON.parse(event.data);
        if (message.path === '/') {
          const matches = message.data === null ? [] : message.data;
          applyRemoteState({
            teams: state.teams,
            matches: Array.isArray(matches) ? matches : state.matches,
            updatedAt: Date.now()
          });
        }
      } catch (error) {
        console.error('Réception Firebase en temps réel impossible :', error);
      }
    });
  }

  async function syncSharedState() {
    if (!SYNC_URL || syncInProgress) return;
    syncInProgress = true;
    try {
      if (LAN_SYNC_URL) {
        const response = await fetch(SYNC_URL, { cache: 'no-store' });
        if (!response.ok && response.status !== 204) throw new Error(`HTTP ${response.status}`);
        if (response.status === 204) {
          if (!syncInitialized) saveState();
          syncInitialized = true;
          setSyncStatus('Synchronisation active entre appareils.', true);
          return;
        }
        const payload = await response.json();
        if (payload && Array.isArray(payload.teams) && Array.isArray(payload.matches)) {
          applyRemoteState(payload);
        }
      } else {
        const [updatedResponse, matchesResponse] = await Promise.all([
          fetch(LIVE_UPDATED_URL, { cache: 'no-store' }),
          fetch(LIVE_MATCHES_URL, { cache: 'no-store' })
        ]);
        if (!updatedResponse.ok || !matchesResponse.ok) throw new Error('Firebase read failed');
        const updatedAt = Number(await updatedResponse.json()) || 0;
        const matches = await matchesResponse.json();
        const remoteMatches = Array.isArray(matches) ? matches : [];
        let remoteTeams = state.teams;
        if (!syncInitialized || updatedAt > lastSyncUpdatedAt) {
          const teamsResponse = await fetch(LIVE_TEAMS_URL, { cache: 'no-store' });
          if (teamsResponse.ok) {
            const teams = await teamsResponse.json();
            if (Array.isArray(teams)) remoteTeams = teams;
          }
        }
        const payload = {
          teams: remoteTeams,
          matches: remoteMatches,
          updatedAt
        };
        applyRemoteState(payload);
      }
      syncInitialized = true;
      syncFailureReported = false;
      setSyncStatus('Synchronisation active entre appareils.', true);
    } catch (error) {
      if (!syncFailureReported) console.error('Échec de synchronisation :', error);
      syncFailureReported = true;
      setSyncStatus(
        LAN_SYNC_URL
          ? 'Serveur local indisponible. Vérifiez que serve.ps1 est lancé.'
          : 'Synchronisation indisponible. Vérifiez la connexion et les règles Firebase.',
        false
      );
    } finally {
      syncInProgress = false;
    }
  }

  if (liveChannel) {
    liveChannel.addEventListener('message', ev => {
      if (ev.data && Array.isArray(ev.data.matches)) {
        state = { teams: ev.data.teams, matches: ev.data.matches };
        renderCurrent();
        showToast('Mise à jour en direct reçue !');
      }
    });
  }
  window.addEventListener('storage', ev => {
    if (ev.key === STORAGE_KEY && ev.newValue) {
      try {
        const p = JSON.parse(ev.newValue);
        if (Array.isArray(p.matches)) {
          state = { teams: p.teams, matches: p.matches };
          renderCurrent();
        }
      } catch (e) {}
    }
  });

  let state = loadState();
  const ADMIN_MODE_KEY = 'mini_ligue_is_admin';
  const ADMIN_PIN_KEY = 'mini_ligue_admin_pin';
  let urlWantsAdmin = false;
  try {
    urlWantsAdmin = new URLSearchParams(window.location.search).get('admin') === '1';
  } catch (e) {}
  let isAdmin = urlWantsAdmin;
  try {
    if (!isAdmin) isAdmin = localStorage.getItem(ADMIN_MODE_KEY) === '1';
  } catch (e) {}
  let adminRevealed = urlWantsAdmin || isAdmin;
  let pinModalMode = 'unlock';

  function getAdminPin() {
    try { return localStorage.getItem(ADMIN_PIN_KEY) || '2027'; } catch (e) { return '2027'; }
  }
  function setAdminPin(pin) {
    try { localStorage.setItem(ADMIN_PIN_KEY, String(pin)); } catch (e) {}
  }
  function setAdminMode(enabled) {
    isAdmin = !!enabled;
    adminRevealed = isAdmin;
    try { localStorage.setItem(ADMIN_MODE_KEY, isAdmin ? '1' : '0'); } catch (e) {}
    applyRoleUI();
    if (activeMatchId) {
      if (!isAdmin && activeDetailTab === 'admin') activeDetailTab = 'events';
      saveActiveMatchView();
      renderMatchDetail();
    }
    renderCurrent();
  }
  function applyRoleUI() {
    const icon = document.getElementById('modeToggleIcon');
    const label = document.getElementById('modeToggleLabel');
    const toggleBtn = document.getElementById('modeToggleBtn');
    const banner = document.getElementById('adminModeBanner');
    const detailAdminTabBtn = document.getElementById('detailAdminTabBtn');
    const quickAdminBtn = document.getElementById('detailQuickAdminBtn');
    const plusToggleBtn = document.getElementById('plusToggleAdminBtn');
    const plusAdminControls = document.getElementById('plusAdminControls');
    const resetAllBtn = document.getElementById('resetAllBtn');
    const addTeamBtn = document.getElementById('addTeamBtn');
    const showAdminEntry = adminRevealed || isAdmin;

    if (icon) icon.textContent = isAdmin ? '🛡️' : '🔒';
    if (label) label.textContent = isAdmin ? 'Admin ON' : 'Admin';
    if (toggleBtn) {
      toggleBtn.className = isAdmin
        ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-[#111827] text-white cursor-pointer transition'
        : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-[#f3f5f8] hover:bg-[#e5e9f0] text-[#374151] cursor-pointer transition border border-black/5';
      toggleBtn.classList.toggle('hidden', !showAdminEntry);
    }
    if (plusAdminControls) plusAdminControls.classList.toggle('hidden', !showAdminEntry);
    if (resetAllBtn) resetAllBtn.classList.toggle('hidden', !isAdmin);
    if (addTeamBtn) addTeamBtn.classList.toggle('hidden', !isAdmin);
    if (banner) banner.classList.toggle('hidden', !isAdmin);
    const scheduleBar = document.getElementById('adminScheduleBar');
    if (scheduleBar) scheduleBar.classList.toggle('hidden', !isAdmin);
    if (detailAdminTabBtn) detailAdminTabBtn.classList.toggle('hidden', !isAdmin);
    if (quickAdminBtn) quickAdminBtn.classList.toggle('hidden', !isAdmin);
    if (plusToggleBtn) {
      plusToggleBtn.textContent = isAdmin ? '👁️ Vue Spectateur' : '🔒 Ouvrir Mode Admin';
    }
  }

  let selectedAdminTeamId = null;
  let activeTab = 'matchs';
  let roundFilter = 0; // kept for compatibility with match creation
  let dateFilter = '';
  let statusFilter = 'all';
  let searchQuery = '';
  const MATCH_DETAIL_SESSION_KEY = 'mini_ligue_active_match_detail';
  const PAGE_SCROLL_KEY = 'mini_ligue_page_scroll';
  const DETAIL_SCROLL_KEY = 'mini_ligue_detail_scroll';
  let activeMatchId = null;
  let activeDetailTab = 'events';
  try {
    const savedDetail = JSON.parse(sessionStorage.getItem(MATCH_DETAIL_SESSION_KEY) || 'null');
    if (savedDetail && state.matches.some(match => match.id === savedDetail.matchId)) {
      activeMatchId = savedDetail.matchId;
      if (['events', 'details', 'lineups', 'admin'].includes(savedDetail.tab)) {
        activeDetailTab = savedDetail.tab;
      }
      if (activeDetailTab === 'admin' && !isAdmin) activeDetailTab = 'events';
    }
  } catch (error) {
    console.warn('Impossible de restaurer le match ouvert :', error);
  }

  function saveActiveMatchView() {
    try {
      if (activeMatchId) {
        sessionStorage.setItem(MATCH_DETAIL_SESSION_KEY, JSON.stringify({
          matchId: activeMatchId,
          tab: activeDetailTab
        }));
      } else {
        sessionStorage.removeItem(MATCH_DETAIL_SESSION_KEY);
      }
    } catch (error) {
      console.warn('Impossible de mémoriser le match ouvert :', error);
    }
  }

  function esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function getMatchDateKey(match) {
    const raw = String(match?.date || '').trim();
    const slash = raw.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (slash) {
      const [, day, month, year] = slash;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    const months = {
      jan: 1, janvier: 1, fév: 2, fev: 2, février: 2, fevrier: 2,
      mar: 3, mars: 3, avr: 4, avril: 4, mai: 5, juin: 6,
      juil: 7, juillet: 7, août: 8, aout: 8, sep: 9, septembre: 9,
      oct: 10, octobre: 10, nov: 11, novembre: 11, déc: 12, dec: 12, décembre: 12, decembre: 12
    };
    const monthMatch = raw.toLowerCase().match(/([^\d\s]+)?\s*(\d{1,2})\s*([a-zéûôàèç]+)/);
    if (monthMatch) {
      const day = Number(monthMatch[2]);
      const month = months[monthMatch[3]];
      if (day && month) {
        const year = month >= 1 && month <= 6 ? 2027 : 2026;
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
    return '';
  }

  function getScheduledDates() {
    return [...new Set(state.matches.map(getMatchDateKey).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }

  function formatDateKey(dateKey) {
    const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return 'Toutes les dates';
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(date);
  }

  function shiftDateKey(dateKey, days) {
    const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return dateKey;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function getTeamPlayers(team) {
    return Array.isArray(team?.players)
      ? team.players.map(player => String(player).trim()).filter(Boolean)
      : [];
  }

  function getTeam(id) {
    return state.teams.find(t => t.id === id) || { id, name: 'Équipe', code: 'EQ', color: '#334155', logo: '' };
  }

  function hasRedCard(m, teamId) {
    return (m.events || []).some(e => e.teamId === teamId && (e.type === 'red' || e.type === 'yellow_red'));
  }

  function getMatchSeconds(m) {
    let sec = Number(m.elapsedSec || 0);
    if (m.status === 'live' && m.phase !== 'Mi-temps' && m.liveStartedAt) {
      sec += Math.floor((Date.now() - m.liveStartedAt) / 1000);
    }
    return Math.max(0, sec);
  }

  function formatClock(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function getClockDisplaySeconds(m) {
    const sec = getMatchSeconds(m);
    const firstHalf = m.phase === 'Première mi-temps' || m.phase === 'Mi-temps';
    const stoppage = firstHalf
      ? Number(m.firstStoppage || 0)
      : m.phase === 'Deuxième mi-temps'
        ? Number(m.secondStoppage || 0)
        : 0;
    const regulationSec = firstHalf
      ? 30 * 60
      : m.phase === 'Deuxième mi-temps'
        ? 60 * 60
        : null;
    return regulationSec !== null && (firstHalf || stoppage > 0) ? Math.min(sec, regulationSec) : sec;
  }

  function getClockProgress(m, sec = getMatchSeconds(m)) {
    if (m.phase === 'Mi-temps') return 0.5;
    if (m.phase === 'Première mi-temps') return Math.min(0.5, sec / (60 * 60));
    if (m.phase === 'Deuxième mi-temps') return Math.min(1, 0.5 + Math.max(0, sec - 30 * 60) / (60 * 60));
    return m.status === 'finished' ? 1 : 0;
  }

  function getStoppageState(m) {
    const sec = getMatchSeconds(m);
    const firstHalf = m.phase === 'Première mi-temps' || m.phase === 'Mi-temps';
    const stoppage = firstHalf
      ? Math.max(0, Number(m.firstStoppage || 0))
      : m.phase === 'Deuxième mi-temps'
        ? Math.max(0, Number(m.secondStoppage || 0))
        : 0;
    const baseSec = firstHalf ? 30 * 60 : 60 * 60;
    const stoppageStarted = firstHalf
      ? sec >= baseSec
      : m.phase === 'Deuxième mi-temps' && stoppage > 0 && sec >= baseSec;
    const elapsed = Math.max(0, sec - baseSec);
    return { stoppage, stoppageStarted, elapsed };
  }

  function getStoppageDisplay(m, separateFromClock = false) {
    const { stoppage, stoppageStarted, elapsed } = getStoppageState(m);
    const visible = stoppageStarted;
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `<div data-stoppage-clock class="h-5 ${separateFromClock ? 'mt-4' : 'mt-0'} ${visible ? 'text-[11px] leading-5 font-bold whitespace-nowrap' : ''}">
      <span data-stoppage-elapsed class="text-[#6b7280]">${visible ? `+${minutes}:${String(seconds).padStart(2, '0')}` : ''}</span>
      <span data-stoppage-limit class="text-red-600 ${visible && stoppage > 0 ? '' : 'hidden'}">${visible && stoppage > 0 ? ` / ${stoppage}` : ''}</span>
    </div>`;
  }

  function updateMatchDetailClock(m) {
    const scoreboard = document.getElementById('detailScoreboard');
    const label = scoreboard.querySelector('[data-clock-label]');
    if (!label) return;

    label.textContent = formatClock(getClockDisplaySeconds(m));
    const ring = scoreboard.querySelector('[data-clock-ring]');
    const circumference = Number(ring.getAttribute('stroke-dasharray'));
    ring.setAttribute('stroke-dashoffset', (circumference * (1 - getClockProgress(m))).toFixed(1));

    const { stoppage, stoppageStarted, elapsed } = getStoppageState(m);
    const visible = stoppageStarted;
    const stoppageElapsed = scoreboard.querySelector('[data-stoppage-elapsed]');
    const stoppageLimit = scoreboard.querySelector('[data-stoppage-limit]');
    stoppageElapsed.textContent = visible
      ? `+${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`
      : '';
    stoppageLimit.textContent = visible && stoppage > 0 ? ` / ${stoppage}` : '';
    stoppageLimit.classList.toggle('hidden', !visible || stoppage <= 0);
    scoreboard.querySelector('[data-stoppage-clock]').classList.toggle('text-[11px]', visible);
    scoreboard.querySelector('[data-stoppage-clock]').classList.toggle('leading-5', visible);
    scoreboard.querySelector('[data-stoppage-clock]').classList.toggle('font-bold', visible);
    scoreboard.querySelector('[data-stoppage-clock]').classList.toggle('whitespace-nowrap', visible);
  }

  function getMatchMinuteLabel(m, minuteValue) {
    const minute = String(minuteValue || '').trim();
    if (minute.includes('+')) return minute;
    const rawMinute = parseInt(minute, 10);
    if (!Number.isFinite(rawMinute)) return '1';
    if (m.phase === 'Première mi-temps' && rawMinute >= 30) {
      const stoppage = Math.max(0, Number(m.firstStoppage || 0));
      return stoppage && rawMinute >= 30 ? `30+${rawMinute - 30 + stoppage}` : '30';
    }
    if (m.phase === 'Deuxième mi-temps' && rawMinute >= 30) {
      const stoppage = Math.max(0, Number(m.secondStoppage || 0));
      const baseMinute = Math.min(30, rawMinute - 30);
      return stoppage && baseMinute === 30 ? `30+${stoppage}` : String(baseMinute || 30);
    }
    return String(rawMinute);
  }

  function getMinuteSortValue(value) {
    const text = String(value || '0');
    const parts = text.split('+').map(Number);
    return (parts[0] || 0) + (parts[1] || 0) / 100;
  }

  function getCurrentMinuteLabel(m) {
    const sec = getMatchSeconds(m);
    if (m.phase === 'Première mi-temps') {
      return sec < 30 * 60
        ? String(Math.max(1, Math.floor(sec / 60) || 1))
        : '30';
    }
    if (m.phase === 'Deuxième mi-temps') {
      const secondMinute = 30 + Math.floor(Math.max(0, sec - 30 * 60) / 60);
      if (sec < 60 * 60) return String(Math.min(59, secondMinute));
      return '60';
    }
    return String(Math.max(1, Math.floor(sec / 60) || 1));
  }

  function circularTimerSvg(m, size = 56, showSeconds = false) {
    const sec = getMatchSeconds(m);
    let ringColor = '#00b894';
    if (m.phase === 'Mi-temps') {
      ringColor = '#eab308';
    } else if (m.phase === 'Première mi-temps') {
      ringColor = '#00b894';
    }
    const r = (size / 2) - 1.5;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - getClockProgress(m, sec));
    const minLabel = showSeconds ? formatClock(getClockDisplaySeconds(m)) : getCurrentMinuteLabel(m);
    const stoppage = m.phase === 'Première mi-temps'
      ? Math.max(0, Number(m.firstStoppage || 0))
      : m.phase === 'Deuxième mi-temps'
        ? Math.max(0, Number(m.secondStoppage || 0))
        : 0;
    const stoppageStarted = m.phase === 'Première mi-temps'
      ? sec >= 30 * 60
      : m.phase === 'Deuxième mi-temps'
        ? sec >= 60 * 60
        : false;

    // Keep timed goal markers, and retain a marker when the score was adjusted manually.
    const goalEvents = (m.events || []).filter(e =>
      e.type === 'goal' && (e.teamId === m.homeId || e.teamId === m.awayId)
    );
    const homeEvGoals = goalEvents.filter(e => e.teamId === m.homeId).length;
    const awayEvGoals = goalEvents.filter(e => e.teamId === m.awayId).length;
    const homeGoals = Math.max(homeEvGoals, Number(m.homeScore || 0));
    const awayGoals = Math.max(awayEvGoals, Number(m.awayScore || 0));

    let goalDots = '';
    const addGoalDot = (teamId, minute, duplicateIndex = 0) => {
      const boundedMinute = Math.max(0, Math.min(60, minute));
      const angle = (boundedMinute / 60) * Math.PI * 2 - Math.PI / 2
        + (duplicateIndex === 0 ? 0 : (duplicateIndex % 2 ? 1 : -1) * 0.12);
      const left = size / 2 + r * Math.cos(angle);
      const top = size / 2 + r * Math.sin(angle);
      const teamName = esc(getTeam(teamId).name);
      const sideClass = teamId === m.awayId ? 'ring-goal-away' : '';
      goalDots += `<span class="ring-goal-ball ${sideClass}" style="left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;" title="But ${teamName} • ${boundedMinute}'">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.4" fill="#fff" stroke="#111827" stroke-width="1.8"/>
          <path d="M12 7.1l4.1 3-1.6 4.8H9.5l-1.6-4.8z" fill="#111827"/>
          <path d="M12 7.1V2.4M16.1 10.1l4.5-1.4M14.5 14.9l2.8 4.2M9.5 14.9l-2.8 4.2M7.9 10.1l-4.5-1.4" fill="none" stroke="#111827" stroke-width="1.35" stroke-linejoin="round"/>
          <path d="M2.1 10.1l4.6 1.2M21.9 10.1l-4.4 1.2M11.7 19.1l.6 3.1M6.7 19.1l-3.8-2.7M17.3 19.1l3.8-2.7" fill="none" stroke="#111827" stroke-width="1.05"/>
        </svg>
      </span>`;
    };
    goalEvents.forEach((event, index) => {
      const minuteValue = getMinuteSortValue(event.minute);
      const minute = minuteValue > 0 ? Math.round(minuteValue) : Math.floor(sec / 60);
      const duplicateIndex = goalEvents.slice(0, index).filter(previous =>
        getMinuteSortValue(previous.minute) === minuteValue
      ).length;
      addGoalDot(event.teamId, minute, duplicateIndex);
    });
    const currentMinute = Math.floor(sec / 60);
    for (let i = homeEvGoals; i < homeGoals; i++) addGoalDot(m.homeId, currentMinute, i - homeEvGoals);
    for (let i = awayEvGoals; i < awayGoals; i++) addGoalDot(m.awayId, currentMinute, i - awayEvGoals);

    return `
      <div class="relative inline-flex items-center justify-center shrink-0" style="width:${size}px;height:${size}px;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="-rotate-90">
          <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="#ffffff" stroke="#e5e9ef" stroke-width="1.8"/>
          <circle data-clock-ring cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${ringColor}" stroke-width="1.8"
            stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" stroke-linecap="round"/>
        </svg>
        <span data-clock-label class="absolute ${showSeconds ? 'text-xs' : 'text-[10px]'} font-extrabold text-[#00a383]">${minLabel}</span>
        ${goalDots}
      </div>
    `;
  }

  function showToast(msg) {
    const box = document.getElementById('toastBox');
    const el = document.createElement('div');
    el.className = 'toast-anim bg-[#111827] text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg text-center';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.2s'; setTimeout(() => el.remove(), 220); }, 2500);
  }

  function renderMatchCard(m) {
    const h = getTeam(m.homeId);
    const a = getTeam(m.awayId);
    const hRed = hasRedCard(m, h.id) ? '<span class="card-icon card-red ml-1" title="Carton rouge"></span>' : '';
    const aRed = hasRedCard(m, a.id) ? '<span class="card-icon card-red mr-1" title="Carton rouge"></span>' : '';

    if (m.status === 'live') {
      return `
        <div class="match-card match-card-featured match-card-live relative" data-open-match="${m.id}">
          <span class="live-pill absolute left-1/2 -translate-x-1/2 -top-2.5"><span class="pulse-dot"></span>Live</span>
          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div class="flex flex-col items-center gap-1.5 min-w-0">
              <img src="${h.logo}" alt="${esc(h.name)}" class="team-logo" />
              <div class="text-xs font-bold text-[#18202c] truncate max-w-full flex items-center justify-center">${esc(h.name)}${hRed}</div>
            </div>
            <div class="flex flex-col items-center">
              <div class="flex items-center gap-2.5">
                <span class="text-xl font-black text-[#111827]">${m.homeScore ?? 0}</span>
                ${circularTimerSvg(m, 64, true)}
                <span class="text-xl font-black text-[#111827]">${m.awayScore ?? 0}</span>
              </div>
              ${getStoppageDisplay(m, true)}
              <div class="h-5"></div>
            </div>
            <div class="flex flex-col items-center gap-1.5 min-w-0">
              <img src="${a.logo}" alt="${esc(a.name)}" class="team-logo" />
              <div class="text-xs font-bold text-[#18202c] truncate max-w-full flex items-center justify-center">${aRed}${esc(a.name)}</div>
            </div>
          </div>
          ${m.phase === 'Mi-temps' ? '<div class="text-center text-[11px] font-bold text-amber-600 mt-1.5">Mi-temps</div>' : ''}
          ${isAdmin ? `
            <div class="flex items-center justify-end gap-1.5 mt-2 pt-2 border-t border-black/5">
              ${m.published === false ? '<span class="mr-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#6c7788]">Brouillon</span>' : ''}
              <button type="button" data-edit-match="${m.id}" class="px-2.5 py-1 rounded-lg bg-[#f3f5f8] hover:bg-slate-200 text-[#374151] text-[10px] font-bold cursor-pointer">✎ Modifier</button>
              <button type="button" data-del-match="${m.id}" class="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold cursor-pointer">🗑</button>
            </div>
          ` : ''}
        </div>
      `;
    }

    const isFinished = m.status === 'finished';
    return `
      <div class="match-card ${isFinished ? 'match-card-featured match-card-finished' : ''}" data-open-match="${m.id}">
        <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div class="flex items-center justify-end gap-2 min-w-0">
            <span class="text-xs font-bold text-[#18202c] truncate flex items-center">${esc(h.name)}${hRed}</span>
            <img src="${h.logo}" alt="${esc(h.name)}" class="team-logo team-logo-sm" />
          </div>
          <div class="text-center">
            <div class="px-3 py-1 rounded-lg text-xs font-extrabold ${isFinished ? 'bg-[#e9f2ee] text-[#111827]' : 'bg-[#f1f5f9] text-[#4b5563]'}">
              ${isFinished ? `${m.homeScore ?? 0} - ${m.awayScore ?? 0}` : esc(m.time)}
            </div>
            <div class="text-[9px] font-semibold text-[#8590a0] mt-0.5">${isFinished ? 'Terminé' : esc(m.date)}</div>
          </div>
          <div class="flex items-center justify-start gap-2 min-w-0">
            <img src="${a.logo}" alt="${esc(a.name)}" class="team-logo team-logo-sm" />
            <span class="text-xs font-bold text-[#18202c] truncate flex items-center">${aRed}${esc(a.name)}</span>
          </div>
        </div>
        ${isAdmin ? `
          <div class="flex items-center justify-end gap-1.5 mt-2 pt-2 border-t border-black/5">
            ${m.published === false ? '<span class="mr-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#6c7788]">Masqué (Brouillon)</span>' : ''}
            <button type="button" data-edit-match="${m.id}" class="px-2.5 py-1 rounded-lg bg-[#f3f5f8] hover:bg-slate-200 text-[#374151] text-[10px] font-bold cursor-pointer">✎ Modifier</button>
            <button type="button" data-del-match="${m.id}" class="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold cursor-pointer">🗑</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderMatchesFeed() {
    const label = document.getElementById('currentDateLabel');
    label.textContent = dateFilter
      ? formatDateKey(dateFilter)
      : 'Toutes les dates';

    const q = searchQuery.trim().toLowerCase();
    const filtered = state.matches.filter(m => {
      if (!isAdmin && m.published === false) return false;
      if (dateFilter && getMatchDateKey(m) !== dateFilter) return false;
      if (roundFilter !== 0 && m.round !== roundFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (q) {
        const hn = getTeam(m.homeId).name.toLowerCase();
        const an = getTeam(m.awayId).name.toLowerCase();
        if (!hn.includes(q) && !an.includes(q)) return false;
      }
      return true;
    });

    const feed = document.getElementById('matchesFeed');
    if (!filtered.length) {
      feed.innerHTML = `
        <div class="bg-white rounded-2xl p-8 text-center space-y-2 border border-black/5">
          <div class="text-2xl">📅</div>
          <div class="text-xs font-bold text-[#18202c]">Aucun match programmé</div>
          <p class="text-[11px] text-[#6c7788]">${isAdmin ? 'Cliquez sur <strong>+ Ajouter</strong> pour programmer les matchs de cette semaine.' : "L'organisateur n'a pas encore publié les matchs de cette semaine."}</p>
        </div>`;
      return;
    }

    const groups = {};
    filtered.forEach(m => {
      if (m.status === 'live') return;
      const competition = m.competition === 'friendly' ? 'friendly' : 'league';
      const key = `${competition}:${m.round || 1}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(m);
    });

    let html = '';
    // If any live match exists, pin a "En Direct / Favoris" group on top like Screenshot 1
    const liveOnes = filtered.filter(m => m.status === 'live');
    if (liveOnes.length) {
      html += `
        <div class="space-y-2">
          <div class="group-header">
            <span class="flex items-center gap-1.5">★ En Direct</span>
            <span class="live-pill"><span class="pulse-dot"></span>${liveOnes.length}</span>
          </div>
          <div class="space-y-2">${liveOnes.map(renderMatchCard).join('')}</div>
        </div>
      `;
    }

    Object.keys(groups).sort((a, b) => {
      const [typeA, roundA] = a.split(':');
      const [typeB, roundB] = b.split(':');
      if (typeA !== typeB) return typeA === 'league' ? -1 : 1;
      return Number(roundA) - Number(roundB);
    }).forEach(key => {
      const [competition, roundValue] = key.split(':');
      const r = Number(roundValue);
      const list = groups[key];
      const competitionTitle = competition === 'friendly'
        ? 'Matchs amicaux'
        : `Mini-Ligue • Journée ${r}`;
      html += `
        <div class="space-y-2">
          <div class="group-header">
            <span class="flex items-center gap-2">⚽ ${competitionTitle}</span>
            <span class="text-[#6b7280] text-xs font-bold">${list.length} ${list.length > 1 ? 'matchs' : 'match'}</span>
          </div>
          <div class="space-y-2">${list.map(renderMatchCard).join('')}</div>
        </div>
      `;
    });
    feed.innerHTML = html;
  }

  function renderLiveView() {
    const lives = state.matches.filter(m => m.status === 'live' && (isAdmin || m.published !== false));
    document.getElementById('liveCountBadge').textContent = `${lives.length} En direct`;
    const liveNav = document.querySelector('[data-tab="live"]');
    const liveBadge = document.getElementById('bottomLiveBadge');
    if (liveNav) {
      liveNav.classList.toggle('has-live', lives.length > 0);
      liveNav.style.color = lives.length > 0 ? '#dc2626' : '';
    }
    if (liveBadge) liveBadge.classList.toggle('hidden', lives.length === 0);
    const el = document.getElementById('liveMatchesList');
    if (!lives.length) {
      el.innerHTML = `
        <div class="bg-white rounded-2xl p-8 text-center space-y-2 border border-black/5">
          <div class="text-2xl">⚽</div>
          <div class="text-sm font-bold text-[#18202c]">Aucun match en direct</div>
          <p class="text-xs text-[#6c7788]">Ouvrez un match depuis l'onglet <strong>Matchs</strong> puis allez sur <strong>Gérer</strong> pour le lancer en direct.</p>
        </div>
      `;
      return;
    }
    el.innerHTML = `<div class="space-y-2">${lives.map(renderMatchCard).join('')}</div>`;
  }

  function computeStandings() {
    const rows = {};
    state.teams.forEach(t => {
      rows[t.id] = { team: t, mj: 0, v: 0, n: 0, d: 0, bp: 0, bc: 0, diff: 0, pts: 0 };
    });
    state.matches.forEach(m => {
      if ((m.status !== 'finished' && m.status !== 'live') || m.homeScore === null || m.awayScore === null) return;
      const h = rows[m.homeId], a = rows[m.awayId];
      if (!h || !a) return;
      const hs = Number(m.homeScore), as = Number(m.awayScore);
      h.mj++; a.mj++; h.bp += hs; h.bc += as; a.bp += as; a.bc += hs;
      if (hs > as) { h.v++; h.pts += 3; a.d++; }
      else if (hs < as) { a.v++; a.pts += 3; h.d++; }
      else { h.n++; h.pts += 1; a.n++; a.pts += 1; }
    });
    return Object.values(rows).map(r => { r.diff = r.bp - r.bc; return r; })
      .sort((a, b) => b.pts - a.pts || b.diff - a.diff || b.bp - a.bp || a.team.name.localeCompare(b.team.name));
  }

  function renderStandings() {
    const rows = computeStandings();
    document.getElementById('standingsTableBody').innerHTML = rows.map((r, i) => `
      <tr>
        <td class="text-center">
          <span class="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${i < 2 ? 'bg-[#00b894] text-white' : 'bg-[#edf1f5] text-[#374151]'}">${i + 1}</span>
        </td>
        <td>
          <div class="flex items-center gap-2">
            <img src="${r.team.logo}" alt="${esc(r.team.name)}" class="w-6 h-6 rounded-md object-cover border border-black/10" />
            <span class="font-bold text-[#18202c]">${esc(r.team.name)}</span>
          </div>
        </td>
        <td class="text-center font-semibold text-[#4b5563]">${r.mj}</td>
        <td class="text-center text-emerald-700 font-semibold">${r.v}</td>
        <td class="text-center text-amber-600 font-semibold">${r.n}</td>
        <td class="text-center text-red-600 font-semibold">${r.d}</td>
        <td class="text-center font-bold ${r.diff > 0 ? 'text-emerald-700' : r.diff < 0 ? 'text-red-600' : 'text-[#6c7788]'}">${r.diff > 0 ? '+' : ''}${r.diff}</td>
        <td class="text-center"><span class="font-black text-[#111827]">${r.pts}</span></td>
      </tr>
    `).join('');
  }

  function renderTeams() {
    const countLabel = document.getElementById('teamsCountLabel');
    if (countLabel) countLabel.textContent = `${state.teams.length} équipes`;
    const addTeamBtn = document.getElementById('addTeamBtn');
    if (addTeamBtn) addTeamBtn.classList.toggle('hidden', !isAdmin);
    document.getElementById('teamsGrid').innerHTML = state.teams.map(t => `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-black/5 flex flex-col items-center gap-2.5 text-center">
        <img src="${t.logo}" alt="${esc(t.name)}" class="team-logo team-logo-lg" />
        <div class="text-sm font-bold text-[#18202c] truncate w-full">${esc(t.name)}</div>
        ${isAdmin ? `<button type="button" data-edit-team="${t.id}" class="text-[11px] font-bold text-[#00997b] bg-[#e6f7f2] hover:bg-[#d2f1e8] px-3 py-1 rounded-full cursor-pointer transition">Modifier</button>` : ''}
      </div>
    `).join('');
  }

  /* ============ MATCH DETAIL (Screenshot 2) ============ */
  function openMatchDetail(matchId, startTab = 'events') {
    selectedAdminTeamId = null;
    activeMatchId = matchId;
    activeDetailTab = startTab;
    saveActiveMatchView();
    document.getElementById('matchDetailView').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderMatchDetail();
    const savedDetailScroll = Number(sessionStorage.getItem(DETAIL_SCROLL_KEY) || 0);
    requestAnimationFrame(() => {
      document.getElementById('matchDetailView').scrollTop = savedDetailScroll;
    });
  }

  function closeMatchDetail() {
    activeMatchId = null;
    saveActiveMatchView();
    document.getElementById('matchDetailView').classList.add('hidden');
    document.body.style.overflow = '';
    renderCurrent();
  }

  function renderMatchDetail() {
    const m = state.matches.find(x => x.id === activeMatchId);
    if (!m) return;
    const h = getTeam(m.homeId);
    const a = getTeam(m.awayId);
    const hRed = hasRedCard(m, h.id) ? '<span class="card-icon card-red ml-1"></span>' : '';
    const aRed = hasRedCard(m, a.id) ? '<span class="card-icon card-red ml-1"></span>' : '';

    document.getElementById('detailLeaguePill').textContent = m.competition === 'friendly'
      ? 'Matchs amicaux'
      : `Mini-Ligue • Journée ${m.round}`;

    const hasScore = m.status === 'live' || m.status === 'finished';
    document.getElementById('detailScoreboard').innerHTML = `
      <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
        <div class="flex flex-col items-center gap-2 min-w-0">
          <div class="text-xs font-bold text-[#18202c] flex items-center justify-center truncate max-w-full">${esc(h.name)}${hRed}</div>
          <img src="${h.logo}" alt="${esc(h.name)}" class="team-logo team-logo-lg" />
        </div>
        <div class="flex flex-col items-center">
          <div class="flex items-center gap-3">
            <span class="text-3xl font-black text-[#111827]">${hasScore ? (m.homeScore ?? 0) : '-'}</span>
            ${circularTimerSvg(m, 82, m.status === 'live')}
            <span class="text-3xl font-black text-[#111827]">${hasScore ? (m.awayScore ?? 0) : '-'}</span>
          </div>
          ${m.status === 'live' ? `<div class="text-[11px] font-semibold text-[#6c7788] mt-1.5">${esc(m.phase || 'Première mi-temps')}</div>` : ''}
          ${getStoppageDisplay(m)}
        </div>
        <div class="flex flex-col items-center gap-2 min-w-0">
          <div class="text-xs font-bold text-[#18202c] flex items-center justify-center truncate max-w-full">${esc(a.name)}${aRed}</div>
          <img src="${a.logo}" alt="${esc(a.name)}" class="team-logo team-logo-lg" />
        </div>
      </div>
    `;

    document.querySelectorAll('[data-dtab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dtab === activeDetailTab);
    });
    ['events', 'details', 'lineups', 'admin'].forEach(t => {
      document.getElementById(`dtab-${t}`).classList.toggle('hidden', t !== activeDetailTab);
    });

    renderDetailEvents(m, h, a);
    renderDetailInfo(m, h, a);
    renderDetailLineups(m, h, a);
    renderDetailAdmin(m, h, a);
  }

  function eventIconHtml(type, reason) {
    if (type === 'goal' && reason === 'Penalty') return '<span class="penalty-goal-icon" role="img" aria-label="But sur penalty" title="But sur penalty"><span class="penalty-mini-goal"></span><span class="penalty-mini-keeper"></span></span>';
    if (type === 'goal') return '<span class="goal-box-icon" title="But">⚽</span>';
    if (type === 'penalty_missed') return '<span class="penalty-missed-icon" role="img" aria-label="Penalty raté" title="Penalty raté">⚽<span>×</span></span>';
    if (type === 'var_no_goal') return '<span class="var-ball-icon" title="But annulé (VAR)">⊘</span>';
    if (type === 'yellow') return '<span class="card-icon card-yellow card-icon-lg"></span>';
    if (type === 'yellow_red') return '<span class="card-stack" title="2ème jaune / Carton rouge"><span class="cy"></span><span class="cr"></span></span>';
    if (type === 'red') return '<span class="card-icon card-red card-icon-lg"></span>';
    if (type === 'sub') return '<span class="flex flex-col text-[12px] font-black leading-none"><span class="text-emerald-600">→</span><span class="text-red-500">←</span></span>';
    return '<span>•</span>';
  }

  function renderDetailEvents(m, h, a) {
    const recordedEvents = m.events || [];
    let lastHalftimeIndex = -1;
    recordedEvents.forEach((event, index) => {
      if (event.type === 'halftime') lastHalftimeIndex = index;
    });
    const events = recordedEvents.map((event, index) => {
      const savedPeriod = Number(event.period);
      const displayPeriod = savedPeriod === 1 || savedPeriod === 2
        ? savedPeriod
        : lastHalftimeIndex >= 0 && index > lastHalftimeIndex ? 2 : 1;
      return { ...event, displayPeriod, originalIndex: index };
    }).sort((x, y) =>
      y.displayPeriod - x.displayPeriod ||
      getMinuteSortValue(y.minute) - getMinuteSortValue(x.minute) ||
      y.originalIndex - x.originalIndex
    );
    const hasHalftime = events.some(event => event.type === 'halftime');
    let secondHalfLabelAdded = false;
    const box = document.getElementById('dtab-events');
    if (!events.length) {
      box.innerHTML = `
        <div class="text-sm font-bold text-[#4b5563] px-1 mb-2">Événements</div>
        <div class="bg-white rounded-2xl p-8 text-center space-y-2 border border-black/5">
          <div class="text-2xl">⏱️</div>
          <div class="text-xs font-bold text-[#18202c]">Aucun événement pour le moment</div>
          <p class="text-[11px] text-[#6c7788]">${isAdmin ? "Ouvrez l'onglet <strong>Gérer</strong> pour lancer le match en direct et publier buts, VAR, cartons ou changements." : "Les buts, cartons et décisions VAR apparaîtront ici dès le coup d'envoi."}</p>
        </div>
      `;
      return;
    }

    const rows = events.map(ev => {
      let secondHalfLabel = '';
      if (hasHalftime && !secondHalfLabelAdded && ev.displayPeriod === 2) {
        secondHalfLabel = '<div class="text-[10px] font-extrabold tracking-wide text-emerald-800 uppercase text-center py-1">2ème mi-temps</div>';
        secondHalfLabelAdded = true;
      }
      if (ev.type === 'halftime') {
        if (hasHalftime && !secondHalfLabelAdded) {
          secondHalfLabel = '<div class="text-[10px] font-extrabold tracking-wide text-emerald-800 uppercase text-center py-1">2ème mi-temps</div>';
          secondHalfLabelAdded = true;
        }
        return `
          ${secondHalfLabel}
          <div class="bg-[#e6eaef] rounded-xl py-2.5 text-center">
            <div class="text-sm font-black text-[#18202c]">${ev.htScore || `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`}</div>
            <div class="text-[11px] font-semibold text-[#4b5563]">Mi-temps</div>
          </div>
        `;
      }
      const isHome = ev.teamId === h.id;
      const labelMain = esc(ev.player || 'Joueur');
      let labelSub = '';
      if (ev.type === 'sub') {
        const inj = ev.injured ? '<span class="injury-dot">+</span>' : '';
        labelSub = ev.subPlayer ? `<div class="text-[11px] text-[#6c7788]">${esc(ev.subPlayer)}${inj}</div>` : '';
      } else if (ev.type === 'goal') {
        labelSub = `<div class="text-[11px] text-emerald-700 font-semibold">${esc(ev.reason || 'But !')}</div>`;
      } else if (ev.type === 'penalty_missed') {
        labelSub = '<div class="text-[11px] text-red-600 font-semibold">Penalty raté</div>';
      } else if (ev.type === 'var_no_goal') {
        labelSub = `<div class="text-[11px] text-orange-700 font-semibold">${esc(ev.reason || 'But annulé')}</div>`;
      } else if (ev.type === 'yellow_red') {
        labelSub = `<div class="text-[11px] text-red-600 font-semibold">2ème jaune • Rouge</div>`;
      } else if (ev.type === 'red') {
        labelSub = `<div class="text-[11px] text-red-600 font-semibold">Carton rouge</div>`;
      } else if (ev.type === 'yellow') {
        labelSub = `<div class="text-[11px] text-amber-700 font-semibold">Carton jaune</div>`;
      }

      const icon = eventIconHtml(ev.type, ev.reason);
      const minBadge = ev.type === 'var_no_goal'
        ? `<span class="min-ring-var"><span class="text-[11px] font-extrabold">${esc(ev.minute)}'</span><span class="text-[8px] font-bold tracking-wider uppercase text-orange-700">VAR</span></span>`
        : ev.type === 'goal'
          ? `<span class="min-ring">${esc(ev.minute)}'</span>`
          : `<span class="min-plain">${esc(ev.minute)}'</span>`;

      const rowBg = ev.type === 'var_no_goal'
        ? 'bg-orange-50/40 border-orange-200/70'
        : ev.type === 'penalty_missed'
          ? 'bg-red-50/40 border-red-200/70'
          : 'bg-white border-black/5';

      if (isHome) {
        return `
          ${secondHalfLabel}
          <div class="${rowBg} rounded-xl px-3 py-3 border">
            <div class="grid grid-cols-[1fr_48px_1fr] items-center gap-2">
              <div class="flex items-center justify-end gap-2 text-right min-w-0">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-[#18202c] truncate ${ev.type === 'var_no_goal' ? 'line-through decoration-orange-400' : ''}">${labelMain}</div>
                  ${labelSub}
                </div>
                ${icon}
              </div>
              <div class="flex items-center justify-center">${minBadge}</div>
              <div></div>
            </div>
          </div>
        `;
      }
      return `
        ${secondHalfLabel}
        <div class="${rowBg} rounded-xl px-3 py-3 border">
          <div class="grid grid-cols-[1fr_48px_1fr] items-center gap-2">
            <div></div>
            <div class="flex items-center justify-center">${minBadge}</div>
            <div class="flex items-center justify-start gap-2 text-left min-w-0">
              ${icon}
              <div class="min-w-0">
                <div class="text-xs font-bold text-[#18202c] truncate ${ev.type === 'var_no_goal' ? 'line-through decoration-orange-400' : ''}">${labelMain}</div>
                ${labelSub}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    box.innerHTML = `<div class="text-sm font-bold text-[#4b5563] px-1 mb-2">Événements</div><div class="space-y-2">${rows}</div>`;
  }

  function renderDetailInfo(m, h, a) {
    const count = (tid, type) => (m.events || []).filter(e => e.teamId === tid && e.type === type).length;
    document.getElementById('dtab-details').innerHTML = `
      <div class="bg-white rounded-2xl p-4 space-y-3 border border-black/5 text-xs">
        <div class="flex justify-between py-1.5 border-b border-black/5"><span class="text-[#6c7788]">Compétition</span><span class="font-bold">Mini-Ligue 2027</span></div>
        <div class="flex justify-between py-1.5 border-b border-black/5"><span class="text-[#6c7788]">Journée</span><span class="font-bold">Journée ${m.round}</span></div>
        <div class="flex justify-between py-1.5 border-b border-black/5"><span class="text-[#6c7788]">Date &amp; Horaire</span><span class="font-bold">${esc(m.date)} • ${esc(m.slot)}</span></div>
        <div class="flex justify-between py-1.5 border-b border-black/5"><span class="text-[#6c7788]">Terrain</span><span class="font-bold">${esc(m.pitch)} (5 vs 5)</span></div>
        <div class="flex justify-between py-1.5"><span class="text-[#6c7788]">Statut</span><span class="font-bold">${m.status === 'live' ? 'En direct' : m.status === 'finished' ? 'Terminé' : 'À venir'}</span></div>
      </div>

      <div class="bg-white rounded-2xl p-4 space-y-3 border border-black/5 text-xs mt-3">
        <div class="font-bold text-sm text-[#18202c] text-center mb-1">Statistiques du match</div>
        ${[
          { label: 'Buts', fn: tid => count(tid, 'goal') },
          { label: 'Buts annulés (VAR)', fn: tid => count(tid, 'var_no_goal') },
          { label: 'Cartons jaunes', fn: tid => count(tid, 'yellow') + count(tid, 'yellow_red') },
          { label: 'Cartons rouges', fn: tid => count(tid, 'red') + count(tid, 'yellow_red') }
        ].map(row => `
            <div class="grid grid-cols-[40px_1fr_40px] items-center text-center py-1">
              <span class="font-black text-[#111827]">${row.fn(h.id)}</span>
              <span class="text-[#6c7788] font-medium">${row.label}</span>
              <span class="font-black text-[#111827]">${row.fn(a.id)}</span>
            </div>
          `).join('')}
      </div>
    `;
  }

  function renderDetailLineups(m, h, a) {
    document.getElementById('dtab-lineups').innerHTML = `
      <div class="grid grid-cols-2 gap-3">
        ${[h, a].map(t => `
          <div class="bg-white rounded-2xl p-3.5 border border-black/5 space-y-2.5 text-center">
            <img src="${t.logo}" alt="${esc(t.name)}" class="team-logo mx-auto" />
            <div class="text-xs font-bold text-[#18202c]">${esc(t.name)}</div>
            ${getTeamPlayers(t).length
              ? `<div class="space-y-1 text-left">${getTeamPlayers(t).map((player, index) => `
                  <div class="flex items-center gap-2 rounded-lg bg-[#f3f5f8] px-2 py-1.5">
                    <span class="w-5 h-5 shrink-0 rounded-full bg-[#111827] text-white text-[9px] font-black flex items-center justify-center">${index + 1}</span>
                    <span class="text-[11px] font-semibold text-[#18202c] truncate">${esc(player)}</span>
                  </div>
                `).join('')}</div>`
              : `<div class="text-[10px] text-[#6c7788] bg-[#f3f5f8] rounded-lg py-2 px-2">
                  Aucun joueur ajouté
                </div>`}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderDetailAdmin(m, h, a) {
    if (!isAdmin) {
      document.getElementById('dtab-admin').innerHTML = '';
      return;
    }
    const curMin = getCurrentMinuteLabel(m);
    const selectedTeam = selectedAdminTeamId === a.id ? a : h;
    const selectedPlayers = getTeamPlayers(selectedTeam);
    const playerOptions = selectedPlayers.map(player => `<option value="${esc(player)}">${esc(player)}</option>`).join('');
    const evIconTxt = tp => tp === 'goal' ? '⚽' : tp === 'penalty_missed' ? '❌ Penalty raté' : tp === 'var_no_goal' ? '🟠 VAR' : tp === 'yellow' ? '🟨' : tp === 'yellow_red' ? '🟨🟥' : tp === 'red' ? '🟥' : tp === 'sub' ? '⇄' : '⏸';
    document.getElementById('dtab-admin').innerHTML = `
      <div class="space-y-3">
        <!-- Live Status Buttons -->
        <div class="bg-white rounded-2xl p-3.5 border border-black/5 space-y-2">
          <div class="flex items-center justify-between">
            <div class="text-xs font-bold text-[#18202c]">Contrôle du match (Direct)</div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#00997b]">Organisateur</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" id="admStartBtn" class="py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">▶ Lancer EN DIRECT</button>
            <button type="button" id="admHalfBtn" class="py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold cursor-pointer">⏸ Mi-temps</button>
            <button type="button" id="admSecondBtn" class="py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold cursor-pointer">▶ 2ème mi-temps</button>
            <button type="button" id="admFinishBtn" class="py-2 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold cursor-pointer">■ Terminer</button>
          </div>
          <div class="grid grid-cols-2 gap-2 pt-1">
            <label class="text-[10px] font-bold text-[#6c7788]">Temps ajouté - 1er
              <input id="admFirstStoppage" type="number" min="0" max="20" value="${Number(m.firstStoppage || 0)}" class="mt-1 w-full rounded-lg bg-[#f3f5f8] px-2 py-1.5 text-xs text-center font-bold" />
            </label>
            <label class="text-[10px] font-bold text-[#6c7788]">Temps ajouté - 2ème
              <input id="admSecondStoppage" type="number" min="0" max="20" value="${Number(m.secondStoppage || 0)}" class="mt-1 w-full rounded-lg bg-[#f3f5f8] px-2 py-1.5 text-xs text-center font-bold" />
            </label>
          </div>
        </div>

        <!-- Manual Score Override -->
        <div class="bg-white rounded-2xl p-3.5 border border-black/5">
          <div class="text-[11px] font-bold text-[#6c7788] text-center mb-2">Correction rapide du score</div>
          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
            <div class="flex items-center justify-center gap-1.5">
              <button type="button" id="admHomeMinus" class="w-8 h-8 rounded-full bg-[#f3f5f8] hover:bg-slate-200 font-black text-sm cursor-pointer">−</button>
              <span class="text-lg font-black w-6">${m.homeScore ?? 0}</span>
              <button type="button" id="admHomePlus" class="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#00997b] font-black text-sm cursor-pointer">+</button>
            </div>
            <span class="text-xs font-bold text-[#9ca3af]">—</span>
            <div class="flex items-center justify-center gap-1.5">
              <button type="button" id="admAwayMinus" class="w-8 h-8 rounded-full bg-[#f3f5f8] hover:bg-slate-200 font-black text-sm cursor-pointer">−</button>
              <span class="text-lg font-black w-6">${m.awayScore ?? 0}</span>
              <button type="button" id="admAwayPlus" class="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#00997b] font-black text-sm cursor-pointer">+</button>
            </div>
          </div>
        </div>

        <!-- Add Live Event -->
        <div class="bg-white rounded-2xl p-3.5 border border-black/5 space-y-2.5">
          <div class="text-xs font-bold text-[#18202c]">Publier un événement en direct</div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" data-pick-team="${h.id}" class="adm-team-btn flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-bold border-2 cursor-pointer transition ${(selectedAdminTeamId === a.id ? false : true) ? 'border-[#00b894] bg-emerald-50 text-[#007a62]' : 'border-transparent bg-[#f3f5f8] text-[#4b5563]'}">
              <img src="${h.logo}" alt="${esc(h.name)}" class="w-5 h-5 rounded object-cover" />
              <span class="truncate">${esc(h.name)}</span>
            </button>
            <button type="button" data-pick-team="${a.id}" class="adm-team-btn flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-bold border-2 cursor-pointer transition ${selectedAdminTeamId === a.id ? 'border-[#00b894] bg-emerald-50 text-[#007a62]' : 'border-transparent bg-[#f3f5f8] text-[#4b5563]'}">
              <img src="${a.logo}" alt="${esc(a.name)}" class="w-5 h-5 rounded object-cover" />
              <span class="truncate">${esc(a.name)}</span>
            </button>
          </div>
          <input type="hidden" id="admTeam" value="${selectedAdminTeamId === a.id ? a.id : h.id}" />
          <div>
            <select id="admType" class="w-full rounded-xl bg-[#f3f5f8] px-2.5 py-2 text-xs font-bold">
              <option value="goal">⚽ But (+1 score)</option>
              <option value="penalty_missed">❌ Penalty raté (sans but)</option>
              <option value="var_no_goal">🟠 But annulé (VAR)</option>
              <option value="yellow">🟨 Carton jaune</option>
              <option value="yellow_red">🟨🟥 2ème jaune / Rouge</option>
              <option value="red">🟥 Carton rouge</option>
              <option value="sub">⇄ Changement</option>
            </select>
          </div>
          <div class="grid grid-cols-[1fr_72px] gap-2">
            <select id="admPlayer" class="rounded-xl bg-[#f3f5f8] px-3 py-2 text-xs">
              <option value="">Choisir un joueur</option>
              ${playerOptions}
            </select>
            <input id="admMinute" type="text" value="${esc(curMin)}" placeholder="Ex: 30+2" class="rounded-xl bg-[#f3f5f8] px-2 py-2 text-xs text-center font-bold" />
          </div>

          <div id="admReasonWrap" class="hidden">
            <select id="admReason" class="w-full rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-900">
              <option value="Hors-jeu">Hors-jeu (VAR)</option>
              <option value="Faute">Faute avant le but (VAR)</option>
              <option value="Main">Main signalée (VAR)</option>
              <option value="Décision arbitre">Décision arbitre</option>
            </select>
          </div>
          <div id="admGoalNoteWrap">
            <select id="admGoalNote" class="w-full rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">
              <option value="But !">Action de jeu</option>
              <option value="Penalty">Penalty</option>
              <option value="Coup franc">Coup franc</option>
              <option value="Contre son camp">Contre son camp</option>
            </select>
          </div>

          <div id="admSubWrap" class="hidden space-y-2">
            <select id="admSubPlayer" class="w-full rounded-xl bg-[#f3f5f8] px-3 py-2 text-xs">
              <option value="">Joueur sortant</option>
              ${playerOptions}
            </select>
            <label class="flex items-center gap-2 text-xs text-[#4b5563] cursor-pointer px-1">
              <input id="admInjured" type="checkbox" class="rounded accent-red-500" />
              <span>Sortie sur blessure (<span class="text-red-600 font-bold">+</span>)</span>
            </label>
          </div>

          <button type="button" id="admAddEventBtn" class="w-full py-2.5 rounded-xl bg-[#00b894] hover:bg-[#00997b] text-white text-xs font-bold cursor-pointer transition">
            + Publier l'événement en direct
          </button>
        </div>

        <!-- Manage existing events -->
        <div class="bg-white rounded-2xl p-3.5 border border-black/5 space-y-2">
          <div class="text-xs font-bold text-[#18202c]">Événements enregistrés</div>
          ${(m.events || []).length ? (m.events || []).map((ev, idx) => ({ ev, idx })).reverse().map(({ ev, idx }) => `
            <div class="flex items-center justify-between gap-2 text-xs bg-[#f3f5f8] rounded-lg px-2.5 py-2">
              <span class="truncate">${ev.type === 'halftime' ? `⏸ Mi-temps (${esc(ev.htScore || '')})` : `${esc(ev.minute)}' ${evIconTxt(ev.type)} <strong>${esc(ev.player)}</strong>${ev.reason ? ` <span class="text-[10px] text-[#6c7788]">(${esc(ev.reason)})</span>` : ''}`}</span>
              <div class="flex items-center gap-1 shrink-0">
                ${ev.type === 'goal' ? `<button type="button" data-var-cancel="${idx}" class="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-200 text-orange-800 text-[10px] font-bold cursor-pointer" title="Annuler ce but (VAR)">VAR</button>` : ''}
                <button type="button" data-del-event="${idx}" class="text-red-600 font-bold px-1.5 cursor-pointer" title="Supprimer">×</button>
              </div>
            </div>
          `).join('') : '<div class="text-[11px] text-[#6c7788]">Aucun événement.</div>'}
        </div>
      </div>
    `;

    document.querySelectorAll('.adm-team-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedAdminTeamId = btn.dataset.pickTeam;
        document.getElementById('admTeam').value = selectedAdminTeamId;
        const pickedTeam = getTeam(selectedAdminTeamId);
        const pickedPlayers = getTeamPlayers(pickedTeam);
        const options = pickedPlayers
          .map(player => `<option value="${esc(player)}">${esc(player)}</option>`)
          .join('');
        const playerSelect = document.getElementById('admPlayer');
        const subSelect = document.getElementById('admSubPlayer');
        playerSelect.innerHTML = '<option value="">Choisir un joueur</option>' + options;
        subSelect.innerHTML = '<option value="">Joueur sortant</option>' + options;
        document.querySelectorAll('.adm-team-btn').forEach(b => {
          const active = b.dataset.pickTeam === selectedAdminTeamId;
          b.className = `adm-team-btn flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-bold border-2 cursor-pointer transition ${active ? 'border-[#00b894] bg-emerald-50 text-[#007a62]' : 'border-transparent bg-[#f3f5f8] text-[#4b5563]'}`;
        });
      });
    });

    document.getElementById('admType').addEventListener('change', e => {
      const val = e.target.value;
      document.getElementById('admSubWrap').classList.toggle('hidden', val !== 'sub');
      document.getElementById('admReasonWrap').classList.toggle('hidden', val !== 'var_no_goal');
      document.getElementById('admGoalNoteWrap').classList.toggle('hidden', val !== 'goal');
    });

    ['admFirstStoppage', 'admSecondStoppage'].forEach(id => {
      document.getElementById(id).addEventListener('change', e => {
        const value = Math.max(0, Math.min(20, parseInt(e.target.value, 10) || 0));
        e.target.value = value;
        if (id === 'admFirstStoppage') m.firstStoppage = value;
        else m.secondStoppage = value;
        saveState();
        renderMatchDetail();
        renderCurrent();
      });
    });

    const adjScore = (side, delta) => {
      if (side === 'home') m.homeScore = Math.max(0, Number(m.homeScore || 0) + delta);
      else m.awayScore = Math.max(0, Number(m.awayScore || 0) + delta);
      if (m.status === 'upcoming') {
        m.status = 'live';
        m.phase = 'Première mi-temps';
        m.liveStartedAt = Date.now();
      }
      saveState(); renderMatchDetail(); renderCurrent();
    };
    document.getElementById('admHomeMinus').addEventListener('click', () => adjScore('home', -1));
    document.getElementById('admHomePlus').addEventListener('click', () => adjScore('home', 1));
    document.getElementById('admAwayMinus').addEventListener('click', () => adjScore('away', -1));
    document.getElementById('admAwayPlus').addEventListener('click', () => adjScore('away', 1));

    document.getElementById('admStartBtn').addEventListener('click', () => {
      m.status = 'live';
      m.phase = 'Première mi-temps';
      if (m.homeScore === null) m.homeScore = 0;
      if (m.awayScore === null) m.awayScore = 0;
      if (!m.liveStartedAt) m.liveStartedAt = Date.now();
      saveState(); renderMatchDetail(); renderCurrent(); showToast('Match lancé EN DIRECT !');
    });
    document.getElementById('admHalfBtn').addEventListener('click', () => {
      if (m.liveStartedAt) {
        m.elapsedSec = getMatchSeconds(m);
        m.liveStartedAt = null;
      }
      m.elapsedSec = Math.max(30 * 60, m.elapsedSec || 0);
      if (Number(m.firstStoppage || 0) > 0) {
        m.elapsedSec = Math.min(m.elapsedSec, (30 + Number(m.firstStoppage)) * 60);
      }
      m.status = 'live';
      m.phase = 'Mi-temps';
      m.events.push({
        id: 'ev_' + Date.now(),
        type: 'halftime',
        period: 1,
        minute: Number(m.firstStoppage || 0) ? `30+${Number(m.firstStoppage || 0)}` : '30',
        teamId: h.id,
        player: 'Mi-temps',
        htScore: `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`
      });
      saveState(); renderMatchDetail(); renderCurrent(); showToast('Mi-temps enregistrée');
    });
    document.getElementById('admSecondBtn').addEventListener('click', () => {
      m.status = 'live';
      m.phase = 'Deuxième mi-temps';
      m.elapsedSec = 30 * 60;
      if (!m.liveStartedAt) m.liveStartedAt = Date.now();
      saveState(); renderMatchDetail(); renderCurrent(); showToast('2ème mi-temps en cours !');
    });
    document.getElementById('admFinishBtn').addEventListener('click', () => {
      if (m.liveStartedAt) {
        m.elapsedSec = getMatchSeconds(m);
        m.liveStartedAt = null;
      }
      m.status = 'finished';
      m.phase = 'Terminé';
      if (m.homeScore === null) m.homeScore = 0;
      if (m.awayScore === null) m.awayScore = 0;
      saveState(); renderMatchDetail(); renderCurrent(); showToast('Match terminé — classement mis à jour !');
    });
    document.getElementById('admAddEventBtn').addEventListener('click', () => {
      const teamId = document.getElementById('admTeam').value;
      const type = document.getElementById('admType').value;
      const player = document.getElementById('admPlayer').value.trim() || 'Joueur';
      const minuteInput = document.getElementById('admMinute').value.trim();
      const minute = /^\d+(?:\+\d+)?$/.test(minuteInput)
        ? minuteInput
        : curMin;
      const subPlayer = document.getElementById('admSubPlayer').value.trim();
      const injured = document.getElementById('admInjured').checked;
      const reason = type === 'var_no_goal'
        ? document.getElementById('admReason').value
        : type === 'goal'
          ? document.getElementById('admGoalNote').value
          : '';

      if (!Array.isArray(m.events)) m.events = [];
      m.events.push({
        id: 'ev_' + Date.now(),
        teamId,
        type,
        period: m.phase === 'Deuxième mi-temps' ? 2 : 1,
        player,
        minute,
        subPlayer: type === 'sub' ? subPlayer : '',
        injured: type === 'sub' ? injured : false,
        reason
      });

      if (m.status === 'upcoming') {
        m.status = 'live';
        m.phase = 'Première mi-temps';
        m.liveStartedAt = Date.now();
        m.homeScore = m.homeScore ?? 0;
        m.awayScore = m.awayScore ?? 0;
      }
      if (type === 'goal') {
        if (teamId === m.homeId) m.homeScore = Number(m.homeScore || 0) + 1;
        else m.awayScore = Number(m.awayScore || 0) + 1;
      }

      saveState();
      renderMatchDetail();
      renderCurrent();
      const toastMsg = type === 'goal'
        ? `⚽ But de ${player} !`
        : type === 'penalty_missed'
          ? `❌ Penalty raté par ${player}`
        : type === 'var_no_goal'
          ? `🟠 But annulé (VAR) — ${reason}`
          : type === 'yellow_red'
            ? `🟨🟥 2e jaune / Rouge : ${player}`
            : type === 'red'
              ? `🟥 Carton rouge : ${player}`
              : `Événement publié (${minute}')`;
      showToast(toastMsg);
    });
  }

  document.getElementById('dtab-admin').addEventListener('click', e => {
    const m = state.matches.find(x => x.id === activeMatchId);
    if (!m) return;

    const varBtn = e.target.closest('[data-var-cancel]');
    if (varBtn) {
      const idx = parseInt(varBtn.dataset.varCancel, 10);
      const ev = m.events[idx];
      if (ev && ev.type === 'goal') {
        ev.type = 'var_no_goal';
        ev.reason = 'Hors-jeu';
        if (ev.teamId === m.homeId && m.homeScore > 0) m.homeScore--;
        if (ev.teamId === m.awayId && m.awayScore > 0) m.awayScore--;
        saveState();
        renderMatchDetail();
        renderCurrent();
        showToast(`🟠 But de ${ev.player} annulé par la VAR !`);
      }
      return;
    }

    const delBtn = e.target.closest('[data-del-event]');
    if (!delBtn) return;
    const idx = parseInt(delBtn.dataset.delEvent, 10);
    const rem = m.events.splice(idx, 1)[0];
    if (rem && rem.type === 'goal') {
      if (rem.teamId === m.homeId && m.homeScore > 0) m.homeScore--;
      if (rem.teamId === m.awayId && m.awayScore > 0) m.awayScore--;
    }
    saveState();
    renderMatchDetail();
    renderCurrent();
  });

  function renderCurrent() {
    renderMatchesFeed();
    renderLiveView();
    renderStandings();
    renderTeams();
  }

  function switchTab(tab) {
    try {
      const pageScroll = JSON.parse(sessionStorage.getItem(PAGE_SCROLL_KEY) || '{}');
      pageScroll[activeTab] = window.scrollY;
      sessionStorage.setItem(PAGE_SCROLL_KEY, JSON.stringify(pageScroll));
    } catch (e) {}
    activeTab = tab;
    try { localStorage.setItem('mini_ligue_active_tab', tab); } catch (e) {}
    ['matchs', 'live', 'classement', 'equipes', 'plus'].forEach(t => {
      document.getElementById(`view-${t}`).classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.bnav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    let savedScroll = 0;
    try {
      const pageScroll = JSON.parse(sessionStorage.getItem(PAGE_SCROLL_KEY) || '{}');
      savedScroll = Number(pageScroll[tab] || 0);
    } catch (e) {}
    requestAnimationFrame(() => window.scrollTo({ top: savedScroll, behavior: 'auto' }));
  }

  /* Navigation & Filter Events */
  document.querySelectorAll('.bnav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('brandHomeBtn').addEventListener('click', () => {
    roundFilter = 0; dateFilter = ''; statusFilter = 'all'; searchQuery = '';
    document.getElementById('searchInput').value = '';
    switchTab('matchs'); renderCurrent();
  });
  document.getElementById('toggleSearchBtn').addEventListener('click', () => {
    const wrap = document.getElementById('searchBarWrap');
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) {
      setTimeout(() => document.getElementById('searchInput').focus(), 50);
    }
  });
  document.getElementById('toggleFilterBtn').addEventListener('click', () => {
    document.getElementById('filterBarWrap').classList.toggle('hidden');
  });
  document.getElementById('searchInput').addEventListener('input', e => {
    const raw = e.target.value;
    if (raw.trim() === getAdminPin()) {
      adminRevealed = true;
      searchQuery = '';
      e.target.value = '';
      document.getElementById('searchBarWrap').classList.add('hidden');
      applyRoleUI();
      renderMatchesFeed();
      showToast('Bouton Admin affiché !');
      return;
    }
    searchQuery = raw; renderMatchesFeed();
  });
  document.querySelectorAll('[data-status-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      statusFilter = btn.dataset.statusFilter;
      document.getElementById('filterDot').classList.toggle('hidden', statusFilter === 'all');
      document.querySelectorAll('[data-status-filter]').forEach(b => {
        const on = b.dataset.statusFilter === statusFilter;
        b.className = `status-chip px-3 py-1 rounded-full text-xs font-bold cursor-pointer shrink-0 ${on ? 'bg-[#00b894] text-white' : 'bg-[#edf1f5] text-[#374151]'}`;
      });
      renderMatchesFeed();
    });
  });
  document.getElementById('prevRoundBtn').addEventListener('click', () => {
    dateFilter = shiftDateKey(dateFilter || todayKey, -1);
    roundFilter = 0;
    renderMatchesFeed();
  });
  document.getElementById('nextRoundBtn').addEventListener('click', () => {
    dateFilter = shiftDateKey(dateFilter || todayKey, 1);
    roundFilter = 0;
    renderMatchesFeed();
  });
  document.getElementById('allRoundsBtn').addEventListener('click', () => {
    roundFilter = 0; dateFilter = ''; renderMatchesFeed();
  });

  /* Open match detail */
  document.addEventListener('click', e => {
    const card = e.target.closest('[data-open-match]');
    if (card) openMatchDetail(card.dataset.openMatch, 'events');
  });
  document.getElementById('closeDetailBtn').addEventListener('click', closeMatchDetail);
  document.getElementById('detailQuickAdminBtn').addEventListener('click', () => {
    activeDetailTab = 'admin';
    saveActiveMatchView();
    renderMatchDetail();
  });
  document.querySelectorAll('[data-dtab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeDetailTab = btn.dataset.dtab;
      saveActiveMatchView();
      renderMatchDetail();
    });
  });

  /* Team Edit Modal */
  const teamModal = document.getElementById('teamModal');
  function openTeamModal(teamId = null) {
    if (!isAdmin) {
      openPinModal('unlock');
      return;
    }
    const team = teamId ? getTeam(teamId) : null;
    document.getElementById('editTeamId').value = team?.id || '';
    document.getElementById('editTeamNameInput').value = team?.name || '';
    document.getElementById('editTeamLogoPreview').src = team?.logo || 'images/app-icon-192.png';
    document.getElementById('editTeamPlayersInput').value = team ? getTeamPlayers(team).join('\n') : '';
    document.querySelector('#teamModal h3').textContent = team ? "Modifier l'équipe" : 'Ajouter une équipe';
    document.getElementById('saveTeamBtn').textContent = team ? 'Enregistrer' : 'Ajouter l’équipe';
    teamModal.classList.remove('hidden');
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-edit-team]');
    if (!btn) return;
    openTeamModal(btn.dataset.editTeam);
  });
  document.getElementById('addTeamBtn').addEventListener('click', () => openTeamModal());
  document.getElementById('closeTeamModal').addEventListener('click', () => teamModal.classList.add('hidden'));
  document.getElementById('editTeamLogoInput').addEventListener('change', e => {
    if (!e.target.files || !e.target.files[0]) return;
    const r = new FileReader();
    r.onload = ev => { document.getElementById('editTeamLogoPreview').src = ev.target.result; };
    r.readAsDataURL(e.target.files[0]);
  });
  document.getElementById('saveTeamBtn').addEventListener('click', () => {
    const id = document.getElementById('editTeamId').value;
    const name = document.getElementById('editTeamNameInput').value.trim();
    if (!name) {
      showToast('Entrez le nom de l’équipe.');
      return;
    }
    const players = document.getElementById('editTeamPlayersInput').value
      .split(/\r?\n/)
      .map(player => player.trim())
      .filter(Boolean);
    const logo = document.getElementById('editTeamLogoPreview').src;

    if (id) {
      const team = getTeam(id);
      team.name = name;
      team.logo = logo;
      team.players = players;
      showToast('Équipe mise à jour !');
    } else {
      state.teams.push({
        id: 't_' + Date.now(),
        name,
        code: name.split(/\s+/).map(word => word[0]).join('').slice(0, 3).toUpperCase(),
        color: '#334155',
        logo,
        players
      });
      showToast('Équipe ajoutée !');
    }
    saveState();
    renderCurrent();
    teamModal.classList.add('hidden');
  });

  /* Contact & Reset */
  document.getElementById('contactForm').addEventListener('submit', e => {
    e.preventDefault();
    e.target.reset();
    showToast('Merci ! Votre message a bien été envoyé.');
  });
  document.getElementById('resetAllBtn').addEventListener('click', () => {
    state = { teams: clone(DEFAULT_TEAMS), matches: clone(DEFAULT_MATCHES) };
    saveState();
    renderCurrent();
    showToast('Tous les scores et événements ont été remis à 0.');
  });

  /* Live clock tick every 1 second */
  setInterval(() => {
    const hasRunning = state.matches.some(m => m.status === 'live' && m.phase !== 'Mi-temps' && m.liveStartedAt);
    if (!hasRunning) return;
    if (activeMatchId) {
      const m = state.matches.find(x => x.id === activeMatchId);
      if (m && m.status === 'live' && m.phase !== 'Mi-temps') {
        updateMatchDetailClock(m);
      }
    }
    renderMatchesFeed();
    renderLiveView();
  }, 1000);

  function openPinModal(mode = 'unlock') {
    pinModalMode = mode;
    const modal = document.getElementById('adminPinModal');
    const title = document.getElementById('pinModalTitle');
    const desc = document.getElementById('pinModalDesc');
    const btn = document.getElementById('adminPinSubmitBtn');
    const err = document.getElementById('adminPinError');
    const inp = document.getElementById('adminPinInput');
    err.classList.add('hidden');
    inp.value = '';
    if (mode === 'change') {
      title.textContent = 'Changer le code PIN';
      desc.textContent = 'Choisissez un nouveau code PIN (4 à 8 caractères) pour protéger le panneau Admin.';
      btn.textContent = 'Enregistrer le nouveau PIN';
      inp.placeholder = 'Nouveau PIN';
    } else {
      title.textContent = 'Accès Organisateur (Admin)';
      desc.innerHTML = 'Entrez le code PIN organisateur pour contrôler les scores, buts, cartons et décisions VAR en direct. Code par défaut : <strong class="text-[#111827]">2027</strong>.';
      btn.textContent = 'Déverrouiller le panneau Admin';
      inp.placeholder = 'Code PIN (ex: 2027)';
    }
    modal.classList.remove('hidden');
    setTimeout(() => inp.focus(), 60);
  }

  document.getElementById('modeToggleBtn').addEventListener('click', () => {
    if (isAdmin) {
      setAdminMode(false);
      showToast('Vue Spectateur activée');
    } else {
      openPinModal('unlock');
    }
  });
  document.getElementById('exitAdminBannerBtn').addEventListener('click', () => {
    setAdminMode(false);
    showToast('Vue Spectateur activée');
  });
  document.getElementById('plusToggleAdminBtn').addEventListener('click', () => {
    if (isAdmin) {
      setAdminMode(false);
      showToast('Vue Spectateur activée');
    } else {
      openPinModal('unlock');
    }
  });
  document.getElementById('plusChangePinBtn').addEventListener('click', () => {
    if (!isAdmin) {
      openPinModal('unlock');
      showToast("Déverrouillez d'abord le mode Admin");
      return;
    }
    openPinModal('change');
  });
  document.getElementById('closePinModal').addEventListener('click', () => {
    document.getElementById('adminPinModal').classList.add('hidden');
  });
  document.getElementById('adminPinForm').addEventListener('submit', e => {
    e.preventDefault();
    const val = document.getElementById('adminPinInput').value.trim();
    const err = document.getElementById('adminPinError');
    if (pinModalMode === 'change') {
      if (val.length < 4) {
        err.textContent = 'Le code PIN doit contenir au moins 4 caractères.';
        err.classList.remove('hidden');
        return;
      }
      setAdminPin(val);
      document.getElementById('adminPinModal').classList.add('hidden');
      showToast('Code PIN mis à jour !');
      return;
    }
    if (val === getAdminPin()) {
      document.getElementById('adminPinModal').classList.add('hidden');
      setAdminMode(true);
      showToast('Mode Organisateur activé !');
    } else {
      err.textContent = 'Code PIN incorrect.';
      err.classList.remove('hidden');
    }
  });

  // ==================== MATCH SCHEDULER (ADMIN) ====================
  const matchModal = document.getElementById('matchModal');
  const clearScheduleModal = document.getElementById('clearScheduleModal');

  function populateMatchTeamSelects(homeId, awayId) {
    const opts = state.teams.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
    const hSel = document.getElementById('matchHomeSelect');
    const aSel = document.getElementById('matchAwaySelect');
    hSel.innerHTML = opts;
    aSel.innerHTML = opts;
    if (homeId) hSel.value = homeId;
    if (awayId) aSel.value = awayId;
    else if (state.teams.length > 1 && hSel.value === aSel.value) aSel.value = state.teams[1].id;
  }

  function computeSlot(timeStr) {
    const [hh, mm] = (timeStr || '15:00').split(':').map(Number);
    const endH = ((isNaN(hh) ? 15 : hh) + 1) % 24;
    const mPad = String(isNaN(mm) ? 0 : mm).padStart(2, '0');
    return `${String(isNaN(hh) ? 15 : hh).padStart(2, '0')}:${mPad} - ${String(endH).padStart(2, '0')}:${mPad}`;
  }

  function openMatchModal(matchId = null) {
    if (!isAdmin) {
      openPinModal('unlock');
      return;
    }
    const err = document.getElementById('matchFormError');
    err.classList.add('hidden');
    const existing = matchId ? state.matches.find(x => x.id === matchId) : null;
    if (existing) {
      document.getElementById('matchModalTitle').textContent = 'Modifier le match';
      document.getElementById('saveMatchBtn').textContent = 'Enregistrer les modifications';
      document.getElementById('editMatchId').value = existing.id;
      populateMatchTeamSelects(existing.homeId, existing.awayId);
      document.getElementById('matchDateInput').value = existing.date || 'Ven 01 Jan';
      document.getElementById('matchTimeInput').value = existing.time || '15:00';
      document.getElementById('matchRoundInput').value = existing.round || 1;
      document.getElementById('matchPitchInput').value = existing.pitch || 'Terrain 1';
      document.getElementById('matchPublishedInput').checked = existing.published !== false;
      document.getElementById('matchCompetitionInput').value = existing.competition === 'friendly' ? 'friendly' : 'league';
    } else {
      document.getElementById('matchModalTitle').textContent = 'Ajouter un match';
      document.getElementById('saveMatchBtn').textContent = 'Publier ce match';
      document.getElementById('editMatchId').value = '';
      populateMatchTeamSelects(state.teams[0]?.id, state.teams[1]?.id);
      const nextRound = roundFilter > 0 ? roundFilter : (state.matches.length ? Math.max(...state.matches.map(m => Number(m.round) || 1)) : 1);
      document.getElementById('matchDateInput').value = 'Ven 01 Jan';
      document.getElementById('matchTimeInput').value = '15:00';
      document.getElementById('matchRoundInput').value = nextRound;
      document.getElementById('matchPitchInput').value = 'Terrain 1';
      document.getElementById('matchPublishedInput').checked = true;
      document.getElementById('matchCompetitionInput').value = 'league';
    }
    matchModal.classList.remove('hidden');
  }

  document.getElementById('openAddMatchBtn').addEventListener('click', () => openMatchModal(null));
  document.getElementById('bannerAddMatchBtn').addEventListener('click', () => openMatchModal(null));
  document.getElementById('closeMatchModal').addEventListener('click', () => matchModal.classList.add('hidden'));

  document.querySelectorAll('[data-quick-time]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('matchTimeInput').value = btn.dataset.quickTime;
      const dateInp = document.getElementById('matchDateInput');
      if (btn.textContent.startsWith('Ven') && !dateInp.value.startsWith('Ven')) {
        dateInp.value = 'Ven ' + dateInp.value.replace(/^(Ven|Sam|Dim|Lun|Mar|Mer|Jeu)\s*/i, '');
      } else if (btn.textContent.startsWith('Sam') && !dateInp.value.startsWith('Sam')) {
        dateInp.value = 'Sam ' + dateInp.value.replace(/^(Ven|Sam|Dim|Lun|Mar|Mer|Jeu)\s*/i, '');
      }
    });
  });

  document.getElementById('matchForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = document.getElementById('matchFormError');
    const id = document.getElementById('editMatchId').value;
    const homeId = document.getElementById('matchHomeSelect').value;
    const awayId = document.getElementById('matchAwaySelect').value;
    if (homeId === awayId) {
      err.textContent = 'Choisissez deux équipes différentes.';
      err.classList.remove('hidden');
      return;
    }
    const date = document.getElementById('matchDateInput').value.trim() || 'À définir';
    const time = document.getElementById('matchTimeInput').value || '15:00';
    const slot = computeSlot(time);
    const round = Math.max(1, parseInt(document.getElementById('matchRoundInput').value, 10) || 1);
    const pitch = document.getElementById('matchPitchInput').value.trim() || 'Terrain 1';
    const published = document.getElementById('matchPublishedInput').checked;
    const competition = document.getElementById('matchCompetitionInput').value === 'friendly' ? 'friendly' : 'league';

    if (id) {
      const existing = state.matches.find(x => x.id === id);
      if (existing) {
        existing.homeId = homeId;
        existing.awayId = awayId;
        existing.date = date;
        existing.time = time;
        existing.slot = slot;
        existing.round = round;
        existing.pitch = pitch;
        existing.published = published;
        existing.competition = competition;
      }
      showToast('Match mis à jour !');
    } else {
      state.matches.push({
        id: 'm_' + Date.now(),
        round,
        date,
        time,
        slot,
        pitch,
        homeId,
        awayId,
        homeScore: null,
        awayScore: null,
        status: 'upcoming',
        phase: 'À venir',
        elapsedSec: 0,
        liveStartedAt: null,
        firstStoppage: 0,
        secondStoppage: 0,
        published,
        competition,
        events: []
      });
      showToast(published ? 'Match ajouté au programme !' : 'Match enregistré en brouillon');
    }
    saveState();
    matchModal.classList.add('hidden');
    renderCurrent();
  });

  document.getElementById('clearScheduleBtn').addEventListener('click', () => {
    if (!isAdmin) return;
    clearScheduleModal.classList.remove('hidden');
  });
  document.getElementById('cancelClearScheduleBtn').addEventListener('click', () => {
    clearScheduleModal.classList.add('hidden');
  });
  document.getElementById('confirmClearScheduleBtn').addEventListener('click', () => {
    state.matches = [];
    roundFilter = 0;
    saveState();
    clearScheduleModal.classList.add('hidden');
    renderCurrent();
    showToast('Programme vidé — ajoutez les matchs de cette semaine');
  });

  document.addEventListener('click', e => {
    const editBtn = e.target.closest('[data-edit-match]');
    if (editBtn) {
      e.stopPropagation();
      openMatchModal(editBtn.dataset.editMatch);
      return;
    }
    const delBtn = e.target.closest('[data-del-match]');
    if (delBtn) {
      e.stopPropagation();
      const mid = delBtn.dataset.delMatch;
      state.matches = state.matches.filter(m => m.id !== mid);
      saveState();
      renderCurrent();
      showToast('Match retiré du programme');
      return;
    }
  }, true);

  // Init
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  dateFilter = todayKey;
  applyRoleUI();
  renderCurrent();
  let savedTab = 'matchs';
  try {
    savedTab = localStorage.getItem('mini_ligue_active_tab') || 'matchs';
  } catch (e) {}
  if (!['matchs', 'live', 'classement', 'equipes', 'plus'].includes(savedTab)) savedTab = 'matchs';
  switchTab(savedTab);
  if (activeMatchId) {
    document.getElementById('matchDetailView').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderMatchDetail();
    saveActiveMatchView();
    const savedDetailScroll = Number(sessionStorage.getItem(DETAIL_SCROLL_KEY) || 0);
    requestAnimationFrame(() => {
      document.getElementById('matchDetailView').scrollTop = savedDetailScroll;
    });
  }
  let scrollSaveTimer = null;
  window.addEventListener('scroll', () => {
    if (document.getElementById('matchDetailView')?.classList.contains('hidden') === false) return;
    if (scrollSaveTimer) return;
    scrollSaveTimer = setTimeout(() => {
      try {
        const pageScroll = JSON.parse(sessionStorage.getItem(PAGE_SCROLL_KEY) || '{}');
        pageScroll[activeTab] = window.scrollY;
        sessionStorage.setItem(PAGE_SCROLL_KEY, JSON.stringify(pageScroll));
      } catch (e) {}
      scrollSaveTimer = null;
    }, 80);
  }, { passive: true });
  document.getElementById('matchDetailView').addEventListener('scroll', () => {
    try {
      sessionStorage.setItem(DETAIL_SCROLL_KEY, String(document.getElementById('matchDetailView').scrollTop));
    } catch (e) {}
  }, { passive: true });
  window.addEventListener('beforeunload', () => {
    try {
      const pageScroll = JSON.parse(sessionStorage.getItem(PAGE_SCROLL_KEY) || '{}');
      pageScroll[activeTab] = window.scrollY;
      sessionStorage.setItem(PAGE_SCROLL_KEY, JSON.stringify(pageScroll));
      sessionStorage.setItem(DETAIL_SCROLL_KEY, String(document.getElementById('matchDetailView').scrollTop));
    } catch (e) {}
  });
  if (SYNC_URL) {
    startFirebaseLiveStream();
    syncSharedState();
    setInterval(syncSharedState, 800);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncSharedState();
    });
    window.addEventListener('online', syncSharedState);
  }
})();
  
