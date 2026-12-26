# Lab 3 — The first OpenSpec change (Mada API)


## Goal

In 70 minutes your pair writes the agent’s instructions file and then goes through one full OpenSpec loop on the project you started in Lab 2: you give the agent the project’s context and rules, it proposes one small change, you review it, it builds it, you check it and archive it. At the end you have the project’s first spec, an API driver, and the release-gate tests that come from the spec.

| Step | What you do | Time |
| --- | --- | --- |
| W. Instructions file | `/init`, add the team conventions, commit | 10 min |
| 0. Check | Check that the OpenSpec skills work in Copilot Chat | 1 min |
| 1. Context | Short brainstorm with the agent, at most 5 questions. The answers go under `context:` in `openspec/config.yaml` | 10 min |
| 2. Rules | Paste the team’s `rules:` into `config.yaml` | 2 min |
| 3. Propose | The agent writes the change `release-gate-api` | 5 min |
| 4. Review | Read the change with six questions and fix it | 10 min |
| 5. Apply | The agent builds the tasks and runs the tests. You watch, and answer if it pauses | 15 min |
| 6. Verify | Run the gate yourself, run the whole suite, open Allure, compare with the no-context run | 10 min |
| 7. Archive | The change becomes `openspec/specs/` | 2 min |

The change is the **release gate through the REST API**: incident intake, dispatch and resolve, with their refusals. API only, because it is fast and stable. The API driver it builds is what Lab 4 uses to set up its UI tests, and Lab 4’s UI scenarios go into the spec you write today.

> [!NOTE]
> **Basic** is required. Do **Advanced** and **Challenge** if you have time.

## Before you start

1. Continue in your repo from Lab 2: the UI test and the page objects stay as they are. If you did not finish Lab 2, switch to the ready branch, which has its end state:

```powershell
git switch -c lab3 origin/lab3-start
```

2. Mada is running: `cd ..\mada` then `docker compose up`. Check http://localhost:3001/api/ambulances in the browser.
3. The project’s environment is up to date and pytest runs: `uv sync`, then `uv run pytest --version`.
4. The OpenSpec CLI is installed: `openspec --version`. The skills call it.
5. Keep a `notes.md` outside the repo for times and review findings.

Write down the start time of each step in `notes.md`. We use the times to tune the lab.

## Basic — one full loop

**Step W — The instructions file (warm-up).** The agent reads this file in every session. It is how the team’s conventions reach it without repeating them in every prompt. In Copilot Chat:

```text
/init
```

Copilot reads the repo and writes `.github/copilot-instructions.md`. It can describe what is in the repo, but not the team’s decisions. Add them yourself, in your own words:

```markdown
## Team conventions

- Every test starts from a clean Mada: an autouse fixture in tests/conftest.py calls POST /api/qa/reset.
- HTTP only through Playwright's APIRequestContext. No requests, no httpx.
- UI tests go through the page objects in pages/, as the page-objects skill describes.
- One allure.step per call to Mada in the drivers, named for what it does.
- Wait for a state, never for a fixed time. Polling goes through one wait_until helper with a deadline.
- Statuses, endpoints and fields come from ..\mada, never from guesses.
- Runs are serial: reset and fault injection change shared state.
- Run everything through uv: uv run pytest, uv add for a new package.
```

Remove anything `/init` wrote about the course or the labs: the agent should read about the project, not the course. Commit:

```powershell
git add .github/copilot-instructions.md
git commit -m "Instructions file with team conventions"
```

**Step 0 — Check OpenSpec.** The OpenSpec skills are already in the repo, in `.github/skills/openspec-*`, next to the page-objects skill, and `openspec/config.yaml` holds only its template. In Copilot Chat, type `/openspec` and check that `/openspec-explore`, `/openspec-propose`, `/openspec-apply-change` and `/openspec-archive-change` appear. If they don’t, restart VS Code.

**Step 1 — Context.** In Copilot Chat (agent mode):

```text
/openspec-explore I'm a tester on the team that automates Mada. Ask me at most 5 questions,
one at a time, to define: who uses the test results, what blocks a release, and what is out
of scope. Then write the answers as short lines under context: in openspec/config.yaml.
```

