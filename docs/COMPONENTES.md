# Catálogo de componentes e confiabilidade

Fonte de dados: `src/data/components/parts.ts` (peças) e `src/data/components/provenance.ts` (procedência).
Referências: 8 fotos da unidade real (`public/references/ref-01…08`) e 5 capturas de uma **Caster 200 3BI**
de terceiros (`public/references/caster200/`), usadas só como referência de arquitetura.

A tabela completa — peça por peça, com classe A/B/C/D, as quatro origens da informação separadas
(observado na C200 / confirmado na 400 / documentação / inferência), diferença e alteração no 3D — está em
**[`AUDITORIA-CASTER200-400.md`](AUDITORIA-CASTER200-400.md)**, gerada dos dados com `npm run docs:auditoria`.
No aplicativo: menu ⋮ → **Auditoria Caster 200 → 400**, e a seção **Procedência** no painel de cada peça.

## Níveis de confiança (posição/forma no modelo 3D)

- **N1 — confirmado:** visto em fotografia da sua unidade.
- **N2 — provável:** visto na C200 ou citado em ficha técnica da 400; não visto na sua unidade.
- **N3 — provisório:** inferido; forma e posição ilustrativas.

## Classes da auditoria C200 → C400

- **A — compartilhada e confirmada:** coroa (reposição anunciada como comum 400/200) e unha da guia (kits 400/200).
- **B — diferente e confirmada:** carretel (190 m × 140 m em 0,40 mm), braço da manivela (fileira de furos
  pequenos na 400), barra de polegar ("CA400 3BiL").
- **C — precisa de adaptação:** arquitetura vista na C200 e presente na 400, com dimensões não medidas.
- **D — não confirmada:** peça vista só na C200 ou inferida.

## Mudanças desta revisão (adaptação C200 → 400)

- Removidos: "anti-retorno" genérico e "terceiro rolamento (hipótese)". Entra o **rolamento de roletes**
  (ficha técnica: 2 de esferas + 1 de roletes, anti-reverso infinito).
- Novas peças (vistas na C200): capa da porca com emblema (confirmada na 400, ref-08) e seu parafuso,
  arruela-trava, arruela fina, placa de furo retangular, placa-ponte triangular, mecanismo da catraca,
  placa-came da embreagem, disco com 2 molas do pinhão e bucha do sem-fim.
- Coroa e pinhão em nylon branco; porca da manivela em latão; 3 arruelas sob a estrela (1 redonda + 2 oblongas);
  2 discos de atrito na regulagem (preto + bege); freio centrífugo com 2 pastilhas; emblema dourado movido
  do braço para a capa da porca; rótulo "CA400 3BiL".
- Sequência de desmontagem: 27 etapas (antes 22).

## Precisam de novas referências (prioridade)

1. Foto do interior da tampa do lado da manivela **da sua 400** logo após retirá-la: confirma placa-ponte,
   coroa de nylon, pinhão, came da embreagem e posição do rolamento de roletes.
2. Interior da tampa oposta: quantidade de pastilhas do freio centrífugo e o que o seletor curvo aciona.
3. Fixação da manivela da sua 400: parafuso da capa, arruela-trava, arruela fina, placa retangular.
4. Ordem e sentido das arruelas sob a estrela.
5. Medidas reais (paquímetro) para substituir as proporções ilustrativas — principalmente largura do chassi
   e diâmetro do carretel, que devem diferir da 200.
6. Manual "Marine Sports Caster 200‑400 3BI" (não acessível neste ambiente).
