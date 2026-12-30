import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import type { ArtistRequest, MarketBenchmark } from '../types';
import { Badge, Card } from './ui';

interface RequestsTabProps {
  requests: ArtistRequest[];
  benchmarks: MarketBenchmark[];
  prefillArtistName: string;
  onClearPrefill: () => void;
  onSubmitRequest: (input: {
    artistName: string;
    requestGoal: 'investment' | 'signing' | 'both';
    budgetWan: number | null;
    notes: string;
    requesterName: string;
  }) => void;
  onArchiveRequest: (id: string) => void;
  onOpenArtistByName: (artistName: string) => void;
  onRefreshNotice: () => void;
}

const GOAL_LABEL: Record<'investment' | 'signing' | 'both', string> = {
  investment: '演出投资与定价评估',
  signing: 'A&R 签约成长评估',
  both: '投资 + 签约综合评估',
};

export function RequestsTab({
  requests,
  benchmarks,
  prefillArtistName,
  onClearPrefill,
  onSubmitRequest,
  onArchiveRequest,
  onOpenArtistByName,
  onRefreshNotice,
}: RequestsTabProps) {
  const [artistName, setArtistName] = useState(prefillArtistName);
  const [requestGoal, setRequestGoal] = useState<'investment' | 'signing' | 'both'>('both');
  const [budgetWan, setBudgetWan] = useState('');
  const [requesterName, setRequesterName] = useState(() => localStorage.getItem('lhd_requester_name') || '');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (prefillArtistName) {
      setArtistName(prefillArtistName);
      onClearPrefill();
    }
  }, [prefillArtistName, onClearPrefill]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artistName.trim()) return;
    if (requesterName.trim()) {
      localStorage.setItem('lhd_requester_name', requesterName.trim());
    }
    onSubmitRequest({
      artistName: artistName.trim(),
      requestGoal,
      budgetWan: budgetWan.trim() ? Number(budgetWan) : null,
      notes: notes.trim(),
      requesterName: requesterName.trim() || '团队成员',
    });
    setArtistName('');
    setBudgetWan('');
    setNotes('');
  };

  return (
    <div className="space-y-4">
      {/* Upper 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Submit New Artist Form */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-4.5 w-4.5 text-blue-600" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">添加新艺人入池</h3>
              <p className="text-xs text-slate-500">
                若核心观察池暂未收录目标艺人，可在此登记补采需求
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">艺人 / 乐队名称 *</label>
              <input
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="输入需评估的艺人或乐队名称..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">评估目标</label>
              <select
                value={requestGoal}
                onChange={(e) =>
                  setRequestGoal(e.target.value as 'investment' | 'signing' | 'both')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="both">投资 + 签约综合评估</option>
                <option value="investment">演出投资与定价评估</option>
                <option value="signing">A&amp;R 签约成长评估</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  单场预算参考（万元，选填）
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={budgetWan}
                  onChange={(e) => setBudgetWan(e.target.value)}
                  placeholder="如：8.5"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">提交人（选填）</label>
                <input
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="如：你的姓名"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">补充备注（选填）</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="可填写意向巡演城市、档期计划、厂牌背景等..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-medium text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer"
            >
              提交至待评估队列
            </button>
          </form>
        </Card>

        {/* Right: Team Evaluation Queue */}
        <Card className="lg:col-span-7 p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4.5 w-4.5 text-indigo-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  团队已提交的评估队列（{requests.length}）
                </h3>
                <p className="text-xs text-slate-500">
                  本地新增记录可在右上角「数据同步」导出并与团队合并
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefreshNotice}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              刷新
            </button>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {requests.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                暂无待评估记录
              </div>
            ) : (
              requests.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-sm text-slate-900">{r.artistName}</span>
                      <Badge className="bg-blue-50 text-blue-700 border-blue-200">
                        {GOAL_LABEL[r.requestGoal] || r.requestGoal}
                      </Badge>
                      {r.budgetWan !== null && (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200 tabular-nums">
                          预算 ¥{r.budgetWan} 万/场
                        </Badge>
                      )}
                      {r.inPool ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          已入库 · 可查询
                        </Badge>
                      ) : r.status === 'archived' ? (
                        <Badge className="bg-slate-100 text-slate-500 border-slate-200">
                          已归档
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                          <Clock className="h-3 w-3" />
                          待后台补采入库
                        </Badge>
                      )}
                    </div>
                    {r.notes && <p className="text-xs text-slate-600">{r.notes}</p>}
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      提交人：{r.requesterName} · {r.createdAt.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {r.inPool ? (
                      <button
                        type="button"
                        onClick={() => onOpenArtistByName(r.artistName)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
                      >
                        查看评估报告
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    ) : r.status !== 'archived' ? (
                      <button
                        type="button"
                        onClick={() => onArchiveRequest(r.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        归档
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Lower Full-Width Card: National Livehouse Market Pricing Anchors */}
      <Card className="p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4.5 w-4.5 text-blue-600" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              2025–2026 全国 Livehouse 市场合理票价锚（实测 9,689 场纯专场）
            </h3>
            <p className="text-xs text-slate-500">
              按单场售票规模划分的全国实销票价分位与单场流水基准，供新艺人定档与报价参考
            </p>
          </div>
        </div>

        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500">
                <th className="py-2.5 pl-3 pr-2 font-medium">单场售票规模档位</th>
                <th className="py-2.5 px-2 font-medium text-right">实测场次</th>
                <th className="py-2.5 px-2 font-medium text-right">主流票价带 (P25~P75)</th>
                <th className="py-2.5 px-2 font-medium text-right">市场中位均价</th>
                <th className="py-2.5 px-2 font-medium text-right">单场中位流水 (GMV)</th>
                <th className="py-2.5 pl-2 pr-3 font-medium text-right">头部 25% 流水</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {benchmarks.map((b) => (
                <tr key={b.tierLabel} className="hover:bg-slate-50/80">
                  <td className="py-3 pl-3 pr-2 font-semibold text-slate-900">{b.tierLabel}</td>
                  <td className="py-3 px-2 text-right text-slate-600">
                    {b.showCount.toLocaleString()} 场
                  </td>
                  <td className="py-3 px-2 text-right text-slate-700">
                    ¥{b.priceP25} ~ ¥{b.priceP75}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className="inline-flex rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-semibold text-blue-700">
                      ¥{b.priceMed}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right font-medium text-slate-800">
                    ¥{b.gmvMedWan.toFixed(2)} 万
                  </td>
                  <td className="py-3 pl-2 pr-3 text-right font-bold text-emerald-700">
                    ¥{b.gmvP75Wan.toFixed(2)} 万
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
