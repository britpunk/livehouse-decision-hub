import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Calculator,
  Calendar,
  CheckCircle2,
  Flame,
  Info,
  MapPin,
  Radio,
  Sparkles,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { Artist } from '../types';
import { Badge, Card, TOUR_STAGE_META, cn } from './ui';

interface InvestmentTabProps {
  artist: Artist;
}

type BoxOfficeSort = 'lastDate' | 'tickets' | 'city';

export function InvestmentTab({ artist }: InvestmentTabProps) {
  const defaultCost = useMemo(
    () => Math.max(0.5, Math.round(artist.gmvBaseWan * 0.65 * 2) / 2),
    [artist.gmvBaseWan],
  );
  const [costWan, setCostWan] = useState<number>(defaultCost);
  const [sortMode, setSortMode] = useState<BoxOfficeSort>('lastDate');
  const [showAllShows, setShowAllShows] = useState(false);

  useEffect(() => {
    setCostWan(defaultCost);
    setShowAllShows(false);
  }, [artist.id, defaultCost]);

  const maxCost = Math.max(10, Math.ceil(artist.gmvHighWan * 1.15));
  const profitLow = Number((artist.gmvLowWan - costWan).toFixed(2));
  const profitBase = Number((artist.gmvBaseWan - costWan).toFixed(2));
  const profitHigh = Number((artist.gmvHighWan - costWan).toFixed(2));

  const verdict =
    artist.gmvLowWan >= costWan
      ? 'safe'
      : artist.gmvBaseWan >= costWan
        ? 'warn'
        : 'danger';

  const isArenaGraduated = artist.tourStage === 'arena_graduated';
  const stageMeta = TOUR_STAGE_META[artist.tourStage];

  // Adaptive Demand Bar scaling
  const maxScale = Math.max(500, Math.ceil((artist.predTktHigh * 1.2) / 100) * 100);
  const lowPct = Math.min(100, Math.max(0, (artist.predTktLow / maxScale) * 100));
  const basePct = Math.min(100, Math.max(0, (artist.predTktBase / maxScale) * 100));
  const highPct = Math.min(100, Math.max(lowPct + 1, (artist.predTktHigh / maxScale) * 100));

  // City box office stats & sorting
  const shows = artist.cityBoxOffice || [];
  const onSaleShowsCount = shows.filter((s) => s.salesStatus === 'on_sale').length;
  const finishedShowsCount = shows.length - onSaleShowsCount;
  const multiPlatformCount = shows.filter((s) => s.multiPlatform).length;
  const uniqueCities = new Set(shows.map((s) => s.city)).size;
  const totalTicketsAll = shows.reduce((sum, s) => sum + (s.totalTickets || s.maxTickets || 0), 0);
  const maxShowTickets = Math.max(1, ...shows.map((s) => s.maxTickets || s.totalTickets || 0));

  const sortedShows = useMemo(() => {
    const list = [...shows];
    if (sortMode === 'tickets') {
      list.sort((a, b) => (b.maxTickets || 0) - (a.maxTickets || 0));
    } else if (sortMode === 'city') {
      const cityMax = new Map<string, number>();
      for (const s of list) {
        cityMax.set(s.city, Math.max(cityMax.get(s.city) || 0, s.maxTickets || 0));
      }
      list.sort((a, b) => {
        const diff = (cityMax.get(b.city) || 0) - (cityMax.get(a.city) || 0);
        if (diff !== 0) return diff;
        if (a.city !== b.city) return a.city.localeCompare(b.city, 'zh-CN');
        return (b.lastDate || '').localeCompare(a.lastDate || '');
      });
    } else {
      list.sort((a, b) => (b.lastDate || '').localeCompare(a.lastDate || ''));
    }
    return list;
  }, [shows, sortMode]);

  const visibleShows = showAllShows ? sortedShows : sortedShows.slice(0, 14);

  const priceDiagTone = artist.priceDiagnosis?.includes('提价空间')
    ? 'text-emerald-700'
    : artist.priceDiagnosis?.includes('溢价') || artist.priceDiagnosis?.includes('偏高')
      ? 'text-amber-700'
      : 'text-slate-600';

  const renderStageBanner = () => {
    if (artist.tourStage === 'arena_graduated') {
      return (
        <div className="rounded-2xl border-2 border-red-300 bg-red-50/90 p-4 flex flex-col sm:flex-row sm:items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-red-900">
                已脱离 Livehouse 巡演体系（疑似升级体育馆 / 大剧院级）
              </span>
              <Badge className="bg-red-600 text-white border-red-600">Livehouse 模型不适用</Badge>
            </div>
            <p className="text-xs text-red-800 leading-relaxed">{artist.stageAlert}</p>
          </div>
        </div>
      );
    }
    if (artist.tourStage === 'underground_idol') {
      return (
        <div className="rounded-2xl border-2 border-pink-300 bg-pink-50/90 p-4 flex flex-col sm:flex-row sm:items-start gap-3">
          <Info className="h-5 w-5 text-pink-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-pink-900">
                地下偶像 / 单城驻场公演品类（非传统巡演模式）
              </span>
              <Badge className="bg-pink-600 text-white border-pink-600">已移出常规 A&amp;R 签约榜</Badge>
            </div>
            <p className="text-xs text-pink-800 leading-relaxed">{artist.stageAlert}</p>
          </div>
        </div>
      );
    }
    if (artist.tourStage === 'stale_inactive') {
      return (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 flex items-start gap-3">
          <AlertTriangle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-sm text-amber-900">
              数据保鲜预警 · 久未在秀动开本人专场
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">{artist.stageAlert}</p>
          </div>
        </div>
      );
    }
    if (artist.tourStage === 'arena_borderline') {
      return (
        <div className="rounded-2xl border border-purple-200 bg-purple-50/80 p-3.5 flex items-start gap-3">
          <Sparkles className="h-4.5 w-4.5 text-purple-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-sm text-purple-900">
              头部千人旗舰厅 · 临近体育馆升级窗口
            </div>
            <p className="text-xs text-purple-800 leading-relaxed">{artist.stageAlert}</p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {renderStageBanner()}

      {/* Upper 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Artist Valuation & Demand Card */}
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{artist.artistName}</h2>
              <Badge className="bg-slate-100 text-slate-700 border-slate-200">
                {artist.genre}
              </Badge>
              {stageMeta && <Badge className={stageMeta.className}>{stageMeta.label}</Badge>}
              {!isArenaGraduated && artist.recommendVenue && (
                <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200">
                  {artist.recommendVenue}
                </Badge>
              )}
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              数据更新：{artist.dataDate}
            </span>
          </div>

          {/* Meta Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 border-y border-slate-100 py-2.5">
            {onSaleShowsCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-sky-700">
                <Radio className="h-3.5 w-3.5" />
                当前在售/待演 {onSaleShowsCount} 场
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                最后售票 {artist.lastSoloDate || '—'}（{artist.monthsSinceLastSolo} 个月前）
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Ticket className="h-3.5 w-3.5 text-slate-400" />
              近 2 年本人专场 <strong className="text-slate-800">{artist.ownSoloShows2y}</strong> 场
            </span>
            <span className="inline-flex items-center gap-1">
              <Award className="h-3.5 w-3.5 text-slate-400" />
              6 年秀动单场峰值{' '}
              <strong className="text-slate-800 tabular-nums">
                {artist.peak6yrTickets.toLocaleString()}
              </strong>{' '}
              张
            </span>
            <span className="inline-flex items-center gap-1">
              <BarChart3 className="h-3.5 w-3.5 text-slate-400" />
              近 3 月线上日播{' '}
              <strong className="text-slate-800 tabular-nums">
                {(artist.nePlay90d / 1e4).toFixed(1)}
              </strong>{' '}
              万
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              死忠超级粉{' '}
              <strong className="text-slate-800 tabular-nums">
                {artist.superFans.toLocaleString()}
              </strong>{' '}
              人
            </span>
          </div>

          {/* 3 KPI Sub-Cards */}
          <div
            className={cn(
              'grid grid-cols-1 sm:grid-cols-3 gap-3',
              isArenaGraduated && 'opacity-65',
            )}
          >
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-1">
              <div className="text-xs font-medium text-slate-500">
                {isArenaGraduated ? '历史 Livehouse 参考票数' : '单场保底 / 中性 / 乐观'}
              </div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                <span className="text-slate-500 font-semibold text-base">{artist.predTktLow}</span>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-blue-700">{artist.predTktBase}</span>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-indigo-600 font-semibold text-base">
                  {artist.predTktHigh}
                </span>{' '}
                <span className="text-xs font-normal text-slate-500">张</span>
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                过300/500/1000把握：{Math.round(artist.prob300 * 100)}% /{' '}
                {Math.round(artist.prob500 * 100)}% / {Math.round(artist.prob1000 * 100)}%
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1">
              <div className="text-xs font-medium text-slate-500">
                {isArenaGraduated ? '历史 Livehouse 参考票价' : '建议合理票价区间'}
              </div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                ¥{artist.priceLow} ~ ¥{artist.priceHigh}
              </div>
              <div className={cn('text-[11px] leading-snug line-clamp-2', priceDiagTone)} title={artist.priceDiagnosis}>
                {artist.priceDiagnosis}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5 space-y-1">
              <div className="text-xs font-medium text-slate-500">
                {isArenaGraduated ? '历史 Livehouse 参考流水' : '单场预期流水 (GMV)'}
              </div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums">
                中性 ¥{artist.gmvBaseWan.toFixed(2)} 万
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                保底 ¥{artist.gmvLowWan.toFixed(2)}万 ~ 乐观 ¥{artist.gmvHighWan.toFixed(2)}万
              </div>
            </div>
          </div>

          {/* Adaptive Demand Range Visual Bar */}
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">v9 自适应需求预期带</span>
              <span className="font-medium text-blue-700 tabular-nums">
                合理均价 ¥{artist.fairPrice}
              </span>
            </div>

            <div className="relative h-4 w-full rounded-full bg-slate-200/80 overflow-visible">
              <div
                className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-blue-300 via-blue-600 to-indigo-400"
                style={{
                  left: `${lowPct}%`,
                  width: `${Math.max(2, highPct - lowPct)}%`,
                }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-5 w-5 rounded-full bg-blue-600 border-2 border-white shadow-md"
                style={{ left: `${basePct}%` }}
                title={`中性预期 ${artist.predTktBase} 张`}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
              <span>0 张</span>
              <span>保底 {artist.predTktLow} 张</span>
              <span className="font-bold text-blue-700">中性 {artist.predTktBase} 张</span>
              <span>乐观 {artist.predTktHigh} 张</span>
              <span>{maxScale} 张</span>
            </div>
          </div>

          {/* Model Investment Recommendation Box */}
          <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              模型演出投资建议
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{artist.investmentSummary}</p>
            {artist.top3Cities && (
              <div className="text-xs text-slate-600 pt-1 border-t border-blue-100/80 flex items-center gap-1.5 flex-wrap">
                <MapPin className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span className="font-medium text-slate-700">粉丝最集中巡演城市 Top 3：</span>
                <span>{artist.top3Cities}</span>
              </div>
            )}
          </div>
        </Card>

        {/* Right: Single-Show P&L Calculator + A&R Momentum */}
        <div className="lg:col-span-5 space-y-4">
          {/* P&L Calculator */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">单场演出投资盈亏试算器</h3>
              </div>
              <span className="text-xs font-bold text-blue-700 tabular-nums bg-blue-50 px-2 py-0.5 rounded-md">
                ¥{costWan.toFixed(1)} 万 / 场
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>单场总成本（场租 + 制作 + 艺人保底）</span>
                <span className="tabular-nums">0.5 ~ {maxCost} 万</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={maxCost}
                step={0.5}
                value={costWan}
                onChange={(e) => setCostWan(Number(e.target.value))}
                className="w-full app-slider"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: '保守保底 (P20)', val: profitLow },
                { label: '中性预期 (P50)', val: profitBase },
                { label: '乐观上限 (P80)', val: profitHigh },
              ].map((item) => {
                const pos = item.val >= 0;
                return (
                  <div
                    key={item.label}
                    className={cn(
                      'rounded-xl border p-2.5 text-center',
                      pos
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-red-200 bg-red-50/60',
                    )}
                  >
                    <div className="text-[11px] text-slate-500">{item.label}</div>
                    <div
                      className={cn(
                        'mt-1 text-sm font-bold tabular-nums',
                        pos ? 'text-emerald-700' : 'text-red-700',
                      )}
                    >
                      {pos ? '+' : ''}¥{item.val.toFixed(2)}万
                    </div>
                  </div>
                );
              })}
            </div>

            {verdict === 'safe' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2 leading-relaxed">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>稳健可投：</strong>即使按保守保底（78.4% 实测托底率）也能覆盖 ¥
                  {costWan.toFixed(1)} 万成本，安全垫充足。
                </span>
              </div>
            )}
            {verdict === 'warn' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 flex items-start gap-2 leading-relaxed">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>中性可盈、需控保底：</strong>中性预期可赚 ¥{profitBase.toFixed(2)}{' '}
                  万，但低于保底线；建议把单场固定成本压到 ¥{artist.gmvLowWan.toFixed(1)}{' '}
                  万以内或改「低保底 + 分成」。
                </span>
              </div>
            )}
            {verdict === 'danger' && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2 leading-relaxed">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>成本偏高、谨慎投资：</strong>单场总成本 ¥{costWan.toFixed(1)}{' '}
                  万已高于中性流水预期（¥{artist.gmvBaseWan.toFixed(2)}{' '}
                  万），仅建议精选一线主场或降低保底。
                </span>
              </div>
            )}
          </Card>

          {/* A&R Signing Momentum Card */}
          <Card className="p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-purple-600" />
                <h3 className="text-sm font-semibold text-slate-900">A&amp;R 签约成长势头评估</h3>
              </div>

              {artist.inArPool ? (
                <Badge className="bg-purple-600 text-white border-purple-600 tabular-nums">
                  势头分 {artist.arSigningScore.toFixed(1)} · #{artist.arRank}
                </Badge>
              ) : artist.tourStage === 'underground_idol' ? (
                <Badge className="bg-pink-50 text-pink-700 border-pink-200">地下偶像品类</Badge>
              ) : artist.tourStage === 'arena_graduated' ? (
                <Badge className="bg-red-50 text-red-700 border-red-200">已升级体育馆级</Badge>
              ) : artist.ownSoloShows2y === 0 ? (
                <Badge className="bg-amber-50 text-amber-700 border-amber-200">近2年无本人专场</Badge>
              ) : (
                <Badge className="bg-slate-100 text-slate-600 border-slate-200">
                  成熟梯队（非早期池）
                </Badge>
              )}
            </div>

            {artist.inArPool && (
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-2.5 text-center">
                  <div className="text-[11px] text-slate-500">涨票≥20%把握</div>
                  <div className="mt-1 text-base font-bold text-purple-700 tabular-nums">
                    {Math.round(artist.arGrowProb * 100)}%
                  </div>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5 text-center">
                  <div className="text-[11px] text-slate-500">跨档跃升把握</div>
                  <div className="mt-1 text-base font-bold text-indigo-700 tabular-nums">
                    {Math.round(artist.arBreakoutProb * 100)}%
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-2.5 text-center">
                  <div className="text-[11px] text-slate-500">预期成长倍率</div>
                  <div className="mt-1 text-base font-bold text-emerald-700 tabular-nums">
                    {artist.expGrowthMultiple.toFixed(2)}x
                  </div>
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
              {artist.signingSummary}
            </div>
          </Card>
        </div>
      </div>

      {/* Lower 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Per-Show City Box Office Table */}
        <Card className="lg:col-span-7 p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  各城市单场票房明细（秀动本人专场 · 不合并同城）
                </h3>
                {onSaleShowsCount > 0 && (
                  <Badge className="bg-sky-50 text-sky-700 border-sky-200">
                    在售/待演 {onSaleShowsCount}
                  </Badge>
                )}
                {multiPlatformCount > 0 && (
                  <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                    多平台联售 {multiPlatformCount}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                共覆盖 {uniqueCities} 座城市 · 独立列出 {shows.length} 场（已完结{' '}
                {finishedShowsCount} 场 / 在售待演 {onSaleShowsCount} 场）· 累计{' '}
                {totalTicketsAll.toLocaleString()} 张
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 self-start">
              {(
                [
                  { id: 'lastDate', label: '按时间最新' },
                  { id: 'tickets', label: '按票房最高' },
                  { id: 'city', label: '按城市对比' },
                ] as { id: BoxOfficeSort; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortMode(opt.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                    sortMode === opt.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {shows.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              暂无秀动本人专场历史售票记录
            </div>
          ) : (
            <>
              <div className="overflow-x-auto -mx-5 px-5">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2 font-medium whitespace-nowrap">城市 / 状态</th>
                      <th className="py-2 px-2 font-medium">专场名称</th>
                      <th className="py-2 px-2 font-medium whitespace-nowrap">单场售票</th>
                      <th className="py-2 px-2 font-medium text-right whitespace-nowrap">均价</th>
                      <th className="py-2 px-2 font-medium text-right whitespace-nowrap">流水</th>
                      <th className="py-2 pl-2 font-medium text-right whitespace-nowrap">
                        演出 / 售票时间
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleShows.map((s, idx) => {
                      const tkt = s.maxTickets || s.totalTickets || 0;
                      const barPct = Math.max(4, Math.round((tkt / maxShowTickets) * 100));
                      return (
                        <tr key={`${s.activityId}-${idx}`} className="hover:bg-slate-50/80">
                          <td className="py-2.5 pr-2 whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-semibold text-slate-800">{s.city}</span>
                              {s.salesStatus === 'on_sale' ? (
                                <Badge className="bg-sky-50 text-sky-700 border-sky-200 text-[10px] px-1.5 py-0">
                                  在售/待演
                                </Badge>
                              ) : s.periodTag === '21-24' ? (
                                <Badge className="bg-slate-100 text-slate-500 border-slate-200 text-[10px] px-1.5 py-0">
                                  21-24
                                </Badge>
                              ) : (
                                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] px-1.5 py-0">
                                  已完结
                                </Badge>
                              )}
                              {s.multiPlatform && (
                                <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] px-1.5 py-0">
                                  多平台联售
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 max-w-[180px] sm:max-w-[220px]">
                            <div className="truncate text-slate-700" title={s.title}>
                              {s.title}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 tabular-nums w-11 text-right">
                                {tkt.toLocaleString()}
                              </span>
                              <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={cn(
                                    'h-full rounded-full',
                                    s.salesStatus === 'on_sale' ? 'bg-sky-500' : 'bg-blue-500',
                                  )}
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-slate-600 whitespace-nowrap">
                            ¥{s.avgPrice}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums font-medium text-emerald-700 whitespace-nowrap">
                            ¥{s.totalGmvWan.toFixed(2)}万
                          </td>
                          <td className="py-2.5 pl-2 text-right tabular-nums text-slate-500 whitespace-nowrap">
                            {s.showDate || s.lastDate}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {sortedShows.length > 14 && (
                <button
                  type="button"
                  onClick={() => setShowAllShows((v) => !v)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  {showAllShows
                    ? '收起部分场次'
                    : `展开全部 ${sortedShows.length} 场明细（还有 ${sortedShows.length - 14} 场）`}
                </button>
              )}
            </>
          )}
        </Card>

        {/* Right: Tour City Recommendations + Streaming Top-8 Listener Cities */}
        <div className="lg:col-span-5 space-y-4">
          {/* Tour City Plan */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  巡演选城建议（线上听众占比/TGI × 历史实销）
                </h3>
              </div>
              <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200">
                {artist.cityListeners?.length > 0 ? '双源交叉推荐' : '基于票务实销'}
              </Badge>
            </div>

            {(!artist.tourCityPlan || artist.tourCityPlan.length === 0) ? (
              <div className="py-6 text-center text-xs text-slate-400">暂无巡演选城推荐数据</div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {artist.tourCityPlan.map((item) => {
                  const tierStyle =
                    item.tier === 'anchor'
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : item.tier === 'high_affinity'
                        ? 'border-purple-200 bg-purple-50/40'
                        : 'border-blue-200 bg-blue-50/40';
                  const tierBadge =
                    item.tier === 'anchor'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : item.tier === 'high_affinity'
                        ? 'bg-purple-100 text-purple-800 border-purple-200'
                        : 'bg-blue-100 text-blue-800 border-blue-200';
                  return (
                    <div key={item.city} className={cn('rounded-xl border p-3 space-y-1.5', tierStyle)}>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900">{item.city}</span>
                          <Badge className={tierBadge}>{item.tierLabel}</Badge>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                          {item.listenerSharePct > 0 && (
                            <span className="text-slate-600">听众 {item.listenerSharePct}%</span>
                          )}
                          {item.tgi > 0 && (
                            <Badge
                              className={
                                item.tgi >= 1.35
                                  ? 'bg-purple-100 text-purple-700 border-purple-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }
                            >
                              TGI {item.tgi}
                            </Badge>
                          )}
                          {item.histAvgTickets > 0 && (
                            <span className="font-semibold text-slate-800">
                              均 {item.histAvgTickets}张
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.reason}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Streaming Top-8 Listener Cities & TGI */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-purple-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                线上流媒体 Top-8 听众城市分布与偏好度（TGI）
              </h3>
            </div>

            {(!artist.cityListeners || artist.cityListeners.length === 0) ? (
              <div className="py-6 text-center text-xs text-slate-400">
                暂无线主流媒体城市听众分布数据
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {artist.cityListeners.slice(0, 8).map((c) => (
                  <div
                    key={c.city}
                    className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-400 tabular-nums w-4">
                        #{c.rank}
                      </span>
                      <span className="font-medium text-slate-800 truncate">{c.city}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <span className="text-slate-600">{c.sharePct}%</span>
                      <Badge
                        className={
                          c.tgi >= 1.5
                            ? 'bg-purple-100 text-purple-700 border-purple-200 text-[10px]'
                            : c.tgi >= 1.15
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-200 text-[10px]'
                              : 'bg-slate-100 text-slate-600 border-slate-200 text-[10px]'
                        }
                      >
                        TGI {c.tgi}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
