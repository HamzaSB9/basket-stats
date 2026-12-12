import { useMemo, useState } from 'react';
import { MATCH_TYPE_LABELS, uid, type Match, type MatchType } from '../model';
import { saveMatch, updateMatch, useData } from '../store';
import { BackButton } from '../Icon';
import { go, replace } from '../router';

function today(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function NewMatch() {
  const { matches, settings } = useData();
  const [opponent, setOpponent] = useState('');
  const [date, setDate] = useState(today());
  const [home, setHome] = useState(true);
  const [type, setType] = useState<MatchType>('championnat');

  const suggestions = useMemo(() => {
    const seen = new Map<string, string>();
    [...matches].reverse().forEach((m) => {
      const k = m.opponent.trim().toLowerCase();
      if (k && !seen.has(k)) seen.set(k, m.opponent.trim());
    });
    const q = opponent.trim().toLowerCase();
    return [...seen.values()].filter((o) => !q || (o.toLowerCase().includes(q) && o.toLowerCase() !== q)).slice(0, 6);
  }, [matches, opponent]);

  function start() {
    const m: Match = {
      id: uid(), date, opponent: opponent.trim(), home, type,
      quarterLength: settings.quarterLength, status: 'live', currentQ: 0,
      minutes: [], events: [], teamScore: null, oppScore: null, note: '',
    };
    saveMatch(m);
    replace(`live/${m.id}`);
  }

  return (
    <div className="page">
      <header className="bar">
        <BackButton onClick={() => go('')} />
        <h1>Nouveau match</h1>
      </header>
      <label className="field">
        <span>Adversaire</span>
        <input value={opponent} onChange={(e) => setOpponent(e.target.value)} placeholder="Nom de l'équipe" autoFocus />
      </label>
      {suggestions.length > 0 && (
        <div className="chips">
          {suggestions.map((s) => <button key={s} className="chip" onClick={() => setOpponent(s)}>{s}</button>)}
        </div>
      )}
      <div className="segmented">
        <button className={home ? 'on' : ''} onClick={() => setHome(true)}>Domicile</button>
        <button className={!home ? 'on' : ''} onClick={() => setHome(false)}>Extérieur</button>
      </div>
      <div className="segmented four">
        {(Object.keys(MATCH_TYPE_LABELS) as MatchType[]).map((t) => (
          <button key={t} className={type === t ? 'on' : ''} onClick={() => setType(t)}>{MATCH_TYPE_LABELS[t]}</button>
        ))}
      </div>
      <label className="field">
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <p className="muted small">Quart-temps de {settings.quarterLength} min (modifiable dans les réglages).</p>
      <button className="primary wide big-btn" disabled={!opponent.trim() || !date} onClick={start}>
        Démarrer le match
      </button>
      {!opponent.trim() && <p className="muted small center">Indique l'adversaire pour démarrer.</p>}
    </div>
  );
}

function ScoreInput({ value, onChange, label }: { value: number | null; onChange: (v: number | null) => void; label: string }) {
  return (
    <label className="field score">
      <span>{label}</span>
      <input
        type="number" inputMode="numeric" min={0} value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Math.max(0, Number(e.target.value)))}
      />
    </label>
  );
}

/** Used both at the end of a live match and to edit a finished one. */
export function EndMatch({ match }: { match: Match }) {
  const [teamScore, setTeam] = useState(match.teamScore);
  const [oppScore, setOpp] = useState(match.oppScore);
  const [note, setNote] = useState(match.note);
  const [opponent, setOpponent] = useState(match.opponent);
  const [date, setDate] = useState(match.date);
  const wasLive = match.status === 'live';

  function save() {
    updateMatch(match.id, (m) => ({
      ...m, teamScore, oppScore, note: note.trim(), status: 'done',
      opponent: opponent.trim() || m.opponent, date: date || m.date,
    }));
    replace(`match/${match.id}`);
  }

  return (
    <div className="page">
      <header className="bar">
        <BackButton onClick={() => history.back()} />
        <h1>{wasLive ? 'Fin du match' : 'Modifier le match'}</h1>
      </header>
      {!wasLive && (
        <>
          <label className="field"><span>Adversaire</span><input value={opponent} onChange={(e) => setOpponent(e.target.value)} /></label>
          <label className="field"><span>Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </>
      )}
      <p className="muted">Score final (facultatif)</p>
      <div className="row">
        <ScoreInput label="Nous" value={teamScore} onChange={setTeam} />
        <ScoreInput label={opponent || 'Eux'} value={oppScore} onChange={setOpp} />
      </div>
      <label className="field">
        <span>Note</span>
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Malade, a joué meneur, gros match en défense…" />
      </label>
      <button className="primary wide big-btn" onClick={save}>Enregistrer</button>
      {wasLive && <button className="ghost wide" onClick={() => history.back()}>Revenir au match</button>}
    </div>
  );
}
