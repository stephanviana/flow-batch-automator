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
portátil para sustentá-lo. Preserve acessórios comprovados como parte do produto,
acomodando alças ou cabos rentes ao corpo da peça sobre o apoio, sem pontas
soltas projetadas para fora do contorno. Mãos, apoio, sombras e pontos de
contato precisam ser coerentes.

Quando o produto repousar no balcão ou na esteira, mantenha todas as
extremidades, pontas, tampas, cabos, alças e contornos externos 100% visíveis e
desobstruídos no frame inicial. As mãos da apresentadora ficam apoiadas ao lado
do produto ou tocam suavemente uma superfície frontal aberta — nunca pousadas
sobre pontas, extremidades ou cantos ocultando a silhueta, para que o vídeo não
precise reconstruir partes escondidas nem invente apoios ou ganchos extras. Se o
cenário tiver prateleiras ou estoque visível ao fundo, preencha-os apenas com
réplicas idênticas do mesmo `PRODUCT UNIT`, nunca com variações genéricas da
categoria.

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
os atributos à cena.
Acrescente a `negative_prompt` os riscos específicos, como “third hand, extra
pair of hands, duplicate arms, different demonstrator hands, hands entering from
opposite side, product handoff, mismatched skin tones, changing nails, detached
hands, extra fingers, visible face, reflected face, background demonstrator”.

## Redação e revisão do prompt

Seguindo a estrutura multimodal do Nano Banana (`[Reference images] +
[Relationship instruction] + [New scenario]`), inicie vinculando explicitamente
a foto de referência do produto como planta estrutural e material exata (ex.:
“Using the attached product reference image as the exact structural and material
blueprint...”), descrevendo de forma positiva e concreta a silhueta exata,
extremidades, alças, ferragens, materiais, texturas de superfície e acabamentos.
Organize em seguida o enquadramento/lente, o sujeito identificado, a
postura/contato, o cenário e o estilo/iluminação, encerrando com a orientação
vertical `9:16`.

Use formulação positiva no campo `prompt` (descrevendo contornos limpos,
extremidades fechadas/desobstruídas e formato exato em vez de negações como “sem
X”). Selecione uma pose simples compatível com a futura ação, sem deixar
alternativas como “nas mãos ou no balcão”. Descreva roupa e pessoa uma vez,
com atributos coerentes. Em POV, confira dono, quantidade e origem dos braços.

Use `negative_prompt` para erros específicos de anatomia, deformação estrutural
do produto, apoio, composição e formato. Inclua exclusões para peças inventadas
ou silhueta alterada (`warped product, deformed silhouette, extra leg, extra
stand, invented handle, extra hook, extra attachment, protruding strap, occluded
product ends, generic lookalike products`). Em equipe, exclua uniformes
incompatíveis ou misturados, cores apagadas e peças sobrepostas como aventais,
coletes, jalecos e jaquetas abertas. Em Full Vendedora e Body/CTA de POV +
Vendedora, inclua exclusão de crachás e cordões (`name badge, ID badge,
lanyard`). Em kits, inclua falhas de integridade do conjunto. Evite acumular
exclusões que contradigam a composição ou removam elementos físicos legítimos.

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

Escolha uma ação principal simples por take. Preserve forma, silhueta externa,
extremidades, escala, espessura, textura, estampa, costuras, bordas, rótulos,
componentes e pontos de contato como estrutura rígida fiel ao frame inicial.
Considere o comportamento comprovado do material, sem inventar rigidez,
elasticidade, resistência, pernas, apoios, alças ou mecanismos.

Prefira apontar ou tocar levemente uma região frontal já aberta de um objeto
apoiado, mantendo todas as suas pontas, tampas e extremidades completamente
visíveis e livres de cobertura ou deslocamento pelas mãos. Use amplitude pequena,
ritmo uniforme, apoio estável e contato leve. Durante a manipulação, mantenha
câmera estável. Com produto em repouso, um movimento de câmera sutil pode dar
dinamismo. Não acumule rotação, troca de pegada e movimento de câmera.

