import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { AppDataset, Artist, ArtistRequest, PredictionStatus } from './types';
import { decryptDatasetBinary } from './lib/crypto';
import {
  buildNewPrediction,
  buildPredictionPatch,
  clearAllLocalOverrides,
  computePredictionSummary,
  loadLocalPredictionsOverlay,
  loadLocalRequestsOverlay,
  mergeDatasetWithLocal,
  saveLocalPredictionsOverlay,
  saveLocalRequestsOverlay,
  type CreatePredictionInput,
} from './lib/storage';
import { PassphraseGate } from './components/PassphraseGate';
import { Header, type MainTab } from './components/Header';
import { InvestmentTab } from './components/InvestmentTab';
import { SigningTab } from './components/SigningTab';
import { PredictionsTab } from './components/PredictionsTab';
import { RequestsTab } from './components/RequestsTab';
import { DataSyncModal } from './components/DataSyncModal';

const REMEMBER_KEY = 'lhd_saved_passphrase_v1';
const SESSION_KEY = 'lhd_session_passphrase_v1';

export default function App() {
  const [baseDataset, setBaseDataset] = useState<AppDataset | null>(null);
  const [dataset, setDataset] = useState<AppDataset | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [autoTrying, setAutoTrying] = useState(true);

  const [activeTab, setActiveTab] = useState<MainTab>('investment');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [prefillArtistName, setPrefillArtistName] = useState('');
  const [dataSyncOpen, setDataSyncOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const unlockWithPassphrase = useCallback(
    async (passphrase: string, remember: boolean, silent = false) => {
      setUnlockLoading(true);
      if (!silent) setUnlockError(null);
      try {
        const res = await fetch('./data.enc.bin', { cache: 'no-cache' });
        if (!res.ok) {
          throw new Error(`无法加载加密数据包（HTTP ${res.status}）`);
        }
        const buf = await res.arrayBuffer();
        const decrypted = await decryptDatasetBinary(buf, passphrase);
        const merged = mergeDatasetWithLocal(decrypted);
        setBaseDataset(decrypted);
        setDataset(merged);

        const defaultArtist =
          merged.artists.find((a) => a.artistName === '南青乐队') || merged.artists[0] || null;
        setSelectedArtistId(defaultArtist?.id ?? null);

        sessionStorage.setItem(SESSION_KEY, passphrase.trim());
        if (remember) {
          localStorage.setItem(REMEMBER_KEY, passphrase.trim());
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch (err) {
        if (!silent) {
          setUnlockError(err instanceof Error ? err.message : '解锁失败，请检查访问口令');
        } else {
          localStorage.removeItem(REMEMBER_KEY);
          sessionStorage.removeItem(SESSION_KEY);
        }
      } finally {
        setUnlockLoading(false);
        setAutoTrying(false);
      }
    },
    [],
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      unlockWithPassphrase(saved, Boolean(localStorage.getItem(REMEMBER_KEY)), true);
    } else {
      setAutoTrying(false);
    }
  }, [unlockWithPassphrase]);

  const selectedArtist = useMemo<Artist | null>(() => {
    if (!dataset || dataset.artists.length === 0) return null;
    return (
      dataset.artists.find((a) => a.id === selectedArtistId) ||
      dataset.artists.find((a) => a.artistName === '南青乐队') ||
      dataset.artists[0]
    );
  }, [dataset, selectedArtistId]);

  const handleSelectArtist = useCallback((artist: Artist) => {
    setSelectedArtistId(artist.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenArtistByName = useCallback(
    (name: string) => {
      if (!dataset) return;
      const found = dataset.artists.find(
        (a) => a.artistName.toLowerCase() === name.trim().toLowerCase(),
      );
      if (found) {
        setSelectedArtistId(found.id);
        setActiveTab('investment');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        showToast(`未在观察池中找到「${name}」`);
      }
    },
    [dataset, showToast],
  );

  const handleCreatePrediction = useCallback(
    (input: CreatePredictionInput) => {
      if (!dataset) return;
      const newPred = buildNewPrediction(input, dataset.artists);
      const overlay = loadLocalPredictionsOverlay();
      overlay.added = [newPred, ...overlay.added];
      saveLocalPredictionsOverlay(overlay);

      const nextPredictions = [newPred, ...dataset.predictions];
      setDataset({
        ...dataset,
        predictions: nextPredictions,
        predictionsSummary: computePredictionSummary(nextPredictions),
      });
      showToast(`已锁盘：${newPred.showTitle}（中性 ${newPred.predTktBase} 张）`);
    },
    [dataset, showToast],
  );

  const handleUpdatePrediction = useCallback(
    (
      id: string,
      update: {
        status: PredictionStatus;
        actualTickets: number | null;
        actualAvgPrice: number | null;
        notes: string;
      },
    ) => {
      if (!dataset) return;
      const existing = dataset.predictions.find((p) => p.id === id);
      if (!existing) return;

      const patch = buildPredictionPatch(existing, update);
      const overlay = loadLocalPredictionsOverlay();
      const addedIdx = overlay.added.findIndex((p) => p.id === id);
      if (addedIdx >= 0) {
        overlay.added[addedIdx] = { ...overlay.added[addedIdx], ...patch };
      } else {
        overlay.patched[id] = { ...(overlay.patched[id] || {}), ...patch };
      }
      saveLocalPredictionsOverlay(overlay);

      const nextPredictions = dataset.predictions.map((p) =>
        p.id === id ? { ...p, ...patch } : p,
      );
      setDataset({
        ...dataset,
        predictions: nextPredictions,
        predictionsSummary: computePredictionSummary(nextPredictions),
      });
      showToast('已保存实销与复盘更新');
    },
    [dataset, showToast],
  );

  const handleSubmitRequest = useCallback(
    (input: {
      artistName: string;
      requestGoal: 'investment' | 'signing' | 'both';
      budgetWan: number | null;
      notes: string;
      requesterName: string;
    }) => {
      if (!dataset) return;
      const inPool = dataset.artists.some(
        (a) => a.artistName.toLowerCase() === input.artistName.toLowerCase(),
      );
      const newReq: ArtistRequest = {
        id: crypto.randomUUID(),
        artistName: input.artistName,
        requestGoal: input.requestGoal,
        budgetWan: input.budgetWan,
        notes: input.notes,
        status: inPool ? 'completed' : 'pending',
        requesterName: input.requesterName,
        createdAt: new Date().toISOString(),
        inPool,
      };
      const overlay = loadLocalRequestsOverlay();
      overlay.added = [newReq, ...overlay.added];
      saveLocalRequestsOverlay(overlay);

      setDataset({
        ...dataset,
        requests: [newReq, ...dataset.requests],
      });
      showToast(
        inPool
          ? `「${input.artistName}」已在核心观察池中，可直接查看报告！`
          : `已将「${input.artistName}」加入待评估队列`,
      );
    },
    [dataset, showToast],
  );

  const handleArchiveRequest = useCallback(
    (id: string) => {
      if (!dataset) return;
      const overlay = loadLocalRequestsOverlay();
      const addedIdx = overlay.added.findIndex((r) => r.id === id);
      if (addedIdx >= 0) {
        overlay.added[addedIdx] = { ...overlay.added[addedIdx], status: 'archived' };
      } else {
        overlay.patched[id] = { ...(overlay.patched[id] || {}), status: 'archived' };
      }
      saveLocalRequestsOverlay(overlay);

      setDataset({
        ...dataset,
        requests: dataset.requests.map((r) => (r.id === id ? { ...r, status: 'archived' } : r)),
      });
      showToast('已归档该条评估申请');
    },
    [dataset, showToast],
  );

  const handleLock = useCallback(() => {
    localStorage.removeItem(REMEMBER_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    setDataset(null);
    setBaseDataset(null);
    setUnlockError(null);
  }, []);

  if (autoTrying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs text-slate-500">
        正在校验会话并解密数据...
      </div>
    );
  }

  if (!dataset) {
    return (
      <PassphraseGate
        loading={unlockLoading}
        error={unlockError}
        onUnlock={(pwd, remember) => unlockWithPassphrase(pwd, remember, false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/80 pb-12">
      <Header
        summary={dataset.summary}
        artists={dataset.artists}
        selectedArtist={selectedArtist}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectArtist={handleSelectArtist}
        onJumpToAddArtist={(name) => {
          setPrefillArtistName(name);
          setActiveTab('requests');
        }}
        onOpenDataSync={() => setDataSyncOpen(true)}
        onLock={handleLock}
      />

      <main className="max-w-6xl mx-auto px-4 pt-5 sm:px-6">
        {activeTab === 'investment' && selectedArtist && (
          <InvestmentTab artist={selectedArtist} />
        )}

        {activeTab === 'signing' && (
          <SigningTab
            artists={dataset.artists}
            onOpenArtist={(a) => {
              handleSelectArtist(a);
              setActiveTab('investment');
            }}
          />
        )}

        {activeTab === 'predictions' && (
          <PredictionsTab
            predictions={dataset.predictions}
            summary={dataset.predictionsSummary}
            artists={dataset.artists}
            onOpenArtistByName={handleOpenArtistByName}
            onCreatePrediction={handleCreatePrediction}
            onUpdatePrediction={handleUpdatePrediction}
            onRefreshNotice={() => showToast('数据已处于最新状态')}
          />
        )}

        {activeTab === 'requests' && (
          <RequestsTab
            requests={dataset.requests}
            benchmarks={dataset.summary.marketPricingBenchmarks}
            prefillArtistName={prefillArtistName}
            onClearPrefill={() => setPrefillArtistName('')}
            onSubmitRequest={handleSubmitRequest}
            onArchiveRequest={handleArchiveRequest}
            onOpenArtistByName={handleOpenArtistByName}
            onRefreshNotice={() => showToast('评估队列已刷新')}
          />
        )}
      </main>

      <DataSyncModal
        open={dataSyncOpen}
        onClose={() => setDataSyncOpen(false)}
        dataset={dataset}
        onImportDataset={(imported) => {
          clearAllLocalOverrides();
          const normalized: AppDataset = {
            ...imported,
            predictionsSummary: computePredictionSummary(imported.predictions || []),
          };
          setBaseDataset(normalized);
          setDataset(normalized);
          if (normalized.artists.length > 0) {
            setSelectedArtistId(normalized.artists[0].id);
          }
        }}
        onResetLocal={() => {
          clearAllLocalOverrides();
          if (baseDataset) {
            setDataset(mergeDatasetWithLocal(baseDataset));
          }
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
