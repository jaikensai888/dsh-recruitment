import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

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
