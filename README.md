# BlockHost — full multi-file GitHub Pages panel

This is the FULL dashboard edition (not the single-file edition).

## Files
- `index.html` — login and dashboard layout
- `styles.css` — complete dark responsive design
- `app.js` — login demo, logout, navigation, and button interactions

## Publish correctly
1. Extract this ZIP on your computer.
2. Open your GitHub repository.
3. Upload all THREE files (`index.html`, `styles.css`, `app.js`) directly into the repository's top-level/root folder.
4. Replace the old versions if GitHub asks.
5. Commit the changes.
6. In Settings → Pages, confirm deployment uses the `main` branch and `/(root)`.
7. Wait for deployment, then hard-refresh the site (`Ctrl+F5` on Windows).

Do NOT upload the ZIP itself, and do NOT upload the files inside an extra folder such as `minecraft-hosting-panel/`. The repository root should show all three files side by side.

## What works
- Sign-in demo (any non-empty name, email and demo password)
- Dashboard after sign-in
- Profile name and avatar
- My Servers navigation
- Log out
- Both Create server buttons open the Coming Soon popup
- Close button, Got it button, backdrop click and Escape close the popup

## Security and limitations
This is a static front-end preview. It does not create real accounts, run a Minecraft server, or connect to a backend. The password is not saved or sent anywhere. Do not enter a real password. No analytics, database, external scripts, or tracking are included.
