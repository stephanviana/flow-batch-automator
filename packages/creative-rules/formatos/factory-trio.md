# Fábrica Trio + Esteira

## Objetivo e aplicação

Replicar com precisão o visual limpo de alto impacto do formato viral: no Gancho,
um trio frontal próximo atrás de uma única esteira horizontal cheia de unidades
em galpão bem iluminado com luz branca nítida, racks industriais amarelos/azuis e
caminhão baú aberto lotado atrás; no Body e no CTA, transição para uma das
vendedoras em plano médio-fechado bem próximo atrás de um balcão preto baixo e
reto em stand comercial escuro minimalista com iluminação neutra de estúdio e
filetes finos de LED azul-ciano nas prateleiras atrás. Este documento rege
`factory-trio` e fornece os três templates específicos vinculados em
`formatos/factory-trio.json`.

## Imagens, fala e animação

Prepare duas imagens por variação no objeto `prompt`/`negative_prompt` seguindo
o guia do Nano Banana (`[Reference images] + [Relationship instruction] +
[New scenario]`), mantendo formulação exclusivamente positiva no campo `prompt`:

- `hookImage`: trio bem próximo da cintura para cima diretamente atrás da
  esteira horizontal na base do quadro e diante do caminhão baú aberto lotado.
- `presenterImage`: uma das vendedoras do trio em plano médio-fechado próximo no
  stand escuro minimalista atrás do balcão preto reto paralelo à lente.

O CTA reutiliza diretamente `presenterImage`. Use os templates
`Gancho Fábrica Trio`, `Body Fábrica Trio` e `CTA Fábrica Trio` definidos abaixo.

## Composição e estilo visual do gancho

- **Enquadramento fechado e altura da câmera (9:16):** plano médio fechado frontal
  com lente de 45–50 mm bem próxima à frente da esteira. A metade superior da
  esteira única horizontal (roletes metálicos largos, laterais de aço e fila
  compacta e contínua de `PRODUCT UNITS` completos preenchendo toda a largura de
  borda a borda, mais eventuais caixas marrons fechadas no canto) preenche
  **toda a faixa inferior de 28% a 32%, cortada exatamente pela borda inferior do
  quadro ao longo da estrutura da esteira** — descreva positivamente o trilho e
  os roletes encostados diretamente na borda inferior do frame, mantendo pernas
  abaixo da cintura e piso fora do enquadramento.
- **Topo preenchido pelo caminhão:** a moldura superior escura limpa da traseira do
  caminhão aberto e a estrutura metálica próxima preenchem os **8%–12% superiores
  do quadro** logo atrás das cabeças do trio, mantendo o teto branco fora do
  enquadramento.
- **Trio próximo, uniforme vivo e pegada no meio do produto:** três jovens adultos
  (por exemplo, duas mulheres ladeando um homem ao centro, ou maioria feminina)
  bem próximos, ombro a ombro logo atrás da borda superior da esteira,
  preenchendo o terço central com rostos grandes e postura relaxada e
  comunicativa. Cada integrante segura um `PRODUCT UNIT` completo e rígido na
  altura do peito, **com as duas mãos segurando juntas apenas o meio estrutural
  do corpo em bloco único e firme**, mantendo **todas as extremidades superiores,
  inferiores, laterais, cantos e acessórios dobrados 100% livres no ar e longe
  dos dedos**. Todos vestem o mesmo uniforme funcional de **peça única e cor
  viva sólida** (polo ou camiseta funcional vibrante em cor que contraste com o
  produto), peito e pescoço limpos.
