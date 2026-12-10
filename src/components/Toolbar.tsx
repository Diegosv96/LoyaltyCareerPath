import { useRef, useState } from 'react';
import { useProgress } from '../hooks/useProgress.tsx';
import { PRIORITY_LABEL, PRIORITY_ORDER, STATUS_LABEL } from '../lib/roadmap.ts';
import type { Priority } from '../types.ts';
import { StatusIcon, TypeIcon } from './Icons.tsx';

interface ToolbarProps {
  hidden: ReadonlySet<Priority>;
  onTogglePriority: (p: Priority) => void;
}

export function Toolbar({ hidden, onTogglePriority }: ToolbarProps) {
  const { exportJson, importJson, reset } = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const download = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loyalty-path-progreso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Progreso exportado.');
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const count = importJson(await file.text());
      setMessage(`Progreso importado (${count} elementos).`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No se pudo importar el archivo.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onReset = () => {
    if (window.confirm('¿Seguro que quieres borrar todo tu progreso? No se puede deshacer.')) {
      reset();
      setMessage('Progreso borrado.');
    }
  };

  return (
    <div className="toolbar">
      <div className="toolbar__inner">
        <div className="toolbar__group" role="group" aria-label="Mostrar prioridades">
          <span className="toolbar__label">Mostrar:</span>
          {PRIORITY_ORDER.map((p) => (
            <button
              key={p}
              type="button"
              className={`filter filter--${p}`}
              aria-pressed={!hidden.has(p)}
              onClick={() => onTogglePriority(p)}
            >
              <span className="filter__swatch" aria-hidden="true" />
              {PRIORITY_LABEL[p]}
            </button>
          ))}
        </div>

        <div className="toolbar__group">
          <button type="button" className="button" onClick={download}>
            Exportar
          </button>
          <button type="button" className="button" onClick={() => fileRef.current?.click()}>
            Importar
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <button type="button" className="button button--danger" onClick={onReset}>
            Reiniciar
          </button>
        </div>
      </div>

      <details className="legend">
        <summary>Leyenda</summary>
        <div className="legend__content">
          <ul>
            {(['in-progress', 'done', 'skipped'] as const).map((s) => (
              <li key={s}>
                <StatusIcon status={s} className={`legend__status legend__status--${s}`} /> {STATUS_LABEL[s]}
              </li>
            ))}
          </ul>
          <ul>
            <li>
              <TypeIcon type="module" /> Módulo de Trailhead
            </li>
            <li>
              <TypeIcon type="project" /> Proyecto práctico
            </li>
            <li>
              <TypeIcon type="docs" /> Documentación
            </li>
          </ul>
          <p>
            Las líneas discontinuas y las cajas con borde discontinuo indican temas recomendados u opcionales.
          </p>
        </div>
      </details>

      <p className="visually-hidden" role="status" aria-live="polite">
        {message}
      </p>
      {message && (
        <p className="toolbar__message" aria-hidden="true">
          {message}
        </p>
      )}
    </div>
  );
}
