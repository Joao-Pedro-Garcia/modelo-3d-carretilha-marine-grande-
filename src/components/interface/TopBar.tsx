import { useRef, useState } from 'react';
import { useReelStore } from '../../store/useReelStore';
import type { Mode } from '../../types';
import { exportProject, importProject } from '../../services/projectIO';
import { Modal } from './Common';
import { validateSequences } from '../../data/assembly-sequence/derive';
import { AuditModal } from './Provenance';

const MODES: { id: Mode; label: string; short: string }[] = [
  { id: 'livre', label: 'Exploração', short: 'Explorar' },
  { id: 'desmontagem', label: 'Modo Desmontagem', short: 'Desmontar' },
  { id: 'montagem', label: 'Modo Montagem', short: 'Montar' },
  { id: 'bancada', label: 'Bancada de Componentes', short: 'Bancada' },
  { id: 'registro', label: 'Registro Fotográfico', short: 'Fotos' },
];

export function TopBar() {
  const mode = useReelStore((s) => s.mode);
  const setMode = useReelStore((s) => s.setMode);
  const undo = useReelStore((s) => s.undo);
  const redo = useReelStore((s) => s.redo);
  const canUndo = useReelStore((s) => s.past.length > 0);
  const canRedo = useReelStore((s) => s.future.length > 0);
  const set = useReelStore((s) => s.set);
  const leftOpen = useReelStore((s) => s.leftOpen);
  const rightOpen = useReelStore((s) => s.rightOpen);
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState<null | 'historico' | 'sobre' | 'reiniciar' | 'auditoria'>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useReelStore((s) => s.toast);

  return (
    <header className="topbar">
      <button className={`icon-btn ${leftOpen ? 'on' : ''}`} title="Lista de componentes" onClick={() => set({ leftOpen: !leftOpen })}>☰</button>
      <div className="brand">
        <strong>CASTER 400 3BI(L)</strong>
        <span>Bancada técnica 3D</span>
      </div>
      <nav className="modes">
        {MODES.map((m) => (
          <button key={m.id} className={`mode-btn ${mode === m.id ? 'active' : ''}`} onClick={() => setMode(m.id)} title={m.label}>
            <span className="long">{m.label}</span>
            <span className="short">{m.short}</span>
          </button>
        ))}
      </nav>
      <div className="top-actions">
        <button className="icon-btn" disabled={!canUndo} onClick={undo} title="Desfazer (Ctrl+Z)">↶</button>
        <button className="icon-btn" disabled={!canRedo} onClick={redo} title="Refazer (Ctrl+Y)">↷</button>
        <div className="menu-wrap">
          <button className="icon-btn" onClick={() => setMenu(!menu)} title="Projeto">⋮</button>
          {menu && (
            <div className="menu" onClick={() => setMenu(false)}>
              <button onClick={() => useReelStore.getState().restoreAll()}>Voltar à configuração montada</button>
              <button onClick={() => setModal('reiniciar')}>Reinicializar a cena…</button>
              <hr />
              <button onClick={() => exportProject(true).then(() => toast('Projeto exportado (com fotos).', 'ok')).catch((e) => toast(String(e), 'error'))}>Exportar projeto (com fotos)</button>
              <button onClick={() => exportProject(false).then(() => toast('Projeto exportado (sem fotos).', 'ok'))}>Exportar projeto (sem fotos)</button>
              <button onClick={() => fileRef.current?.click()}>Importar projeto…</button>
              <hr />
              <button onClick={() => setModal('historico')}>Histórico de operações</button>
              <button onClick={() => setModal('auditoria')}>Auditoria Caster 200 → 400</button>
              <button onClick={() => setModal('sobre')}>Sobre / confiabilidade</button>
            </div>
          )}
        </div>
        <button className={`icon-btn ${rightOpen ? 'on' : ''}`} title="Informações da peça" onClick={() => set({ rightOpen: !rightOpen })}>ⓘ</button>
      </div>
      <input
        ref={fileRef} type="file" accept="application/json,.json" hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const replace = confirm('Substituir as fotos atuais pelas do arquivo? (Cancelar = adicionar às existentes)');
            await importProject(f, replace);
            toast('Projeto importado.', 'ok');
          } catch (err) {
            toast('Falha ao importar: ' + (err as Error).message, 'error');
          }
        }}
      />
      {modal === 'historico' && <HistoryModal onClose={() => setModal(null)} />}
      {modal === 'sobre' && <AboutModal onClose={() => setModal(null)} />}
      {modal === 'auditoria' && <AuditModal onClose={() => setModal(null)} />}
      {modal === 'reiniciar' && (
        <Modal title="Reinicializar a cena" onClose={() => setModal(null)}>
          <p>Todas as peças voltam à posição montada, as etapas são reiniciadas e os efeitos de visualização desligados.</p>
          <p>São preservados: estado de conservação, observações das peças e fotografias. A operação pode ser desfeita (↶).</p>
          <div className="row gap">
            <button className="btn primary" onClick={() => { useReelStore.getState().resetScene(); setModal(null); }}>Reinicializar</button>
            <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
          </div>
        </Modal>
      )}
    </header>
  );
}

