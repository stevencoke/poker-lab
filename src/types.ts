export const RESULTS = {
  all_fold: "所有人棄牌",
  heads_up: "單挑底池",
  three_way: "三人底池",
  four_plus: "四人以上底池",
  facing_4bet: "遭遇 4bet",
} as const;

export type ThreeBetResult = keyof typeof RESULTS;

export type TournamentSession = {
  id: string;
  tournament: string;
  startedAt: string;
  ended?: boolean;
};

export type ThreeBetRecord = {
  id: string;
  timestamp: string;
  tournament: string;
  result: ThreeBetResult;
  sessionId?: string;
};

export const DEFAULT_TOURNAMENTS = [
  "3400",
  "6600",
  "11000",
];