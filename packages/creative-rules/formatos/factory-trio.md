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
  com lente de 40–50 mm bem próxima à frente da esteira. A metade superior da
  esteira única horizontal (roletes metálicos largos, laterais de aço e fila de
  `PRODUCT UNITS` grandes apoiados de pé, mais eventuais caixas marrons fechadas
  no canto) preenche **toda a faixa inferior de 28% a 32% até a borda inferior
  absoluta do quadro** — não deixe vãos livres abaixo dos roletes, pés de mesa,
  joelhos, calças abaixo do quadril, sapatos ou piso aparecendo sob a esteira,
  nem crie segunda esteira perpendicular vindo em direção à lente.
- **Topo preenchido sem folga:** a moldura superior escura limpa da traseira do
  caminhão aberto e a estrutura metálica próxima alcançam os **8%–12% superiores
  do quadro**, preenchendo o fundo por trás das cabeças do trio sem teto claro
  vazio sobrando acima do caminhão.
- **Trio apertado, próximo e uniforme vivo:** três jovens adultos (por exemplo,
  duas mulheres ladeando um homem ao centro, ou maioria feminina) bem próximos,
  ombro a ombro logo atrás da borda superior da esteira, preenchendo o terço
  central com rostos grandes e postura relaxada e comunicativa. Cada integrante
  segura um `PRODUCT UNIT` completo e rígido na altura do peito, com dedos fora
  das extremidades e estampas intactas. Todos vestem o mesmo uniforme funcional de
  **peça única e cor viva sólida** (polo ou camiseta funcional vibrante em cor
  que contraste com o produto), peito limpo sem crachás, sem cordões/lanyards e
  sem aventais ou coletes.
- **Iluminação natural de galpão e caminhão aberto:** galpão industrial amplo em
  **luz branca natural/diurna clara e nítida** (sem iluminação roxa, pink ou
  néon ciano/magenta brilhando no teto ou em volta do caminhão). As laterais
  trazem racks industriais reais em **amarelo e azul** carregados de caixas; a
  traseira do caminhão tem uma faixa horizontal preta fosca limpa na borda
  superior e interior claro e bem iluminado repleto de fileiras organizadas do
  mesmo `PRODUCT UNIT` exposto do piso ao teto do baú.

## Apresentação e estilo visual do Body e CTA

- **Plano médio-fechado próximo (`medium close-up`, 50 mm):** câmera frontal reta
  e simétrica bem próxima da vendedora, enquadrando do topo da cabeça (próximo
  aos 12% superiores) até a altura do peito/cotovelos, com ombros largos no
  quadro (evitar plano aberto ou ângulo diagonal).
- **Continuidade:** mantenha exatamente a mesma apresentadora do trio do gancho
  (rosto, cabelo, tom de pele e mesma polo vibrante de peça única sem crachás ou
  lanyards).
- **Balcão preto baixo e produto grande:** balcão preto fosco horizontal reto e
  paralelo à lente ocupando apenas os **15%–18% inferiores** do quadro, com os
  antebraços dela repousando rentes à borda do balcão. Uma única unidade completa
  (`PRODUCT UNIT`) grande, nítida e em escala real repousa centralizada sobre o
  balcão bem à frente do tronco, com todos os cantos, pontas, tampas, cabos ou
  dobras 100% visíveis e livres de cobertura pelas mãos.
- **Stand comercial escuro limpo e iluminação neutra:** fundo em estante/painel
  comercial **preto/grafite fosco** com nichos ordenados exibindo
  **exclusivamente réplicas idênticas do mesmo `PRODUCT UNIT`** (sem variações
  genéricas e sem selos gráficos promocionais flutuando nos objetos). Iluminação
  **frontal de estúdio em luz branca neutra suave** sobre rosto, uniforme e
  produto para preservar cores reais, combinada apenas com **filetes verticais
  finos e discretos de LED azul-ciano claro ou branco frio nas divisórias das
  prateleiras** — sem tubos grossos pink/magenta, sem banho colorido néon no
  rosto ou no balcão e sem placas ou logos digitais.

## Gancho Fábrica Trio — tomada única do trio na esteira

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action smartphone shot recorded as one unbroken real-time take from the initial waist-up image, keeping the exact tight crop, locked tripod framing, and constant perspective throughout.

Subject & Action: All three presenters in the foreground trio maintain lively eye contact with the camera and actively speak every syllable together in synchronized chorus lip-sync with warm smiles, natural nods, and small relaxed upper-body reactions while keeping their held complete product units rigid and steady at chest level with unobstructed edges. Simultaneously, the single horizontal foreground conveyor moves steadily from left to right, translating its upright complete product units smoothly as rigid solid objects without tilting, unfolding, or changing silhouette. Keep the open truck cargo and yellow-and-blue warehouse racks completely stationary.

