import {
  downloadRecoveryCommandSchema,
  flowResultSchema,
  type FlowResult,
} from '@flow-batch/protocol';
import type { ProfileBrowser } from '../browser.js';
import { requireProject } from '../contracts.js';
import { ExecutorApi } from './api.js';
import { downloadClip } from './download.js';
import { waitForRpcVideo } from './rpc-media.js';
import { ExecutionError } from './errors.js';

const endpoint = '/api/queue/download-recovery';

export async function recoverDownload(
  browser: ProfileBrowser,
  home: string,
  recoveryId: string,
  signal: AbortSignal,
  base?: string,
): Promise<FlowResult> {
  const api = await ExecutorApi.open(home, base);
  const release = await browser.reserve();
  let claimed = false;
  try {
    const reply: unknown = await api.call('POST', endpoint, {
      action: 'claim',
      recoveryId,
    });
    claimed = true;
    const command = downloadRecoveryCommandSchema.parse(
      reply && typeof reply === 'object' && 'command' in reply
        ? reply.command
        : undefined,
    );
    if (command.recoveryId !== recoveryId)
      throw new Error('Recovery identity mismatch');
    const page = await browser.page(command.projectId);
    if (!page)
      throw new ExecutionError(
        'flow_project_missing',
        'Abra o projeto autorizado no Chrome dedicado.',
        false,
      );
    requireProject(page.url(), command.projectId);
    const video = await waitForRpcVideo(
      page,
      command.projectId,
      command.operationId,
      signal,
    );
    if (command.videoMediaId && video.mediaId !== command.videoMediaId)
      throw new ExecutionError(
        'flow_video_changed',
        'A mídia difere do vídeo registrado para esta recuperação.',
        false,
      );
    await api.call('POST', endpoint, {
      action: 'video_ready',
      recoveryId,
      mediaId: video.mediaId,
    });
    let downloadCheckpoint: Promise<unknown> | undefined;
    const download = await downloadClip(
      page,
      home,
      {
        taskId: command.taskId,
        attemptId: command.attemptId,
        flow: { output: command.output },
      },
      video.url,
      signal,
      (guid) => {
        downloadCheckpoint = api.call('POST', endpoint, {
          action: 'download_started',
          recoveryId,
          downloadId: guid,
        });
        void downloadCheckpoint.catch(() => {});
      },
    );
    await downloadCheckpoint;
    const result = flowResultSchema.parse({
      simulated: false,
      ...download,
      imageMediaId: command.imageMediaId,
      videoMediaId: video.mediaId,
      operationId: command.operationId,
      description:
        'Vídeo existente recuperado sem geração; download confirmado pelo Chrome.',
    });
    await api.call('POST', endpoint, {
      action: 'complete',
      recoveryId,
      result,
    });
    return result;
  } catch (error) {
    if (claimed)
      await api
        .call('POST', endpoint, {
          action: 'fail',
          recoveryId,
          code:
            error instanceof ExecutionError
              ? error.code
              : 'download_recovery_unconfirmed',
        })
        .catch(() => {});
    throw error;
  } finally {
    await release();
  }
}
