import { useEffect } from 'react';
import { TopBar } from './components/interface/TopBar';
import { ComponentList } from './components/component-list/ComponentList';
import { InfoPanel } from './components/interface/InfoPanel';
import { Viewer } from './components/viewer3d/Viewer';
import { ViewToolbar } from './components/controls/ViewToolbar';
import { DisassemblyPanel } from './components/disassembly/DisassemblyPanel';
import { AssemblyPanel } from './components/assembly/AssemblyPanel';
import { ExplorePanel } from './components/interface/ExplorePanel';
import { Workbench } from './components/workbench/Workbench';
import { PhotoRecord } from './components/photo-record/PhotoRecord';
import { Toasts } from './components/interface/Common';
import { useReelStore } from './store/useReelStore';
import { usePhotoStore } from './services/photoStore';
import { useShortcuts } from './hooks/useShortcuts';
import { validateSequences } from './data/assembly-sequence/derive';

export default function App() {
  const mode = useReelStore((s) => s.mode);
  const leftOpen = useReelStore((s) => s.leftOpen);
  const rightOpen = useReelStore((s) => s.rightOpen);
  const bottomOpen = useReelStore((s) => s.bottomOpen);
  const set = useReelStore((s) => s.set);
  useShortcuts();

  useEffect(() => {
    usePhotoStore.getState().load();
    // enquadramento inicial adaptado à tela (celular em pé precisa de mais distância)
    setTimeout(() => useReelStore.getState().camera('iso'), 50);
    const errs = validateSequences();
    if (errs.length) console.error('Inconsistências na sequência:', errs);
  }, []);

  // no celular, abrir o painel da peça ao selecionar
  const selectedId = useReelStore((s) => s.selectedId);
  useEffect(() => {
    if (selectedId && window.innerWidth <= 900) set({ leftOpen: false });
  }, [selectedId, set]);

  const fullView = mode === 'bancada' || mode === 'registro';

  return (
    <div className={`app ${leftOpen ? 'l-open' : ''} ${rightOpen ? 'r-open' : ''}`}>
      <TopBar />
      <main className="main">
        {leftOpen && !fullView && <ComponentList />}
        <section className="center-col">
          <div className="viewer-area" style={{ visibility: fullView ? 'hidden' : 'visible' }}>
            <Viewer active={!fullView} />
            {!fullView && <ViewToolbar />}
          </div>
          {!fullView && (
            <div className={`bottom ${bottomOpen ? '' : 'collapsed'}`}>
              <button className="bottom-toggle" onClick={() => set({ bottomOpen: !bottomOpen })}>{bottomOpen ? '▾ Recolher painel' : '▴ Etapas / comparação'}</button>
              {bottomOpen && (mode === 'desmontagem' ? <DisassemblyPanel /> : mode === 'montagem' ? <AssemblyPanel /> : <ExplorePanel />)}
            </div>
          )}
          {mode === 'bancada' && <Workbench />}
          {mode === 'registro' && <PhotoRecord />}
        </section>
        {rightOpen && !fullView && <InfoPanel />}
      </main>
      <Toasts />
    </div>
  );
}
