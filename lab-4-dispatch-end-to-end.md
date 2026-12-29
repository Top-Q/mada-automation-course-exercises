# Lab 4 — Dispatch, end to end in the UI, with OpenSpec and playwright-cli


Your second OpenSpec change. You go through the same cycle as in Lab 3, from explore to archive. This time it adds a UI test:

> **Create a call, dispatch an ambulance to it, and verify that the ambulance drives there and arrives.**

**What counts as success:** in the Fleet Status Grid, the ambulance that this call got changes from `DISPATCHED` to `ON_SCENE`.

Create the call through the API driver from Lab 3. It is fast, and it is not what this test checks. Everything else goes through the dashboard. How to check it is up to you and the agent.

75 minutes, in pairs.

## Before you start

1. Continue in your repo from Lab 3. If you did not finish it, switch to the ready branch:

   ```powershell
   git switch -c lab4 origin/lab4-start
   ```
2. Check that Mada is running: http://localhost:3000 opens.
3. Open a new Copilot Chat in **Agent** mode.

## Steps

You write the requests yourselves. Keep the `openspec/` folder open all the way, and after every stage **look inside** 👀 and make sure you understand what changed.

1. **Explore:** `/openspec-explore`. Think the test through with the agent before anything is written. Let it look at Mada with playwright-cli.
   - 👀 `openspec/specs/`: what does the spec from Lab 3 already say about dispatch?
2. **Propose:** `/openspec-propose`. Name the change `dispatch-to-fleet`.
   - 👀 `openspec/changes/dispatch-to-fleet/`: which files were created, and what is each one for?
3. **Review:** the cheapest place to fix a mistake. `/openspec-update-change` fixes it.
   - 👀 The spec inside the change: does it include the arrival? Does it follow the ambulance that this call got, not a fixed code? Does it add to the capability from Lab 3?
4. **Apply:** `/openspec-apply-change`. The agent writes the code. Run `uv run pytest` until everything passes, and check that every fix still matches the spec.
   - 👀 `tasks.md` in the change: what happens to it while the agent works?
5. **Archive:** `/openspec-archive-change`. Then commit.
   - 👀 `openspec/changes/` and `openspec/specs/`: where did the change go, and what is new in the spec?

**💡 Hint:** a reset does not move the ambulances. If one is already parked next to your call, it arrives at once and the test proves nothing. Create the call away from all of them, and let the test wait long enough for the drive.

## Done when

- [ ] The new test passes twice in a row, and so does the rest of the suite
- [ ] It sees this call's ambulance `DISPATCHED`, and then `ON_SCENE`
- [ ] The change is archived into the Lab 3 capability, and you can explain what each file in `openspec/` is for

## Finished early?

Break a locator and let the Healer fix it. Did it fix the page object or the test?

---

[← Lab 3](lab-3-first-openspec-change.md) · [All exercises](README.md) · [Lab 5 →](lab-5-action-catalog.md)
