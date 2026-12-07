import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LibraryFiles } from '@flow-batch/protocol';
import { baseDocument } from '../src/library/modular.js';
import { documentText } from '../src/library/document.js';
import { validateLibrary } from '../src/library/routing.js';
import { instructions } from './instruction-fixture.js';

function libraries(animation: string): Record<string, LibraryFiles> {
  return {
    modular: {
      'base.md': baseDocument({ common: 'Rules.', animation }),
      'formatos/factory-cascade.md': 'Cascade rules.',
      'formatos/seller.md': 'Seller rules.',
    },
    document: {
      'biblioteca.md': documentText({
        common: 'Rules.',
        'factory-cascade': 'Cascade rules.',
        seller: 'Seller rules.',
        animation,
      }),
    },
    legacy: {
      ...instructions.instructionFiles(),
      'instrucoes/animacao.md': animation,
    },
  };
}

for (const layout of ['modular', 'document', 'legacy']) {
  test(`${layout} requires cascade animation only when preparing cascade`, () => {
    const complete = libraries(instructions.animationTemplates)[layout]!;
    validateLibrary(complete, ['factory-cascade']);
    const olderTemplates = instructions.animationTemplates.replace(
      /## Fábrica Cascata — [\s\S]*?(?=\n## )/,
      '',
    );
    const incomplete = libraries(olderTemplates)[layout]!;
    assert.throws(
      () => validateLibrary(incomplete, ['factory-cascade']),
      /Template de animação incompleto: Fábrica Cascata/,
    );
    validateLibrary(incomplete, ['seller']);
  });
}
