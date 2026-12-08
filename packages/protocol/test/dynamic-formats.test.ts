import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import {
  compilePreparation,
  formatDefinitionSchema,
  readNamedAnimation,
  importImageCount,
  takeImageSourcesSchema,
  type TakeImageSources,
  type ResolvedFormatDefinition,
  type Preparation,
  type CreativeImage,
} from '../src/index.js';

const image: CreativeImage = {
  prompt: 'Synthetic product frame.',
  negative_prompt: 'Synthetic exclusions.',
  aspect_ratio: '9:16',
};
function definition(images: TakeImageSources): ResolvedFormatDefinition {
  const metadata = formatDefinitionSchema.parse({
    version: 1,
    id: 'new-local-format',
    name: 'Formato local novo',
    images,
    templates: Object.fromEntries(
      ['hook', 'body', 'cta'].map((stage) => [
        stage,
        { file: 'formatos/new-local-format.md', heading: stage },
      ]),
    ),
  });
  return {
    definition: metadata,
    templates: {
      hook: 'Hook {{duracao_segundos}}: {{fala}}\nVisual exclusions: fixture.',
      body: 'Body: {{fala}}\nVisual exclusions: fixture.',
      cta: 'CTA: {{fala}}\nVisual exclusions: fixture.',
    },
  };
}
function plan(
  images: TakeImageSources,
): Pick<
  Preparation,
  'version' | 'id' | 'product' | 'reference' | 'variations'
> {
  return {
    version: 1,
    id: randomUUID(),
    product: 'Synthetic product',
    reference: 'product.png',
    variations: [
      {
        id: randomUUID(),
        name: 'Variação local',
        format: 'new-local-format',
        hookImage: image,
        ...(Object.values(images).includes('body')
          ? { presenterImage: { ...image, prompt: 'Body frame.' } }
          : {}),
        ...(images.cta === 'cta'
          ? { ctaImage: { ...image, prompt: 'CTA frame.' } }
          : {}),
        copy: {
          hook: 'Gancho da fixture.',
          body: 'Body da fixture.',
          cta: 'CTA da fixture.',
        },
      },
    ],
  };
}
for (const images of [
  { hook: 'hook', body: 'hook', cta: 'hook' },
  { hook: 'hook', body: 'body', cta: 'body' },
  { hook: 'hook', body: 'body', cta: 'hook' },
  { hook: 'hook', body: 'body', cta: 'cta' },
] as const) {
  test(`local format compiles three takes and original image generators: ${JSON.stringify(images)}`, async () => {
    const manifest = await compilePreparation(plan(images), '', [
      definition(images),
    ]);
    assert.equal(manifest.tasks.length, 3);
    assert.equal(
      importImageCount(manifest),
      new Set(Object.values(images)).size,
    );
    for (const [index, source] of Object.values(images).entries()) {
      const sourceIndex = Object.values(images).indexOf(source);
      assert.equal(
        manifest.tasks[index]!.reuseImageFrom,
        sourceIndex === index ? undefined : manifest.tasks[sourceIndex]!.id,
      );
      assert.doesNotMatch(manifest.tasks[index]!.original.videoPrompt, /\{\{/);
    }
    assert.match(manifest.tasks[0]!.original.videoPrompt, /Hook 8: Gancho/);
    assert.deepEqual(
      manifest.tasks.map((take) => take.output?.filename),
      ['01-Gancho.mp4', '02-Body.mp4', '03-CTA.mp4'],
    );
  });
}
test('local formats reject missing definitions, changed image maps, extra images and chained reuse', async () => {
  const sources = { hook: 'hook', body: 'hook', cta: 'hook' } as const;
  await assert.rejects(
    () => compilePreparation(plan(sources), ''),
    /sem definição capturada/,
  );
  const changed = {
    ...plan(sources),
    variations: [
      {
        ...plan(sources).variations[0],
        imageSources: { hook: 'hook', body: 'body', cta: 'body' },
      },
    ],
  };
  await assert.rejects(
    () => compilePreparation(changed, '', [definition(sources)]),
    /diferente/,
  );
  const extra = {
    ...plan(sources),
    variations: [{ ...plan(sources).variations[0], ctaImage: image }],
  };
  await assert.rejects(
    () => compilePreparation(extra, '', [definition(sources)]),
    /geradores/,
  );
  assert.equal(
    takeImageSourcesSchema.safeParse({
      hook: 'hook',
      body: 'hook',
      cta: 'body',
    }).success,
    false,
  );
  assert.equal(
    formatDefinitionSchema.safeParse({
      ...definition(sources).definition,
      id: '../invalid',
    }).success,
    false,
  );
});
test('named local templates require unique sections, exact speech placeholders and valid references', () => {
  const markdown =
    '## Minha animação — demonstração\n\n```text\n{{fala}}\nVisual exclusions: fixture.\n```';
  assert.match(readNamedAnimation(markdown, 'Minha animação'), /fala/);
  assert.throws(
    () => readNamedAnimation(markdown + '\n' + markdown, 'Minha animação'),
    /duplicado/,
  );
  assert.throws(
    () =>
      readNamedAnimation(
        markdown.replace('{{fala}}', '{{execute_code}}'),
        'Minha animação',
      ),
    /incompleto/,
  );
  const metadata = definition({
    hook: 'hook',
    body: 'hook',
    cta: 'hook',
  }).definition;
  assert.equal(
    formatDefinitionSchema.safeParse({
      ...metadata,
      templates: {
        ...metadata.templates,
        hook: { file: '../outside.md', heading: 'Outside' },
      },
    }).success,
    false,
  );
});
