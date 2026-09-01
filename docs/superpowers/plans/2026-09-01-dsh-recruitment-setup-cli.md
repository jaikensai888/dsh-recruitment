# dsh-recruitment Setup CLI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the recruitment Skill pack as `dsh-recruitment` and provide `npx dsh-recruitment setup` for configuring the DSH Desktop Chrome MCP connection.

**Architecture:** Keep the recruitment content as a normal Skill pack and add a small Node.js CLI beside it. The CLI manages only the DSH Profile patch at `~/.dsh/profiles/<profile>/cordis.patch.yml`; it does not install Skills, start Chrome, or register a DSH Plugin. Configuration writes are idempotent, preserve unrelated top-level patch entries, and create a `.bak` file before changing an existing file.

**Tech Stack:** Node.js ESM, Node built-in `fs`, `path`, `os`, and `node:test`; no runtime dependency for the simple top-level YAML patch operation.

**Spec:** Approved design in the conversation on 2026-09-01.

## Global Constraints

- The public npm package name is exactly `dsh-recruitment`.
- `setup` defaults to the DSH Desktop `desktop` Profile.
- The managed MCP entry uses `@deepseek-ai/dsh-mcp-client`, `serverName: chrome`, `transport: streamable-http`, and `http://127.0.0.1:12306/mcp`.
- Running setup twice must not duplicate the managed MCP entry.
- Existing unrelated Profile patch entries must remain intact.
- `npx skills add` remains the Skill installation command; the CLI only configures DSH.
- The repository remains without a root `dsh.plugin.json` or root `cordis.patch.yml`.

---

### Task 1: Add the CLI behavior tests

**Files:**
- Create: `tests/dsh-recruitment-cli.spec.mjs`
- Modify: `package.json` test script only after the test file exists

**Interfaces:**
- The tests execute `bin/dsh-recruitment.mjs` as a child process with a temporary `--dsh-home` directory.
- The CLI accepts `setup`, `--profile <name>`, and `--dsh-home <path>`.

- [ ] **Step 1: Write the failing tests**

Cover these observable behaviors:

```js
test('setup creates the desktop MCP patch in a custom DSH home', () => {
  // spawn the CLI with setup --dsh-home <temp>
  // assert exit status 0, desktop/cordis.patch.yml exists,
  // and the file contains the expected package, namespace, transport, and URL.
});

test('setup preserves unrelated entries and replaces an existing Chrome entry', () => {
  // seed desktop/cordis.patch.yml with an unrelated insert and an old
  // mcp-chrome-hangwin entry, run setup, and assert the unrelated entry is
  // still present while exactly one canonical Chrome entry remains.
});

test('setup backs up a changed file and is idempotent afterward', () => {
  // seed a wrong config, run setup, assert .bak contains the old content;
  // run setup again and assert the config and backup are unchanged.
});

test('setup supports a non-default profile', () => {
  // run setup --profile web and assert only profiles/web/cordis.patch.yml
  // is created.
});
```

- [ ] **Step 2: Run the CLI test file to verify RED**

Run:

```powershell
node --test tests/dsh-recruitment-cli.spec.mjs
```

Expected: FAIL because `bin/dsh-recruitment.mjs` does not exist yet.

---

### Task 2: Implement the minimal setup CLI

**Files:**
- Create: `bin/dsh-recruitment.mjs`
- Modify: `package.json`

**Interfaces:**
- `parseArgs(argv)` returns `{ command, profile, dshHome, help }` and rejects unknown or missing option values.
- `resolveConfigPath({ dshHome, profile })` returns `<dshHome>/profiles/<profile>/cordis.patch.yml`.
- `ensureMcpConfig(filePath)` returns `{ changed, backupPath }` and writes the canonical managed entry.
- `main(argv)` handles `setup`, `--help`, and non-zero errors.

- [ ] **Step 1: Add the package executable metadata**

Change `package.json` to:

```json
{
  "name": "dsh-recruitment",
  "version": "0.2.0",
  "bin": {
    "dsh-recruitment": "./bin/dsh-recruitment.mjs"
  },
  "files": ["bin", "skills", "docs/dsh-mcp-chrome-setup.md", "docs/architecture.md", "docs/recruitment-runtime-flow.md", "README.md"]
}
```

