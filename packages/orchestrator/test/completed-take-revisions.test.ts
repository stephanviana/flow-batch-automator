import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { type FlowTakeRevision } from '@flow-batch/protocol';
import { FlowImages } from '../src/queue/flow-images.js';
import { FlowRetries } from '../src/queue/flow-retries.js';
import { FlowRevisionStore } from '../src/queue/flow-revisions.js';
import { refusedTake } from './take-revision-support.js';

test('a completed video revision preserves its confirmed result and dispatches a linked replacement first', async (t) => {
  const f = await refusedTake(t, 'completed');
  const before = f.database.detail(f.task.id, f.clientId);
  assert.ok(before.task.result && !before.task.result.simulated);
  const previousResult = before.task.result;
  const review = await f.api('/review');
  assert.equal(review.statusCode, 200, review.body);
  assert.equal(review.json().canPrepare, true);
  assert.deepEqual(review.json().sourceImage, {
    taskId: f.task.id,
    mediaId: f.mediaId,
  });
  const pending = structuredClone(f.original);
  pending.taskKey = randomUUID();
  const [next] = f.queue.enqueue(f.clientId, randomUUID(), [pending]);
  assert.ok(next);
  const prepared = await f.api('/revisions', f.draft);
  assert.equal(prepared.statusCode, 200, prepared.body);
  assert.equal(prepared.json<FlowTakeRevision>().approvedAt, null);
  assert.equal(f.queue.snapshot(f.clientId).counts.queued, 1);
  const publication = { ...f.draft, execution: { userAuthorized: true } };
  const approved = await f.api('/revisions', publication);
  assert.equal(approved.statusCode, 200, approved.body);
  const revision = approved.json<FlowTakeRevision>();
  assert.ok(revision.approvedAt);
  assert.ok(revision.replacementTaskId);
  assert.equal(revision.attemptNumber, 1);
  assert.deepEqual((await f.api('/revisions', publication)).json(), revision);
  const replacement = f.database.task(revision.replacementTaskId);
  assert.equal(replacement.summary.state, 'queued');
  assert.equal(replacement.summary.maxAttempts, 1);
  assert.equal(replacement.input.executor, 'google-flow');
  if (replacement.input.executor !== 'google-flow')
    throw new Error('Expected real take');
  assert.deepEqual(replacement.input.original, {
    ...before.input.original,
    copy: f.draft.content.copy,
    videoPrompt: f.draft.content.videoPrompt,
  });
  assert.equal(replacement.input.flow.approval.imageGenerations, 0);
  assert.equal(replacement.input.flow.approval.videoGenerations, 1);
  assert.equal(replacement.input.flow.imageSourceTaskKey, f.original.taskKey);
  assert.equal(replacement.input.flow.projectId, f.original.flow.projectId);
  assert.equal(replacement.input.flow.videoModel, f.original.flow.videoModel);
  assert.deepEqual(replacement.input.flow.reference, f.original.flow.reference);
  assert.match(replacement.input.flow.output!.filename, /^02-Body--revisao-/);
  assert.equal(
    replacement.input.flow.output!.directory,
    f.original.flow.output!.directory,
  );
  assert.deepEqual(
    new FlowImages(f.f.database).forAttempt(replacement),
    revision.sourceImage,
  );
  assert.equal(f.queue.operatorPaused(f.clientId), true);
  f.queue.control(f.clientId, true);
  const candidate = f.queue.candidate(
    [f.clientId],
    [f.clientId],
    [f.clientId],
    [f.clientId],
    [f.clientId],
  );
  assert.equal(candidate?.summary.id, replacement.summary.id);
  const active = f.queue.claim(
    replacement.summary.id,
    f.connectionId,
    Date.now() + 45_001,
  );
  assert.ok(active?.activeAttemptId);
  assert.deepEqual(
    new FlowImages(f.f.database).forAttempt(active),
    revision.sourceImage,
  );
  assert.equal(
    new FlowRevisionStore(f.database).original(active).copy,
    f.draft.content.copy,
  );
  const unchanged = f.database.detail(f.task.id, f.clientId);
  assert.deepEqual(unchanged.input, before.input);
  assert.deepEqual(unchanged.task, before.task);
  assert.deepEqual(unchanged.attempts, before.attempts);
  assert.deepEqual(unchanged.checkpoints, before.checkpoints);
  const originalRetry = new FlowRetries(f.database).reason(
    f.database.task(f.task.id),
  );
  assert.ok(originalRetry);
  const replacementReview = await f.f.app.inject({
    url: `/manage/takes/${replacement.summary.id}/review`,
    headers: f.headers,
  });
  assert.equal(replacementReview.statusCode, 200, replacementReview.body);
  assert.equal(
    replacementReview.json().variation.id,
    review.json().variation.id,
  );
  const base = { taskId: active.summary.id, attemptId: active.activeAttemptId };
  const progress = (
    state: 'submitted' | 'generating' | 'download_pending',
  ): boolean =>
    f.mutations.progress(f.clientId, f.connectionId, {
      ...base,
      type: 'queue-progress',
      state,
      generationId: `flow-${base.attemptId}`,
    });
  progress('submitted');
  progress('generating');
  const operationId = randomUUID(),
    videoMediaId = randomUUID(),
    downloadId = randomUUID();
  for (const checkpoint of [
    {
      stage: 'image_reused' as const,
      mediaId: f.mediaId,
      sourceTaskId: f.task.id,
    },
    { stage: 'video_submitted' as const, operationId },
    { stage: 'video_ready' as const, mediaId: videoMediaId },
  ])
    f.mutations.checkpoint(f.clientId, f.connectionId, {
      ...base,
      type: 'queue-checkpoint',
      ...checkpoint,
    });
  progress('download_pending');
  f.mutations.checkpoint(f.clientId, f.connectionId, {
    ...base,
    type: 'queue-checkpoint',
    stage: 'download_started',
    downloadId,
  });
  const completed = {
    ...base,
    type: 'queue-progress' as const,
    state: 'completed' as const,
    generationId: `flow-${base.attemptId}`,
    result: {
      ...before.task.result!,
      operationId,
      videoMediaId,
      downloadId,
      outputFile: `Flow/Videos/revision-fixture/${replacement.input.flow.output!.filename}`,
    },
  };
  assert.throws(
    () =>
      f.mutations.progress(f.clientId, f.connectionId, {
        ...completed,
        result: {
          ...completed.result,
          outputFile: previousResult.outputFile,
        },
      }),
    /evidence/,
  );
  f.mutations.progress(f.clientId, f.connectionId, completed);
  assert.equal(f.database.task(active.summary.id).summary.state, 'completed');
  assert.equal(f.queue.snapshot(f.clientId).counts.completed, 1);
  assert.deepEqual(f.database.detail(f.task.id, f.clientId).task, before.task);
});

