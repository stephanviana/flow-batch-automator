import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { isLoginProcessRunning } from '../src/manual-login-process.js';

function permissionDenied(): never {
  throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' });
}

test('Windows EPERM for a missing login PID does not block a new login', async () => {
  assert.equal(
    await isLoginProcessRunning(16416, {
      platform: 'win32',
      signal: permissionDenied,
      windowsProcessList: async (pid) => {
        assert.equal(pid, 16416);
        return 'INFO: No tasks are running which match the specified criteria.\r\n';
      },
    }),
    false,
  );
});

test('Windows EPERM still blocks control when the login PID is present', async () => {
  assert.equal(
    await isLoginProcessRunning(16416, {
      platform: 'win32',
      signal: permissionDenied,
      windowsProcessList: async () =>
        '"chrome.exe","16416","Console","1","120,000 K"\r\n',
    }),
    true,
  );
});

test('process-list matching uses the PID column, independent of localization', async () => {
  assert.equal(
    await isLoginProcessRunning(16416, {
      platform: 'win32',
      signal: permissionDenied,
      windowsProcessList: async () =>
        '"chrome.exe","164160","Console","1","16.416 K"\r\n',
    }),
    false,
  );
});

test('failed Windows process inspection stops with a diagnostic', async () => {
  await assert.rejects(
    isLoginProcessRunning(16416, {
      platform: 'win32',
      signal: permissionDenied,
      windowsProcessList: async () => {
        throw new Error('tasklist timed out');
      },
    }),
    { code: 'login_process_unreadable' },
  );
});

test('POSIX permission denial retains the live-login protection', async () => {
  assert.equal(
    await isLoginProcessRunning(16416, {
      platform: 'linux',
      signal: permissionDenied,
      windowsProcessList: async () => {
        assert.fail('Windows inspection must not run on POSIX');
      },
    }),
    true,
  );
});

test('a confirmed absent process does not require process-list inspection', async () => {
  assert.equal(
    await isLoginProcessRunning(16416, {
      platform: 'win32',
      signal: () => {
        throw Object.assign(new Error('kill ESRCH'), { code: 'ESRCH' });
      },
      windowsProcessList: async () => {
        assert.fail('The signal probe already confirmed absence');
      },
    }),
    false,
  );
});

test('native inspection distinguishes a live process from the same PID after exit', async (t) => {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {
    stdio: 'ignore',
  });
  t.after(() => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  });
  await once(child, 'spawn');
  assert.ok(child.pid);
  assert.equal(await isLoginProcessRunning(child.pid), true);
  const exited = once(child, 'exit');
  child.kill();
  await exited;
  assert.equal(await isLoginProcessRunning(child.pid), false);
});
