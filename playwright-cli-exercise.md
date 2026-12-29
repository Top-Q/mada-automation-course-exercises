# Playwright CLI exercise

Drive Mada from the command line. No agent and no code: **you** type the commands.

20 minutes. Mada is running at http://localhost:3000.

## Your task

1. **Meet the tool.** Open a command line in the `mada-automation` folder and read the help:

   ```powershell
   playwright-cli --help
   ```

2. **Open Mada:**

   ```powershell
   playwright-cli open http://localhost:3000
   ```

   No browser window? That is the default. Find the option that shows it in `playwright-cli open --help`, and open Mada again.

3. **Find the snapshot.** Look in the new `.playwright-cli` folder of the project and open the `.yml` file. This is the page as an aria tree, and every element has a ref, such as `[ref=e12]`.

4. **Click by ref.** Find the **New Call** button in the snapshot, and click it:

   ```powershell
   playwright-cli click <ref>
   ```

5. **Open a call.** Find the newest snapshot, fill in the whole form and submit it. Which commands do you need? Look in the help.

6. **Get locators:**

   ```powershell
   playwright-cli generate-locator <ref>
   ```

   Try it on different elements until you get three kinds: by **test id**, by **role** and by **text**. When does it choose each one?

7. **Close the browser:** `playwright-cli close`

## Done when

- [ ] Your call is in the Emergency Incidents Queue, and you never touched the mouse in the browser
- [ ] You have three locators of different kinds

<details>
<summary>Stuck? Open for two hints</summary>

- `Ref not found`? The page has changed. Run `playwright-cli snapshot` and take the ref from the new file.
- Only getting test ids? Try the other elements of the form: its heading, its labels, its Cancel button.

</details>

---

[← All exercises](README.md)
