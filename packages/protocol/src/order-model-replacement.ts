import { z } from 'zod';
import { imageSelectionSchema } from './flow-models.js';

export const orderModelReplacementSchema = z.strictObject({
  requestId: z.uuid(),
  preparationHash: z.string().regex(/^[a-f0-9]{64}$/),
  imageModel: imageSelectionSchema,
  userAuthorized: z.literal(true),
});
export type OrderModelReplacement = z.infer<typeof orderModelReplacementSchema>;
