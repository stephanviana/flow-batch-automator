import type { DatabaseSync } from 'node:sqlite';
import {
  legacyFormatDefinition,
  type LibraryRevision,
} from '@flow-batch/protocol';
import { HttpError } from '../security/errors.js';
import type { ProductionOrder } from '../orders/repository.js';
import type { LibraryStore } from './store.js';
import { instructionPaths, animationText } from './routing.js';
import { ORDER_EXECUTION_POLICY } from '../agent-client/workflow.js';
import { resolvedFiles } from './resolution.js';
import { localFormats, resolveLocalFormats } from './formats.js';
import { baseSections } from './modular.js';

export class LibraryBindings {
  constructor(
    private readonly database: DatabaseSync,
    readonly library: LibraryStore,
  ) {}
  capture(order: ProductionOrder): LibraryRevision {
    const revision = this.library.capture([
      ...new Set(
        order.products.flatMap((product) =>
          product.groups.map((group) => group.format),
        ),
      ),
    ]);
    const definitions = localFormats(revision.files);
    for (const product of order.products)
      for (const group of product.groups) {
        if (group.format === 'clone') continue;
        const current = definitions.find(
          (entry) => entry.definition.id === group.format,
        )?.definition;
        const saved =
          group.imageSources ?? legacyFormatDefinition(group.format)?.images;
        if (
          saved &&
          current &&
          JSON.stringify(saved) !== JSON.stringify(current.images)
        )
          throw new HttpError(
            409,
            `O contrato de imagens do formato ${group.format} mudou desde o cadastro. Preserve este pedido e cadastre outro com o novo formato.`,
          );
      }
    return revision;
  }
  templates(revision: LibraryRevision, selected?: string[]): string {
    if (
      localFormats(revision.files)
        .filter((entry) => !selected || selected.includes(entry.definition.id))
        .every((entry) => entry.metadataPath)
    )
      return revision.files['base.md']
        ? (baseSections(revision.files['base.md']).animation ?? '')
        : '';
    return animationText(revision.files);
  }
  formats(
    revision: LibraryRevision,
    selected?: string[],
  ): ReturnType<typeof resolveLocalFormats> {
    return resolveLocalFormats(revision.files, selected);
  }
  bind(
    orderId: string,
    leaseId: string,
    captured?: LibraryRevision,
  ): LibraryRevision {
    const row = this.database
      .prepare(
        'SELECT revision FROM order_library_bindings WHERE order_id=? AND lease_id=?',
      )
      .get(orderId, leaseId);
    if (row) return this.library.revision(String(row.revision));
    const revision = captured ?? this.library.capture();
    this.database
      .prepare(
        'INSERT INTO order_library_bindings(order_id,lease_id,revision) VALUES (?,?,?)',
      )
      .run(orderId, leaseId, revision.revision);
    return revision;
  }
  context(order: ProductionOrder, leaseId: string): object {
    const revision = this.bind(order.id, leaseId);
    const formats = [
      ...new Set(
        order.products.flatMap((product) =>
          product.groups.map((group) => group.format),
        ),
      ),
    ];
    const paths = instructionPaths(revision.files, formats);
    const files = resolvedFiles(revision.files);
    return {
      libraryId: revision.libraryId,
      revision: revision.revision,
      formats: localFormats(revision.files)
        .filter((entry) => formats.includes(entry.definition.id))
        .map((entry) => entry.definition),
      instructions: paths.map((path) => ({ path, text: files[path] })),
      rules:
        'Leia todas as instruções retornadas e os materiais reais. Preserve imageSources recebido; preencha somente as imagens geradoras indicadas, incluindo ctaImage quando solicitado. Cada formato mantém Gancho, Body e CTA. Para consultar outro documento na preparação, use flow_library_read com a revision desta reserva; edições locais só passam a valer em novas reservas. As regras comuns e a base dos formatos selecionados já estão reunidas; não leia outros formatos do catálogo. O servidor renderiza automaticamente os templates de animação desta mesma revisão. Se houver incompatibilidade, informe o diagnóstico da API; não investigue o código da aplicação. ' +
        ORDER_EXECUTION_POLICY,
    };
  }
}
