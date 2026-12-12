export type EventType =
  | '2M' | '2X' | '3M' | '3X' | 'FTM' | 'FTX'
  | 'OREB' | 'DREB' | 'AST' | 'STL' | 'BLK' | 'TOV' | 'PF';

export interface StatEvent {
  id: string;
  /** Period index, 0-based. 0..3 = QT1..QT4, 4+ = prolongations. */
  q: number;
  type: EventType;
  /** Epoch ms when tapped. */
  t: number;
}

export type MatchType = 'championnat' | 'coupe' | 'tournoi' | 'amical';

export interface Match {
  id: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  opponent: string;
  home: boolean;
  type: MatchType;
  /** Minutes per regular period, copied from settings when the match starts. */
  quarterLength: number;
  status: 'live' | 'done';
  /** Current period index while live. */
  currentQ: number;
  /** Minutes played per period; null when not entered yet. */
  minutes: (number | null)[];
  events: StatEvent[];
  teamScore: number | null;
  oppScore: number | null;
  note: string;
}

export interface Settings {
  playerName: string;
  quarterLength: number;
}

export const EVENT_LABELS: Record<EventType, string> = {
  '2M': '2 pts réussi', '2X': '2 pts raté',
  '3M': '3 pts réussi', '3X': '3 pts raté',
  FTM: 'LF réussi', FTX: 'LF raté',
  OREB: 'Rebond off.', DREB: 'Rebond déf.',
  AST: 'Passe déc.', STL: 'Interception', BLK: 'Contre',
  TOV: 'Balle perdue', PF: 'Faute',
};

export const MATCH_TYPE_LABELS: Record<MatchType, string> = {
  championnat: 'Championnat', coupe: 'Coupe', tournoi: 'Tournoi', amical: 'Amical',
};

/** Overtime is 5 minutes in FIBA rules. */
export const OT_LENGTH = 5;
export const REGULAR_PERIODS = 4;

export function periodLabel(q: number): string {
  return q < REGULAR_PERIODS ? `QT${q + 1}` : `Prol.${q - REGULAR_PERIODS + 1}`;
}

export function periodLength(match: Pick<Match, 'quarterLength'>, q: number): number {
  return q < REGULAR_PERIODS ? match.quarterLength : OT_LENGTH;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
