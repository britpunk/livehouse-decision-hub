export type TourStage =
  | 'active_livehouse'
  | 'arena_borderline'
  | 'arena_graduated'
  | 'stale_inactive'
  | 'underground_idol';

export interface CityBoxOffice {
  activityId: number;
  city: string;
  title: string;
  showCount: number;
  avgTickets: number;
  maxTickets: number;
  totalTickets: number;
  avgPrice: number;
  totalGmvWan: number;
  lastDate: string;
  firstSaleDate: string;
  showDate: string;
  multiPlatform: boolean;
  onSaleCount: number;
  finishedCount: number;
  salesStatus: 'on_sale' | 'finished';
  periodTag: '25-26' | '21-24' | string;
}

export interface CityListener {
  city: string;
  sharePct: number;
  tgi: number;
  rank: number;
}

export interface TourCityPlanItem {
  city: string;
  tier: 'anchor' | 'blue_ocean' | 'high_affinity' | string;
  tierLabel: string;
  score: number;
  listenerSharePct: number;
  tgi: number;
  histShowCount: number;
  histAvgTickets: number;
  lastDate: string;
  reason: string;
}

export interface Artist {
  id: string;
  artistName: string;
  genre: string;
  histSoloAvg: number;
  histSoloMax: number;
  nePlay90d: number;
  predTktLow: number;
  predTktBase: number;
  predTktHigh: number;
  fairPrice: number;
  priceLow: number;
  priceHigh: number;
  priceDiagnosis: string;
  gmvLowWan: number;
  gmvBaseWan: number;
  gmvHighWan: number;
  recommendVenue: string;
  prob300: number;
  prob500: number;
  prob1000: number;
  inArPool: boolean;
  arRank: number;
  arSigningScore: number;
  arGrowProb: number;
  arBreakoutProb: number;
  arMarketProb: number;
  expGrowthMultiple: number;
  arReason: string;
  superFans: number;
  top3Cities: string;
  dataDate: string;
  tourStage: TourStage;
  lastSoloDate: string;
  monthsSinceLastSolo: number;
  ownSoloShows2y: number;
  peak6yrTickets: number;
  stageAlert: string;
  cityBoxOffice: CityBoxOffice[];
  cityListeners: CityListener[];
  tourCityPlan: TourCityPlanItem[];
  investmentSummary: string;
  signingSummary: string;
}

export interface MarketBenchmark {
  tierLabel: string;
  showCount: number;
  priceP25: number;
  priceMed: number;
  priceP75: number;
  gmvMedWan: number;
  gmvP75Wan: number;
}

export interface Summary {
  totalArtists: number;
  arPoolArtists: number;
  activeLivehouseArtists: number;
  arenaGraduatedArtists: number;
  undergroundIdolArtists: number;
  latestDataDate: string;
  genres: string[];
  marketPricingBenchmarks: MarketBenchmark[];
}

export type PredictionStatus = 'pending_onsale' | 'on_sale' | 'settled';
export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface Prediction {
  id: string;
  showTitle: string;
  artistName: string;
  genre: string;
  city: string;
  venueName: string;
  showDate: string;
  onsaleTime: string;
  externalActivityId: number | null;
  inCohort: boolean;
  announcedPriceText: string;
  announcedAvgPrice: number;
  modelFairPrice: number;
  pricingVerdict: string;
  predTktLow: number;
  predTktBase: number;
  predTktHigh: number;
  predGmvBaseWan: number;
  confidenceLevel: ConfidenceLevel;
  confidenceScore: number;
  confidenceReason: string;
  predictionRationale: string;
  status: PredictionStatus;
  actualTickets: number | null;
  actualAvgPrice: number | null;
  actualGmvWan: number | null;
  ticketErrorPct: number | null;
  hitInBand: boolean | null;
  postTktLow: number | null;
  postTktBase: number | null;
  postTktHigh: number | null;
  postPaceRatio: number | null;
  postSignal: 'sellout_imminent' | 'needs_boost' | 'on_track' | 'settled' | string | null;
  postAction: string | null;
  postUpdatedAt: string | null;
  lockedAt: string;
  settledAt: string;
  notes: string;
  batchTag: string;
}

export interface PredictionSummary {
  totalCount: number;
  pendingCount: number;
  onSaleCount: number;
  settledCount: number;
  highConfCount: number;
  mediumConfCount: number;
  lowConfCount: number;
  settledMedianAbsErrorPct: number;
  settledBandHitRatePct: number;
  highConfMedianAbsErrorPct: number;
}

export interface ArtistRequest {
  id: string;
  artistName: string;
  requestGoal: 'investment' | 'signing' | 'both';
  budgetWan: number | null;
  notes: string;
  status: 'pending' | 'completed' | 'archived';
  requesterName: string;
  createdAt: string;
  inPool: boolean;
}

export interface AppDataset {
  exportedAt: string;
  summary: Summary;
  artists: Artist[];
  predictions: Prediction[];
  predictionsSummary: PredictionSummary;
  requests: ArtistRequest[];
}