function HistoryModal({ onClose }: { onClose: () => void }) {
  const log = useReelStore((s) => s.log);
  return (
    <Modal title={`Histórico de operações (${log.length})`} onClose={onClose}>
      {log.length === 0 && <p className="muted">Nenhuma operação registrada.</p>}
      <ol className="history" reversed>
        {[...log].reverse().map((h, i) => (
          <li key={i}><time>{new Date(h.t).toLocaleString('pt-BR')}</time> {h.text}</li>
        ))}
      </ol>
    </Modal>
  );
}

function AboutModal({ onClose }: { onClose: () => void }) {
  const errs = validateSequences();
  return (
    <Modal title="Sobre o simulador e confiabilidade" onClose={onClose}>
      <p><strong>Modelo:</strong> Marine Sports Caster 400 3BI — relação 5,3:1 (confirmada na tampa). Sua unidade tem a barra de polegar <b>"CA400 3BiL"</b>: versão <b>L (manivela à esquerda)</b> — o modelo 3D já representa a manivela à esquerda.</p>
      <p>Geometria 3D procedural, com proporções aproximadas a partir das 8 fotografias da sua unidade. A arquitetura interna foi adaptada de capturas de uma <b>Caster 200 3BI</b> (vídeo de terceiros), peça por peça — ver “Auditoria Caster 200 → 400” no menu. <strong>Nenhuma dimensão, tolerância, torque, material ou especificação de lubrificação</strong> é fornecida: não há documentação confirmada.</p>
      <p>O manual Marine Sports Caster 200‑400 3BI (2018) não pôde ser obtido durante o desenvolvimento. Ao obtê-lo, atualize <code>src/data</code> conforme <code>docs/ATUALIZAR-DADOS.md</code>.</p>
      <ul>
        <li><b style={{ color: '#3fbf6a' }}>N1 — Confirmado</b>: visto em fotografia real.</li>
        <li><b style={{ color: '#e0aa2a' }}>N2 — Provável</b>: mecanismo equivalente; não confirmado na sua unidade.</li>
        <li><b style={{ color: '#e0533f' }}>N3 — Provisório</b>: representação ilustrativa.</li>
      </ul>
      <p>Etapas marcadas como <b>DEMONSTRAÇÃO VIRTUAL</b> têm ordem/peça não confirmada. A sequência só deve ser considerada validada após confirmação na peça real.</p>
      <p><strong>Verificação automática das dependências:</strong> {errs.length === 0 ? 'nenhuma inconsistência encontrada.' : errs.join('; ')}</p>
    </Modal>
  );
}
