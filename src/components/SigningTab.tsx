import { useMemo, useState } from 'react';
import { ArrowUpRight, Flame, Search, Sparkles, TrendingUp } from 'lucide-react';
import type { Artist } from '../types';
import { Badge, Card, cn } from './ui';

interface SigningTabProps {
  artists: Artist[];
  onOpenArtist: (artist: Artist) => void;
}

const GENRE_FILTERS = [
  { id: 'all', label: '全部风格' },
  { id: 'HipHop', label: 'HipHop' },
  { id: '独立', label: '独立' },
  { id: '摇滚', label: '摇滚' },
  { id: '流行', label: '流行' },
  { id: '民谣', label: '民谣' },
  { id: '朋克/金属', label: '朋克/金属' },
];

export function SigningTab({ artists, onOpenArtist }: SigningTabProps) {
  const [genre, setGenre] = useState('all');
  const [activeOnly, setActiveOnly] = useState(true);
  const [query, setQuery] = useState('');
  const [minScore, setMinScore] = useState(48);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artists
      .filter((a) => {
        if (!a.inArPool) return false;
        if (a.arSigningScore < minScore) return false;
        if (activeOnly && a.monthsSinceLastSolo > 12) return false;
        if (genre !== 'all') {
          if (genre === '朋克/金属') {
            if (a.genre !== '朋克' && a.genre !== '金属') return false;
          } else if (a.genre !== genre) {
            return false;
          }
        }
        if (q) {
          const hay = `${a.artistName} ${a.genre} ${a.top3Cities} ${a.arReason}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.arRank && b.arRank) return a.arRank - b.arRank;
        return b.arSigningScore - a.arSigningScore;
      });
  }, [artists, genre, activeOnly, query, minScore]);

  return (
    <div className="space-y-4">
      {/* Hero Gradient Banner */}
      <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-purple-50 to-blue-50 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-600" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              A&amp;R 签约成长雷达 · 千人前潜力艺人盲筛池
            </h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            聚焦历史纯专场 40–680 张的「千人前成长池」，剔除已升级体育馆级与地下偶像驻场品类；经连续 4 季度滚动样本外盲测（534 个艺人-季度），综合票务动量、线上播放增势、死忠粉密度与城市溢价能力输出签约势头分。
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 shrink-0">
          <div className="rounded-xl bg-white/95 border border-purple-100 px-4 py-3 shadow-xs">
            <div className="text-[11px] text-slate-500">全池盲筛增益</div>
            <div className="text-xl font-bold text-purple-700 tabular-nums mt-0.5">3.61x</div>
            <div className="text-[11px] text-slate-400">Top20 命中 50% vs 13.9%</div>
          </div>
          <div className="rounded-xl bg-white/95 border border-indigo-100 px-4 py-3 shadow-xs">
            <div className="text-[11px] text-slate-500">Top-20 真实成长</div>
            <div className="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">1.37x</div>
            <div className="text-[11px] text-slate-400">同期完结大盘 0.97x</div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {GENRE_FILTERS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGenre(g.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer',
                  genre === g.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100',
                )}
              >
                {g.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveOnly((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer',
              activeOnly
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {activeOnly ? '仅看近12月活跃在演' : '含12-16月未演艺人'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="筛艺人名或城市..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap tabular-nums">
              势头分 ≥ <strong className="text-purple-700">{minScore}</strong>
            </span>
            <input
              type="range"
              min={25}
              max={72}
              step={1}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-36 app-slider"
            />
            <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
              共 <strong className="text-slate-900">{filtered.length}</strong> 位
            </span>
          </div>
        </div>
      </Card>

      {/* Ranked Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500">
                <th className="py-3 pl-4 pr-2 font-medium whitespace-nowrap">排名</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">艺人</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">风格</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">最近售票</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">势头分</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">历史均票 → 预估</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">涨≥20%把握</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">跨档跃升</th>
                <th className="py-3 px-2 font-medium whitespace-nowrap">建议票价</th>
                <th className="py-3 px-2 font-medium text-right whitespace-nowrap">死忠超级粉</th>
                <th className="py-3 pl-2 pr-4 font-medium min-w-[200px]">签约看点与风控提示</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    当前筛选条件下暂无符合要求的签约池艺人，可调低势头分阈值或放宽风格筛选。
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
                  const growPct = Math.round(a.arGrowProb * 100);
                  const breakoutPct = Math.round(a.arBreakoutProb * 100);
                  return (
                    <tr key={a.id} className="hover:bg-blue-50/35 transition-colors">
                      <td className="py-3 pl-4 pr-2 font-bold text-slate-500 tabular-nums whitespace-nowrap">
                        #{a.arRank}
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenArtist(a)}
                          className="inline-flex items-center gap-0.5 font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                        >
                          {a.artistName}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <Badge className="bg-slate-100 text-slate-600 border-slate-200">
                          {a.genre}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap tabular-nums text-slate-600">
                        {a.lastSoloDate ? a.lastSoloDate.slice(0, 7) : '—'}
                        <span className="text-slate-400 ml-1">({a.monthsSinceLastSolo}月前)</span>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-bold text-purple-700 tabular-nums">
                          <Flame className="h-3.5 w-3.5 text-purple-500" />
                          {a.arSigningScore.toFixed(1)}
                        </span>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap tabular-nums">
                        <span className="text-slate-500">{a.histSoloAvg}</span>
                        <span className="text-slate-400 mx-1">→</span>
                        <strong className="text-slate-900">{a.predTktBase}</strong> 张
                        <span className="ml-1 text-emerald-700 font-medium">
                          ({a.expGrowthMultiple.toFixed(2)}x)
                        </span>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <Badge
                          className={
                            growPct >= 65
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 tabular-nums'
                              : 'bg-amber-50 text-amber-700 border-amber-200 tabular-nums'
                          }
                        >
                          {growPct}%
                        </Badge>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <Badge
                          className={
                            breakoutPct >= 60
                              ? 'bg-purple-50 text-purple-700 border-purple-200 tabular-nums'
                              : 'bg-blue-50 text-blue-700 border-blue-200 tabular-nums'
                          }
                        >
                          {breakoutPct}%
                        </Badge>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap tabular-nums text-slate-700">
                        ¥{a.priceLow}~¥{a.priceHigh}
                      </td>
                      <td className="py-3 px-2 text-right whitespace-nowrap tabular-nums text-slate-700 font-medium">
                        {a.superFans.toLocaleString()}
                      </td>
                      <td className="py-3 pl-2 pr-4 text-slate-600 leading-relaxed">
                        {a.arReason}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
