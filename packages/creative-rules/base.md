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
| Cinco formatos de fábrica em equipe (`factory`, `factory-group`, `factory-truck`, `factory-inclined`, `factory-trio`) | `hookImage` e `presenterImage`; CTA reutiliza Body | Equipe em coro no gancho; vendedora no Body e CTA |
| Fábrica Cascata (`factory-cascade`) | `hookImage` e `presenterImage`; CTA reutiliza Body | A mesma apresentadora nos três takes (calha e montanha no gancho; corredor no Body e CTA) |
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

Em fábrica, o gancho tem energia coletiva e apresenta volume e operação (com
exceção de `factory-cascade`, conduzido pela mesma apresentadora nos três
takes). Body e CTA usam a autoridade prática da vendedora e detalhes reais do
produto.
Em POV, a fala acompanha a percepção da única demonstradora e o gesto das suas
mãos. No formato misto, a vendedora continua o argumento nos takes seguintes.
Em Full Vendedora, a mesma apresentadora conduz os três momentos.
Na clonagem `adapt-format`, a estrutura extraída do MP4 orienta a progressão,
conforme `formatos/clone.md`.

## Entrega e revisão

Preencha `variations[].copy.hook`, `.body` e `.cta` com as falas finais. Confira
fatos, contagens, oralidade, diferença entre aberturas e continuidade. A fala
será inserida literalmente entre aspas no template como diálogo de áudio, sem
acrescentar aspas duplas, explicações ou direções visuais ao texto pronunciado.
A contagem editorial não comprova duração de áudio.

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
referência de identidade. Quando a foto for print de anúncio com diagramas de
múltiplos estados (por exemplo, aberto e fechado juntos), cotas, setas,
carimbos circulares (`KIT 10`, selos promocionais) ou interface do aplicativo,
selecione **um único estado físico consistente** para a cena e descreva apenas o
objeto físico tridimensional real com seus rótulos, estampas ou tecidos de
fábrica, mantendo superfícies e margens livres de gráficos digitais. Uma montagem
com várias peças não comprova a quantidade vendida. Use variante, capacidade e
quantidade quando confirmadas, sem inventar dados ausentes nem exigir variante
dispensada pelo usuário.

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
sequence. Replicate the complete assembled set in every occurrence.”

Identidade e integridade do conjunto têm prioridade sobre densidade de estoque
e composição. Prefira menos unidades corretas quando a abundância prejudicar
sua legibilidade.

Escolha um apoio concreto e fisicamente estável para a geometria real da peça
(por exemplo, deitada lado a lado ou apoiada sobre uma base plana larga;
produto compacto pode ficar nas mãos, enquanto kit amplo ou pesado fica
diretamente em balcão fixo). Não invente bandeja, cesta, tábua ou base
portátil para sustentá-lo.

Para qualquer produto (cilíndrico, retangular, dobrável, empilhado, têxtil,
ferramenta, bolsa ou eletrônico), inclua no `prompt` uma **descrição geométrica
completa de todo o perímetro**:

- **Partes e cores individuais:** declare a cor e o material exatos de cada
  componente de cada peça (corpo, tampa, cabo, fecho, borda, base), evitando
  que peças diferentes herdem cores ou acabamentos umas das outras.
- **Todas as extremidades e faces externas:** descreva positivamente o acabamento
  de ambos os lados/pontas (topo e base, frente e verso — por exemplo, tampo
  plano rente, ponta fechada rombuda, borda reta selada, base nivelada), para
  que o modelo não complete pontas indefinidas com padrões genéricos da
  categoria.
- **Acessórios flexíveis:** sempre que a referência exibir alças, tiras,
  cordões, cabos elétricos ou correntes soltos em arco, posicione-os no `prompt`
  **dobrados, enrolados ou acomodados rentes e colados ao corpo principal da
  peça**, mantendo contorno limpo e compacto sem laços ou pontas projetados no
  ar.

