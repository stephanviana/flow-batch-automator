# Flow Batch Automator

Aplicação local para organizar e automatizar a produção de vídeos verticais.
Reúne materiais de referência, instruções criativas, preparação de falas e prompts,
geração de imagens e vídeos e download dos arquivos finais.

A operação é organizada em pedidos, formatos e variações. O painel reúne os
materiais; um agente conectado pelo MCP prepara o conteúdo; o servidor valida e
coordena a fila; o executor local (`flow-mcp` e app desktop Electron no Windows) executa as gerações no Google Flow.
As instruções locais definem a linguagem, o objetivo e a direção visual de cada
produção.

Comece por [primeiro uso no Windows](#primeiro-uso-no-windows), configure
[MCPs](#conectar-o-agente-pelo-mcp) e [Skills](#skills-operacionais) e siga o
[passo a passo de um pedido](#do-cadastro-aos-mp4s).
Para manutenção, consulte [biblioteca](#biblioteca-de-instruções),
[configuração](#configuração) e [desenvolvimento](#desenvolvimento-e-validação).

## Como funciona

1. **Monte o pedido.** Cadastre as informações e os materiais, escolha os
   formatos e indique a quantidade de variações.
2. **Prepare o conteúdo.** Peça ao agente para preparar um ou vários números de
   pedido. O MCP entrega os materiais verificados e as instruções correspondentes.
3. **Validação automática.** O servidor confere os campos, as quantidades, os
   vínculos de imagem e a autorização de execução. Cada preparação conserva as
   instruções e os materiais usados.
4. **Execute a fila.** O executor escolhido prepara o projeto do lote no Flow e processa
   um take por vez, registrando as etapas de imagem, vídeo e download.
5. **Acompanhe e receba os arquivos.** O agente acompanha no mesmo chat até os
   MP4s confirmados ou uma interrupção que exija atenção. Os arquivos ficam nos
   downloads configurados do Chrome.

### Organização da produção

| Termo    | Significado no projeto                                                                    |
| -------- | ----------------------------------------------------------------------------------------- |
| Pedido   | Conjunto de informações, materiais, formatos e quantidades a produzir.                    |
| Produto  | Unidade de cadastro usada pelo painel para agrupar informações e materiais de referência. |
| Formato  | Conjunto de instruções de composição, fala e animação.                                    |
| Variação | Uma versão do vídeo, composta por gancho, desenvolvimento (Body) e encerramento (CTA).    |
| Take     | Um dos três vídeos gerados para uma variação.                                             |
| Lote     | Grupo de takes vinculado a um projeto do Flow.                                            |

A configuração padrão usa proporção 9:16, takes de 8 segundos em 720p,
Nano Banana 3 para imagens e Veo 3.1 Lite selecionado por padrão nos novos
pedidos do painel. O botão **Atualizar modelos** consulta por RPC os modelos
ativos na sessão do Flow, incluindo imagens e vídeos. Pedidos e takes já
registrados preservam seu modelo; registros legados sem modelo explícito
continuam resolvendo Omni na compilação.

### Componentes

| Componente          | Responsabilidade                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Painel local        | Cadastro dos pedidos e dos materiais, com a lista de pedidos salvos.                                 |
| Conector MCP        | Preparação, acompanhamento e controle da fila pelo agente, com acesso às instruções e aos materiais. |
| Orquestrador        | Validação, compilação dos prompts, autorizações, fila e persistência.                                |
| App Desktop         | Aplicativo Electron nativo para Windows com painel, perfis Chrome, pareamento e instalação dos MCPs. |
| Executor Chrome     | Conexão CDP ao Chrome dedicado, envio na interface do Flow e confirmação dos downloads.              |
| Biblioteca local    | Regras de copy, imagem e animação e instruções dos formatos.                                         |
| Armazenamento local | Registros em SQLite e materiais importados em arquivos identificados por hash.                       |

A preparação criativa cabe ao agente. O orquestrador compila os textos com os
templates da biblioteca e mantém os registros de execução. O executor usa a
sessão do Flow em um perfil dedicado do Chrome; as credenciais permanecem no navegador.

## Instalação e execução

### Primeiro uso no Windows

O aplicativo Windows é o modo de operação do projeto. Ele executa nativamente
o orquestrador, o SQLite, a biblioteca e o executor Chrome, com controles de
login, perfis e instalação dos conectores MCP:

1. Tenha o Chrome comum e um cliente de agente compatível, Codex ou Antigravity,
   instalados no Windows. A conta do Google deve ter acesso ao Flow e créditos
   para as gerações solicitadas.
2. Execute `Flow-Batch-Setup-0.2.2.exe`, escolha a pasta e conclua a instalação.
   O usuário atual vem selecionado por padrão. Abra **Flow Batch** ao terminar.
   Se usar o ZIP, extraia toda a pasta antes de abrir `Flow Batch.exe`.
   O pacote inclui o runtime; não é preciso compilar o projeto para usá-lo.
3. Use **MCP Antigravity** ou **MCP Codex** para registrar os dois conectores:
   `flow-batch` e `flow-browser`. Essa ação preserva as outras configurações e
   cria backups dos arquivos existentes que forem substituídos; autorize esses
   backups antes da ação. Reabra o cliente para carregar os MCPs.
4. Disponibilize as [Skills operacionais](#skills-operacionais) ao agente e
   abra uma pasta de produção fora do repositório. O workspace padrão dos
   pedidos é `~/.flow-batch/pedidos`.
5. Use **Login / Trocar conta** para entrar no Google Flow manualmente.
   Conclua o login e feche essa janela do Chrome.
6. Clique em **Conectar Flow** e depois em **Parear executor**. Compare o código
   e confirme em **Conexões**. O app conecta o worker após a confirmação.
7. No chat, peça “Liste os pedidos e consulte o estado do executor, sem executar
   gerações”. O agente deve conseguir consultar `flow_list_orders` e
   `flow_browser_executor_status`, com executor autorizado e conectado.
8. Cadastre o primeiro pedido em **Pedidos** e siga o
   [fluxo de produção](#do-cadastro-aos-mp4s).

Nas próximas sessões, abra o app e use **Conectar Flow** para conectar o worker
já autorizado. A barra oferece **Conectar executor** quando ele estiver
desconectado. Use **Perfil Chrome** / **+ Novo perfil** para alternar ou isolar
contas mantendo o pareamento local.

A conexão aguarda até 30 segundos pela confirmação do executor. Solicitações
simultâneas compartilham a inicialização. Se o prazo terminar com o processo ainda
vivo, outra solicitação aguarda esse mesmo processo. Uma confirmação posterior
atualiza o aviso no app; a consulta de status não inicia outro worker.

A conexão mostra imediatamente as etapas de autorização, conexão ao Chrome e
confirmação do executor. Pedidos, Conexões e Vídeos continuam acessíveis durante
a espera. A resposta reaproveita a consulta do Chrome feita na própria conexão;
a autorização do executor continua sendo conferida pela API local. O processo
carrega o servidor MCP apenas no modo MCP, reduzindo o trabalho ao iniciar o worker.
O worker também reutiliza o cache de compilação JavaScript em
`flow-browser/worker-compile-cache/` nas próximas inicializações, sem guardar
autorizações nesse cache.

Os containers de criação e de pedidos salvos têm a mesma altura, com rolagem
interna em cada um. **Limpar pedidos** remove da lista os pedidos elegíveis,
preservando materiais e histórico. Pedidos em preparação ou com trabalho
pendente continuam disponíveis.

A barra e o painel carregam em paralelo, com fundo escuro desde a criação, e a
janela aparece quando as duas páginas estão carregadas. A abertura do painel não
espera a consulta de status do Chrome.

Adicionar ou remover anexos preserva as prévias existentes para evitar
decodificar imagens e carregar vídeos novamente.

A barra superior mantém navegação, perfil e ações em uma única linha, com
rolagem horizontal nas janelas menores. Botões e campos têm altura de 36 px,
tipografia e espaçamento uniformes. A área do painel acompanha a altura da barra
ao abrir o formulário de perfil ou redimensionar a janela, sem cobrir os controles.

O ícone do app e do painel usa o mesmo símbolo F, mantido em `shared/branding/`.
O build inclui o PNG na janela e o ICO no executável Windows, sem assinatura de
código. `pnpm icons:generate` recria PNG e ICO a partir do SVG usando o Chromium
isolado já instalado para os testes; não instala ferramentas no sistema.

O pacote desktop distribui somente os arquivos compilados e as dependências de
produção, sem incluir fontes, testes, caches ou pacotes de versões anteriores.

### Gerar o pacote a partir do código

Esta etapa é para desenvolvimento ou distribuição. Use Node.js compatível com
[`package.json`](package.json) (`>=24.22.2 <25` ou `>=26.12.1 <27`) e pnpm 12.15.0:

```sh
pnpm install --frozen-lockfile
pnpm desktop:dist:win
```

O comando gera, em `packages/desktop/release/`, o instalador
`Flow-Batch-Setup-0.2.2.exe`, o ZIP `Flow Batch-0.2.2-win.zip` e a pasta
`win-unpacked/` com `Flow Batch.exe`. A geração não instala nem inicia o app.
O instalador preserva os dados locais na desinstalação.

O empacotamento fixa `toolsets.nsis: "1.2.1"` (NSIS 3.12), disponível no
[electron-builder adotado](https://www.electron.build/v26/docs/api/app-builder-lib.interface.toolsetconfig/).
O runtime do instalador fica no cache do projeto, sem instalar NSIS globalmente.
O instalador completo usa payload ZIP, sem pacotes diferenciais.

O instalador é gerado no Windows nativo ou no WSL com interoperabilidade Windows.
No WSL, o comando usa o runtime Node do próprio aplicativo Windows recém-empacotado
para concluir o instalador, sem instalar ferramentas globais. As dependências do
empacotador ficam em cache local com um layout compatível com o Windows.

### Biblioteca e dados locais

O app mantém os dados em `~/.flow-batch` por padrão. No Windows, essa pasta fica
no diretório do usuário. O SQLite e os materiais ficam em `data/`, as instruções
em `biblioteca/`, o workspace do agente em `pedidos/` e os perfis do executor em
`flow-browser/`. Os MP4s permanecem em `~/Downloads/Flow/Videos/`.

Na primeira abertura, o app inicia a biblioteca a partir das instruções incluídas
no pacote. Bibliotecas existentes são preservadas; atualizar o aplicativo não
substitui seus textos, capturas, pedidos ou materiais. Uma biblioteca externa pode
ser selecionada pela variável `FLOW_LIBRARY_DIR` no ambiente do processo.

Para preparar uma biblioteca externa pelo checkout:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm library seed /CAMINHO/Biblioteca-Flow
pnpm library validate /CAMINHO/Biblioteca-Flow
```

`library seed` inicia a edição de instruções do projeto em uma pasta nova ou em
um scaffold vazio sem capturas. Bibliotecas com conteúdo próprio são preservadas.

Com o app aberto, o painel está em <http://127.0.0.1:4319/orders> e a confirmação
do executor em <http://127.0.0.1:4319/connect>. Os conectores MCP dependem da API
local iniciada pelo aplicativo. Execute o app, o Node dos conectores de navegador
e o Chrome no mesmo sistema operacional.

### Conectar o agente pelo MCP

O MCP fornece as ferramentas que o agente chama. A instalação pelo botão do
desktop registra os dois servidores no cliente escolhido:

| Servidor       | Responsabilidade e ferramentas principais                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| `flow-batch`   | Pedidos, materiais, preparação e fila: `flow_checkout`, `flow_publish`, `flow_approve` e `flow_wait_order`. |
| `flow-browser` | Chrome e executor: `flow_browser_connect`, `flow_browser_pair` e `flow_browser_executor_status`.            |

Os MCPs dependem do app aberto. Instalar os conectores não autentica no Google,
não confirma o pareamento e não autoriza gerações. O agente precisa conseguir
ler os arquivos locais retornados pelo checkout e editar a preparação. Para
clonagem, também precisa analisar o MP4 e seu áudio.

Como alternativa para quem trabalha pelo checkout, execute após `pnpm build`
somente o comando correspondente ao cliente utilizado:

```sh
pnpm mcp:install codex
pnpm mcp:install antigravity
```

Essa CLI registra somente `flow-batch` no cliente escolhido e guarda o conector em
`~/.flow-batch/mcp/`. Ele preserva os valores das configurações e cria backups
antes de substituir arquivos; autorize esses backups antes de executá-lo.
Reabra o cliente para carregar a conexão.

Para registrar também `flow-browser`, prefira o botão do desktop ou a
[configuração manual do MCP de navegador](#mcp-de-navegador-e-executor-local).
Nenhum desses instaladores copia ou registra Skills.

Para escolher o workspace de produção e o endereço do servidor:

```sh
pnpm mcp:install codex --workspace /CAMINHO/Pedidos-Flow --server http://127.0.0.1:4319
```

`--config ARQUIVO` seleciona a configuração do cliente; `--directory PASTA`
seleciona onde guardar o conector. O workspace padrão é `~/.flow-batch/pedidos`.
Use uma pasta de produção separada do código da aplicação.

O conector também pode ser baixado do servidor:

```sh
curl --fail http://127.0.0.1:4319/agent/flow-batch-mcp.mjs -o /CAMINHO/flow-batch-mcp.mjs
node /CAMINHO/flow-batch-mcp.mjs --install codex
```

### Skills operacionais

As Skills orientam o agente sobre como usar as ferramentas. As regras criativas
vêm da biblioteca local capturada no checkout; as Skills descrevem a operação.

| Skill                                            | Quando usar                                                                     |
| ------------------------------------------------ | ------------------------------------------------------------------------------- |
| [`flow-orders`](skills/flow-orders.md)           | Consulta, preparação, execução autorizada, acompanhamento e revisão de pedidos. |
| [`flow-clone-video`](skills/flow-clone-video.md) | Complemento de `flow-orders` para analisar o MP4 e preparar grupos de clonagem. |

Para disponibilizá-las ao agente:

1. Obtenha os dois arquivos pelos links acima. Eles são mantidos diretamente em
   `skills/` no repositório; o instalador Windows não os instala no cliente.
2. Guarde-os em uma pasta acessível ao agente, por exemplo `C:/Flow/skills/`,
   e disponibilize seu conteúdo pelo mecanismo de Skills do cliente. Se não
   houver esse mecanismo, peça explicitamente a leitura dos arquivos no chat.
3. Antes de operar pedidos, use uma instrução como: “Leia
   `C:/Flow/skills/flow-orders.md` para operar os pedidos. Para clonagem, leia
   também `C:/Flow/skills/flow-clone-video.md`. Use os MCPs locais e as instruções
   retornadas pelo checkout.” Ajuste os caminhos para sua pasta.
4. Ao atualizar o projeto, confira se o cliente está lendo as versões atuais
   desses arquivos. Atualizar o app ou reinstalar os MCPs não atualiza Skills
   já copiadas nem substitui a biblioteca criativa local.

A leitura das Skills não inicia produção. A solicitação do usuário no chat
define os pedidos e a autorização para executar.

### MCP de navegador e executor local

O pacote `packages/flow-mcp` contém um servidor MCP próprio para consultar e
executar no Flow pela interface, usando Playwright/CDP em um Chrome com perfil dedicado.
A implementação foi orientada pela arquitetura do
[GTAI-1/flow-mcp](https://github.com/GTAI-1/flow-mcp); não exige instalar esse projeto
separadamente.
O agente continua criando copys e prompts pelo MCP `flow-batch`; o executor local
recebe da fila os takes já preparados e autorizados.

Após instalar as dependências e compilar o projeto:

```sh
pnpm flow:login
# Conclua o login manual e feche a janela antes do próximo comando.
pnpm flow:connect
pnpm flow:status
pnpm flow:mcp
```

Para usar um executável em outro local, configure-o uma vez:

```sh
pnpm flow:login --chrome /CAMINHO/Chrome/chrome
```

O caminho fica em `settings.json` na pasta de estado do MCP. Essa preferência é
local ao sistema operacional; `FLOW_BROWSER_CHROME` tem precedência quando
exportada. Use o Chrome comum para a conta real. O Chrome for Testing é reservado
aos testes sintéticos; sua disponibilidade não comprova que o Google aceitará
um login real nesse navegador.

`flow:login` abre uma janela comum para entrar no Google manualmente, sem CDP,
conexão Playwright ou scripts durante a entrada das credenciais. O perfil fica
em `~/.flow-batch/flow-browser/chrome-profile`. Enquanto essa janela estiver
aberta, `flow:status` informa `manual-login`, sem consultar a conta, e o controle
fica bloqueado. Conclua o login e feche essa janela; `flow:connect` reabre o mesmo
perfil e conecta a automação. O estado e os arquivos do perfil são preservados.
No Windows, se a consulta do PID salvo retornar `EPERM`, o aplicativo confirma
sua existência na lista de processos antes de considerar o login ainda aberto.
Um registro antigo de processo encerrado permite abrir o login novamente, sem
apagar o perfil ou a sessão salva.

Se aparecer “This browser or app may not be secure”, o Google recusou esse
contexto de autenticação. A [orientação do Google](https://support.google.com/accounts/answer/7675428?co=GENIE.Platform%3DDesktop&hl=pt-BR)
inclui usar um navegador compatível e atualizado e informa que logins sob
automação podem ser bloqueados. A separação do login manual não garante a
aceitação da conta. Não são alteradas proteções do navegador nem exportados
cookies para tentar autenticar outro contexto.

A descoberta das ferramentas funciona com o Chrome fechado. Encerrar o cliente
MCP mantém a janela e a sessão do Chrome. As consultas posteriores usam apenas
o perfil dedicado aberto por `flow:connect`.

O processo MCP deve executar no mesmo sistema operacional do Chrome. Para
Chrome do Windows, use Node do Windows e caminhos Windows; para execução no WSL,
use um Chrome Linux com sessão gráfica. Não são configurados encaminhamento
de portas, acesso remoto ou alterações globais do navegador. A consulta real
via MCP foi validada em Linux/WSLg com Chrome comum: login manual preservado
após reabrir o perfil, abertura de projeto existente, listagem de mídias e
confirmação de uma imagem pelo ID. O percurso de geração e download do novo executor
é validado com respostas sintéticas em Chrome isolado. Essas validações não
substituem a conferência da geração correspondente no Flow real.

Com o aplicativo aberto, a conexão também pode ser feita pela CLI nativa:

```sh
pnpm flow:pair
# Abra a confirmationUrl retornada, compare o código e confirme em /connect.
pnpm flow:executor-status
pnpm flow:worker
```

`flow:worker` fica em primeiro plano. Pelo MCP, `flow_browser_start_worker`
inicia o processo em segundo plano. Escolha o `clientId` retornado por
`flow_browser_executor_status` ao publicar ou aprovar um pedido pelo `flow-batch`.
A conexão exige confirmação explícita em `/connect`; iniciar o processo não
autoriza pedidos novos nem repetições. `pnpm flow:pause` pausa os próximos takes,
sem interromper a geração já enviada. Um novo despacho exige autorização no chat.

A identidade do executor usa assinatura P-256 e desafios de uso único, com
protocolo v10, mantendo conexão de executores v9 para seus contratos existentes.
Sua chave local fica em `executor-identity.json` na pasta de estado,
com permissão 0600 nos sistemas POSIX; ela não contém credenciais do Google.
As credenciais do Flow permanecem no perfil do Chrome. Operações que navegam ou
percorrem a grade reservam o navegador para não interferir em um take ativo.
O Chrome controlado mantém timers e renderização quando sua janela fica coberta;
no Windows, a detecção de oclusão é desativada somente nessa inicialização do
perfil dedicado. Isso evita que verificações de clique parem sem quadros de
animação. O login manual mantém a abertura normal do Chrome.
Antes de interagir com o projeto e abrir as configurações, o executor restaura
uma janela minimizada e confirma um quadro visível. Se o Chrome não renderizar,
a etapa para antes de enviar geração.
Após interrupção com lock persistente, confira o processo e a fila antes de
qualquer remoção manual; não há retomada automática de gerações.

Os novos takes desse executor registram `driver: browser-ui` e `seed: null`,
pois a interface não oferece controle de seed. Contratos anteriores mantêm seus
valores. O executor confere modelo, proporção, duração, resolução e quantidade
antes de enviar, exige custo zero para imagem e limita o vídeo a 25 créditos
por take. A proporção é confirmada pelo menu `Aspect ratio` do Flow ou pelos
botões de opção da interface anterior. Se uma opção ou cotação não puder ser
confirmada, interrompe o envio.
Os prompts são preservados sem edição. Imagens reutilizadas são conferidas pelo ID;
não existe geração de substituição.

O modo híbrido é o transporte de execução do projeto, identificado por
`browser-ui`. O envio da referência, do prompt e da geração usa os controles
nativos da página. O acompanhamento combina as respostas de rede emitidas pelo
Flow com consultas RPC de leitura dos IDs confirmados. A configuração de
transporte por `FLOW_BROWSER_DRIVER` foi retirada.

Registros históricos conservam seus dados e recibos. Takes de transportes
retirados exigem substituição autorizada antes da execução. As consultas RPC
aceitam somente catálogo de modelos, listagem, status e leitura de mídia; upload, geração e criação
de projeto passam pela interface. A verificação do Flow acontece no próprio fluxo
da página. O adaptador distingue o ID da mídia do ID do item da biblioteca e
consulta o endereço atual do vídeo para o download.

A pausa entre etapas de preparação é de 10 segundos e o intervalo após cada
MP4 confirmado é de 45 segundos. Controles aguardam até 30 segundos, o upload
até 60 segundos e o recibo de rede até 180 segundos. A conferência do prompt
termina ao confirmar o texto exato, com limite de 10 segundos. O acompanhamento
do vídeo tem limite de 15 minutos, com consultas de leitura a cada 15 segundos.

A preparação depende dos controles de upload, editor, configurações, seletor de
imagem e botão de geração. Os seletores priorizam papéis e nomes acessíveis, e o
editor aceita elementos editáveis e textarea. Referências enviadas, imagens novas
e imagens reutilizadas são confirmadas por ID e projeto pelas consultas RPC.
A URL da listagem do projeto identifica a opção no seletor mesmo sem miniatura na
grade, inclusive quando o seletor usa outro domínio ou tamanho de miniatura ASB.
A consulta individual confirma a disponibilidade; sua URL pode apontar ao arquivo
original e não à miniatura do seletor.
A URL fica apenas na tentativa em memória. A imagem nova tem limite de confirmação
de 4 minutos; a reutilizada, de 30 segundos, com consultas a cada 3 segundos.
Sessões antigas sem metadados RPC mantêm a confirmação pela grade.
O andamento do vídeo usa os IDs e respostas de rede, e o
download usa os eventos do Chrome. Mudanças nos controles do Flow ou no formato
das respostas RPC podem exigir ajustes no executor.

O download precisa dos eventos de início e conclusão do Chrome, com GUID, e de
um arquivo MP4 com tamanho correspondente. Os arquivos vão para `~/Downloads/Flow/Videos/...`
ou para `FLOW_BROWSER_DOWNLOADS_DIR/Flow/Videos/...`, sem sobrescrever arquivos.
As tentativas, checkpoints, autorizações, pausas e resultados incertos ficam
registrados no orquestrador e podem ser consultados pelo chat.

Como alternativa manual pelo checkout já compilado, configure o cliente MCP para
executar `node /CAMINHO/flow-batch-automator/packages/flow-mcp/dist/main.js`,
com o nome de servidor `flow-browser`, ao lado do conector de pedidos `flow-batch`.
O comando não modifica configurações dos clientes automaticamente.

| Ferramenta                     | Comportamento                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `flow_browser_status`          | Informa sessão, projeto, idioma e geração em andamento.                                                            |
| `flow_browser_login`           | Abre ou reutiliza o Chrome dedicado para o usuário fazer login manualmente.                                        |
| `flow_browser_connect`         | Após o login e o fechamento da janela manual, reabre o mesmo perfil e conecta o controle.                          |
| `flow_browser_open_project`    | Abre um projeto existente por UUID na mesma aba; preserva textos no compositor e recusa navegação durante geração. |
| `flow_browser_assets`          | Percorre a grade da visualização atual e lista imagens/vídeos com IDs estáveis, dentro dos limites informados.     |
| `flow_browser_find_image`      | Confirma uma imagem por ID no projeto informado.                                                                   |
| `flow_browser_pair`            | Solicita a conexão local e retorna código e URL para confirmação em `/connect`.                                    |
| `flow_browser_executor_status` | Consulta autorização, conexão e `clientId` do executor.                                                            |
| `flow_browser_start_worker`    | Inicia o executor já autorizado para receber os pedidos destinados a ele.                                          |
| `flow_browser_pause_worker`    | Pausa o início dos próximos takes.                                                                                 |

As consultas respeitam a visualização e os filtros existentes. A listagem informa
se atingiu o fim da rolagem e se encontrou mídias sem ID estável; isso não prova
que todas as mídias do projeto foram consultadas. Títulos repetidos permanecem
separados pelos IDs. URLs assinadas não servem como identidade nem são retornadas.
Uma imagem não confirmada encerra a consulta, sem gerar uma substituta.

### Consultar, atualizar e parar

Consulte o pareamento e a conexão do executor na barra do aplicativo. O chat usa
`flow_queue_status` e `flow_order_diagnostics` para acompanhar os pedidos e suas
etapas reais.

Para atualizar a instalação a partir do checkout, gere o pacote com
`pnpm desktop:dist:win`. Encerre normalmente o app antes de substituir seus
arquivos. No desenvolvimento pelo WSL, `pnpm desktop:dev:win` recompila os pacotes
e abre a instalação Windows. Recarregue o cliente MCP após atualizar seu conector
e use **Conectar Flow** quando precisar reconectar o executor.

Fechar o aplicativo encerra o servidor e o worker, preservando o SQLite, os
materiais, a biblioteca e os downloads. Se houver geração ativa, pause os próximos
takes e confira o resultado antes de encerrar. Uma interrupção não autoriza reenvio.
A API escuta somente em `127.0.0.1:4319` por padrão.

## Uso dos pedidos

O painel organiza cada pedido por produtos, com informações, imagens de
referência, materiais adicionais, formatos e quantidades. É possível acumular
várias imagens e remover cada uma individualmente. A imagem marcada como
**Principal no Flow** é usada na geração; todas as referências ficam disponíveis
para a preparação criativa.

Cada produto admite até 30 materiais. Imagens e documentos podem ter até 8 MB;
o MP4 de referência para clonagem pode ter até 64 MB.

### Do cadastro aos MP4s

1. **Cadastre o produto em Pedidos.** Informe nome, detalhes e materiais reais.
   Selecione a foto **Principal no Flow**; as demais referências também ficam
   disponíveis para o agente.
2. **Escolha a produção.** Marque os formatos, a quantidade de variações e os
   modelos de imagem e vídeo. Nano Banana 3 e Veo 3.1 Lite vêm selecionados nos
   novos pedidos. **Atualizar modelos** relê o catálogo sem alterar o rascunho
   nem os pedidos salvos; uma escolha retirada fica sinalizada para revisão.
   Se o Chrome estiver fechado ou ocupado, o painel informa que a disponibilidade
   das opções ainda não foi confirmada. Para clonar,
   anexe o MP4 e escolha **Adaptar formato** ou **Preservar copy**.
3. **Salve e anote o número.** No chat do agente configurado, indique os números
   e se quer executar ou apenas preparar para revisão, conforme os exemplos abaixo.
4. **O agente prepara.** Ele consulta os pedidos, reserva cada um, lê todos os
   materiais e as instruções capturadas e preenche as falas e os prompts. Na
   clonagem, analisa também o vídeo, o áudio e a associação das cenas.
5. **O servidor valida e despacha.** Quando a solicitação inclui execução,
   a publicação validada entra na fila do executor autorizado. Se você pediu
   apenas revisão, a preparação fica salva, sem enviar gerações ao Flow.
6. **O executor gera e o agente acompanha.** O executor prepara o projeto do
   lote, gera os takes em sequência e confirma os downloads. O agente acompanha
   pelo UUID de cada pedido até a conclusão ou uma pausa, falha, desconexão,
   bloqueio ou resultado incerto. Nesses casos, informa o diagnóstico e a ação
   necessária. Uma repetição exige a autorização correspondente no chat.
7. **Confira a entrega.** Cada variação produz `01-Gancho.mp4`, `02-Body.mp4` e
   `03-CTA.mp4` em `~/Downloads/Flow/Videos/<produto>--<formato>--<identificador>/`.
   A entrega são os três takes separados. O agente lista os arquivos confirmados
   pelo Chrome; uma geração visível no Flow, sozinha, não confirma a entrega.

Exemplos de solicitação no chat:

- **“Prepare o pedido 12.”** Autoriza a preparação e a execução dos formatos e
  quantidades desse pedido, incluindo o consumo de créditos correspondente.
- **“Apenas prepare os pedidos 12 e 15 para revisão.”** Salva a preparação para
  consultar a prévia antes da execução.
- **“Execute o pedido 12.”** Autoriza executar uma preparação já existente.

O fluxo técnico correspondente usa estas ferramentas, sem exigir que o usuário
escreva as chamadas manualmente:

| Etapa                         | Ferramentas e comportamento do agente                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Consultar                     | `flow_list_orders`, `flow_show_order` e `flow_browser_executor_status`; fixa os pedidos e o executor escolhidos.           |
| Reservar e ler                | `flow_checkout`; lê o contexto integral e os materiais, usando os caminhos retornados. Renova com `flow_renew` se preciso. |
| Preparar                      | Preenche `preparacao.json`, preservando IDs, materiais, modelo, formatos e quantidades do pedido.                          |
| Publicar e executar           | `flow_publish` com `execute=true` e `userAuthorized=true` para o pedido direto de preparação e execução.                   |
| Publicar somente para revisão | `flow_publish` com `execute=false`; uma execução posterior autorizada usa `flow_approve`.                                  |
| Acompanhar                    | `flow_wait_order` por UUID enquanto `in_progress`; em interrupções, `flow_order_diagnostics` e `flow_queue_status`.        |

A reserva dura 30 minutos. Quando houver vários executores autorizados, escolha
qual executará o pedido. Mantenha o app e o Chrome dedicado abertos durante a
execução; o acompanhamento pelo agente depende da sessão ativa no chat.

### Formatos e imagens

| Formatos disponíveis                                                                                                   | Imagens por variação                                                                     |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Fábrica Padrão, Fábrica Grupo, Fábrica + Caminhão, Fábrica Esteira Inclinada, Fábrica Trio + Esteira e Fábrica Cascata | Uma para o gancho e outra para o Body; o CTA reutiliza a imagem do Body.                 |
| POV + Vendedora                                                                                                        | Gancho com mãos e voz fora de câmera; Body e CTA compartilham a imagem da apresentadora. |
| Full POV                                                                                                               | Uma imagem compartilhada pelos três takes, com mãos e voz fora de câmera.                |
| Full Vendedora                                                                                                         | Uma imagem compartilhada pelos três takes.                                               |
| Clonagem                                                                                                               | Uma a três imagens, conforme o plano de cenas da referência.                             |

Na clonagem, o agente analisa o MP4 e associa os takes às cenas observadas.
Cenas repetidas reutilizam a imagem do primeiro take que a gerou; cenas distintas
recebem imagens próprias. A foto principal mantém a identidade visual do produto.

O modo **Adaptar formato** cria novas falas a partir da estrutura da referência.
**Preservar copy** mantém a transcrição conferida em cada take e entre as
variações, adaptando a direção visual. O agente analisa o áudio e o servidor
valida a correspondência dos textos.

### Controle da fila pelo chat

Use o painel para salvar o pedido e anotar seu número. Peça ao agente, por exemplo,
“Qual é o andamento do pedido 12?”, “Pause a fila” ou “Retome a fila”.
O executor continua em segundo plano enquanto o app e o Chrome dedicado estiverem abertos.

| Ferramenta do `flow-batch`                                            | Operação                                                                                             |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `flow_queue_status`, `flow_order_diagnostics`                         | Consultam a pausa, os executores, os takes, dependências e MP4s confirmados.                         |
| `flow_wait_order`                                                     | Acompanha a execução até os downloads confirmados ou uma situação que exija atenção.                 |
| `flow_queue_control`                                                  | Pausa ou retoma trabalhos já autorizados.                                                            |
| `flow_cancel_take`, `flow_cancel_order`                               | Cancelam um take pendente ou um pedido ainda sem despacho.                                           |
| `flow_resolve_take`, `flow_retry_take`                                | Registram a revisão de um resultado ou autorizam outra tentativa com o conteúdo da última tentativa. |
| `flow_authorize_download_recovery`, `flow_download_recovery_status`   | Autorizam e consultam a recuperação do download de um vídeo existente no Flow, sem gerar mídia.      |
| `flow_review_dispatch`, `flow_resume_dispatch`, `flow_close_dispatch` | Consultam grupos, retomam bloqueios elegíveis ou encerram grupos conforme o diagnóstico.             |
| `flow_set_auto_retry`, `flow_clear_orders`                            | Gerenciam a autorização de tentativa automática e removem pedidos elegíveis da lista.                |

A pausa fica gravada no orquestrador, inclusive após reconexão. Ela impede novos
takes e novas reservas de criação de projeto. Uma tentativa ativa pode terminar.
A fila executa um take por vez e espera 45 segundos após um download confirmado.

Para retirar produtos restantes sem gerar seus próximos takes, pause a fila e
consulte cada grupo com `flow_review_dispatch`. `flow_close_dispatch` aceita
grupos pendentes sem projeto iniciado nem takes, além de grupos bloqueados ou
despachados com todos os takes concluídos, cancelados ou com falha confirmada.
O encerramento preserva materiais, autorização, histórico e arquivos; criação
de projeto em andamento e takes pendentes, ativos ou incertos impedem a operação.
Grupos encerrados saem da contagem de despachos pendentes. O acompanhamento
continua nos grupos mantidos e informa encerramento parcial quando todos os
MP4s restantes forem confirmados, preservando as falhas e os cancelamentos no histórico.

As interações com o editor aguardam até 30 segundos, o upload até 60 segundos e
a resposta de envio até 3 minutos. Há 10 segundos de estabilização entre o upload
e a geração da imagem e entre a imagem confirmada e o envio do vídeo. Esses prazos
dão margem ao carregamento; não autorizam reenvios nem garantem aceitação pelo Flow.
As consultas RPC fazem apenas leitura. A verificação nativa acontece no envio
pela página. Uma recusa
explícita de atividade sem recibo de operação é registrada como falha e para a
fila para revisão, sem repetir a chamada. Respostas ambíguas continuam incertas.

Ao pedir “Prepare o pedido 12” ou autorizar a execução de uma preparação, o
agente deve acompanhar por padrão no mesmo chat. Isso também vale para novas
tentativas, revisões executadas e retomadas autorizadas da fila. Enfileirar o
trabalho não encerra o acompanhamento: o agente consulta `flow_wait_order` pelo
UUID enquanto `in_progress`, inclusive quando uma janela de consulta terminar.
A resposta final lista os MP4s confirmados pelo Chrome ou informa a etapa da
pausa, falha, desconexão ou resultado incerto e a ação necessária. Preparações
sem execução não iniciam acompanhamento. Para sair após enfileirar, diga
“Só despache o pedido 12, sem aguardar”. O executor continua em segundo plano
se o chat fechar. A resposta de acompanhamento depende da sessão ativa.

Os vídeos de cada variação ficam juntos nos downloads do Chrome:

```text
Flow/Videos/<produto>--<formato>--<identificador>/
  01-Gancho.mp4
  02-Body.mp4
  03-CTA.mp4
```

A conclusão exige confirmação do download pelo Chrome. O histórico registra
as tentativas, as autorizações e as etapas de geração.
Uma pasta pode ficar incompleta quando um take falha. Consulte o diagnóstico
por variação: takes concluídos de outros formatos continuam em suas próprias
pastas, e takes que reutilizam uma imagem aguardam a conclusão de sua origem.

### Falhas e revisão

O executor aguarda os controles de configuração aparecerem e confirma o
fechamento do painel antes de continuar. Uma opção ausente ou um painel que
não fecha interrompe a etapa antes do envio da geração correspondente.

O modo `browser-ui` envia pela interface e acompanha as respostas de rede. Após
receber o ID da operação, também consulta o status existente a cada 15 segundos,
sem reenviar a geração ou recarregar a aba. A janela de confirmação é de 15 minutos.
A identificação do prompt aceita editor rico e textarea, prioriza o campo com nome
acessível de prompt e interrompe a etapa se houver ambiguidade. O seletor de mídia
aceita o ID exato ou a URL retornada pela leitura da imagem, mesmo sem miniatura
na grade visível. Referências, imagens geradas e reutilizadas são consultadas
no projeto por RPC de leitura. Sessões antigas sem metadados RPC
continuam usando a consulta da grade. A confirmação
do frame e as opções de geração continuam dependendo dos controles do Flow.

Uma substituição autorizada de transporte cria novos takes e mantém as entradas,
as tentativas e os hashes anteriores. Os registros substituídos continuam acessíveis
por UUID e aparecem nos vínculos do diagnóstico. A fila e a contagem do pedido usam
os substitutos. A incorporação de uma validação nativa exige o histórico real do
executor, o GUID de download e a conferência do MP4 e da mídia no Flow.

Confira o projeto e os downloads antes de resolver um resultado incerto pelo chat.
`flow_resolve_take` registra falha confirmada ou ausência de envio. Um envio confirmado
pelo Flow exige revisão com resultado de falha e o histórico preserva os checkpoints.

Se um vídeo atual ou de um registro histórico já foi enviado pelo navegador e o take ficou incerto antes de iniciar o download,
`flow_authorize_download_recovery` registra a autorização específica do chat,
com `taskId`, `requestId`, `expectedRevision` e `userAuthorized=true`.
Execute o `recoveryId` retornado com `flow_browser_recover_download` no executor
nativo. A operação confere os IDs existentes, consulta um endereço atual da mídia
e exige a conclusão do Chrome e o MP4 válido. Ela preserva os checkpoints,
a tentativa e a falha anteriores, não cria outra geração e não sobrescreve arquivos.
Uma recuperação iniciada não é repetida automaticamente. Consulte seu estado
antes de agir; retome a fila separadamente quando o usuário tiver pedido.

Ao pedir a revisão de um take no chat, o usuário autoriza revisar a fala e o
prompt e gerar uma única nova tentativa de vídeo com a imagem existente. O agente consulta
`flow_review_take` e publica a revisão com `flow_prepare_take_revision`.
Para revisar sem executar, a versão fica preparada; a execução posterior usa
`flow_approve_take_revision`. Os parâmetros, a imagem, os materiais e a entrada
original permanecem vinculados ao histórico. Quando a imagem ainda não foi
confirmada, o diagnóstico mostra por que essa revisão está indisponível.

Um vídeo concluído também pode receber uma revisão de conteúdo solicitada no
chat. Com a fila pausada e sem takes ativos ou incertos, a autorização cria um
take substituto vinculado, indicado por `replacementTaskId`, que reutiliza a
imagem pelo ID e gera somente um vídeo. O registro concluído, seus checkpoints
e o MP4 anterior permanecem preservados. A nova saída usa o mesmo diretório e
um nome com `--revisao-<identificador>.mp4`. O substituto ocupa a posição do
original na fila; retome a execução quando solicitado no chat.

Repetir o conteúdo da última tentativa exige conferir a falha no Flow e
autorizar no chat o orçamento informado no diagnóstico.
As proteções contra repetição abrangem imagens e vídeos: uma imagem já confirmada
é reutilizada pelo ID, com zero novas imagens; se não for encontrada, o executor
para sem gerar uma substituta. Um vídeo já localizado impede outra geração mesmo
quando o download falhou. Envio sem resultado confirmado exige revisão antes de
repetir. Essas verificações dependem das evidências registradas e da conferência
no Flow; não garantem execução exatamente uma vez. O agente acompanha também a
nova tentativa até os downloads confirmados ou uma interrupção que exija ação.
`flow_set_auto_retry` concede até uma tentativa extra por take em 24 horas, somente
para falhas comprovadas antes do envio. Resultados incertos exigem revisão e
recusas de conteúdo exigem revisar o take.

`flow_unusual_activity` indica uma recusa retornada pelo Google Flow. Uma
resposta explícita à chamada de envio sem recibo de operação registra uma falha
e para a fila. Se a resposta for ambígua ou a recusa ocorrer em uma consulta
após o envio, o resultado continua incerto. Em ambos os casos, confira no
diagnóstico a última etapa registrada e os arquivos confirmados.

A [ajuda do Google Flow](https://support.google.com/flow/answer/16353333?hl=pt-BR)
recomenda aguardar alguns minutos e desativar VPN ou proxy, se estiverem em uso.
Confira a conta e os avisos na interface normal do Flow. Se a recusa persistir,
use a opção de enviar feedback do próprio Flow. Para novos takes submetidos pela
interface, mantenha o modo padrão `browser-ui`. Takes registrados preservam seu
driver. Uma nova tentativa de geração exige conferência do resultado anterior e
autorização específica no chat.

Grupos bloqueados podem ser encerrados pelo chat quando suas condições permitirem.
`flow_clear_orders` retira pedidos elegíveis da lista, preservando os materiais,
resultados e histórico. Ao esvaziar a lista de pedidos, um novo
ciclo de numeração começa em #1.

## Biblioteca de instruções

A edição distribuída fica em [`packages/creative-rules/`](packages/creative-rules),
um pacote de dados independente no monorepo. `base.md` reúne as seções
`[common]`, `[copy]`, `[image]` e `[animation]`; `formatos/` contém as orientações
dos formatos, acompanhadas de definições `formatos/*.json`. Copy, identidade visual, composição, apoio físico e movimento
são definidos nessa biblioteca.

A biblioteca ativa usa `FLOW_LIBRARY_DIR`, depois `LIBRARY_DIR`, ou a pasta
`~/.flow-batch/biblioteca` por padrão no desktop. Cada reserva
captura os arquivos usados na preparação. Edições posteriores valem para novas
reservas; preparações existentes conservam suas capturas. Atualizar a aplicação
preserva as instruções locais.

```sh
pnpm library seed /CAMINHO/Biblioteca-Flow
pnpm library init /CAMINHO/Biblioteca-Vazia
pnpm library validate /CAMINHO/Biblioteca-Flow
pnpm library split /CAMINHO/Biblioteca-Flow
```

`seed` inicia a edição do projeto; `init` cria somente o scaffold vazio;
`validate` confere os arquivos; `split` apresenta uma prévia da divisão de uma
biblioteca em documento único. Importação, exportação, conversão e restauração
continuam disponíveis:

```sh
pnpm library export /CAMINHO/Biblioteca-Flow /CAMINHO/biblioteca.json
pnpm library import /CAMINHO/Biblioteca-Flow /CAMINHO/biblioteca.json
pnpm library convert /CAMINHO/Biblioteca-Flow
pnpm library restore /CAMINHO/Biblioteca-Flow REVISAO
```

A exportação em JSON inclui as capturas históricas e as definições dos formatos.
Importação e exportação Markdown continuam disponíveis para bibliotecas legadas;
bibliotecas com definições locais usam JSON para preservar todos os contratos. Operações que arquivam
conteúdo substituído e `split --preserve-originals` exigem autorização explícita
para o backup. `instrucoes.json`, `.historico/` e `.rascunhos/` pertencem à
biblioteca ativa e devem ser preservados junto de seus textos.

### Adicionar e atualizar formatos

Na biblioteca ativa, crie `formatos/<id>.md` com as instruções e os templates e
`formatos/<id>.json` com sua definição. O ID é estável, em minúsculas com hífens,
e precisa coincidir com o nome dos dois arquivos. No painel, **Atualizar formatos**
relê e valida o catálogo, preservando produtos, anexos e seleções do rascunho.
Um formato novo dentro desse contrato não exige atualizar o app ou o MCP.

A definição contém `version: 1`, `id`, `name`, `images` e `templates`. Cada formato
mantém os três takes. Em `images`, o gancho aponta para `hook`; Body aponta para
`hook` ou `body`; CTA aponta para `hook`, `body` ou `cta`. A origem deve ser o
gerador original. A preparação recebe `hookImage`, `presenterImage` e/ou
`ctaImage` somente para os geradores previstos. Clonagem mantém seu plano de cenas.

Cada template aponta para um arquivo local (`base.md` ou `formatos/<id>.md`) e
um título `## Nome — descrição` contendo um bloco `text`. O bloco usa `{{fala}}`,
`{{duracao_segundos}}` e, na clonagem, `{{direcao}}`; termina com `Visual exclusions:`.
O [pacote de instruções](packages/creative-rules/README.md) contém um exemplo completo.

A reserva captura instruções, definições e templates. Preparações publicadas e
seus takes conservam essa captura. Alterar o mapa de imagens de um formato exige
um novo cadastro para pedidos ainda não reservados, sem reinterpretar o anterior.

O instalador continua incluindo uma edição inicial em `resources/instrucoes`.
Atualizações do software preservam a biblioteca ativa. Durante o desenvolvimento,
`FLOW_LIBRARY_DIR` pode apontar para `packages/creative-rules` usando um caminho
absoluto do sistema em que o app roda; assim código e conteúdo são editados no
mesmo checkout. O empacotamento inclui somente `base.md` e os arquivos dos formatos,
excluindo metadados locais e capturas.

A primeira instalação desta funcionalidade usa o contrato MCP `flow-orders/6`;
app e conector precisam dessa versão. Adicionar outros formatos depois ocorre
somente pela biblioteca local. `pnpm test:browser:formats` valida o fluxo em
Chromium isolado, sem geração paga, usando a porta 4394.

## Configuração

| Variável                     | Uso                                                                      |
| ---------------------------- | ------------------------------------------------------------------------ |
| `FLOW_LIBRARY_DIR`           | Pasta de instruções escolhida para o desktop e a CLI.                    |
| `FLOW_DESKTOP_HOME`          | Raiz local do app desktop; padrão `~/.flow-batch`.                       |
| `FLOW_API_URL`               | Endereço usado pelo MCP e pela CLI; padrão `http://127.0.0.1:4319`.      |
| `FLOW_AGENT_WORKSPACE`       | Pasta de trabalho do MCP; padrão `~/.flow-batch/pedidos`.                |
| `FLOW_AGENT_NAME`            | Identificação usada pela CLI de pedidos; padrão `agente-local`.          |
| `CODEX_HOME`                 | Pasta de configuração do Codex; padrão `~/.codex`.                       |
| `LOG_LEVEL`                  | Logs; padrão `warn` no desktop e `info` no servidor de desenvolvimento.  |
| `FLOW_BROWSER_HOME`          | Estado do MCP de navegador; padrão `~/.flow-batch/flow-browser`.         |
| `FLOW_BROWSER_CHROME`        | Executável absoluto do Chrome dedicado; por padrão, detecção local.      |
| `FLOW_BROWSER_DOWNLOADS_DIR` | Raiz de downloads do executor local; padrão `~/Downloads`.               |
| `HOST` / `PORT`              | API local; somente `127.0.0.1`, porta padrão `4319`.                     |
| `DATABASE_PATH`              | SQLite do desktop; padrão `<raiz do app>/data/flow-batch.sqlite`.        |
| `MATERIALS_DIR`              | Materiais do desktop; padrão `<raiz do app>/data/materials`.             |
| `LIBRARY_DIR`                | Biblioteca do orquestrador; alternativa a `FLOW_LIBRARY_DIR` no desktop. |
| `SQLITE_BUSY_TIMEOUT_MS`     | Espera de bloqueio do SQLite; padrão 3000 ms.                            |

O app e os comandos locais usam argumentos ou variáveis do ambiente do processo.
Não carregam `.env` automaticamente. `.env.example` documenta opções nativas;
exporte as variáveis no sistema em que o app e os conectores executam. A raiz do
app usa `FLOW_DESKTOP_HOME` ou `~/.flow-batch`. Alterar esse caminho seleciona
outra pasta de dados, sem migrar a instalação existente. No servidor de
desenvolvimento, o SQLite padrão fica em `./data/flow-batch.sqlite` e os materiais
ficam junto dele.
Na CLI da biblioteca, a pasta explícita tem precedência; depois são consultadas
`FLOW_LIBRARY_DIR`, `LIBRARY_DIR` e `~/.flow-batch/biblioteca`.

## Desenvolvimento e validação

| Pasta                     | Conteúdo                                                    |
| ------------------------- | ----------------------------------------------------------- |
| `packages/protocol`       | Contratos Zod, tipos e compilação das preparações.          |
| `packages/orchestrator`   | API Fastify, SQLite, fila, biblioteca e MCP.                |
| `packages/desktop`        | App Electron para Windows com orquestrador e controles.     |
| `packages/flow-mcp`       | MCP do Flow e executor da fila via Chrome dedicado e CDP.   |
| `shared/styles`           | Tema compartilhado pelo painel e pelo app desktop.          |
| `packages/creative-rules` | Edição distribuída das instruções e definições de formatos. |
| `skills`                  | Orientações operacionais para o agente.                     |
| `scripts`                 | Ferramentas de manutenção, desenvolvimento e validação.     |

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm format:check
pnpm check
pnpm desktop:dev
pnpm desktop:dev:win
pnpm desktop:dist:win
pnpm test:browser:library
pnpm test:browser:cloning
pnpm test:browser:orders-design
pnpm test:browser:connect
pnpm test:browser:session
pnpm test:browser:flow-mcp
pnpm test:browser:desktop
```

`pnpm dev` inicia o servidor no host para desenvolvimento. Os testes usam dados
sintéticos e perfis isolados de navegador. Os testes nativos do orquestrador
verificam persistência e recuperação da fila após reinício. O teste do desktop
verifica inicialização da API, biblioteca local, pareamento e instalação dos MCPs
em diretório temporário.
`test:browser:desktop` exige build e executa o Electron isolado na porta 4349:
confere a janela oculta durante o carregamento, os dois renderers, o tema,
navegação, redimensionamento, seleção múltipla por evento do Chromium e progresso
de conexão com IPC sintético. Não abre
a janela nativa do seletor nem mede sua latência no Windows.
A barra é conferida entre 960 e 1920 px, com altura automática, formulário de
perfil, zoom de 125% e controles de tamanho uniforme.
As validações com fixtures comprovam os cenários simulados; gerações reais
exigem autorização específica e validação própria.

`test:browser:flow-mcp` também percorre um pedido sintético pelo painel, checkout,
preparação, despacho autorizado, criação de projeto, imagem compartilhada e três
downloads confirmados pelo Chrome. Confere intervalo de 45 segundos e revogação
sem reenvio. Usa API isolada na porta 4398 e diretórios temporários; exige build
atualizado do workspace.

As regras de contribuição e segurança estão em [`AGENTS.md`](AGENTS.md).
As atribuições de código estão em [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
