import type {
  QueueProgress,
  QueueCheckpoint,
  QueueExecute,
  FlowExecute,
} from '@flow-batch/protocol';
import type { QueueTransport, QueueEvents } from './ports.js';
import type { QueueRepository } from './repository.js';
import type { QueueMutations } from './mutations.js';
import { FlowImages } from './flow-images.js';
import { FlowRevisionStore } from './flow-revisions.js';

export class QueueEngine implements QueueEvents {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopped = false;
  constructor(
    private readonly repository: QueueRepository,
    private readonly mutations: QueueMutations,
    private readonly transport: QueueTransport,
  ) {}

  connected(): void {
    this.wake();
  }
  disconnected(connectionId: string, reason = 'connection-lost'): void {
    this.mutations.interrupt(connectionId, reason);
    this.wake();
  }
  progress(
    clientId: string,
    connectionId: string,
    message: QueueProgress | QueueCheckpoint,
  ): void {
    if (message.type === 'queue-checkpoint')
      this.mutations.checkpoint(clientId, connectionId, message);
    else this.mutations.progress(clientId, connectionId, message);
    this.wake();
  }
  wake(delay = 0): void {
    if (this.stopped) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => {
        this.tick();
      },
      Math.max(0, delay),
    ).unref();
  }
  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private tick(): void {
    if (this.stopped) return;
    const now = Date.now();
    const active = this.repository.active();
    if (active) {
      const remaining = (active.deadlineAt ?? now) - now;
      if (remaining > 0) {
        this.wake(remaining);
        return;
      }
      this.disconnected(active.connectionId ?? '', 'attempt-timeout');
      if (active.connectionId) this.transport.closeQueue(active.connectionId);
      return;
    }
    const connections = this.transport.queueConnections();
    const candidate = this.repository.candidate(
      connections.map((connection) => connection.clientId),
      connections
        .filter((connection) => connection.flowCapable)
        .map((connection) => connection.clientId),
      connections
        .filter((connection) => connection.modernFlowCapable)
        .map((connection) => connection.clientId),
      connections
        .filter((connection) => connection.videoFoldersCapable)
        .map((connection) => connection.clientId),
      connections
        .filter((connection) => connection.flowRetryCapable)
        .map((connection) => connection.clientId),
      connections
        .filter((connection) => connection.browserRpcCapable)
        .map((connection) => connection.clientId),
    );
    if (!candidate) return;
    const dispatchAt = this.repository.nextDispatchAt(candidate);
    if (dispatchAt > now) {
      this.wake(dispatchAt - now);
      return;
    }
    const session = connections.find(
      (connection) => connection.clientId === candidate.clientId,
    );
    if (!session) return;
    const task = this.repository.claim(
      candidate.summary.id,
      session.connectionId,
      now,
    );
    if (!task?.activeAttemptId) return;
    let sourceImage: FlowExecute['sourceImage'];
    if (task.input.executor === 'google-flow') {
      try {
        sourceImage = new FlowImages(
          this.repository.database.connection,
        ).forAttempt(task);
      } catch {
        this.mutations.progress(task.clientId, session.connectionId, {
          type: 'queue-progress',
          taskId: task.summary.id,
          attemptId: task.activeAttemptId,
          state: 'failed',
          error: {
            code: 'source_image_unavailable',
            message:
              'A imagem de origem não pôde ser confirmada. Confira o histórico do take.',
            retryable: false,
            notSubmitted: true,
          },
        });
        this.wake();
        return;
      }
    }
    try {
      const message: QueueExecute =
        task.input.executor === 'google-flow'
          ? {
              type: 'flow-execute',
              taskId: task.summary.id,
              attemptId: task.activeAttemptId,
              attemptNumber: task.summary.attemptCount,
              flow: {
                ...task.input.flow,
                approval: {
                  ...task.input.flow.approval,
                  approvedAt: task.flowApprovalAt!,
                  imageGenerations: sourceImage ? 0 : 1,
                },
              },
              original: new FlowRevisionStore(
                this.repository.database,
              ).original(task),
              ...(sourceImage ? { sourceImage } : {}),
            }
          : {
              type: 'queue-execute',
              taskId: task.summary.id,
              attemptId: task.activeAttemptId,
              attemptNumber: task.summary.attemptCount,
              simulation: task.input.simulation,
            };
      const sent = this.transport.sendQueue(session.connectionId, message);
      if (!sent)
        this.disconnected(session.connectionId, 'dispatch-outcome-unknown');
    } catch {
      this.disconnected(session.connectionId, 'dispatch-outcome-unknown');
      this.transport.closeQueue(session.connectionId);
    }
    this.wake(5000);
  }
}
