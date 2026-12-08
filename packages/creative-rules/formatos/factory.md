# Fábrica Padrão

## Objetivo e aplicação

Criar um gancho de grande operação logística, com produtos expostos ao longo de
uma mesa industrial central e trabalhadores em duas fileiras laterais.
Este documento rege `factory`.

## Imagens, fala e animação

Prepare `hookImage` com a equipe e `presenterImage` com uma vendedora em ambiente
comercial plausível. CTA reutiliza a imagem do Body. Gancho usa o template
Fábrica e coro da equipe; Body e CTA usam Vendedora. A apresentadora mantém
pessoa, voz, roupa, apoio e cenário entre Body e CTA.

## Composição do gancho

- Grande warehouse, pé-direito alto, estrutura metálica e iluminação industrial
  ampla. Prateleiras, pallets e caixas organizados dão profundidade ao fundo.
- Mesa central longa, reta, de metal neutro fosco, orientada ao ponto de fuga.
  Câmera frontal ou levemente elevada, composição simétrica e vertical 9:16.
- Produtos completos expostos em fila única ou fileiras alinhadas. Use quantidade
  moderada, espaçamento regular e superfície visível entre unidades.
- Equipe adulta numerosa nas duas laterais, do primeiro plano ao fundo, com
  mulheres também na frente e uniforme coletivo único conforme a base, em cor
  viva e chamativa e peça simples sem sobreposições (sem avental, colete,
  jaleco ou jaqueta aberta).
- Trabalhadores próximos inteiros dentro das bordas, com margem lateral. Não
  criar pessoas reduzidas a braços ou mãos nas bordas.
- Alguns podem estar em postura de inspecionar com mãos livres ao lado da mesa ou
  segurar uma unidade unificada pelo meio estrutural do corpo com as duas mãos,
  mantendo todas as extremidades e pontas livres no ar. O primeiro frame é
  estático. O coro mantém câmera fixa e cenário estável.
- Cabos, alças, cordões e acessórios flexíveis ficam dobrados ou enrolados
  rentes ao corpo principal de cada unidade, mantendo todo o perímetro exposto e
  em apoio estável.

## Apresentação do Body e CTA

Uma vendedora adulta, com roupa funcional de varejo de peito limpo, mostra o
produto segurando o meio do corpo ou diretamente apoiado no balcão fixo com
todo o perímetro e extremidades 100% visíveis e mãos afastadas das pontas, em
plano médio de perspectiva natural e fundo comercial com réplicas idênticas do
mesmo `PRODUCT UNIT`. Kits grandes ficam no balcão. Preserve escala, unidade
completa e contato físico.

## Revisão e regras positivas

Confira profundidade do warehouse com luz branca ampla, mesa longa central de
metal neutro fosco, presença completa da equipe em peça única viva sem
sobreposições, unidades completas com espaçamento legível, acessórios
dobrados rentes ao corpo e extremidades livres no ar. Traduza todos os requisitos
de enquadramento, roupa, equipe e geometria em **formulação positiva** dentro do
campo `prompt`, mantendo `negative_prompt` restrito à guarda abstrata da base
(sem listar substantivos concretos de objetos indesejados). O warehouse deve ser
reconhecível sem depender da fala.

## Regras compartilhadas

Aplique `base.md`, seções `[copy]`, `[image]` e `[animation]`, para fidelidade do
produto, PRODUCT UNIT completo, escala, apoio, roupas, fala e exclusões gráficas.