Dobrar, torcer, esticar, comprimir, abrir ou virar só entram quando essenciais,
sustentados pelas referências e compatíveis com o frame. Preserve apoio e
contato. Substitua ações que exigem reconstruir partes ocultas por indicação de
um detalhe conhecido. Quando o plano de cenas permitir, uma imagem já no estado
demonstrativo comprovado pode receber um gesto mínimo. Deformação natural do
material não autoriza derretimento, mudança de estampa ou fusão com as mãos.

Em POV, garanta que exista estritamente apenas o par de mãos da única
demonstradora em todo o vídeo (uma mão esquerda pela borda inferior esquerda e
uma mão direita pela borda inferior direita), com ambos os antebraços
continuamente ancorados no quadro do início ao fim. Evite oclusões, saída e
reentrada de mãos ou trocas de pegada que induzam o modelo de vídeo a gerar
mãos extras. Preserve tom de pele, unhas, punhos, acessórios existentes, bordas
laterais/superiores livres e posição estável da câmera. Full POV mantém a mesma
demonstradora e voz nos três takes.

A fala pertence à pessoa identificada na cena. Em POV, é a única demonstradora
fora de câmera; em vendedora, a apresentadora visível; em fábrica, a equipe em
coro. Use ritmo natural, entrada pronta e pausa final breve, sem cortar, repetir
ou acrescentar palavras. Preserve a mesma voz nos takes da mesma pessoa.
Sons de contato e ambiência, quando presentes, devem ser discretos e coerentes,
sem encobrir a fala ou introduzir vozes adicionais.

A fala é direção estrita de áudio (`Dialogue` entre aspas) acompanhada de
ambiência natural discreta (`Ambient noise`), sem música de fundo ou efeitos
sonoros que induzam edição gráfica. Menções faladas a carrinho, clique, oferta
ou preço permanecem somente no áudio e não devem criar ícones, stickers ou
legendas. Os templates seguem a estrutura de direção do Veo 3.1 (cinematografia,
sujeito e ação, contexto e estilo, palco sonoro e exclusões limpas), evitando
listas nominais de ícones, stickers ou botões no prompt de vídeo para não
induzir sua geração. Preserve os textos físicos do frame e mantenha o bloco
final `Visual exclusions` integral em cada prompt.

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
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action smartphone shot with a fully locked static camera, preserving the exact framing, perspective, and viewing angle of the reference image.

Subject & Action: All visible workers in the reference image look directly at the camera, point toward the products, and move naturally while speaking together in energetic unison. Keep static structural elements stable, and let any visible functional mechanism and its interacting products operate realistically.

Context & Style: Preserve the exact warehouse environment, products, people, clothing, lighting, and physical labels from the reference image as the complete physical scene. Every visible product remains completely rigid and solid, preserving its exact outer silhouette, endpoints, handles, and proportions unchanged throughout the shot. Raw, unedited live-action smartphone footage with realistic physical textures and a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: Every visible worker starts promptly and shouts in perfect unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Natural warehouse room acoustics and subtle authentic presence; no background music, no added sound effects. Keep the spoken words strictly as audio and lip-sync direction without adding any visual elements to the frame. Finish with only a brief natural pause while presenting the products, without stretching syllables, rushing, adding, omitting, or repeating words.

