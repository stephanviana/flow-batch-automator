import {
  downloadRecoveryCommandSchema,
  type DownloadRecoveryApproval,
  type DownloadRecoveryAction,
  type DownloadRecoveryCommand,
  type FlowResult,
  type QueueCheckpoint,
} from '@flow-batch/protocol';
import { HttpError } from '../security/errors.js';
import type { QueueDatabase, TaskRecord } from './database.js';
import { queueHash } from './repository.js';
import {
  recoveryCommand,
  requireRecoveryScope,
} from './download-recovery-scope.js';
import { FlowProgress } from './flow-progress.js';

interface RecoveryRecord {
  command: DownloadRecoveryCommand;
  revision: number;
  state: string;
  videoMediaId: string | null;
  downloadId: string | null;
  result: FlowResult | null;
}

export class DownloadRecoveries {
  constructor(private readonly database: QueueDatabase) {}

  authorize(
    taskId: string,
    input: DownloadRecoveryApproval,
    now = Date.now(),
  ): unknown {
    return this.database.transaction(() => {
      const hash = queueHash({ taskId, ...input });
      const prior = this.database.connection
        .prepare('SELECT body_hash FROM queue_download_recoveries WHERE id=?')
        .get(input.requestId);
      if (prior) {
        if (prior.body_hash !== hash)
          throw new HttpError(
            409,
            'ID de autorização reutilizado com parâmetros diferentes.',
          );
        return this.status(input.requestId);
      }
      const task = this.database.task(taskId);
      if (task.summary.revision !== input.expectedRevision)
        throw new HttpError(409, 'O take mudou; consulte novamente.');
      const command = recoveryCommand(this.database, task, input.requestId);
      const active = this.database.connection
        .prepare(
          "SELECT 1 FROM queue_download_recoveries WHERE task_id=? AND state IN ('authorized','claimed')",
        )
        .get(taskId);
      if (active)
        throw new HttpError(
          409,
          'Já existe recuperação autorizada ou iniciada para este take.',
        );
      this.database.connection
        .prepare(
          `INSERT INTO queue_download_recoveries
        (id,client_id,task_id,attempt_id,task_revision,command,body_hash,state,authorized_at)
        VALUES (?,?,?,?,?,?,?,'authorized',?)`,
        )
        .run(
          input.requestId,
          task.clientId,
          taskId,
          command.attemptId,
          input.expectedRevision,
          JSON.stringify(command),
          hash,
          now,
        );
      this.database.event(
        taskId,
        'uncertain',
        now,
        command.attemptId,
        `operator-download-recovery-authorized:${input.requestId}`,
      );
      return this.status(input.requestId);
    });
  }

  status(id: string): unknown {
    const row = this.database.connection
      .prepare(
        'SELECT id AS recoveryId,task_id AS taskId,attempt_id AS attemptId,state,error_code AS errorCode FROM queue_download_recoveries WHERE id=?',
      )
      .get(id);
    if (!row) throw new HttpError(404, 'Recuperação não encontrada.');
    return row;
  }

  private read(id: string, clientId: string): RecoveryRecord {
    const row = this.database.connection
      .prepare(
        'SELECT * FROM queue_download_recoveries WHERE id=? AND client_id=?',
      )
      .get(id, clientId);
    if (!row)
      throw new HttpError(
        404,
        'Recuperação não encontrada para este executor.',
      );
    return {
      command: downloadRecoveryCommandSchema.parse(
        JSON.parse(String(row.command)),
      ),
      revision: Number(row.task_revision),
      state: String(row.state),
      videoMediaId:
        row.video_media_id === null ? null : String(row.video_media_id),
      downloadId: row.download_id === null ? null : String(row.download_id),
      result:
        row.result === null
          ? null
          : (JSON.parse(String(row.result)) as FlowResult),
    };
  }

  action(
    clientId: string,
    input: DownloadRecoveryAction,
    now = Date.now(),
  ): unknown {
    return this.database.transaction(() => {
      const recovery = this.read(input.recoveryId, clientId);
      if (recovery.state === 'completed' && input.action === 'complete') {
        if (queueHash(recovery.result) !== queueHash(input.result))
          throw new HttpError(409, 'O resultado já registrado é diferente.');
        return this.status(input.recoveryId);
      }
      const task = this.database.task(recovery.command.taskId, clientId);
      requireRecoveryScope(this.database, task);
      if (task.summary.revision !== recovery.revision)
        throw new HttpError(409, 'O take mudou após a autorização.');
      if (input.action === 'claim') return this.claim(recovery, now);
      if (recovery.state !== 'claimed')
        throw new HttpError(409, 'Esta recuperação não está em andamento.');
      if (input.action === 'complete')
        return this.complete(task, recovery, input.result, now);
      this.record(task, recovery, input, now);
      return this.status(input.recoveryId);
    });
  }

