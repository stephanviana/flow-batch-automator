import { z } from 'zod';

const modelKey = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const label = z.string().trim().min(1).max(160);
export const flowModelFamilySchema = z.strictObject({
  kind: z.enum(['image', 'video']),
  id: modelKey,
  displayName: label,
  available: z.boolean(),
  aliases: z.array(label).max(32),
  usages: z
    .array(
      z.strictObject({
        id: modelKey,
        duration: z.number().int().positive().max(600).optional(),
      }),
    )
    .min(1)
    .max(256),
});
export const flowModelCatalogSchema = z.strictObject({
  models: z.array(flowModelFamilySchema).min(1).max(128),
});
export type FlowModelFamily = z.infer<typeof flowModelFamilySchema>;
export type FlowModelCatalog = z.infer<typeof flowModelCatalogSchema>;

function catalogFamily(raw: unknown, kind: FlowModelFamily['kind']): unknown {
  if (!Array.isArray(raw) || !Array.isArray(raw[1])) return null;
  return {
    kind,
    id: raw[3],
    displayName:
      typeof raw[0] === 'string'
        ? raw[0].replace(/^[^\p{L}\p{N}]+/u, '').trim()
        : raw[0],
    available: raw[2] === true,
    aliases: Array.isArray(raw[4])
      ? raw[4].map((alias: unknown) => (Array.isArray(alias) ? alias[0] : null))
      : [],
    usages: raw[1].map((usage: unknown) =>
      Array.isArray(usage)
        ? {
            id: usage[0],
            ...(usage[16] != null ? { duration: usage[16] } : {}),
          }
        : null,
    ),
  };
}

// HTrJv is Flow's read-only MODEL_CONFIG query. Wire fields are 1-based.
export function parseFlowModelCatalog(
  payload: unknown[],
): FlowModelCatalog | undefined {
  const config: unknown = payload[0];
  if (
    !Array.isArray(config) ||
    !Array.isArray(config[4]) ||
    !Array.isArray(config[5])
  )
    return;
  const parsed = flowModelCatalogSchema.safeParse({
    models: [
      ...config[5].map((family: unknown) => catalogFamily(family, 'image')),
      ...config[4].map((family: unknown) => catalogFamily(family, 'video')),
    ],
  });
  if (parsed.success) return parsed.data;
}