Answer briefly, as your team would. Then open `config.yaml` and check: short lines, only things the agent cannot learn from the code, nothing repeated from your instructions file.

**Step 2 — Rules.** Paste the team’s rules at the end of `openspec/config.yaml`, exactly as they are:

```yaml
rules:
  proposal:
    - Keep proposals under 400 words and state what is out of scope
  specs:
    - At most 5 requirements per change
    - Never assert exact values that Mada randomizes
    - Name a capability after the Mada behavior it checks (incident-lifecycle, fleet, reports, live-map), never after a test layer (api, ui, map) or a release tier (smoke, gate)
    - The suite's own behavior (isolation, reporting) goes in capabilities named suite-<topic>
    - One requirement covers every layer; the scenario says the layer ("through the API", "in the dashboard")
  tasks:
    - Every task ends with a command that verifies it
```

Each rule exists because something went wrong without it. Without them, the same propose gave 23 requirements and 5,100 words, and no tasks to apply.

**Naming capabilities.** In an application, capabilities are the features. In a test project it is less obvious, and the easy names are wrong:

| Kind | Examples | Where it goes |
| --- | --- | --- |
| What Mada does | `incident-lifecycle`, `fleet`, `reports`, `live-map` | A capability |
| What the suite itself guarantees | `suite-isolation`, `suite-reporting` | A capability, prefixed `suite-` |
| A test layer | API, UI, map | The scenario’s wording |
| A release tier | smoke, release gate, regression | The pytest marker and `context:` |

A good name still makes sense in two years, when the suite has UI, map and fault-injection checks too. Split a capability when it grows past 10–15 requirements or gets different owners, never by layer.

|  | Instructions file | `config.yaml` |
| --- | --- | --- |
| Read | In every session, for any task | Only when OpenSpec runs: `context` in every stage, `rules` when it writes that file |
| Shapes | The code | The plan |
| Example | HTTP only through `APIRequestContext` | At most 5 requirements per change |

A fact lives in one of them, never in both. Commit:

```powershell
git add openspec
git commit -m "OpenSpec: context and rules"
```

**Step 3 — Propose.**

```text
/openspec-propose release-gate-api: the release gate through the REST API only. Incident
intake, dispatch, resolve, and their refusals (missing field, ambulance in maintenance,
resolving twice). The API calls go in a driver under drivers/api/, so UI tests can use it
for setup later. Do not change pages/ or tests/ui/. Follow the rules in
openspec/config.yaml.
```

The agent creates `openspec/changes/release-gate-api/` with `proposal.md`, `design.md`, `tasks.md` and `specs/.../spec.md`. Do not fix anything yet.

**Step 4 — Review.** Read the change and answer six questions in `notes.md`:

1. **Is it too big?** Count requirements and tasks. Did the rules hold?
2. **Does it assert values Mada randomizes?** ids, `jobId`, timestamps, positions, fuel.
3. **What does it assume?** Timing, shared state, the simulator. Hint: what does `POST /api/qa/reset` not reset?
4. **Does it call anything Mada does not have?** Check each endpoint against `..\mada`.
5. **Can you picture the test for every scenario?** If not, the scenario is too vague.
6. **Is the capability named after what Mada does?** Look at the folder under `specs/`. Would the UI checks of Lab 4 fit in it?

Also check that every task traces to a requirement. Fix what you find, in the files or with:

```text
Update the OpenSpec change release-gate-api: <your fixes>. Change only its files.
```

Commit the reviewed change before you apply it.

**Step 5 — Apply.**

```text
/openspec-apply-change release-gate-api
```

The agent works through `tasks.md`, one task at a time, and runs each task’s verify command. It does not wait for you between tasks. Watch it work, and stop it if it edits anything in `..\mada`, changes `pages/` or `tests/ui/`, adds a dependency, or writes code that no task asks for.

**If the agent pauses with a design problem, that is the loop working.** Read its evidence before you agree to a fix. A good fix changes `design.md` and `tasks.md` first, then the code. A fix that only raises a timeout or adds a retry hides the problem: redirect it.