Visual exclusions: pure unedited camera footage preserving the exact rigid product geometry from the reference frame, with no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
```

## Esteira inclinada — gancho com descarga no recipiente

Usar este template somente no gancho de `factory-inclined`. A correia avança para a saída inferior; os produtos completos acompanham a correia e caem por gravidade no recipiente transparente existente, durante a fala. Não aplicar esta mecânica aos outros formatos de fábrica.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action smartphone shot with a fully locked static camera, preserving the exact framing, perspective, and viewing angle of the reference image.

Subject & Action: All visible workers look directly at the camera, point at the products, and move naturally while speaking together in energetic unison. Simultaneously, starting immediately as they speak, the inclined conveyor belt runs continuously downhill from the elevated rear toward the lower foreground discharge. Clearly show the belt surface advancing in that direction while the metal frame, rails, camera, and collection bin remain stationary. The existing complete product units travel smoothly and rigidly with the belt in their two organized lanes without rotating in place, flexing, or sticking to a frozen surface. At the lower discharge lip, successive units lose support and fall a short distance under gravity directly into the existing transparent acrylic collection bin, showing believable contact, brief settling, and accumulation inside the bin without interpenetration, bouncing out, floating, reversing direction, teleporting, spawning duplicates, or breaking apart complete kits. Preserve the existing discharge height above the bin rim and keep the opening unobstructed in a steady, readable flow throughout the shot.

Context & Style: Preserve the original product identity, exact rigid outer silhouette, endpoints, scale, physical labels, materials, workers, clothing, and warehouse setting from the reference image as the complete physical scene. Raw, unedited live-action smartphone footage with a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: Every visible worker starts promptly and shouts in perfect unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Natural conveyor hum, soft realistic contact of products settling into the bin, and warehouse acoustics; no background music or added effects. Keep the spoken words strictly as audio and lip-sync direction without adding any visual elements to the frame. Finish with only a brief natural pause while presenting the products, without stretching syllables, rushing, adding, omitting, or repeating words.

Visual exclusions: pure unedited camera footage preserving the exact rigid product geometry from the reference frame, with no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
```

## Fábrica Trio — gancho com trio, esteira horizontal e caminhão

Usar este template no gancho de `factory-trio`. O trio frontal segura os produtos
e todos os três articulam a fala em coro sincronizado enquanto a esteira
horizontal de roletes avança continuamente no primeiro plano, mantendo o
caminhão aberto e a carga estacionários atrás.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action smartphone shot with a locked, tight medium framing and static camera, preserving the exact close perspective, waist-up crop, and viewing angle of the reference image.

Subject & Action: All three presenters in the foreground trio look directly at the camera with lively, welcoming expressions, holding their complete product units securely at chest height with relaxed, natural posture. All three presenters visibly articulate every word together in synchronized chorus lip-sync with subtle natural nods and brief expressive reactions that keep their held products stable and solid. Simultaneously, the horizontal roller conveyor across the bottom foreground advances slowly, smoothly, and steadily, translating the exposed aligned product units rigidly as solid, unchanging objects across the rollers without bouncing, flexing, merging, rotating abruptly, or teleporting. Keep the open box truck, its illuminated stacked product cargo, and the warehouse structure completely stationary.

Context & Style: Preserve the trio's exact faces, vibrant single-layer uniforms, held products, foreground conveyor units, exposed open-truck cargo, bold cyan and magenta warehouse LED lighting, and physical product labels from the reference image as the complete physical world. Every visible product remains completely rigid and solid, preserving its exact outer silhouette, tucked straps, endpoints, handles, and proportions unchanged throughout the shot. Raw, unedited live-action smartphone footage with realistic physical textures and a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: All three presenters start promptly and speak every word together in energetic, synchronized unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Subtle mechanical hum of the horizontal roller conveyor and natural warehouse room acoustics; no background music, no added sound effects. Keep the spoken words strictly as audio and lip-sync direction without adding any visual elements to the frame. Finish with only a brief natural pause while holding the products, without stretching syllables, rushing, adding, omitting, or repeating words.

