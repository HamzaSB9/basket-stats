import type { Match } from '../model';
import { fga, fgm, matchLine, pct } from '../stats';

/**
 * Two small line charts over the season's matches, oldest first:
 * points per match, and field-goal percentage (2 + 3 pts).
 */
export function Chart({ matches }: { matches: Match[] }) {
  if (matches.length < 2) return <p className="muted small">La courbe apparaîtra à partir de 2 matchs.</p>;
  const lines = matches.map(matchLine);
  const pts = lines.map((l) => l.pts);
  const fg = lines.map((l) => pct(fgm(l), fga(l)));
  const labels = matches.map((m) => m.opponent);
  return (
    <div className="charts">
      <Spark title="Points" values={pts} labels={labels} color="var(--accent)" max={Math.max(10, ...pts)} unit="" />
      <Spark title="Adresse aux tirs" values={fg} labels={labels} color="var(--good)" max={100} unit=" %" />
    </div>
  );
}

function Spark({ title, values, labels, color, max, unit }: {
  title: string; values: (number | null)[]; labels: string[]; color: string; max: number; unit: string;
}) {
  const W = 320, H = 120, P = 14, PL = 40;
  const x = (i: number) => PL + (i * (W - PL - P)) / Math.max(1, values.length - 1);
  const y = (v: number) => H - P - (v / max) * (H - 2 * P);
  const pts = values.map((v, i) => (v === null ? null : [x(i), y(v)] as const));
  const path = pts.filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p![0].toFixed(1)},${p![1].toFixed(1)}`).join(' ');
  const last = [...values].reverse().find((v) => v !== null);
  return (
    <figure className="chart">
      <figcaption>
        <span>{title}</span>
        {last != null && <span className="muted small">dernier : {Math.round(last)}{unit}</span>}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        <line x1={PL} x2={W - P} y1={H - P} y2={H - P} className="axis" />
        <line x1={PL} x2={W - P} y1={y(max / 2)} y2={y(max / 2)} className="grid-line" />
        <text x={PL - 6} y={y(max / 2) + 4} textAnchor="end" className="tick">{Math.round(max / 2)}{unit}</text>
        <path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => p && (
          <circle key={i} cx={p[0]} cy={p[1]} r={4} fill={color}>
            <title>{labels[i]} : {Math.round(values[i]!)}{unit}</title>
          </circle>
        ))}
      </svg>
    </figure>
  );
}
