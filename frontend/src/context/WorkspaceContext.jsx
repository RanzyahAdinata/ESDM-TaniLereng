import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BLOCKS,
  DEFAULT_CHECKS,
  DEFAULT_FARM_CARD,
  DEFAULT_NOTES,
  localStore,
} from '../services/localStore.js';
import {
  buildRegionBundle,
  getNextBlockCode,
  normalizeBlockListCodes,
  REGION_PRESETS,
} from '../data/regionPresets.js';
import {
  clearRemoteBlocks,
  fetchMagmaReports,
  fetchMagmaZone,
  fetchNearbyFarmlands,
  fetchRainfallForecast,
  fetchWorkspace,
  removeRemoteBlock,
  removeRemoteNote,
  replaceRemoteBlocks,
  searchIndonesiaLocations,
  syncBlock,
  syncCheck,
  syncFarmCard,
  syncNote,
} from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const WorkspaceContext = createContext(null);
const PENDING_REGION_KEY = 'tanilereng_pending_initial_region';
const BLOCK_ORDER_KEY = 'tanilereng_block_order_v1';

function applySavedBlockOrder(list) {
  if (!Array.isArray(list) || list.length <= 1) return list;
  try {
    const raw = localStorage.getItem(BLOCK_ORDER_KEY);
    if (!raw) return list;
    const order = JSON.parse(raw);
    if (!Array.isArray(order) || order.length === 0) return list;
    const rank = new Map(order.map((id, idx) => [id, idx]));
    return [...list].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id) : Number.MAX_SAFE_INTEGER;
      return ra - rb;
    });
  } catch {
    return list;
  }
}

