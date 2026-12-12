import { useState } from 'react';
import { Icon } from '../Icon';

interface Props {
  title: string;
  max: number;
  initial: number;
  onSave: (min: number) => void;
  onCancel: () => void;
}

export function MinutesSheet({ title, max, initial, onSave, onCancel }: Props) {
  const [v, setV] = useState(Math.min(max, Math.max(0, initial)));
  const set = (n: number) => setV(Math.min(max, Math.max(0, n)));
  return (
    <div className="sheet-backdrop" onClick={onCancel}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <div className="stepper">
          <button className="secondary" onClick={() => set(v - 1)} aria-label="Moins"><Icon name="minus" size={30} /></button>
          <div className="stepper-value"><span className="big">{v}</span> <span className="muted">/ {max} min</span></div>
          <button className="secondary" onClick={() => set(v + 1)} aria-label="Plus"><Icon name="plus" size={30} /></button>
        </div>
        <div className="chips">
          <button className="chip" onClick={() => set(0)}>Pas joué</button>
          <button className="chip" onClick={() => set(Math.round(max / 2))}>Moitié</button>
          <button className="chip" onClick={() => set(max)}>Tout le QT</button>
        </div>
        <button className="primary wide" onClick={() => onSave(v)}>Valider</button>
        <button className="ghost wide" onClick={onCancel}>Revenir à la saisie</button>
      </div>
    </div>
  );
}