**Step 6 — Verify.** Run the gate yourself, twice, and then the whole suite once, so you know the Lab 2 UI test still passes:

```powershell
uv run pytest -m smoke
uv run pytest -m smoke
uv run pytest
allure generate --clean allure-results
allure open
```

In the report, check that every call to Mada shows as a named step.

Then fill in the table. The first column is the dry run of the same task with no instructions file and no spec (slide “Same task, two agents”):

| Check | No context (dry run) | Lab 3 (from the spec) |
| --- | --- | --- |
| Tests pass, twice in a row |  |  |
| Reset in an autouse fixture in `tests/conftest.py` |  |  |
| HTTP only through `APIRequestContext` |  |  |
| One `allure.step` per call, named for the action |  |  |
| Statuses and endpoints exist in Mada |  |  |
| AMB-103 in maintenance is checked |  |  |
| Every test traces to a requirement |  |  |

**Step 7 — Archive.**

```text
/openspec-archive-change release-gate-api
```

Check that `openspec/specs/` now holds a capability named after what Mada does, such as `openspec/specs/incident-lifecycle/spec.md`, and that the change moved to `openspec/changes/archive/`. Commit. This spec is what Lab 4 adds the UI to.

## Advanced — peer review as a Product Owner

Before step 5, swap changes with another pair. You have 5 minutes to review theirs as Mada’s Product Owner:

- Which requirement would you reject, and why?
- Which refusal is missing that a release lead would care about?
- What is out of scope that should not be?

Write your findings as review comments in their `proposal.md`. Each pair decides which findings to accept, fixes the change, and then applies it.

## Challenge

**A. Add a rule of your own.** Take one finding from your review that the agent should never repeat, and turn it into a rule in `config.yaml`. For example: *every endpoint in a design must exist in ..\mada*, or *every test traces to a requirement*. Run a quick propose for a throwaway change and check that the rule held. Then delete the throwaway change.

**B. Prove the gate turns red.** A gate that is always green proves nothing. With the gate green, switch on a database outage and run it again:

```powershell
curl.exe -X POST http://localhost:3001/api/qa/mock-error -H "Content-Type: application/json" -d '{\"dbErrorActive\": true}'
uv run pytest -m smoke
```

Does it fail? It should not, if every test starts with a reset: reset clears the fault. Explain why in `notes.md`, then ask the agent how a test could check an outage without the fixture hiding it. Do not build it: that is a later change.

## Done when

- [ ] `openspec/config.yaml` has a short `context:` and the team’s `rules:`, committed
- [ ] The change had at most 5 requirements, and you wrote your review findings in `notes.md`
- [ ] `uv run pytest -m smoke` passes twice in a row
- [ ] The comparison table is filled in, and the Lab 2 UI test still passes
- [ ] The change is archived and `openspec/specs/` holds a capability named after what Mada does, committed

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The `/openspec-*` skills do not show in Copilot Chat | Check that `.github/skills/openspec-propose/SKILL.md` exists, restart VS Code, and open a new chat in Agent mode |
| The proposal is huge again | The rules are not in `config.yaml`, or they are indented wrong. Check that `rules:` starts at the left edge, then propose again |
| A test passes alone and fails in the full run | State from an earlier test. Usually the simulator: reset does not reset it. Ask the agent to place the incident at the ambulance’s current position and wait for `ON_SCENE` before resolving |
| The agent calls `/api/ambulances/AMB-101` | Mada has no single-ambulance endpoint. The driver must filter `GET /api/ambulances` |
| Apply wants to install a new package | Refuse. Everything needed is in `pyproject.toml` |
| Every test errors at setup | Mada is not running, or `MADA_API_URL` points elsewhere. Open http://localhost:3001/api/ambulances |
| Archive refuses | Run `openspec validate release-gate-api` and fix what it reports |

---

[← Lab 2](lab-2-codegen-to-page-objects.md) · [All exercises](README.md) · [Lab 4 →](lab-4-dispatch-end-to-end.md)
