// Superseded records remain addressable by UUID, with their original input and events.
export const CURRENT_QUEUE_TASK = `NOT EXISTS (
  SELECT 1 FROM queue_task_substitutions replacement WHERE replacement.original_task_id=q.id
)`;
