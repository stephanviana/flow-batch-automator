import type { FlowRpcRequest } from '@flow-batch/protocol';

export type ReadRpcRequest = Omit<FlowRpcRequest, 'rpcId'> & {
  rpcId: 'jwpduf' | 'Zzl0ze' | 'as29s' | 'HTrJv';
};
export interface PageRpcInput {
  request: ReadRpcRequest;
  abortKey: string;
}
export type PageRpcReply =
  { ok: true; body: string } | { ok: false; code: string; sent: boolean };

// Serialized into the authenticated page. Session metadata stays in the tab.
export async function executeRpcInPage({
  request,
  abortKey,
}: PageRpcInput): Promise<PageRpcReply> {
  const state = window as unknown as {
    [key: string]: unknown;
    WIZ_global_data?: Record<string, unknown>;
  };
  let sent = false;
  const initialPath = location.pathname;
  const fail = (code: string): PageRpcReply => ({ ok: false, code, sent });
  const inProject = (): boolean =>
    location.origin === 'https://flow.google.com' &&
    (request.rpcId === 'HTrJv'
      ? location.pathname === initialPath
      : location.pathname.replace(/\/$/, '') ===
        `/project/${request.projectId}`);
  if (!inProject()) return fail('flow_project_changed');
  if (
    !['jwpduf', 'Zzl0ze', 'as29s', 'HTrJv'].includes(request.rpcId) ||
    (request.rpcId === 'HTrJv' &&
      (!Array.isArray(request.payload) || request.payload.length !== 0)) ||
    'captchaAction' in request
  )
    return fail('flow_rpc_read_only');
  const metadata = state.WIZ_global_data;
  if (typeof metadata?.SNlM0e !== 'string' || !metadata.SNlM0e)
    return fail('flow_session_missing');
  const controller = new AbortController();
  state[abortKey] = controller;
  try {
    if (!inProject()) return fail('flow_project_changed');
    const query = new URLSearchParams({
      rpcids: request.rpcId,
      'source-path': location.pathname,
      bl: typeof metadata.cfb2h === 'string' ? metadata.cfb2h : '',
      'f.sid': typeof metadata.FdrFJe === 'string' ? metadata.FdrFJe : '',
      hl: (document.documentElement.lang || 'en').split('-')[0]!,
      _reqid: String(Math.floor(Math.random() * 900000) + 100000),
      rt: 'c',
    });
    const envelope = JSON.stringify([
      [[request.rpcId, JSON.stringify(request.payload), null, 'generic']],
    ]);
    sent = true;
    const response = await fetch(
      `/_/AiSandboxAngularFrontend/data/batchexecute?${query}`,
      {
        method: 'POST',
        credentials: 'include',
        redirect: 'error',
        headers: {
          'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'x-same-domain': '1',
        },
        body: new URLSearchParams({ 'f.req': envelope, at: metadata.SNlM0e }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(request.timeoutMs ?? 180000),
        ]),
      },
    );
    if (!response.ok) return fail('flow_http_error');
    const body = await response.text();
    if (body.length > 32000000) return fail('flow_response_large');
    if (body.includes(metadata.SNlM0e)) return fail('flow_response_sensitive');
    return { ok: true, body };
  } catch {
    return fail('flow_request_unknown');
  } finally {
    delete state[abortKey];
  }
}
