// Unit tests for keepalive.js, run by test.sh (and so by this action's job in
// action-tests.yml). They drive the action against a fake GitHub client,
// because every real path calls the enable endpoint on the repository the test
// runs in. The fake's `paginate` walks pages the way octokit does — until a
// short page comes back — so the >100-workflows case is a real assertion.
'use strict';

const assert = require('node:assert/strict');
const keepalive = require('./keepalive.js');

const context = { repo: { owner: 'flungo', repo: 'consumer' } };

function fakeCore() {
  const outputs = {};
  const log = { info: [], notice: [], warning: [], error: [] };
  return {
    outputs,
    log,
    setOutput: (name, value) => { outputs[name] = value; },
    info: (m) => log.info.push(m),
    notice: (m) => log.notice.push(m),
    warning: (m) => log.warning.push(m),
    error: (m) => log.error.push(m),
  };
}

function fakeGithub(workflows, { refuse = false } = {}) {
  const enabled = [];
  const listRepoWorkflows = async ({ per_page: perPage = 30, page = 1 }) => ({
    data: { workflows: workflows.slice((page - 1) * perPage, page * perPage) },
  });
  return {
    enabled,
    rest: {
      actions: {
        listRepoWorkflows,
        enableWorkflow: async ({ workflow_id: id }) => {
          if (refuse) {
            const error = new Error('Resource not accessible by integration');
            error.status = 403;
            throw error;
          }
          enabled.push(id);
        },
      },
    },
    // Octokit's paginate unwraps `workflows` from the list response.
    paginate: async (fn, params) => {
      const all = [];
      for (let page = 1; ; page += 1) {
        const { data } = await fn({ ...params, page });
        all.push(...data.workflows);
        if (data.workflows.length < (params.per_page || 30)) return all;
      }
    },
  };
}

const wf = (id, state, path = `.github/workflows/w${id}.yml`) => ({ id, state, path });

async function run(workflows, opts = {}, env = {}) {
  const saved = { ...process.env };
  Object.assign(process.env, { DRY_RUN: 'false' }, env);
  const github = fakeGithub(workflows, opts);
  const core = fakeCore();
  let error;
  try {
    await keepalive({ github, core, context });
  } catch (e) {
    error = e;
  } finally {
    process.env = saved;
  }
  return { github, core, error };
}

const tests = {
  async 'enables active and inactivity-disabled workflows only'() {
    const { github, core, error } = await run([
      wf(1, 'active'),
      wf(2, 'disabled_inactivity'),
      wf(3, 'disabled_manually'),
      wf(4, 'disabled_fork'),
      wf(5, 'deleted'),
    ]);
    assert.equal(error, undefined);
    assert.deepEqual(github.enabled, [1, 2]);
    assert.equal(core.outputs.revived, '.github/workflows/w2.yml');
    assert.equal(core.outputs.refreshed, '.github/workflows/w1.yml');
    assert.equal(core.outputs.candidates, '2');
    assert.equal(core.log.notice.length, 1);
  },

  async 'leaves workflows outside .github/workflows alone'() {
    const { github } = await run([
      wf(1, 'active', 'dynamic/dependabot/dependabot-updates'),
      wf(2, 'disabled_inactivity', '.github/workflows/nested/x.yml'),
      wf(3, 'active', '.github/workflows/ok.yaml'),
    ]);
    assert.deepEqual(github.enabled, [3]);
  },

  async 'walks every page'() {
    const many = Array.from({ length: 130 }, (_, i) => wf(i + 1, 'active'));
    const { github } = await run(many);
    assert.equal(github.enabled.length, 130);
  },

  async 'dry run enables nothing but reports the same split'() {
    const { github, core, error } = await run(
      [wf(1, 'active'), wf(2, 'disabled_inactivity')], {}, { DRY_RUN: 'true' });
    assert.equal(error, undefined);
    assert.deepEqual(github.enabled, []);
    assert.equal(core.outputs.revived, '.github/workflows/w2.yml');
    assert.equal(core.outputs.refreshed, '.github/workflows/w1.yml');
  },

  async 'a refused refresh only warns, naming the missing permission'() {
    const { core, error } = await run([wf(1, 'active')], { refuse: true });
    assert.equal(error, undefined);
    assert.ok(core.log.warning.some((m) => m.includes('actions: write')));
    assert.equal(core.log.error.length, 0);
  },

  async 'a refused revival fails, naming the missing permission'() {
    const { core, error } = await run(
      [wf(1, 'active'), wf(2, 'disabled_inactivity')], { refuse: true });
    assert.ok(error);
    assert.match(error.message, /still off/);
    assert.match(error.message, /actions: write/);
    assert.equal(core.log.error.length, 1);
  },

  async 'nothing in scope is a quiet success'() {
    const { github, core, error } = await run([wf(1, 'disabled_manually')]);
    assert.equal(error, undefined);
    assert.deepEqual(github.enabled, []);
    assert.equal(core.outputs.candidates, '0');
  },
};

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try {
      await fn();
      console.log(`ok - ${name}`);
    } catch (e) {
      failed += 1;
      console.log(`not ok - ${name}\n${e.stack}`);
    }
  }
  if (failed) process.exit(1);
})();
