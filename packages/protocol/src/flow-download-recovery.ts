import { z } from 'zod';
import { flowIdSchema, flowResultSchema } from './flow.js';
import { flowOutputSchema } from './flow-output.js';

export const downloadRecoveryApprovalSchema = z.strictObject({
  requestId: z.uuid(),
  expectedRevision: z.number().int().nonnegative(),
  userAuthorized: z.literal(true),
});
export type DownloadRecoveryApproval = z.infer<
  typeof downloadRecoveryApprovalSchema
>;

export const downloadRecoveryCommandSchema = z.strictObject({
  recoveryId: z.uuid(),
  taskId: z.uuid(),
  attemptId: z.uuid(),
  projectId: z.uuid(),
  imageMediaId: flowIdSchema,
  operationId: flowIdSchema,
  videoMediaId: flowIdSchema.optional(),
  output: flowOutputSchema.optional(),
});
export type DownloadRecoveryCommand = z.infer<
  typeof downloadRecoveryCommandSchema
>;

const identity = z.strictObject({ recoveryId: z.uuid() });
export const downloadRecoveryActionSchema = z.discriminatedUnion('action', [
  identity.extend({ action: z.literal('claim') }),
  identity.extend({ action: z.literal('video_ready'), mediaId: flowIdSchema }),
  identity.extend({
    action: z.literal('download_started'),
    downloadId: z.uuid(),
  }),
  identity.extend({ action: z.literal('complete'), result: flowResultSchema }),
  identity.extend({
    action: z.literal('fail'),
    code: z.string().regex(/^[a-z_]{1,80}$/),
  }),
]);
export type DownloadRecoveryAction = z.infer<
  typeof downloadRecoveryActionSchema
>;
