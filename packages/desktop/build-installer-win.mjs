import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = import.meta.dirname;
const unpacked = join(packageRoot, 'release', 'win-unpacked');
const builderCli = fileURLToPath(
  new URL('./node_modules/electron-builder/cli.js', import.meta.url),
);

function windowsPath(path) {
  return execFileSync('wslpath', ['-w', path], { encoding: 'utf8' }).trim();
}

async function windowsBuilderCli() {
  const repository = resolve(packageRoot, '..', '..');
  const lock = await readFile(join(repository, 'pnpm-lock.yaml'));
  const digest = createHash('sha256').update(lock).digest('hex').slice(0, 12);
  const directory = join(packageRoot, '.cache', 'windows-builder', digest);
  const cli = join(directory, 'node_modules', 'electron-builder', 'cli.js');
  const marker = join(directory, '.ready');
  try {
    await access(marker);
    await access(cli);
    return cli;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await mkdir(join(packageRoot, '.cache', 'windows-builder'), {
    recursive: true,
  });
  execFileSync(
    'pnpm',
    [
      '--filter',
      '@flow-batch/desktop',
      '--config.nodeLinker=hoisted',
      'deploy',
      '--force',
      directory,
    ],
    {
      cwd: repository,
      stdio: 'inherit',
    },
  );
  await access(cli);
  await writeFile(marker, digest);
  return cli;
}

function buildProgram(builderPackage, appDirectory, projectDirectory) {
  const options = JSON.stringify({
    projectDir: projectDirectory,
    prepackaged: appDirectory,
    publish: 'never',
  });
  return `const builder = require(${JSON.stringify(builderPackage)});
builder.build({ ...${options}, targets: builder.Platform.WINDOWS.createTarget('nsis') })
  .catch((error) => { console.error(error); process.exitCode = 1; });`;
}

async function installerCommand() {
  if (process.platform === 'win32')
    return {
      executable: process.execPath,
      args: ['-e', buildProgram(dirname(builderCli), unpacked, packageRoot)],
      env: process.env,
    };
  const release = await readFile('/proc/sys/kernel/osrelease', 'utf8').catch(
    () => '',
  );
  if (process.platform !== 'linux' || !/microsoft/i.test(release))
    throw new Error(
      'Gere o instalador no Windows ou no WSL com interoperabilidade Windows habilitada.',
    );
  const forwarded = (process.env.WSLENV ?? '')
    .split(':')
    .filter(
      (name) =>
        name &&
        !['ELECTRON_RUN_AS_NODE', 'ELECTRON_BUILDER_CACHE'].includes(
          name.split('/')[0],
        ),
    );
  const nativeBuilder = await windowsBuilderCli();
  return {
    executable: join(unpacked, 'Flow Batch.exe'),
    args: [
      '-e',
      buildProgram(
        windowsPath(dirname(nativeBuilder)),
        windowsPath(unpacked),
        windowsPath(packageRoot),
      ),
    ],
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      ELECTRON_BUILDER_CACHE: windowsPath(
        resolve(
          process.env.ELECTRON_BUILDER_CACHE ??
            join(packageRoot, '.cache', 'builder-tools'),
        ),
      ),
      WSLENV: [
        ...forwarded,
        'ELECTRON_RUN_AS_NODE',
        'ELECTRON_BUILDER_CACHE',
      ].join(':'),
    },
  };
}

const command = await installerCommand();
const child = spawn(command.executable, command.args, {
  cwd: packageRoot,
  env: command.env,
  stdio: 'inherit',
});
process.exitCode = await new Promise((resolveExit, rejectExit) => {
  child.once('error', rejectExit);
  child.once('exit', (code) => resolveExit(code ?? 1));
});
