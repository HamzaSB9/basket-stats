import { useRef, useState } from 'react';
import {
  EVENT_LABELS, REGULAR_PERIODS, periodLabel, periodLength, uid,
  type EventType, type Match,
} from '../model';
import { updateMatch } from '../store';
import { lineFromEvents, matchLine } from '../stats';
import { go } from '../router';
import { MinutesSheet } from './MinutesSheet';
import { BackButton, Icon } from '../Icon';

const SHOTS: EventType[] = ['2M', '2X', '3M', '3X', 'FTM', 'FTX'];
const OTHERS: EventType[] = ['OREB', 'DREB', 'AST', 'STL', 'BLK', 'TOV', 'PF'];
const SHOT_VALUE: Partial<Record<EventType, string>> = {
  '2M': '2 pts', '2X': '2 pts', '3M': '3 pts', '3X': '3 pts', FTM: 'Lancer franc', FTX: 'Lancer franc',
};

/** Above this many fouls the counter turns orange (5 = exclusion in FIBA). */
const FOUL_WARNING = 4;
const FOUL_OUT = 5;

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
        {SHOT_VALUE[type] ? (
          <>
            <span className="stat-main">{SHOT_VALUE[type]}</span>
            <span className="stat-sub">
              <Icon name={type.endsWith('M') ? 'check' : 'cross'} size={18} />
              {type.endsWith('M') ? 'Réussi' : 'Raté'}
            </span>
          </>
        ) : EVENT_LABELS[type]}
      </button>
    );
  }

  const last = match.events[match.events.length - 1];

  return (
    <div className="live">
      <header className="live-head">
        <BackButton onClick={() => go('')} label="Accueil" />
        <div className="live-title">
          <div className="period">{periodLabel(q)}</div>
          <div className="muted small">{match.home ? 'vs' : '@'} {match.opponent}</div>
        </div>
        <div className="live-score" aria-label={`${line.pts} points, dont ${qPts} en ${periodLabel(q)}`}>
          <div className="live-num">{line.pts}<span className="unit">pts</span></div>
          <div className="muted small">{qPts} en {periodLabel(q)}</div>
        </div>
        <div
          className={`fouls${line.pf >= FOUL_OUT ? ' out' : line.pf >= FOUL_WARNING ? ' warn' : ''}`}
          aria-label={`${line.pf} fautes`}
        >
          <div className="live-num">{line.pf}</div>
          <div className="small">{line.pf >= FOUL_OUT ? 'exclu' : line.pf > 1 ? 'fautes' : 'faute'}</div>
        </div>
      </header>

      <section className="grid shots">
        {SHOTS.map((t) => btn(t, t.endsWith('M') ? 'made' : 'missed'))}
      </section>
      <section className="grid others">
        {OTHERS.map((t) => btn(t, t === 'TOV' || t === 'PF' ? 'neg' : 'pos'))}
      </section>

      <footer className="live-foot">
        <button className="secondary undo" onClick={undo} disabled={!last}>
          <Icon name="undo" />
          <span className="undo-text">
            <span>Annuler</span>
            <span className="undo-last">{last ? EVENT_LABELS[last.type] : 'rien à annuler'}</span>
          </span>
        </button>
        <button className="secondary log-btn" onClick={() => setShowLog(true)} aria-label={`Journal, ${match.events.length} actions`}>
          <span>Journal</span>
          <span className="undo-last">{match.events.length} action{match.events.length > 1 ? 's' : ''}</span>
        </button>
        <button className="end-q" onClick={() => setSheet('minutes')}>Fin {periodLabel(q)}</button>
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
                  <button className="icon-btn danger" onClick={() => removeEvent(e.id)} aria-label={`Supprimer ${EVENT_LABELS[e.type]}`}>
                    <Icon name="cross" size={20} />
                  </button>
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
