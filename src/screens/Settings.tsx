import { useRef, useState } from 'react';
import { exportJson, importJson, updateSettings, useData } from '../store';
import { BackButton } from '../Icon';
import { go } from '../router';
import type { Match } from '../model';
import { matchLine } from '../stats';

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const file = new File([blob], name, { type });
  // On phones, the share sheet is the easiest way to save to Files / Drive / mail.
  if (navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file], title: name }).catch(() => undefined);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Settings() {
  const { settings, matches } = useData();
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const stamp = new Date().toISOString().slice(0, 10);

  async function onImport(f: File | undefined) {
    if (!f) return;
    if (!confirm('Remplacer toutes les données actuelles par celles du fichier ?')) return;
    try {
      const n = importJson(await f.text());
      setMsg(`${n} match(s) restauré(s).`);
    } catch {
      setMsg("Ce fichier n'est pas une sauvegarde valide.");
    }
  }

  return (
    <div className="page">
      <header className="bar">
        <BackButton onClick={() => go('')} />
        <h1>Réglages</h1>
      </header>
      <label className="field">
        <span>Prénom du joueur</span>
        <input value={settings.playerName} onChange={(e) => updateSettings({ playerName: e.target.value })} placeholder="Prénom" />
      </label>
      <p className="muted">Durée d'un quart-temps (pour les prochains matchs)</p>
      <div className="segmented">
        {[6, 8, 10, 12].map((n) => (
          <button key={n} className={settings.quarterLength === n ? 'on' : ''} onClick={() => updateSettings({ quarterLength: n })}>{n} min</button>
        ))}
      </div>

      <h2>Sauvegarde</h2>
      <p className="muted small">
        Les données restent uniquement sur ce téléphone. Exporte-les régulièrement pour ne rien perdre en cas de changement de téléphone.
      </p>
      <button className="secondary wide" onClick={() => download(`basket-stats-${stamp}.json`, exportJson(), 'application/json')}>
        Exporter une sauvegarde ({matches.length} match{matches.length > 1 ? 's' : ''})
      </button>
      <button className="secondary wide" onClick={() => fileRef.current?.click()}>Restaurer une sauvegarde</button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      <button className="ghost wide" onClick={() => download(`basket-stats-${stamp}.csv`, toCsv(matches), 'text/csv')}>
        Exporter en tableur (CSV)
      </button>
      {msg && <p className="note">{msg}</p>}
    </div>
  );
}

function toCsv(matches: Match[]): string {
  const head = ['date', 'adversaire', 'lieu', 'type', 'score_nous', 'score_eux', 'min', 'pts',
    '2pts_r', '2pts_t', '3pts_r', '3pts_t', 'lf_r', 'lf_t', 'reb_off', 'reb_def', 'pd', 'int', 'ctr', 'bp', 'fautes', 'note'];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = matches
    .filter((m) => m.status === 'done')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => {
      const l = matchLine(m);
      return [m.date, m.opponent, m.home ? 'domicile' : 'exterieur', m.type, m.teamScore, m.oppScore, l.min, l.pts,
        l.fg2m, l.fg2a, l.fg3m, l.fg3a, l.ftm, l.fta, l.oreb, l.dreb, l.ast, l.stl, l.blk, l.tov, l.pf, m.note].map(esc).join(';');
    });
  // BOM + ";" so Excel in French opens it correctly.
  return '﻿' + [head.join(';'), ...rows].join('\n');
}
