import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { FlowBrowserError } from './contracts.js';

const executeFile = promisify(execFile);

interface LoginProcessProbe {
  platform: NodeJS.Platform;
  signal: (pid: number) => void;
  windowsProcessList: (pid: number) => Promise<string>;
}

async function windowsProcessList(pid: number): Promise<string> {
  const executable = join(
    process.env.SystemRoot ?? 'C:\\Windows',
    'System32',
    'tasklist.exe',
  );
  const { stdout } = await executeFile(
    executable,
    ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'],
    { windowsHide: true, timeout: 5000, maxBuffer: 64 * 1024 },
  );
  return stdout;
}

const nativeProbe: LoginProcessProbe = {
  platform: process.platform,
  signal: (pid) => process.kill(pid, 0),
  windowsProcessList,
};

export async function isLoginProcessRunning(
  pid: number,
  probe: LoginProcessProbe = nativeProbe,
): Promise<boolean> {
  try {
    probe.signal(pid);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ESRCH') return false;
    if (code !== 'EPERM') throw error;
    if (probe.platform !== 'win32') return true;
  }
  // Windows can report EPERM for a PID that no longer exists. Confirm its
  // presence instead of retaining an old login forever or ignoring a live one.
  try {
    const listing = await probe.windowsProcessList(pid);
    return listing.split(/\r?\n/u).some((line) => {
      const columns = /^"(?:[^"]|"")*","(\d+)"(?:,|$)/u.exec(line);
      return columns?.[1] === String(pid);
    });
  } catch {
    throw new FlowBrowserError(
      'login_process_unreadable',
      'Não foi possível confirmar se o Chrome de login ainda está aberto. Confira o navegador e tente novamente.',
    );
  }
}
