import type {
  AppDataset,
  Artist,
  ArtistRequest,
  ConfidenceLevel,
  Prediction,
  PredictionStatus,
  PredictionSummary,
} from '../types';

const LS_PREDICTIONS_KEY = 'lhd_local_predictions_v1';
const LS_REQUESTS_KEY = 'lhd_local_requests_v1';
const LS_IMPORTED_DATASET_KEY = 'lhd_imported_dataset_v1';

export interface LocalOverlay {
  addedPredictions: Prediction[];
  patchedPredictions: Record<string, Partial<Prediction>>;
  addedRequests: ArtistRequest[];
  patchedRequests: Record<string, Partial<ArtistRequest>>;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadLocalPredictionsOverlay(): {
  added: Prediction[];
  patched: Record<string, Partial<Prediction>>;
} {
  return safeReadJson(LS_PREDICTIONS_KEY, { added: [], patched: {} });
}

export function saveLocalPredictionsOverlay(overlay: {
  added: Prediction[];
  patched: Record<string, Partial<Prediction>>;
}) {
  localStorage.setItem(LS_PREDICTIONS_KEY, JSON.stringify(overlay));
}

export function loadLocalRequestsOverlay(): {
  added: ArtistRequest[];
  patched: Record<string, Partial<ArtistRequest>>;
} {
  return safeReadJson(LS_REQUESTS_KEY, { added: [], patched: {} });
}

export function saveLocalRequestsOverlay(overlay: {
  added: ArtistRequest[];
  patched: Record<string, Partial<ArtistRequest>>;
}) {
  localStorage.setItem(LS_REQUESTS_KEY, JSON.stringify(overlay));
}

export function clearAllLocalOverrides() {
  localStorage.removeItem(LS_PREDICTIONS_KEY);
  localStorage.removeItem(LS_REQUESTS_KEY);
  localStorage.removeItem(LS_IMPORTED_DATASET_KEY);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const val = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return Number(val.toFixed(1));
}

export function computePredictionSummary(predictions: Prediction[]): PredictionSummary {
  const pendingCount = predictions.filter((p) => p.status === 'pending_onsale').length;
  const onSaleCount = predictions.filter((p) => p.status === 'on_sale').length;
  const settled = predictions.filter((p) => p.status === 'settled');
  const settledCount = settled.length;

  const highConfCount = predictions.filter((p) => p.confidenceLevel === 'high').length;
  const mediumConfCount = predictions.filter((p) => p.confidenceLevel === 'medium').length;
  const lowConfCount = predictions.filter((p) => p.confidenceLevel === 'low').length;

  const settledAbsErrors = settled
    .map((p) => p.ticketErrorPct)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    .map((v) => Math.abs(v));

  const highConfSettledAbsErrors = settled
    .filter((p) => p.confidenceLevel === 'high')
    .map((p) => p.ticketErrorPct)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    .map((v) => Math.abs(v));

  const hitCount = settled.filter((p) => p.hitInBand === true).length;
  const settledBandHitRatePct =
    settledCount > 0 ? Number(((hitCount / settledCount) * 100).toFixed(1)) : 0;

  return {
    totalCount: predictions.length,
    pendingCount,
    onSaleCount,
    settledCount,
    highConfCount,
    mediumConfCount,
    lowConfCount,
    settledMedianAbsErrorPct: median(settledAbsErrors),
    settledBandHitRatePct,
    highConfMedianAbsErrorPct: median(highConfSettledAbsErrors),
  };
}

export function mergeDatasetWithLocal(base: AppDataset): AppDataset {
  const predOverlay = loadLocalPredictionsOverlay();
  const reqOverlay = loadLocalRequestsOverlay();

  const artistNamesLower = new Set(base.artists.map((a) => a.artistName.toLowerCase()));

  const mergedPredictions: Prediction[] = [
    ...predOverlay.added,
    ...base.predictions,
  ].map((p) => {
    const patch = predOverlay.patched[p.id];
    return patch ? { ...p, ...patch } : p;
  });

  const mergedRequests: ArtistRequest[] = [
    ...reqOverlay.added,
    ...base.requests,
  ].map((r) => {
    const patch = reqOverlay.patched[r.id];
    const next = patch ? { ...r, ...patch } : r;
    return {
      ...next,
      inPool: next.inPool || artistNamesLower.has(next.artistName.toLowerCase()),
    };
  });

  return {
    ...base,
    predictions: mergedPredictions,
    predictionsSummary: computePredictionSummary(mergedPredictions),
    requests: mergedRequests,
  };
}

export function formatNowDateTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface CreatePredictionInput {
  showTitle: string;
  artistName: string;
  genre: string;
  city: string;
  venueName: string;
  showDate: string;
  onsaleTime: string;
  announcedPriceText: string;
  announcedAvgPrice: number;
  predTktBase?: number | null;
  confidenceLevel: 'auto' | ConfidenceLevel;
  notes: string;
}

export function buildNewPrediction(
  input: CreatePredictionInput,
  artists: Artist[],
): Prediction {
  const matched = artists.find(
    (a) => a.artistName.toLowerCase() === input.artistName.trim().toLowerCase(),
  );

  const inCohort = Boolean(matched);
  const predBase =
    input.predTktBase && input.predTktBase > 0
      ? Math.round(input.predTktBase)
      : matched
        ? matched.predTktBase
        : 220;

  let confLevel: ConfidenceLevel;
  let confScore: number;
  if (input.confidenceLevel !== 'auto') {
    confLevel = input.confidenceLevel;
    confScore = confLevel === 'high' ? 78 : confLevel === 'medium' ? 58 : 38;
  } else if (matched && matched.ownSoloShows2y >= 4) {
    confLevel = 'high';
    confScore = 76;
  } else if (matched) {
    confLevel = 'medium';
    confScore = 58;
  } else {
    confLevel = 'low';
    confScore = 40;
  }

  const lowMult = confLevel === 'high' ? 0.7 : confLevel === 'medium' ? 0.62 : 0.55;
  const highMult = confLevel === 'high' ? 1.42 : confLevel === 'medium' ? 1.55 : 1.75;
  const predLow =
    matched && !input.predTktBase ? matched.predTktLow : Math.max(20, Math.round(predBase * lowMult));
  const predHigh =
    matched && !input.predTktBase
      ? matched.predTktHigh
      : Math.max(predBase + 20, Math.round(predBase * highMult));

  const modelFairPrice = matched
    ? matched.fairPrice
    : predBase >= 1000
      ? 261
      : predBase >= 550
        ? 231
        : predBase >= 350
          ? 214
          : predBase >= 200
            ? 197
            : 160;

  const diffPct = Math.round(((input.announcedAvgPrice - modelFairPrice) / modelFairPrice) * 100);
  const pricingVerdict =
    diffPct <= -10
      ? `公布均价 ¥${input.announcedAvgPrice} 低于模型合理锚 ¥${modelFairPrice}（${diffPct}%），具性价比优势`
      : diffPct >= 15
        ? `公布均价 ¥${input.announcedAvgPrice} 高于模型合理锚 ¥${modelFairPrice}（+${diffPct}%），存在一定溢价压力`
        : `公布均价 ¥${input.announcedAvgPrice} 与模型合理锚 ¥${modelFairPrice} 贴合（${diffPct >= 0 ? '+' : ''}${diffPct}%），定价健康合理`;

  const predGmvBaseWan = Number(((predBase * input.announcedAvgPrice) / 10000).toFixed(2));

  return {
    id: crypto.randomUUID(),
    showTitle: input.showTitle.trim(),
    artistName: input.artistName.trim(),
    genre: input.genre.trim() || matched?.genre || '未知',
    city: input.city.trim(),
    venueName: input.venueName.trim() || '待定场馆',
    showDate: input.showDate.trim(),
    onsaleTime: input.onsaleTime.trim() || '即将开票（人工录入·0售票）',
    externalActivityId: null,
    inCohort,
    announcedPriceText: input.announcedPriceText.trim(),
    announcedAvgPrice: input.announcedAvgPrice,
    modelFairPrice,
    pricingVerdict,
    predTktLow: predLow,
    predTktBase: predBase,
    predTktHigh: predHigh,
    predGmvBaseWan,
    confidenceLevel: confLevel,
    confidenceScore: confScore,
    confidenceReason: matched
      ? `核心池内艺人（近 2 年 ${matched.ownSoloShows2y} 场专场，完结均票 ${matched.histSoloAvg} 张）；按独立前端 v9 基准锁盘。`
      : '池外黑马艺人，暂无完整历史纯专场画像，按全国同规模市场锚区间保守估算。',
    predictionRationale: matched
      ? `基于核心池艺人「${matched.artistName}」v9 中性基准 ${matched.predTktBase} 张与 ${input.city} 场次公布均价 ¥${input.announcedAvgPrice} 锁定开票前预测（区间 ${predLow}~${predHigh} 张）。`
      : `池外盲测标的，按人工录入基准 ${predBase} 张及公布均价 ¥${input.announcedAvgPrice} 锁盘（区间 ${predLow}~${predHigh} 张）。`,
    status: 'pending_onsale',
    actualTickets: null,
    actualAvgPrice: null,
    actualGmvWan: null,
    ticketErrorPct: null,
    hitInBand: null,
    postTktLow: null,
    postTktBase: null,
    postTktHigh: null,
    postPaceRatio: null,
    postSignal: null,
    postAction: null,
    postUpdatedAt: null,
    lockedAt: formatNowDateTime(),
    settledAt: '',
    notes: input.notes.trim(),
    batchTag: '本地人工锁盘',
  };
}

export function buildPredictionPatch(
  existing: Prediction,
  update: {
    status: PredictionStatus;
    actualTickets: number | null;
    actualAvgPrice: number | null;
    notes: string;
  },
): Partial<Prediction> {
  const actualTickets = update.actualTickets;
  const actualAvgPrice = update.actualAvgPrice ?? existing.announcedAvgPrice;
  const actualGmvWan =
    actualTickets !== null && actualAvgPrice !== null
      ? Number(((actualTickets * actualAvgPrice) / 10000).toFixed(2))
      : null;

  let ticketErrorPct: number | null = null;
  let hitInBand: boolean | null = null;
  let settledAt = existing.settledAt;

  if (update.status === 'settled' && actualTickets !== null) {
    ticketErrorPct =
      existing.predTktBase > 0
        ? Number((((actualTickets - existing.predTktBase) / existing.predTktBase) * 100).toFixed(2))
        : 0;
    hitInBand = actualTickets >= existing.predTktLow && actualTickets <= existing.predTktHigh;
    settledAt = formatNowDateTime();
  }

  return {
    status: update.status,
    actualTickets,
    actualAvgPrice: actualTickets !== null ? actualAvgPrice : null,
    actualGmvWan,
    ticketErrorPct,
    hitInBand,
    settledAt,
    notes: update.notes,
    postUpdatedAt: formatNowDateTime(),
  };
}
