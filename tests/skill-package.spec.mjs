import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_FILES = [
  'package.json',
  'bin/dsh-recruitment.mjs',
  'docs/dsh-mcp-chrome-setup.md',
  'skills/recruitment/SKILL.md',
  'skills/recruitment/skillui/manifest.json',
  'skills/recruitment/views/index.html',
  'skills/recruitment/references/data-schema.md',
  'skills/recruitment/references/message-templates.md',
  'skills/recruitment/references/boss-zhipin-web-map.md',
  'skills/recruitment/references/zhilian-web-map.md',
  'skills/recruitment/references/qiancheng-web-map.md',
  'skills/recruitment/data-template/positions.example.json',
  'skills/recruitment/data-template/candidates.example.json',
  'skills/recruitment/data-template/passive-state.example.json',
  'skills/recruitment-active/SKILL.md',
  'skills/recruitment-passive/SKILL.md',
  'skills/recruitment-comm/SKILL.md',
];

const BROWSER_RESOURCES = [
  'skills/recruitment/SKILL.md',
  'skills/recruitment-active/SKILL.md',
  'skills/recruitment-passive/SKILL.md',
  'skills/recruitment-comm/SKILL.md',
  'skills/recruitment/references/boss-zhipin-web-map.md',
  'skills/recruitment/references/zhilian-web-map.md',
  'skills/recruitment/references/qiancheng-web-map.md'
];

function read(relativePath) {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

test('standard recruitment Skill pack contains its content and UI resources', () => {
  for (const relativePath of REQUIRED_FILES) {
    assert.equal(
      existsSync(resolve(ROOT, relativePath)),
      true,
      `missing required package file: ${relativePath}`
    );
  }
});

test('every migrated Skill has discoverable frontmatter', () => {
  for (const skillId of [
    'recruitment',
    'recruitment-active',
    'recruitment-passive',
    'recruitment-comm'
  ]) {
    const content = read(`skills/${skillId}/SKILL.md`);
    const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/u)?.[1] ?? '';

    assert.match(frontmatter, new RegExp(`^name:\\s*${skillId}\\s*$`, 'mu'));
    assert.match(frontmatter, /^description:\s*.+$/mu);
  }
});

