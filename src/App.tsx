import { useEffect, useState } from 'react';
import { useRoute, go } from './router';
import { requestPersistence, useData } from './store';
import { Live } from './screens/Live';
import { EndMatch, NewMatch } from './screens/Forms';
import { MatchDetail, MatchList, Season, fmtDate } from './screens/History';
import { Settings } from './screens/Settings';
import { matchLine } from './stats';
import { periodLabel } from './model';

export function App() {
  const route = useRoute();
  const { matches } = useData();
  useEffect(requestPersistence, []);

  const [page, id] = route;
  const match = id ? matches.find((m) => m.id === id) : undefined;

  if (page === 'new') return <NewMatch />;
  if (page === 'settings') return <Settings />;
  if (page === 'live' && match) return <Live match={match} />;
  if (page === 'end' && match) return <EndMatch match={match} />;
  if (page === 'match' && match) return <MatchDetail match={match} />;
  return <Home />;
}

function Home() {
  const { matches, settings } = useData();
  const [tab, setTab] = useState<'matches' | 'season'>('matches');
  const live = matches.filter((m) => m.status === 'live');

  return (
    <div className="page">
      <header className="bar">
        <h1>🏀 {settings.playerName ? `Stats de ${settings.playerName}` : 'Stats basket'}</h1>
        <button className="ghost" onClick={() => go('settings')} aria-label="Réglages">⚙︎</button>
      </header>

      {live.map((m) => (
        <button key={m.id} className="card live-card" onClick={() => go(`live/${m.id}`)}>
          <div className="grow">
            <div className="small">Match en cours · {periodLabel(m.currentQ)}</div>
            <div className="strong">{m.home ? 'vs' : '@'} {m.opponent}</div>
            <div className="small">{fmtDate(m.date)}</div>
          </div>
          <div className="card-pts"><span className="big">{matchLine(m).pts}</span><span className="small">pts</span></div>
        </button>
      ))}

      <button className="primary wide big-btn" onClick={() => go('new')}>+ Nouveau match</button>

      <div className="segmented tabs">
        <button className={tab === 'matches' ? 'on' : ''} onClick={() => setTab('matches')}>Matchs</button>
        <button className={tab === 'season' ? 'on' : ''} onClick={() => setTab('season')}>Saison</button>
      </div>
      {tab === 'matches' ? <MatchList /> : <Season />}
    </div>
  );
}
