#!/usr/bin/env node

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_PROFILE = 'desktop';
export const MANAGED_ID = 'mcp-chrome-hangwin';
export const MCP_CHROME_BRIDGE = 'mcp-chrome-bridge';

const MANAGED_ENTRY_LINES = [
  '- insert:',
  `    - id: ${MANAGED_ID}`,
  "      name: '@deepseek-ai/dsh-mcp-client'",
  '      config:',
  '        serverName: chrome',
  '        transport: streamable-http',
  '        url: http://127.0.0.1:12306/mcp',
  '        toolCallTimeoutMs: 120000',
  '        failOnStartupError: false'
];

function assertProfileName(profile) {
  if (!/^[A-Za-z0-9_-]+$/u.test(profile)) {
    throw new Error(`无效的 Profile 名称: ${profile}`);
  }
}

function nextOptionValue(argv, index, option) {
  const value = argv[index + 1];
  if (!value || value.startsWith('-')) {
    throw new Error(`${option} 后需要提供值`);
  }
  return value;
}

function runCommandSync(command, args, options = {}) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    ...options
  });
}

function commandSucceeded(result) {
  return result?.status === 0 && !result?.error;
}

function commandOutput(result) {
  return [result?.stdout, result?.stderr]
    .filter((value) => typeof value === 'string' && value.trim())
    .join('\n')
    .trim();
}

function commandFailure(result, fallback) {
  return commandOutput(result) || result?.error?.message || fallback;
}

function commandVersion(result) {
  return commandOutput(result).split(/\r?\n/u).find(Boolean) || '版本未知';
}

export function ensureMcpChrome({ runCommand = runCommandSync, log = console.log } = {}) {
  const check = runCommand(MCP_CHROME_BRIDGE, ['--version'], { stdio: 'pipe' });

  if (commandSucceeded(check)) {
    const version = commandVersion(check);
    log(`已检测到 ${MCP_CHROME_BRIDGE}: ${version}`);
    return { installed: true, installedNow: false, version };
  }

  log(`未检测到 ${MCP_CHROME_BRIDGE}，正在安装...`);
  const install = runCommand('npm', ['install', '--global', MCP_CHROME_BRIDGE], { stdio: 'inherit' });
  if (!commandSucceeded(install)) {
    throw new Error(`安装 ${MCP_CHROME_BRIDGE} 失败: ${commandFailure(install, 'npm install 返回非零状态')}`);
  }

  const register = runCommand(MCP_CHROME_BRIDGE, ['register'], { stdio: 'inherit' });
  if (!commandSucceeded(register)) {
    throw new Error(`注册 ${MCP_CHROME_BRIDGE} 失败: ${commandFailure(register, 'register 返回非零状态')}`);
  }

  const verify = runCommand(MCP_CHROME_BRIDGE, ['--version'], { stdio: 'pipe' });
  if (!commandSucceeded(verify)) {
    throw new Error(`安装 ${MCP_CHROME_BRIDGE} 后仍无法执行版本检查: ${commandFailure(verify, '命令不可用')}`);
  }

  const version = commandVersion(verify);
  log(`已安装并注册 ${MCP_CHROME_BRIDGE}: ${version}`);
  return { installed: true, installedNow: true, version };
}

export function parseArgs(argv) {
  let command = null;
  let profile = DEFAULT_PROFILE;
  let dshHome = process.env.DSH_HOME || join(homedir(), '.dsh');
  let ensureMcpChromeFlag = false;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }

    if (arg === 'setup') {
      if (command) {
        throw new Error(`只能指定一个命令，已收到: ${command} 和 ${arg}`);
      }
      command = arg;
      continue;
    }

    if (arg === '--profile') {
      profile = nextOptionValue(argv, index, arg);
      assertProfileName(profile);
      index += 1;
      continue;
    }

    if (arg === '--dsh-home') {
      dshHome = nextOptionValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--ensure-mcp-chrome') {
      ensureMcpChromeFlag = true;
      continue;
    }

    throw new Error(`未知参数: ${arg}`);
  }

  if (!command && !help) {
    throw new Error('请指定命令，例如: dsh-recruitment setup');
  }

  return {
    command,
    profile,
    dshHome: resolve(dshHome),
    ensureMcpChrome: ensureMcpChromeFlag,
    help
  };
}