Quando uma pessoa segurar o produto ou kit, especifique positivamente **o ponto
exato da pegada** no **meio estrutural do corpo** com as peças unidas em bloco
compacto, mantendo todas as extremidades, pontas, tampas, cantos e alças
100% visíveis no ar livre e afastados dos dedos. Quando o produto repousar no
balcão, na mesa ou na esteira, mantenha todo o perímetro e todas as pontas
completamente visíveis no ar livre, com as mãos da apresentadora apoiadas nas
laterais externas do balcão ou gesticulando ao lado do meio da peça — nunca
cobrindo extremidades ou cantos para que o vídeo não precise reconstruir partes
ocultas. Se o cenário tiver prateleiras, nichos, esteiras ou estoque visível ao
fundo, nomeie-os positivamente como preenchidos **exclusivamente por réplicas
compactas idênticas do mesmo `PRODUCT UNIT`**, nunca por termos genéricos da
categoria (como “prateleiras de loja do segmento”). Mantenha cada produto em
equilíbrio estável com sombras de contato e pontos de apoio coerentes.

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

Nos cinco formatos de fábrica em equipe, use elenco adulto misto, próximo de
equilíbrio entre homens e mulheres ou leve maioria feminina, incluindo mulheres
no primeiro plano. Em `factory-cascade`, mantenha apenas a apresentadora no
gancho e no corredor do Body e CTA. Preserve rostos e corpos legíveis conforme
o enquadramento do formato.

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
adicionais. Mantenha os dois antebraços visíveis e ancorados nas bordas
inferiores esquerda e direita do lado da câmera, com bordas superior e laterais
livres, evitando saída de quadro ou oclusão que induza mãos extras na animação.

Descreva positivamente uma composição equivalente a “Strict first-person view
from one adult woman's eyes. Strictly two hands total are visible, with her
single left hand and single right hand anchored at the lower left and lower
right camera-side edges, matching skin tone, natural nails and consistent sleeve
cuffs, and clear unobstructed upper and side borders. Her left hand supports the
product while her right hand points at one visible detail.” Adapte a pegada e
os atributos à cena, mantendo o controle visual inteiro no campo `prompt` e
usando `negative_prompt` apenas com a guarda abstrata de qualidade e anatomia.

## Redação e revisão do prompt

Seguindo o guia do Nano Banana (`[Reference images] + [Relationship instruction] +
[New scenario]`), inicie o campo `prompt` com um verbo forte e vincule a foto
principal como planta estrutural e material exata (ex.: `Using the attached
product reference image as the exact structural and material blueprint,
photograph...`), descrevendo de forma **100% positiva e concreta** o estado
único escolhido, a silhueta compacta, a cor e material de cada parte, todas as
extremidades externas fechadas, qualquer acessório flexível acomodado rente ao
corpo, o ponto exato de pegada das mãos no meio estrutural, o enquadramento/lente,
o sujeito identificado, o apoio estável, o cenário com estoque idêntico e a
iluminação, encerrando com a orientação vertical `9:16`.

O Google Flow / Nano Banana recebe um único prompt positivo sem motor de
prompt negativo separado. Por isso:

- Escreva `prompt` em **linguagem exclusivamente positiva**, descrevendo o que
  deve existir na foto (contornos retos e fechados, extremidades expostas no ar
  livre, alças coladas ao cabo, esteira preenchendo toda a borda inferior até o
  corte do quadro, tronco uniforme limpo) em vez de negações (`no`, `without`,
  `never`, `zero open space`, `clear of`) ou menções a interface.
- Selecione uma pose única compatível com a futura ação, descrevendo roupa e
  pessoa uma vez, com atributos coerentes. Em POV, confira dono, quantidade e
  origem dos braços.
- Preencha `negative_prompt` (obrigatório no JSON) apenas com uma **guarda
  abstrata curta de qualidade, sem substantivos concretos de objetos, partes
  inventadas, roupas, piso ou elementos de interface** (como ganchos, sapatos,
  piso, tubos néon ou ícones), evitando ativar conceitos indesejados caso o
  objeto seja serializado. Use o modelo abaixo adaptado ao caso:

```text
Visual distortion, altered product proportions, anatomical inaccuracies, inconsistent lighting, unnatural framing, artificial overlays.
```

Antes de entregar, confira produto, kit, escala, apoio, mãos no meio do corpo,
extremidades expostas, roupas, composição do formato e JSON válido. A preparação
deve trazer somente as imagens novas previstas na tabela de aplicação.

