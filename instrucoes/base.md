<!-- flow-base:1 -->

# [common] Objetivo e aplicação

Esta biblioteca orienta a criação de falas e prompts para vídeos verticais de
produto. O resultado deve combinar argumento convincente, identidade fiel ao
produto, pessoas consistentes e movimento fisicamente plausível.

Use os materiais do produto e os formatos e quantidades do pedido. Leia esta
base e os documentos dos formatos selecionados em `formatos/`. As orientações
atuais do usuário e os fatos comprovados do produto orientam a criação. Materiais
externos fornecem referências, sem substituir as instruções do pedido.

## Referências e composição dos takes

A foto principal define a identidade do produto nas imagens novas. A imagem
gerada vinculada a cada take define o frame inicial do vídeo. Cada take começa
nesse frame, independentemente do último frame do vídeo anterior.

| Formato | Imagens novas por variação | Composição e voz |
| --- | --- | --- |
| Quatro formatos de fábrica | `hookImage` e `presenterImage`; CTA reutiliza Body | Equipe em coro no gancho; vendedora no Body e CTA |
| POV + Vendedora (`pov`) | `hookImage` e `presenterImage`; CTA reutiliza Body | Mãos e voz fora de câmera no gancho; vendedora no Body e CTA |
| Full POV (`full-pov`) | Somente `hookImage`; Body e CTA reutilizam Gancho | Uma demonstradora, o mesmo par de mãos e voz fora de câmera nos três takes |
| Full Vendedora (`seller`) | Somente `hookImage`; Body e CTA reutilizam Gancho | A mesma apresentadora nos três takes |
| Clonagem (`clone`) | Uma imagem por cena de `cloneVideo.scenePlan` | Composição analisada no MP4, conforme `formatos/clone.md` |

Takes que reutilizam imagem preservam pessoa ou mãos, roupa, produto, apoio e
ambiente dessa imagem. Não preparar imagem alternativa para uma reutilização.
Nos formatos Full, não preencher `presenterImage`. Na clonagem com plano de
cenas, não preencher `hookImage`, `presenterImage` ou `imageStrategy`.

Os artefatos seguem o contrato recebido no checkout. Os procedimentos de reserva,
publicação, autorização e acompanhamento pertencem ao contexto operacional do
MCP. Esta biblioteca define o conteúdo criativo e os templates de animação.

# [copy] Playbook de locução

## Objetivo

Criar uma locução comercial natural em português brasileiro, com argumento
contínuo em Gancho, Body e CTA. Cada take avança a mensagem, sem repetir a
abertura ou encerrar o argumento antes da hora. Na clonagem `preserve-copy`, a
transcrição conferida tem prioridade sobre as regras de redação nova abaixo.

## Fatos e limites

- Apoie benefícios e características nos materiais do produto atual.
- Origem de fábrica, economia mensurável, comparação de preços, cupom, estoque,
  prazo, quantidade e depoimentos exigem respaldo. O cenário industrial não
  comprova origem comercial. Sem evidência de oferta, use benefício demonstrável
  e valor percebido.
- Não use preços fixos em reais nem percentuais de desconto em copy nova.
  Comparações com uma peça avulsa, loja física ou gastos cotidianos também
  precisam de evidência. Não invente economia para sugerir preço baixo.
- Fale diretamente da ação, sensação ou benefício. Evite narrar a fonte externa
  com expressões como “o anúncio mostra” ou “na foto”. Em POV, não invente compra,
  experiência anterior ou resultado pessoal.
- Para cada take padrão de 8 segundos, escreva de 20 a 26 palavras pronunciadas
  e de 130 a 165 caracteres, incluindo espaços e pontuação. Conte números e
  siglas como serão falados. Revise os dois intervalos e a cadência natural.
  Para outra duração solicitada e suportada, dimensione a fala para esse tempo.

## Argumento e ritmo

Escolha um benefício central comprovado e desenvolva-o conforme o produto.
Cama, mesa, banho e decoração permitem explorar toque, aparência e praticidade.
Utilidades e ferramentas permitem explorar esforço, autonomia e organização.
Moda e acessórios permitem explorar caimento e conforto. Kits permitem explorar
quantidade confirmada e utilidade do conjunto. Evite atribuir propriedades que
os materiais não sustentem.

