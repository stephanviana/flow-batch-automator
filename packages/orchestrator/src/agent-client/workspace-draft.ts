import {
  DEFAULT_CLONE_MODE,
  legacyFormatDefinition,
  type CreativeImage,
  type FormatDefinition,
  type OrderPublication,
  type TakeImageSources,
} from '@flow-batch/protocol';
import type { ProductionOrder } from '../orders/repository.js';
import type { variationPlan } from '../orders/preparation.js';

type PlannedVariation = Awaited<ReturnType<typeof variationPlan>>[number];
type DraftVariation =
  OrderPublication['products'][number]['variations'][number];

function blankImage(): CreativeImage {
  return { prompt: '', negative_prompt: '', aspect_ratio: '9:16' };
}

function draftImages(
  sources: TakeImageSources,
): Pick<DraftVariation, 'hookImage' | 'presenterImage' | 'ctaImage'> {
  return {
    hookImage: blankImage(),
    ...(sources.body === 'body' ? { presenterImage: blankImage() } : {}),
    ...(sources.cta === 'cta' ? { ctaImage: blankImage() } : {}),
  };
}

function draftClone(
  variation: PlannedVariation,
): Pick<DraftVariation, 'cloneVideo'> {
  if (!variation.videoReferenceId) return {};
  return {
    cloneVideo: {
      materialId: variation.videoReferenceId,
      mode: variation.cloneMode ?? DEFAULT_CLONE_MODE,
      scenePlan: { scenes: [], takes: { hook: '', body: '', cta: '' } },
      ...(variation.cloneMode === 'preserve-copy'
        ? { transcript: { hook: '', body: '', cta: '' } }
        : {}),
      analysis: '',
      directions: { hook: '', body: '', cta: '' },
    },
  };
}

function draftVariation(
  variation: PlannedVariation,
  definitions: FormatDefinition[],
): DraftVariation {
  const { id, name, format } = variation;
  const definition = definitions.find((entry) => entry.id === format);
  const sources = (definition ?? legacyFormatDefinition(format))?.images;
  if (format !== 'clone' && !sources)
    throw new Error(`Formato sem definição capturada: ${format}.`);
  return {
    id,
    name,
    format,
    ...(format !== 'clone' && definition
      ? { imageSources: definition.images }
      : {}),
    ...(format === 'clone' ? draftClone(variation) : draftImages(sources!)),
    copy: { hook: '', body: '', cta: '' },
  };
}

export function draftProducts(
  order: ProductionOrder,
  plan: PlannedVariation[],
  definitions: FormatDefinition[] = [],
): OrderPublication['products'] {
  return order.products.map((product) => ({
    id: product.id,
    variations: plan
      .filter((variation) => variation.productId === product.id)
      .map((variation) => draftVariation(variation, definitions)),
  }));
}