- **Produtos completos e acessórios acomodados na esteira e no caminhão:**
  descreva positivamente cada parte e cor individual do `PRODUCT UNIT` (corpo,
  tampas, cabos, extremidades opostas e base) e instrua que **qualquer alça,
  tira, cordão ou cabo flexível fique dobrado/enrolado rente e colado ao corpo
  principal da peça**, formando uma silhueta limpa e compacta. Na esteira,
  mantenha os `PRODUCT UNITS` alinhados em fila contínua e próxima de borda a
  borda (em pé quando tiverem base larga estável ou deitados paralelos com todas
  as extremidades expostas, conforme a geometria natural da peça). A traseira do
  caminhão traz uma faixa horizontal preta fosca limpa na borda superior e
  interior claro e bem iluminado repleto de fileiras organizadas do mesmo
  `PRODUCT UNIT` completo do piso ao teto do baú, ladeado por racks industriais em
  **amarelo e azul** sob **luz branca natural/diurna nítida**.

## Apresentação e estilo visual do Body e CTA

- **Plano médio-fechado próximo (`medium close-up`, 50 mm):** câmera frontal reta
  e simétrica bem próxima da vendedora, enquadrando do topo da cabeça (próximo
  aos 12% superiores) até a altura do peito/cotovelos, com ombros largos no
  quadro.
- **Continuidade:** mantenha exatamente a mesma apresentadora do trio do gancho
  (rosto, cabelo, tom de pele e mesma polo vibrante de peça única de peito
  limpo).
- **Balcão preto baixo, produto completo e mãos livres nas laterais:** balcão
  preto fosco horizontal reto e paralelo à lente ocupando apenas os **15%–18%
  inferiores** do quadro. Uma única unidade completa (`PRODUCT UNIT`) grande,
  nítida e em escala real repousa centralizada sobre o balcão bem à frente do
  tronco (apoiada em orientação estável para sua geometria real, com cores e
  materiais individuais de cada parte preservados e acessórios flexíveis
  dobrados rentes ao corpo), com **todas as extremidades, pontas, tampas, cabos,
  cantos e dobras 100% visíveis em ar livre**. Os antebraços e as mãos da
  apresentadora repousam calmamente nas laterais externas do balcão, bem
  afastados de todo o contorno do produto.
- **Stand comercial escuro limpo e iluminação neutra:** fundo em estante/painel
  comercial **preto/grafite fosco** com nichos ordenados exibindo
  **exclusivamente réplicas compactas idênticas do mesmo `PRODUCT UNIT`**.
  Iluminação **frontal de estúdio em luz branca neutra suave** sobre rosto,
  uniforme e produto para preservar cores reais, combinada apenas com **filetes
  verticais finos e discretos de LED azul-ciano claro ou branco frio nas
  divisórias das prateleiras**.

## Gancho Fábrica Trio — tomada única do trio na esteira

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take from the initial waist-up image, keeping the exact tight crop, locked tripod framing, and constant perspective throughout.

Subject & Action: All three presenters in the foreground trio maintain lively eye contact with the camera and actively speak every syllable together in synchronized chorus lip-sync with bright smiles and subtle natural head nods while keeping both hands steadily locked around the middle structural body of their held unified product units at chest height, preserving every exposed end, corner, attached part, tucked accessory, and rigid outer contour completely unchanged from the reference frame. Simultaneously, the single horizontal foreground conveyor glides slowly and gently from left to right, translating its closely spaced, rigid complete product units smoothly in their exact resting posture, compact rigid silhouette, and closed outer boundaries from the reference frame. Keep the open truck cargo and yellow-and-blue warehouse racks completely stationary.

Context & Style: Preserve the exact presenters, vibrant single-layer functional polos, bright white daylight warehouse illumination, dark truck header, loaded open truck cargo, single edge-to-edge conveyor, and printed surface details from the reference frame as the entire physical world. Every visible product stays rigid with intact flat surface prints, tucked attachments, closed outer boundaries, and constant shape from start to finish. Raw, real-world smartphone video with clean corners and completely open margins.

