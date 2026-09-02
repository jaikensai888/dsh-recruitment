import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import * as cli from '../bin/dsh-recruitment.mjs';

const { parseArgs } = cli;

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const BIN = resolve(ROOT, 'bin/dsh-recruitment.mjs');

function withTempDshHome(run) {
  const dshHome = mkdtempSync(join(tmpdir(), 'dsh-recruitment-cli-'));

  try {
    return run(dshHome);
  } finally {
    rmSync(dshHome, { recursive: true, force: true });
  }
}

function runSetup(dshHome, ...args) {
  return spawnSync(process.execPath, [BIN, 'setup', '--dsh-home', dshHome, ...args], {
    cwd: ROOT,
    encoding: 'utf8'
  });
}

function configPath(dshHome, profile = 'desktop') {
  return join(dshHome, 'profiles', profile, 'cordis.patch.yml');
}

test('setup creates the desktop MCP patch in a custom DSH home', () => {
  withTempDshHome((dshHome) => {
    const result = runSetup(dshHome);
    const config = configPath(dshHome);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(config), true);

    const content = readFileSync(config, 'utf8');
    assert.match(content, /name: '@deepseek-ai\/dsh-mcp-client'/u);
    assert.match(content, /serverName: chrome/u);
    assert.match(content, /transport: streamable-http/u);
    assert.match(content, /url: http:\/\/127\.0\.0\.1:12306\/mcp/u);
  });
});

test('setup preserves unrelated entries and replaces an existing Chrome entry', () => {
  withTempDshHome((dshHome) => {
    const config = configPath(dshHome);
    const oldConfig = [
      '# user profile patches',
      '- insert:',
      '    - id: unrelated-entry',
      '      name: user-plugin',
      '      config:',
      '        enabled: true',
      '- insert:',
      '    - id: mcp-chrome-hangwin',
      "      name: '@deepseek-ai/dsh-mcp-client'",
      '      config:',
      '        serverName: chrome',
      '        transport: streamable-http',
      '        url: http://127.0.0.1:9999/mcp',
      '        failOnStartupError: true',
      ''
    ].join('\r\n');

    mkdirSync(dirname(config), { recursive: true });
    writeFileSync(config, oldConfig, 'utf8');
    const result = runSetup(dshHome);

    assert.equal(result.status, 0, result.stderr);
    const content = readFileSync(config, 'utf8');

    assert.match(content, /id: unrelated-entry/u);
    assert.match(content, /enabled: true/u);
    assert.equal((content.match(/id: mcp-chrome-hangwin/gu) ?? []).length, 1);
    assert.match(content, /url: http:\/\/127\.0\.0\.1:12306\/mcp/u);
    assert.doesNotMatch(content, /127\.0\.0\.1:9999/u);
    assert.match(content, /failOnStartupError: false/u);
  });
});

test('setup backs up a changed file and is idempotent afterward', () => {
  withTempDshHome((dshHome) => {
    const config = configPath(dshHome);
    const backup = `${config}.bak`;
    const oldConfig = '[]\n';

    mkdirSync(dirname(config), { recursive: true });
    writeFileSync(config, oldConfig, 'utf8');
    const first = runSetup(dshHome);

    assert.equal(first.status, 0, first.stderr);
    const configured = readFileSync(config, 'utf8');
    const backupContent = readFileSync(backup, 'utf8');

    assert.equal(backupContent, oldConfig);

    const second = runSetup(dshHome);

    assert.equal(second.status, 0, second.stderr);
    assert.equal(readFileSync(config, 'utf8'), configured);
    assert.equal(readFileSync(backup, 'utf8'), backupContent);
  });
});

test('setup supports a non-default profile', () => {
  withTempDshHome((dshHome) => {
    const result = runSetup(dshHome, '--profile', 'web');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(configPath(dshHome, 'web')), true);
    assert.equal(existsSync(configPath(dshHome, 'desktop')), false);
  });
});

test('setup parses the opt-in mcp-chrome ensure flag', () => {
  assert.equal(parseArgs(['setup']).ensureMcpChrome, false);
  assert.equal(parseArgs(['setup', '--ensure-mcp-chrome']).ensureMcpChrome, true);
});

test('ensureMcpChrome skips installation when the bridge is already available', () => {
  const calls = [];
  const messages = [];
  const result = cli.ensureMcpChrome({
    runCommand(command, args) {
      calls.push([command, ...args]);
      return { status: 0, stdout: 'mcp-chrome-bridge 1.0.31\n', stderr: '' };
    },
    log(message) {
      messages.push(message);
    }
  });

  assert.deepEqual(calls, [['mcp-chrome-bridge', '--version']]);
  assert.deepEqual(result, { installed: true, installedNow: false, version: 'mcp-chrome-bridge 1.0.31' });
  assert.match(messages.join('\n'), /已检测到 mcp-chrome-bridge/u);
});

test('ensureMcpChrome installs and registers a missing bridge', () => {
  const calls = [];
  const messages = [];
  let versionChecks = 0;
  const result = cli.ensureMcpChrome({
    runCommand(command, args) {
      calls.push([command, ...args]);
      if (command === 'mcp-chrome-bridge' && args[0] === '--version') {
        versionChecks += 1;
        if (versionChecks === 1) {
          return { status: null, stdout: '', stderr: '', error: new Error('command not found') };
        }
        return { status: 0, stdout: 'mcp-chrome-bridge 1.0.31\n', stderr: '' };
      }
      return { status: 0, stdout: '', stderr: '' };
    },
    log(message) {
      messages.push(message);
    }
  });

  assert.deepEqual(calls, [
    ['mcp-chrome-bridge', '--version'],
    ['npm', 'install', '--global', 'mcp-chrome-bridge'],
    ['mcp-chrome-bridge', 'register'],
    ['mcp-chrome-bridge', '--version']
  ]);
  assert.deepEqual(result, { installed: true, installedNow: true, version: 'mcp-chrome-bridge 1.0.31' });
  assert.match(messages.join('\n'), /未检测到.*正在安装/u);
});

test('ensureMcpChrome reports a failed bridge installation', () => {
  let callCount = 0;

  assert.throws(
    () => cli.ensureMcpChrome({
      runCommand() {
        callCount += 1;
        if (callCount === 1) {
          return { status: null, stdout: '', stderr: '', error: new Error('command not found') };
        }
        return { status: 1, stdout: '', stderr: 'EACCES: permission denied' };
      },
      log() {}
    }),
    /安装 mcp-chrome-bridge 失败.*EACCES/u
  );
});
