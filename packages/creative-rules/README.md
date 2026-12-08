# Instruções criativas e formatos

Este pacote contém a edição inicial distribuída com o app. A biblioteca ativa
continua na pasta configurada por `FLOW_LIBRARY_DIR`/`LIBRARY_DIR`. Atualizar o
software preserva os textos locais; o instalador semeia somente uma pasta nova
ou um scaffold vazio sem capturas.

Para adicionar um formato, crie os dois arquivos abaixo na biblioteca ativa e
clique **Atualizar formatos** no painel. Nenhum build é necessário.

`formatos/apresentacao-local.json`:

```json
{
  "version": 1,
  "id": "apresentacao-local",
  "name": "Apresentação local",
  "images": { "hook": "hook", "body": "hook", "cta": "hook" },
  "templates": {
    "hook": {
      "file": "formatos/apresentacao-local.md",
      "heading": "Apresentação"
    },
    "body": {
      "file": "formatos/apresentacao-local.md",
      "heading": "Apresentação"
    },
    "cta": {
      "file": "formatos/apresentacao-local.md",
      "heading": "Apresentação"
    }
  }
}
```

`formatos/apresentacao-local.md`:

````markdown
# Apresentação local

Descreva aqui a composição, a identidade do produto, a pessoa ou as mãos,
a continuidade e as orientações de copy para Gancho, Body e CTA.

## Apresentação — plano contínuo

```text
Cinematography: Continuous {{duracao_segundos}}-second vertical 9:16 smartphone shot, preserving the initial framing.
Subject & Action: Use the people and product already present, with a small natural presenting gesture and stable support.
Context & Style: Preserve the product, setting, clothing and lighting of the initial frame.
Soundstage:
Dialogue: The presenter speaks naturally in Brazilian Portuguese, "{{fala}}"
Ambient noise: Quiet natural room tone.
Visual exclusions: pure uninterrupted single-camera smartphone footage preserving the exact rigid product geometry, static surface details, and physical scene of the reference frame from edge to edge, keeping all corners and borders completely empty and open.
```
````

O exemplo usa uma imagem: Body e CTA apontam diretamente para o Gancho. Para
usar duas, defina `{"hook":"hook","body":"body","cta":"body"}`. Para três,
use `{"hook":"hook","body":"body","cta":"cta"}`. Também é possível fazer o
CTA reutilizar o Gancho quando o Body gera outra imagem. Nunca encadeie uma
reutilização em outra. Clonagem mantém seu contrato próprio de cenas.

Os três takes podem usar seções e arquivos diferentes. Os caminhos são locais,
sem links simbólicos ou execução de código. IDs estáveis preservam a identidade
do formato; nomes podem ser ajustados para a exibição no catálogo.

A captura da reserva guarda os arquivos e os templates usados. Alterações novas
não modificam preparações anteriores. Exporte em JSON para manter definições e
histórico; Markdown continua disponível para os layouts legados.

`pnpm --filter @flow-batch/creative-rules validate` valida a edição deste
pacote. Metadados locais, `.historico/` e `.rascunhos/` são ignorados pelo Git e
não entram no instalador.
