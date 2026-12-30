import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  Artist,
  ConfidenceLevel,
  Prediction,
  PredictionStatus,
  PredictionSummary,
} from '../types';
import type { CreatePredictionInput } from '../lib/storage';
import { Badge, Card, Modal, cn } from './ui';

interface PredictionsTabProps {
  predictions: Prediction[];
  summary: PredictionSummary;
  artists: Artist[];
  onOpenArtistByName: (artistName: string) => void;
  onCreatePrediction: (input: CreatePredictionInput) => void;
  onUpdatePrediction: (
    id: string,
    update: {
      status: PredictionStatus;
      actualTickets: number | null;
      actualAvgPrice: number | null;
      notes: string;
    },
  ) => void;
  onRefreshNotice: () => void;
}

const CONF_META: Record<ConfidenceLevel, { label: string; badgeClass: string; barClass: string }> = {
  high: {
    label: '高置信 · 重注',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    barClass: 'bg-emerald-500',
  },
  medium: {
    label: '中置信 · 常规',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    barClass: 'bg-amber-500',
  },
  low: {
    label: '低置信 · 轻注试探',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    barClass: 'bg-rose-500',
  },
};

const STATUS_META: Record<PredictionStatus, { label: string; badgeClass: string }> = {
  pending_onsale: {
    label: '待开票',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  on_sale: {
    label: '在售追踪中',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  settled: {
    label: '已完结复盘',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export function PredictionsTab({
  predictions,
  summary,
  artists,
  onOpenArtistByName,
  onCreatePrediction,
  onUpdatePrediction,
  onRefreshNotice,
}: PredictionsTabProps) {
  const [search, setSearch] = useState('');
  const [cohortFilter, setCohortFilter] = useState<'all' | 'in' | 'out'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PredictionStatus>('all');
  const [confFilter, setConfFilter] = useState<'all' | ConfidenceLevel>('all');
  const [visibleCount, setVisibleCount] = useState(40);

  // Create Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [formShowTitle, setFormShowTitle] = useState('');
  const [formArtistName, setFormArtistName] = useState('');
  const [formGenre, setFormGenre] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formVenue, setFormVenue] = useState('');
  const [formShowDate, setFormShowDate] = useState('');
  const [formOnsaleTime, setFormOnsaleTime] = useState('');
  const [formPriceText, setFormPriceText] = useState('');
  const [formAvgPrice, setFormAvgPrice] = useState('');
  const [formPredBase, setFormPredBase] = useState('');
  const [formConf, setFormConf] = useState<'auto' | ConfidenceLevel>('auto');
  const [formNotes, setFormNotes] = useState('');

  // Update/Settle Modal state
  const [editingPred, setEditingPred] = useState<Prediction | null>(null);
  const [editStatus, setEditStatus] = useState<PredictionStatus>('on_sale');
  const [editTickets, setEditTickets] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const artistNameSet = useMemo(
    () => new Set(artists.map((a) => a.artistName.toLowerCase())),
    [artists],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return predictions.filter((p) => {
      if (cohortFilter === 'in' && !p.inCohort) return false;
      if (cohortFilter === 'out' && p.inCohort) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (confFilter !== 'all' && p.confidenceLevel !== confFilter) return false;
      if (q) {
        const hay = `${p.artistName} ${p.city} ${p.showTitle} ${p.venueName} ${p.genre}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [predictions, search, cohortFilter, statusFilter, confFilter]);

  const displayed = filtered.slice(0, visibleCount);

  const handleOpenEdit = (p: Prediction) => {
    setEditingPred(p);
    setEditStatus(p.status);
    setEditTickets(p.actualTickets !== null ? String(p.actualTickets) : '');
    setEditPrice(
      p.actualAvgPrice !== null ? String(p.actualAvgPrice) : String(p.announcedAvgPrice || ''),
    );
    setEditNotes(p.notes || '');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const avgPriceNum = Number(formAvgPrice);
    if (
      !formShowTitle.trim() ||
      !formArtistName.trim() ||
      !formCity.trim() ||
      !formShowDate.trim() ||
      !formPriceText.trim() ||
      !Number.isFinite(avgPriceNum) ||
      avgPriceNum <= 0
    ) {
      return;
    }
    onCreatePrediction({
      showTitle: formShowTitle,
      artistName: formArtistName,
      genre: formGenre,
      city: formCity,
      venueName: formVenue,
      showDate: formShowDate,
      onsaleTime: formOnsaleTime,
      announcedPriceText: formPriceText,
      announcedAvgPrice: avgPriceNum,
      predTktBase: formPredBase ? Number(formPredBase) : null,
      confidenceLevel: formConf,
      notes: formNotes,
    });
    setCreateOpen(false);
    setFormShowTitle('');
    setFormArtistName('');
    setFormGenre('');
    setFormCity('');
    setFormVenue('');
    setFormShowDate('');
    setFormOnsaleTime('');
    setFormPriceText('');
    setFormAvgPrice('');
    setFormPredBase('');
    setFormConf('auto');
    setFormNotes('');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPred) return;
    onUpdatePrediction(editingPred.id, {
      status: editStatus,
      actualTickets: editTickets.trim() === '' ? null : Number(editTickets),
      actualAvgPrice: editPrice.trim() === '' ? null : Number(editPrice),
      notes: editNotes,
    });
    setEditingPred(null);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50 via-sky-50/70 to-indigo-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              开票前盲测下注账本 · 零事后诸葛亮验证机制
            </h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            严格执行「0 售票开票前锁盘」纪律：每场演出在正式开票前锁定保底/中性/乐观票数与置信度分级，开票后持续追踪在售实销与 v9 偏差自检归因，演出完结后自动结算绝对误差与区间命中率。本地新增与复盘更新实时保存在当前浏览器（可在右上角「数据同步」中导出共享）。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefreshNotice}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            刷新
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            录入待开票演出
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-500">已锁盘盲测场次</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalCount} <span className="text-xs font-normal text-slate-500">场</span>
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            待开票 {summary.pendingCount} · 在售 {summary.onSaleCount} · 已复盘{' '}
            {summary.settledCount}
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-500">置信度分层结构</div>
          <div className="flex items-baseline gap-2.5 text-lg font-bold tabular-nums pt-0.5">
            <span className="text-emerald-700">高 {summary.highConfCount}</span>
            <span className="text-slate-300 text-sm">/</span>
            <span className="text-amber-600">中 {summary.mediumConfCount}</span>
            <span className="text-slate-300 text-sm">/</span>
            <span className="text-rose-600">低 {summary.lowConfCount}</span>
          </div>
          <div className="text-[11px] text-slate-500">高置信重注 · 中置信常规 · 低置信试探</div>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-500">已复盘中位绝对误差</div>
          <div className="text-2xl font-bold text-blue-700 tabular-nums">
            {summary.settledMedianAbsErrorPct}%
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            高置信标的误差：{summary.highConfMedianAbsErrorPct}%
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-500">保底~乐观区间命中率</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">
            {summary.settledBandHitRatePct}%
          </div>
          <div className="text-[11px] text-slate-500">
            实际终售落入「保底 P20 ~ 乐观 P80」即判命中
          </div>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜池内艺人 / 城市 / 演出名..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `全部开票前下注 (${predictions.length})` },
                { id: 'in', label: '核心池内艺人' },
                { id: 'out', label: '池外黑马盲测' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCohortFilter(opt.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer',
                  cohortFilter === opt.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">状态：</span>
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'pending_onsale', label: '待开票' },
                { id: 'on_sale', label: '在售追踪中' },
                { id: 'settled', label: '已完结复盘' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium border transition-colors cursor-pointer',
                  statusFilter === opt.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">置信度：</span>
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'high', label: '高置信' },
                { id: 'medium', label: '中置信' },
                { id: 'low', label: '低置信' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setConfFilter(opt.id)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium border transition-colors cursor-pointer',
                  confFilter === opt.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Prediction Cards List */}
      <div className="space-y-3.5">
        {displayed.length === 0 ? (
          <Card className="p-10 text-center text-xs text-slate-400">
            当前筛选条件下暂无匹配的盲测场次
          </Card>
        ) : (
          displayed.map((p) => {
            const stMeta = STATUS_META[p.status] || STATUS_META.pending_onsale;
            const cfMeta = CONF_META[p.confidenceLevel] || CONF_META.medium;
            const priceDiffPct =
              p.modelFairPrice > 0
                ? Math.round(((p.announcedAvgPrice - p.modelFairPrice) / p.modelFairPrice) * 100)
                : 0;
            const canJumpToArtist = p.inCohort && artistNameSet.has(p.artistName.toLowerCase());
            const achievedPct =
              p.actualTickets !== null && p.predTktBase > 0
                ? Math.round((p.actualTickets / p.predTktBase) * 100)
                : null;

            return (
              <Card key={p.id} className="p-5 space-y-3.5">
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        {p.showTitle}
                      </h3>
                      <Badge className={stMeta.badgeClass}>{stMeta.label}</Badge>
                      <Badge className={cfMeta.badgeClass}>
                        {cfMeta.label} · {p.confidenceScore}分
                      </Badge>
                      {p.genre && (
                        <Badge className="bg-slate-100 text-slate-600 border-slate-200">
                          {p.genre}
                        </Badge>
                      )}
                      {!p.inCohort && (
                        <Badge className="bg-purple-50 text-purple-700 border-purple-200">
                          池外黑马
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>
                        艺人：<strong className="text-slate-800">{p.artistName}</strong>
                      </span>
                      <span>
                        {p.city} · {p.venueName}
                      </span>
                      <span className="tabular-nums">演出日期：{p.showDate}</span>
                      {p.onsaleTime && <span>开票：{p.onsaleTime}</span>}
                      {p.externalActivityId && (
                        <span className="tabular-nums text-slate-400">
                          场次ID #{p.externalActivityId}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canJumpToArtist && (
                      <button
                        type="button"
                        onClick={() => onOpenArtistByName(p.artistName)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        艺人估值卡
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      更新实销 / 复盘
                    </button>
                  </div>
                </div>

                {/* 3-Column Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Col 1: Announced Price vs Model Anchor */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        已公布票价 vs 模型锚
                      </span>
                      <Badge
                        className={
                          priceDiffPct <= -10
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 tabular-nums'
                            : priceDiffPct >= 15
                              ? 'bg-amber-50 text-amber-700 border-amber-200 tabular-nums'
                              : 'bg-blue-50 text-blue-700 border-blue-200 tabular-nums'
                        }
                      >
                        {priceDiffPct >= 0 ? '+' : ''}
                        {priceDiffPct}%
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-600">{p.announcedPriceText}</div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 tabular-nums">
                      <span className="text-slate-500">
                        预估折算均价 <strong className="text-slate-900">¥{p.announcedAvgPrice}</strong>
                      </span>
                      <span className="text-slate-500">
                        模型合理锚 <strong className="text-blue-700">¥{p.modelFairPrice}</strong>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{p.pricingVerdict}</p>
                  </div>

                  {/* Col 2: Pre-Sale Locked Prediction */}
                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-blue-900">开票前锁定预测</span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        锁盘 {p.lockedAt}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between tabular-nums">
                      <div>
                        <span className="text-xl font-bold text-blue-700">{p.predTktBase}</span>
                        <span className="text-xs text-slate-600 ml-1">张（中性）</span>
                      </div>
                      <span className="text-sm font-semibold text-emerald-700">
                        ¥{p.predGmvBaseWan.toFixed(2)} 万
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>保守保底 {p.predTktLow} 张</span>
                      <span>乐观上冲 {p.predTktHigh} 张</span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={cn('h-full rounded-full', cfMeta.barClass)}
                          style={{ width: `${Math.min(100, Math.max(5, p.confidenceScore))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Col 3: Actual Sales & Deviation */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        {p.status === 'on_sale'
                          ? '实销对照 & v9 预测偏差自检'
                          : '实际票房 & 预测偏差'}
                      </span>
                      {p.status === 'settled' && p.hitInBand !== null && (
                        <Badge
                          className={
                            p.hitInBand
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }
                        >
                          {p.hitInBand ? '命中预测区间' : '超出预测区间'}
                        </Badge>
                      )}
                      {p.status === 'on_sale' && p.postSignal && (
                        <Badge
                          className={
                            p.postSignal === 'sellout_imminent'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : p.postSignal === 'needs_boost'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }
                        >
                          {p.postSignal === 'sellout_imminent'
                            ? '先验偏低 · 超预期复盘'
                            : p.postSignal === 'needs_boost'
                              ? '先验偏高 · 偏差自检'
                              : '轨迹吻合 · 符合先验'}
                        </Badge>
                      )}
                    </div>

                    {p.status === 'pending_onsale' || p.actualTickets === null ? (
                      <div className="flex items-center gap-2 py-4 text-xs text-slate-400">
                        <Clock className="h-4 w-4 shrink-0" />
                        尚未开票 · 当前 0 张实销
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between tabular-nums">
                          <div>
                            <span className="text-xl font-bold text-slate-900">
                              {p.actualTickets.toLocaleString()}
                            </span>
                            <span className="text-xs text-slate-500 ml-1">张实销</span>
                          </div>
                          {p.actualGmvWan !== null && (
                            <span className="text-sm font-semibold text-emerald-700">
                              ¥{p.actualGmvWan.toFixed(2)} 万
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500 tabular-nums">
                          <span>实销均价 ¥{p.actualAvgPrice ?? p.announcedAvgPrice}</span>
                          {p.status === 'settled' && p.ticketErrorPct !== null ? (
                            <span
                              className={cn(
                                'font-semibold',
                                Math.abs(p.ticketErrorPct) <= 30
                                  ? 'text-emerald-700'
                                  : 'text-rose-600',
                              )}
                            >
                              偏差 {p.ticketErrorPct >= 0 ? '+' : ''}
                              {p.ticketErrorPct}%
                            </span>
                          ) : achievedPct !== null ? (
                            <span className="text-sky-700 font-medium">
                              已达先验中性 {achievedPct}%
                            </span>
                          ) : null}
                        </div>

                        {p.status === 'settled' && p.settledAt && (
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            复盘时间：{p.settledAt}
                          </div>
                        )}

                        {p.status === 'on_sale' && p.postTktBase !== null && (
                          <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] text-indigo-800 tabular-nums flex items-center gap-1.5">
                            <TrendingUp className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                            <span>
                              v9 修正终盘：<strong>{p.postTktBase}</strong> 张 (区间{' '}
                              {p.postTktLow}~{p.postTktHigh} · 节奏 {p.postPaceRatio}x)
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Footer Rationale Box */}
                <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                  {p.confidenceReason && (
                    <div>
                      <span className="font-semibold text-slate-700">置信度依据：</span>
                      {p.confidenceReason}
                    </div>
                  )}
                  {p.predictionRationale && (
                    <div>
                      <span className="font-semibold text-slate-700">预测逻辑：</span>
                      {p.predictionRationale}
                    </div>
                  )}
                  {p.status === 'on_sale' && p.postAction && (
                    <div className="text-indigo-800 bg-indigo-50/70 rounded-lg px-2.5 py-1.5 border border-indigo-100">
                      <span className="font-semibold">v9 预测偏差自检归因：</span>
                      {p.postAction}
                    </div>
                  )}
                  {p.notes && (
                    <div className="text-slate-500">
                      <span className="font-semibold text-slate-600">复盘备注：</span>
                      {p.notes}
                    </div>
                  )}
                </div>
              </Card>
            );
          })
        )}

        {filtered.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + 40)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            加载更多（还有 {filtered.length - visibleCount} 场）
          </button>
        )}
      </div>

      {/* Create Prediction Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="录入新待开票演出（开票前锁盘）"
        subtitle="若艺人已在 594 位核心观察池中，中性票数留空将自动调用 v9 基准锁盘"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">演出名称 *</label>
              <input
                required
                value={formShowTitle}
                onChange={(e) => setFormShowTitle(e.target.value)}
                placeholder="如：南青乐队 2027 新巡演 上海站"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">艺人 / 乐队名 *</label>
              <input
                required
                value={formArtistName}
                onChange={(e) => setFormArtistName(e.target.value)}
                placeholder="如：南青乐队"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">风格（选填）</label>
              <input
                value={formGenre}
                onChange={(e) => setFormGenre(e.target.value)}
                placeholder="留空自动匹配池内风格"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">演出城市 *</label>
              <input
                required
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                placeholder="如：上海"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">场馆名称</label>
              <input
                value={formVenue}
                onChange={(e) => setFormVenue(e.target.value)}
                placeholder="如：瓦肆 VAS"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">演出日期 *</label>
              <input
                required
                type="date"
                value={formShowDate}
                onChange={(e) => setFormShowDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">开票时间（选填）</label>
              <input
                value={formOnsaleTime}
                onChange={(e) => setFormOnsaleTime(e.target.value)}
                placeholder="如：2027-01-10 12:00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">公布票档说明 *</label>
              <input
                required
                value={formPriceText}
                onChange={(e) => setFormPriceText(e.target.value)}
                placeholder="如：预售¥158 / 全价¥188 / VIP¥268"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">预估折算均价（元）*</label>
              <input
                required
                type="number"
                min={1}
                value={formAvgPrice}
                onChange={(e) => setFormAvgPrice(e.target.value)}
                placeholder="如：175"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                预测中性票数（留空自动算）
              </label>
              <input
                type="number"
                min={10}
                value={formPredBase}
                onChange={(e) => setFormPredBase(e.target.value)}
                placeholder="留空按池内模型自动填充"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">置信度分层</label>
              <select
                value={formConf}
                onChange={(e) => setFormConf(e.target.value as 'auto' | ConfidenceLevel)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              >
                <option value="auto">自动判定（推荐）</option>
                <option value="high">高置信 · 重注</option>
                <option value="medium">中置信 · 常规</option>
                <option value="low">低置信 · 轻注试探</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">备注说明</label>
              <textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="记录开票前核心判断或特殊档期因素..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              锁定开票前预测
            </button>
          </div>
        </form>
      </Modal>

      {/* Update / Settle Modal */}
      <Modal
        open={Boolean(editingPred)}
        onClose={() => setEditingPred(null)}
        title="更新实销进度 / 演出完结复盘"
        subtitle={
          editingPred
            ? `${editingPred.showTitle}（开票前锁盘中性 ${editingPred.predTktBase} 张，区间 ${editingPred.predTktLow}~${editingPred.predTktHigh} 张）`
            : undefined
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">当前状态</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as PredictionStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            >
              <option value="pending_onsale">待开票</option>
              <option value="on_sale">在售追踪中</option>
              <option value="settled">已完结复盘（自动计算误差与命中）</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">实际售票数（张）</label>
              <input
                type="number"
                min={0}
                value={editTickets}
                onChange={(e) => setEditTickets(e.target.value)}
                placeholder="如：420"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">实际均价（元）</label>
              <input
                type="number"
                min={1}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                placeholder="如：185"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">复盘备注</label>
            <textarea
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="记录实销变化原因、多平台联售情况或复盘结论..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingPred(null)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              保存更新
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
