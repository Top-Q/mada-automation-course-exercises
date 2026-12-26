# Lab 1 — A Playwright teacher (subagent and skill)


## Goal

In 45 minutes your pair builds a small Playwright teacher out of two building blocks: a **subagent** that fetches facts from the official Playwright docs, and a **skill** that turns them into a quiz. It is the same pattern as the Pokemon arena demo, with your own hands on it.

| Step | What you do | Time |
| --- | --- | --- |
| 1. Fetcher | Ask Copilot to generate the `playwright-docs-fetcher` subagent | 10 min |
| 2. Try it | Ask the fetcher about one topic and read what comes back | 5 min |
| 3. Teacher | Ask Copilot to generate the `playwright-teacher` skill | 10 min |
| 4. Play | Run the teacher, answer three questions | 10 min |
| 5. Look inside | Open both files and answer four questions | 10 min |

This lab needs Copilot and the internet only. Mada is not used yet, so you can let Docker finish in the background.

> [!NOTE]
> **Basic** is required. Do **Advanced** and **Challenge** if you have time.

## Before you start

1. Open the course repo in VS Code, on the `lab1-start` branch.
2. Open Copilot Chat and switch to **Agent** mode.
3. Check that the agent can reach the web: ask it *“Fetch https://playwright.dev/python/docs/intro and give me its first heading.”* If it cannot, tell the instructor before you go on.
4. Commit after each step, so you can always go back:

```powershell
git add -A
git commit -m "Lab 1: <what you just did>"
```

## Basic — a subagent and a skill

**Step 1 — The docs fetcher.** Ask Copilot:

```text
Generate a custom agent named playwright-docs-fetcher in .github/agents/. It fetches data
from the official Playwright documentation (https://playwright.dev/python/docs/) about a
topic it is given, and returns a short summary with code examples and the URL it read. It
only reads: no file edits, no terminal.
```

Open the file it created. Check three things: the `description` says when to use it, the `tools` list is short, and the body says what to return.

**Step 2 — Try it.** In a new chat:

```text
Use the playwright-docs-fetcher agent to get data from Playwright about saving the browser
context to a file.
```

You should get `storage_state`, a code example and a playwright.dev URL. Compare the answer with the page itself. Is anything invented?

**Step 3 — The teacher.** Ask Copilot:

```text
Implement a Playwright teacher skill in .github/skills/playwright-teacher/. The teacher
randomly selects a Playwright topic and uses the playwright-docs-fetcher agent to get
updated data about the feature. It then generates a multiple-choice question, presents it to
the user, and gives feedback on the answer the user selected.
```

**Step 4 — Play.** In a new chat: *“Teach me Playwright.”* Answer three questions. Get one wrong on purpose and read the feedback.

**Step 5 — Look inside.** Open both files and write short answers in `notes.md`:

1. What in the skill’s `description` made Copilot load it for “Teach me Playwright”?
2. Did the teacher call the fetcher, or answer from memory? How can you tell?
3. Why is the fetcher a subagent and not part of the skill? (Hint: where does the raw page text end up?)
4. Where would you put a rule that every question must cite its playwright.dev URL: in the skill or in the agent?

## Advanced — a script inside the skill

The Pokemon skill used a Python script for the battle math. Do the same for scores:

```text
Add a Python script to the playwright-teacher skill, in its scripts folder. After each
answer the skill runs it to record the topic and whether the answer was right, in a JSON
file. When asked "How am I doing?", the script prints the score and the two weakest topics.
The skill should prefer those topics next time.
```

Play five more questions, then ask *“How am I doing?”* Why is this better as a script than as instructions in `SKILL.md`?

## Challenge

**A. Validate the skill.** Run the skill validator from the slides on your skill and fix what it reports:

```powershell
skill-validator check .github/skills/playwright-teacher
```

**B. The fetcher on the local model.** Set the fetcher’s `model` to the local model and run step 2 again. Is the summary as good? A fetcher is a good job for a smaller model: narrow task, clear output.

## Done when

- [ ] `.github/agents/playwright-docs-fetcher.agent.md` exists and answers the browser-context question with a playwright.dev URL
- [ ] `.github/skills/playwright-teacher/SKILL.md` exists and “Teach me Playwright” starts a quiz
- [ ] You answered three questions, one of them wrong on purpose
- [ ] The four questions of step 5 are answered in `notes.md`
- [ ] Everything is committed

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The agent cannot fetch playwright.dev | Check that the `fetch` tool is enabled in the tools picker. If the network blocks the site, use the offline docs folder (ask the instructor) |
| “Teach me Playwright” does not load the skill | The skill’s `description` is too vague. Make it say when to use it: “when the user wants to learn or practice Playwright” |
| The teacher asks questions without calling the fetcher | Say it in `SKILL.md` explicitly: “Always call playwright-docs-fetcher before writing a question” |
| The custom agent does not appear | The file must be in `.github/agents/` and end in `.agent.md`. Reload VS Code |
| The fetcher returns the JavaScript docs | Tell it to use https://playwright.dev/python/docs/ only |

---

[All exercises](README.md) · [Lab 2 →](lab-2-codegen-to-page-objects.md)
