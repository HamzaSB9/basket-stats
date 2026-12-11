import { describe, expect, it } from 'vitest';
import type { EventType, Match } from './model';
import { fmtPct, matchLine, periodLines, seasonOf, seasonSummary } from './stats';

function match(events: [number, EventType][], extra: Partial<Match> = {}): Match {
  return {
    id: Math.random().toString(), date: '2026-12-06', opponent: 'X', home: true,
    type: 'championnat', quarterLength: 8, status: 'done', currentQ: 3,
    minutes: [6, 4, null, 8], teamScore: null, oppScore: null, note: '',
    events: events.map(([q, type], i) => ({ id: String(i), q, type, t: i })),
    ...extra,
  };
}

describe('stats', () => {
  it('counts points, attempts and rebounds', () => {
    const l = matchLine(match([[0, '2M'], [0, '2X'], [1, '3M'], [1, 'FTM'], [1, 'FTX'], [2, 'OREB'], [3, 'DREB']]));
    expect(l.pts).toBe(6);
    expect([l.fg2m, l.fg2a, l.fg3m, l.fg3a, l.ftm, l.fta]).toEqual([1, 2, 1, 1, 1, 2]);
    expect(l.reb).toBe(2);
    expect(l.min).toBe(18);
  });

  it('splits by period, including overtime', () => {
    const lines = periodLines(match([[0, '2M'], [4, '3M']]));
    expect(lines).toHaveLength(5);
    expect(lines[0].pts).toBe(2);
    expect(lines[4].pts).toBe(3);
    expect(lines[2].min).toBe(0);
  });

  it('formats percentages', () => {
    expect(fmtPct(0, 0)).toBe('–');
    expect(fmtPct(1, 3)).toBe('33 %');
  });

  it('assigns seasons from August', () => {
    expect(seasonOf('2026-09-12')).toBe('2026-2027');
    expect(seasonOf('2027-03-01')).toBe('2026-2027');
    expect(seasonOf('2026-07-01')).toBe('2025-2026');
  });

  it('summarises a season', () => {
    const s = seasonSummary([
      match([[0, '2M']], { teamScore: 50, oppScore: 40 }),
      match([[0, '3M'], [0, '3M']], { teamScore: 30, oppScore: 40 }),
    ]);
    expect(s.games).toBe(2);
    expect(s.avg.pts).toBe(4);
    expect(s.best && matchLine(s.best).pts).toBe(6);
    expect([s.wins, s.losses]).toEqual([1, 1]);
  });
});
