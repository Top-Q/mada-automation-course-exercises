# Lab 4 — Dispatch, end to end in the UI, with OpenSpec and playwright-cli


The first lab of day 2, and it uses everything built on day 1: the page objects and the page-objects skill from Lab 2, and the instructions file, the OpenSpec rules, the API driver and the spec from Lab 3. One OpenSpec change, `dispatch-to-fleet`, adds what a dispatcher sees in the dashboard when a call is dispatched. The agent explores Mada with playwright-cli and writes the tests. 75 minutes, in pairs.

This is how real UI tests are built: the **setup goes through the API** (fast, and not what this test checks), and **only the behavior under test goes through the UI**.

## The scenario

|  | Through | What happens |
| --- | --- | --- |
| **Given** | the API driver from Lab 3 | Mada is reset, and a MEDIUM call exists |
| **When** | the dashboard | The dispatcher dispatches it: **Dispatch** on its card → **Authorize Dispatch** |
| **Then** | the dashboard | The card shows `DISPATCHED` and the code of the ambulance assigned to it |
| **And** | the Fleet Status Grid | That ambulance’s row shows `DISPATCHED` in **Current Status** |

## Before you start

1. Continue in your repo from Lab 3. If you did not finish it, switch to the ready branch:

   ```powershell
   git switch -c lab4 origin/lab4-start
   ```
2. playwright-cli works: `playwright-cli --help`. Its skills are already in `.github/skills/playwright-cli`, next to the OpenSpec and page-objects skills.
3. Mada is running and reset: `curl.exe -X POST http://localhost:3001/api/qa/reset`
4. Open a new Copilot Chat in **Agent** mode.

## Steps

1. **Propose.** Run `/openspec-propose` with this request, and add what you think it needs:

   ```text
   dispatch-to-fleet: in the dashboard, a dispatcher dispatches a call and sees its card turn
   DISPATCHED, and the ambulance assigned to it shows DISPATCHED in the Fleet Status Grid. Set
   up through the API driver in drivers/api/: reset Mada and create the call there, not in the
   UI. Reuse the page objects in pages/ and add what is missing, following the page-objects
   skill. Use playwright-cli to explore http://localhost:3000 before you write the design.
   ```
2. **Review** the change with the six questions from Lab 3, plus three:
   - Does the Given step use the API driver, not the intake form?
   - Does it check the ambulance that this call got, not a fixed ambulance code?
   - Do the new scenarios go into the capability you created in Lab 3, worded “in the dashboard”? Or did it start a new, layer-named spec?
3. **Apply** with `/openspec-apply-change dispatch-to-fleet`. Watch which playwright-cli commands it runs, and whether it loads the page-objects skill before it writes a page object.
4. **Run** until the new test passes twice in a row, then run the whole suite once: the Lab 2 UI test and the Lab 3 API gate must still pass. When something fails, ask the agent to fix it, and check that the fix still matches the spec.

   **💡 Hint:** if the fleet grid shows `ON_SCENE` instead of `DISPATCHED`, the ambulance has already arrived. A reset does not move the ambulances, so one from an earlier run may be parked where your test creates its call. Create the call far from every ambulance.
5. **Archive** with `/openspec-archive-change dispatch-to-fleet`. Open the spec: the same requirements now have scenarios “through the API” and “in the dashboard”.
6. **Report:** `allure generate --clean allure-results`, then `allure open`.

## Done when

- [ ] The new test passes twice in a row, without resetting Mada by hand in between
- [ ] Its setup goes through the API driver; the UI is used only for dispatch and the checks
- [ ] It checks this call’s ambulance, not a fixed ambulance code
- [ ] Page objects for the queue and the fleet grid; no locators in the test; no `sleep`
- [ ] The whole suite passes, and the change is archived into the Lab 3 capability

Check the page objects and the test against the page-objects skill’s **Before you finish** list.

## Advanced

- Let the Planner and the Generator draft a test from the spec’s scenarios, and compare it with yours.
- Write a skill that summarizes a Playwright trace.

## Challenge

- Break a locator and let the Healer fix it. Did it fix the page object or the test?
- Run the same request without the playwright-cli skills, in a fresh chat, and compare the two designs.

---

[← Lab 3](lab-3-first-openspec-change.md) · [All exercises](README.md) · [Lab 5 →](lab-5-action-catalog.md)