export function resolveConfigPath({ dshHome, profile = DEFAULT_PROFILE }) {
  assertProfileName(profile);
  return join(resolve(dshHome), 'profiles', profile, 'cordis.patch.yml');
}

function hasOnlyCommentsAndEmptyArray(content) {
  const meaningful = content
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .join('\n')
    .trim();

  return meaningful === '' || meaningful === '[]';
}

function isManagedIdLine(line) {
  return new RegExp(`\\bid:\\s*['"]?${MANAGED_ID}['"]?\\s*$`, 'u').test(line.trim());
}

function replaceOrAppendEntry(content, newline) {
  const hadTrailingNewline = content.endsWith('\n');
  const lines = content.replace(/\n$/u, '').split('\n');
  const entryLines = MANAGED_ENTRY_LINES;

  if (hasOnlyCommentsAndEmptyArray(content)) {
    const comments = lines.filter((line) => line.trim().startsWith('#'));
    return [...comments, ...entryLines].join(newline) + newline;
  }

  const topLevelStarts = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (/^-\s/u.test(lines[index])) {
      topLevelStarts.push(index);
    }
  }

  for (let index = 0; index < topLevelStarts.length; index += 1) {
    const start = topLevelStarts[index];
    const end = topLevelStarts[index + 1] ?? lines.length;
    if (lines.slice(start, end).some(isManagedIdLine)) {
      const nextLines = [...lines.slice(0, start), ...entryLines, ...lines.slice(end)];
      return nextLines.join(newline) + (hadTrailingNewline ? newline : '');
    }
  }

  const nextLines = [...lines, ...entryLines];
  return nextLines.join(newline) + newline;
}

export function ensureMcpConfig(filePath) {
  const parent = dirname(filePath);
  mkdirSync(parent, { recursive: true });

  if (!existsSync(filePath)) {
    writeFileSync(filePath, `${MANAGED_ENTRY_LINES.join('\n')}\n`, 'utf8');
    return { changed: true, backupPath: null };
  }

  const oldContent = readFileSync(filePath, 'utf8');
  const newline = oldContent.includes('\r\n') ? '\r\n' : '\n';
  const normalized = oldContent.replace(/\r\n/gu, '\n');
  const nextContent = replaceOrAppendEntry(normalized, newline);

  if (nextContent === oldContent) {
    return { changed: false, backupPath: null };
  }

  const backupPath = `${filePath}.bak`;
  copyFileSync(filePath, backupPath);
  writeFileSync(filePath, nextContent, 'utf8');
  return { changed: true, backupPath };
}

function printHelp() {
  console.log(`用法:
  dsh-recruitment setup [--profile <name>] [--dsh-home <path>] [--ensure-mcp-chrome]

作用:
  配置 DSH Profile 使用 hangwin/mcp-chrome Bridge。
  --ensure-mcp-chrome 会在缺少 bridge 时执行 npm 全局安装并注册 Native Messaging。

默认值:
  Profile: desktop
  DSH Home: $DSH_HOME 或 ~/.dsh`);
}

export function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);

  if (options.help) {
    printHelp();
    return;
  }

  if (options.command !== 'setup') {
    throw new Error(`不支持的命令: ${options.command}`);
  }

  if (options.ensureMcpChrome) {
    const bridge = ensureMcpChrome();
    if (bridge.installedNow) {
      console.log('请继续在 Chrome 中加载 mcp-chrome 扩展，并点击 Connect。');
    }
  }

  const configPath = resolveConfigPath(options);
  const result = ensureMcpConfig(configPath);

  if (result.changed) {
    console.log(`已配置 DSH ${options.profile} Profile: ${configPath}`);
    if (result.backupPath) {
      console.log(`原配置已备份到: ${result.backupPath}`);
    }
  } else {
    console.log(`配置已存在，无需修改: ${configPath}`);
  }
}

const isMain = process.argv[1]
  && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    main();
  } catch (error) {
    console.error(`配置失败: ${error.message}`);
    process.exitCode = 1;
  }
}
