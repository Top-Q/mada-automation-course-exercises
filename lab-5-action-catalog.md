# Lab 5 — The action catalog (optional)

> [!NOTE]
> The instructor shows this lab as a demo. Do it yourself if you want the practice. You don’t need it for Lab 6, which starts from a branch that already has the catalog.

Your project now has page objects and an API driver. An agent that writes the next test should reuse them, not invent new locators, and to do that it has to find them. In this lab you give every class and public method an AI-readable docstring, and a ready tool turns those docstrings into a catalog the agent can read. 30 minutes, in pairs. The catalog is one of the inputs of the test generator pipeline in Lab 7.

## The docstring format

The builder, `tools/build_catalog.py`, is already in the repo. It reads every public class and method in `pages/` and `drivers/`:

```python
def dispatch(self) -> DispatchDialog:
    """Click Dispatch. The dispatch dialog opens.

    Aliases: dispatch call, send ambulance, assign responder
    Prerequisite: the call is in the queue, status REPORTED
    Observable: the Select Response Asset dialog, with the first available ambulance selected
    """
```

| Part | What goes in it |
| --- | --- |
| First paragraph, or a Description: line | What the method does, in one or two sentences |
| `Aliases` | The words a tester or a test case would use for this action, comma-separated |
| `Prerequisite` | The state the app must be in before the call |
| `Observable` | What the user can see once the call is done |

The builder writes `catalog/catalog-index.json` (one line per class) and one file per class with its methods, signatures and metadata.

## Before you start

1. Continue in your repo from Lab 4. If you did not finish it, switch to the ready branch:

   ```powershell
   git switch -c lab5 origin/lab5-start
   ```
2. Run the builder once and see what is missing:

   ```powershell
   uv run python tools/build_catalog.py --check
   ```

   Then open one class file, for example `catalog/IncidentCard.json`. This is the “before”: method names and signatures, but the aliases, prerequisites and observables are mostly empty. You will open the same file again in step 3.

## Steps

1. **Add the docstrings.** In Copilot Chat (Agent mode):

   ```text
   Add docstrings to every public class and public method in pages/ and drivers/, in the format
   described at the top of tools/build_catalog.py: a short description, then Aliases,
   Prerequisite and Observable. Aliases are the words a tester would use in a test case. Change
   only docstrings, no code. Then run uv run python tools/build_catalog.py --check.
   ```
2. **Review the docstrings**, not just the green run:
   - Would a manual tester recognize the aliases? “intake call” is good; “click btn-submit” is not.
   - Does every `Observable` match what the tests actually check?
   - Did the agent change any code? It shouldn’t have.
3. **Build and read the catalog.** Open `catalog/catalog-index.json`, then the class file you opened before you started. Compare the two: what can an agent learn from it now that it couldn’t before?
4. **Guard it with a test.** Ask the agent for `tests/test_catalog.py`: it calls `build()` from `tools.build_catalog` and fails, listing them, when a public class or method has no docstring. Remove one docstring, run the test, see it fail, put it back.
5. **Try it as an agent would.** In a new chat:

   ```text
   Read only catalog/. Which methods would you call, in which order, to check that a resolved
   call leaves the queue? Don't read the code.
   ```

   Compare its answer with the code. Where it guessed wrong, improve the docstring and rebuild.
6. **Commit** the docstrings, the catalog and the test.

## Done when

- [ ] `uv run python tools/build_catalog.py --check` passes
- [ ] `catalog/` is generated and committed
- [ ] `tests/test_catalog.py` fails when a docstring is missing
- [ ] The agent answered step 5 from the catalog alone
- [ ] No code changed, only docstrings, and the whole suite still passes

## Advanced

- Add one line to the instructions file: before writing a UI test, read `catalog/catalog-index.json` and reuse what it lists. Then ask for a new test (for example: a CRITICAL call is dispatched) and check that it used only catalog actions.
- Run the builder in the Allure report flow: build the catalog before every test run.

## Challenge

- Make the agent report gaps: when a test needs an action that the catalog doesn’t have, it must write the gap to a `gaps.md` file instead of adding a locator in the test. This is how the test writer of Lab 7 behaves.

---

[← Lab 4](lab-4-dispatch-end-to-end.md) · [All exercises](README.md) · [Lab 6 →](lab-6-knowledge-vault.md)