test('completed revisions require consent, idle paused execution, and a still-current authorized take', async (t) => {
  for (const restriction of [
    'consent',
    'running',
    'uncertain',
    'revoked',
    'archived',
    'closed',
    'missing-image',
    'missing-download',
  ] as const) {
    await t.test(restriction, async (t) => {
      const f = await refusedTake(t, 'completed');
      const before = f.database.detail(f.task.id, f.clientId);
      if (restriction === 'running') f.queue.control(f.clientId, true);
      if (restriction === 'revoked')
        f.f.database
          .prepare('UPDATE clients SET revoked_at=? WHERE id=?')
          .run(Date.now(), f.clientId);
      if (restriction === 'archived')
        f.f.database
          .prepare('UPDATE production_orders SET archived_at=? WHERE id=?')
          .run(Date.now(), f.order.id);
      if (restriction === 'closed')
        f.f.database
          .prepare(
            'INSERT INTO dispatch_closures(dispatch_id,review_hash,preparation_hash,note,closed_at) VALUES(?,?,?,?,?)',
          )
          .run(
            f.commandId,
            'a'.repeat(64),
            'b'.repeat(64),
            'fixture',
            Date.now(),
          );
      if (restriction.startsWith('missing-'))
        f.f.database
          .prepare('DELETE FROM queue_checkpoints WHERE task_id=? AND stage=?')
          .run(
            f.task.id,
            restriction === 'missing-image'
              ? 'image_generated'
              : 'download_started',
          );
      if (restriction === 'uncertain') {
        const other = structuredClone(f.original);
        other.taskKey = randomUUID();
        const [uncertain] = f.queue.enqueue(f.clientId, randomUUID(), [other]);
        f.f.database
          .prepare("UPDATE queue_tasks SET state='uncertain' WHERE id=?")
          .run(uncertain!.id);
      }
      const response = await f.api('/revisions', {
        ...f.draft,
        execution: { userAuthorized: restriction !== 'consent' },
      });
      assert.equal(
        response.statusCode,
        restriction === 'consent' ? 400 : 409,
        response.body,
      );
      assert.equal(f.database.task(f.task.id).summary.state, 'completed');
      assert.deepEqual(
        f.database.task(f.task.id).summary.result,
        before.task.result,
      );
      assert.equal(
        f.database.detail(f.task.id, f.clientId).revisions.length,
        0,
      );
      assert.equal(
        f.f.database
          .prepare('SELECT COUNT(*) AS n FROM queue_task_substitutions')
          .get()!.n,
        0,
      );
    });
  }
});

test('a completed revision is atomic, rejects stale previews and never authorizes two replacements', async (t) => {
  const f = await refusedTake(t, 'completed');
  const publication = { ...f.draft, execution: { userAuthorized: true } };
  f.f.database.exec(
    `CREATE TRIGGER reject_completed_revision BEFORE INSERT ON queue_task_substitutions BEGIN SELECT RAISE(ABORT, 'fixture replacement failure'); END;`,
  );
  const rejected = await f.api('/revisions', publication);
  assert.equal(rejected.statusCode, 500, rejected.body);
  assert.equal(f.database.detail(f.task.id, f.clientId).revisions.length, 0);
  assert.equal(
    f.f.database.prepare('SELECT COUNT(*) AS n FROM queue_tasks').get()!.n,
    1,
  );
  f.f.database.exec('DROP TRIGGER reject_completed_revision');
  const approved = await f.api('/revisions', publication);
  assert.equal(approved.statusCode, 200, approved.body);
  const duplicate = await f.api('/revisions', {
    ...publication,
    requestId: randomUUID(),
  });
  assert.equal(duplicate.statusCode, 409, duplicate.body);
  assert.equal(
    f.f.database
      .prepare('SELECT COUNT(*) AS n FROM queue_task_substitutions')
      .get()!.n,
    1,
  );
  assert.equal(f.database.task(f.task.id).summary.state, 'completed');
});