Context & Style: Preserve the exact presenters, vibrant single-layer functional polos, bright white daylight warehouse illumination, dark truck header, loaded open truck cargo, single edge-to-edge conveyor, and printed surface details from the reference frame as the entire physical world. Every visible product stays rigid with intact flat surface prints and constant shape from start to finish. Raw, real-world smartphone video with clean corners and completely open margins.

Soundstage:
Dialogue: All three presenters start promptly and speak every word together in energetic, crisp unison in Brazilian Portuguese, "{{fala}}"
Ambient noise: Quiet natural warehouse room acoustics and soft mechanical conveyor roll captured cleanly on the smartphone microphone, keeping spoken dialogue purely auditory with empty air in front of the scene and clear uncluttered frame borders. Speak cleanly at a natural pace and finish with a brief pause without rushing, repeating, or altering words.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, surface prints, and physical people of the reference frame from edge to edge, keeping the corners, lower border, and foreground completely empty and open.
```

## Body Fábrica Trio — tomada única no balcão escuro

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action UGC close-up smartphone shot recorded as one unbroken real-time take from the initial chest-up reference image, keeping steady eye-level framing and exact perspective throughout.

Subject & Action: The lone presenter maintains relaxed direct eye contact with the camera lens and speaks naturally while keeping her posture centered behind the narrow matte-black counter. She pairs her explanation with brief, understated conversational hand gestures at mid-chest height beside the product, occasionally touching an open front surface gently while keeping all product corners, folds, handles, tips, and surface labels completely open, flat, rigid, and locked stationary on the fixed counter.

Context & Style: Preserve the exact presenter, vibrant single-layer polo, bright neutral front key lighting, matte-black lower counter, dark charcoal shelf display stocked with identical units, thin subtle cool cyan vertical shelf accents, and physical product surfaces from the reference frame as the complete physical world. True-to-life skin, fabric, and material textures stay consistent in raw real-world smartphone video.

Soundstage:
Dialogue: The presenter speaks clearly and naturally in Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Quiet natural indoor room tone captured cleanly on the smartphone microphone, keeping the entire shot purely live camera audio with empty foreground air and clean open edges. Begin promptly at a steady conversational rhythm and end with a brief natural pause without altering words.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical setting of the reference frame from edge to edge, keeping all corners, sides, and the lower counter border completely empty and open.
```

## CTA Fábrica Trio — tomada única direta para a câmera

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 single-camera live-action UGC close-up smartphone shot recorded as one unbroken real-time take from the initial chest-up reference image, keeping steady eye-level framing and exact perspective throughout.

Subject & Action: The lone presenter maintains continuous direct eye contact straight into the camera lens with a warm, confident smile and natural expressive nod while keeping the product resting stationary and rigid on the matte-black counter. Her hands rest calmly near her waist on the counter or make one small relaxed open-palm conversational gesture beside the product at chest level, keeping every finger away from the bottom edge of the frame and keeping the product silhouette and printed surfaces completely unchanged.

Context & Style: Preserve the exact presenter, vibrant single-layer polo, bright neutral front studio light, narrow matte-black counter, dark charcoal shelves with identical product units, thin subtle cool cyan vertical shelf strips, and authentic product surfaces from the reference frame as the entire visible reality. Raw, candid live-action smartphone camera feed with completely bare foreground space and clean edges.

Soundstage:
Dialogue: The presenter delivers a warm closing invitation straight to the viewer in clear Brazilian Portuguese with accurate lip-sync, saying, "{{fala}}"
Ambient noise: Clean natural indoor room tone recorded directly on the smartphone microphone, keeping every spoken invitation word purely auditory while leaving the foreground, corners, and bottom edge completely empty of objects. Begin promptly and finish smoothly with a brief natural pause.

Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface prints, and physical setting of the reference frame from edge to edge, keeping the bottom margin, corners, and foreground completely empty and open.
```

## Regras compartilhadas e exclusões de imagem

Aplique `base.md`, seções `[copy]` e `[image]` (sempre com escrita positiva no
`prompt`). Em `negative_prompt` de `hookImage`, inclua os riscos específicos do
formato: `shoes, jeans below waist, concrete floor, gap under conveyor, second
perpendicular conveyor, blank white ceiling, purple neon light, magenta neon
tubes, cyan ceiling glow, glowing doorway arch, edge-cropped background workers,
name badge, ID badge, lanyard, apron, vest, platform logos`. Em
`negative_prompt` de `presenterImage`, inclua: `magenta neon light, pink RGB
glow, glowing neon wall tubes, bright beige wall, daylight windows, diagonal
counter, wide distant framing, alternative product variants on shelves, badges,
lanyards, promotional circle stickers on product`.
