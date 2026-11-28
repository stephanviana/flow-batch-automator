// Readiness and pacing only; a timeout never authorizes a second submission.
export const FLOW_ACTION_TIMEOUT_MS = 30_000;
export const FLOW_CONTROL_READY_TIMEOUT_MS = 15_000;
export const FLOW_UPLOAD_TIMEOUT_MS = 60_000;
export const FLOW_RESPONSE_TIMEOUT_MS = 180_000;
export const FLOW_PROMPT_SETTLE_MS = 10_000;
export const FLOW_STAGE_SETTLE_MS = 10_000;
