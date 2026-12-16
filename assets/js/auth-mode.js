// Auth mode UI fallback: independent from Firebase module loading.
window.__authIsLogin = true;
window.toggleAuthMode = function(){
  window.__authIsLogin = !window.__authIsLogin;
  const login = window.__authIsLogin;
  const set = (id, value) => { const el=document.getElementById(id); if(el) el.textContent=value; };
  set("authTitle", login ? "LOGIN" : "DAFTAR");
  set("authSub", login ? "Masuk ke JB DANZ X DAPZ" : "Buat akun baru");
  set("authBtn", login ? "MASUK" : "DAFTAR");
  set("authToggle", login ? "Belum punya akun? Daftar" : "Sudah punya akun? Login");
  const confirm=document.getElementById("confirmPassGroup");
  if(confirm) confirm.style.display=login ? "none" : "block";
  const pass=document.getElementById("authPass");
  if(pass) pass.autocomplete=login ? "current-password" : "new-password";
};
