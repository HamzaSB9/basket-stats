import { useState } from 'react';
import { MATCH_TYPE_LABELS, periodLabel, periodLength, type Match } from '../model';
import { deleteMatch, updateMatch, useData } from '../store';
import {
  fga, fgm, fmtPct, matchLine, periodLines, result, seasonOf, seasonSummary, type Line,
} from '../stats';
import { BackButton, Icon } from '../Icon';
import { go } from '../router';
import { MinutesSheet } from './MinutesSheet';
import { Chart } from './Chart';

export function fmtDate(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

function byDateDesc(a: Match, b: Match) {
  return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
}

function ResultBadge({ m }: { m: Match }) {
  const r = result(m);
  if (!r) return null;
  return <span className={`badge ${r}`}>{r} {m.teamScore}-{m.oppScore}</span>;
}

export function MatchList() {
  const { matches } = useData();
  const done = matches.filter((m) => m.status === 'done').sort(byDateDesc);
  if (!done.length) return <p className="muted empty">Aucun match terminé pour l'instant.</p>;
  return (
    <ul className="cards">
      {done.map((m) => {
        const l = matchLine(m);
        return (
          <li key={m.id}>
            <button className="card" onClick={() => go(`match/${m.id}`)}>
              <div className="grow">
                <div className="strong">{m.home ? 'vs' : '@'} {m.opponent}</div>
                <div className="muted small">{fmtDate(m.date)} · {MATCH_TYPE_LABELS[m.type]}</div>
                <ResultBadge m={m} />
              </div>
              <div className="card-pts"><span className="big">{l.pts}</span><span className="muted small">pts</span></div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function BoxRow({ label, l }: { label: string; l: Line }) {
  return (
    <tr>
      <th>{label}</th>
      <td>{l.min}</td>
      <td className="strong">{l.pts}</td>
      <td>{fgm(l)}/{fga(l)}</td>
      <td>{l.fg3m}/{l.fg3a}</td>
      <td>{l.ftm}/{l.fta}</td>
      <td>{l.reb}</td>
      <td>{l.ast}</td>
      <td>{l.stl}</td>
      <td>{l.blk}</td>
      <td>{l.tov}</td>
      <td>{l.pf}</td>
    </tr>
  );
}

const BOX_HEAD = ['', 'Min', 'Pts', 'Tirs', '3 pts', 'LF', 'Reb', 'Pd', 'Int', 'Ctr', 'BP', 'F'];

function Tile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="tile">
      <div className="tile-value">{value}</div>
      <div className="tile-label">{label}</div>
      {sub && <div className="muted small">{sub}</div>}
    </div>
  );
}

function ShootingTiles({ l }: { l: Line }) {
  return (
    <div className="tiles">
      <Tile label="Tirs" value={fmtPct(fgm(l), fga(l))} sub={`${fgm(l)}/${fga(l)}`} />
      <Tile label="2 pts" value={fmtPct(l.fg2m, l.fg2a)} sub={`${l.fg2m}/${l.fg2a}`} />
      <Tile label="3 pts" value={fmtPct(l.fg3m, l.fg3a)} sub={`${l.fg3m}/${l.fg3a}`} />
      <Tile label="LF" value={fmtPct(l.ftm, l.fta)} sub={`${l.ftm}/${l.fta}`} />
    </div>
  );
}

export function MatchDetail({ match }: { match: Match }) {
  const [editQ, setEditQ] = useState<number | null>(null);
  const l = matchLine(match);
  const periods = periodLines(match);

  function remove() {
    if (confirm(`Supprimer le match contre ${match.opponent} ? C'est définitif.`)) {
      deleteMatch(match.id);
      go('');
    }
  }

  function saveMinutes(q: number, min: number) {
    updateMatch(match.id, (m) => {
      const minutes = [...m.minutes];
      while (minutes.length <= q) minutes.push(null);
      minutes[q] = min;
      return { ...m, minutes };
    });
    setEditQ(null);
  }

  return (
    <div className="page">
      <header className="bar">
        <BackButton onClick={() => go('')} />
        <h1>{match.home ? 'vs' : '@'} {match.opponent}</h1>
      </header>
      <p className="muted">{fmtDate(match.date)} · {MATCH_TYPE_LABELS[match.type]} · {match.home ? 'Domicile' : 'Extérieur'} <ResultBadge m={match} /></p>
      {match.note && <p className="note">{match.note}</p>}

      <div className="tiles">
        <Tile label="Points" value={l.pts} />
        <Tile label="Rebonds" value={l.reb} sub={`${l.oreb} off. · ${l.dreb} déf.`} />
        <Tile label="Passes" value={l.ast} />
        <Tile label="Minutes" value={l.min} />
      </div>
      <ShootingTiles l={l} />

      <h2>Par quart-temps</h2>
      <div className="table-wrap">
        <table className="box">
          <thead><tr>{BOX_HEAD.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {periods.map((p, q) => <BoxRow key={q} label={periodLabel(q)} l={p} />)}
            <BoxRow label="Total" l={l} />
          </tbody>
        </table>
      </div>
      <p className="muted small">Pd passes déc. · Int interceptions · Ctr contres · BP balles perdues · F fautes</p>

      <h2>Minutes jouées</h2>
      <div className="chips">
        {periods.map((_, q) => (
          <button key={q} className="chip" onClick={() => setEditQ(q)}>
            {periodLabel(q)} : {match.minutes[q] ?? '?'} min <Icon name="edit" size={16} />
          </button>
        ))}
      </div>

      <div className="actions">
        <button className="secondary wide" onClick={() => go(`end/${match.id}`)}>Modifier score, note, date</button>
        <button className="secondary wide" onClick={() => { updateMatch(match.id, (m) => ({ ...m, status: 'live' })); go(`live/${match.id}`); }}>
          Corriger les actions (rouvrir la saisie)
        </button>
        <button className="ghost danger wide" onClick={remove}>Supprimer ce match</button>
      </div>

      {editQ !== null && (
        <MinutesSheet
          title={`Minutes jouées en ${periodLabel(editQ)}`}
          max={periodLength(match, editQ)}
          initial={match.minutes[editQ] ?? 0}
          onCancel={() => setEditQ(null)}
          onSave={(v) => saveMinutes(editQ, v)}
        />
      )}
    </div>
  );
}

function one(n: number): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
}

export function Season() {
  const { matches } = useData();
  const done = matches.filter((m) => m.status === 'done');
  const seasons = [...new Set(done.map((m) => seasonOf(m.date)))].sort().reverse();
  const [season, setSeason] = useState(seasons[0] ?? '');
  if (!seasons.length) return <p className="muted empty">La vue saison apparaîtra après le premier match terminé.</p>;
  const current = seasons.includes(season) ? season : seasons[0];
  const ms = done.filter((m) => seasonOf(m.date) === current).sort((a, b) => -byDateDesc(a, b));
  const s = seasonSummary(ms);
  const best = s.best as Match | null;

  return (
    <div>
      {seasons.length > 1 && (
        <div className="segmented">
          {seasons.map((x) => <button key={x} className={x === current ? 'on' : ''} onClick={() => setSeason(x)}>{x}</button>)}
        </div>
      )}
      <p className="muted">
        Saison {current} · {s.games} match{s.games > 1 ? 's' : ''}
        {s.wins + s.losses > 0 && ` · ${s.wins} V / ${s.losses} D`}
      </p>
      <h2>Moyennes par match</h2>
      <div className="tiles">
        <Tile label="Points" value={one(s.avg.pts)} />
        <Tile label="Rebonds" value={one(s.avg.reb)} />
        <Tile label="Passes" value={one(s.avg.ast)} />
        <Tile label="Minutes" value={one(s.avg.min)} />
        <Tile label="Interceptions" value={one(s.avg.stl)} />
        <Tile label="Contres" value={one(s.avg.blk)} />
        <Tile label="Balles perdues" value={one(s.avg.tov)} />
        <Tile label="Fautes" value={one(s.avg.pf)} />
      </div>
      <h2>Adresse sur la saison</h2>
      <ShootingTiles l={s.totals} />
      {best && (
        <>
          <h2>Meilleur match</h2>
          <button className="card" onClick={() => go(`match/${best.id}`)}>
            <div className="grow">
              <div className="strong">{best.home ? 'vs' : '@'} {best.opponent}</div>
              <div className="muted small">{fmtDate(best.date)}</div>
            </div>
            <div className="card-pts"><span className="big">{matchLine(best).pts}</span><span className="muted small">pts</span></div>
          </button>
        </>
      )}
      <h2>Évolution</h2>
      <Chart matches={ms} />
    </div>
  );
}
