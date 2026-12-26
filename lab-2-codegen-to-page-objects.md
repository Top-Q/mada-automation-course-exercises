# Lab 2 — Record a test with codegen, then turn it into page objects


Record a full emergency call in Mada with the test generator, fix the recorded test until it passes every time, then move it into page objects. This starts the course project: every later lab builds on these page objects. 45 minutes.

## The flow to record

| # | Do | What Mada does |
| --- | --- | --- |
| 1 | Open `http://localhost:3000` | The dispatch console opens, with the call queue |
| 2 | Click **New Call** | The intake form opens |
| 3 | Fill **Emergency Title** | The call’s name; it shows on the call’s card |
| 4 | Set **Triage Priority** to MEDIUM (Yellow Code) | The call’s priority badge |
| 5 | Fill **Dispatcher Intake Notes** | Free text about the call |
| 6 | Click **Intake Call** | A new card joins the queue, status `REPORTED` |
| 7 | Click **Dispatch** on your new card | The dispatch dialog opens; the first available ambulance is already selected |
| 8 | Click **Authorize Dispatch** | The ambulance is sent; the card shows `DISPATCHED` |
| 9 | Click **Resolve** on the card | The call closes, the ambulance is released, and the card leaves the queue |

## Commands

| To | Run |
| --- | --- |
| Reset Mada | `curl.exe -X POST http://localhost:3001/api/qa/reset` |
| Record | `uv run playwright codegen --target python-pytest http://localhost:3000` |
| Run the test | `uv run pytest tests/ui/test_new_call.py` |
| Open a trace | `uv run playwright show-trace test-results/<test-folder>/trace.zip` |

## Setup

**uv.** The project is described in `pyproject.toml`. `package = false` tells uv this is a test project, not a package to install:

```toml
[project]
name = "mada-automation"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = [
    "pytest>=8.3",
    "playwright>=1.49",
    "pytest-playwright>=0.7",
    "allure-pytest>=2.13.5",
]

[tool.uv]
package = false
```

From the project root:

```sh
pip install uv                       # once, if uv is missing
uv sync                              # creates .venv and installs the dependencies
uv run playwright install chromium   # downloads the browser
```

To add a library later: `uv add <name>`. Always run tools through `uv run`, so they use the project’s `.venv`.

**pytest.ini.** Open `pytest.ini` at the project root (create it if it is missing) and add:

```ini
[pytest]
addopts =
    -ra
    --strict-markers
    --alluredir=allure-results
    --clean-alluredir
    --browser chromium
    --headed
    --video on
    --tracing on
```

`-ra` lists every test that did not pass at the end of the run, and `--strict-markers` fails on a misspelled marker. The two Allure options write a fresh report to `allure-results/` on every run. `--headed` shows the browser, and `--video on --tracing on` save a `video.webm` and a `trace.zip` for every test under `test-results/`, one folder per test.

**VS Code (if the Testing panel shows no tests).** Install the Python extension. Press `Ctrl+Shift+P` → **Python: Select Interpreter** → choose `.venv\Scripts\python.exe`. Then `Ctrl+Shift+P` → **Python: Configure Tests** → **pytest** → the project root. The tests appear under the beaker icon, and they use the same `pytest.ini`.

**The page-objects skill.** The team’s skill is already in the repo, in `.github/skills/page-objects/SKILL.md`. Read it once: it defines how this team writes page objects and UI tests, and Copilot loads it whenever it works in `pages/` or `tests/ui/`.

## Steps

1. **Reset and record** the flow above. Copy the code into `tests/ui/test_new_call.py`.
2. **Run it twice.** The second run fails. Watch the video, then open the trace and find the line that failed.
3. **Fix the locators** until the test passes.
4. **Add three checks** with `expect`: the card shows `REPORTED` after intake, `DISPATCHED` after dispatch, and is gone after resolve.
5. **Move it into page objects.** Ask Copilot, in Agent mode, to refactor `tests/ui/test_new_call.py` into page objects in `pages/`. Check that it loaded the page-objects skill, then review what it wrote against the skill’s **Before you finish** list.
6. **Three green runs in a row**, without resetting Mada in between. Commit: this is the start of the project.

## Done when

- [ ] Three green runs in a row
- [ ] No locator contains an incident number
- [ ] At least three `expect` checks, and no `time.sleep`
- [ ] The flow lives in page objects in `pages/`; the test has no locators and uses Given/When/Then comments

## Advanced

- **Another browser.** In `pytest.ini`, change `--browser chromium` to `--browser firefox` (install it first with `uv run playwright install firefox`).
- **Keep only failures.** Change both `on` values to `retain-on-failure`, so only failed tests keep a video and a trace.
- **Type check.** Add mypy with `uv add --dev mypy`, run `uv run mypy --strict pages tests`, and fix what it finds.

**Challenge:** ask Copilot to fix your recorded code, and compare its fix with yours.

---

[← Lab 1](lab-1-playwright-teacher.md) · [All exercises](README.md) · [Lab 3 →](lab-3-first-openspec-change.md)