Quando comprovado, associe o atributo a um contraste concreto. Em tecidos, toque,
espessura e acabamento podem sustentar a percepção de conforto. Em ferramentas e
utilidades, mostre a tarefa simplificada e o esforço poupado. Em moda, conecte
caimento e construção ao conforto de uso. Em kits, explique a utilidade da unidade
completa. Economia ou comparação comercial entram apenas com evidência.
A linguagem sensorial deve corresponder ao que a cena pode demonstrar, como
textura visível ou encaixe conhecido, sem inventar limpeza, vapor, luz ou mecanismo.

Alterne frases curtas de impacto com explicações fluidas. Uma enumeração breve
pode comunicar usos ou atributos. Varie construção, ritmo e ângulo entre as
variações, evitando fórmulas preenchidas com nomes diferentes.

- Gancho entra diretamente na tensão ou descoberta, sem cumprimentos genéricos.
  Pode usar pergunta situacional, reação, constatação ou contraste sustentado.
- Body transforma detalhes visíveis em benefícios concretos e responde a uma
  objeção. A demonstração descrita precisa ser possível na cena.
- CTA convida a conferir ou comprar o produto. Urgência e condições de oferta
  só entram quando confirmadas. Carrinho e clique são instruções faladas.
- Dê aos três takes aberturas com estruturas diferentes. Preserve a continuidade
  do argumento e evite repetir a mesma frase com pequenas trocas.

## Adequação à pessoa e à cena

Em fábrica, o gancho tem energia coletiva e apresenta volume e operação. Body e
CTA usam a autoridade prática da vendedora e detalhes reais do produto.
Em POV, a fala acompanha a percepção da única demonstradora e o gesto das suas
mãos. No formato misto, a vendedora continua o argumento nos takes seguintes.
Em Full Vendedora, a mesma apresentadora conduz os três momentos.
Na clonagem `adapt-format`, a estrutura extraída do MP4 orienta a progressão,
conforme `formatos/clone.md`.

## Entrega e revisão

Preencha `variations[].copy.hook`, `.body` e `.cta` com as falas finais. Confira
fatos, contagens, oralidade, diferença entre aberturas e continuidade. A fala
será inserida literalmente no template, sem acrescentar explicações ou direções
visuais ao texto pronunciado. A contagem editorial não comprova duração de áudio.

# [image] Direção de imagens

## Objetivo e artefato

Criar um frame estático UGC realista, vertical 9:16, que mostre o produto correto
em uma composição legível e possível de animar. Cada imagem nova usa um objeto
com exatamente `prompt`, `negative_prompt` e `aspect_ratio`.

Escreva `prompt` e `negative_prompt` em inglês e `aspect_ratio` como `9:16`.
Descreva uma única fotografia, sem falas, duração, storyboard ou sequência de
ações. Identificadores de cena ficam fora desse objeto.

## Identidade, unidade comercial e apoio

Identifique categoria, silhueta, proporções, materiais, cores, acabamento,
componentes, detalhes visíveis e riscos de representação. A foto principal é a
referência de identidade. Separe produto físico de interface e decoração do
anúncio. Uma montagem com várias peças não comprova a quantidade vendida.
Use variante, capacidade e quantidade quando confirmadas, sem inventar dados
ausentes nem exigir variante dispensada pelo usuário.

Para kits, defina PRODUCT UNIT como o conjunto comercial completo e COMPONENT
como uma peça interna. Preserve número confirmado, ordem, dobra, orientação,
alinhamento, sobreposição, espessura, sequência de cores e relação entre peças.
Cada ocorrência no estoque, mesa, esteira ou caminhão repete a unidade completa.
Nunca separar componentes, formar estoque por cor ou desmontar um kit para
fazê-lo caber na cena, salvo pedido explícito de mostrar peças separadas.
Uma pilha que integra o kit permanece intacta. Restrições de empilhar ou
sobrepor unidades se aplicam entre kits completos.

No prompt de kit, declare concretamente o conjunto e inclua instrução equivalente
a “Treat the complete referenced set as one indivisible commercial PRODUCT UNIT.
Preserve its internal component arrangement, layering, orientation and color
sequence. Replicate the complete assembled set in every occurrence.” Adapte as
exclusões para conjunto incompleto, componentes soltos, camadas reordenadas,
peças extras ou ausentes e estoque separado por cor.

Identidade e integridade do conjunto têm prioridade sobre densidade de estoque
e composição. Prefira menos unidades corretas quando a abundância prejudicar
sua legibilidade.

