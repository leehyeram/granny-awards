/**
 * Granny Awards 경량 저장소 (로컬 저장 + 선택적 Supabase 실시간 동기화)
 * - 투표 로직 완전 제거
 * - 마감/지난 연도 회차 읽기 전용 잠금 지원
 * - 어워즈 공개 일시(revealAt) 기반 비밀 봉인/자동 공개 판별
 */
window.GrannyStore = (function () {
  const DATA_KEY = 'granny_awards_v6_data';
  const PROFILE_KEY = 'granny_awards_v2_profile';
  const MY_SUBS_KEY = 'granny_awards_v2_my_subs';
  const SUPABASE_KEY = 'granny_awards_supabase_cfg_v1';
  const MEMBER_KEY = 'granny_awards_member_unlocked_v1';

  let state = null;
  let profile = { name: '' };
  let mySubmissionIds = [];
  let memberUnlocked = false;
  let supabaseClient = null;
  let realtimeChannel = null;
  let syncStatus = { mode: 'local', connected: false, error: null };
  const listeners = new Set();

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn(state, syncStatus);
      } catch (e) {
        console.error(e);
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function isEditionLocked(ed) {
    if (!ed) return true;
    return ed.status === 'archived';
  }

  function isEditionRevealed(ed) {
    if (!ed) return false;
    if (isEditionLocked(ed)) return true;
    if (ed.manualReveal) return true;
    if (!ed.revealAt) return true;
    const targetMs = new Date(ed.revealAt).getTime();
    if (Number.isNaN(targetMs)) return true;
    return Date.now() >= targetMs;
  }

  function saveLocal() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage quota warning:', e);
    }
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.editions) && Array.isArray(parsed.categories)) {
          return parsed;
        }
      }
    } catch (_) {}
    return window.GrannySeed.createInitialState();
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { name: '' };
  }

  function saveProfile(name) {
    profile = { name: (name || '').trim() };
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (_) {}
    notify();
  }

  function loadMySubs() {
    try {
      const raw = localStorage.getItem(MY_SUBS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return [];
  }

  function rememberMySubmission(entryId) {
    if (!mySubmissionIds.includes(entryId)) {
      mySubmissionIds.push(entryId);
      try {
        localStorage.setItem(MY_SUBS_KEY, JSON.stringify(mySubmissionIds));
      } catch (_) {}
    }
  }

  function isMySubmission(entryId) {
    return mySubmissionIds.includes(entryId);
  }

  function getSupabaseConfig() {
    if (window.GRANNY_CONFIG?.SUPABASE_URL && window.GRANNY_CONFIG?.SUPABASE_ANON_KEY) {
      return {
        url: window.GRANNY_CONFIG.SUPABASE_URL.trim(),
        anonKey: window.GRANNY_CONFIG.SUPABASE_ANON_KEY.trim(),
        source: 'config.js',
      };
    }
    try {
      const raw = localStorage.getItem(SUPABASE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.url && parsed?.anonKey) {
          return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim(), source: 'local' };
        }
      }
    } catch (_) {}
    return null;
  }

  function editionToRow(ed) {
    return {
      id: ed.id,
      number: Number(ed.number),
      year: Number(ed.year),
      title: ed.title,
      tagline: ed.tagline || '',
      event_date: ed.eventDate || '',
      location: ed.location || '',
      reveal_at: ed.revealAt || '',
      manual_reveal: Boolean(ed.manualReveal),
      status: ed.status === 'archived' ? 'archived' : 'open',
    };
  }

  function rowToEdition(r) {
    return {
      id: r.id,
      number: Number(r.number),
      year: Number(r.year),
      title: r.title,
      tagline: r.tagline || '',
      eventDate: r.event_date || '',
      location: r.location || '',
      revealAt: r.reveal_at || '',
      manualReveal: Boolean(r.manual_reveal),
      status: r.status === 'archived' ? 'archived' : 'open',
    };
  }

  function categoryToRow(c) {
    return {
      id: c.id,
      name: c.name,
      icon: c.icon || '🏆',
      description: c.description || '',
      sort_order: Number(c.sortOrder || 0),
    };
  }

  const BEST_WORST_CAT_IDS = new Set([
    'cat-song',
    'cat-album',
    'cat-series',
    'cat-film',
    'cat-youtube',
    'cat-person',
  ]);

  function rowToCategory(r) {
    return {
      id: r.id,
      name: r.name,
      icon: r.icon || '🏆',
      description: r.description || '',
      bestWorst: r.best_worst != null ? Boolean(r.best_worst) : BEST_WORST_CAT_IDS.has(r.id),
      sortOrder: Number(r.sort_order || 0),
    };
  }

  function entryToRow(e) {
    return {
      id: e.id,
      edition_id: e.editionId,
      category_id: e.categoryId,
      title: e.title,
      subtitle: e.subtitle || '',
      submitted_by: e.submittedBy || '',
      comment: e.comment || '',
      image_url: e.imageUrl || '',
      link_url: e.linkUrl || '',
      youtube_title: e.youtubeTitle || '',
      award_type: e.awardType || 'best',
      custom_category: e.customCategory || '',
      is_winner: Boolean(e.isWinner),
      created_at: e.createdAt || new Date().toISOString(),
    };
  }

  function rowToEntry(r) {
    return {
      id: r.id,
      editionId: r.edition_id,
      categoryId: r.category_id,
      title: r.title,
      subtitle: r.subtitle || '',
      submittedBy: r.submitted_by || '',
      comment: r.comment || '',
      imageUrl: r.image_url || '',
      linkUrl: r.link_url || '',
      youtubeTitle: r.youtube_title || '',
      awardType: r.award_type || 'best',
      customCategory: r.custom_category || '',
      isWinner: Boolean(r.is_winner),
      createdAt: r.created_at,
    };
  }

  async function pullFromSupabase() {
    if (!supabaseClient) return false;
    const [settingsRes, editionsRes, categoriesRes, entriesRes] = await Promise.all([
      supabaseClient.from('granny_settings').select('*').eq('id', 'main').maybeSingle(),
      supabaseClient.from('granny_editions').select('*').order('number', { ascending: false }),
      supabaseClient.from('granny_categories').select('*').order('sort_order', { ascending: true }),
      supabaseClient.from('granny_entries').select('*').order('created_at', { ascending: false }),
    ]);

    const err = settingsRes.error || editionsRes.error || categoriesRes.error || entriesRes.error;
    if (err) throw new Error(err.message || 'Supabase 조회 실패');

    if ((!editionsRes.data || editionsRes.data.length === 0) && (!categoriesRes.data || categoriesRes.data.length === 0)) {
      await pushAllToSupabase(state);
      syncStatus = { mode: 'supabase', connected: true, error: null };
      notify();
      return true;
    }

    state = {
      settings: settingsRes.data
        ? { activeEditionId: settingsRes.data.active_edition_id }
        : state.settings,
      editions: (editionsRes.data || []).map(rowToEdition),
      categories: (categoriesRes.data || []).map(rowToCategory),
      entries: (entriesRes.data || []).map(rowToEntry),
    };
    saveLocal();
    syncStatus = { mode: 'supabase', connected: true, error: null };
    notify();
    return true;
  }

  async function pushAllToSupabase(targetState) {
    if (!supabaseClient) return;
    const checks = [];
    checks.push(
      await supabaseClient.from('granny_settings').upsert({
        id: 'main',
        active_edition_id: targetState.settings.activeEditionId,
        updated_at: new Date().toISOString(),
      })
    );
    if (targetState.editions.length > 0) {
      checks.push(await supabaseClient.from('granny_editions').upsert(targetState.editions.map(editionToRow)));
    }
    if (targetState.categories.length > 0) {
      checks.push(await supabaseClient.from('granny_categories').upsert(targetState.categories.map(categoryToRow)));
    }
    if (targetState.entries.length > 0) {
      checks.push(await supabaseClient.from('granny_entries').upsert(targetState.entries.map(entryToRow)));
    }
    const failed = checks.find((r) => r && r.error);
    if (failed) throw new Error(failed.error.message || 'Supabase 초기 데이터 동기화 실패');
  }

  function setupRealtime() {
    if (!supabaseClient) return;
    if (realtimeChannel) {
      try {
        supabaseClient.removeChannel(realtimeChannel);
      } catch (_) {}
    }
    let timer = null;
    const schedulePull = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => pullFromSupabase().catch(() => {}), 350);
    };
    realtimeChannel = supabaseClient
      .channel('granny-awards-v2-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'granny_settings' }, schedulePull)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'granny_editions' }, schedulePull)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'granny_categories' }, schedulePull)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'granny_entries' }, schedulePull)
      .subscribe();
  }

  async function connectSupabase(url, anonKey) {
    if (!window.supabase?.createClient) {
      throw new Error('Supabase SDK가 로드되지 않았습니다.');
    }
    supabaseClient = window.supabase.createClient(url.trim(), anonKey.trim());
    try {
      await pullFromSupabase();
      setupRealtime();
      localStorage.setItem(SUPABASE_KEY, JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }));
      return { ok: true };
    } catch (err) {
      supabaseClient = null;
      syncStatus = { mode: 'local', connected: false, error: err.message };
      notify();
      throw err;
    }
  }

  function disconnectSupabase() {
    if (realtimeChannel && supabaseClient) {
      try {
        supabaseClient.removeChannel(realtimeChannel);
      } catch (_) {}
    }
    realtimeChannel = null;
    supabaseClient = null;
    localStorage.removeItem(SUPABASE_KEY);
    syncStatus = { mode: 'local', connected: false, error: null };
    notify();
  }

  function getPasscode() {
    return (window.GRANNY_CONFIG?.FRIEND_PASSCODE || '').toString().trim();
  }

  function isMember() {
    const code = getPasscode();
    if (!code) return true; // 암호 미설정 시 모두 허용
    return memberUnlocked;
  }

  function tryUnlockMember(input) {
    const code = getPasscode();
    if (!code) return true;
    if ((input || '').toString().trim() === code) {
      memberUnlocked = true;
      try {
        localStorage.setItem(MEMBER_KEY, code);
      } catch (_) {}
      notify();
      return true;
    }
    return false;
  }

  function lockMember() {
    memberUnlocked = false;
    try {
      localStorage.removeItem(MEMBER_KEY);
    } catch (_) {}
    notify();
  }

  function loadMemberSession() {
    const code = getPasscode();
    if (!code) {
      memberUnlocked = true;
      return;
    }
    // 1. 초대 링크 (?code=...) 자동 인증 후 URL 깔끔하게 정리
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCode = (params.get('code') || '').trim();
      if (urlCode && urlCode === code) {
        memberUnlocked = true;
        localStorage.setItem(MEMBER_KEY, code);
        params.delete('code');
        const cleanQuery = params.toString();
        const cleanUrl = window.location.pathname + (cleanQuery ? `?${cleanQuery}` : '') + window.location.hash;
        window.history.replaceState({}, '', cleanUrl);
        return;
      }
    } catch (_) {}
    // 2. 이전 인증 기억 확인
    try {
      memberUnlocked = localStorage.getItem(MEMBER_KEY) === code;
    } catch (_) {
      memberUnlocked = false;
    }
  }

  async function init() {
    state = loadLocal();
    profile = loadProfile();
    mySubmissionIds = loadMySubs();
    loadMemberSession();

    const cfg = getSupabaseConfig();
    if (cfg && window.supabase?.createClient) {
      try {
        supabaseClient = window.supabase.createClient(cfg.url, cfg.anonKey);
        await pullFromSupabase();
        setupRealtime();
      } catch (err) {
        supabaseClient = null;
        syncStatus = { mode: 'local', connected: false, error: err.message };
      }
    }
    notify();
    return state;
  }

  async function updateSettings(patch) {
    state.settings = { ...state.settings, ...patch };
    saveLocal();
    notify();
    if (supabaseClient) {
      await supabaseClient.from('granny_settings').upsert({
        id: 'main',
        active_edition_id: state.settings.activeEditionId,
        updated_at: new Date().toISOString(),
      });
    }
  }

  async function saveEdition(edition) {
    const exists = state.editions.find((e) => e.id === edition.id);
    const record = exists ? { ...exists, ...edition } : { ...edition, id: edition.id || uid('ed') };
    if (exists) {
      state.editions = state.editions.map((e) => (e.id === record.id ? record : e));
    } else {
      state.editions = [record, ...state.editions];
    }
    state.editions.sort((a, b) => b.number - a.number);
    saveLocal();
    notify();
    if (supabaseClient) {
      await supabaseClient.from('granny_editions').upsert(editionToRow(record));
    }
    return record;
  }

  async function saveCategory(cat) {
    const exists = state.categories.find((c) => c.id === cat.id);
    const maxOrder = state.categories.reduce((m, c) => Math.max(m, c.sortOrder || 0), 0);
    const record = exists
      ? { ...exists, ...cat }
      : {
          id: cat.id || uid('cat'),
          name: cat.name,
          icon: cat.icon || '🏆',
          description: cat.description || '',
          sortOrder: cat.sortOrder != null ? cat.sortOrder : maxOrder + 1,
        };
    if (exists) {
      state.categories = state.categories.map((c) => (c.id === record.id ? record : c));
    } else {
      state.categories = [...state.categories, record];
    }
    state.categories.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    saveLocal();
    notify();
    if (supabaseClient) {
      await supabaseClient.from('granny_categories').upsert(categoryToRow(record));
    }
    return record;
  }

  async function deleteCategory(categoryId) {
    state.categories = state.categories.filter((c) => c.id !== categoryId);
    state.entries = state.entries.filter((e) => e.categoryId !== categoryId);
    saveLocal();
    notify();
    if (supabaseClient) {
      await supabaseClient.from('granny_categories').delete().eq('id', categoryId);
    }
  }

  async function saveEntry(entry) {
    const targetEd = state.editions.find((e) => e.id === entry.editionId);
    const exists = state.entries.find((e) => e.id === entry.id);
    if (isEditionLocked(targetEd) && !exists) {
      throw new Error('마감된 과거 회차에는 새 후보를 추가할 수 없습니다.');
    }

    const record = exists
      ? {
          ...exists,
          ...entry,
          title: (entry.title != null ? entry.title : exists.title).trim(),
          subtitle: (entry.subtitle != null ? entry.subtitle : exists.subtitle || '').trim(),
          comment: (entry.comment != null ? entry.comment : exists.comment || '').trim(),
          imageUrl: (entry.imageUrl != null ? entry.imageUrl : exists.imageUrl || '').trim(),
          linkUrl: (entry.linkUrl != null ? entry.linkUrl : exists.linkUrl || '').trim(),
        }
      : {
          id: entry.id || uid('ent'),
          editionId: entry.editionId,
          categoryId: entry.categoryId,
          title: entry.title.trim(),
          subtitle: (entry.subtitle || '').trim(),
          submittedBy: (entry.submittedBy || '익명').trim(),
          comment: (entry.comment || '').trim(),
          imageUrl: (entry.imageUrl || '').trim(),
          linkUrl: (entry.linkUrl || '').trim(),
          youtubeTitle: (entry.youtubeTitle || '').trim(),
          awardType: entry.awardType || 'best',
          customCategory: (entry.customCategory || '').trim(),
          isWinner: Boolean(entry.isWinner),
          createdAt: entry.createdAt || new Date().toISOString(),
        };
    if (exists) {
      state.entries = state.entries.map((e) => (e.id === record.id ? record : e));
    } else {
      state.entries = [record, ...state.entries];
      rememberMySubmission(record.id);
    }
    saveLocal();
    notify();
    if (supabaseClient) {
      const { error } = await supabaseClient.from('granny_entries').upsert(entryToRow(record));
      if (error) throw new Error(error.message || 'Supabase 저장 실패');
    }
    return record;
  }

  async function deleteEntry(entryId) {
    const existing = state.entries.find((e) => e.id === entryId);
    if (!existing) return;
    const targetEd = state.editions.find((e) => e.id === existing.editionId);
    if (isEditionLocked(targetEd)) {
      throw new Error('마감된 과거 회차 기록은 삭제할 수 없습니다.');
    }
    state.entries = state.entries.filter((e) => e.id !== entryId);
    saveLocal();
    notify();
    if (supabaseClient) {
      await supabaseClient.from('granny_entries').delete().eq('id', entryId);
    }
  }

  async function toggleWinner(entryId) {
    const target = state.entries.find((e) => e.id === entryId);
    if (!target) return;
    const ed = state.editions.find((x) => x.id === target.editionId);
    if (isEditionLocked(ed)) {
      throw new Error('마감된 과거 회차는 변경할 수 없습니다.');
    }
    const nextState = !target.isWinner;
    const affected = [];
    state.entries = state.entries.map((e) => {
      if (e.editionId === target.editionId && e.categoryId === target.categoryId) {
        const val = e.id === entryId ? nextState : false;
        if (val !== e.isWinner) {
          const updated = { ...e, isWinner: val };
          affected.push(updated);
          return updated;
        }
      }
      return e;
    });
    saveLocal();
    notify();
    if (supabaseClient && affected.length > 0) {
      await supabaseClient.from('granny_entries').upsert(affected.map(entryToRow));
    }
    return nextState;
  }

  async function clearCurrentEditionEntries() {
    state = window.GrannySeed.createCleanCurrentEditionState(state);
    saveLocal();
    notify();
    if (supabaseClient) {
      await supabaseClient.from('granny_entries').delete().eq('edition_id', state.settings.activeEditionId);
    }
  }

  async function resetToSampleData() {
    state = window.GrannySeed.createInitialState();
    saveLocal();
    notify();
    if (supabaseClient) {
      await pushAllToSupabase(state);
    }
  }

  async function importJSON(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.editions) || !Array.isArray(parsed.categories) || !Array.isArray(parsed.entries)) {
      throw new Error('올바른 Granny Awards JSON 형식이 아닙니다.');
    }
    state = {
      settings: parsed.settings || { activeEditionId: parsed.editions[0]?.id || 'ed-8' },
      editions: parsed.editions,
      categories: parsed.categories,
      entries: parsed.entries,
    };
    saveLocal();
    notify();
    if (supabaseClient) {
      await pushAllToSupabase(state);
    }
  }

  return {
    init,
    subscribe,
    getState: () => state,
    getSyncStatus: () => syncStatus,
    getProfile: () => profile,
    saveProfile,
    getPasscode,
    isMember,
    tryUnlockMember,
    lockMember,
    isMySubmission,
    isEditionLocked,
    isEditionRevealed,
    getSupabaseConfig,
    connectSupabase,
    disconnectSupabase,
    updateSettings,
    saveEdition,
    saveCategory,
    deleteCategory,
    saveEntry,
    deleteEntry,
    toggleWinner,
    clearCurrentEditionEntries,
    resetToSampleData,
    importJSON,
    exportJSON: () => JSON.stringify(state, null, 2),
  };
})();
