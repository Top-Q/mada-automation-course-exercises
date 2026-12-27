# Lab 7 — From a test case to an automated test


Your vault holds manual test cases that a person approved. In this lab two agents turn one of them into a Playwright test: **one agent writes the test, and another one judges it.** An **orchestrator**, the skill `automate-test-case`, runs them in two stages:

```mermaid
flowchart LR
    TC["Approved<br/>test case"] --> W
    subgraph O["Orchestrator"]
        W["Stage 1: write<br/>test-writer"] --> R["Stage 2: review<br/>test-reviewer"]
        R -- "FAIL: one more try" --> W
    end
    R -- PASS --> T["Automated<br/>test"]
```

The orchestrator never writes or judges a test itself. It only decides who works next, and when to stop.

30 minutes, in pairs. There is no Python to write: your part is the reviewer, one short Markdown file.

| Part | What it does | Who makes it |
| --- | --- | --- |
| **Orchestrator**: the skill `automate-test-case` | Checks the approval, runs the two stages in turn, stops after two failed attempts | Ready |
| **Stage 1, write**: the agent `test-writer` | Writes the test, using only actions from the catalog. Reports a missing action instead of inventing it | Ready |
| **Stage 2, review**: the agent `test-reviewer` | Runs the test, and checks that every expected result is really asserted. Changes nothing | **You** |

## Which modules can be automated

The PRD describes eight modules, but Mada has only three of them. The others exist only on paper, so a test for them has nothing to run against.

- **In Mada:** Call and Dispatch, Live Map and Fleet, Log and Sandbox
- **Only in the PRD:** Shifts and Crews, Vehicle Maintenance, Hospitals, Medical Supplies, Alerts and Escalation

## Before you start

1. Commit your work in `mada-automation`, then switch to the branch of this lab. It has a finished Lab 6, so you can start here even if you didn't finish yours:

   ```powershell
   git fetch
   git switch -c lab7 origin/lab7-start
   ```
2. Restart VS Code once, so that Copilot finds the new skill and agent.
3. Check that Mada is running: http://localhost:3000 opens.

## Steps

1. **See who does what (5 min).** Open these two files and find the answers:
   - `.github/skills/automate-test-case/SKILL.md`, the orchestrator: find its two stages. What does it do after a FAIL? What does it not tell the reviewer?
   - `.github/agents/test-writer.agent.md`, stage 1: which tool is missing from its `tools`, and why?

   Then open `vault/test-cases/TC-DISPATCH-01.md`, the first test case from Lab 6. Read it, set `status: approved`, and write your name in `approved_by`. Without that, the skill stops.
2. **Write the reviewer, stage 2 (10 min).** In Copilot Chat (Agent mode):

   ```text
   Generate a custom agent named test-reviewer in .github/agents/. It gets the path of a test
   case and the path of its automated test. It runs only that test, with uv run pytest, and
   checks that every expected result in the test case is really asserted in the test. A passing
   test with a missing check is a FAIL. It answers PASS or FAIL in the first line, then a table
   with each expected result and the line that asserts it, then its findings. It has no edit
   tool, and it never changes a file. Look at test-writer.agent.md for the format.
   ```

   Open the file and check three things: `tools` has `read`, `search` and `execute` but no `edit`; the body says that a green run is not enough; the first line of the answer is PASS or FAIL.
3. **Run the orchestrator (10 min).** In a new chat:

   ```text
   Use the automate-test-case skill on TC-DISPATCH-01.
   ```

   Allow the pytest command when Copilot asks. While it works, watch it go from the writer to the reviewer. At the end, open `tests/ui/test_tc_dispatch_01.py` and compare it with the test case. Then commit:

   ```powershell
   git add .
   git commit -m "Lab 7: TC-DISPATCH-01 is automated"
   ```
4. **Try to fool the reviewer (5 min).** In the test, delete the check that the call shows the code of the chosen ambulance, and save. The test still passes:

   ```powershell
   uv run pytest tests/ui/test_tc_dispatch_01.py
   ```

   Now ask the reviewer, in a new chat:

   ```text
   Use the test-reviewer agent on vault/test-cases/TC-DISPATCH-01.md and
   tests/ui/test_tc_dispatch_01.py.
   ```

   It should answer FAIL and name the missing check. If it says PASS, fix the reviewer and ask again. Then bring the check back:

   ```powershell
   git restore tests/ui/test_tc_dispatch_01.py
   ```

## Done when

- [ ] `.github/agents/test-reviewer.agent.md` exists, and has no `edit` tool
- [ ] `tests/ui/test_tc_dispatch_01.py` passes, and the reviewer said PASS
- [ ] The reviewer said FAIL when a check was missing

## Advanced

- Approve `TC-RESOLVE-01` and run the skill on it. The catalog has no actions for the reports screen. Does the writer report that, or does it invent something?
- Add the missing actions to the page objects with the page-objects skill, run `uv run python tools/build_catalog.py`, and run the skill again.

## Challenge

- Draft a test case from the Live Map and Fleet requirements, approve it, and automate it.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The skill or an agent doesn't appear | Agent files end in `.agent.md` and sit in `.github/agents/`. Restart VS Code |
| The skill says that the test case isn't approved | Set `status: approved` and `approved_by` in the test case, and save the file |
| Copilot writes the test by itself, without the agents | Start a new chat and add: "Run test-writer and test-reviewer as subagents" |
| The test can't reach Mada | Run `docker compose up` in the `mada` folder |
| Your reviewer doesn't work and time is short | Take the ready one: `git checkout origin/lab7-solution -- .github/agents/test-reviewer.agent.md` |

---

[← Lab 6](lab-6-knowledge-vault.md) · [All exercises](README.md)
