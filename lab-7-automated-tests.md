# Lab 7 — A team of agents


An agent that checks its own work tends to approve it. So build a small team: three agents, each with one job, and an orchestrator that runs them. **You decide how to build them.**

About 90 minutes, in pairs.

## The team

- **The orchestrator** manages the work and does none of it. You give it a test case. It decides which agent runs next, passes the results on, and knows when to stop.
- **The test creator** turns the test case into a test, using only the page objects that exist. What is missing it doesn't invent: it reports a gap.
- **The gap filler** closes those gaps. It explores the running Mada with `playwright-cli`, and adds what is missing to the page objects.
- **The reviewer** compares the finished test with the test case. It didn't write the test, so it has no reason to defend it. It reports problems and fixes nothing.

## The test

1. Create a new call.
2. Dispatch an ambulance to it, and authorize the dispatch.
3. Follow the ambulance on the map: it moves, it reaches the call, and its status changes.

The page objects cover the first two. Nobody has written any for the map yet.

## Before you start

1. Commit your work in `mada-automation`, then switch to the branch of this lab:

   ```powershell
   git fetch
   git switch -c lab7 origin/lab7-start
   ```
2. Restart Mada's simulator, in the `mada` folder. It puts the ambulances back at their bases, so the drives stay short:

   ```powershell
   docker compose restart simulator
   ```
3. Read the test case, `vault/test-cases/TC-DISPATCH-03.md`. If you agree with it, approve it as you did in Lab 6.

## Your task

1. **Design the team.** Before you write anything, agree on what each agent receives, what it returns and what it must not do. What happens when the reviewer says no?
2. **Create the three agents and the orchestrator.** Copilot can write them with you.
3. **Give the orchestrator the test case**, and watch. When something goes wrong, fix the agent, not the test.

## Done when

- [ ] One request to the orchestrator took you from the test case to a reviewed test
- [ ] The test passes twice in a row
- [ ] You broke the test on purpose, and the reviewer caught it

<details>
<summary>Stuck? Open for four hints</summary>

- In Lab 1 you built a skill that runs an agent. An orchestrator can work the same way.
- Every call gets a random location, so the drive can take from a few seconds to two and a half minutes.
- Mada redraws the markers all the time, so a marker can disappear for a moment.
- After a reset, the map can show an ambulance at its old base for a moment. Then it jumps to where it really is, and that is not driving.

</details>

## Finished early?

Give your team another test case, or write a new one. Choose it from Call and Dispatch, Live Map and Fleet, or Log and Sandbox: they are the only modules of the PRD that exist in Mada, so only they can be automated.

---

[← Lab 6](lab-6-knowledge-vault.md) · [All exercises](README.md)