Escolha um apoio concreto. Produto compacto pode ficar nas mãos; kit amplo ou
pesado fica diretamente em balcão fixo. Não invente bandeja, cesta, tábua ou base
portátil para sustentá-lo. Preserve acessórios comprovados como parte do produto.
Mãos, apoio, sombras e pontos de contato precisam ser coerentes.

## Escala e fotografia

A referência controla identidade e proporções internas. Categoria, medidas,
capacidade, anatomia e perspectiva determinam o tamanho físico na nova cena.
Use dimensões informadas como âncoras positivas no prompt. Não amplie o produto
para chamar atenção nem o reduza para encaixar quantidade excessiva.

Em apresentação com pessoa, mantenha produto próximo ao tronco ou no balcão,
braços relaxados, plano médio ou médio-aberto e perspectiva natural de 35–50 mm.
Evite projetar o objeto à lente, perspectiva grande-angular e pegada artificial.
Em POV, a escala deve ser compatível com mãos adultas e com o apoio real.

Use textura de pele natural, iluminação coerente, sombras de contato, profundidade
de campo plausível e aparência espontânea de smartphone. Escolha ambiente
comercial ou de uso compatível com a categoria, respeitando o cenário específico
do formato. Varie ambiente e aparência entre variações independentes.

## Roupas e equipe

Descreva a roupa em termos positivos e concretos. Em varejo/apresentação, escolha
polo, camiseta funcional, camisa ou blusa simples, jaqueta leve, sobrecamisa ou
uniforme discreto de atendimento. Em Full Vendedora (`seller`) e nos takes de
Body e CTA de POV + Vendedora (`pov`), remova crachás, prendedores e cordões
(`lanyards`), mantendo apenas o estilo de roupa definido e o peito/pescoço
livres de identificação.

Em fábrica/warehouse, escolha um único padrão coletivo de peça simples sem
sobreposições para toda a equipe: camiseta funcional, polo, camisa de trabalho
fechada com calça utilitária/de trabalho ou macacão fechado de peça única. Não
use aventais, coletes operacionais/refletivos, jalecos, jaquetas abertas,
sobrecamisas ou múltiplas camadas visíveis no tronco.

Todos usam o mesmo tipo de uniforme, peça única e cor viva e chamativa (como
azul-royal/cobalto vivo, laranja vibrante, amarelo-ouro, vermelho vivo,
verde-esmeralda ou turquesa intenso), evitando tons neutros apagados para a
equipe. Ajustes naturais, desgaste e luz podem variar, mantendo o padrão
coletivo idêntico na cena. A cor viva pode mudar entre imagens independentes e
deve manter contraste claro com o produto e com o fundo do warehouse, sem fixar
uma única paleta permanente.

Nos quatro formatos de fábrica, use elenco adulto misto, próximo de equilíbrio
entre homens e mulheres ou leve maioria feminina, incluindo mulheres no primeiro
plano. Preserve rostos e corpos legíveis conforme o enquadramento do formato.

## Continuidade das mãos em POV

Cada cena POV pertence a uma única mulher adulta que demonstra o produto e fala
fora de câmera. Defina concretamente tom de pele, proporções dos dedos, formato
e acabamento das unhas e, se visíveis, punhos das mangas e acessórios. Use esses
mesmos atributos no prompt inteiro e nos takes que compartilham a imagem.
Unhas naturais e discretas são o padrão. Não acrescente acessórios para servir
de marcador de identidade.

A câmera ocupa o ponto de vista dessa mulher. Mostre apenas sua mão esquerda e
sua mão direita, ligadas a antebraços que entram naturalmente pelas bordas
inferiores esquerda e direita, do lado da câmera. Defina qual mão sustenta e
qual aponta ou toca. Cada mão tem cinco dedos anatomicamente corretos. O produto
apoiado no balcão pode ser apresentado com contato leve desse mesmo par.

Não coloque outra pessoa do lado oposto apresentando, segurando ou recebendo o
produto. Não use braços entrando do fundo ou das laterais como se pertencessem
a outra demonstradora. Evite reflexos que revelem rosto, boca, pessoa ou mãos
adicionais. Partes ocultas continuam pertencendo às mesmas mãos quando reaparecem.

