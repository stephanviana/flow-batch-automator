import assert from 'node:assert/strict';
import childProcesses, {
  ChildProcess,
  type SpawnOptions,
} from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  setImmediate as nextTurn,
  setTimeout as delay,
} from 'node:timers/promises';
import { test, type TestContext } from 'node:test';
import {
  ExecutorControl,
  type ExecutorStatus,
} from '../src/executor/control.js';

interface StartupFixture {
  control: ExecutorControl;
  status: ExecutorStatus;
  child: ChildProcess;
  spawned: Promise<void>;
  spawnCalls: () => number;
  spawnEnvironment: () => NodeJS.ProcessEnv | undefined;
  home: string;
}

async function startupFixture(
  t: TestContext,
  virtualTime = true,
): Promise<StartupFixture> {
  const home = await mkdtemp(join(tmpdir(), 'flow-worker-start-'));
  const control = new ExecutorControl({
    home,
    profile: join(home, 'profile'),
    executable: undefined,
  });
  const status = {
    clientId: randomUUID(),
    authorized: true,
    connected: false,
    needsPairing: false,
  };
  const child = new ChildProcess();
  let launched = (): void => {};
  const spawned = new Promise<void>((resolve) => {
    launched = resolve;
  });
  let environment: NodeJS.ProcessEnv | undefined;
  const spawn = t.mock.method(
    childProcesses,
    'spawn',
    (_command: string, _args: readonly string[], options: SpawnOptions) => {
      environment = options.env;
      queueMicrotask(() => {
        child.emit('spawn');
        launched();
      });
      return child;
    },
  );
  t.mock.method(control, 'status', async () => ({ ...status }));
  if (virtualTime) t.mock.timers.enable({ apis: ['Date'], now: 100_000 });
  syncBuiltinESMExports();
  t.after(async () => {
    spawn.mock.restore();
    t.mock.timers.reset();
    syncBuiltinESMExports();
    await rm(home, { recursive: true, force: true });
  });
  return {
    control,
    status,
    child,
    spawned,
    spawnCalls: () => spawn.mock.callCount(),
    spawnEnvironment: () => environment,
    home,
  };
}

async function advance(t: TestContext, milliseconds: number): Promise<void> {
  await nextTurn();
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 200) {
    t.mock.timers.tick(200);
    await nextTurn();
  }
}

test('slow worker initialization remains pending beyond six seconds and concurrent starts share one process', async (t) => {
  const f = await startupFixture(t, false);
  let settled = false;
  const first = f.control.start();
  first
    .finally(() => {
      settled = true;
    })
    .catch(() => {});
  assert.equal(f.control.start(), first);
  await f.spawned;
  assert.equal(
    f.spawnEnvironment()?.NODE_COMPILE_CACHE,
    join(f.home, 'worker-compile-cache'),
  );
  await delay(8_000);
  assert.equal(settled, false);
  f.status.connected = true;
  assert.equal((await first).connected, true);
  assert.equal(f.spawnCalls(), 1);
});

test('an unconfirmed startup waits on the same live process after timeout and preserves its lock', async (t) => {
  const f = await startupFixture(t);
  const timeout = assert.rejects(f.control.start(), {
    code: 'worker_start_unknown',
  });
  await f.spawned;
  await advance(t, 30_000);
  await timeout;
  const lock = JSON.stringify({ pid: 12345, clientId: f.status.clientId });
  await writeFile(join(f.home, 'worker.lock'), lock);
  const pending = f.control.start();
  await advance(t, 1_000);
  assert.equal(f.spawnCalls(), 1);
  f.status.connected = true;
  await advance(t, 200);
  assert.equal((await pending).connected, true);
  assert.equal(await readFile(join(f.home, 'worker.lock'), 'utf8'), lock);
});

test('a worker that exits before connecting reports failure without waiting for the full timeout', async (t) => {
  const f = await startupFixture(t);
  const failed = assert.rejects(f.control.start(), {
    code: 'worker_start_failed',
  });
  await f.spawned;
  Object.defineProperty(f.child, 'exitCode', { value: 1 });
  await advance(t, 200);
  await failed;
  assert.equal(f.spawnCalls(), 1);
});

test('revocation during startup stops the wait without launching another worker', async (t) => {
  const f = await startupFixture(t);
  const refused = assert.rejects(f.control.start(), {
    code: 'executor_not_authorized',
  });
  await f.spawned;
  f.status.authorized = false;
  await advance(t, 200);
  await refused;
  assert.equal(f.spawnCalls(), 1);
});

test('an existing worker lock still requires review and is never removed during startup', async (t) => {
  const f = await startupFixture(t);
  const lock = JSON.stringify({ pid: 12345, clientId: f.status.clientId });
  await writeFile(join(f.home, 'worker.lock'), lock);
  await assert.rejects(f.control.start(), { code: 'worker_locked' });
  assert.equal(f.spawnCalls(), 0);
  assert.equal(await readFile(join(f.home, 'worker.lock'), 'utf8'), lock);
});
