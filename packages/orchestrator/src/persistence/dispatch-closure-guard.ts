import type { DatabaseSync } from 'node:sqlite';
import { HttpError } from '../security/errors.js';

export function assertBatchDispatchOpen(
  database: DatabaseSync,
  batchId: string,
): void {
  if (
    database
      .prepare(
        'SELECT 1 FROM order_dispatches d JOIN dispatch_closures x ON x.dispatch_id=d.dispatch_id WHERE d.batch_id=?',
      )
      .get(batchId)
  )
    throw new HttpError(409, 'Este grupo foi encerrado pelo operador.');
}
