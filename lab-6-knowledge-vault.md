# Lab 6 — A knowledge vault for Mada


Give the agent a place to learn what Mada **should** do: a vault of small linked notes, made from the Mada PRD. Seven of the PRD’s eight modules are already in the vault. You add the last one, Call and Dispatch, and get three manual test cases from it.

30 minutes, in pairs. Copilot writes; you read and approve.

## Before you start

1. Commit your work in `mada-automation`, then switch to the branch of this lab:

   ```powershell
   git fetch
   git switch -c lab6 origin/lab6-start
   ```
2. In [Obsidian](https://obsidian.md/download), choose **Open folder as vault**, select the `vault` folder and open the graph view. The pale dots are the notes you are about to add.
3. Skim section 5, Call and Dispatch, in the [PRD](mada-prd.docx).

## Steps

1. **Create the notes.** In Copilot Chat (Agent mode):

   ```text
   Use the knowledge-vault skill. Turn section 5, Call and Dispatch, of the Mada PRD in
   vault/sources/ into linked notes.
   ```
2. **Look at the graph again.** The new notes are blue. Open one of them and follow its links. Does it say what the PRD says?
3. **Draft the test cases:**

   ```text
   Use the knowledge-vault skill. Draft three test cases from the Call and Dispatch notes:
   1. The dispatcher sends a different ambulance than the suggested one.
   2. No ambulance is available.
   3. A resolved call leaves the queue, and its report is completed.
   ```
4. **Read and approve.** Could you run each test case by hand? Ask the agent to fix what is wrong. Then set `status: approved` and write your name in `approved_by` yourself. The agent never approves.
5. **Check and commit:**

   ```powershell
   uv run python tools/check_vault.py
   git add .
   git commit -m "Lab 6: Call and Dispatch notes and test cases"
   ```

## Done when

- [ ] The Call and Dispatch notes are linked in the graph
- [ ] You approved three test cases
- [ ] The check says OK, and the vault is committed

## Finished early?

Change one sentence in `vault/sources/mada-prd.md`, and ask the agent which notes and test cases it affects.

---

[← Lab 5](lab-5-action-catalog.md) · [All exercises](README.md) · [Lab 7 →](lab-7-automated-tests.md)