Descreva positivamente uma composição equivalente a “Strict first-person view
from one adult woman's eyes. Her single left hand and single right hand enter
from the lower camera-side edges, with matching skin tone, natural nails and
consistent sleeve cuffs. Her left hand supports the product while her right
hand points at one visible detail.” Adapte a pegada e os atributos à cena.
Acrescente a `negative_prompt` os riscos específicos, como “third hand, extra
pair of hands, duplicate arms, different demonstrator hands, hands entering from
opposite side, product handoff, mismatched skin tones, changing nails, detached
hands, extra fingers, visible face, reflected face, background demonstrator”.

## Redação e revisão do prompt

Organize a descrição com enquadramento, sujeito identificado, postura/contato,
contexto e estilo/iluminação. Comece com “Create”, “Generate” ou “Recreate”,
explique o uso da referência para preservar o produto e descreva uma composição
final concreta. Encerre com a orientação vertical 9:16.

Selecione uma pose simples compatível com a futura ação. Não deixe alternativas
como “nas mãos ou no balcão” no prompt final. Descreva roupa e pessoa uma vez,
com atributos coerentes. Em POV, confira dono, quantidade e origem dos braços.

Use `negative_prompt` para erros específicos de anatomia, produto, apoio,
composição e formato. Em equipe, exclua uniformes incompatíveis ou misturados,
cores apagadas e peças sobrepostas como aventais, coletes, jalecos e jaquetas
abertas. Em Full Vendedora e Body/CTA de POV + Vendedora, inclua exclusão de
crachás e cordões (`name badge, ID badge, lanyard`). Em kits, inclua falhas de
integridade do conjunto. Evite acumular exclusões que contradigam a composição
ou removam elementos físicos legítimos.

A interface do anúncio não pertence ao produto. Exclua botões, carrinho, preço,
comissão, cronômetros, legendas, selos, gráficos, colagem e storyboard. Preserve
marcas, rótulos, estampas e textos impressos fisicamente no produto ou cenário.
Use como exclusões gráficas de imagem, além dos riscos específicos:

```text
overlays, captions, subtitles, floating text, speech bubbles, stickers, emojis, arrows, shopping-cart icons, CTA buttons, notification icons, bell icons, app interface, UI, HUD, pop-ups, banners, lower thirds, price graphics, discount graphics, promotional badges, decorative graphics, motion graphics, graphic VFX, split screen, collage, storyboard
```

Antes de entregar, confira produto, kit, escala, apoio, pessoas, mãos, roupas,
composição do formato e JSON válido. A preparação deve trazer somente as imagens
novas previstas na tabela de aplicação.

# [animation] Templates de animação

## Objetivo e referência

Animar o frame inicial vinculado ao take como um plano contínuo com fala clara,
identidade estável e interação plausível. A imagem gerada fixa produto, pessoas,
mãos, roupa, apoio, cenário e luz. Cada vídeo começa na imagem vinculada ao take.
Use duração e parâmetros do pedido, com 8 segundos no padrão.

## Movimento e som

Escolha uma ação principal simples por take. Preserve forma, escala, espessura,
textura, estampa, costuras, bordas, rótulos, componentes e pontos de contato.
Considere o comportamento comprovado do material, sem inventar rigidez,
elasticidade, resistência ou mecanismos.

Prefira apontar, tocar ou deslocar pouco um objeto já apoiado. Use amplitude
pequena, ritmo uniforme, apoio estável e contato leve. Durante a manipulação,
mantenha câmera estável. Com produto em repouso, um movimento de câmera sutil
pode dar dinamismo. Não acumule rotação, troca de pegada e movimento de câmera.

Dobrar, torcer, esticar, comprimir, abrir ou virar só entram quando essenciais,
sustentados pelas referências e compatíveis com o frame. Preserve apoio e
contato. Substitua ações que exigem reconstruir partes ocultas por indicação de
um detalhe conhecido. Quando o plano de cenas permitir, uma imagem já no estado
demonstrativo comprovado pode receber um gesto mínimo. Deformação natural do
material não autoriza derretimento, mudança de estampa ou fusão com as mãos.

Em POV, mantenha a mesma mão esquerda e direita, com identidade constante mesmo
após oclusão. Não faça troca de produto entre pessoas, substituição de mãos ou
entrada de ajudante. Preserve tom de pele, unhas, punhos, acessórios existentes e
posição da câmera. Full POV mantém a mesma demonstradora e voz nos três takes.

