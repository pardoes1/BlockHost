// CraftNest backend. Needs Node 18+ and no npm packages.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

// ---- settings (.env) ----
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}
const env = process.env;
const PORT = Number(env.PORT || 3000);
const HOST = env.HOST || '127.0.0.1';
const INVITE_CODE = env.INVITE_CODE || '';
const CREATE_ENABLED = env.CREATE_ENABLED === 'true';
const MC_EULA = env.MC_EULA === 'true';
const MEMORY = Number(env.SERVER_MEMORY_MB || 1024);
const MAX_SERVERS = Number(env.MAX_SERVERS || 1);
const JAVA = env.JAVA_BIN || 'java';
const JAR = path.join(__dirname, 'jar', 'server.jar');

// ---- storage (never served to the browser) ----
const DATA = path.resolve(env.DATA_DIR || path.join(__dirname, 'data'));
const DB = path.join(DATA, 'users.json');
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
const users = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : {};
function save() {
  fs.writeFileSync(DB + '.tmp', JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(DB + '.tmp', DB);
}

// ---- passwords and sessions ----
const hash = (password, salt) => new Promise((ok, fail) =>
  crypto.scrypt(password, salt, 64, (e, key) => e ? fail(e) : ok(key.toString('hex'))));
const sessions = new Map(); // token -> { name, expires }. Restarting logs everyone out.
const WEEK = 7 * 24 * 3600 * 1000;
const token = req => (req.headers.cookie || '').match(/(?:^|;\s*)sid=([a-f0-9]{64})/)?.[1];
function currentUser(req) {
  const s = sessions.get(token(req));
  return s && s.expires > Date.now() ? s.name : null;
}
const cookie = (value, age) =>
  `sid=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${env.HTTPS === 'true' ? '; Secure' : ''}`;

// Slows down password guessing: 10 tries per 10 minutes per address.
const tries = new Map();
function limited(req) {
  let ip = req.socket.remoteAddress;
  // Behind a local proxy (Caddy) the real address is the last forwarded one.
  if (/^(::1|127\.|::ffff:127\.)/.test(ip) && req.headers['x-forwarded-for'])
    ip = req.headers['x-forwarded-for'].split(',').pop().trim();
  const now = Date.now();
  const t = tries.get(ip);
  if (!t || t.reset < now) { tries.set(ip, { n: 1, reset: now + 600000 }); return false; }
  return ++t.n > 10;
}

// ---- Minecraft servers ----
const running = new Map(); // username -> { proc, log }
const logs = new Map();    // username -> last log text
const serverDir = name => path.join(DATA, 'servers', name);

function addLog(name, chunk) {
  logs.set(name, ((logs.get(name) || '') + chunk).slice(-8000));
}

function createServer(name) {
  const user = users[name];
  if (user.port) throw [409, 'You already have a server'];
  const taken = Object.values(users).map(u => u.port).filter(Boolean);
  if (taken.length >= MAX_SERVERS) throw [409, 'All server slots are full'];
  if (!MC_EULA) throw [503, 'The owner has not accepted the Minecraft EULA yet'];
  let port = 25565;
  while (taken.includes(port)) port++;
  const dir = serverDir(name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'eula.txt'), 'eula=true\n');
  fs.writeFileSync(path.join(dir, 'server.properties'),
    `server-port=${port}\nmax-players=10\nonline-mode=true\nmotd=CraftNest server of ${name}\n`);
  user.port = port;
  save();
}

function startServer(name) {
  if (!users[name].port) throw [404, 'Create a server first'];
  if (running.has(name)) throw [409, 'Already running'];
  if (!fs.existsSync(JAR)) throw [503, 'jar/server.jar is missing on the VPS'];
  logs.set(name, '');
  const proc = spawn(JAVA, [`-Xms${MEMORY}M`, `-Xmx${MEMORY}M`, '-jar', JAR, 'nogui'], { cwd: serverDir(name) });
  running.set(name, proc);
  proc.stdout.on('data', d => addLog(name, d));
  proc.stderr.on('data', d => addLog(name, d));
  proc.stdin.on('error', () => {});
  proc.on('error', e => { addLog(name, 'Could not start Java: ' + e.message + '\n'); running.delete(name); });
  proc.on('close', code => { addLog(name, `Server stopped (code ${code})\n`); running.delete(name); });
}