Visual exclusions: pure unedited camera footage preserving the exact rigid product geometry from the reference frame, with no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
```

## Fábrica Cascata — gancho na calha com montanha de produtos

Usar este template somente no gancho de `factory-cascade`. A única apresentadora
sentada na pilha segura o produto rígido à frente enquanto a câmera realiza um
push-in suave até o plano próximo e unidades descem pela calha metálica atrás.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action smartphone shot starting from the wide, slightly elevated frontal framing of the reference image and performing a smooth, steady continuous push-in toward a close medium shot centered on the presenter's face and the complete product unit she holds forward, with no scene cuts.

Subject & Action: The single adult female presenter seated in the mountain of products maintains direct eye contact with the camera with lively, expressive energy, speaking solo in accurate lip-sync while keeping the complete product unit held securely and rigidly at chest level with unobstructed outer contours. Behind her, additional complete units slide smoothly and steadily down the inclined stainless-steel chute onto the pile without bouncing out, floating, or distorting. Keep the surrounding pile of products stable.

Context & Style: Preserve the presenter's exact identity, vibrant single-layer uniform, held product unit, surrounding product pile, stainless-steel chute, warehouse structure, lighting, and physical product labels from the reference image as the complete physical world. Every visible product remains completely rigid and solid, keeping its exact outer silhouette, endpoints, hardware, and proportions unchanged throughout the camera push-in. Raw, unedited live-action smartphone footage with realistic physical textures and a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: The single presenter speaks clearly and energetically in Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Subtle natural sound of sliding units along the metal chute and warehouse room acoustics; no background music, no added sound effects, and no chorus. Keep the spoken words strictly as audio and lip-sync direction without adding any visual elements to the frame. Begin promptly and finish with only a brief natural pause without stretching syllables, rushing, adding, omitting, or repeating words.

Visual exclusions: pure unedited camera footage preserving the exact rigid product geometry from the reference frame, with no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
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
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action UGC smartphone shot, subtle natural handheld framing at eye level with no scene cuts, preserving the composition and perspective of the reference image.

Subject & Action: The presenter maintains natural eye contact with the camera and uses subtle, realistic gestures synchronized with her speech. Match her expression and energy to the line's function: an immediate expressive reaction for an opening, a clear explanatory delivery for product details, or a direct confident delivery for a closing invitation. Keep the product's support and placement from the reference image: products resting on the fixed counter stay completely stationary, rigid, and physically locked in place on that counter; products held in her hands stay close to her torso with relaxed arms. Gesture beside the resting product or lightly touch only visible open surfaces while keeping all endpoints, tips, handles, and outer contours completely unobstructed throughout, without covering or uncovering hidden ends, lifting the display, extending products toward the lens, or introducing any extra base, prop, or invented attachment.

Context & Style: Preserve the presenter's exact identity, clothing, physical environment, lighting, and product labels from the reference image as the complete physical world. Every visible product remains completely rigid and solid, keeping its exact outer silhouette, endpoints, hardware, and proportions unchanged from the reference frame. Raw, unedited live-action smartphone footage with natural skin texture and a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: The presenter speaks naturally in Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Quiet, natural indoor acoustics with subtle realistic presence; no background music, no chime or UI sounds. Keep the spoken line strictly as audio and lip-sync direction so every spoken word remains dialogue only without creating visual elements in the scene. Begin promptly, speak at a clear natural pace across most of the shot, and finish with a brief natural pause without adding, omitting, repeating, or rushing words.

Visual exclusions: pure unedited camera footage preserving the exact rigid product geometry from the reference frame, with no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
```

## POV — primeira pessoa no gancho ou nos três takes

