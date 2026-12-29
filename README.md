# AI for Test Automation Teams — exercises

Start here. One project, built lab by lab: each lab continues from the one before it.

| Lab | What you do | Time | Starting branch |
| --- | --- | --- | --- |
| [Lab 1](lab-1-playwright-teacher.md) | A Playwright teacher (subagent and skill) | 45 min | `lab1-start` |
| [Lab 2](lab-2-codegen-to-page-objects.md) | Record a test with codegen, then turn it into page objects | 45 min | `lab2-start` |
| [Lab 3](lab-3-first-openspec-change.md) | The first OpenSpec change (Mada API) | 70 min | `lab3-start` |
| [Lab 4](lab-4-dispatch-end-to-end.md) | Dispatch, end to end in the UI, with OpenSpec and playwright-cli | 75 min | `lab4-start` |
| [Lab 5](lab-5-action-catalog.md) | The action catalog (instructor demo; the exercise is optional) | 30 min | `lab5-start` |
| [Lab 6](lab-6-knowledge-vault.md) | A knowledge vault from the Mada PRD, and manual test cases | 30 min | `lab6-start` |
| [Lab 7](lab-7-automated-tests.md) | From a test case to an automated test: one agent writes it, another one judges it | 30 min | `lab7-start` |
| [Map exercise](map-exercise.md) | Optional: choose and write your own tests for the live map | 30 min | `lab5-start` |
| [Playwright CLI exercise](playwright-cli-exercise.md) | Drive Mada from the command line with playwright-cli (day 2, before Lab 4) | 20 min | Any branch |

> [!TIP]
> Read the exercises here on GitHub. You clone this repository only once, to get Mada. Every prompt and command has a copy button, and you always see the latest version.

## Before the first lab

You need Git, Docker Desktop, VS Code with GitHub Copilot, Node.js 22.20 or newer, [uv](https://docs.astral.sh/uv/), and [Obsidian](https://obsidian.md/download) for Lab 6.

1. **Put two folders next to each other.** Clone the automation project and this repository, then copy Mada out of it:

   ```powershell
   mkdir ai-course
   cd ai-course
   git clone https://github.com/Top-Q/mada-automation-course.git mada-automation
   git clone https://github.com/Top-Q/mada-automation-course-exercises.git exercises
   Copy-Item -Recurse exercises/mada mada
   ```

   `ai-course` now has `mada` next to `mada-automation`, with `docker-compose.yml` directly inside `mada`. The project looks for Mada there. You will not need the `exercises` folder again:

   | Folder | What it is |
   | --- | --- |
   | `mada` | The application we test. Run it and read it, but do not change it |
   | `mada-automation` | The test automation project you build during the course |

2. **Start Mada.** The first build takes a few minutes:

   ```powershell
   cd mada
   docker compose up --build
   ```

   Then check that http://localhost:3000 opens.

3. **Set up the project.** Open `mada-automation` in VS Code and follow **Setup (once)** in its README.

4. **Work on your own branch:**

   ```powershell
   git switch -c my-work
   ```

## Fell behind?

Commit your work, then switch to the ready starting point of the lab. For Lab 3, for example:

```powershell
git fetch
git switch -c lab3 origin/lab3-start
```

If git cannot find the branch, it has not been shared yet. Ask the instructor.