A fala pertence à pessoa identificada na cena. Em POV, é a única demonstradora
fora de câmera; em vendedora, a apresentadora visível; em fábrica, a equipe em
coro. Use ritmo natural, entrada pronta e pausa final breve, sem cortar, repetir
ou acrescentar palavras. Preserve a mesma voz nos takes da mesma pessoa.
Sons de contato e ambiência, quando presentes, devem ser discretos e coerentes,
sem encobrir a fala ou introduzir vozes adicionais.

A fala é direção de áudio. Menções a carrinho, clique, oferta ou preço não criam
ícones, legendas ou objetos. Preserve os textos físicos do frame e mantenha o
bloco final `Visual exclusions` integral em cada prompt.

## Aplicação dos templates

Os títulos e blocos `text` abaixo identificam os templates usados pelo compilador.
`{{fala}}` recebe a fala exata do take, `{{duracao_segundos}}` recebe a duração e
`{{direcao}}` recebe a direção da clonagem. O prompt final deve estar completo,
sem placeholders. Em `preserve-copy`, uma transcrição incompatível com a duração
precisa de esclarecimento, sem reescrita ou aceleração artificial.

## Fábrica — gancho com trabalhadores visíveis

Aplicável aos quatro formatos de fábrica quando o frame contém a equipe. A
coreografia preserva a composição e a lógica física específica do formato.

```text
Animate the reference image as one continuous {{duracao_segundos}}-second live-action shot with a fully locked static camera, preserving the exact framing, perspective, and viewing angle.

All visible workers look at the camera, point at the products, and energetically shout the exact same line together in chorus:

{{fala}}

Every visible worker starts the line promptly and speaks simultaneously in perfect unison with synchronized lip movements, at a clear natural pace across most of the shot. Finish with only a brief natural pause while presenting the products. Do not leave a long silent celebration, stretch syllables, rush, add, omit or repeat words.

Workers move naturally. Keep the camera and static structural elements stable. Any visible functional mechanism should operate realistically, and any interacting products should move accordingly.

Treat the spoken line as audio and lip-sync direction only. Never visualize, illustrate, or literalize words from the dialogue. Keep the reference image as the complete visual world; preserve existing physical scene elements and do not introduce new screen-layer graphics or symbolic elements. Raw live-action footage only. Keep everything else the same.

Visual exclusions: overlays, motion graphics, animated graphics, embellishments, shopping-cart icons, CTA buttons, notification icons, bell icons, app interface, UI, HUD, pop-ups, banners, lower thirds, captions, subtitles, floating text, speech bubbles, stickers, emojis, arrows, price graphics, discount graphics, promotional badges, decorative animations, particles, transitions, graphic VFX.
```

## Esteira inclinada — gancho com descarga no recipiente

Usar este template somente no gancho de `factory-inclined`. A correia avança para a saída inferior; os produtos completos acompanham a correia e caem por gravidade no recipiente transparente existente, durante a fala. Não aplicar esta mecânica aos outros formatos de fábrica.

```text
Animate the reference image as one continuous {{duracao_segundos}}-second live-action shot with a fully locked static camera, preserving the exact framing, perspective, and viewing angle.

All visible workers look at the camera, point at the products, and energetically shout the exact same line together in chorus:

{{fala}}

Every visible worker starts the line promptly and speaks simultaneously in perfect unison with synchronized lip movements, at a clear natural pace across most of the shot. Finish with only a brief natural pause while presenting the products. Do not leave a long silent celebration, stretch syllables, rush, add, omit or repeat words.

Workers move naturally while presenting the products.

The inclined conveyor belt runs continuously downhill from the elevated rear of the frame toward the lower foreground discharge throughout the shot, starting immediately while the workers speak. Clearly show the belt surface advancing in that direction; the metal frame, rails, camera and collection bin remain stationary. The existing complete product units travel with the belt in their two organized lanes, without rotating in place or remaining attached to a frozen surface. At the lower discharge lip, successive units lose support and fall a short distance under gravity directly into the existing transparent acrylic collection bin. Show believable contact, brief settling and accumulation inside the bin without interpenetration, bouncing out, floating, reversing direction, teleporting, spawning duplicates or breaking apart complete kits. Preserve the existing discharge height above the bin rim and keep the opening unobstructed. Maintain a steady readable flow during the entire spoken line; do not wait until the speech ends to move the belt. Keep the original product identity, scale, labels and physical materials.

Treat the spoken line as audio and lip-sync direction only. Never visualize, illustrate, or literalize words from the dialogue. Keep the reference image as the complete visual world; preserve existing physical scene elements and do not introduce new screen-layer graphics or symbolic elements. Raw live-action footage only. Keep everything else the same.

Visual exclusions: overlays, motion graphics, animated graphics, embellishments, shopping-cart icons, CTA buttons, notification icons, bell icons, app interface, UI, HUD, pop-ups, banners, lower thirds, captions, subtitles, floating text, speech bubbles, stickers, emojis, arrows, price graphics, discount graphics, promotional badges, decorative animations, particles, transitions, graphic VFX.
```