test('subskills resolve shared references from the recruitment Skill bundle', () => {
  for (const skillId of ['recruitment-active', 'recruitment-passive', 'recruitment-comm']) {
    const content = read(`skills/${skillId}/SKILL.md`);
    assert.match(content, /\.\.\/recruitment\/references\//u, skillId);
  }
});

test('migrated resources do not retain Hermes or Next API paths', () => {
  const resourcePaths = [
    'skills/recruitment/SKILL.md',
    'skills/recruitment-active/SKILL.md',
    'skills/recruitment-passive/SKILL.md',
    'skills/recruitment-comm/SKILL.md',
    'skills/recruitment/references/data-schema.md',
    'skills/recruitment/references/message-templates.md',
    'skills/recruitment/references/boss-zhipin-web-map.md',
    'skills/recruitment/references/zhilian-web-map.md',
    'skills/recruitment/references/qiancheng-web-map.md',
    'skills/recruitment/views/index.html'
  ];

  for (const relativePath of resourcePaths) {
    const content = read(relativePath);
    assert.doesNotMatch(content, /\.claude[\\/]skills[\\/]recruitment/u, relativePath);
    assert.doesNotMatch(content, /\/api\/skill\/data\//u, relativePath);

    if (relativePath.endsWith('/SKILL.md')) {
      assert.match(content, /\.dsh[\\/]data[\\/]recruitment/u, relativePath);
    }

    if (relativePath === 'skills/recruitment/views/index.html') {
      assert.match(content, /\/skillui\/api\/data\//u, relativePath);
      assert.match(content, /\/skillui\/api\/resource\//u, relativePath);
    }
  }
});

test('interactive choices use the DSH text selection protocol', () => {
  const choiceSkills = [
    'skills/recruitment/SKILL.md',
    'skills/recruitment-active/SKILL.md',
    'skills/recruitment-comm/SKILL.md'
  ];

  for (const relativePath of choiceSkills) {
    const content = read(relativePath);
    assert.doesNotMatch(content, /^\[OPTIONS(?::[^\]]*)?\]\s*$/mu, relativePath);
    assert.doesNotMatch(content, /^\[\/OPTIONS\]\s*$/mu, relativePath);
    assert.match(content, /DSH.*选择协议/u, relativePath);
    assert.match(content, /序号.*标识/u, relativePath);
  }
});

test('active recruitment stages qualified candidates before screenshots and send confirmation', () => {
  const content = read('skills/recruitment-active/SKILL.md');
  const scoring = content.indexOf('### 3.2 评分');
  const staging = content.indexOf('### 3.2.1 候选人预登记（先同步 Skill UI）');
  const screenshots = content.indexOf('### 3.3 简历截图保存');
  const confirmation = content.indexOf('### 3.4.5 打招呼发送前确认');

  assert.ok(scoring >= 0, 'scoring section must exist');
  assert.ok(staging > scoring, 'candidate staging must follow scoring');
  assert.ok(screenshots > staging, 'screenshots must follow candidate staging');
  assert.ok(confirmation > screenshots, 'send confirmation must follow screenshots');

  const stagingSection = content.slice(staging, screenshots);
  assert.match(stagingSection, /仅对 `score\s*≥\s*5`/u);
  assert.match(stagingSection, /立即.*candidates\.json/u);
  assert.match(stagingSection, /status.*`new`/u);
  assert.match(stagingSection, /deepScreened.*`false`/u);
  assert.match(stagingSection, /resumeImages.*\[\]/u);
  assert.match(stagingSection, /conversation.*\[\]/u);
  assert.match(stagingSection, /candidateCount.*(?:\+1|增加\s*1)/u);
  assert.match(stagingSection, /每位候选人/u);

  const postConfirmation = content.slice(confirmation);
  assert.match(postConfirmation, /更新同一条候选人记录/u);
  assert.match(postConfirmation, /不再追加新的候选人记录/u);
});

test('candidate schema defines the staged record lifecycle used by active recruitment', () => {
  const content = read('skills/recruitment/references/data-schema.md');
  const lifecycle = content.indexOf('### 候选人落盘时机与阶段状态');

  assert.ok(lifecycle >= 0, 'candidate lifecycle section must exist');
  const section = content.slice(lifecycle, content.indexOf('### 候选人状态', lifecycle));
  assert.match(section, /评分.*≥\s*5/u);
  assert.match(section, /立即.*candidates\.json/u);
  assert.match(section, /status:\s*"new"/u);
  assert.match(section, /deepScreened:\s*false/u);
  assert.match(section, /resumeImages:\s*\[\]/u);
    assert.match(section, /发送.*确认/u);
  assert.match(section, /candidateCount/u);
});

test('package metadata stays a plain Skill pack without a DSH plugin manifest', () => {
  const packageJson = JSON.parse(read('package.json'));

  assert.equal(packageJson.name, 'dsh-recruitment');
  assert.equal('private' in packageJson, false);
  assert.deepEqual(packageJson.bin, {
    'dsh-recruitment': './bin/dsh-recruitment.mjs'
  });
  assert.ok(packageJson.files.includes('bin'));
  assert.ok(packageJson.files.includes('skills'));
  assert.equal('dsh' in packageJson, false);
  assert.equal(existsSync(resolve(ROOT, 'dsh.plugin.json')), false);
  assert.equal(existsSync(resolve(ROOT, 'cordis.patch.yml')), false);
});

test('recruitment UI manifest points to the shared Skill UI runtime', () => {
  const manifest = JSON.parse(read('skills/recruitment/skillui/manifest.json'));

  assert.equal(manifest.skillId, 'recruitment');
  assert.equal(manifest.entry, 'views/index.html');
  assert.equal(manifest.state.mode, 'workspace-json');
  assert.equal(manifest.state.root, '.dsh/data/recruitment');
  assert.equal(manifest.state.files.positions, 'positions.json');
  assert.deepEqual(manifest.resources.allow, ['resumes/**']);
  assert.ok(Array.isArray(manifest.commands));
  assert.ok(manifest.commands.includes('position.pause'));
  assert.ok(manifest.commands.includes('candidate.markHandled'));
});

test('recruitment entry Skill explicitly activates the shared Skill UI', () => {
  const skill = read('skills/recruitment/SKILL.md');

  assert.match(skill, /skillui_open/u);
  assert.match(skill, /"skillId":\s*"recruitment"/u);
  assert.match(skill, /不要调用 `dsh plugin`/u);
});

test('README documents npx skills as the recruitment installation path', () => {
  const readme = read('README.md');

  assert.match(readme, /npx skills add jaikensai888\/dsh-recruitment --all -g -y/u);
  assert.match(readme, /npx dsh-recruitment setup/u);
  assert.match(readme, /cordis\.patch\.yml/u);
  assert.doesNotMatch(readme, /dsh plugin --profile web add jaikensai888\/dsh-recruitment/u);
});

test('browser instructions use the DSH-qualified Hangwin MCP tool namespace', () => {
  for (const relativePath of BROWSER_RESOURCES) {
    const content = read(relativePath);

    assert.doesNotMatch(content, /mcp_chrome/u, relativePath);
    assert.match(content, /mcp__chrome__/u, relativePath);
  }
});

test('browser workflows use explicit platform-to-web-map paths', () => {
  const workflowSkills = [
    'skills/recruitment/SKILL.md',
    'skills/recruitment-active/SKILL.md',
    'skills/recruitment-passive/SKILL.md',
    'skills/recruitment-comm/SKILL.md'
  ];
  const webMapFiles = [
    'boss-zhipin-web-map.md',
    'zhilian-web-map.md',
    'qiancheng-web-map.md'
  ];

  for (const relativePath of workflowSkills) {
    const content = read(relativePath);

    assert.doesNotMatch(
      content,
      /references\/\{platform\}-web-map\.md/u,
      `${relativePath} must not leave platform path resolution to string interpolation`
    );

    for (const webMapFile of webMapFiles) {
      assert.match(content, new RegExp(webMapFile), `${relativePath}: ${webMapFile}`);
    }
  }
});

test('documents the Hangwin mcp-chrome connection for the DSH Desktop profile', () => {
  const readme = read('README.md');
  const setupGuide = read('docs/dsh-mcp-chrome-setup.md');

  assert.match(readme, /dsh-mcp-chrome-setup\.md/u);
  assert.match(setupGuide, /@deepseek-ai\/dsh-mcp-client/u);
  assert.match(setupGuide, /transport:\s*streamable-http/u);
  assert.match(setupGuide, /http:\/\/127\.0\.0\.1:12306\/mcp/u);
  assert.match(setupGuide, /profiles\/desktop\/cordis\.patch\.yml/u);
  assert.match(setupGuide, /dsh plugin --profile desktop add/u);
  assert.match(setupGuide, /dsh --profile desktop --dump-config/u);
  assert.match(setupGuide, /--profile web/u);
  assert.match(setupGuide, /mcp__chrome__chrome_navigate/u);
});

test('runtime recruitment data is not included in the distributable tree', () => {
  assert.equal(existsSync(resolve(ROOT, 'data')), false);
  assert.equal(existsSync(resolve(ROOT, 'resumes')), false);
});