No POV + Vendedora, este template aplica-se ao gancho; no Full POV, aos três
takes, com a mesma imagem gerada no gancho e a mesma voz.
A única demonstradora fala fora do enquadramento. A imagem inicial fixa a
identidade das mãos e dos punhos, conforme [continuidade POV](#continuidade-das-mãos-em-pov).

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action first-person POV smartphone shot from a single adult woman's eyes, keeping a steady viewpoint with minimal natural sway, stable framing during contact, clear unobstructed upper and side frame borders, and no scene cuts.

Subject & Action: Strictly two hands total exist in the entire shot: the lone demonstrator's single left hand and single right hand. Her left forearm remains anchored to the bottom-left edge and her right forearm remains anchored to the bottom-right edge throughout the entire shot, never exiting and re-entering the frame. Keep each hand's exact identity from the reference image unchanged: matching skin tone, finger proportions, natural nail shape and color, sleeve cuffs, and any existing accessories, with five anatomically correct fingers per hand. Only these two anchored hands gently present the complete product using small, localized gestures in place: products resting on the fixed counter stay completely stationary and rigid on that counter while her fingers lightly touch or point near visible front details, keeping all endpoints, tips, and outer contours unobstructed; handheld products stay naturally held near their initial position without switching hands, lifting a large supported kit, or separating components.

Context & Style: The demonstrator is completely alone in the space around the product, with no bystander, mirror reflection, or other person nearby. Preserve the exact product identity, rigid outer silhouette, endpoints, complete kit structure, true-to-life scale, physical labels, and real environment from the reference image. Raw, unedited live-action smartphone footage with a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: The lone woman demonstrating the product speaks naturally off-camera in Brazilian Portuguese, saying, "{{fala}}"
Ambient noise: Quiet natural room acoustics and subtle authentic handling sounds; no background music, no added sound effects. Use one consistent natural female voice at a clear conversational pace across most of the shot, finishing with a brief natural pause without adding, omitting, repeating, or rushing words. Keep the spoken line strictly as off-camera audio without visualizing words in the frame.

Visual exclusions: pure unedited solo POV camera footage preserving the exact rigid product geometry and showing only the demonstrator's two anchored hands, with no extra hands, no additional arms, no other people, no visible face, no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
```

## Clonagem — direção adaptada do vídeo de referência

No formato `clone`, o agente assiste ao vídeo selecionado no grupo e preenche
`cloneVideo.analysis`, `cloneVideo.scenePlan` e `cloneVideo.directions` para cada
take. O compilador usa as direções como texto, sem invocar IA. Elas devem
preservar os objetos e o apoio da imagem da cena associada ao take; composições
repetidas usam a mesma imagem e composições distintas usam imagens próprias. A fala fica
somente em `copy`, e as direções identificam quem fala, enquadramento e gestos.

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 live-action smartphone shot starting from the exact assigned reference frame, with no scene cuts or transitions. Keep the camera stable during product contact, allowing only subtle natural motion when the product is at rest as specified in the direction.

Subject & Action:
{{direcao}}

Keep one simple primary product interaction with a small range of motion, slow even speed, stable support, and light consistent contact. Preserve rigid, continuous geometry, outer silhouette, endpoints, thickness, surface patterns, texture, edges, labels, and components, keeping resting product ends unobstructed and allowing only material behavior supported by the product references. Use only the people and physical objects already visible in the initial frame, keeping the product on its counter or in the same hands without lifting a large supported kit or introducing any extra base, prop, or invented attachment. For a first-person hands-only scene, maintain strictly two hands total — the lone demonstrator's single left and right hands continuously anchored to the bottom-left and bottom-right edges with unchanged skin tone, fingers, nails, and cuffs, keeping upper and side borders clear, with no extra hands, additional arms, other people, or visible face.

Context & Style: Preserve the exact physical world, environment, lighting, scale, rigid product contour, and product labels from the reference image. Raw, unedited live-action smartphone footage with a completely clean, unobstructed camera frame.

Soundstage:
Dialogue: The speaker identified in the direction begins promptly and speaks naturally in Brazilian Portuguese, saying, "{{fala}}"
Ambient noise: Natural room acoustics matching the physical setting; no background music or added sound effects. Speak at a clear natural pace across most of the shot with only a brief natural pause at the end, without adding, omitting, repeating, or rushing words. Keep the spoken line strictly as audio direction without visualizing spoken concepts in the frame.

Visual exclusions: pure unedited camera footage preserving the exact rigid product geometry from the reference frame, with no shape warping, no stretching, no invented attachments, no on-screen text, no captions, no graphic overlays, no digital icons, and no post-production effects.
```

