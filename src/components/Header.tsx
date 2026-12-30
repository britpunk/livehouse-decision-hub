import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardList,
  Compass,
  Database,
  LogOut,
  Music2,
  Plus,
  Search,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import type { Artist, Summary } from '../types';
import { Badge, TOUR_STAGE_META, cn } from './ui';

export type MainTab = 'investment' | 'signing' | 'predictions' | 'requests';

export const QUICK_LOOKUP_ARTISTS = [
  '南青乐队',
  '吴琳珂Moske',
  '当代电影大师',
  '花墙FancyWall',
  'A公馆',
  '犬儒',
  '丢火车乐队',
  '灯诱LampLure',
  '黑屋乐队',
  'Top Barry',
  '王齐铭',
  '郑润泽',
  '白浩贤BlueC',
];

interface HeaderProps {
  summary: Summary;
  artists: Artist[];
  selectedArtist: Artist | null;
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onSelectArtist: (artist: Artist) => void;
  onJumpToAddArtist: (prefillName: string) => void;
  onOpenDataSync: () => void;
  onLock: () => void;
}

export function Header({
  summary,
  artists,
  selectedArtist,
  activeTab,
  onSelectTab,
  onSelectArtist,
  onJumpToAddArtist,
  onOpenDataSync,
  onLock,
}: HeaderProps) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return artists.slice(0, 15);
    }
    const exact: Artist[] = [];
    const prefix: Artist[] = [];
    const partial: Artist[] = [];

    for (const a of artists) {
      const name = a.artistName.toLowerCase();
      const genre = (a.genre || '').toLowerCase();
      const cities = (a.top3Cities || '').toLowerCase();
      if (name === q) {
        exact.push(a);
      } else if (name.startsWith(q)) {
        prefix.push(a);
      } else if (name.includes(q) || genre.includes(q) || cities.includes(q)) {
        partial.push(a);
      }
    }
    return [...exact, ...prefix, ...partial].slice(0, 15);
  }, [artists, query]);

  const artistMapByName = useMemo(() => {
    const m = new Map<string, Artist>();
    for (const a of artists) {
      m.set(a.artistName.toLowerCase(), a);
    }
    return m;
  }, [artists]);

  const handleQuickPick = (name: string) => {
    const found =
      artistMapByName.get(name.toLowerCase()) ||
      artists.find((a) => a.artistName.toLowerCase().includes(name.toLowerCase()));
    if (found) {
      onSelectArtist(found);
      onSelectTab('investment');
    }
  };

  const tabs: { id: MainTab; label: string; icon: typeof Compass }[] = [
    { id: 'investment', label: '演出投资与合理票价', icon: Compass },
    { id: 'signing', label: 'A&R 签约成长雷达', icon: TrendingUp },
    { id: 'predictions', label: '开票前盲测下注', icon: Target },
    { id: 'requests', label: '添加新艺人 & 市场锚', icon: ClipboardList },
  ];

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-[0_1px_6px_rgba(0,0,0,0.03)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-3 space-y-3">
        {/* Top Brand Row */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <Music2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                Livehouse 演出投资与 A&amp;R 签约决策助手
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                云端覆盖 <span className="font-semibold text-slate-700">{summary.totalArtists}</span> 位艺人（活跃在演{' '}
                {summary.activeLivehouseArtists} · 千人前签约池 {summary.arPoolArtists} · 体育馆级{' '}
                {summary.arenaGraduatedArtists} · 地下偶像 {summary.undergroundIdolArtists}）
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge className="bg-blue-50 text-blue-700 border-blue-200">
              v9 自适应需求引擎 · R² 0.743
            </Badge>
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
              3,108 场盲测 · 高置信覆盖 82.6%
            </Badge>
            <Badge className="bg-purple-50 text-purple-700 border-purple-200">
              签约盲筛增益 3.61x
            </Badge>
            <button
              type="button"
              onClick={onOpenDataSync}
              title="数据导入 / 导出"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Database className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">数据同步</span>
            </button>
            <button
              type="button"
              onClick={onLock}
              title="锁定退出"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Search Bar Row */}
        <div className="flex items-center gap-2">
          <div ref={searchBoxRef} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="输入任意艺人 / 乐队名称（如：吴琳珂、南青、花墙、Top Barry、黑屋、犬儒、ATM Hanson...）"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {dropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-slate-200 bg-white shadow-xl max-h-80 overflow-y-auto divide-y divide-slate-100">
                {searchResults.length > 0 ? (
                  searchResults.map((artist) => {
                    const stageMeta = TOUR_STAGE_META[artist.tourStage];
                    return (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => {
                          onSelectArtist(artist);
                          onSelectTab('investment');
                          setDropdownOpen(false);
                          setQuery('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50/60 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-sm text-slate-900 truncate">
                            {artist.artistName}
                          </span>
                          <Badge className="bg-slate-100 text-slate-600 border-slate-200">
                            {artist.genre}
                          </Badge>
                          {stageMeta && (
                            <Badge className={stageMeta.className}>{stageMeta.label}</Badge>
                          )}
                        </div>
                        <div className="text-right text-xs text-slate-500 shrink-0 tabular-nums">
                          {artist.tourStage === 'arena_graduated' ? (
                            <span className="text-red-600 font-medium">体育馆级（Livehouse 不适用）</span>
                          ) : artist.tourStage === 'underground_idol' ? (
                            <span className="text-pink-600 font-medium">地下偶像驻场品类</span>
                          ) : (
                            <span>
                              中性 <strong className="text-slate-800">{artist.predTktBase}</strong> 张 · ¥
                              {artist.priceLow}~{artist.priceHigh}
                              {artist.lastSoloDate ? ` · ${artist.lastSoloDate.slice(0, 7)}` : ''}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="p-4 text-center space-y-2.5">
                    <p className="text-sm text-slate-600">
                      核心观察池暂未收录「<span className="font-semibold text-slate-900">{query}</span>」
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToAddArtist(query.trim());
                        setDropdownOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      一键登记补采评估
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onJumpToAddArtist(query.trim())}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">添加新艺人入池</span>
            <span className="sm:hidden">加艺人</span>
          </button>
        </div>

        {/* Quick Lookup Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-400 shrink-0 mr-0.5">热门速查：</span>
          {QUICK_LOOKUP_ARTISTS.map((name) => {
            const isSelected =
              selectedArtist?.artistName.toLowerCase() === name.toLowerCase() &&
              activeTab === 'investment';
            return (
              <button
                key={name}
                type="button"
                onClick={() => handleQuickPick(name)}
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer border',
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200',
                )}
              >
                {name}
              </button>
            );
          })}
        </div>

        {/* Main 4 Horizontal Tabs */}
        <nav className="flex items-center gap-1 border-t border-slate-100 pt-2.5 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-all cursor-pointer',
                  active
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