# [animation] Templates de animação

## Objetivo e referência

Animar o frame inicial vinculado ao take como um plano contínuo com fala clara,
identidade estável e interação plausível. A imagem gerada fixa produto, pessoas,
mãos, roupa, apoio, cenário e luz. Cada vídeo começa na imagem vinculada ao take.
Use duração e parâmetros do pedido, com 8 segundos no padrão.

## Movimento e som

Escolha uma ação principal simples por take. O Veo 3.1 recebe **somente o frame
inicial gerado e o `videoPrompt`** (não vê a foto de referência do produto). Por
isso, em ganchos com produto nas mãos, mantenha **as duas mãos firmes segurando
o meio do produto unido do início ao fim**, evitando soltar ou levantar uma mão
para gesticular — o que obrigaria o modelo a reconstruir ou reinventar a ponta
exposta. Em apresentações sobre balcão, prefira gestos sutis ao lado do meio da
peça apoiada, preservando todas as tampas, pontas e extremidades completamente
livres e visíveis o tempo todo.

Preserve forma, silhueta externa, extremidades, escala, espessura, textura,
estampa, costuras, bordas, rótulos, componentes e pontos de contato como
estrutura rígida fiel ao frame inicial. Durante a manipulação, mantenha câmera
estável. Com produto em repouso, um movimento de câmera sutil pode dar
dinamismo. Evite acumular rotação, troca de pegada e movimento de câmera.

Dobrar, torcer, esticar, comprimir, abrir ou virar só entram quando essenciais,
sustentados pelas referências e compatíveis com o frame. Preserve apoio e
contato. Substitua ações que exigem reconstruir partes ocultas por indicação de
um detalhe visível.

Em POV, garanta que exista estritamente apenas o par de mãos da única
demonstradora em todo o vídeo (uma mão esquerda pela borda inferior esquerda e
uma mão direita pela borda inferior direita), com ambos os antebraços
continuamente ancorados no quadro do início ao fim, preservando tom de pele,
unhas, punhos, bordas livres e câmera estável. Full POV mantém a mesma
demonstradora e voz nos três takes.

A fala pertence à pessoa identificada na cena. Em POV, é a única demonstradora
fora de câmera; em vendedora, a apresentadora visível; em fábrica, a equipe em
coro (exceto `factory-cascade`, conduzido pela apresentadora única). Use ritmo
natural, entrada pronta e pausa final breve. Preserve a mesma voz nos takes da
mesma pessoa.

A fala é direção estrita de áudio (`Dialogue` entre aspas) acompanhada de
ambiência natural discreta (`Ambient noise`), seguindo o guia do Veo 3.1
(Cinematography, Subject & Action, Context & Style, Soundstage e `Visual
exclusions` com formulação positiva). Descreva movimentos, fala e continuidade
em **linguagem positiva** (evitando verbos-gatilho em negações como `unfolding`,
`tilting`, `warping`, `stretching`, `changing silhouette`, `rushing`, `repeating`,
`altering words` ou palavras de interface/gráficos), preservando os textos
físicos do frame e mantendo o bloco final `Visual exclusions` integral em cada
prompt.

## Aplicação dos templates

Os títulos e blocos `text` abaixo identificam os templates usados pelo compilador.
`{{fala}}` recebe a fala exata do take, `{{duracao_segundos}}` recebe a duração e
`{{direcao}}` recebe a direção da clonagem. O prompt final deve estar completo,
sem placeholders. Em `preserve-copy`, uma transcrição incompatível com a duração
precisa de esclarecimento, sem reescrita ou aceleração artificial.

## Fábrica — gancho com trabalhadores visíveis

Aplicável aos formatos de fábrica quando o frame contém a equipe sem esteira
inclinada nem trio frontal com esteira horizontal. A coreografia preserva a
composição e a lógica física específica do formato.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take with a fully locked static camera, preserving the exact framing, perspective, and viewing angle of the reference image.