function sendCommand(name, command) {
  const proc = running.get(name);
  if (!proc) throw [409, 'Server is not running'];
  const line = String(command || '').replace(/[\r\n]/g, ' ').trim().slice(0, 200);
  if (line) proc.stdin.write(line + '\n');
}

// ---- web ----
const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'] };

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((ok, fail) => {
    let text = '';
    req.on('data', d => { text += d; if (text.length > 2000) { fail([413, 'Too large']); req.destroy(); } });
    req.on('end', () => {
      try { const v = JSON.parse(text); ok(v && typeof v === 'object' ? v : {}); }
      catch { fail([400, 'Bad request']); }
    });
  });
}

async function api(req, res, route) {
  const name = currentUser(req);
  if (req.method === 'GET' && route === 'me') return send(res, 200, { username: name });
  if (req.method === 'GET' && route === 'server') {
    if (!name) throw [401, 'Log in first'];
    const port = users[name].port;
    return send(res, 200, { exists: !!port, port, memory: MEMORY, running: running.has(name), log: logs.get(name) || '' });
  }
  if (req.method !== 'POST') throw [404, 'Not found'];
  // Only JSON is accepted, so other websites cannot post forms here.
  if (!String(req.headers['content-type']).startsWith('application/json')) throw [415, 'Bad request'];
  const body = await readBody(req);

  if (route === 'register' || route === 'login') {
    if (limited(req)) throw [429, 'Too many tries. Wait 10 minutes.'];
    const username = String(body.username || '').toLowerCase();
    const password = String(body.password || '');
    if (!/^[a-z0-9_]{3,20}$/.test(username) || password.length < 8 || password.length > 100)
      throw [400, 'Username: 3-20 letters, numbers or _. Password: 8+ characters.'];
    if (route === 'register') {
      if (!INVITE_CODE || body.invite !== INVITE_CODE) throw [403, 'Wrong invite code'];
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = await hash(password, salt);
      if (Object.hasOwn(users, username)) throw [409, 'Username is taken'];
      users[username] = { salt, hash: passwordHash };
      save();
    } else {
      const u = Object.hasOwn(users, username) ? users[username] : null;
      const h = await hash(password, u ? u.salt : 'no-such-user');
      if (!u || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) throw [401, 'Wrong username or password'];
    }
    const sid = crypto.randomBytes(32).toString('hex');
    sessions.set(sid, { name: username, expires: Date.now() + WEEK });
    return send(res, 200, { username }, { 'Set-Cookie': cookie(sid, WEEK / 1000) });
  }
  if (route === 'logout') {
    sessions.delete(token(req));
    return send(res, 200, {}, { 'Set-Cookie': cookie('', 0) });
  }

  if (!name) throw [401, 'Log in first'];
  if (route === 'server/create') {
    if (!CREATE_ENABLED) throw [503, 'Coming soon'];
    createServer(name);
  } else if (route === 'server/start') {
    if (!CREATE_ENABLED) throw [503, 'Coming soon'];
    startServer(name);
  } else if (route === 'server/stop') sendCommand(name, 'stop');
  else if (route === 'server/command') sendCommand(name, body.command);
  else throw [404, 'Not found'];
  send(res, 200, {});
}

http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0];
    if (url.startsWith('/api/')) return await api(req, res, url.slice(5));
    if (!Object.hasOwn(FILES, url)) return send(res, 404, { error: 'Not found' });
    const [file, type] = FILES[url];
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
    res.end(fs.readFileSync(path.join(__dirname, 'public', file)));
  } catch (e) {
    if (Array.isArray(e)) return send(res, e[0], { error: e[1] });
    console.error(e);
    send(res, 500, { error: 'Server error' });
  }
}).listen(PORT, HOST, () => console.log(`CraftNest on http://${HOST}:${PORT}`));

// Save the worlds before quitting.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  for (const proc of running.values()) proc.stdin.write('stop\n');
  const wait = setInterval(() => { if (!running.size) process.exit(0); }, 500);
  setTimeout(() => { clearInterval(wait); process.exit(0); }, 30000);
});
