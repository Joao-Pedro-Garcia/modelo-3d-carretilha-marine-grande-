import type { ReactNode } from 'react';
import type { Confidence } from '../../types';
import { CONF_COLOR, CONF_HELP, CONF_LABEL, CONF_SHORT } from '../../utils/confidence';
import { useReelStore } from '../../store/useReelStore';

export function ConfBadge({ c, long }: { c: Confidence; long?: boolean }) {
  return (
    <span className="conf-badge" style={{ borderColor: CONF_COLOR[c], color: CONF_COLOR[c] }} title={CONF_HELP[c]}>
      {long ? CONF_LABEL[c] : CONF_SHORT[c]}
    </span>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Toasts() {
  const toasts = useReelStore((s) => s.toasts);
  const dismiss = useReelStore((s) => s.dismissToast);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`} onClick={() => dismiss(t.id)}>{t.text}</div>
      ))}
    </div>
  );
}

export function Toggle({ on, onClick, children, title }: { on: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button className={`tbtn ${on ? 'on' : ''}`} onClick={onClick} title={title} aria-pressed={on}>
      {children}
    </button>
  );
}