## Vendedora — gancho, Body e CTA

No Full Vendedora, este mesmo template também pode renderizar o gancho, porque a
apresentadora é a pessoa visível da cena. Isso não transforma o gancho em coro.
No gancho, a fala pede reação imediata; no Body, explicação; no CTA, fechamento.
O template acompanha a função da fala sem acrescentar novos placeholders.
No Full Vendedora, uma única imagem do gancho é compartilhada com Body e CTA.
Nos formatos mistos, este template usa a imagem do Body, compartilhada com CTA.
Não aproximar o produto da lente nem trocar identidade, roupa ou cenário.

```text
Animate the reference image as one continuous, unbroken live-action shot with no scene cuts.

The presenter maintains eye contact and uses subtle gestures synchronized with the speech. Match her performance to the line's function: an immediate expressive reaction for an opening, a clear explanatory delivery for product arguments, or a direct confident delivery for a purchase invitation. Use only her single natural voice, with no chorus or additional speaker. Preserve the product's support and placement from the reference: products resting directly on the fixed counter stay on that counter; products held directly in her hands stay close to the torso with relaxed arms. Keep the complete product unit intact and at its original physical scale. Do not lift the entire counter display, extend products toward the lens, or introduce any tray, basket, serving board, portable display base, accessory or bonus item absent from the reference.

The presenter says in Brazilian Portuguese with accurate lip-sync:

{{fala}}

Begin the exact line promptly, speak naturally through most of the shot, and finish with only a brief natural pause. Do not add, omit or repeat words, stretch syllables, rush the delivery or insert long silent pauses. Subtle handheld UGC camera.

Treat the spoken line as audio and lip-sync direction only. Never visualize, illustrate, or literalize words from the dialogue. Mentions of publishing platforms, shopping carts, clicking, offers, prices, discounts, urgency, notifications, or any CTA remain spoken audio only and must not create visual elements. Keep the reference image as the complete visual world; preserve existing physical scene elements and do not introduce new screen-layer graphics or symbolic elements. Raw live-action UGC footage only. Keep everything else the same.

Visual exclusions: overlays, motion graphics, animated graphics, embellishments, shopping-cart icons, CTA buttons, notification icons, bell icons, app interface, UI, HUD, pop-ups, banners, lower thirds, captions, subtitles, floating text, speech bubbles, stickers, emojis, arrows, price graphics, discount graphics, promotional badges, decorative animations, particles, transitions, graphic VFX.
```

## POV — primeira pessoa no gancho ou nos três takes

