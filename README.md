# Simulador 3D interativo — Marine Sports Caster 400 3BI

Bancada técnica 3D para estudar, desmontar virtualmente, documentar a desmontagem real e remontar a
carretilha **Marine Sports Caster 400 3BI** (relação 5,3:1) — unidade com barra **"CA400 3BiL"**, versão L (manivela à esquerda). Roda localmente no navegador (desktop e Android),
sem serviços pagos e sem internet após o carregamento.

> ⚠️ **Confiabilidade.** A geometria é procedural, com proporções aproximadas a partir das 8 fotografias da
> unidade real (`public/references/`). A arquitetura interna foi adaptada, peça por peça, de capturas de uma
> Caster 200 3BI de terceiros (ver [auditoria](docs/AUDITORIA-CASTER200-400.md)). **Nenhuma dimensão, tolerância, torque, material ou especificação de
> lubrificação é fornecida.** Cada peça tem um nível de confiança (N1 confirmado · N2 provável · N3 provisório)
> e etapas não confirmadas são marcadas como **DEMONSTRAÇÃO VIRTUAL**.

## Executar

Requisitos: Node.js 18+.

```bash
npm install
npm run dev        # http://localhost:5173  (também acessível na rede local, ex.: pelo celular)
```

Versão de produção (pasta `dist/`, pode ser servida por qualquer servidor estático):

```bash
npm run build
npm run preview    # http://localhost:4173
```

Para usar no **celular Android**: rode `npm run dev` no computador, conecte o celular à mesma rede Wi‑Fi e abra
o endereço "Network" que o Vite mostrar (ex.: `http://192.168.0.10:5173`).

## Modos

| Modo | O que faz |
|---|---|
| **Exploração** | Girar 360°, zoom, vistas (frente, trás, topo, base, laterais), selecionar, arrastar e girar peças (gizmo ou botões de ajuste fino), ocultar/exibir, restaurar, vista explodida progressiva, transparência, corte, rolamentos, cor por confiança, números, comparação com o original. |
| **Desmontagem** | 27 etapas com dependências mecânicas (adaptadas da Caster 200). Etapa bloqueada não pode ser executada. Reproduzir/pausar, controle manual da separação (controle deslizante), confirmar retirada, restaurar, destacar peça, visualizar encaixe, recolocar etapa. |
| **Montagem** | Sequência inversa derivada automaticamente. Arraste a peça até o fantasma azul; o sistema mede distância e ângulo, detecta peça invertida, ordem errada e caminho obstruído. A instalação só é aceita quando alinhada (nada encaixa sozinho). Estados: não instalada · em posicionamento · alinhada · instalada · verificação necessária. |
| **Bancada** | Peças retiradas agrupadas, com número, foto, modelo 3D manipulável, conservação, localização, etapa, pose original e relacionadas. |
| **Registro fotográfico** | Fotografar/adicionar fotos (arquivo original, sem recompressão, salvo no IndexedDB) vinculadas a etapa, componente, posição, orientação, peças próximas e observações. Comparação **Foto real × Modelo 3D**. |

Também: desfazer/refazer (Ctrl+Z / Ctrl+Y), histórico de operações, salvamento automático (localStorage +
IndexedDB), exportar/importar projeto em JSON (com ou sem fotos), reinicialização da cena.

Atalhos: `M` mover · `R` girar · `H` ocultar · `F` focar · `Esc` desmarcar · `Espaço` pausar animação.

## Documentação técnica

- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — estrutura de pastas, estado, cena 3D, fluxo de dados.
- [`docs/COMPONENTES.md`](docs/COMPONENTES.md) — catálogo de peças, níveis de confiança e o que falta confirmar.
- [`docs/AUDITORIA-CASTER200-400.md`](docs/AUDITORIA-CASTER200-400.md) — auditoria Caster 200 → 400 (classes A/B/C/D, fontes). Gerada com `npm run docs:auditoria`.
- [`docs/ATUALIZAR-DADOS.md`](docs/ATUALIZAR-DADOS.md) — como corrigir peças, sequências e adicionar modelos GLB.