  private claim(recovery: RecoveryRecord, now: number): unknown {
    if (recovery.state !== 'authorized')
      throw new HttpError(
        409,
        'Recuperação já iniciada; não repetir automaticamente.',
      );
    this.database.connection
      .prepare(
        "UPDATE queue_download_recoveries SET state='claimed',claimed_at=? WHERE id=?",
      )
      .run(now, recovery.command.recoveryId);
    return { command: recovery.command };
  }

  private record(
    task: TaskRecord,
    recovery: RecoveryRecord,
    input: Exclude<DownloadRecoveryAction, { action: 'claim' | 'complete' }>,
    now: number,
  ): void {
    const sql = this.database.connection;
    if (input.action === 'fail') {
      sql
        .prepare(
          "UPDATE queue_download_recoveries SET state='failed',finished_at=?,error_code=? WHERE id=?",
        )
        .run(now, input.code, input.recoveryId);
      this.database.event(
        recovery.command.taskId,
        'uncertain',
        now,
        recovery.command.attemptId,
        `download-recovery-failed:${input.code}`,
      );
    } else if (input.action === 'video_ready') {
      if (
        (task.input.executor === 'google-flow' &&
          task.input.flow.driver === 'browser-rpc' &&
          input.mediaId !== recovery.command.operationId) ||
        (recovery.command.videoMediaId &&
          input.mediaId !== recovery.command.videoMediaId) ||
        (recovery.videoMediaId && recovery.videoMediaId !== input.mediaId)
      )
        throw new HttpError(
          409,
          'A mídia não corresponde ao envio confirmado.',
        );
      sql
        .prepare(
          'UPDATE queue_download_recoveries SET video_media_id=? WHERE id=?',
        )
        .run(input.mediaId, input.recoveryId);
    } else {
      if (
        !recovery.videoMediaId ||
        (recovery.downloadId && recovery.downloadId !== input.downloadId)
      )
        throw new HttpError(
          409,
          'Download sem mídia confirmada ou com GUID diferente.',
        );
      sql
        .prepare(
          'UPDATE queue_download_recoveries SET download_id=? WHERE id=?',
        )
        .run(input.downloadId, input.recoveryId);
    }
  }

  private complete(
    task: TaskRecord,
    recovery: RecoveryRecord,
    result: FlowResult,
    now: number,
  ): unknown {
    const command = recovery.command;
    if (
      !recovery.downloadId ||
      result.downloadId !== recovery.downloadId ||
      result.operationId !== command.operationId ||
      result.imageMediaId !== command.imageMediaId ||
      result.videoMediaId !== recovery.videoMediaId
    )
      throw new HttpError(
        409,
        'Resultado incompatível com a recuperação confirmada.',
      );
    const checkpoints: QueueCheckpoint[] = [
      {
        type: 'queue-checkpoint',
        taskId: command.taskId,
        attemptId: command.attemptId,
        stage: 'video_ready',
        mediaId: result.videoMediaId,
      },
      {
        type: 'queue-checkpoint',
        taskId: command.taskId,
        attemptId: command.attemptId,
        stage: 'download_started',
        downloadId: result.downloadId,
      },
    ];
    for (const checkpoint of checkpoints) {
      const prior = this.database.connection
        .prepare(
          'SELECT payload FROM queue_checkpoints WHERE attempt_id=? AND stage=?',
        )
        .get(command.attemptId, checkpoint.stage);
      if (prior) {
        if (prior.payload !== JSON.stringify(checkpoint))
          throw new HttpError(
            409,
            'A evidência anterior do download é diferente.',
          );
        continue;
      }
      this.database.connection
        .prepare(
          'INSERT INTO queue_checkpoints (task_id,attempt_id,stage,at,payload) VALUES (?,?,?,?,?)',
        )
        .run(
          command.taskId,
          command.attemptId,
          checkpoint.stage,
          now,
          JSON.stringify(checkpoint),
        );
    }
    new FlowProgress(this.database).validateCompletion(
      { ...task, activeAttemptId: command.attemptId },
      result,
    );
    // Preserve the original uncertain attempt and its failure; the recovery is
    // independently authorized and linked to that attempt, without a new one.
    this.database.change(
      task,
      'completed',
      now,
      `browser-download-recovered:${command.recoveryId}`,
      { result, error: null },
    );
    this.database.connection
      .prepare(
        "UPDATE queue_download_recoveries SET state='completed',finished_at=?,result=? WHERE id=?",
      )
      .run(now, JSON.stringify(result), command.recoveryId);
    return this.status(command.recoveryId);
  }
}