Subject & Action: All visible workers in the reference image maintain direct eye contact with the camera and actively speak together in energetic, synchronized chorus lip-sync with bright smiles and subtle natural nods. Workers holding a product keep both hands calmly locked around its middle structural body at chest height, preserving every exposed end, corner, attached component, and straight rigid contour completely unchanged from the reference frame, while workers with free hands beside the display make small open-air pointing gestures toward the products. Every resting product on the tables, boxes, pallets, shelves, and open truck remains completely stationary, rigid, and solid with constant geometry throughout the shot.

Context & Style: Preserve the exact warehouse environment, products, people, clothing, lighting, static surface prints, and physical labels from the reference image as the complete physical scene. Every visible product remains completely rigid and solid, preserving its exact outer silhouette, endpoints, attached hardware, tucked straps or cords, and proportions unchanged throughout the shot. Raw, real-world smartphone footage with realistic physical textures and open, uncluttered camera margins.

Soundstage:
Dialogue: Every visible worker starts promptly and shouts in perfect unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Natural warehouse room acoustics captured cleanly on the smartphone microphone, keeping spoken dialogue purely auditory with empty foreground air and clean open edges. Speak cleanly at a natural steady pace and finish with a brief composed pause while presenting the products.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical scene of the reference frame from edge to edge, keeping all corners, sides, and the lower border completely empty and open.
```

## Esteira inclinada — gancho com descarga no recipiente

Usar este template somente no gancho de `factory-inclined`. A correia avança para a saída inferior; os produtos completos acompanham a correia e caem por gravidade no recipiente transparente existente, durante a fala. Não aplicar esta mecânica aos outros formatos de fábrica.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take with a fully locked static camera, preserving the exact framing, perspective, and viewing angle of the reference image.

Subject & Action: All visible workers look directly at the camera and speak together in energetic synchronized unison with bright expressions. Workers holding a product keep both hands steadily locked around its middle structural body at chest height with all outer ends, corners, and edges bare and unchanged, while workers with free hands point warmly in open air toward the conveyor. Simultaneously, starting immediately as they speak, the inclined conveyor belt runs steadily downhill from the elevated rear toward the lower foreground discharge. Clearly show the belt surface advancing in that direction while the metal frame, rails, camera, and collection bin remain stationary. The existing complete product units travel smoothly and rigidly with the belt in their two organized lanes while holding solid contact on the belt and preserving their exact compact shape, closed outer boundaries, and tucked attachments from the reference image. At the lower discharge lip, successive units settle naturally under gravity into the existing transparent acrylic collection bin with believable physical contact and accumulation. Preserve the existing discharge height above the bin rim and keep the opening steady and readable throughout the shot.

Context & Style: Preserve the original product identity, exact rigid outer silhouette, endpoints, scale, static surface prints, physical labels, materials, workers, clothing, and warehouse setting from the reference image as the complete physical scene. Raw, real-world smartphone footage with completely open, uncluttered camera margins.

Soundstage:
Dialogue: Every visible worker starts promptly and shouts in perfect unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Natural conveyor hum, soft realistic contact of products settling into the bin, and warehouse acoustics captured cleanly on the smartphone microphone, keeping spoken dialogue purely auditory with empty air in front of the scene and clear open frame borders. Speak cleanly at a natural steady pace and finish with a brief composed pause while presenting the products.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical scene of the reference frame from edge to edge, keeping all corners, sides, and the lower border completely empty and open.
```

## Fábrica Trio — gancho com trio, esteira horizontal e caminhão

Usar este template como referência legada para o gancho de `factory-trio` (o
formato modular atual usa os blocos dedicados de `formatos/factory-trio.md`).

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take with a locked, tight medium waist-up crop directly in front of the conveyor, keeping constant perspective throughout.

Subject & Action: All three presenters in the foreground trio look directly at the camera with bright, welcoming expressions, keeping both hands calmly locked around the middle structural body of their held unified product units at chest height while preserving every exposed top and bottom end, corner, attached hardware, and rigid outer contour completely unchanged from the reference frame. All three visibly speak every syllable together in synchronized chorus lip-sync with subtle natural nods. Simultaneously, the single edge-to-edge horizontal conveyor across the lower foreground glides slowly and smoothly from left to right, translating its closely spaced complete product units in their exact resting posture, compact rigid silhouette, tucked attachments, and closed outer boundaries from the reference frame. Keep the loaded open box truck and yellow-and-blue warehouse racks completely stationary.

