import { useRef, useState } from 'react';
import {
  EVENT_LABELS, REGULAR_PERIODS, periodLabel, periodLength, uid,
  type EventType, type Match,
} from '../model';
import { updateMatch } from '../store';
import { lineFromEvents, matchLine } from '../stats';
import { go } from '../router';
import { MinutesSheet } from './MinutesSheet';

const SHOTS: EventType[] = ['2M', '2X', '3M', '3X', 'FTM', 'FTX'];
const OTHERS: EventType[] = ['OREB', 'DREB', 'AST', 'STL', 'BLK', 'TOV', 'PF'];

/** Above this many fouls the counter turns orange (5 = exclusion in FIBA). */
const FOUL_WARNING = 4;

function haptic() {
  // Android only: iOS Safari has no Vibration API, the visual flash covers it.
  navigator.vibrate?.(15);
}

export function Live({ match }: { match: Match }) {
  const [flash, setFlash] = useState<{ key: string; n: number } | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [sheet, setSheet] = useState<'minutes' | 'afterRegulation' | null>(null);
  const flashN = useRef(0);

  const line = matchLine(match);
  const q = match.currentQ;
  const qEvents = match.events.filter((e) => e.q === q);
  const qPts = lineFromEvents(qEvents).pts;

  function tap(type: EventType) {
    haptic();
    flashN.current++;
    setFlash({ key: type, n: flashN.current });
    updateMatch(match.id, (m) => ({
      ...m,
      events: [...m.events, { id: uid(), q: m.currentQ, type, t: Date.now() }],
    }));
  }

  function undo() {
    if (!match.events.length) return;
    haptic();
    updateMatch(match.id, (m) => ({ ...m, events: m.events.slice(0, -1) }));
  }

  function removeEvent(id: string) {
    updateMatch(match.id, (m) => ({ ...m, events: m.events.filter((e) => e.id !== id) }));
  }

  function saveMinutes(min: number) {
    const minutes = [...match.minutes];
    while (minutes.length <= q) minutes.push(null);
    minutes[q] = min;
    if (q + 1 < REGULAR_PERIODS) {
      updateMatch(match.id, (m) => ({ ...m, minutes, currentQ: q + 1 }));
      setSheet(null);
    } else {
      updateMatch(match.id, (m) => ({ ...m, minutes }));
      setSheet('afterRegulation');
    }
  }

  function overtime() {
    updateMatch(match.id, (m) => ({ ...m, currentQ: q + 1 }));
    setSheet(null);
  }

  function btn(type: EventType, cls: string) {
    const isFlash = flash?.key === type;
    return (
      <button
        key={isFlash ? `${type}-${flash!.n}` : type}
        className={`stat ${cls}${isFlash ? ' flash' : ''}`}
        onClick={() => tap(type)}
      >
        {EVENT_LABELS[type]}
      </button>
    );
  }

  return (
    <div className="live">
      <header className="live-head">
        <button className="ghost" onClick={() => go('')} aria-label="Accueil">‹</button>
        <div className="live-title">
          <div className="muted small">{match.home ? 'vs' : '@'} {match.opponent}</div>
          <div className="period">{periodLabel(q)}</div>
        </div>
        <div className="live-score">
          <div><span className="big">{line.pts}</span><span className="muted small"> pts</span></div>
          <div className="muted small">{periodLabel(q)} : {qPts} pts</div>
        </div>
        <div className={`fouls${line.pf >= FOUL_WARNING ? ' warn' : ''}`}>
          <span className="big">{line.pf}</span><span className="small"> F</span>
        </div>
      </header>

      <section className="grid shots">
        {SHOTS.map((t) => btn(t, t.endsWith('M') ? 'made' : 'missed'))}
      </section>
      <section className="grid others">
        {OTHERS.map((t) => btn(t, t === 'TOV' || t === 'PF' ? 'neg' : 'pos'))}
      </section>

      <footer className="live-foot">
        <button className="secondary" onClick={undo} disabled={!match.events.length}>↶ Annuler</button>
        <button className="secondary" onClick={() => setShowLog(true)}>Journal ({match.events.length})</button>
        <button className="primary" onClick={() => setSheet('minutes')}>Fin {periodLabel(q)}</button>
      </footer>

      {showLog && (
        <div className="sheet-backdrop" onClick={() => setShowLog(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2>Journal du match</h2>
            {match.events.length === 0 && <p className="muted">Aucune action pour l'instant.</p>}
            <ul className="log">
              {[...match.events].reverse().map((e) => (
                <li key={e.id}>
                  <span className="muted">{periodLabel(e.q)}</span>
                  <span className="grow">{EVENT_LABELS[e.type]}</span>
                  <button className="ghost danger" onClick={() => removeEvent(e.id)} aria-label="Supprimer">✕</button>
                </li>
              ))}
            </ul>
            <button className="secondary wide" onClick={() => setShowLog(false)}>Fermer</button>
            <button className="ghost wide" onClick={() => go(`end/${match.id}`)}>Terminer le match maintenant</button>
          </div>
        </div>
      )}

      {sheet === 'minutes' && (
        <MinutesSheet
          title={`Minutes jouées en ${periodLabel(q)} ?`}
          max={periodLength(match, q)}
          initial={match.minutes[q] ?? match.minutes[q - 1] ?? Math.round(periodLength(match, q) / 2)}
          onCancel={() => setSheet(null)}
          onSave={saveMinutes}
        />
      )}

      {sheet === 'afterRegulation' && (
        <div className="sheet-backdrop">
          <div className="sheet">
            <h2>Fin de {periodLabel(q)}</h2>
            <button className="primary wide" onClick={() => go(`end/${match.id}`)}>Terminer le match</button>
            <button className="secondary wide" onClick={overtime}>Prolongation ({periodLabel(q + 1)})</button>
            <button className="ghost wide" onClick={() => setSheet(null)}>Revenir à la saisie</button>
          </div>
        </div>
      )}
    </div>
  );
}
