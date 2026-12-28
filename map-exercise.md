# Map exercise


Test Mada's live map. **You decide what to test, and how.**

30 minutes, any time after Lab 4.

## Before you start

Continue in your own repo, or switch to a ready branch:

```powershell
git fetch
git switch -c map-exercise origin/lab5-start
```

## Your task

1. **Explore.** Open http://localhost:3000 and play with the map. What is on it? What changes, and when?
2. **Choose three tests.** Write each one in a single sentence, before any code.
3. **Implement them** any way you like.

## Done when

- [ ] The three tests pass twice in a row
- [ ] You have seen each of them fail when the expected result is wrong
- [ ] There are no locators in the tests, and no `sleep`

<details>
<summary>Stuck? Open for two hints</summary>

- Mada redraws the markers all the time, so an open popup does not stay open.
- A locator finds two elements for one call? Look at the test ids.

</details>

---

[← All exercises](README.md)