Remove `private: true`; retain the existing ESM and Node 20 requirements.

- [ ] **Step 2: Implement argument parsing and path resolution**

Use `process.env.DSH_HOME` when present, otherwise `os.homedir()/.dsh`. Default `profile` to `desktop`. Accept `--profile <name>`, `--dsh-home <path>`, and `--help`. Validate profile names with `/^[A-Za-z0-9_-]+$/`.

- [ ] **Step 3: Implement safe, idempotent YAML patch writing**

Use the top-level list structure already used by DSH:

```yaml
- insert:
    - id: mcp-chrome-hangwin
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: chrome
        transport: streamable-http
        url: http://127.0.0.1:12306/mcp
        toolCallTimeoutMs: 120000
        failOnStartupError: false
```

Create parent directories when absent. For an empty file or `[]`, write the managed entry. For an existing top-level list, replace the entry beginning at the top-level list item containing `id: mcp-chrome-hangwin`, or append the managed entry when no such item exists. Preserve unrelated entries and the existing newline style. If content changes, copy the old file to `<file>.bak` before writing; do not create or overwrite the backup when the file is already canonical.

- [ ] **Step 4: Run the focused CLI tests to verify GREEN**

Run:

```powershell
node --test tests/dsh-recruitment-cli.spec.mjs
```

Expected: all CLI tests pass.

---

### Task 3: Update existing package contract tests and documentation

**Files:**
- Modify: `tests/skill-package.spec.mjs`
- Modify: `README.md`
- Modify: `docs/dsh-mcp-chrome-setup.md`

**Interfaces:**
- Existing Skill package checks continue to enforce a plain Skill pack with no DSH Plugin manifest.
- README documents both the recommended CLI flow and the manual Profile patch.

- [ ] **Step 1: Extend tests for the public package contract**

Assert that `package.json` has name `dsh-recruitment`, a `dsh-recruitment` bin entry, includes `bin` in published files, and still has no root `dsh.plugin.json` or `cordis.patch.yml`. Update MCP documentation assertions to use `desktop` as the default Profile while retaining `web` as an optional profile override.

- [ ] **Step 2: Update README installation instructions**

Document:

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
npx dsh-recruitment setup
```

Explain that the npm CLI must be published before `npx dsh-recruitment setup` can resolve it, and that the two commands have separate responsibilities. Add a manual configuration section with the exact `desktop/cordis.patch.yml` content, Chrome Bridge check, restart requirement, and expected `mcp__chrome__*` tool names.

- [ ] **Step 3: Align the detailed MCP guide**

Make DSH Desktop `desktop` the default path and command in `docs/dsh-mcp-chrome-setup.md`. Keep `--profile web` documented as an alternative, and link back to the CLI setup command.

- [ ] **Step 4: Run the full test suite**

Run:

```powershell
npm test
```

Expected: all existing package tests and all CLI tests pass with zero failures.

---

### Task 4: Verify, commit, publish the Git commit, and report npm publication separately

**Files:**
- No additional source files

- [ ] **Step 1: Inspect the final diff and package contents**

Run:

```powershell
git -c core.whitespace=cr-at-eol diff --check
npm pack --dry-run
```

Confirm that `bin/dsh-recruitment.mjs`, `skills/**`, the required docs, and `README.md` are included, while runtime data and the two pre-existing draft documents are excluded.

- [ ] **Step 2: Run the full test suite again before integration**

Run `npm test` and require an exit code of 0.

- [ ] **Step 3: Commit only the intended files**

```powershell
git add package.json bin/dsh-recruitment.mjs tests/dsh-recruitment-cli.spec.mjs tests/skill-package.spec.mjs README.md docs/dsh-mcp-chrome-setup.md docs/superpowers/plans/2026-09-01-dsh-recruitment-setup-cli.md
git commit -m "feat: add dsh-recruitment setup CLI"
```

- [ ] **Step 4: Push the main branch**

```powershell
git push origin main
```

- [ ] **Step 5: Verify the remote commit**

```powershell
git status --short --branch
git ls-remote origin refs/heads/main
```

Report that npm publication remains a separate explicit operation; do not run `npm publish` as part of this GitHub push unless separately authorized.
