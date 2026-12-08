import {
  BUILTIN_FORMAT_IDS,
  formatDefinitionSchema,
  legacyFormatDefinition,
  readNamedAnimation,
  type FormatDefinition,
  type ResolvedFormatDefinition,
  type LibraryFiles,
  type TakeImageSources,
} from '@flow-batch/protocol';
import { HttpError } from '../security/errors.js';

export interface LocalFormat {
  definition: FormatDefinition;
  path: string;
  metadataPath?: string;
}
export interface FormatCatalogueEntry extends Omit<FormatDefinition, 'images'> {
  format: string;
  label: string;
  path: string;
  metadataPath?: string;
  imageSources: TakeImageSources;
  images: number;
  videos: 3;
  scenePlan?: { minImages: 1; maxImages: 3 };
}

export function localFormats(files: LibraryFiles): LocalFormat[] {
  const entries = new Map<string, LocalFormat>();
  const unsupported = Object.keys(files).filter(
    (path) =>
      path.startsWith('formatos/') &&
      !/^formatos\/[a-z][a-z0-9-]*\.(md|json)$/.test(path),
  );
  if (unsupported.length)
    throw new HttpError(
      409,
      `Arquivos de formato desconhecidos: ${unsupported.join(', ')}.`,
    );
  for (const path of Object.keys(files).sort()) {
    const match = /^formatos\/([a-z][a-z0-9-]*)\.json$/.exec(path);
    if (!match) continue;
    try {
      const definition = formatDefinitionSchema.parse(JSON.parse(files[path]!));
      if (definition.id !== match[1])
        throw new Error('O ID deve ser igual ao nome do arquivo.');
      const instructionPath = `formatos/${definition.id}.md`;
      if (!files[instructionPath]?.trim())
        throw new Error(`Faltam as instruções em ${instructionPath}.`);
      entries.set(definition.id, {
        definition,
        path: instructionPath,
        metadataPath: path,
      });
    } catch (error) {
      throw new HttpError(
        409,
        `Definição de formato inválida em ${path}: ${error instanceof Error ? error.message : 'JSON incompatível.'}`,
      );
    }
  }
  for (const id of BUILTIN_FORMAT_IDS) {
    const path = `formatos/${id}.md`;
    if (!entries.has(id) && files[path] !== undefined)
      entries.set(id, { definition: legacyFormatDefinition(id)!, path });
  }
  // Legacy document and routing layouts remain readable without conversion.
  if (!('base.md' in files) && entries.size === 0)
    for (const id of BUILTIN_FORMAT_IDS)
      entries.set(id, {
        definition: legacyFormatDefinition(id)!,
        path: `instrucoes/${id}.md`,
      });
  const missing = Object.keys(files).filter(
    (path) =>
      /^formatos\/.*\.md$/.test(path) &&
      ![...entries.values()].some((entry) => entry.path === path),
  );
  if (missing.length)
    throw new HttpError(
      409,
      `Adicione as definições dos formatos em ${missing.map((path) => path.replace(/\.md$/, '.json')).join(', ')}.`,
    );
  return [...entries.values()];
}

export function resolveLocalFormats(
  files: LibraryFiles,
  selected?: string[],
): ResolvedFormatDefinition[] {
  return localFormats(files)
    .filter(
      (entry) =>
        entry.metadataPath &&
        (!selected || selected.includes(entry.definition.id)),
    )
    .map(({ definition }) => {
      const templates = {} as ResolvedFormatDefinition['templates'];
      for (const take of ['hook', 'body', 'cta'] as const) {
        const reference = definition.templates[take];
        const text = files[reference.file];
        if (!text?.trim())
          throw new HttpError(
            409,
            `Template de ${definition.id}/${take} ausente: ${reference.file}.`,
          );
        try {
          templates[take] = readNamedAnimation(text, reference.heading);
        } catch (error) {
          throw new HttpError(
            409,
            `${definition.id}/${take}: ${error instanceof Error ? error.message : 'Template inválido.'}`,
          );
        }
      }
      return { definition, templates };
    });
}

export function catalogue(files: LibraryFiles): FormatCatalogueEntry[] {
  resolveLocalFormats(files);
  return localFormats(files).map(
    ({ definition, path, metadataPath }): FormatCatalogueEntry => ({
      ...definition,
      imageSources: definition.images,
      path,
      ...(metadataPath ? { metadataPath } : {}),
      label: definition.name,
      format: definition.id,
      videos: 3,
      images:
        definition.id === 'clone'
          ? 3
          : new Set(Object.values(definition.images)).size,
      ...(definition.id === 'clone'
        ? { scenePlan: { minImages: 1, maxImages: 3 } }
        : {}),
    }),
  );
}