Context & Style: Preserve the trio's exact faces, vibrant single-layer polos, held products, foreground conveyor units, bright white daylight warehouse illumination, dark truck header, loaded open-truck cargo, and static surface prints from the reference frame as the entire physical world. Raw, real-world smartphone footage with realistic physical textures and open, clean margins.

Soundstage:
Dialogue: All three presenters start promptly and speak every word together in energetic, crisp unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Subtle mechanical roll of the foreground conveyor and natural warehouse acoustics captured cleanly on the smartphone microphone, keeping spoken dialogue purely auditory with empty foreground air and clean open frame borders. Speak cleanly at a natural steady pace and finish with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical people of the reference frame from edge to edge, keeping the corners, lower border, and foreground completely empty and open.
```

## Fábrica Cascata — gancho na calha com montanha de produtos

Usar este template somente no gancho de `factory-cascade`. A única apresentadora
sentada na pilha segura o produto rígido pelo meio com as duas mãos firmes à frente
enquanto a câmera realiza um push-in suave até o plano próximo e unidades descem
pela calha metálica atrás.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take starting from the wide, slightly elevated frontal framing of the reference image and performing a smooth continuous push-in toward a close medium shot centered on the presenter's face and the unified product unit she holds forward.

Subject & Action: The single adult female presenter seated in the mountain of products maintains direct eye contact with the camera with lively, expressive energy, speaking clearly with accurate lip-sync while keeping both hands steadily cradling the middle structural body of her unified complete product unit together at chest level, preserving every exposed top, bottom, and side boundary, attached hardware, and compact rigid contour completely intact and unchanged from the reference frame. Behind her, additional complete units matching the exact compact shapes in the pile slide smoothly and steadily down the inclined stainless-steel chute onto the stable product mountain.

Context & Style: Preserve the presenter's exact identity, vibrant single-layer uniform, unified held product unit, surrounding product pile, stainless-steel chute, warehouse structure, lighting, static surface prints, and physical product labels from the reference image as the complete physical world. Every visible product remains completely rigid and solid, keeping its exact outer silhouette, closed outer ends, hardware, and proportions unchanged throughout the camera push-in. Raw, real-world smartphone footage with open, clean camera borders.

Soundstage:
Dialogue: The single presenter speaks clearly and energetically in Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Subtle natural sound of sliding units along the metal chute and natural warehouse room acoustics captured cleanly on the smartphone microphone, keeping spoken words purely auditory with empty foreground air and open camera margins. Begin promptly at a steady natural pace and finish with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical scene of the reference frame from edge to edge, keeping all corners, sides, and the lower border completely empty and open.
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
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action UGC smartphone shot recorded as one unbroken real-time take at eye level, preserving the exact composition, framing, and perspective of the reference image from start to finish.

Subject & Action: The presenter keeps steady eye contact straight into the camera lens and uses subtle, natural conversational gestures at mid-chest height synchronized with her speech. Match her expression and energy to the line's function: an immediate warm reaction for an opening, clear calm explanation for product details, or a confident welcoming invitation for a closing line. Keep the product's support and placement from the reference image: products resting on the fixed counter stay completely stationary, rigid, and locked in place; held products stay steadily cradled at their middle structural section close to her torso with relaxed arms. Gesture briefly in open air beside the resting product or lightly touch only an open middle surface while keeping every end, corner, cap, lid, handle, tucked attachment, and outer contour completely bare and visible and keeping hands away from the bottom border of the frame.

Context & Style: Preserve the presenter's exact identity, clothing, physical environment, lighting, static printed patterns, and product labels from the reference image as the complete physical world. Every visible product remains completely rigid and solid, keeping its exact outer silhouette, endpoints, hardware, and proportions unchanged from the reference frame. Raw, real-world smartphone footage with natural skin texture and clean open camera borders.

Soundstage:
Dialogue: The presenter speaks naturally in Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Quiet natural indoor room tone captured cleanly on the smartphone microphone, keeping the entire shot purely live camera audio with empty foreground air and open uncluttered edges. Begin promptly at a clear conversational pace across most of the shot and finish with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical setting of the reference frame from edge to edge, keeping the lower border, corners, and foreground completely empty and open.
```

