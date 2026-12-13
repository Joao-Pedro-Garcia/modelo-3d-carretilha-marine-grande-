import { useEffect } from 'react';
import { useReelStore } from '../store/useReelStore';

/** Atalhos de teclado (ignorados enquanto se digita em campos). */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const s = useReelStore.getState();
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); s.undo(); return; }
      if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); s.redo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === 'escape') s.set({ selectedId: null, isolateId: null });
      else if (k === 'm') s.set({ transformMode: 'translate' });
      else if (k === 'r') s.set({ transformMode: 'rotate' });
      else if (k === 'h' && s.selectedId) s.toggleHidden(s.selectedId);
      else if (k === 'f' && s.selectedId) s.camera('foco');
      else if (k === ' ' && s.anim) { e.preventDefault(); s.playPause(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
