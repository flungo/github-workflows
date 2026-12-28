// Keep a repository's workflows from staying switched off by GitHub's
// inactivity rule: in a public repository, a workflow with a `schedule`
// trigger is disabled — every trigger in its file, not only the schedule —
// once the repository has gone 60 days without activity. Its state then reads
// `disabled_inactivity`, and nothing in the file runs again until someone
// enables it.
//
// For every workflow file under .github/workflows/ this calls the enable
// endpoint when its state is:
//
//   disabled_inactivity — the cure. GitHub switched it off; nobody chose that.
//   active              — the prevention. Enabling a workflow before the
//                         deadline is reported to restart the 60-day count,
//                         which keeps the scheduled caller that runs this job
//                         alive along with everything else. GitHub does not
//                         document that, so the cure on a pull request or push
//                         is what the design rests on (ADR-020).
//
// It never touches `disabled_manually` (someone chose that), `disabled_fork`,
// or anything outside .github/workflows/ (GitHub's own dynamic workflows, such
// as Dependabot's, are not files a repository owns).
//
// Inputs arrive in the environment (action.yml maps them); the `github` client
// and `core` come from github-script. Exported as a module so
// test_keepalive.js can drive every path against a fake client.

const ENABLE = new Set(['active', 'disabled_inactivity']);

function owned(workflow) {
  return /^\.github\/workflows\/[^/]+\.ya?ml$/.test(workflow.path || '');
}

module.exports = async function keepalive({ github, core, context }) {
  const { owner, repo } = context.repo;
  const dryRun = (process.env.DRY_RUN || 'false') === 'true';

  const workflows = await github.paginate(github.rest.actions.listRepoWorkflows, {
    owner, repo, per_page: 100,
  });

  const targets = workflows.filter((w) => owned(w) && ENABLE.has(w.state));
  const revived = [];
  const refreshed = [];
  const failed = [];

  for (const w of targets) {
    const wasOff = w.state === 'disabled_inactivity';
    if (dryRun) {
      core.info(`would enable ${w.path} (${w.state})`);
    } else {
      try {
        await github.rest.actions.enableWorkflow({ owner, repo, workflow_id: w.id });
      } catch (error) {
        failed.push({ workflow: w, error });
        continue;
      }
    }
    (wasOff ? revived : refreshed).push(w.path);
    if (wasOff) core.notice(`${dryRun ? 'Would switch' : 'Switched'} ${w.path} back on: GitHub had disabled it for inactivity.`);
  }

  const lostRevivals = failed.filter((f) => f.workflow.state === 'disabled_inactivity');
  const denied = failed.some((f) => f.error && f.error.status === 403);
  const remedy = denied
    ? ' The token was refused: grant `actions: write` on the job that calls flungo-workflows.yml.'
    : '';
  for (const f of failed) {
    const line = `Could not enable ${f.workflow.path}: ${f.error && f.error.message}`;
    if (f.workflow.state === 'disabled_inactivity') core.error(line);
    else core.warning(line);
  }

  core.setOutput('revived', revived.join('\n'));
  core.setOutput('refreshed', refreshed.join('\n'));
  core.setOutput('candidates', String(targets.length));

  if (lostRevivals.length > 0) {
    throw new Error(`workflow-keepalive: ${lostRevivals.length} workflow(s) GitHub disabled for inactivity are still off.${remedy}`);
  }
  if (failed.length > 0) {
    core.warning(`workflow-keepalive: ${failed.length} active workflow(s) could not be refreshed, so their 60-day count was not restarted.${remedy}`);
  }
  core.info(`workflow-keepalive: ${revived.length} switched back on, ${refreshed.length} refreshed${dryRun ? ' (dry run)' : ''}.`);
};
