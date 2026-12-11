import type { EventType, Match, StatEvent } from './model';

export interface Line {
  pts: number;
  fg2m: number; fg2a: number;
  fg3m: number; fg3a: number;
  ftm: number; fta: number;
  oreb: number; dreb: number; reb: number;
  ast: number; stl: number; blk: number; tov: number; pf: number;
  min: number;
}

export function emptyLine(): Line {
  return {
    pts: 0, fg2m: 0, fg2a: 0, fg3m: 0, fg3a: 0, ftm: 0, fta: 0,
    oreb: 0, dreb: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, min: 0,
  };
}

function apply(l: Line, type: EventType): void {
  switch (type) {
    case '2M': l.fg2m++; l.fg2a++; l.pts += 2; break;
    case '2X': l.fg2a++; break;
    case '3M': l.fg3m++; l.fg3a++; l.pts += 3; break;
    case '3X': l.fg3a++; break;
    case 'FTM': l.ftm++; l.fta++; l.pts += 1; break;
    case 'FTX': l.fta++; break;
    case 'OREB': l.oreb++; l.reb++; break;
    case 'DREB': l.dreb++; l.reb++; break;
    case 'AST': l.ast++; break;
    case 'STL': l.stl++; break;
    case 'BLK': l.blk++; break;
    case 'TOV': l.tov++; break;
    case 'PF': l.pf++; break;
  }
}

export function lineFromEvents(events: StatEvent[], minutes = 0): Line {
  const l = emptyLine();
  for (const e of events) apply(l, e.type);
  l.min = minutes;
  return l;
}

export function periodCount(m: Match): number {
  const maxEventQ = m.events.reduce((acc, e) => Math.max(acc, e.q), -1);
  return Math.max(4, m.currentQ + 1, m.minutes.length, maxEventQ + 1);
}

export function matchLine(m: Match): Line {
  const min = m.minutes.reduce<number>((a, b) => a + (b ?? 0), 0);
  return lineFromEvents(m.events, min);
}

export function periodLines(m: Match): Line[] {
  const n = periodCount(m);
  return Array.from({ length: n }, (_, q) =>
    lineFromEvents(m.events.filter((e) => e.q === q), m.minutes[q] ?? 0),
  );
}

export function sumLines(lines: Line[]): Line {
  const total = emptyLine();
  for (const l of lines) {
    for (const k of Object.keys(total) as (keyof Line)[]) total[k] += l[k];
  }
  return total;
}

/** Percentage 0-100, or null when no attempt. */
export function pct(made: number, att: number): number | null {
  return att === 0 ? null : (made / att) * 100;
}

export function fmtPct(made: number, att: number): string {
  const p = pct(made, att);
  return p === null ? '–' : `${Math.round(p)} %`;
}

export function fgm(l: Line): number { return l.fg2m + l.fg3m; }
export function fga(l: Line): number { return l.fg2a + l.fg3a; }

/** Season label from an ISO date. A season runs from August to July (e.g. "2026-2027"). */
export function seasonOf(isoDate: string): string {
  const [y, mo] = isoDate.split('-').map(Number);
  const start = mo >= 8 ? y : y - 1;
  return `${start}-${start + 1}`;
}

export function result(m: Match): 'V' | 'D' | 'N' | null {
  if (m.teamScore === null || m.oppScore === null) return null;
  if (m.teamScore > m.oppScore) return 'V';
  if (m.teamScore < m.oppScore) return 'D';
  return 'N';
}

export interface SeasonSummary {
  games: number;
  totals: Line;
  avg: Line;
  best: Match | null;
  wins: number;
  losses: number;
}

export function seasonSummary(matches: Match[]): SeasonSummary {
  const lines = matches.map(matchLine);
  const totals = sumLines(lines);
  const games = matches.length;
  const avg = emptyLine();
  if (games > 0) {
    for (const k of Object.keys(avg) as (keyof Line)[]) avg[k] = totals[k] / games;
  }
  let best: Match | null = null;
  let bestPts = -1;
  matches.forEach((m, i) => {
    if (lines[i].pts > bestPts) { bestPts = lines[i].pts; best = m; }
  });
  return {
    games, totals, avg, best,
    wins: matches.filter((m) => result(m) === 'V').length,
    losses: matches.filter((m) => result(m) === 'D').length,
  };
}
