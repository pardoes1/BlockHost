# CraftNest starter pack
Minecraft Java hosting panel: register, log in, create, start, stop and console.

GitHub stores the code. The site itself must run on your VPS, because GitHub Pages cannot run logins.

## Install (Ubuntu or Debian VPS)
1. Upload these files to a GitHub repository.
2. On the VPS:

       sudo apt update && sudo apt install -y git nodejs
       git clone https://github.com/YOURNAME/craftnest.git
       cd craftnest
       cp .env.example .env
       nano .env          # choose your own INVITE_CODE
       node server.js

   `node -v` must show 18 or higher.

## Open the site safely
Passwords must travel over HTTPS. Do not open the site to the internet on plain http.

- **With a domain:** point it to the VPS, install [Caddy](https://caddyserver.com/docs/install), put this in `/etc/caddy/Caddyfile`, run `sudo systemctl reload caddy`, and set `HTTPS=true` in `.env`:

      yourdomain.com {
          reverse_proxy 127.0.0.1:3000
      }

- **Testing without a domain:** on your own PC run `ssh -L 3000:127.0.0.1:3000 user@YOUR-VPS-IP` and open http://localhost:3000

## Switch on server creation
1. Install the Java version your Minecraft version needs.
2. Download a server jar (for example Paper from https://papermc.io) to `jar/server.jar`.
3. In `.env` set `CREATE_ENABLED=true`, and `MC_EULA=true` if you accept the Minecraft EULA.
4. Restart `node server.js`. Open the game port (25565) in the firewall.

Check that your VPS has enough RAM for `SERVER_MEMORY_MB` x `MAX_SERVERS`, plus some spare.

## Keep it running after you close the terminal
    sudo apt install -y tmux
    tmux new -s craftnest
    node server.js      # leave with Ctrl+B then D

## Where logins are stored
In `data/users.json` on the VPS, with passwords hashed (scrypt). Not in `index.html` and not on GitHub.

## Important
Only give the invite code to people you trust. All servers run under the same VPS user. Do not run it as root.
