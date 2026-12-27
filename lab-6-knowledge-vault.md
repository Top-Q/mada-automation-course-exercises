# Lab 6 — A knowledge vault for Mada


Your project can test Mada, and with the catalog from the Lab 5 demo an agent can find its way around the code. What it still doesn’t know is what Mada should do. The Mada PRD says that, for eight modules. In this lab it becomes a vault of linked notes inside your project, committed with the code. Seven modules are already in the vault. **Copilot adds the one you work on, Call and Dispatch,** and drafts test cases from it.

You finish with three approved manual test cases; automating one of them is [Lab 7](lab-7-automated-tests.md). 30 minutes, in pairs. Copilot does the writing; you read and approve.

The catalog from Lab 5 says **how to drive Mada**; the vault says **what Mada should do**. Automating a test case needs both.

## The notes in the vault

One note holds one fact. Every note has an ID, a type and links to the notes it depends on.

| Note | ID | What it holds |
| --- | --- | --- |
| Requirement | `REQ-DISPATCH-01` | One thing Mada must do |
| Business rule | `BR-CALL-01` | A policy that holds across requirements |
| Screen | `SCR-DASHBOARD` | What the user sees and can do there |
| API | `API-DISPATCH` | One endpoint: what it takes, returns and refuses |
| Record, user or term | `ENT-CALL`, `USR-DISPATCHER`, `TERM-OPEN-CALL` | What the modules share. These notes are ready in the vault. |
| Test case | `TC-DISPATCH-01` | Preconditions, steps and expected result, linked to its requirements |

A test case note looks like this:

```markdown
---
id: TC-INTAKE-01
type: test-case
module: Call and Dispatch
requirements: ["[[REQ-INTAKE-04]]"]
status: draft
approved_by:
---
# A new call enters the queue

## Preconditions

- The dashboard is open

## Steps

1. Press New Call
2. Enter the title "Kitchen fire", choose the priority HIGH, and press Intake Call

## Expected result

- "Kitchen fire" is in the incident queue, with the status REPORTED and no ambulance
```

## Before you start

You need [Obsidian](https://obsidian.md/download), a free app that shows the linked notes.

1. Commit your work in `mada-automation`, then switch to the branch of this lab. It is the same project, with Labs 1 to 5 finished:

   ```powershell
   git fetch
   git switch -c lab6 origin/lab6-start
   ```
2. Find what is new in the repo:
   - `vault/sources/`: the Mada PRD
   - `vault/notes/`: the notes of the other seven modules, and the notes that all modules share
   - `vault/test-cases/`: empty, for your test cases
   - `.github/skills/knowledge-vault/`: how the agent writes notes, with a template for each type
   - `tools/check_vault.py`: checks the links and the approvals
3. In Obsidian, choose **Open folder as vault** and select the `vault` folder. Open the graph view. Every module has its own color, and the pale dots are Call and Dispatch notes that don’t exist yet.
4. Open the PRD as a [Word document](mada-prd.docx) and skim only section 5, Call and Dispatch (3 of the 30 minutes). Copilot reads the same text from `vault/sources/mada-prd.md`. You don’t need the other modules in this lab.

## Steps

1. **Turn Call and Dispatch into notes (8 min).** In Copilot Chat (Agent mode):

   ```text
   Use the knowledge-vault skill. Read section 5, Call and Dispatch, of the Mada PRD in
   vault/sources/ and create linked notes for its requirements, business rules, screens and
   APIs. Link them to the notes that are already in the vault, and don't change those. Every
   note names the section it came from. Use only the PRD, not Mada's code.
   ```
2. **Look at the result (4 min).** Open the graph view in Obsidian again. The new notes are blue, in the middle of the other modules. Then open one dispatch requirement and follow its links to its rule, its screen and its source section. Does it say what the PRD says?
3. **Write test cases (5 min).** Use only the Call and Dispatch module:

   ```text
   Use the knowledge-vault skill. Draft three test cases, only from the Call and Dispatch
   requirements: the dispatcher sends a different ambulance than the suggested one; no
   ambulance is available; a resolved call leaves the queue and its report is completed. Write
   the steps in a tester's words, with no method names or locators. Leave the status as draft.
   ```
4. **Read and approve (5 min).** Read each test case as if you had to run it by hand, and ask the agent to fix what is wrong. Then set `status: approved` and your name in `approved_by` yourself; the agent never approves.
5. **See what the catalog from Lab 5 already covers (3 min).**

   ```text
   Read only catalog/ and our three test cases. Which steps already have an action, and what is
   missing? Answer in one short table. Don't change anything.
   ```

   Something will be missing. That is expected, and you don’t build it in this lab.
6. **Check and commit (2 min).**

   ```powershell
   uv run python tools/check_vault.py
   git add .
   git commit -m "Lab 6: Call and Dispatch notes and test cases"
   ```

## Done when

- [ ] The Call and Dispatch notes are linked in the graph, and each one names its source section
- [ ] Three test cases are approved by a person, each linked to its requirements
- [ ] `uv run python tools/check_vault.py` passes, and the vault is committed

## Advanced

- Make an approval valid only for the text that was approved: store a hash of the test case when you approve it, and make `tools/check_vault.py` fail when the text changes.
- Change one sentence in `vault/sources/mada-prd.md` and ask the agent which notes and test cases it affects. Check its answer in the graph.

## Challenge

- Add the existing tests to the vault: one note per test in `tests/`, linked to the requirements it covers. Which requirements have no test?

---

[← Lab 5](lab-5-action-catalog.md) · [All exercises](README.md) · [Lab 7 →](lab-7-automated-tests.md)