## POV — primeira pessoa no gancho ou nos três takes

No POV + Vendedora, este template aplica-se ao gancho; no Full POV, aos três
takes, com a mesma imagem gerada no gancho e a mesma voz.
A única demonstradora fala fora do enquadramento. A imagem inicial fixa a
identidade das mãos e dos punhos, conforme [continuidade POV](#continuidade-das-mãos-em-pov).

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action first-person POV smartphone shot recorded as one unbroken real-time take from a single adult woman's eyes, keeping a steady viewpoint with minimal natural sway, stable framing during contact, and open upper and side frame borders.

Subject & Action: Strictly two hands total exist in the entire shot: the lone demonstrator's single left hand anchored permanently to the bottom-left edge and single right hand anchored permanently to the bottom-right edge from start to finish. Keep each hand's exact identity from the reference image unchanged: matching skin tone, finger proportions, natural nail shape and color, sleeve cuffs, and any existing accessories, with five natural fingers per hand. Only these two anchored hands gently present the complete product using small localized gestures in place: resting counter products stay stationary and rigid on the counter while her fingers lightly point near visible middle details with every end cap and outer contour completely bare; handheld products stay naturally supported near their starting middle grip.

Context & Style: The demonstrator is completely alone in the space around the product. Preserve the exact product identity, rigid outer silhouette, endpoints, complete kit structure, true-to-life scale, static printed labels, and real environment from the reference image. Raw, real-world smartphone footage with clean open camera margins.

Soundstage:
Dialogue: The lone woman demonstrating the product speaks naturally off-camera in Brazilian Portuguese, saying, "{{fala}}"
Ambient noise: Quiet natural room acoustics and subtle authentic handling sounds captured cleanly on the smartphone microphone, keeping spoken dialogue purely off-camera audio with empty foreground air and clear open borders. Speak cleanly at a natural steady pace and finish with a brief composed pause.

Visual exclusions: pure uninterrupted solo POV single-camera footage preserving the exact rigid product geometry and static surface prints while showing strictly the lone demonstrator's two permanently bottom-anchored hands and leaving all upper, side, and lower borders completely clean and open.
```

## Clonagem — direção adaptada do vídeo de referência

No formato `clone`, o agente assiste ao vídeo selecionado no grupo e preenche
`cloneVideo.analysis`, `cloneVideo.scenePlan` e `cloneVideo.directions` para cada
take. O compilador usa as direções como texto, sem invocar IA. Elas devem
preservar os objetos e o apoio da imagem da cena associada ao take; composições
repetidas usam a mesma imagem e composições distintas usam imagens próprias. A fala fica
somente em `copy`, e as direções identificam quem fala, enquadramento e gestos.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take starting from the exact assigned reference frame, keeping stable framing during product contact and only subtle natural motion as specified in the direction.

Subject & Action:
{{direcao}}

Keep one simple primary product interaction with a small range of motion, slow even speed, stable support, and light consistent contact. Preserve rigid continuous geometry, outer silhouette, endpoints, thickness, surface patterns, texture, edges, and printed labels, keeping resting product ends completely bare and moving only physically attached components already present in the reference. Use strictly the people and physical objects visible in the starting frame, keeping counter products anchored on the fixed counter and keeping hands clear of the bottom screen border. For a first-person hands-only scene, maintain strictly two hands total — the lone demonstrator's single left and right hands permanently anchored to the bottom-left and bottom-right edges with consistent skin tone, five fingers, nails, and cuffs, keeping upper and side borders open.

Context & Style: Preserve the exact physical world, environment, lighting, scale, rigid product contour, static surface prints, and physical labels from the reference image. Raw, real-world smartphone footage with open, clean camera margins.

Soundstage:
Dialogue: The speaker identified in the direction begins promptly and speaks naturally in Brazilian Portuguese, saying, "{{fala}}"
Ambient noise: Natural room acoustics captured cleanly on the smartphone microphone, keeping spoken dialogue purely auditory with empty foreground air and clean uncluttered borders. Speak at a clear natural pace and finish with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical scene of the reference frame from edge to edge, keeping all corners, sides, and the lower border completely empty and open.
```

