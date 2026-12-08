import { element, field } from './orders-elements.js';
import {
  ORDER_GROUP_LIMIT,
  cloneModes,
  DEFAULT_CLONE_MODE,
} from './orders-config.js';
import { icon, iconButton } from './ui-icons.js';
import { formats, formatDefinition } from './orders-formats.js';
export { formats } from './orders-formats.js';

function modePicker(parent) {
  const picker = element(parent, 'fieldset', '', 'creation-mode');
  element(picker, 'legend', 'Como criar estes vídeos?');
  const name = `creation-mode-${crypto.randomUUID()}`;
  for (const [value, displayTitle, title, description] of [
    [
      'standard',
      'Formatos padrão',
      'Usar formatos padrão',
      'Escolha um formato disponível nas suas instruções locais.',
    ],
    [
      'clone',
      'Clonar vídeo',
      'Clonar um vídeo',
      'Adapte a estrutura ou preserve a copy original com outro cenário e avatar.',
    ],
  ]) {
    const label = element(picker, 'label', '', 'mode-choice');
    const radio = element(label, 'input');
    Object.assign(radio, {
      type: 'radio',
      name,
      value,
      checked: value === 'standard',
    });
    radio.setAttribute('aria-label', title);
    const text = element(label, 'span');
    element(text, 'strong', displayTitle);
    text.title = description;
  }
  return picker;
}
function formatGroup(parent, materials) {
  const row = element(parent, 'div', '', 'group creation-group');
  const modeRow = element(row, 'div', '', 'creation-options');
  const mode = modePicker(modeRow);
  element(
    modeRow,
    'p',
    'Escolha os formatos e a quantidade de variações.',
    'mode-guidance',
  );
  const cloneMode = field(row, 'Modo de clonagem', 'select');
  cloneMode.parentElement.className = 'select-field clone-mode';
  for (const [value, title] of cloneModes)
    element(cloneMode, 'option', title).value = value;
  cloneMode.value = DEFAULT_CLONE_MODE;
  const controls = element(row, 'div', '', 'group-fields');
  const format = field(controls, 'Formato', 'select');
  format.parentElement.className = 'select-field';
  icon(format.parentElement, 'down');
  function refreshFormats() {
    const previous = format.value;
    format.replaceChildren();
    for (const [value, title] of formats)
      if (value !== 'clone') element(format, 'option', title).value = value;
    if (previous && !formats.some(([id]) => id === previous)) {
      const unavailable = element(
        format,
        'option',
        `Formato indisponível (${previous})`,
      );
      unavailable.value = previous;
      unavailable.disabled = true;
    }
    if (previous) format.value = previous;
  }
  refreshFormats();
  const reference = element(controls, 'div', '', 'clone-reference');
  element(reference, 'strong', 'Vídeo de referência');
  const videoName = element(reference, 'p', '', 'hint');
  const count = field(controls, 'Variações', 'input', {
    type: 'number',
    min: '1',
    max: '20',
    value: '3',
    required: true,
  });
  const remove = iconButton(controls, 'Remover formato', 'trash');
  const hint = element(
    row,
    'p',
    'O vídeo importado acima será usado automaticamente. Para clonar outro formato de vídeo, prepare outro lote.',
    'hint clone-guidance',
  );
  function refresh() {
    const clone = mode.querySelector('input:checked').value === 'clone';
    row.dataset.mode = clone ? 'clone' : 'standard';
    format.parentElement.hidden = clone;
    format.disabled = clone;
    format.required = !clone;
    reference.hidden = !clone;
    cloneMode.parentElement.hidden = !clone;
    cloneMode.disabled = !clone;
    hint.textContent =
      cloneMode.value === 'preserve-copy'
        ? 'Mantenha as falas originais; varie cenário e avatar sem reescrever a copy.'
        : 'Adapte a estrutura do vídeo para criar nova copy do produto.';
    hint.hidden = !clone;
    const videos = materials.videos();
    videoName.textContent =
      videos.length === 1
        ? videos[0].label
        : videos.length > 1
          ? 'Mantenha apenas um MP4 nos materiais adicionais.'
          : 'Importe um MP4 nos materiais adicionais acima.';
  }
  mode.addEventListener('change', () => {
    format.value = '';
    materials.clearAdditional();
    refresh();
  });
  cloneMode.addEventListener('change', refresh);
  refresh();
  return {
    id: crypto.randomUUID(),
    mode,
    format,
    cloneMode,
    count,
    remove,
    row,
    refresh,
    refreshFormats,
  };
}
export function formatsEditor(parent, materials) {
  element(parent, 'h4', 'Criação dos vídeos', 'creation-heading');
  const groups = element(parent, 'div');
  const add = element(
    parent,
    'button',
    'Adicionar formato',
    'text-button add-format',
  );
  add.type = 'button';
  icon(add, 'plus');
  element(
    parent,
    'p',
    'Cada variação contém gancho, body e CTA.',
    'hint variation-hint',
  );
  const choices = [];
  function refresh() {
    choices.forEach((choice) => choice.refresh());
    materials.requireVideo(
      choices.some(
        (choice) => choice.mode.querySelector('input[value="clone"]').checked,
      ),
    );
  }
  function addGroup() {
    if (choices.length >= ORDER_GROUP_LIMIT) return;
    const choice = formatGroup(groups, materials);
    choices.push(choice);
    add.disabled = choices.length >= ORDER_GROUP_LIMIT;
    choice.remove.addEventListener('click', () => {
      choices.splice(choices.indexOf(choice), 1);
      choice.row.remove();
      add.disabled = false;
      refresh();
    });
    refresh();
  }
  materials.onChange(refresh);
  add.addEventListener('click', addGroup);
  addGroup();
  return {
    refreshFormats() {
      choices.forEach((choice) => choice.refreshFormats());
    },
    read(imported) {
      if (!choices.length)
        throw new Error('Escolha pelo menos um formato para o produto.');
      const videos = materials.videos();
      const videoReferenceId =
        videos.length === 1 ? imported.get(videos[0].value) : undefined;
      return choices.map((choice) => {
        const clone =
          choice.mode.querySelector('input:checked').value === 'clone';
        if (clone && !videoReferenceId)
          throw new Error('Importe um único vídeo MP4 para clonar o formato.');
        if (!clone && !choice.format.value)
          throw new Error('Selecione o formato padrão para cada criação.');
        const definition = formatDefinition(
          clone ? 'clone' : choice.format.value,
        );
        if (!definition)
          throw new Error(
            'Este formato não está disponível nas instruções locais. Atualize os formatos e revise sua seleção.',
          );
        return {
          id: choice.id,
          format: clone ? 'clone' : choice.format.value,
          ...(!clone ? { imageSources: definition.imageSources } : {}),
          count: Number(choice.count.value),
          ...(clone
            ? { videoReferenceId, cloneMode: choice.cloneMode.value }
            : {}),
        };
      });
    },
  };
}
