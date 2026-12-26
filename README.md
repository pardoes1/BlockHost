# BlockHost — Minecraft hosting panel preview

A responsive static dashboard designed for GitHub Pages.

## Included
- Sign-in screen and demo session
- Dashboard with server statistics and empty server list
- Create server buttons that show a **Coming soon** dialog
- Responsive desktop/mobile layout

## Important: authentication is a demo
This is a static front-end preview. The sign-in form accepts any non-empty name, email and password, but **does not authenticate an account**. The password is not saved or sent anywhere. The demo session is kept only in the current browser tab using `sessionStorage`.

Do not use this as a real account system or collect real user passwords. Real login, server creation, server control and persistent user data require a secure backend and authentication provider. GitHub Pages cannot run a VPS or host a Minecraft server process.

## Publish on GitHub Pages
1. Create a new GitHub repository (for example `blockhost-panel`).
2. Upload `index.html`, `styles.css`, and `app.js` to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site. Open the URL shown in Settings → Pages.

No build step or dependencies are required. The Google Fonts import is optional; the page falls back to system fonts if unavailable.
