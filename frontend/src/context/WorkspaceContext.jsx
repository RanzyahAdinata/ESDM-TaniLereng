import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_BLOCKS,
  DEFAULT_CHECKS,
  DEFAULT_FARM_CARD,
  DEFAULT_NOTES,
  localStore,
} from '../services/localStore.js';
import {
  fetchMagmaReports,
  fetchMagmaZone,
  fetchWorkspace,
  removeRemoteBlock,
  removeRemoteNote,
  syncBlock,
  syncCheck,
  syncFarmCard,
  syncNote,
} from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { token, isAuthenticated } = useAuth();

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
      const [savedCard, savedBlocks, savedChecks, savedNotes, savedZones, savedReports] =
        await Promise.all([
          localStore.get('farmCard', DEFAULT_FARM_CARD),
          localStore.get('blocks', DEFAULT_BLOCKS),
          localStore.get('checks', DEFAULT_CHECKS),
          localStore.get('notes', DEFAULT_NOTES),
          localStore.get('zoneByBlock', {}),
          localStore.get('reportsCache', null),
        ]);

      if (!active) return;

      const safeBlocks = Array.isArray(savedBlocks) && savedBlocks.length > 0 ? savedBlocks : DEFAULT_BLOCKS;
      setFarmCard(savedCard || DEFAULT_FARM_CARD);
      setBlocks(safeBlocks);
      setChecks(Array.isArray(savedChecks) ? savedChecks : DEFAULT_CHECKS);
      setNotes(Array.isArray(savedNotes) ? savedNotes : DEFAULT_NOTES);
      setSelectedBlockId(safeBlocks[0].id);
      if (savedZones) setZoneByBlock(savedZones);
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

  // 2. Sync workspace from Supabase when authenticated & online
  useEffect(() => {
    if (!ready || !isAuthenticated || !token || !isOnline) return;
    let active = true;

    fetchWorkspace(token)
      .then(async (remote) => {
        if (!active) return;
        if (remote.farmCard) {
          setFarmCard(remote.farmCard);
          await localStore.set('farmCard', remote.farmCard);
        }
        if (Array.isArray(remote.blocks) && remote.blocks.length > 0) {
          setBlocks(remote.blocks);
          setSelectedBlockId((prev) =>
            remote.blocks.some((b) => b.id === prev) ? prev : remote.blocks[0].id
          );
          await localStore.set('blocks', remote.blocks);
        }
        if (Array.isArray(remote.checks) && remote.checks.length > 0) {
          setChecks(remote.checks);
          await localStore.set('checks', remote.checks);
        }
        if (Array.isArray(remote.notes) && remote.notes.length > 0) {
          const marked = remote.notes.map((n) => ({ ...n, sync_status: 'Tersinkron' }));
          setNotes(marked);
          await localStore.set('notes', marked);
        }
      })
      .catch(() => {
        // Offline or server unavailable — keep local IndexedDB data intact
      });

    return () => {
      active = false;
    };
  }, [ready, isAuthenticated, token, isOnline]);

  // 3. Fetch Official MAGMA Zone for selected block (with offline cache fallback)
  const loadZoneForBlock = useCallback(
    async (block) => {
      if (!block || !isOnline) return;
      try {
        const res = await fetchMagmaZone(block.lat, block.lng);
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
      }
    },
    [isOnline]
  );

  // 4. Fetch Official MAGMA PVMBG Reports
  const loadMagmaReports = useCallback(async () => {
    if (!isOnline) return;
    setMagmaLoading(true);
    try {
      const res = await fetchMagmaReports({
        provinceId: farmCard?.province_id || '',
        cityId: farmCard?.city_id || '',
      });
      const rawList =
        res?.data?.data || res?.data?.reports || (Array.isArray(res?.data) ? res.data : []);
      const items = Array.isArray(rawList) ? rawList : [];
      const meta = res?.meta || {
        sumber: 'MAGMA Indonesia, PVMBG',
        diambil_pada: new Date().toISOString(),
        kedaluwarsa: false,
      };
      setReports(items);
      setReportsMeta(meta);
      await localStore.set('reportsCache', { items, meta });
    } catch {
      // Keep cached reports on failure
    } finally {
      setMagmaLoading(false);
    }
  }, [isOnline, farmCard?.province_id, farmCard?.city_id]);

  // Trigger MAGMA fetch when ready & online
  useEffect(() => {
    if (!ready || !isOnline) return;
    const current = blocks.find((b) => b.id === selectedBlockId) || blocks[0];
    if (current && !zoneByBlock[current.id]) {
      loadZoneForBlock(current);
    }
  }, [ready, isOnline, selectedBlockId, blocks, zoneByBlock, loadZoneForBlock]);

  useEffect(() => {
    if (!ready || !isOnline) return;
    if (reports.length === 0 && !reportsMeta) {
      loadMagmaReports();
    }
  }, [ready, isOnline, reports.length, reportsMeta, loadMagmaReports]);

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
      if (selectedBlockId === id && next.length > 0) {
        setSelectedBlockId(next[0].id);
      }
      return next;
    });
    if (isAuthenticated && token && isOnline) {
      removeRemoteBlock(token, id).catch(() => {});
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
      sync_status: isAuthenticated && isOnline ? 'Menyinkronkan...' : 'Tersimpan di HP',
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
            n.id === id ? { ...n, sync_status: 'Tersimpan di HP' } : n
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
   * Relocate active farm area or create a new block in a different region
   * (e.g. moving from Lembang to Wonosobo).
   */
  async function relocateArea(location, mode = 'move') {
    const lat = Number(location.lat);
    const lng = Number(location.lng);
    const d = 0.0022;
    const defaultPolygon = [
      [Number((lat + d).toFixed(5)), Number((lng - d).toFixed(5))],
      [Number((lat + d).toFixed(5)), Number((lng + d).toFixed(5))],
      [Number((lat - d).toFixed(5)), Number((lng + d).toFixed(5))],
      [Number((lat - d).toFixed(5)), Number((lng - d).toFixed(5))],
    ];

    const shortPlace = (location.district || location.city || location.name || 'Lokasi Baru')
      .replace(/^Kec\.\s*/i, '')
      .split(',')[0]
      .trim();

    // Update Kartu Kebun area metadata
    const updatedCard = {
      ...farmCard,
      district_name: location.district || farmCard.district_name,
      city_name: location.city || farmCard.city_name,
      province_name: location.province || farmCard.province_name,
    };
    await saveFarmCard(updatedCard);

    if (mode === 'add_new') {
      await saveBlock({
        name: `Blok ${String.fromCharCode(65 + blocks.length)} (${shortPlace})`,
        owner_name: '',
        land_type: 'Terasering',
        lat,
        lng,
        area_ha: 1.2,
        polygon: defaultPolygon,
      });
    } else if (selectedBlock) {
      const baseTitle = selectedBlock.name.split('(')[0].trim();
      await saveBlock({
        ...selectedBlock,
        name: `${baseTitle} (${shortPlace})`,
        lat,
        lng,
        polygon: defaultPolygon,
      });
    }
  }

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || blocks[0] || null;
  const selectedZone = selectedBlock ? zoneByBlock[selectedBlock.id] || null : null;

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
        zoneByBlock,
        reports,
        reportsMeta,
        magmaLoading,
        setSelectedBlockId,
        saveFarmCard,
        saveBlock,
        deleteBlock,
        saveCheck,
        saveNote,
        deleteNote,
        loadZoneForBlock,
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
