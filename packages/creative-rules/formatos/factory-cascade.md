# Fábrica Cascata

## Objetivo e aplicação

Criar um gancho de impacto visual com uma única apresentadora sentada em uma
montanha de unidades na boca de uma calha metálica inclinada com aproximação da
câmera, seguido pela apresentação no balcão branco em corredor alto do warehouse
no Body e no CTA (que reutiliza diretamente a imagem do Body). Este documento
rege `factory-cascade`.

## Imagens, fala e animação

Prepare duas imagens por variação: `hookImage` (Gancho na calha com montanha de
produtos) e `presenterImage` (Body no balcão branco em corredor alto do
warehouse). O CTA reutiliza diretamente `presenterImage`.

Use o template `Fábrica Cascata` no Gancho (voz individual da apresentadora
sentada na pilha com calha em movimento e push-in suave da câmera) e o template
`Vendedora` no Body e no CTA, preservando a mesma apresentadora, voz e estilo
vibrante de roupa sem crachás nem lanyards nos três takes.

## Composição e estilo visual do gancho

- **Câmera e plano inicial:** plano frontal amplo e levemente elevado
  (`high-angle frontal shot`) centralizado na apresentadora sentada em meio a
  uma montanha contínua de `PRODUCT UNITS` idênticos, que cobre o piso ao redor
  e as duas laterais do quadro.
- **Calha de descarga ao centro-topo:** logo atrás dela, uma calha/bica metálica
  inclinada larga de aço inox desce do topo central carregada com fileiras de
  unidades do mesmo produto despejando na pilha ao redor dela.
- **Apresentadora e produto:** uma única mulher adulta sentada no centro da
  pilha com as pernas juntas à frente, vestindo uniforme em peça única de cor
  viva e chamativa de peito limpo (por exemplo, macacão fechado ou conjunto
  uniforme fechado em cor intensa). Ela segura um único `PRODUCT UNIT` completo,
  unificado e rígido na altura do peito **com as duas mãos segurando juntas
  apenas o meio estrutural do corpo**, mantendo as peças unidas em bloco único,
  todos os acessórios flexíveis (alças, cordões, cabos) dobrados rentes ao
  corpo e todas as extremidades e pontas 100% visíveis e livres no ar.
- **Galpão ao fundo:** estrutura industrial alta com vigas metálicas ao fundo
  fora de foco, com a apresentadora sozinha em primeiro plano em luz branca
  industrial nítida.

## Apresentação e estilo visual do Body e CTA

- **Corredor alto de warehouse:** a mesma apresentadora aparece de pé atrás de um
  **balcão branco fosco reto e horizontal** no centro de um corredor alto de
  warehouse, ladeado nos dois lados por prateleiras/racks industriais altos
  lotados de caixas e paletes até o teto.
- **Uniforme:** mesma apresentadora com polo ou camiseta funcional de peça única
  na mesma cor viva da equipe (sem crachás, sem lanyards, sem sobreposições).
- **Produtos no balcão:** uma unidade completa (`PRODUCT UNIT`) centralizada
  sobre o balcão branco à frente dela em orientação estável com acessórios
  flexíveis dobrados rentes ao corpo e todas as extremidades 100% visíveis no
  ar livre (com as mãos da apresentadora apoiadas ao lado nas bordas do balcão),
  acompanhada por réplicas idênticas espaçadas nas laterais do balcão.
- **Continuidade no CTA:** o CTA reutiliza diretamente `presenterImage` e aplica
  o template `Vendedora`, mantendo pessoa, roupa, balcão, corredor e produto
  rígido com gestos sutis ao lado da peça apoiada.

## Movimento, revisão e regras positivas

No Gancho, a câmera inicia no enquadramento amplo da calha e executa um push-in
contínuo e suave até plano médio-próximo no rosto da apresentadora e no produto
rígido que ela segura firme pelo meio com as duas mãos, enquanto unidades
idênticas descem suavemente pela calha atrás dela; a fala pertence
exclusivamente a essa apresentadora (sem coro). No Body e no CTA, o produto
permanece rígido sobre o balcão fixo com gestos sutis ao lado do meio da peça,
preservando todas as pontas e bordas descobertas.

Confira continuidade da mesma apresentadora e da cor viva entre Gancho e
Body/CTA, calha + montanha do mesmo `PRODUCT UNIT` no Gancho, balcão branco no
corredor alto no Body/CTA, uniforme em peça única limpo e extremidades expostas.
Descreva positivamente todos esses requisitos no campo `prompt`, mantendo
`negative_prompt` restrito à guarda abstrata da base (sem listar substantivos
concretos de objetos indesejados).

## Regras compartilhadas

Aplique `base.md`, seções `[copy]`, `[image]` e `[animation]`, para copy padrão,
fidelidade do produto, PRODUCT UNIT completo, escala, apoio, roupas, fala e
exclusões gráficas.
