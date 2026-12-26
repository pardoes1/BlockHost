const $ = id => document.getElementById(id);
let user = null, registering = false;

async function api(path, body) {
  const res = await fetch('/api/' + path, body === undefined ? {} :
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

function popup(title, text) {
  $('soon-title').textContent = title;
  $('soon-text').textContent = text;
  $('soon').showModal();
}

function show(me) {
  user = me.username;
  $('account-btn').textContent = user ? 'Log out (' + user + ')' : 'Log in';
  $('dashboard').hidden = !user;
}

async function refresh() {
  if (!user) return;
  try {
    const s = await api('server');
    $('status').textContent = s.exists
      ? 'Status: ' + (s.running ? 'running' : 'stopped') + '. Port: ' + s.port + '. RAM: ' + s.memory + ' MB.'
      : 'No server yet.';
    const box = $('console');
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
    box.textContent = s.log || '';
    if (atBottom) box.scrollTop = box.scrollHeight;
  } catch (e) { $('status').textContent = e.message; }
}

function setMode(register) {
  registering = register;
  $('auth-title').textContent = register ? 'Register' : 'Log in';
  $('auth-switch').textContent = register ? 'Have an account? Log in' : 'No account? Register';
  const invite = $('auth-form').elements.invite;
  invite.hidden = !register;
  invite.required = register;
  $('auth-error').textContent = '';
}

$('account-btn').onclick = async () => {
  if (!user) { setMode(false); return $('auth').showModal(); }
  await api('logout', {});
  show({ username: null });
};
$('auth-switch').onclick = () => setMode(!registering);
$('auth-close').onclick = () => $('auth').close();

$('auth-form').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  try {
    show(await api(registering ? 'register' : 'login', Object.fromEntries(new FormData(form))));
    form.reset();
    $('auth').close();
    $('dashboard').scrollIntoView();
    refresh();
  } catch (err) { $('auth-error').textContent = err.message; }
};

async function act(path, body) {
  try { await api(path, body); refresh(); }
  catch (e) { popup(e.message === 'Coming soon' ? 'Coming soon!' : 'Oops', e.message === 'Coming soon' ? 'Server creation is not available yet.' : e.message); }
}

document.querySelectorAll('[data-create]').forEach(b => b.onclick = () => {
  if (!user) { setMode(false); return $('auth').showModal(); }
  act('server/create', {});
});
document.querySelectorAll('[data-action]').forEach(b => b.onclick = () => act('server/' + b.dataset.action, {}));
$('command-form').onsubmit = e => {
  e.preventDefault();
  act('server/command', { command: $('command').value });
  $('command').value = '';
};

$('year').textContent = new Date().getFullYear();
api('me').then(me => { show(me); refresh(); }).catch(() => {});
setInterval(refresh, 3000);
