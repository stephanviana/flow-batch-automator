import { z } from 'zod';

export const BUILTIN_FORMAT_IDS = [
  'factory',
  'factory-group',
  'factory-truck',
  'factory-inclined',
  'factory-trio',
  'factory-cascade',
  'pov',
  'full-pov',
  'seller',
  'clone',
] as const;
export const formatIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
export const takeImageSourcesSchema = z
  .strictObject({
    hook: z.literal('hook'),
    body: z.enum(['hook', 'body']),
    cta: z.enum(['hook', 'body', 'cta']),
  })
  .refine(
    (sources) => sources.cta !== 'body' || sources.body === 'body',
    'CTA deve reutilizar o gerador original; Body reutilizado não pode ser origem.',
  );
export type TakeImageSources = z.infer<typeof takeImageSourcesSchema>;
const templateReferenceSchema = z.strictObject({
  file: z
    .string()
    .max(180)
    .regex(/^(?:base\.md|formatos\/[a-z][a-z0-9-]*\.md)$/),
  heading: z.string().trim().min(1).max(120),
});
export const formatDefinitionSchema = z.strictObject({
  version: z.literal(1),
  id: formatIdSchema,
  name: z.string().trim().min(1).max(100),
  images: takeImageSourcesSchema,
  templates: z.strictObject({
    hook: templateReferenceSchema,
    body: templateReferenceSchema,
    cta: templateReferenceSchema,
  }),
});
export type FormatDefinition = z.infer<typeof formatDefinitionSchema>;
export interface ResolvedFormatDefinition {
  definition: FormatDefinition;
  templates: Record<'hook' | 'body' | 'cta', string>;
}
export const builtinFormatLabels: Record<string, string> = {
  factory: 'Fábrica Padrão',
  'factory-group': 'Fábrica Grupo',
  'factory-truck': 'Fábrica + Caminhão',
  'factory-inclined': 'Fábrica Esteira Inclinada',
  'factory-trio': 'Fábrica Trio + Esteira',
  'factory-cascade': 'Fábrica Cascata',
  pov: 'POV + Vendedora',
  'full-pov': 'Full POV',
  seller: 'Full Vendedora',
  clone: 'Clonar formato de vídeo',
};

// Compatibility for captures made before formats had local definitions.
// Creative text always comes from the captured library, never from this map.
export function legacyFormatDefinition(
  id: string,
): FormatDefinition | undefined {
  if (!(BUILTIN_FORMAT_IDS as readonly string[]).includes(id)) return;
  const single = id === 'full-pov' || id === 'seller';
  const heading =
    id === 'clone'
      ? 'Clonagem'
      : id === 'factory-inclined'
        ? 'Esteira inclinada'
        : id === 'factory-trio'
          ? 'Fábrica Trio'
          : id === 'factory-cascade'
            ? 'Fábrica Cascata'
            : id.startsWith('factory')
              ? 'Fábrica'
              : id === 'pov' || id === 'full-pov'
                ? 'POV'
                : 'Vendedora';
  const presenter =
    id === 'clone' ? 'Clonagem' : id === 'full-pov' ? 'POV' : 'Vendedora';
  return {
    version: 1,
    id,
    name: builtinFormatLabels[id]!,
    images: {
      hook: 'hook',
      body: single ? 'hook' : 'body',
      cta: single ? 'hook' : 'body',
    },
    templates: {
      hook: { file: 'base.md', heading },
      body: { file: 'base.md', heading: presenter },
      cta: { file: 'base.md', heading: presenter },
    },
  };
}

export function readNamedAnimation(markdown: string, heading: string): string {
  const sections = markdown
    .replace(/\r\n?/g, '\n')
    .split(/^## /m)
    .slice(1)
    .filter(
      (section) =>
        section.split('\n', 1)[0]?.split(' — ', 1)[0]?.trim() === heading,
    );
  if (sections.length !== 1)
    throw new Error(`Template ausente ou duplicado: ${heading}.`);
  const template = sections[0]!.match(/```text\n([\s\S]*?)\n```/)?.[1];
  if (
    !template?.includes('{{fala}}') ||
    !template.trim().split('\n').at(-1)?.startsWith('Visual exclusions:') ||
    /\{\{(?!fala\}\}|direcao\}\}|duracao_segundos\}\})/.test(template)
  )
    throw new Error(`Template de animação incompleto: ${heading}.`);
  return template;
}