Soundstage:
Dialogue: All three presenters start promptly and speak every word together in energetic, crisp unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Quiet natural warehouse room acoustics and soft mechanical conveyor roll captured cleanly on the smartphone microphone, keeping spoken dialogue purely auditory with empty air in front of the scene and clear uncluttered frame borders. Speak cleanly at a natural steady pace and finish with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, closed outer boundaries, surface prints, and physical people of the reference frame from edge to edge, keeping the corners, lower border, and foreground completely empty and open.
```

## Body Fábrica Trio — tomada única no balcão escuro

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action UGC close-up smartphone shot recorded as one unbroken real-time take from the initial chest-up reference image, keeping steady eye-level framing and exact perspective throughout.

Subject & Action: The lone presenter maintains relaxed direct eye contact with the camera lens and speaks naturally while keeping her posture centered behind the narrow matte-black counter. She pairs her explanation with brief, understated conversational hand gestures in open air beside the middle of the product at mid-chest height, keeping all outer ends, corners, caps, lids, handles, tucked attachments, and surface labels completely bare, rigid, and locked stationary on the fixed counter from start to finish.

Context & Style: Preserve the exact presenter, vibrant single-layer polo, bright neutral front key lighting, matte-black lower counter, dark charcoal shelf display stocked with identical compact units, thin subtle cool cyan vertical shelf accents, and physical product surfaces from the reference frame as the complete physical world. True-to-life skin, fabric, and material textures stay consistent in raw real-world smartphone video.

Soundstage:
Dialogue: The presenter speaks clearly and naturally in Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Quiet natural indoor room tone captured cleanly on the smartphone microphone, keeping the entire shot purely live camera audio with empty foreground air and clean open edges. Begin promptly at a steady conversational rhythm and end with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical setting of the reference frame from edge to edge, keeping all corners, sides, and the lower counter border completely empty and open.
```

## CTA Fábrica Trio — tomada única direta para a câmera

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action UGC close-up smartphone shot recorded as one unbroken real-time take from the initial chest-up reference image, keeping steady eye-level framing and exact perspective throughout.

Subject & Action: The lone presenter maintains continuous direct eye contact straight into the camera lens with a warm, confident smile and natural expressive nod while keeping the product resting stationary and rigid on the matte-black counter. Her hands rest calmly along the outer counter edge or make one small relaxed open-palm conversational gesture in open air beside the middle of the product at chest level, keeping every outer end, corner, cap, lid, handle, tucked attachment, and outer contour completely bare and keeping fingers away from the bottom edge of the frame.

Context & Style: Preserve the exact presenter, vibrant single-layer polo, bright neutral front studio light, narrow matte-black counter, dark charcoal shelves with identical compact product units, thin subtle cool cyan vertical shelf strips, and authentic product surfaces from the reference frame as the entire visible reality. Raw, candid live-action smartphone camera feed with completely bare foreground space and clean edges.

Soundstage:
Dialogue: The presenter delivers a warm closing invitation straight to the viewer in clear Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Clean natural indoor room tone recorded directly on the smartphone microphone, keeping every spoken invitation word purely auditory while leaving the foreground, corners, and bottom edge completely empty of objects. Begin promptly at a steady natural pace and finish smoothly with a brief composed pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical setting of the reference frame from edge to edge, keeping the bottom margin, corners, and foreground completely empty and open.
```

## Regras compartilhadas e exclusões de imagem

Aplique `base.md`, seções `[copy]` e `[image]`, escrevendo o campo `prompt` de
`hookImage` e `presenterImage` em **formulação 100% positiva** (incluindo o
corte exato da esteira na borda inferior, a moldura superior escura do caminhão,
as mãos segurando apenas o meio estrutural do produto, acessórios flexíveis
acomodados rentes ao corpo, todas as extremidades e faces externas descritas e
expostas, o balcão reto e a iluminação frontal neutra no Body/CTA). Em
`negative_prompt`, use apenas a guarda abstrata de qualidade, **sem listar
substantivos concretos de objetos, roupas, pisos ou acessórios**:

```text
Visual distortion, altered product proportions, anatomical inaccuracies, inconsistent lighting, unnatural framing, artificial overlays.
```
