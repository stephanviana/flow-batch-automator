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
const path = require('node:path');
const fs = require('node:fs');
async function compile() {
  const project = ${JSON.stringify(projectDirectory)};
  const config = JSON.parse(fs.readFileSync(path.join(project, 'electron-builder.json'), 'utf8'));
  const library = path.dirname(require.resolve('app-builder-lib/package.json', { paths: [${JSON.stringify(builderPackage)}] }));
  const { getMakeNsisPath } = require(path.join(library, 'out', 'toolsets', 'windows.js'));
  const compiler = await getMakeNsisPath(config.toolsets?.nsis, config.nsis?.customNsisBinary);
  if (compiler.path.endsWith('.cmd')) {
    const bundle = path.dirname(compiler.path);
    const runtime = path.join(project, '.cache', 'native-nsis', String(config.toolsets.nsis));
    const marker = path.join(runtime, '.ready');
    if (!fs.existsSync(marker)) {
      fs.cpSync(path.join(bundle, 'windows'), runtime, { recursive: true });
      fs.copyFileSync(path.join(bundle, 'elevate.exe'), path.join(runtime, 'elevate.exe'));
      fs.writeFileSync(marker, config.toolsets.nsis);
    }
    process.env.ELECTRON_BUILDER_NSIS_DIR = runtime;
  }
  await builder.build({ ...${options}, targets: builder.Platform.WINDOWS.createTarget('nsis') });
}
compile()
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
