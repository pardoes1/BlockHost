const loginView=document.getElementById('loginView');
const dashboardView=document.getElementById('dashboardView');
const loginForm=document.getElementById('loginForm');
const modal=document.getElementById('comingSoonModal');
const logoutButton=document.getElementById('logoutButton');

function showDashboard(name,email){
  loginView.hidden=true; dashboardView.hidden=false; logoutButton.hidden=false;
  document.getElementById('profileName').textContent=name;
  document.getElementById('welcomeName').textContent=name;
  document.getElementById('avatar').textContent=(name.trim()[0]||'G').toUpperCase();
}
function showLogin(){
  loginView.hidden=false; dashboardView.hidden=true; logoutButton.hidden=true;
  sessionStorage.removeItem('blockhost-demo-user');
}
const saved=sessionStorage.getItem('blockhost-demo-user');
if(saved){try{const u=JSON.parse(saved);showDashboard(u.name,u.email)}catch{showLogin()}}
loginForm.addEventListener('submit',e=>{
  e.preventDefault();
  const name=document.getElementById('displayName').value.trim();
  const email=document.getElementById('email').value.trim();
  const password=document.getElementById('password').value;
  if(!name||!email||!password)return;
  // Demo-only session: deliberately do not save or transmit the password.
  sessionStorage.setItem('blockhost-demo-user',JSON.stringify({name,email}));
  document.getElementById('password').value='';
  showDashboard(name,email);
});
let modalOpener=null;
function openComingSoon(){
  modalOpener=document.activeElement;
  modal.hidden=false;
  document.getElementById('gotItButton').focus();
}
function closeComingSoon(){
  modal.hidden=true;
  if(modalOpener && typeof modalOpener.focus==='function') modalOpener.focus();
}
document.getElementById('createButton').addEventListener('click',openComingSoon);
document.getElementById('emptyCreateButton').addEventListener('click',openComingSoon);
document.getElementById('closeModal').addEventListener('click',closeComingSoon);
document.getElementById('gotItButton').addEventListener('click',closeComingSoon);
modal.addEventListener('click',e=>{if(e.target===modal)closeComingSoon()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeComingSoon()});
logoutButton.addEventListener('click',showLogin);
document.getElementById('serversNav').addEventListener('click',e=>{e.preventDefault();if(!dashboardView.hidden)openComingSoon()});