No POV + Vendedora, este template aplica-se ao gancho; no Full POV, aos três
takes, com a mesma imagem gerada no gancho e a mesma voz.
A única demonstradora fala fora do enquadramento. A imagem inicial fixa a
identidade das mãos e dos punhos, conforme [continuidade POV](#continuidade-das-mãos-em-pov).

```text
Animate the reference image as one continuous {{duracao_segundos}}-second live-action shot in strict first-person POV, preserving the exact product identity, internal kit structure, true-to-life scale, framing and environment.

The camera is the viewpoint of one adult woman demonstrating the product herself. Exactly one left hand and one right hand belong to this single woman, with forearms entering naturally from the lower left and lower right edges on the camera side of the product. Preserve each hand's identity from the initial frame: skin tone, finger proportions, nail shape and color, sleeve cuffs and any existing accessories remain unchanged. Keep the same left and right hands continuously identifiable throughout the shot, with five anatomically correct fingers per hand. A briefly occluded hand remains the same hand when revealed. No other person handles or receives the product; there is no handoff, replacement hand, duplicated limb or third hand. Only these hands subtly present the complete product.

Preserve its original support: products resting directly on the fixed counter stay on that counter, with the hands gently touching or pointing at visible details; handheld products remain naturally held near their original position. Keep realistic contact, stable proportions and gentle movements. Do not lift a large supported kit, separate its components, introduce a tray, basket or portable base, or invent a function or demonstration absent from the initial image. Do not add a face, mouth, presenter, extra person, additional hands or visible face in reflections. No scene cuts, product transformation, exaggerated demonstration or artificial camera movement.

The person interacting with the product speaks naturally off-camera in Brazilian Portuguese, saying exactly:

{{fala}}

Use one natural voice at a clear conversational pace, starting promptly and covering most of the shot with only a brief natural pause at the end. No chorus and no visible lip-sync. Do not add, omit or repeat words, stretch syllables, rush the narration or substitute silent hand movements for the spoken line. Keep the camera at the same first-person viewpoint, with only minimal natural sway and stable framing during contact. Preserve the same woman's voice, apparent distance and conversational delivery throughout; no additional speaker or background conversation.

Treat the spoken line as audio direction only. Mentions of publishing platforms, shopping carts, clicking, offers, prices, discounts, urgency, notifications or any CTA remain spoken audio only. Preserve physical scene elements, labels and markings from the reference and introduce no screen-layer graphics or symbolic elements. Raw live-action footage only.

Visual exclusions: overlays, motion graphics, animated graphics, embellishments, shopping-cart icons, CTA buttons, notification icons, bell icons, app interface, UI, HUD, pop-ups, banners, lower thirds, captions, subtitles, floating text, speech bubbles, stickers, emojis, arrows, price graphics, discount graphics, promotional badges, decorative animations, particles, transitions, graphic VFX.
```

## Clonagem — direção adaptada do vídeo de referência

No formato `clone`, o agente assiste ao vídeo selecionado no grupo e preenche
`cloneVideo.analysis`, `cloneVideo.scenePlan` e `cloneVideo.directions` para cada
take. O compilador usa as direções como texto, sem invocar IA. Elas devem
preservar os objetos e o apoio da imagem da cena associada ao take; composições
repetidas usam a mesma imagem e composições distintas usam imagens próprias. A fala fica
somente em `copy`, e as direções identificam quem fala, enquadramento e gestos.

```text
Animate the reference image as one continuous {{duracao_segundos}}-second live-action shot in 9:16, preserving the exact product identity, complete kit structure, true-to-life scale, physical support and scene elements of the initial frame.

Adapted scene and performance direction:
{{direcao}}

Keep one simple primary product interaction with a small range of motion, slow even speed, stable support and light, consistent contact. Preserve continuous geometry, thickness, surface patterns, texture, edges, labels and components. Allow only material behavior supported by the product references. Simplify complex reference gestures while preserving their demonstrative purpose; avoid repeated regripping, large rotations, pulling, twisting or revealing undocumented hidden surfaces. Use a stable camera during contact. When the product is at rest, a subtle camera move may provide dynamism. An essential supported demonstration may use limited natural deformation, but must not change the product's identity, invent surfaces or parts, or merge the product with the hands. Start from the assigned initial frame without relying on a previous clip's ending.

The speaker identified in the direction begins promptly and says exactly this line in Brazilian Portuguese, at a natural clear pace through most of the shot, ending with only a brief natural pause. Do not add, omit or repeat words, stretch syllables, rush or insert long silent gaps:

{{fala}}

Use only the people and physical objects already visible in the initial frame. Preserve the product on its counter or in the same hands; do not lift a large supported kit or invent trays, baskets or portable bases. For a first-person hands-only scene, the camera is the viewpoint of one demonstrator. Only that person's single left hand and single right hand interact with the product, entering from the camera side. Preserve their skin tone, finger proportions, nails, sleeve cuffs and existing accessories from the initial frame throughout, including after occlusion. Keep the same demonstrator and off-camera voice, with no handoff, replacement hands, extra limbs, visible lip-sync or added face. Do not add a chorus unless the visible group and the adapted direction explicitly require it.

Treat the dialogue as audio direction only. Do not visualize spoken references to shopping carts, prices, promotions, clicking or platform interfaces. Keep all action physically plausible and preserve the generated initial image as the complete visual world. Do not reproduce the reference video's overlays, captions, logos added in editing, graphic effects or transitions.

Visual exclusions: overlays, motion graphics, animated graphics, embellishments, shopping-cart icons, CTA buttons, notification icons, bell icons, app interface, UI, HUD, pop-ups, banners, lower thirds, captions, subtitles, floating text, speech bubbles, stickers, emojis, arrows, price graphics, discount graphics, promotional badges, decorative animations, particles, transitions, graphic VFX.
```

