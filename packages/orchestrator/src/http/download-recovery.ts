import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  BROWSER_EXECUTOR_ID,
  downloadRecoveryApprovalSchema,
  downloadRecoveryActionSchema,
} from '@flow-batch/protocol';
import type { LocalSessions } from '../security/local-session.js';
import type { SignatureService } from '../security/signatures.js';
import type { ClientStore } from '../persistence/clients.js';
import type { QueueDatabase } from '../queue/database.js';
import type { QueueEngine } from '../queue/engine.js';
import { DownloadRecoveries } from '../queue/download-recoveries.js';
import { HttpError } from '../security/errors.js';

export function registerDownloadRecovery(
  app: FastifyInstance,
  sessions: LocalSessions,
  signatures: SignatureService,
  clients: ClientStore,
  database: QueueDatabase,
  engine: QueueEngine,
): void {
  const recoveries = new DownloadRecoveries(database);
  app.post('/manage/takes/:taskId/download-recovery', async (request) => {
    sessions.require(request);
    const { taskId } = z.object({ taskId: z.uuid() }).parse(request.params);
    return recoveries.authorize(
      taskId,
      downloadRecoveryApprovalSchema.parse(request.body),
    );
  });
  app.get('/manage/download-recoveries/:recoveryId', async (request) => {
    sessions.require(request);
    return recoveries.status(
      z.object({ recoveryId: z.uuid() }).parse(request.params).recoveryId,
    );
  });
  app.post('/api/queue/download-recovery', async (request) => {
    const client = await signatures.http(request);
    clients.authorized(client.id, client.extensionId);
    if (client.extensionId !== BROWSER_EXECUTOR_ID)
      throw new HttpError(403, 'A recuperação exige o executor nativo.');
    const result = recoveries.action(
      client.id,
      downloadRecoveryActionSchema.parse(request.body),
    );
    engine.wake();
    return result;
  });
}