export function WorkspaceProvider({ children }) {
  const { user, token, isAuthenticated } = useAuth();

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [ready, setReady] = useState(false);

  const [farmCard, setFarmCard] = useState(DEFAULT_FARM_CARD);
  const [blocks, setBlocks] = useState(DEFAULT_BLOCKS);
  const [checks, setChecks] = useState(DEFAULT_CHECKS);
  const [notes, setNotes] = useState(DEFAULT_NOTES);
  const [selectedBlockId, setSelectedBlockId] = useState(DEFAULT_BLOCKS[0].id);

  // Official MAGMA data state (verbatim from backend proxy)
  const [zoneByBlock, setZoneByBlock] = useState({});
  const [loadingZoneBlocks, setLoadingZoneBlocks] = useState({});
  const [weatherByBlock, setWeatherByBlock] = useState({});
  const [reports, setReports] = useState([]);
  const [reportsMeta, setReportsMeta] = useState(null);
  const [magmaLoading, setMagmaLoading] = useState(false);

  // Monitor browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // 1. Hydrate immediately from IndexedDB (offline-first!)
  useEffect(() => {
    let active = true;
    (async () => {
      await localStore.requestPersistence();
      const [savedCard, savedBlocks, savedChecks, savedNotes, savedZones, savedWeather, savedReports] =
        await Promise.all([
          localStore.get('farmCard', DEFAULT_FARM_CARD),
          localStore.get('blocks', DEFAULT_BLOCKS),
          localStore.get('checks', DEFAULT_CHECKS),
          localStore.get('notes', DEFAULT_NOTES),
          localStore.get('zoneByBlock', {}),
          localStore.get('weatherByBlock', {}),
          localStore.get('reportsCache', null),
        ]);

      if (!active) return;

      const safeBlocks = normalizeBlockListCodes(
        Array.isArray(savedBlocks) ? savedBlocks : DEFAULT_BLOCKS
      );
      setFarmCard(savedCard || DEFAULT_FARM_CARD);
      setBlocks(safeBlocks);
      setChecks(Array.isArray(savedChecks) ? savedChecks : DEFAULT_CHECKS);
      setNotes(Array.isArray(savedNotes) ? savedNotes : DEFAULT_NOTES);
      setSelectedBlockId(safeBlocks[0]?.id || null);
      if (savedZones) setZoneByBlock(savedZones);
      if (savedWeather) setWeatherByBlock(savedWeather);
      if (savedReports) {
        setReports(savedReports.items || []);
        setReportsMeta(savedReports.meta || null);
      }
      setReady(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Track last login/online session so live data refreshes automatically on every online login or reconnect
  const lastAutoRefreshSessionRef = useRef('');

  // Reset auto-refresh guard whenever user logs out or goes offline so next online login/reconnect refreshes automatically
  useEffect(() => {
    if (!isAuthenticated || !isOnline) {
      lastAutoRefreshSessionRef.current = '';
    }
  }, [isAuthenticated, isOnline]);

  // 2. Sync workspace from Supabase when authenticated & auto-refresh ALL live data when online
  useEffect(() => {
    if (!ready || !isAuthenticated || !token) return;
    let active = true;

    async function hydrateAuthenticatedWorkspace() {
      // Priority 1: Apply exact region selected during brand-new account registration
      const pendingRaw = localStorage.getItem(PENDING_REGION_KEY);
      if (pendingRaw) {
        localStorage.removeItem(PENDING_REGION_KEY);
        try {
          const pendingRegion = JSON.parse(pendingRaw);
          if (pendingRegion && pendingRegion.lat != null && pendingRegion.lng != null) {
            await relocateArea(pendingRegion, 'move');
            return;
          }
        } catch {
          // Ignore malformed storage entry and continue normal sync
        }
      }

      if (!isOnline) return;

      let activeCard = farmCard;
      let activeBlocks = blocks;

      try {
        const remote = await fetchWorkspace(token);
        if (!active) return;

        const hasRemoteWorkspace = Boolean(
          remote.farmCard || (Array.isArray(remote.blocks) && remote.blocks.length > 0)
        );

        // Priority 2: Brand-new account with no workspace yet in Supabase, but has farmLocation on profile
        if (!hasRemoteWorkspace && user?.farmLocation?.trim()) {
          const locText = user.farmLocation.trim();
          const lower = locText.toLowerCase();
          let resolved =
            REGION_PRESETS.find(
              (p) =>
                p.name.toLowerCase().includes(lower) ||
                p.district.toLowerCase().includes(lower) ||
                p.city.toLowerCase().includes(lower)
            ) || null;

          if (!resolved) {
            try {
              const searchRes = await searchIndonesiaLocations(locText);
              if (Array.isArray(searchRes?.results) && searchRes.results.length > 0) {
                resolved = searchRes.results[0];
              }
            } catch {
              // Ignore lookup errors
            }
          }

          if (resolved && active) {
            await relocateArea(resolved, 'move');
            return;
          }
        }

        if (remote.farmCard) {
          activeCard = remote.farmCard;
          setFarmCard(remote.farmCard);
          await localStore.set('farmCard', remote.farmCard);
        }
        if (Array.isArray(remote.blocks) && (remote.blocks.length > 0 || remote.farmCard)) {
          const orderedRemote = normalizeBlockListCodes(applySavedBlockOrder(remote.blocks));
          activeBlocks = orderedRemote;
          setBlocks(orderedRemote);
          setSelectedBlockId((prev) =>
            orderedRemote.some((b) => b.id === prev) ? prev : orderedRemote[0]?.id || null
          );
          await localStore.set('blocks', orderedRemote);
        }
        if (Array.isArray(remote.checks)) {
          setChecks(remote.checks);
          await localStore.set('checks', remote.checks);
        }
        if (Array.isArray(remote.notes)) {
          const marked = remote.notes.map((n) => ({ ...n, sync_status: 'Tersinkron' }));
          setNotes(marked);
          await localStore.set('notes', marked);
        }
      } catch {
        // Offline or server unavailable — keep local IndexedDB data intact
      }

      // Priority 3: Automatically refresh ALL live external data (PVMBG reports, MAGMA zone, Open-Meteo rainfall)
      // on every online login or reconnect so the user never has to click manual refresh first.
      const sessionKey = `${user?.id || 'user'}|${token.slice(-12)}|online`;
      if (!active || lastAutoRefreshSessionRef.current === sessionKey) return;
      lastAutoRefreshSessionRef.current = sessionKey;

      const primaryBlock =
        activeBlocks.find((b) => b.id === selectedBlockId) || activeBlocks[0] || null;

      // Mark all active blocks as refreshing their latest geological info so each card's spinner clears as it completes
      if (activeBlocks.length > 0) {
        setLoadingZoneBlocks((prev) => {
          const next = { ...prev };
          activeBlocks.forEach((b) => {
            next[b.id] = true;
          });
          return next;
        });
      }

      // Refresh PVMBG reports + primary block zone & rainfall in parallel immediately
      const parallelTasks = [loadMagmaReports({ overrideCard: activeCard, refresh: true })];
      if (primaryBlock) {
        parallelTasks.push(loadZoneForBlock(primaryBlock, { refresh: true }));
        parallelTasks.push(loadWeatherForBlock(primaryBlock, { refresh: true }));
      } else if (activeCard?.center_lat != null && activeCard?.center_lng != null) {
        const regionPoint = {
          id: '__region__',
          lat: Number(activeCard.center_lat),
          lng: Number(activeCard.center_lng),
        };
        parallelTasks.push(loadZoneForBlock(regionPoint, { refresh: true }));
        parallelTasks.push(loadWeatherForBlock(regionPoint, { refresh: true }));
      }

      await Promise.allSettled(parallelTasks);

      // Refresh remaining blocks in fast parallel batches of 4 (silent: won't keep global bar spinning)
      if (active && activeBlocks.length > 1) {
        const rest = activeBlocks.filter((b) => !primaryBlock || b.id !== primaryBlock.id);
        const BATCH_SIZE = 4;
        for (let i = 0; i < rest.length; i += BATCH_SIZE) {
          if (!active) break;
          const chunk = rest.slice(i, i + BATCH_SIZE);
          await Promise.allSettled(
            chunk.map((b) => loadZoneForBlock(b, { refresh: true, silent: true }))
          );
          if (i + BATCH_SIZE < rest.length) {
            await new Promise((r) => setTimeout(r, 100));
          }
        }
      }
    }

    hydrateAuthenticatedWorkspace();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, isAuthenticated, token, isOnline, user?.id, user?.farmLocation]);

  // 3. Fetch Official MAGMA Zone for selected block (with offline cache fallback + real-time refresh)
  const loadZoneForBlock = useCallback(
    async (block, { refresh = false, silent = false } = {}) => {
      if (!block || !isOnline) return;
      setLoadingZoneBlocks((prev) => (prev[block.id] ? prev : { ...prev, [block.id]: true }));
      if (refresh && !silent) setMagmaLoading(true);
      try {
        const res = await fetchMagmaZone(block.lat, block.lng, { refresh });
        const gm = res?.data?.ground_movement ?? res?.data?.data?.ground_movement ?? null;
        const entry = {
          ground_movement: gm,
          raw: res?.data || null,
          meta: res?.meta || {
            sumber: 'MAGMA Indonesia, PVMBG',
            diambil_pada: new Date().toISOString(),
            kedaluwarsa: false,
          },
        };
        setZoneByBlock((prev) => {
          const next = { ...prev, [block.id]: entry };
          localStore.set('zoneByBlock', next);
          return next;
        });
      } catch {
        // Keep previously cached zone in IndexedDB
      } finally {
        setLoadingZoneBlocks((prev) => {
          if (!prev[block.id]) return prev;
          const next = { ...prev };
          delete next[block.id];
          return next;
        });
        if (refresh && !silent) setMagmaLoading(false);
      }
    },
    [isOnline]
  );

  // 4. Fetch Official MAGMA PVMBG Ground-Movement Reports (with regional -> provincial -> Indonesia fallback)
  const lastReportsRegionRef = useRef('');
  const loadMagmaReports = useCallback(
    async ({ overrideCard = null, refresh = false } = {}) => {
      if (!isOnline) return;
      const targetCard = overrideCard || farmCard;
      const regionKey = `v2|${targetCard?.province_name || ''}|${targetCard?.city_name || ''}`;
      lastReportsRegionRef.current = regionKey;
      setMagmaLoading(true);
      try {
        const res = await fetchMagmaReports({
          provinceId: targetCard?.province_id || '',
          cityId: targetCard?.city_id || '',
          provinceName: targetCard?.province_name || '',
          cityName: targetCard?.city_name || '',
          lat: targetCard?.center_lat ?? null,
          lng: targetCard?.center_lng ?? null,
          refresh,
        });
        const rawList =
          res?.data?.data || res?.data?.reports || (Array.isArray(res?.data) ? res.data : []);
        const items = Array.isArray(rawList) ? rawList : [];
        const meta = {
          sumber: 'MAGMA Indonesia, PVMBG',
          diambil_pada: new Date().toISOString(),
          kedaluwarsa: false,
          ...(res?.meta || {}),
          region_key: regionKey,
        };
        setReports(items);
        setReportsMeta(meta);
        await localStore.set('reportsCache', { items, meta });
      } catch {
        // Keep cached reports on failure
      } finally {
        setMagmaLoading(false);
      }
    },
    [isOnline, farmCard]
  );

  // 3b. Fetch Open-Meteo Rainfall data for a block (cached offline in IndexedDB + real-time refresh)
  const loadWeatherForBlock = useCallback(
    async (block, { refresh = false } = {}) => {
      if (!block || !isOnline) return;
      try {
        const res = await fetchRainfallForecast(block.lat, block.lng, { refresh });
        if (!res?.data) return;
        setWeatherByBlock((prev) => {
          const next = { ...prev, [block.id]: res };
          localStore.set('weatherByBlock', next);
          return next;
        });
      } catch {
        // Keep cached weather if offline
      }
    },
    [isOnline]
  );

  // Trigger MAGMA zone fetch in fast parallel batches of 4 for any blocks missing zone data
  useEffect(() => {
    if (!ready || !isOnline) return;
    const missing = blocks.filter((b) => !zoneByBlock[b.id]);
    if (missing.length === 0) return;

    let cancelled = false;
    (async () => {
      const BATCH_SIZE = 4;
      for (let i = 0; i < missing.length; i += BATCH_SIZE) {
        if (cancelled) break;
        const chunk = missing.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(chunk.map((b) => loadZoneForBlock(b, { silent: true })));
        if (i + BATCH_SIZE < missing.length) {
          await new Promise((r) => setTimeout(r, 100));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, isOnline, blocks, zoneByBlock, loadZoneForBlock]);

  // Trigger Open-Meteo rainfall fetch for selected block (auto-refreshes if missing or older than 30 min)
  useEffect(() => {
    if (!ready || !isOnline) return;
    const current = blocks.find((b) => b.id === selectedBlockId) || blocks[0];
    if (!current) return;
    const existing = weatherByBlock[current.id];
    const fetchedAt = existing?.meta?.diambil_pada ? new Date(existing.meta.diambil_pada).getTime() : 0;
    const isStale = !fetchedAt || Date.now() - fetchedAt > 30 * 60 * 1000;
    if (!existing || isStale) {
      loadWeatherForBlock(current, { refresh: Boolean(existing) });
    }
  }, [ready, isOnline, selectedBlockId, blocks, weatherByBlock, loadWeatherForBlock]);

  // Auto-load official PVMBG reports when online and region changes or reports are empty
  useEffect(() => {
    if (!ready || !isOnline) return;
    const regionKey = `v2|${farmCard?.province_name || ''}|${farmCard?.city_name || ''}`;
    const needsFetch =
      lastReportsRegionRef.current !== regionKey &&
      (reports.length === 0 || reportsMeta?.region_key !== regionKey);
    if (needsFetch) {
      loadMagmaReports();
    }
  }, [
    ready,
    isOnline,
    farmCard?.province_id,
    farmCard?.city_id,
    farmCard?.province_name,
    farmCard?.city_name,
    reports.length,
    reportsMeta?.region_key,
    loadMagmaReports,
  ]);

  // --- Mutations (Offline-first: save to IndexedDB first, then sync to Supabase) ---

  async function saveFarmCard(updated) {
    setFarmCard(updated);
    await localStore.set('farmCard', updated);
    if (isAuthenticated && token && isOnline) {
      syncFarmCard(token, updated).catch(() => {});
    }
  }

  async function saveBlock(blockInput) {
    const id = blockInput.id || crypto.randomUUID();
    const blockObj = {
      ...blockInput,
      id,
      updated_at: new Date().toISOString(),
    };
    setBlocks((prev) => {
      const exists = prev.some((b) => b.id === id);
      const next = exists ? prev.map((b) => (b.id === id ? blockObj : b)) : [...prev, blockObj];
      localStore.set('blocks', next);
      return next;
    });
    setSelectedBlockId(id);

    if (isOnline) {
      loadZoneForBlock(blockObj);
    }
    if (isAuthenticated && token && isOnline) {
      syncBlock(token, blockObj).catch(() => {});
    }
    return blockObj;
  }

  async function deleteBlock(id) {
    setBlocks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      localStore.set('blocks', next);
      if (selectedBlockId === id) {
        setSelectedBlockId(next[0]?.id || null);
      }
      return next;
    });
    if (isAuthenticated && token && isOnline) {
      removeRemoteBlock(token, id).catch(() => {});
    }
  }

  async function clearAllBlocks() {
    setBlocks([]);
    setSelectedBlockId(null);
    setZoneByBlock({});
    setLoadingZoneBlocks({});
    setWeatherByBlock({});
    await Promise.all([
      localStore.set('blocks', []),
      localStore.set('zoneByBlock', {}),
      localStore.set('weatherByBlock', {}),
    ]);
    try {
      localStorage.removeItem(BLOCK_ORDER_KEY);
    } catch {
      // Ignore storage errors
    }
    if (isAuthenticated && token && isOnline) {
      clearRemoteBlocks(token).catch(() => {});
    }
  }

  function reorderBlocks(nextBlocks) {
    if (!Array.isArray(nextBlocks)) return;
    setBlocks(nextBlocks);
    localStore.set('blocks', nextBlocks);
    try {
      localStorage.setItem(BLOCK_ORDER_KEY, JSON.stringify(nextBlocks.map((b) => b.id)));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function saveCheck(checkInput) {
    const id = checkInput.id || crypto.randomUUID();
    const checkObj = {
      ...checkInput,
      id,
      checked_at: new Date().toISOString(),
    };
    setChecks((prev) => {
      const exists = prev.some((c) => c.id === id);
      const next = exists ? prev.map((c) => (c.id === id ? checkObj : c)) : [checkObj, ...prev];
      localStore.set('checks', next);
      return next;
    });
    if (isAuthenticated && token && isOnline) {
      syncCheck(token, checkObj).catch(() => {});
    }
    return checkObj;
  }

  async function saveNote(noteInput) {
    const id = noteInput.id || crypto.randomUUID();
    const noteObj = {
      ...noteInput,
      id,
      sync_status: isAuthenticated && isOnline ? 'Menyinkronkan...' : 'Tersimpan',
      created_at: noteInput.created_at || new Date().toISOString(),
    };

    setNotes((prev) => {
      const next = [noteObj, ...prev.filter((n) => n.id !== id)];
      localStore.set('notes', next);
      return next;
    });

    if (isAuthenticated && token && isOnline) {
      try {
        await syncNote(token, noteObj);
        setNotes((prev) => {
          const next = prev.map((n) => (n.id === id ? { ...n, sync_status: 'Tersinkron' } : n));
          localStore.set('notes', next);
          return next;
        });
      } catch {
        setNotes((prev) => {
          const next = prev.map((n) =>
            n.id === id ? { ...n, sync_status: 'Tersimpan' } : n
          );
          localStore.set('notes', next);
          return next;
        });
      }
    }
    return noteObj;
  }

  async function deleteNote(id) {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      localStore.set('notes', next);
      return next;
    });
    if (isAuthenticated && token && isOnline) {
      removeRemoteNote(token, id).catch(() => {});
    }
  }

  function exportBackupJson() {
    const payload = {
      exported_at: new Date().toISOString(),
      app: 'TaniLereng',
      disclaimer:
        'Catatan pengguna, belum diverifikasi, bukan status resmi. Sumber data resmi: MAGMA Indonesia, PVMBG.',
      farmCard,
      blocks,
      checks,
      notes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tanilereng-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Switch entire farm region:
   * - For curated highland presets: loads verified slope farming blocks.
   * - For any other location in Indonesia: queries OpenStreetMap Overpass API
   *   for ACTUAL mapped agricultural parcels (0 if none — never fabricates blocks).
   */
  async function relocateArea(location, mode = 'move') {
    let realFarmlands = [];
    if (isOnline && location?.lat != null && location?.lng != null) {
      try {
        const res = await fetchNearbyFarmlands(location.lat, location.lng);
        realFarmlands = Array.isArray(res?.parcels) ? res.parcels : [];
      } catch {
        realFarmlands = [];
      }
    }

    const bundle = buildRegionBundle(location, realFarmlands);

    if (mode === 'add_new') {
      const firstBlock = bundle.blocks[0];
      const lat = Number(location.lat);
      const lng = Number(location.lng);
      const shortPlace = (location.district || location.city || location.name || 'Lahan Baru')
        .replace(/^Kec\.\s*/i, '')
        .split(',')[0]
        .trim();

      await saveBlock(
        firstBlock
          ? {
              ...firstBlock,
              name: `${getNextBlockCode(blocks)} — ${firstBlock.name.split('—')[1]?.trim() || shortPlace}`,
            }
          : {
              name: `${getNextBlockCode(blocks)} — Lahan ${shortPlace}`,
              owner_name: '',
              land_type: 'Lahan Pertanian',
              lat,
              lng,
              area_ha: 1.0,
              polygon: [],
            }
      );
      return;
    }

    // Mode 'move': switch entire region cleanly with ONLY actual blocks found
    const updatedCard = {
      ...farmCard,
      ...bundle.farmCardPatch,
    };
    await saveFarmCard(updatedCard);

    const newBlocks = bundle.blocks;
    setBlocks(newBlocks);
    setSelectedBlockId(newBlocks[0]?.id || null);
    await localStore.set('blocks', newBlocks);

    // Clear checks & notes from the previous region so Catatan & Ringkasan stay 100% accurate
    setChecks([]);
    setNotes([]);
    await localStore.set('checks', []);
    await localStore.set('notes', []);

    // Clear old zone & weather cache for replaced blocks and fetch fresh data
    setZoneByBlock({});
    setWeatherByBlock({});
    await localStore.set('zoneByBlock', {});
    await localStore.set('weatherByBlock', {});

    if (isOnline) {
      if (newBlocks.length > 0) {
        loadZoneForBlock(newBlocks[0]);
        loadWeatherForBlock(newBlocks[0]);
      } else if (location?.lat != null && location?.lng != null) {
        // Still load official MAGMA zone & rainfall for the region center
        const regionPoint = {
          id: '__region__',
          lat: Number(location.lat),
          lng: Number(location.lng),
        };
        loadZoneForBlock(regionPoint);
        loadWeatherForBlock(regionPoint);
      }
      loadMagmaReports({ overrideCard: updatedCard });
    }

    try {
      localStorage.removeItem(BLOCK_ORDER_KEY);
    } catch {
      // Ignore storage errors
    }

    if (isAuthenticated && token && isOnline) {
      // Atomically replace old region's blocks in Supabase before returning so reload is 100% consistent
      await replaceRemoteBlocks(token, newBlocks, { clearActivity: true }).catch(() => {});
    }
  }

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || blocks[0] || null;
  const selectedZone = selectedBlock
    ? zoneByBlock[selectedBlock.id] || null
    : zoneByBlock.__region__ || null;
  const selectedWeather = selectedBlock
    ? weatherByBlock[selectedBlock.id] || null
    : weatherByBlock.__region__ || null;

  return (
    <WorkspaceContext.Provider
      value={{
        ready,
        isOnline,
        farmCard,
        blocks,
        checks,
        notes,
        selectedBlockId,
        selectedBlock,
        selectedZone,
        selectedWeather,
        zoneByBlock,
        loadingZoneBlocks,
        weatherByBlock,
        reports,
        reportsMeta,
        magmaLoading,
        setSelectedBlockId,
        saveFarmCard,
        saveBlock,
        deleteBlock,
        clearAllBlocks,
        reorderBlocks,
        saveCheck,
        saveNote,
        deleteNote,
        loadZoneForBlock,
        loadWeatherForBlock,
        loadMagmaReports,
        exportBackupJson,
        relocateArea,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
