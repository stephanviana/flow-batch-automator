import { preparationSchema } from './preparations.js';
import {
  importManifestSchema,
  QUEUE_BODY_LIMIT,
  type ImportManifest,
} from './imports.js';
import { compileVariation } from './preparation-variation.js';
import { z } from 'zod';
import {
  BUILTIN_FORMAT_IDS,
  legacyFormatDefinition,
  takeImageSourcesSchema,
  type ResolvedFormatDefinition,
} from './format-definitions.js';

function configuredInput(
  input: unknown,
  formats: ResolvedFormatDefinition[],
): unknown {
  const plan = z
    .object({
      variations: z.array(z.object({ format: z.string() }).passthrough()),
    })
    .passthrough()
    .parse(input);
  return {
    ...plan,
    variations: plan.variations.map((variation) => {
      const definition = formats.find(
        (entry) => entry.definition.id === variation.format,
      )?.definition;
      if (!definition) {
        if (
          !(BUILTIN_FORMAT_IDS as readonly string[]).includes(variation.format)
        )
          throw new Error(
            `Formato sem definição capturada: ${variation.format}.`,
          );
        if (
          variation.imageSources !== undefined &&
          JSON.stringify(
            takeImageSourcesSchema.parse(variation.imageSources),
          ) !== JSON.stringify(legacyFormatDefinition(variation.format)!.images)
        )
          throw new Error(
            `Mapa de imagens diferente do contrato legado: ${variation.format}.`,
          );
        return variation;
      }
      if (variation.format === 'clone') return variation;
      if (
        variation.imageSources !== undefined &&
        JSON.stringify(takeImageSourcesSchema.parse(variation.imageSources)) !==
          JSON.stringify(definition.images)
      )
        throw new Error(
          `Mapa de imagens diferente da definição capturada: ${variation.format}.`,
        );
      return { ...variation, imageSources: definition.images };
    }),
  };
}

export function readAnimationTemplates(
  markdown: string,
  requireClone = false,
  requireInclined = false,
  requireTrio = false,
  requireCascade = false,
): Map<string, string> {
  const templates = new Map<string, string>();
  for (const [heading, name] of [
    ['Fábrica', 'factory'],
    ['Esteira inclinada', 'factory-inclined'],
    ['Fábrica Trio', 'factory-trio'],
    ['Fábrica Cascata', 'factory-cascade'],
    ['Vendedora', 'seller'],
    ['POV', 'pov'],
    ['Clonagem', 'clone'],
  ] as const) {
    const section = markdown.split(`## ${heading} — `)[1]?.split('\n## ')[0];
    if (
      !section &&
      ((name === 'clone' && !requireClone) ||
        (name === 'factory-inclined' && !requireInclined) ||
        (name === 'factory-trio' && !requireTrio) ||
        (name === 'factory-cascade' && !requireCascade))
    )
      continue;
    const template = section?.match(/```text\n([\s\S]*?)\n```/)?.[1];
    if (
      !template?.includes('{{fala}}') ||
      !template.trim().split('\n').at(-1)?.startsWith('Visual exclusions:')
    )
      throw new Error(`Template de animação incompleto: ${heading}.`);
    templates.set(name, template);
  }
  return templates;
}

export async function compilePreparation(
  input: unknown,
  markdown: string,
  formats: ResolvedFormatDefinition[] = [],
): Promise<ImportManifest> {
  const preparation = preparationSchema.parse(configuredInput(input, formats));
  const templates = preparation.variations.some(
    (variation) =>
      !formats.some((entry) => entry.definition.id === variation.format),
  )
    ? readAnimationTemplates(markdown)
    : new Map<string, string>();
  const tasks = (
    await Promise.all(
      preparation.variations.map((variation) =>
        compileVariation(
          preparation,
          variation,
          templates,
          formats.find((entry) => entry.definition.id === variation.format),
        ),
      ),
    )
  ).flat();
  const manifest = importManifestSchema.parse({
    version: 1,
    id: preparation.id,
    tasks,
  });
  // Reserve room for reference metadata, queue IDs and approval. The panel checks the exact request.
  if (
    new TextEncoder().encode(JSON.stringify(manifest)).length +
      tasks.length * 1024 >
    QUEUE_BODY_LIMIT
  )
    throw new Error(
      'Preparação excede o limite da fila. Divida em preparações menores com IDs próprios.',
    );
  return manifest;
}
