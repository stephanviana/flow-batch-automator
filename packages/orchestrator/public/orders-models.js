import {
  imageModels,
  videoModels,
  DEFAULT_IMAGE_MODEL,
  DEFAULT_ORDER_VIDEO_MODEL,
} from './orders-config.js';
import { element } from './orders-elements.js';

function fill(select, options, preferred, preserve) {
  const previous = select.value || preferred;
  const previousLabel = select.selectedOptions[0]?.textContent || previous;
  select.replaceChildren();
  for (const [value, title] of options) {
    const option = element(select, 'option', title);
    option.value = value;
    option.defaultSelected = value === preferred;
  }
  if (preserve && !options.some(([value]) => value === previous)) {
    const retired = element(
      select,
      'option',
      `${previousLabel} (indisponível)`,
    );
    retired.value = previous;
    retired.disabled = true;
    retired.selected = true;
    select.setCustomValidity('Escolha um modelo ativo para este novo pedido.');
  } else {
    select.value = options.some(([value]) => value === previous)
      ? previous
      : preferred;
    select.setCustomValidity(
      options.length ? '' : 'Nenhum modelo ativo foi encontrado.',
    );
  }
}

export function orderModelSelectors(form) {
  const image = form.elements.imageModel;
  const video = form.elements.videoModel;
  const feedback = document.querySelector('#models-status');
  fill(image, imageModels, DEFAULT_IMAGE_MODEL, false);
  fill(video, videoModels, DEFAULT_ORDER_VIDEO_MODEL, false);
  for (const select of [image, video])
    select.addEventListener('change', () => {
      select.setCustomValidity(
        select.selectedOptions[0]?.disabled ? 'Escolha um modelo ativo.' : '',
      );
    });
  return {
    async refresh(api) {
      const catalog = await api('/manage/models');
      feedback.textContent = catalog.message;
      if (catalog.source !== 'flow-rpc') {
        feedback.textContent +=
          ' A disponibilidade das opções exibidas ainda não foi confirmada.';
        return;
      }
      fill(
        image,
        catalog.images.map((model) => [model.id, model.label]),
        DEFAULT_IMAGE_MODEL,
        true,
      );
      fill(
        video,
        catalog.videos.map((model) => [model.id, model.label]),
        DEFAULT_ORDER_VIDEO_MODEL,
        true,
      );
    },
  };
}
