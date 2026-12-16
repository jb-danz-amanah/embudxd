import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, where, setDoc, getDoc, runTransaction, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyBn-eLRH8dkdBUMP0GKFnSHFxCZOCPRJzQ",authDomain:"planning-with-ai-e11db.firebaseapp.com",projectId:"planning-with-ai-e11db",storageBucket:"planning-with-ai-e11db.firebasestorage.app",messagingSenderId:"918139298892",appId:"1:918139298892:web:4462085a7429cb88c800e9"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const OWNER_EMAIL="owner@jbstore.com",WA_ADMIN1="6283117700295",WA_ADMIN2="6288268165787";
let categories=["ML","FF","PUBG","APK Premium","VIP MEMBER"],cheatCategories=["Free Fire","Mobile Legends","PUBG","Lainnya"],products=[],currentUser=null,userData=null,isLoginMode=window.__authIsLogin??true,currentFilter="all",currentCheatFilter="all",uploadedImage=null,globalDiscount=5,productsUnsub=null;
const $=id=>document.getElementById(id);
let loadingCount=0,loadingStartedAt=0,loadingFinishTimer=null,loadingExitTimer=null;
const loading=show=>{
  const screen=$("loading");
  if(show){
    if(loadingFinishTimer)clearTimeout(loadingFinishTimer);
    if(loadingExitTimer)clearTimeout(loadingExitTimer);
    loadingFinishTimer=loadingExitTimer=null;
    if(loadingCount===0){loadingStartedAt=Date.now();screen.classList.remove("leaving");screen.classList.add("show");}
    loadingCount++;
    return;
  }
  loadingCount=Math.max(0,loadingCount-1);
  if(loadingCount===0){
    const wait=Math.max(0,4200-(Date.now()-loadingStartedAt));
    loadingFinishTimer=setTimeout(()=>{
      if(loadingCount!==0)return;
      screen.classList.add("leaving");
      loadingExitTimer=setTimeout(()=>{if(loadingCount===0)screen.classList.remove("show","leaving");},720);
    },wait);
  }
};
const fridayPromoPercent=()=>{
  const now=new Date();if(now.getDay()!==5)return 0;
  const key=`${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}`;
  let hash=0;for(let i=0;i<key.length;i++)hash=(hash*31+key.charCodeAt(i))>>>0;
  return 5+(hash%11);
};
window.updateFridayPromoBanner=()=>{
  const el=$("fridayPromoBanner");if(!el)return;
  const pct=fridayPromoPercent();
  if(!pct){el.style.display="none";return;}
  el.style.display="block";
  el.innerHTML=`<b>⚡ PROMO JUMAT · DISKON ${pct}%</b><span>Diskon otomatis untuk produk akun. Tidak perlu kode voucher. Diskon terbesar yang berlaku akan digunakan.</span>`;
};
window.showToast=msg=>{const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove("show"),3000)};
const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=value=>Number(value||0).toLocaleString("id-ID");
const vipDuration=u=>{if(!u?.isPremium)return "";if(!u.premiumUntil)return "PERMANEN";const left=Math.max(0,Number(u.premiumUntil)-Date.now());return `${Math.ceil(left/86400000)} HARI`};
const VIP_TIERS={7:{name:"CLASSIC",discount:3},15:{name:"MEDIUM",discount:5},30:{name:"PREMIUM",discount:7},90:{name:"ELITE",discount:9},180:{name:"ULTIMATE",discount:11},365:{name:"LEGEND",discount:12}};
const vipTierFor=u=>{if(!u?.isPremium)return null;const days=Number(u.vipDays)||0;return VIP_TIERS[days]||({name:u.vipTier||"VIP",discount:Number(u.vipDiscountPercent)||3})};
const vipDiscountFor=p=>{if(!p||p.type==="file"||!userData?.isPremium)return 0;const tier=vipTierFor(userData);return Math.max(0,Math.min(12,Number(userData.vipDiscountPercent??tier?.discount)||0))};
window.setProductType=type=>{const file=type==="file";$("productType").value=file?"file":"product";$("typeProductBtn").classList.toggle("active",!file);$("typeFileBtn").classList.toggle("active",file);$("productFields").style.display=file?"none":"block";$("fileFields").style.display=file?"block":"none";$("sheetTitle").textContent=file?"TAMBAH FILE":"TAMBAH PRODUK"};
window.toggleAuthMode=()=>{isLoginMode=!isLoginMode;window.__authIsLogin=isLoginMode;$("authTitle").textContent=isLoginMode?"LOGIN":"DAFTAR";$("authSub").textContent=isLoginMode?"Masuk ke JB DANZ X DAPZ":"Buat akun baru";$("authBtn").textContent=isLoginMode?"MASUK":"DAFTAR";$("authToggle").textContent=isLoginMode?"Belum punya akun? Daftar":"Sudah punya akun? Login";$("confirmPassGroup").style.display=isLoginMode?"none":"block"};
window.handleAuth=async()=>{const email=$("authEmail").value.trim(),pass=$("authPass").value,verify=$("authPassVerif").value;if(!email||!pass)return showToast("⚠️ Email dan password wajib diisi!");if(!isLoginMode&&pass.length<6)return showToast("⚠️ Password minimal 6 karakter");if(!isLoginMode&&!verify)return showToast("⚠️ Ulangi password kamu!");if(!isLoginMode&&pass!==verify)return showToast("⚠️ Password tidak cocok");loading(true);try{if(isLoginMode){await signInWithEmailAndPassword(auth,email,pass)}else{await createUserWithEmailAndPassword(auth,email,pass)}}catch(e){const messages={"auth/invalid-email":"Format email tidak valid.","auth/user-not-found":"Akun belum terdaftar.","auth/wrong-password":"Password salah.","auth/invalid-credential":"Email atau password salah.","auth/email-already-in-use":"Email sudah terdaftar. Silakan login.","auth/weak-password":"Password minimal 6 karakter.","auth/network-request-failed":"Koneksi gagal. Periksa internet lalu coba lagi.","auth/operation-not-allowed":"Login email/password belum diaktifkan di Firebase Authentication.","auth/too-many-requests":"Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.","auth/user-disabled":"Akun ini dinonaktifkan di Firebase Authentication.","auth/invalid-api-key":"Konfigurasi Firebase API key tidak valid."};showToast("❌ "+(messages[e.code]||e.message||"Gagal autentikasi"));console.error("Auth error:",e.code,e.message)}finally{loading(false)}};
window.handleLogout=async()=>{if(await uiConfirm("Yakin mau keluar?","Keluar akun"))await signOut(auth)};
onAuthStateChanged(auth,async user=>{loading(true);try{if(!user){currentUser=null;userData=null;$("screenApp").classList.remove("active");$("screenSetup").classList.remove("active");$("screenAuth").classList.add("active");document.body.style.backgroundImage="radial-gradient(circle at 50% 0%,#1a0b2e 0%,transparent 50%)";return}currentUser=user;const ref=doc(db,"users",user.uid),snap=await getDoc(ref);if(!snap.exists()||!snap.data().username){$("screenAuth").classList.remove("active");$("screenSetup").classList.add("active");$("screenApp").classList.remove("active");return}userData=snap.data();if(!userData.userId){try{await updateDoc(ref,{userId:user.uid});userData.userId=user.uid;}catch(uidError){console.warn("UID update:",uidError)}}if(userData.isHidden){await signOut(auth);showToast("❌ Akun kamu dinonaktifkan Owner.");return}if(userData.isPremium&&userData.premiumUntil&&Date.now()>=userData.premiumUntil){await updateDoc(ref,{isPremium:false,premiumUntil:null,vipDays:null,vipTier:null,vipDiscountPercent:null});userData.isPremium=false;userData.premiumUntil=null}document.body.style.backgroundImage=userData.wallpaper?`url("${userData.wallpaper}")`:"radial-gradient(circle at 50% 0%,#1a0b2e 0%,transparent 50%)";await loadApp();ensureInboxButton();checkGlobalWarning();if(userData.welcomeSeen!==true)window.showWelcomeGuide?.()}catch(e){console.error(e);showToast("❌ Gagal memuat akun: "+e.message)}finally{loading(false)}});
window.saveUsername=async()=>{const name=$("setupName").value.trim();if(name.length<3)return showToast("⚠️ Nama minimal 3 huruf");loading(true);try{const q=query(collection(db,"users"),where("username","==",name)),found=await getDocs(q);if(!found.empty)return showToast("❌ Nama sudah dipakai!");const welcomeVipDays=1+Math.floor(Math.random()*3),joinedAt=Date.now(),premiumUntil=joinedAt+welcomeVipDays*86400000;userData={username:name,email:currentUser.email,userId:currentUser.uid,joinedAt,isPremium:true,premiumUntil,vipDays:welcomeVipDays,vipTier:"WELCOME",vipDiscountPercent:3,welcomeVipDays,totalBought:0,isHidden:false,welcomeSeen:false};await setDoc(doc(db,"users",currentUser.uid),userData);await loadApp();showToast(`🎁 VIP GRATIS ${welcomeVipDays} HARI AKTIF!`);window.showWelcomeGuide?.()}catch(e){showToast("❌ Gagal: "+e.message)}finally{loading(false)}};
async function loadApp(){try{await ensurePublicId();const s=await getDoc(doc(db,"settings","config"));if(s.exists()){const cfg=s.data();globalDiscount=Number(cfg.discountPercent??5);if(Array.isArray(cfg.categories)&&cfg.categories.length)categories=cfg.categories;if(Array.isArray(cfg.cheatCategories)&&cfg.cheatCategories.length)cheatCategories=cfg.cheatCategories}}catch(e){console.warn(e)}$("screenAuth").classList.remove("active");$("screenSetup").classList.remove("active");$("screenApp").classList.add("active");$("profileName").innerHTML=escapeHTML(userData.username)+(userData.isPremium?` <span class="badge-vip vip-inline">VIP ${vipTierFor(userData)?.name||"MEMBER"} <small class="vip-days">${vipDuration(userData)}</small></span>`:"");$("profileEmail").textContent=currentUser.email;if($("profileUserId"))$("profileUserId").textContent="ID USER: "+(userData.userId||"-");$("profileAvatar").innerHTML=userData.profilePic?`<img src="${userData.profilePic}" alt="Foto profil">`:`<span>${escapeHTML(userData.username.charAt(0).toUpperCase())}</span>`;const owner=currentUser.email===OWNER_EMAIL;$("fabAdd").style.display=owner?"block":"none";$("navDashboard").style.display=owner?"flex":"none";$("fCategory").innerHTML=categories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("fFileCategory").innerHTML=cheatCategories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("cheatChips").innerHTML="";renderCheatChips();$("chipsContainer").innerHTML=[["all","Semua"],["ready","Ready"],["sold","Sold"],...categories.map(c=>[c,c])].map(([v,l],i)=>`<div class="chip ${i===0?"active":""}" onclick="window.setFilter('${escapeHTML(v)}',this)">${escapeHTML(l)}</div>`).join("");window.switchTab("Katalog");await loadProducts();window.updateFridayPromoBanner?.()}
window.switchTab=tab=>{if(tab==="Dashboard"&&currentUser?.email!==OWNER_EMAIL)return showToast("Akses ditolak");["Katalog","Riwayat","Profil","Dashboard"].forEach(t=>{const p=$("tab"+t),n=$("nav"+t);if(p)p.style.display="none";if(n)n.classList.remove("active")});$("tab"+tab).style.display="flex";$("nav"+tab).classList.add("active");$("fabAdd").style.display=tab==="Katalog"&&currentUser?.email===OWNER_EMAIL?"block":"none";if(tab==="Dashboard")openOwnerDashboard()};
async function loadProducts(){try{if(productsUnsub)return;productsUnsub=onSnapshot(collection(db,"products"),snap=>{products=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0));renderGrid()},e=>{console.error(e);showToast("❌ Katalog gagal disinkronkan: "+e.message);productsUnsub=null})}catch(e){console.error(e);showToast("❌ Gagal memuat katalog: "+e.message)}}
window.renderGrid=()=>{const grid=$("productGrid"),fileGrid=$("fileGrid");grid.innerHTML="";const list=products.filter(p=>p.type!=="file"&&p.type!=="panel"&&(currentFilter==="all"||(currentFilter==="ready"||currentFilter==="sold"?p.status===currentFilter:p.category===currentFilter)));const files=products.filter(p=>p.type==="file"&&(currentCheatFilter==="all"||p.category===currentCheatFilter));$("fileCount").textContent=`${files.length} FILE`;fileGrid.innerHTML="";if(!files.length)fileGrid.innerHTML='<div class="file-empty">Belum ada file.</div>';files.forEach(p=>{const item=document.createElement("div");item.className="file-item";item.innerHTML=`<span class="file-icon">▣</span><span class="file-name">${escapeHTML(p.title)}</span>`;item.onclick=()=>currentUser?.email===OWNER_EMAIL?window.openSheet(p.id):openDetail(p.id);fileGrid.appendChild(item)});if(!list.length){grid.innerHTML='<div style="grid-column:1/-1;text-align:center;padding:28px;color:var(--muted)">Katalog produk kosong.</div>';return}list.forEach(p=>{const card=document.createElement("div");card.className="card";card.onclick=()=>currentUser?.email===OWNER_EMAIL?window.openSheet(p.id):openDetail(p.id);const dp=Math.max(vipDiscountFor(p),Number(userData?.personalDiscount?.active?userData.personalDiscount.percent:0)||0,fridayPromoPercent()),price=dp>0?`<div class="card-price discount"><span>Rp ${money(p.price)}</span><span>Rp ${money(Number(p.price||0)*(1-dp/100))}</span></div>`:`<div class="card-price">Rp ${money(p.price)}</div>`;card.innerHTML=`${p.image?`<img src="${p.image}" class="card-img" alt="">`:'<div class="card-img-empty">🎮</div>'}<div class="badge-status ${p.status==="ready"?"ready":"sold"}">${p.status==="ready"?"READY":"SOLD"}</div><div class="card-body"><div class="card-title">${escapeHTML(p.title)}</div>${price}<div class="product-inventory"><span>Stok: ${money(p.stock??0)}</span><span>Sold: ${money(p.sold??0)}</span></div></div>`;grid.appendChild(card)})};
window.setFilter=(f,el)=>{currentFilter=f;document.querySelectorAll("#chipsContainer .chip").forEach(c=>c.classList.remove("active"));if(el)el.classList.add("active");renderGrid()};window.setCheatFilter=(f,el)=>{currentCheatFilter=f;document.querySelectorAll("#cheatChips .chip").forEach(c=>c.classList.remove("active"));if(el)el.classList.add("active");renderGrid()};
window.renderCheatChips=()=>{const wrap=$("cheatChips");if(!wrap)return;wrap.innerHTML="";[["all","Semua Cheat"],...cheatCategories.map(c=>[c,c])].forEach(([value,label],i)=>{const chip=document.createElement("button");chip.type="button";chip.className="chip"+((currentCheatFilter===value)?" active":"");chip.textContent=label;chip.addEventListener("click",()=>window.setCheatFilter(value,chip));wrap.appendChild(chip)})};

window.openOwnerDashboard=async()=>{if(currentUser?.email!==OWNER_EMAIL)return showToast("Akses ditolak");$("ownerBody").innerHTML=`<div class="owner-panel-card"><div class="owner-panel-title">DISKON VIP</div><div class="owner-panel-row"><input type="number" id="inputDiskon" class="form-control" min="0" max="25" placeholder="0 = acak kecil"><button class="btn-mini vip" onclick="window.simpanDiskon()">SIMPAN</button></div><div class="voucher-meta">Diskon produk mahal lebih besar. Isi 0 untuk diskon acak maksimal 8%.</div></div><div class="owner-panel-card"><div class="owner-panel-title">KELOLA LIST PRODUK</div><div class="owner-panel-row"><input id="newCategory" class="form-control" placeholder="Nama list baru"><button class="btn-mini vip" onclick="window.addCategory()">TAMBAH</button></div><div id="categoryList" class="category-pills"></div></div><div class="owner-panel-card"><div class="owner-panel-title">KELOLA LIST CHEAT</div><div class="owner-panel-row"><input id="newCheatCategory" class="form-control" placeholder="Nama list cheat"><button class="btn-mini vip" onclick="window.addCheatCategory()">TAMBAH</button></div><div id="cheatCategoryList" class="category-pills"></div></div><div class="owner-panel-card"><div class="owner-panel-title">BUAT KODE DISKON</div><label class="form-label">KODE VOUCHER</label><input id="voucherCode" class="form-control" placeholder="CONTOH: DANZ20"><div class="owner-panel-row" style="margin-top:8px"><div style="flex:1"><label class="form-label">DISKON (%)</label><input id="voucherPercent" type="number" class="form-control" placeholder="20"></div><div style="flex:1"><label class="form-label">BATAS PAKAI</label><input id="voucherMax" type="number" class="form-control" placeholder="0 = bebas"></div></div><div class="owner-panel-row" style="margin-top:8px"><div style="flex:1"><label class="form-label">UNTUK</label><select id="voucherAudience" class="form-control"><option value="all">Semua user</option><option value="regular">Reguler</option><option value="vip">VIP</option></select></div><div style="flex:1"><label class="form-label">KADALUARSA</label><input id="voucherExpiry" type="date" class="form-control"></div></div><button class="btn-main" onclick="window.createVoucher()">SIMPAN VOUCHER</button><div id="voucherList"></div></div><div class="owner-panel-card"><div class="owner-panel-title">KIRIM WARNING KE SEMUA USER</div><textarea id="ownerWarningText" class="form-control" rows="3" placeholder="Tulis pesan peringatan..."></textarea><div class="owner-panel-row" style="margin-top:8px"><button class="btn-mini vip" onclick="window.sendGlobalWarning()">KIRIM WARNING</button><button class="btn-mini del" onclick="window.clearGlobalWarning()">HAPUS WARNING</button></div></div><div class="owner-panel-title">KELOLA USER</div><input id="ownerUserSearch" class="form-control owner-user-search" placeholder="Cari nama, email, atau ID user..." oninput="renderOwnerUsersList()"><div id="userListContainer">Memuat data user...</div>`;try{const setting=await getDoc(doc(db,"settings","config"));if(setting.exists())$("inputDiskon").value=setting.data().discountPercent??5;renderCategoryManager();const vouchers=await getDocs(collection(db,"vouchers"));let vh="";vouchers.forEach(d=>{const v=d.data();vh+=`<div class="voucher-card"><strong>${escapeHTML(v.code||d.id)}</strong> • ${Number(v.percent)||0}%<div class="voucher-meta">${escapeHTML(v.audience||"all")} · Terpakai ${Number(v.usedCount||0)}${v.maxUses?"/"+v.maxUses:"/∞"} · ${v.expiresAt?new Date(v.expiresAt).toLocaleDateString("id-ID"):"Tanpa batas"}</div><button class="btn-mini del" style="margin-top:7px" onclick="window.deleteVoucher('${d.id}')">HAPUS</button></div>`});$("voucherList").innerHTML=vh||'<div class="voucher-meta">Belum ada voucher.</div>';const snap=await getDocs(collection(db,"users"));let html="";snap.forEach(d=>{const u=d.data();if(u.isHidden||u.email===OWNER_EMAIL)return;html+=`<div class="owner-user-card"><div class="owner-user-top"><div class="owner-user-avatar">${escapeHTML((u.username||"U").charAt(0).toUpperCase())}</div><div class="owner-user-info"><div class="name">${escapeHTML(u.username||"Tanpa Nama")}</div><div class="email">${escapeHTML(u.email||"Email kosong")}</div><div class="email" style="color:#fbbf24;word-break:break-all">ID: ${escapeHTML(u.userId||"-")}</div></div></div><div class="owner-user-meta"><span class="user-tag">${u.isPremium?"MEMBER VIP":"MEMBER REGULER"}</span>${u.isPremium?`<span class="user-tag vip">VIP ${escapeHTML(u.vipTier||vipTierFor(u)?.name||"MEMBER")} • ${vipDuration(u)}</span>`:""}<span class="user-tag">Gabung ${u.joinedAt?new Date(u.joinedAt).toLocaleDateString("id-ID"):"-"}</span></div><div class="owner-user-actions"><button class="btn-mini vip" onclick="window.handleVipButton('${d.id}',${!!u.isPremium})">${u.isPremium?"CABUT VIP":"BERI VIP"}</button><button class="btn-mini" onclick="window.inspectUser('${d.id}')">PERIKSA</button><button class="btn-mini" onclick="window.openAddHistory('${d.id}')">+ RIWAYAT</button><button class="btn-mini del" onclick="window.deleteUser('${d.id}')">NONAKTIFKAN</button></div></div>`});$("userListContainer").innerHTML=html||'<div style="color:var(--muted)">Belum ada user.</div>'}catch(e){$("ownerBody").insertAdjacentHTML("beforeend",`<p style="color:#ef4444">Gagal memuat: ${escapeHTML(e.message)}</p>`)}}; 
window.renderCategoryManager=()=>{$("categoryList").innerHTML=categories.map((c,i)=>`<span class="category-pill">${escapeHTML(c)} <button style="background:none;border:0;color:#f87171" onclick="window.removeCategory(${i})">×</button></span>`).join("");const el=$("cheatCategoryList");if(el)el.innerHTML=cheatCategories.map((c,i)=>`<span class="category-pill">${escapeHTML(c)} <button style="background:none;border:0;color:#f87171" onclick="window.removeCheatCategory(${i})">×</button></span>`).join("")};
window.addCheatCategory=async()=>{const n=$("newCheatCategory").value.trim();if(!n)return showToast("Nama list cheat wajib diisi");if(cheatCategories.some(x=>x.toLowerCase()===n.toLowerCase()))return showToast("List sudah ada");cheatCategories.push(n);await setDoc(doc(db,"settings","config"),{cheatCategories},{merge:true});$("fFileCategory").innerHTML=cheatCategories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("newCheatCategory").value="";$("cheatChips").innerHTML="";renderCheatChips();renderCategoryManager();showToast("List cheat ditambahkan")};
window.removeCheatCategory=async i=>{const n=cheatCategories[i];if(products.some(p=>p.type==="file"&&p.category===n))return showToast("List masih dipakai file");cheatCategories.splice(i,1);if(!cheatCategories.includes(currentCheatFilter))currentCheatFilter="all";await setDoc(doc(db,"settings","config"),{cheatCategories},{merge:true});$("fFileCategory").innerHTML=cheatCategories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");renderCategoryManager();showToast("List cheat dihapus")};
window.addCategory=async()=>{const name=$("newCategory").value.trim();if(!name)return showToast("Nama list wajib diisi");if(categories.some(c=>c.toLowerCase()===name.toLowerCase()))return showToast("List sudah ada");categories.push(name);await setDoc(doc(db,"settings","config"),{categories},{merge:true});$("fCategory").innerHTML=categories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("fFileCategory").innerHTML=cheatCategories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("cheatChips").innerHTML="";renderCheatChips();$("newCategory").value="";renderCategoryManager();showToast("List ditambahkan")};
window.removeCategory=async i=>{const name=categories[i];if(products.some(p=>p.type!=="file"&&p.category===name))return showToast("List masih dipakai produk");categories.splice(i,1);await setDoc(doc(db,"settings","config"),{categories},{merge:true});$("fCategory").innerHTML=categories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("fFileCategory").innerHTML=cheatCategories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");$("cheatChips").innerHTML="";renderCheatChips();renderCategoryManager();showToast("List dihapus")};
window.createVoucher=async()=>{const code=$("voucherCode").value.trim().toUpperCase(),percent=Number($("voucherPercent").value),max=Number($("voucherMax").value||0),audience=$("voucherAudience").value,date=$("voucherExpiry").value;if(!/^[A-Z0-9_-]{3,24}$/.test(code))return showToast("Kode 3-24 karakter");if(!Number.isFinite(percent)||percent<1||percent>90)return showToast("Diskon voucher 1-90%");try{await setDoc(doc(db,"vouchers",code),{code,percent,audience,maxUses:max>0?max:null,usedCount:0,expiresAt:date?new Date(date+"T23:59:59").getTime():null,active:true,createdAt:Date.now()});showToast("Voucher dibuat");await openOwnerDashboard()}catch(e){showToast(e.message)}};
window.deleteVoucher=async id=>{if(!await uiConfirm("Hapus voucher ini?","Hapus voucher"))return;try{await deleteDoc(doc(db,"vouchers",id));await openOwnerDashboard()}catch(e){showToast(e.message)}};
window.simpanDiskon=async()=>{const n=Number($("inputDiskon").value);if(!Number.isFinite(n)||n<0||n>25)return showToast("⚠️ Diskon VIP maksimal 25%!");loading(true);try{await setDoc(doc(db,"settings","config"),{discountPercent:n},{merge:true});globalDiscount=n;showToast("✅ Diskon "+n+"% disimpan!");renderGrid()}catch(e){showToast("❌ "+e.message)}finally{loading(false)}};
let vipTargetUid=null;window.grantPremium=async uid=>{if(currentUser?.email!==OWNER_EMAIL)return;vipTargetUid=uid;$("sheetOverlay").classList.add("show");$("vipSheet").classList.add("show")};window.closeVipSheet=()=>{$("vipSheet").classList.remove("show");if(!["bottomSheet","detailSheet","settingsSheet","resetPassSheet","ownerSheet"].some(id=>$(id).classList.contains("show")))$("sheetOverlay").classList.remove("show")};window.confirmGrantVip=async days=>{if(currentUser?.email!==OWNER_EMAIL||!vipTargetUid)return;try{await updateDoc(doc(db,"users",vipTargetUid),{isPremium:true,premiumUntil:Date.now()+days*86400000});showToast("✅ VIP "+days+" hari berhasil diberikan!");window.closeVipSheet();vipTargetUid=null;await openOwnerDashboard()}catch(e){showToast("❌ "+e.message)}};
window.togglePremium=async(uid,status)=>{if(currentUser?.email!==OWNER_EMAIL)return;try{await updateDoc(doc(db,"users",uid),{isPremium:status,premiumUntil:null,vipDays:null,vipTier:null,vipDiscountPercent:null});showToast(status?"✅ VIP diaktifkan":"✅ VIP berhasil dicabut!");await openOwnerDashboard()}catch(e){showToast("❌ "+e.message)}};
window.handleVipButton=(uid,isVip)=>isVip?togglePremium(uid,false):grantPremium(uid);
window.deleteUser=async uid=>{if(currentUser?.email!==OWNER_EMAIL||!await uiConfirm("Sembunyikan user ini dari daftar? Data akun tidak dihapus.","Nonaktifkan user"))return;try{await updateDoc(doc(db,"users",uid),{isHidden:true});showToast("User disembunyikan");await openOwnerDashboard()}catch(e){showToast("❌ "+e.message)}};
window.closeOwnerDashboard=()=>{$("ownerSheet").classList.remove("show");$("sheetOverlay").classList.remove("show")};
window.openSheet=(id=null)=>{$("sheetOverlay").classList.add("show");$("bottomSheet").classList.add("show");$("editId").value=id||"";$("fTitle").value="";$("fPrice").value="";$("fCategory").value=categories[0];$("fStatus").value="ready";$("fStock").value="0";$("fSold").value="0";$("fLinkName").value="";$("fLinkUrl").value="";$("fFileTitle").value="";$("fFilePrice").value="";$("fFileCategory").value=cheatCategories[0]||"";$("fFileLinkName").value="";$("fFileLinkUrl").value="";$("specContainer").innerHTML="";$("fPreview").style.display="none";$("uploadPlaceholder").style.display="block";$("fFile").value="";uploadedImage=null;$("btnDelete").style.display="none";$("btnDuplicate").style.display="none";$("typeSwitch").style.display="flex";window.setProductType("product");if(id){const p=products.find(x=>x.id===id);if(!p)return showToast("Produk tidak ditemukan");$("typeSwitch").style.display="none";if(p.type==="file"){window.setProductType("file");$("sheetTitle").textContent="EDIT FILE";$("fFileTitle").value=p.title||"";$("fFilePrice").value=p.price??"";$("fFileCategory").value=p.category||cheatCategories[0]||"";$("fFileLinkName").value=p.link?.name||"";$("fFileLinkUrl").value=p.link?.url||""}else{$("sheetTitle").textContent="EDIT PRODUK";$("fTitle").value=p.title||"";$("fPrice").value=p.price??"";$("fCategory").value=p.category||categories[0];$("fStatus").value=p.status||"ready";$("fStock").value=Number(p.stock)||0;$("fSold").value=Number(p.sold)||0;$("fLinkName").value=p.link?.name||"";$("fLinkUrl").value=p.link?.url||"";if(p.image){uploadedImage=p.image;$("fPreview").src=p.image;$("fPreview").style.display="block";$("uploadPlaceholder").style.display="none"};(Array.isArray(p.specs)&&p.specs.length?p.specs:[{}]).forEach(s=>window.addSpecRow(s.key||"",s.val||""))}$("btnDelete").style.display="block";$("btnDuplicate").style.display="block"}else{$("sheetTitle").textContent="TAMBAH PRODUK";window.addSpecRow()}};
window.closeSheet=()=>{$("bottomSheet").classList.remove("show");$("sheetOverlay").classList.remove("show")};
window.closeAllSheets=()=>{["bottomSheet","detailSheet","settingsSheet","resetPassSheet","ownerSheet","vipSheet"].forEach(id=>$(id).classList.remove("show"));$("sheetOverlay").classList.remove("show")};
window.addSpecRow=(key="",val="")=>{const row=document.createElement("div");row.className="spec-row";const a=document.createElement("input"),b=document.createElement("input"),del=document.createElement("button");a.className="spec-key";a.placeholder="Cth: Rank";a.value=key;b.className="spec-val";b.placeholder="Cth: Mythic";b.value=val;del.className="btn-del-spec";del.textContent="X";del.type="button";del.onclick=()=>row.remove();row.append(a,b,del);$("specContainer").appendChild(row)};
window.handleFile=input=>{const file=input.files?.[0];if(!file)return;if(!file.type.startsWith("image/"))return showToast("Pilih file gambar");showToast("⏳ Mengkompres...");const reader=new FileReader();reader.onload=e=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");let w=img.width,h=img.height,max=800;if(w>h&&w>max){h*=max/w;w=max}else if(h>max){w*=max/h;h=max}c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);let q=.7,data=c.toDataURL("image/jpeg",q);while(data.length>900000&&q>.2){q-=.1;data=c.toDataURL("image/jpeg",q)}uploadedImage=data;$("fPreview").src=data;$("fPreview").style.display="block";$("uploadPlaceholder").style.display="none"};img.src=e.target.result};reader.readAsDataURL(file)};
window.saveProduct=async()=>{if(currentUser?.email!==OWNER_EMAIL)return showToast("Akses ditolak");const id=$("editId").value,type=$("productType").value;let title,price,data;if(type==="file"){title=$("fFileTitle").value.trim();const v=$("fFilePrice").value,linkName=$("fFileLinkName").value.trim(),linkUrl=$("fFileLinkUrl").value.trim();if(!title)return showToast("⚠️ Nama file wajib diisi!");if(v===""||!Number.isFinite(Number(v))||Number(v)<0)return showToast("⚠️ Harga file tidak valid!");if((linkName&&!linkUrl)||(!linkName&&linkUrl))return showToast("Isi nama dan URL link, atau kosongkan keduanya");if(linkUrl&&!/^https?:\/\//i.test(linkUrl))return showToast("URL harus diawali http:// atau https://");price=Number(v);data={type:"file",title,price,category:$("fFileCategory").value||cheatCategories[0]||"Lainnya",status:"ready",link:linkName&&linkUrl?{name:linkName,url:linkUrl}:null,createdAt:Date.now()}}else{title=$("fTitle").value.trim();const priceInput=$("fPrice").value,category=$("fCategory").value,status=$("fStatus").value,linkName=$("fLinkName").value.trim(),linkUrl=$("fLinkUrl").value.trim();if(!title)return showToast("⚠️ Judul wajib diisi!");if(priceInput!==""&&(!Number.isFinite(Number(priceInput))||Number(priceInput)<0))return showToast("⚠️ Harga tidak valid!");const specs=[];document.querySelectorAll("#specContainer .spec-row").forEach(row=>{const k=row.querySelector(".spec-key")?.value.trim(),v=row.querySelector(".spec-val")?.value.trim();if(k||v)specs.push({key:k,val:v})});if((linkName&&!linkUrl)||(!linkName&&linkUrl))return showToast("Isi nama dan URL link, atau kosongkan keduanya");if(linkUrl&&!/^https?:\/\//i.test(linkUrl))return showToast("URL harus diawali http:// atau https://");price=Number(priceInput)||0;data={type:"product",title,price,category,status,stock:Math.max(0,Math.floor(Number($("fStock").value)||0)),sold:Math.max(0,Math.floor(Number($("fSold").value)||0)),specs,image:uploadedImage||null,link:linkName&&linkUrl?{name:linkName,url:linkUrl}:null}}loading(true);try{if(id){delete data.createdAt;await updateDoc(doc(db,"products",id),data);showToast(type==="file"?"✅ File diperbarui!":"✅ Produk berhasil diperbarui!")}else{data.createdAt=Date.now();await addDoc(collection(db,"products"),data);showToast(type==="file"?"✅ File ditambahkan!":"✅ Produk berhasil ditambahkan!")}window.closeSheet();await loadProducts()}catch(e){console.error(e);showToast("❌ Gagal menyimpan: "+e.message)}finally{loading(false)}};
window.duplicateProduct=async()=>{if(currentUser?.email!==OWNER_EMAIL)return showToast("Akses ditolak");const id=$("editId").value,p=products.find(x=>x.id===id);if(!p)return showToast("Produk tidak ditemukan");if(!await uiConfirm("Buat salinan produk ini? Foto, spesifikasi, kategori, harga, dan link akan ikut disalin.","Duplikat produk"))return;loading(true);try{const copy={...p};delete copy.id;copy.title=(p.title||"Produk")+" (Salinan)";copy.createdAt=Date.now();await addDoc(collection(db,"products"),copy);showToast("Salinan berhasil dibuat. Silakan edit nama/harga jika perlu.");window.closeSheet();await loadProducts()}catch(e){console.error(e);showToast("Gagal menduplikat: "+e.message)}finally{loading(false)}};
window.deleteProduct=async()=>{const id=$("editId").value;if(!id||currentUser?.email!==OWNER_EMAIL||!await uiConfirm("Hapus akun ini permanen?","Hapus produk"))return;loading(true);try{await deleteDoc(doc(db,"products",id));showToast("🗑️ Dihapus");window.closeSheet();await loadProducts()}catch(e){showToast("❌ "+e.message)}finally{loading(false)}};
window.openDetail=id=>{const p=products.find(x=>x.id===id);if(!p)return;const isFile=p.type==="file",specs=Array.isArray(p.specs)?p.specs:[],price=Number(p.price)||0,vipPct=Math.max(userData?.isPremium&&!isFile?vipDiscountFor(p):0,(userData?.personalDiscount?.active?Number(userData.personalDiscount.percent):0)||0,(!isFile?fridayPromoPercent():0)),order=`JB-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;let appliedVoucher=null;let voucherCounted=false;
$("detailBody").innerHTML=`${!isFile&&p.image?`<img src="${p.image}" class="detail-img">`:""}<div class="detail-title">${escapeHTML(p.title)}</div>${!isFile?`<div class="product-inventory detail-inventory"><span>Stok: ${money(p.stock??0)}</span><span>Sold: ${money(p.sold??0)}</span></div>`:""}<div id="detailPrice" class="detail-price">Rp ${money(price)}</div>${isFile?'<div class="detail-specs">FILE CHEAT</div>':`<div class="detail-specs">${specs.map(s=>`<div class="detail-spec-row">${s.key?`<span class="k">${escapeHTML(s.key)}</span>`:""}${s.val?`<span class="v">${escapeHTML(s.val)}</span>`:""}</div>`).join("")||"Tidak ada spesifikasi."}</div>`}${p.link?.url?`<a href="${escapeHTML(p.link.url)}" target="_blank" rel="noopener" class="btn-link">${escapeHTML(p.link.name||"Link tambahan")}</a>`:""}<div class="voucher-box"><label class="form-label">KODE DISKON</label><input id="voucherInput" class="form-control" placeholder="Masukkan kode voucher"><button class="btn-mini vip" id="applyVoucherBtn" style="width:100%;margin-top:8px">GUNAKAN KODE</button><div id="voucherStatus" class="voucher-status">Diskon VIP: ${vipPct}% · VIP hanya berlaku untuk produk akun, bukan file cheat. Diskon terbesar yang dipakai.</div></div><div class="wa-btns"><button class="btn-wa-1" id="wa1">QRIS · Admin 1</button><button class="btn-wa-2" id="wa2">QRIS · Admin 2</button></div>`;
const refresh=()=>{const vp=appliedVoucher?Number(appliedVoucher.percent)||0:0,best=Math.max(vipPct,vp),total=Math.round(price*(1-best/100));$("detailPrice").innerHTML=best?`<span style="text-decoration:line-through;font-size:18px;color:#ef4444">Rp ${money(price)}</span><br>Rp ${money(total)} <small style="font-size:16px;color:var(--vip)">(-${best}%)</small>`:`Rp ${money(price)}`;return {best,total}};
$("applyVoucherBtn").onclick=async()=>{const code=$("voucherInput").value.trim().toUpperCase();if(!code)return showToast("Masukkan kode voucher");try{const snap=await getDoc(doc(db,"vouchers",code));if(!snap.exists())throw new Error("Kode voucher tidak ditemukan");const v=snap.data();if(v.active===false)throw new Error("Voucher tidak aktif");if(v.expiresAt&&Date.now()>Number(v.expiresAt))throw new Error("Voucher kedaluwarsa");if(v.maxUses&&Number(v.usedCount||0)>=Number(v.maxUses))throw new Error("Kuota voucher habis");if(v.audience==="vip"&&!userData?.isPremium)throw new Error("Voucher khusus VIP");if(v.audience==="regular"&&userData?.isPremium)throw new Error("Voucher khusus member reguler");appliedVoucher={id:code,...v};const {best}=refresh();$("voucherStatus").textContent=`Kode ${code} aktif. Diskon terbaik ${best}%.`;showToast("Voucher berhasil digunakan")}catch(e){appliedVoucher=null;refresh();$("voucherStatus").textContent=e.message;showToast(e.message)}};
const send=async admin=>{
 if($('wa1').disabled||$('wa2').disabled)return;
 $('wa1').disabled=true;$('wa2').disabled=true;
 const {best,total}=refresh();
 if(total<1000){$('wa1').disabled=false;$('wa2').disabled=false;return showToast('Nominal minimal pembayaran QRIS Rp 1.000.');}
 const adminLabel=Number(admin)===Number(WA_ADMIN1)?'Admin 1':'Admin 2';
 const voucherText=appliedVoucher?`\nVoucher: ${appliedVoucher.code} (-${appliedVoucher.percent}%)`:'';
 const msg=`Hallo Admin saya\nNama: ${userData.username}\nID: ${userData.userId||'-'}\n\nPembayaran QRIS sudah berhasil. Mohon proses pesanan saya.\nNama produk: ${p.title}${isFile?'\nJenis: FILE CHEAT':`\nSpesifikasi:\n${specs.map(x=>`- ${x.key}: ${x.val}`).join('\n')||'-'}`}\n\nHarga: Rp ${money(price)}\nHarga diskon: Rp ${money(total)}\nDiskon: ${best}%${voucherText}\nOrder ID: ${order}\nAdmin pilihan: ${adminLabel}`;
 const supportUrl=`https://wa.me/${admin}?text=${encodeURIComponent(msg)}`;
 const historyRef=doc(collection(db,'users',currentUser.uid,'history'));
 let paidData=null;
 try{
   await setDoc(historyRef,{productId:p.id,title:p.title,type:isFile?'file':'product',category:p.category||'',price,total,discount:best,orderId:order,status:'Menunggu pembayaran',admin:adminLabel,adminNumber:admin,createdAt:Date.now(),username:userData.username||'',userId:userData.userId||'',paymentProvider:'Adit Official'});
   paidData=await window.JBQris.pay({amount:total,product:p.title,orderId:order,supportUrl,idToken:await currentUser.getIdToken()});
   if(!isFile){
     await runTransaction(db,async tx=>{
       const productRef=doc(db,'products',p.id),productSnap=await tx.get(productRef);
       if(!productSnap.exists())throw new Error('Produk tidak ditemukan setelah pembayaran.');
       const latest=productSnap.data(),stock=Math.max(0,Math.floor(Number(latest.stock)||0));
       if(stock<1)throw new Error('Pembayaran diterima, tetapi stok produk habis. Hubungi Owner untuk penyelesaian.');
       tx.update(productRef,{stock:stock-1,sold:Math.max(0,Math.floor(Number(latest.sold)||0))+1,status:stock-1>0?'ready':'sold'});
       tx.update(historyRef,{status:'Menunggu konfirmasi',paymentStatus:'paid',paidAt:Date.now(),totalBayar:Number(paidData.total_bayar)||total});
     });
   }else{
     await updateDoc(historyRef,{status:'Menunggu konfirmasi',paymentStatus:'paid',paidAt:Date.now(),totalBayar:Number(paidData.total_bayar)||total});
   }
   if(appliedVoucher&&!voucherCounted){try{await runTransaction(db,async tx=>{const ref=doc(db,'vouchers',appliedVoucher.id),snap=await tx.get(ref);if(snap.exists())tx.update(ref,{usedCount:Number(snap.data().usedCount||0)+1});});voucherCounted=true;}catch(vErr){console.warn('Voucher usage update:',vErr);}}
   showToast('Pembayaran berhasil! Pesanan masuk ke Owner.');
 }catch(e){
   try{await updateDoc(historyRef,{status:paidData?'Pembayaran diterima - perlu bantuan Owner':'Tagihan gagal dibuat',paymentStatus:paidData?'paid':'failed',paymentError:String(e.message||e),updatedAt:Date.now()});}catch(_){ }
   $('wa1').disabled=false;$('wa2').disabled=false;
   showToast('Pesanan: '+(e.message||'Proses pembayaran belum selesai.'));
 }
};

$("wa1").onclick=()=>send(WA_ADMIN1);$("wa2").onclick=()=>send(WA_ADMIN2);refresh();$("sheetOverlay").classList.add("show");$("detailSheet").classList.add("show")};
window.closeDetail=()=>{$("detailSheet").classList.remove("show");$("sheetOverlay").classList.remove("show")};
window.openSettings=()=>{$("sheetOverlay").classList.add("show");$("settingsSheet").classList.add("show")};window.closeSettings=()=>{$("settingsSheet").classList.remove("show");$("sheetOverlay").classList.remove("show")};
window.openResetPass=()=>{$("settingsSheet").classList.remove("show");$("resetPassSheet").classList.add("show")};window.closeResetPass=()=>{$("resetPassSheet").classList.remove("show");$("sheetOverlay").classList.remove("show")};
window.processResetPass=async()=>{const old=$("oldPass").value,next=$("newPass").value;if(!old||!next)return showToast("⚠️ Isi semua kolom!");if(next.length<6)return showToast("⚠️ Password min. 6 karakter");loading(true);try{const cred=EmailAuthProvider.credential(currentUser.email,old);await reauthenticateWithCredential(currentUser,cred);await updatePassword(currentUser,next);showToast("✅ Password berhasil diubah!");window.closeResetPass()}catch(e){showToast("❌ Gagal: "+e.message)}finally{loading(false)}};
async function compressImage(file,maxSize,maxLength=900000){return new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=reject;r.onload=e=>{const img=new Image();img.onerror=reject;img.onload=()=>{const c=document.createElement("canvas");let w=img.width,h=img.height;if(w>h&&w>maxSize){h*=maxSize/w;w=maxSize}else if(h>maxSize){w*=maxSize/h;h=maxSize}c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);let q=.65,data=c.toDataURL("image/jpeg",q);while(data.length>maxLength&&q>.2){q-=.1;data=c.toDataURL("image/jpeg",q)}resolve(data)};img.src=e.target.result};r.readAsDataURL(file)})}
window.handleWallpaper=async input=>{const f=input.files?.[0];if(!f)return;loading(true);try{const data=await compressImage(f,1200);await updateDoc(doc(db,"users",currentUser.uid),{wallpaper:data});userData.wallpaper=data;document.body.style.backgroundImage=`url("${data}")`;showToast("✅ Wallpaper diganti!");window.closeSettings()}catch(e){showToast("❌ "+e.message)}finally{loading(false);input.value=""}};
window.handleProfilePic=async input=>{const f=input.files?.[0];if(!f)return;loading(true);try{const data=await compressImage(f,300,500000);await updateDoc(doc(db,"users",currentUser.uid),{profilePic:data});userData.profilePic=data;$("profileAvatar").innerHTML=`<img src="${data}" alt="Foto profil">`;showToast("✅ Foto profil diganti!");window.closeSettings()}catch(e){showToast("❌ "+e.message)}finally{loading(false);input.value=""}};

// ===== FITUR TAMBAHAN =====
window.loadMyHistory=async()=>{const box=$("profileHistory");if(!box)return;const opening=box.style.display==="none";box.style.display=opening?"block":"none";if(!opening)return;box.innerHTML="Memuat riwayat...";try{const snap=await getDocs(query(collection(db,"users",currentUser.uid,"history"),orderBy("createdAt","desc")));box.innerHTML=snap.empty?'<div class="history-item">Belum ada riwayat pembelian.</div>':snap.docs.map(d=>{const h=d.data();return `<div class="history-item"><strong>${escapeHTML(h.title||"Produk")}</strong><div class="history-meta">${escapeHTML(h.status||"Menunggu konfirmasi")} · ${new Date(h.createdAt||Date.now()).toLocaleString("id-ID")}</div><div>Rp ${money(h.total??h.price??0)}</div><div class="history-meta">Order: ${escapeHTML(h.orderId||"-")}</div></div>`}).join("")}catch(e){box.innerHTML='<div class="history-item">Gagal memuat riwayat: '+escapeHTML(e.message)+'</div>'}};
window.sendGlobalWarning=async()=>{if(currentUser?.email!==OWNER_EMAIL)return;const message=$("ownerWarningText")?.value.trim();if(!message)return showToast("Isi pesan warning dulu");try{await setDoc(doc(db,"settings","config"),{warning:{active:true,message,createdAt:Date.now()}},{merge:true});showToast("Warning berhasil dikirim")}catch(e){showToast("Gagal: "+e.message)}};
window.clearGlobalWarning=async()=>{if(currentUser?.email!==OWNER_EMAIL)return;try{await setDoc(doc(db,"settings","config"),{warning:{active:false,message:"",createdAt:Date.now()}},{merge:true});showToast("Warning dihapus")}catch(e){showToast(e.message)}};
window.closeWarning=()=>{$("warningOverlay").classList.remove("show")};
window.checkGlobalWarning=async()=>{try{const s=await getDoc(doc(db,"settings","config"));const w=s.exists()?s.data().warning:null;if(w?.active&&w.message){$("warningMessage").textContent=w.message;$("warningOverlay").classList.add("show")}}catch(e){console.warn("Warning check:",e)}};
window.inspectUser=async uid=>{if(currentUser?.email!==OWNER_EMAIL)return;try{const snap=await getDoc(doc(db,"users",uid));if(!snap.exists())return showToast("User tidak ditemukan");const u=snap.data();const media=[["Foto profil",u.profilePic,"profilePic"],["Wallpaper",u.wallpaper,"wallpaper"]];let body=`<div class="owner-panel-card"><div class="owner-panel-title">${escapeHTML(u.username||u.email||"USER")}</div><div class="voucher-meta">${escapeHTML(u.email||"")}</div><div class="voucher-meta" style="color:#fbbf24;word-break:break-all">ID USER: ${escapeHTML(uid)}</div>`;for(const [label,data,key] of media){body+=`<p style="margin-top:12px">${label}</p>`;if(data)body+=`<div class="owner-media"><img src="${data}" alt="${label}"><button onclick="window.removeUserMedia('${uid}','${key}')">HAPUS ${label.toUpperCase()}</button></div>`;else body+='<div class="voucher-meta">Belum diatur.</div>'}body+='</div>';const panel=$("ownerBody");let old=$("userInspectPanel");if(old)old.remove();const el=document.createElement("div");el.id="userInspectPanel";el.innerHTML=body;panel.prepend(el)}catch(e){showToast("Gagal memeriksa: "+e.message)}};
window.removeUserMedia=async(uid,key)=>{if(currentUser?.email!==OWNER_EMAIL||!["profilePic","wallpaper"].includes(key))return;if(!await uiConfirm("Hapus media user ini?","Hapus media"))return;try{await updateDoc(doc(db,"users",uid),{[key]:""});showToast("Media user dihapus");await window.inspectUser(uid)}catch(e){showToast(e.message)}};
// Legacy prompt-based history picker removed; searchable custom picker is defined below.

// Welcome guide for new members: scrollable page with top X and bottom return button.
window.showWelcomeGuide=async()=>{
  if(!currentUser||!userData||userData.welcomeSeen===true)return;
  let wrap=document.getElementById("danzWelcomeGuide");
  if(!wrap){
    wrap=document.createElement("div");wrap.id="danzWelcomeGuide";wrap.className="danz-welcome";
    wrap.innerHTML=`<section class="danz-welcome-card" role="dialog" aria-modal="true" aria-labelledby="danzWelcomeTitle">
      <header class="danz-welcome-head"><h2 id="danzWelcomeTitle">SELAMAT DATANG DI JB DANZ X DAPZ STORE!</h2><button class="danz-welcome-x" id="danzWelcomeX" aria-label="Tutup">×</button></header>
      <div class="danz-welcome-content">
        <p>Halo <strong id="danzWelcomeName">Member</strong>! Selamat bergabung. Halaman ini berisi panduan singkat agar kamu tahu cara menggunakan toko.</p>
        <h3>🎁 BONUS MEMBER BARU</h3>
        <p>Akun baru yang menyelesaikan pendaftaran mendapat <strong>VIP gratis selama 1–3 hari</strong>. Durasi dipilih otomatis dan bonus hanya diberikan satu kali untuk akun tersebut, bukan setiap kali login.</p>
        <h3>🛍️ CARA BELANJA</h3>
        <ul><li>Buka <strong>Katalog</strong> untuk melihat produk akun, layanan panel, dan file yang tersedia.</li><li>Pilih produk untuk membaca harga, spesifikasi, stok, serta diskon yang sedang berlaku.</li><li>Pilih <strong>QRIS · Admin 1</strong> atau <strong>QRIS · Admin 2</strong>, lalu selesaikan pembayaran QRIS.</li><li>Setelah pembayaran terkonfirmasi, gunakan tombol WhatsApp untuk mengirim detail pesanan kepada admin.</li></ul>
        <h3>💜 KEUNTUNGAN VIP</h3>
        <p>VIP memberikan diskon khusus pada produk akun selama masa aktifnya. Diskon VIP tidak berlaku untuk file cheat. Masa aktif dan status VIP bisa dilihat di bagian Profil.</p>
        <h3>⚡ PROMO JUMAT</h3>
        <p>Setiap hari Jumat toko menampilkan <strong>diskon acak 5–15%</strong> untuk produk akun. Diskon muncul otomatis di katalog dan tidak memerlukan kode voucher. Jika ada beberapa diskon, sistem menggunakan diskon terbesar, bukan menumpuk semuanya.</p>
        <h3>📬 RIWAYAT & KOTAK SURAT</h3>
        <ul><li><strong>Riwayat pembelian:</strong> untuk memantau status pesanan yang pernah dibuat.</li><li><strong>Kotak surat:</strong> untuk membaca pengumuman atau pesan dari Owner. Balasan tersedia hanya jika pesan mengizinkannya.</li><li><strong>Profil:</strong> untuk melihat akun, status VIP, dan pengaturan.</li></ul>
        <h3>🔒 TIPS KEAMANAN</h3>
        <p>Jangan membagikan password atau kode verifikasi kepada siapa pun. Gunakan kanal admin yang tersedia di halaman pemesanan jika membutuhkan bantuan.</p>
        <p style="color:#a78bfa">Semoga belanjanya nyaman. Terima kasih sudah bergabung dengan JB DANZ X DAPZ STORE!</p>
      </div>
      <footer class="danz-welcome-foot"><button class="btn-main" id="danzWelcomeClose">KEMBALI KE TOKO</button></footer>
    </section>`;
    document.body.appendChild(wrap);
  }
  const name=wrap.querySelector("#danzWelcomeName");if(name)name.textContent=userData.username||"Member";
  wrap.classList.add("show");
  const close=async()=>{
    wrap.classList.remove("show");
    if(userData.welcomeSeen!==true){try{await updateDoc(doc(db,"users",currentUser.uid),{welcomeSeen:true,welcomeSeenAt:Date.now()});userData.welcomeSeen=true;}catch(e){console.warn("Welcome flag:",e);}}
  };
  wrap.querySelector("#danzWelcomeX").onclick=close;
  wrap.querySelector("#danzWelcomeClose").onclick=close;
};
// ===== OWNER DASHBOARD REVISION =====
let ownerUsersCache = [];
let ownerSelectedUid = null;
let ownerHistoryUid = null;
let ownerModalKind = "";
const ownerOpenModal = (title, body) => {
  let wrap=document.getElementById("ownerRevisionModal");
  if(!wrap){wrap=document.createElement("div");wrap.id="ownerRevisionModal";wrap.className="owner-modal-wrap";wrap.innerHTML='<div class="owner-modal"><div class="owner-modal-head"><span id="ownerModalTitle"></span><button class="owner-modal-close" onclick="window.closeOwnerRevisionModal()">TUTUP</button></div><div id="ownerModalBody"></div></div>';document.body.appendChild(wrap);}
  document.getElementById("ownerModalTitle").textContent=title;
  document.getElementById("ownerModalBody").innerHTML=body;
  wrap.classList.add("show");
};
window.closeOwnerRevisionModal=()=>{const e=document.getElementById("ownerRevisionModal");if(e)e.classList.remove("show");};
window.openOwnerDashboard=async()=>{
  if(currentUser?.email!==OWNER_EMAIL)return showToast("Akses ditolak");
  $("ownerBody").innerHTML=`
    <div class="owner-switch">
      <button id="ownerTabProducts" class="active" onclick="window.switchOwnerPane('products')">PRODUK AKUN</button>
      <button id="ownerTabCheats" onclick="window.switchOwnerPane('cheats')">PRODUK CHEAT</button>
    </div>
    <section id="ownerPaneProducts" class="owner-pane active">
      <div class="owner-panel-card"><div class="owner-panel-title">PENGATUR DISKON VIP GLOBAL</div>
      <div class="owner-panel-row"><input type="number" id="inputDiskon" class="form-control" min="0" max="25" placeholder="0 = acak kecil"><button class="btn-mini vip" onclick="window.simpanDiskon()">SIMPAN</button></div>
      <div class="voucher-meta">Info: diskon VIP otomatis mengikuti tingkatan masa VIP (3–12%). Nilai lama ini tidak menimpa diskon tier.</div></div>
      <div class="owner-panel-card"><div class="owner-panel-title">KATEGORI PRODUK AKUN</div>
      <div class="owner-panel-row"><input id="newCategory" class="form-control" placeholder="Nama kategori"><button class="btn-mini vip" onclick="window.addCategory()">TAMBAH</button></div><div id="categoryList" class="category-pills"></div></div>
      <div class="owner-panel-card"><div class="owner-panel-title">BUAT VOUCHER</div>
      <label class="form-label">KODE VOUCHER</label><input id="voucherCode" class="form-control" placeholder="CONTOH: DANZ20">
      <div class="owner-panel-row"><div style="flex:1"><label class="form-label">DISKON (%)</label><input id="voucherPercent" type="number" class="form-control" placeholder="20"></div><div style="flex:1"><label class="form-label">KUOTA</label><input id="voucherMax" type="number" class="form-control" placeholder="0 = bebas"></div></div>
      <div class="owner-panel-row"><div style="flex:1"><label class="form-label">UNTUK</label><select id="voucherAudience" class="form-control"><option value="all">Semua</option><option value="regular">Reguler</option><option value="vip">VIP</option></select></div><div style="flex:1"><label class="form-label">KADALUARSA</label><input id="voucherExpiry" type="date" class="form-control"></div></div>
      <button class="btn-main" onclick="window.createVoucher()">SIMPAN VOUCHER</button><div id="voucherList"></div></div>
    </section>
    <section id="ownerPaneCheats" class="owner-pane">
      <div class="owner-panel-card"><div class="owner-panel-title">KATEGORI FILE CHEAT</div>
      <div class="owner-panel-row"><input id="newCheatCategory" class="form-control" placeholder="Nama kategori cheat"><button class="btn-mini vip" onclick="window.addCheatCategory()">TAMBAH</button></div><div id="cheatCategoryList" class="category-pills"></div>
      <p class="voucher-meta">Tambah/edit produk cheat melalui tombol tambah pada katalog, lalu pilih tab FILE CHEAT.</p></div>
    </section>
    <div class="owner-panel-card">
      <div class="owner-panel-title">PUSAT MEMBER · VIP & PESAN</div>
      <label class="form-label">PENERIMA</label>
      <div class="owner-choice"><button id="warnAllBtn" class="active" onclick="window.setWarningAudience('all')">SEMUA USER</button><button id="warnPickBtn" onclick="window.setWarningAudience('one')">PILIH USER</button></div>
      <div id="warningUserPicker" style="display:block"><label class="form-label">TARGET VIP / USER</label><select id="warningTargetUid" class="form-control"></select></div>
      <label class="form-label">ATUR VIP MEMBER TERPILIH</label><div class="owner-panel-row"><select id="ownerVipDuration" class="form-control"><option value="7">VIP 7 Hari</option><option value="15">VIP 15 Hari</option><option value="30">VIP 30 Hari</option><option value="90">VIP 90 Hari</option><option value="180">VIP 180 Hari</option><option value="365">VIP 365 Hari</option><option value="permanent">VIP Permanen</option></select><button class="btn-mini vip" onclick="window.grantVipFromHub()">BERI VIP</button></div>
      <label class="form-label">JENIS PESAN</label><select id="ownerWarningType" class="form-control"><option value="warning">Peringatan (merah)</option><option value="message">Pesan biasa</option></select>
      <label class="form-label">IZINKAN USER MEMBALAS?</label><select id="ownerReplyAllowed" class="form-control"><option value="yes">Boleh dibalas</option><option value="no">Tidak bisa dibalas</option></select>
      <textarea id="ownerWarningText" class="form-control" rows="3" placeholder="Tulis pesan untuk user..."></textarea>
      <div class="owner-panel-row"><button class="btn-mini vip" onclick="window.sendOwnerMessage()">KIRIM PESAN</button><button class="btn-mini del" onclick="window.clearOwnerMessage()">HAPUS PESAN</button></div>
    </div>
    <div class="owner-panel-card"><div class="owner-panel-title">DISKON KHUSUS USER</div>
      <label class="form-label">PILIH USER</label><select id="personalDiscountUid" class="form-control"></select>
      <div class="owner-panel-row"><input id="personalDiscountPercent" type="number" class="form-control" min="1" max="90" placeholder="Diskon 1-90%"><button class="btn-mini vip" onclick="window.savePersonalDiscount()">SIMPAN DISKON</button></div>
      <div class="voucher-meta">Diskon hanya berlaku untuk user terpilih.</div>
    </div>
    <div class="owner-panel-title">KELOLA USER</div><input id="ownerUserSearch" class="form-control owner-user-search" placeholder="Cari nama, email, atau ID user..." oninput="renderOwnerUsersList()"><div id="userListContainer">Memuat data user...</div>`;
  try{
    const setting=await getDoc(doc(db,"settings","config"));
    if(setting.exists())$("inputDiskon").value=setting.data().discountPercent??5;
    renderCategoryManager();
    const vs=await getDocs(collection(db,"vouchers"));let vh="";
    vs.forEach(d=>{const v=d.data();vh+=`<div class="voucher-card"><strong>${escapeHTML(v.code||d.id)}</strong> • ${Number(v.percent)||0}%<div class="voucher-meta">${escapeHTML(v.audience||"all")} · ${Number(v.usedCount||0)}${v.maxUses?"/"+v.maxUses:"/∞"}</div><button class="btn-mini del" onclick="window.deleteVoucher('${d.id}')">HAPUS</button></div>`;});
    $("voucherList").innerHTML=vh||'<div class="voucher-meta">Belum ada voucher.</div>';
    const snap=await getDocs(collection(db,"users"));ownerUsersCache=[];
    snap.forEach(d=>{const u=d.data();if(!u.isHidden&&u.email!==OWNER_EMAIL)ownerUsersCache.push({id:d.id,...u});});
    const options=ownerUsersCache.map(u=>`<option value="${u.id}">${escapeHTML(u.username||u.email||u.id)} — ${escapeHTML(u.email||"")}</option>`).join("");
    $("warningTargetUid").innerHTML=options||'<option value="">Tidak ada user</option>';
    $("personalDiscountUid").innerHTML=options||'<option value="">Tidak ada user</option>';
    renderOwnerUsersList();
    window.setWarningAudience("all");
  }catch(e){$("userListContainer").innerHTML=`<p style="color:#ef4444">Gagal memuat: ${escapeHTML(e.message)}</p>`;}
};
window.switchOwnerPane=which=>{
  ["products","cheats"].forEach(k=>{const p=$("ownerPane"+(k==="products"?"Products":"Cheats")),b=$("ownerTab"+(k==="products"?"Products":"Cheats"));if(p)p.classList.toggle("active",k===which);if(b)b.classList.toggle("active",k===which);});
};
let warningAudience="all";
window.setWarningAudience=mode=>{
  warningAudience=mode;
  $("warnAllBtn")?.classList.toggle("active",mode==="all");
  $("warnPickBtn")?.classList.toggle("active",mode==="one");
  if($("warningUserPicker"))$("warningUserPicker").style.display="block";
};
window.grantVipFromHub=async()=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  const uid=$("warningTargetUid")?.value;if(!uid)return showToast("Pilih user terlebih dahulu.");
  const choice=$("ownerVipDuration")?.value||"7";
  try{
    if(choice==="permanent"){
      await updateDoc(doc(db,"users",uid),{isPremium:true,premiumUntil:null,vipDays:0,vipTier:"PERMANEN",vipDiscountPercent:12});
      showToast("VIP permanen berhasil diberikan.");
    }else{
      const days=Number(choice),tier=VIP_TIERS[days];if(!tier)return showToast("Durasi VIP tidak valid.");
      const ref=doc(db,"users",uid),snap=await getDoc(ref);if(!snap.exists())throw new Error("User tidak ditemukan.");
      const u=snap.data(),base=u.isPremium&&(!u.premiumUntil||Number(u.premiumUntil)>Date.now())?(Number(u.premiumUntil)||Date.now()):Date.now();
      await updateDoc(ref,{isPremium:true,premiumUntil:base+days*86400000,vipDays:days,vipTier:tier.name,vipDiscountPercent:tier.discount});
      showToast(`VIP ${days} hari berhasil diberikan.`);
    }
    await openOwnerDashboard();
  }catch(e){showToast("Gagal mengatur VIP: "+e.message);}
};
window.sendOwnerMessage=async()=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  const message=$("ownerWarningText")?.value.trim();if(!message)return showToast("Isi pesan dulu.");
  const type=$("ownerWarningType")?.value==="warning"?"warning":"message";
  const payload={active:true,message,type,createdAt:Date.now(),title:type==="warning"?"PERINGATAN":"PESAN DARI ADMIN",noticeId:"owner_"+Date.now()};
  try{
    const targets=warningAudience==="one"?[ownerUsersCache.find(u=>u.id===$("warningTargetUid").value)].filter(Boolean):ownerUsersCache;
    if(!targets.length)return showToast("Tidak ada user penerima.");
    for(const u of targets){
      await addDoc(mailRefFor(u.id),{message,type,senderRole:"owner",replyAllowed:type==="message"&&$("ownerReplyAllowed")?.value!=="no",createdAt:Date.now(),read:false});
      if(warningAudience==="one")await setDoc(doc(db,"users",u.id),{ownerNotice:payload},{merge:true});
    }
    if(warningAudience==="all")await setDoc(doc(db,"settings","config"),{warning:payload},{merge:true});
    showToast(type==="warning"?"Warning terkirim.":"Pesan biasa terkirim dan bisa dibalas.");
    $("ownerWarningText").value="";
  }catch(e){showToast("Gagal mengirim: "+e.message);}
};
window.clearOwnerMessage=async()=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  try{
    if(warningAudience==="one"){const uid=$("warningTargetUid").value;if(!uid)return;await updateDoc(doc(db,"users",uid),{ownerNotice:{active:false,message:"",createdAt:Date.now()}});}
    else await setDoc(doc(db,"settings","config"),{warning:{active:false,message:"",createdAt:Date.now()}},{merge:true});
    showToast("Pesan dihapus.");
  }catch(e){showToast(e.message);}
};
window.openPersonalDiscount=uid=>{
  const u=ownerUsersCache.find(x=>x.id===uid);if(!u)return;
  $("personalDiscountUid").value=uid;ownerOpenModal("DISKON KHUSUS USER",`<p>${escapeHTML(u.username||u.email)}</p><input id="modalDiscountPercent" class="form-control" type="number" min="1" max="90" placeholder="Diskon 1-90%" value="${Number(u.personalDiscount?.percent)||""}"><textarea id="modalDiscountMessage" class="form-control" rows="2" placeholder="Pesan untuk dikirim bersama diskon (opsional)"></textarea><button class="btn-main" onclick="window.savePersonalDiscountModal('${uid}')">SIMPAN DISKON & KIRIM PESAN</button>`);
};
window.savePersonalDiscountModal=async uid=>{
  const percent=Number($("modalDiscountPercent").value);if(!(percent>=1&&percent<=90))return showToast("Diskon harus 1-90%.");
  const msg=$("modalDiscountMessage").value.trim();
  try{await updateDoc(doc(db,"users",uid),{personalDiscount:{percent,active:true,createdAt:Date.now()},...(msg?{ownerNotice:{active:true,type:"discount",title:"KABAR DISKON 🎉",message:msg,percent,createdAt:Date.now(),noticeId:"discount_"+Date.now()}}:{})});showToast("Diskon khusus berhasil disimpan.");window.closeOwnerRevisionModal();}catch(e){showToast("Gagal: "+e.message);}
};
window.savePersonalDiscount=async()=>{
  const uid=$("personalDiscountUid").value,percent=Number($("personalDiscountPercent").value);
  if(!uid||!(percent>=1&&percent<=90))return showToast("Pilih user dan isi diskon 1-90%.");
  try{await updateDoc(doc(db,"users",uid),{personalDiscount:{percent,active:true,createdAt:Date.now()}});showToast("Diskon khusus tersimpan.");}catch(e){showToast(e.message);}
};
// VIP: manual duration plus quick choices, duration starts now and is enforced on login + profile render.
window.grantPremium=uid=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  vipTargetUid=uid;
  const choices=Object.entries(VIP_TIERS).map(([days,t])=>`<button class="vip-tier-choice" onclick="window.confirmManualVip(${days})"><strong>VIP ${days} HARI</strong><span>${t.name}</span><b>DISKON ${t.discount}%</b></button>`).join("")+`<button class="vip-tier-choice" onclick="window.confirmPermanentVip()"><strong>VIP PERMANEN</strong><span>AKTIF TANPA BATAS</span><b>DISKON 12%</b></button>`;
  ownerOpenModal("PILIH TINGKAT VIP",`<p class="voucher-meta">Semakin lama masa VIP, semakin besar diskon produk akun. Diskon VIP tidak berlaku untuk file cheat.</p><div class="vip-tier-grid">${choices}</div>`);
};
window.confirmManualVip=async days=>{
  if(currentUser?.email!==OWNER_EMAIL||!vipTargetUid)return;
  const tier=VIP_TIERS[Number(days)];if(!tier)return showToast("Pilih tingkatan VIP yang tersedia.");
  try{
    const ref=doc(db,"users",vipTargetUid),snap=await getDoc(ref),old=snap.exists()?snap.data():{};
    const base=old.isPremium&&Number(old.premiumUntil)>Date.now()?Number(old.premiumUntil):Date.now();
    await updateDoc(ref,{isPremium:true,premiumUntil:base+Number(days)*86400000,vipDays:Number(days),vipTier:tier.name,vipDiscountPercent:tier.discount});
    showToast(`VIP ${days} HARI ${tier.name} aktif · Diskon ${tier.discount}%`);
    window.closeOwnerRevisionModal();vipTargetUid=null;await openOwnerDashboard();
  }catch(e){showToast("Gagal memberi VIP: "+e.message);}
};
window.confirmPermanentVip=async()=>{
  if(currentUser?.email!==OWNER_EMAIL||!vipTargetUid)return;
  try{await updateDoc(doc(db,"users",vipTargetUid),{isPremium:true,premiumUntil:null,vipDays:0,vipTier:"PERMANEN",vipDiscountPercent:12});showToast("VIP PERMANEN berhasil diberikan.");window.closeOwnerRevisionModal();vipTargetUid=null;await openOwnerDashboard();}
  catch(e){showToast("Gagal memberi VIP permanen: "+e.message);}
};
window.confirmGrantVip=async days=>window.confirmManualVip(Number(days));

window.inspectUser=async uid=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  try{const snap=await getDoc(doc(db,"users",uid));if(!snap.exists())return showToast("User tidak ditemukan.");const u=snap.data();
    const media=[["Foto profil",u.profilePic,"profilePic"],["Wallpaper",u.wallpaper,"wallpaper"]];
    let body=`<div class="owner-panel-card"><h3>${escapeHTML(u.username||"USER")}</h3><p>${escapeHTML(u.email||"")}</p><p>Status: ${u.isPremium&&(!u.premiumUntil||Number(u.premiumUntil)>Date.now())?"VIP":"Reguler"}</p><p>Masa VIP: ${escapeHTML(vipDuration(u)||"-")}</p><p>Total pembelian: ${Number(u.totalBought)||0}</p><p>Diskon khusus: ${u.personalDiscount?.active?Number(u.personalDiscount.percent)+"%":"Tidak ada"}</p>`;
    for(const [label,data,key] of media){body+=`<p><b>${label}</b></p>`;if(data)body+=`<div class="owner-media"><img src="${escapeHTML(data)}" alt="${label}"><button onclick="window.removeUserMedia('${uid}','${key}')">HAPUS</button></div>`;else body+='<p class="voucher-meta">Belum diatur.</p>';}
    body+=`<button class="btn-main" onclick="window.openAddHistory('${uid}');window.closeOwnerRevisionModal()">TAMBAH RIWAYAT</button></div>`;
    ownerOpenModal("PERIKSA USER",body);
  }catch(e){showToast("Gagal memeriksa: "+e.message);}
};
window.removeUserMedia=async(uid,key)=>{
  if(currentUser?.email!==OWNER_EMAIL||!["profilePic","wallpaper"].includes(key))return;
  if(!await uiConfirm("Hapus media user ini?","Hapus media"))return;
  try{await updateDoc(doc(db,"users",uid),{[key]:""});showToast("Media user dihapus.");await window.inspectUser(uid);}catch(e){showToast(e.message);}
};
// Searchable history picker uses the custom in-app modal.
window.openAddHistory=async uid=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  ownerHistoryUid=uid;
  const items=products.slice();
  ownerOpenModal("TAMBAH RIWAYAT USER",`<p>Cari produk akun atau file cheat:</p><input id="historySearchInput" class="form-control" placeholder="Ketik nama produk..." oninput="renderHistoryChoices()"><div id="historyChoiceList"></div>`);
  window.renderHistoryChoices=()=>{
    const q=($("historySearchInput")?.value||"").toLowerCase().trim();
    const found=items.filter(p=>(p.title||"").toLowerCase().includes(q));
    $("historyChoiceList").innerHTML=found.length?found.map((p,i)=>`<div class="owner-result"><b>${escapeHTML(p.title||"Produk")}</b><div class="voucher-meta">${p.type==="file"?"FILE CHEAT":"PRODUK AKUN"} • Rp ${money(p.price)}</div><button class="btn-mini vip" onclick="window.selectHistoryProduct('${p.id}')">TAMBAHKAN</button></div>`).join(""):'<p class="voucher-meta">Produk tidak ditemukan.</p>';
  };
  window.selectHistoryProduct=async productId=>{
    const p=items.find(x=>x.id===productId);if(!p||!ownerHistoryUid)return;
    try{await addDoc(collection(db,"users",ownerHistoryUid,"history"),{productId:p.id,title:p.title,type:p.type==="file"?"file":"product",category:p.category||"",price:Number(p.price)||0,total:Number(p.price)||0,discount:0,orderId:"OWNER-"+Date.now().toString().slice(-6),status:"Ditambahkan oleh Owner",createdAt:Date.now(),addedBy:"owner"});showToast("Riwayat berhasil ditambahkan.");window.closeOwnerRevisionModal();}catch(e){showToast("Gagal menambah riwayat: "+e.message);}
  };
  renderHistoryChoices();
};
// targeted notices are checked per account; global warning remains supported.
const previousCheckGlobalWarning=window.checkGlobalWarning;
window.checkGlobalWarning=async()=>{
  try{
    const own=await getDoc(doc(db,"users",currentUser.uid));const notice=own.exists()?own.data().ownerNotice:null;
    if(notice?.active&&notice.message){$("warningMessage").textContent=notice.message;if($("warningTitle"))$("warningTitle").textContent=notice.type==="message"?"PESAN DARI ADMIN":"⚠ PERINGATAN";$("warningOverlay").classList.toggle("normal-message",notice.type==="message");$("warningOverlay").classList.add("show");}
    else {const conf=await getDoc(doc(db,"settings","config"));const gw=conf.exists()?conf.data().warning:null;if(gw?.active&&gw.message){$("warningMessage").textContent=gw.message;if($("warningTitle"))$("warningTitle").textContent=gw.type==="message"?"PESAN DARI ADMIN":"⚠ PERINGATAN";$("warningOverlay").classList.toggle("normal-message",gw.type==="message");$("warningOverlay").classList.add("show");}}
  }catch(e){console.warn("Notice check:",e);}
};
// Profile VIP badge and countdown. Existing expiry cleanup remains authoritative.
const oldLoadApp=window.loadApp;
if(oldLoadApp)window.loadApp=async()=>{await oldLoadApp();if(userData?.isPremium&&userData.premiumUntil){const badge=document.createElement("div");badge.className="vip-profile-badge";badge.textContent="★ VIP • "+vipDuration(userData);const host=$("profileName")?.parentElement;if(host&&!host.querySelector(".vip-profile-badge"))host.appendChild(badge);}};

const priorSwitchTab=window.switchTab;
window.switchTab=(tab)=>{if(priorSwitchTab)priorSwitchTab(tab);if(tab==="Profil"&&userData?.isPremium&&(!userData.premiumUntil||Number(userData.premiumUntil)>Date.now())){const host=$("profileName")?.parentElement;if(host){let b=host.querySelector(".vip-profile-badge");if(!b){b=document.createElement("div");b.className="vip-profile-badge";host.appendChild(b);}b.textContent="★ VIP • "+vipDuration(userData);}}};

// Personal discount is applied to checkout calculations.


// ===== REVISI 2: KOTAK SURAT, NOTIFIKASI SEKALI TAMPIL, DAN ID USER =====
let activeOwnerNotice=null;
let inboxNoticeItems=[];
const noticeKeyFor=n=>String(n.noticeId||`${n.source||"notice"}_${n.createdAt||0}`).replace(/[^a-zA-Z0-9_-]/g,"_");
const setNoticeState=async(key,patch)=>{
  if(!currentUser)return;
  const old=(userData?.noticeState||{})[key]||{};
  const next={...old,...patch};
  try{await updateDoc(doc(db,"users",currentUser.uid),{[`noticeState.${key}`]:next});userData.noticeState={...(userData.noticeState||{}),[key]:next};}catch(e){console.warn("Gagal menyimpan status pesan:",e);}
  updateInboxDot();
};
const updateInboxDot=()=>{
  const dot=document.getElementById("inboxUnreadDot");
  if(dot)dot.style.display=inboxNoticeItems.some(n=>!(userData?.noticeState||{})[noticeKeyFor(n)]?.read)?"block":"none";
};
const ensureInboxButton=()=>{
  if(!currentUser||currentUser.email===OWNER_EMAIL)return;
  let b=document.getElementById("ownerInboxButton");
  if(!b){b=document.createElement("button");b.id="ownerInboxButton";b.type="button";b.setAttribute("aria-label","Kotak surat");b.innerHTML='✉<i id="inboxUnreadDot"></i>';b.onclick=window.openOwnerInbox;document.body.appendChild(b);}
  updateInboxDot();
};
window.openOwnerInbox=()=>{
  const list=inboxNoticeItems.slice().sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0));
  const wrap=document.getElementById("ownerInboxModal")||document.createElement("div");
  wrap.id="ownerInboxModal";wrap.className="owner-inbox-wrap";
  wrap.innerHTML=`<div class="owner-inbox-card"><div class="owner-inbox-head"><b>KOTAK SURAT</b><button onclick="window.closeOwnerInbox()">TUTUP</button></div><div class="owner-inbox-list">${list.length?list.map((n,i)=>`<div class="owner-inbox-item"><b>${n.type==="warning"?"⚠ PERINGATAN":n.type==="discount"?"🎉 DISKON KHUSUS":"✉ PESAN ADMIN"}</b><p>${escapeHTML(n.message||"")}</p><small>${new Date(Number(n.createdAt)||Date.now()).toLocaleString("id-ID")}</small></div>`).join(""):'<div class="owner-inbox-empty">Belum ada pesan.</div>'}</div></div>`;
  if(!wrap.isConnected)document.body.appendChild(wrap);
  wrap.classList.add("show");
  inboxNoticeItems.forEach(n=>setNoticeState(noticeKeyFor(n),{read:true}));
  updateInboxDot();
};
window.closeOwnerInbox=()=>document.getElementById("ownerInboxModal")?.classList.remove("show");
window.closeWarning=()=>{const el=$("warningOverlay");if(el)el.classList.remove("show");};
const showOwnerNotice=async n=>{
  activeOwnerNotice=n;
  const key=noticeKeyFor(n);
  if(!(userData?.noticeState||{})[key]?.shown)await setNoticeState(key,{shown:true});
  $("warningMessage").textContent=n.message||"";
  const title=$("warningTitle"),overlay=$("warningOverlay"),actions=overlay.querySelector(".warning-actions");
  overlay.classList.toggle("normal-message",n.type==="message");
  overlay.classList.toggle("discount-message",n.type==="discount");
  title.textContent=n.type==="warning"?"⚠ PERINGATAN":n.type==="discount"?"🎉 KABAR DISKON!":"PESAN DARI ADMIN";
  if(n.type==="discount"){
    actions.innerHTML='<button class="btn-main" style="background:#16a34a;color:#fff;margin-top:16px;width:100%" onclick="window.closeWarning()">PILIH PRODUK</button>';
  }else if(n.type==="warning"){
    actions.innerHTML='<button class="btn-main" style="background:#555;margin-top:16px" onclick="window.closeWarning()">ABAIKAN</button><button class="btn-main" style="background:#7c3aed;margin-top:16px" onclick="window.closeWarning();window.switchTab(&quot;Profil&quot;)">PROFILE</button>';
  }else{
    actions.innerHTML='<button class="btn-main" style="background:#555;margin-top:16px;width:100%" onclick="window.closeWarning()">TUTUP</button>';
  }
  overlay.classList.add("show");
};
window.checkGlobalWarning=async()=>{
  if(!currentUser)return;
  try{
    const own=await getDoc(doc(db,"users",currentUser.uid));
    const personal=own.exists()?own.data().ownerNotice:null;
    const conf=await getDoc(doc(db,"settings","config"));
    const global=conf.exists()?conf.data().warning:null;
    inboxNoticeItems=[];
    if(personal?.active&&personal.message)inboxNoticeItems.push({...personal,source:"personal",noticeId:personal.noticeId||`personal_${personal.createdAt||0}`});
    if(global?.active&&global.message)inboxNoticeItems.push({...global,source:"global",noticeId:global.noticeId||`global_${global.createdAt||0}`});
    ensureInboxButton();
    updateInboxDot();
    const fresh=inboxNoticeItems.filter(n=>!(userData?.noticeState||{})[noticeKeyFor(n)]?.shown);
    if(fresh.length)await showOwnerNotice(fresh.sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0))[0]);
  }catch(e){console.warn("Notice check:",e);}
};
// Give every account a stable visible identifier (Firebase Auth UID), not a username-only identity.
const previousProfileLoad=window.loadApp;
if(previousProfileLoad)window.loadApp=async()=>{
  await previousProfileLoad();
  if(currentUser&&userData&&!userData.userId){
    try{await updateDoc(doc(db,"users",currentUser.uid),{userId:currentUser.uid});userData.userId=currentUser.uid;}catch(e){console.warn("UID profile update:",e);}
  }
  if($("profileUserId"))$("profileUserId").textContent="ID USER: "+(userData.userId||"-");
  ensureInboxButton();
};
// Keep notice status synchronized when the user enters the app again.
const originalLogout=window.handleLogout;
window.handleLogout=async()=>{document.getElementById("ownerInboxButton")?.remove();return originalLogout();};


// ===== SAFE FEATURE PATCH: keep existing catalog/auth/owner functions intact =====
const makePublicUserId = async () => {
  for (let i=0;i<30;i++) {
    const candidate=String(Math.floor(100000+Math.random()*900000));
    const q=query(collection(db,"users"),where("userId","==",candidate));
    const found=await getDocs(q);
    if(found.empty)return candidate;
  }
  throw new Error("Tidak bisa membuat ID unik. Coba lagi.");
};
// New registrants receive a random 1–3 day welcome VIP, without changing existing users.
window.saveUsername=async()=>{
  const name=$("setupName").value.trim();
  if(name.length<3)return showToast("⚠️ Nama minimal 3 huruf");
  loading(true);
  try{
    const qName=query(collection(db,"users"),where("username","==",name));
    const found=await getDocs(qName);
    if(!found.empty)return showToast("❌ Nama sudah dipakai!");
    const vipDays=1+Math.floor(Math.random()*3),now=Date.now(),publicId=await makePublicUserId();
    const fresh={username:name,email:currentUser.email,userId:publicId,joinedAt:now,isPremium:true,premiumUntil:now+vipDays*86400000,totalBought:0,isHidden:false,welcomeVip:true};
    await setDoc(doc(db,"users",currentUser.uid),fresh);
    userData=fresh;
    showToast(`🎉 Selamat bergabung! VIP gratis ${vipDays} hari aktif.`);
    await loadApp();
    if($("profileUserId"))$("profileUserId").textContent="ID USER: "+publicId;
  }catch(e){showToast("❌ Gagal membuat profil: "+e.message)}finally{loading(false)}
};
// Existing accounts get a short numeric public ID once; Firebase UID remains the secure document key.
const originalLoadProductsForPublicId=loadProducts;
const ensurePublicId=async()=>{
  if(!currentUser||!userData||userData.userId&&/^\d{6}$/.test(String(userData.userId)))return;
  try{const publicId=await makePublicUserId();await updateDoc(doc(db,"users",currentUser.uid),{userId:publicId});userData.userId=publicId;}catch(e){console.warn("Public ID:",e)}
};

// History: delete one entry or clear all entries belonging to the signed-in user.
window.loadMyHistory=async()=>{
  const box=$("profileHistory");if(!box)return;
  const opening=box.style.display==="none";box.style.display=opening?"block":"none";if(!opening)return;
  box.innerHTML="Memuat riwayat...";
  try{
    const snap=await getDocs(query(collection(db,"users",currentUser.uid,"history"),orderBy("createdAt","desc")));
    if(snap.empty){box.innerHTML='<div class="history-item">Belum ada riwayat pembelian.</div>';return;}
    box.innerHTML='<div class="history-toolbar"><button onclick="window.clearMyHistory()">HAPUS SEMUA RIWAYAT</button></div>'+snap.docs.map(d=>{
      const h=d.data();return `<div class="history-item"><strong>${escapeHTML(h.title||"Produk")}</strong><div class="history-meta">${escapeHTML(h.status||"Menunggu konfirmasi")} · ${new Date(h.createdAt||Date.now()).toLocaleString("id-ID")}</div><div>Rp ${money(h.total??h.price??0)}</div><div class="history-meta">Order: ${escapeHTML(h.orderId||"-")}</div><button class="history-delete" onclick="window.deleteMyHistoryItem('${d.id}')">HAPUS RIWAYAT INI</button></div>`;
    }).join("");
  }catch(e){box.innerHTML='<div class="history-item">Gagal memuat riwayat: '+escapeHTML(e.message)+'</div>';}
};
window.deleteMyHistoryItem=async id=>{
  if(!currentUser||!await uiConfirm("Hapus riwayat pembelian ini?","Hapus riwayat"))return;
  try{await deleteDoc(doc(db,"users",currentUser.uid,"history",id));showToast("Riwayat dihapus.");$("profileHistory").style.display="block";const b=$("profileHistory");b.style.display="none";await window.loadMyHistory();}catch(e){showToast("Gagal menghapus: "+e.message)}
};
window.clearMyHistory=async()=>{
  if(!currentUser||!await uiConfirm("Hapus SEMUA riwayat pembelian? Tindakan ini tidak bisa dibatalkan.","Hapus semua riwayat"))return;
  try{const snap=await getDocs(collection(db,"users",currentUser.uid,"history"));for(const item of snap.docs)await deleteDoc(item.ref);showToast("Semua riwayat berhasil dihapus.");$("profileHistory").style.display="none";await window.loadMyHistory();}catch(e){showToast("Gagal menghapus riwayat: "+e.message)}
};

// Mail conversations are stored per-user. Only ordinary owner messages accept replies;
// warnings remain read-only. Legacy warning/discount notices are kept visible as before.
let memberMailCache=[];
const mailRefFor=uid=>collection(db,"users",uid,"mail");
window.openOwnerInbox=async()=>{
  if(!currentUser||currentUser.email===OWNER_EMAIL)return;
  const wrap=document.getElementById("ownerInboxModal")||document.createElement("div");
  wrap.id="ownerInboxModal";wrap.className="owner-inbox-wrap";
  wrap.innerHTML='<div class="owner-inbox-card"><div class="owner-inbox-head"><b>✉ KOTAK SURAT</b><button onclick="window.closeOwnerInbox()">TUTUP</button></div><div class="owner-inbox-list" id="memberMailList">Memuat pesan...</div></div>';
  if(!wrap.isConnected)document.body.appendChild(wrap);wrap.classList.add("show");
  try{
    const snap=await getDocs(query(mailRefFor(currentUser.uid),orderBy("createdAt","desc")));
    memberMailCache=snap.docs.map(d=>({id:d.id,...d.data()}));
    const legacy=inboxNoticeItems.filter(n=>!memberMailCache.some(m=>m.senderRole==="owner"&&(m.message||"")===(n.message||"")&&(m.type||"message")===(n.type||"message"))).map(n=>({id:noticeKeyFor(n),message:n.message,type:n.type||"message",createdAt:n.createdAt,senderRole:"owner",legacy:true,replyAllowed:(n.type||"message")!=="warning"}));
    const all=[...memberMailCache.map(m=>({...m,replyAllowed:m.senderRole==="owner"&&(m.type||"message")!=="warning"&&m.replyAllowed!==false})),...legacy].sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0));
    const host=document.getElementById("memberMailList");
    host.innerHTML=all.length?all.map(m=>`<div class="mail-message ${m.senderRole==="member"?"member":(m.type||"message")==="warning"?"warning":"owner"}"><b>${m.senderRole==="member"?"BALASAN KAMU":(m.type||"message")==="warning"?"⚠ WARNING":"PESAN OWNER"}</b><p>${escapeHTML(m.message||"")}</p><small>${new Date(Number(m.createdAt)||Date.now()).toLocaleString("id-ID")}</small><div class="mail-actions">${m.legacy?"":`<button onclick="window.deleteMyMail('${m.id}')">HAPUS</button>`}${m.replyAllowed?`<button onclick="window.replyOwnerMail('${m.id}')">BALAS PESAN</button>`:""}</div></div>`).join(""):'<div class="owner-inbox-empty">Belum ada pesan.</div>';
    inboxNoticeItems.forEach(n=>setNoticeState(noticeKeyFor(n),{read:true}));updateInboxDot();
  }catch(e){document.getElementById("memberMailList").textContent="Gagal memuat pesan: "+e.message;}
};
window.deleteMyMail=async id=>{
  if(!currentUser||!await uiConfirm("Hapus pesan ini dari kotak surat kamu?","Hapus pesan"))return;
  try{await deleteDoc(doc(db,"users",currentUser.uid,"mail",id));showToast("Pesan dihapus.");await window.openOwnerInbox();}catch(e){showToast("Gagal menghapus pesan: "+e.message)}
};
window.replyOwnerMail=async id=>{
  if(!currentUser)return;
  const original=memberMailCache.find(m=>m.id===id);const legacy=inboxNoticeItems.find(n=>noticeKeyFor(n)===id);const source=original||legacy;if(!source||(source.senderRole&&source.senderRole!=="owner")||(source.type||"message")==="warning")return showToast("Pesan ini tidak bisa dibalas.");
  const message=await uiPrompt("Tulis balasan untuk Owner:","Balas pesan","Tulis balasan...");if(message===null)return;if(!message.trim())return showToast("Balasan tidak boleh kosong.");
  try{await addDoc(mailRefFor(currentUser.uid),{message:message.trim(),type:"reply",senderRole:"member",replyTo:id,replyToMessage:source.message||"",createdAt:Date.now(),read:false});showToast("Balasan terkirim ke Owner.");await window.openOwnerInbox();}catch(e){showToast("Gagal mengirim balasan: "+e.message)}
};

// Owner can send normal mail or warnings and sees recent registrations in a dedicated panel.
window.sendMailToMember=async uid=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  const message=$("ownerMailText_"+uid)?.value.trim();if(!message)return showToast("Tulis pesan terlebih dahulu.");
  const type=$("ownerMailType_"+uid)?.value||"message";
  try{await addDoc(mailRefFor(uid),{message,type,senderRole:"owner",replyAllowed:type==="message"&&($("ownerMailReply_"+uid)?.value||"yes")==="yes",createdAt:Date.now(),read:false});showToast(type==="warning"?"Warning terkirim.":"Pesan terkirim ke kotak surat member.");$("ownerMailText_"+uid).value="";}catch(e){showToast("Gagal mengirim: "+e.message)}
};
window.openOwnerMemberMail=async uid=>{
  if(currentUser?.email!==OWNER_EMAIL)return;
  const u=ownerUsersCache.find(x=>x.id===uid);if(!u)return;
  let history="";
  try{const ms=await getDocs(query(mailRefFor(uid),orderBy("createdAt","desc")));history=ms.docs.map(d=>{const m=d.data();return `<div class="mail-message ${m.senderRole==="member"?"member":"owner"}"><b>${m.senderRole==="member"?"BALASAN MEMBER":"PESAN OWNER"}</b><p>${escapeHTML(m.message||"")}</p><small>${new Date(Number(m.createdAt)||Date.now()).toLocaleString("id-ID")}</small></div>`}).join("");}catch(e){history=`<p class="voucher-meta">Riwayat pesan belum bisa dimuat: ${escapeHTML(e.message)}</p>`;}
  ownerOpenModal("KOTAK SURAT MEMBER",`<p>${escapeHTML(u.username||u.email||"Member")} · ID ${escapeHTML(u.userId||"-")}</p><div style="max-height:38vh;overflow:auto">${history||'<p class="voucher-meta">Belum ada percakapan.</p>'}</div><hr style="border-color:#49345b;margin:12px 0"><select id="ownerMailType_${uid}" class="form-control"><option value="message">Pesan biasa (bisa dibalas)</option><option value="warning">Warning (tidak bisa dibalas)</option></select><label class="form-label">IZINKAN BALASAN</label><select id="ownerMailReply_${uid}" class="form-control"><option value="yes">Boleh dibalas</option><option value="no">Tidak bisa dibalas</option></select><textarea id="ownerMailText_${uid}" class="form-control" rows="4" placeholder="Tulis pesan..."></textarea><button class="btn-main" onclick="window.sendMailToMember('${uid}')">KIRIM KE KOTAK SURAT</button>`);
};
const priorOwnerDashboardForMail=window.openOwnerDashboard;
window.openOwnerDashboard=async()=>{
  await priorOwnerDashboardForMail();
  if(currentUser?.email!==OWNER_EMAIL)return;
  try{
    const snap=await getDocs(collection(db,"users"));
    const allUsers=snap.docs.map(d=>({id:d.id,...d.data()})).filter(u=>!u.isHidden&&u.email!==OWNER_EMAIL);
    const recent=allUsers.slice().sort((a,b)=>(Number(b.joinedAt)||0)-(Number(a.joinedAt)||0)).slice(0,8);
    const replies=[];
    for(const u of allUsers){
      try{const ms=await getDocs(query(mailRefFor(u.id),orderBy("createdAt","desc")));
        ms.docs.forEach(d=>{const m=d.data();if(m.senderRole==="member")replies.push({uid:u.id,user:u,message:m.message||"",createdAt:Number(m.createdAt)||0});});
      }catch(e){console.warn("Inbox member",u.id,e)}
    }
    replies.sort((a,b)=>b.createdAt-a.createdAt);
    const inbox=document.createElement("section");inbox.className="owner-panel-card";inbox.id="ownerDashboardInbox";
    inbox.innerHTML=`<div class="owner-panel-title">✉ KOTAK MASUK OWNER</div><div class="voucher-meta">Balasan dan percakapan terbaru dari member.</div>${replies.length?replies.slice(0,15).map(r=>`<div class="new-member-card"><b>${escapeHTML(r.user.username||r.user.email||"Member")}</b><small>${escapeHTML(r.user.email||"")} · ID ${escapeHTML(r.user.userId||"-")}</small><p>${escapeHTML(r.message)}</p><small>${new Date(r.createdAt||Date.now()).toLocaleString("id-ID")}</small><div class="mail-actions"><button onclick="window.openOwnerMemberMail('${r.uid}')">BUKA PERCAKAPAN</button></div></div>`).join(""):'<div class="voucher-meta">Belum ada balasan dari member.</div>'}`;
    const panel=document.createElement("section");panel.className="owner-panel-card";panel.id="ownerRecentMembers";panel.innerHTML=`<div class="owner-panel-title">✦ MEMBER BARU BERGABUNG</div><div class="voucher-meta">Pendaftaran terbaru.</div>${recent.length?recent.map(u=>`<div class="new-member-card"><b>${escapeHTML(u.username||"Member baru")}</b><small>${escapeHTML(u.email||"")} · ID ${escapeHTML(u.userId||"-")}</small><small>Daftar: ${u.joinedAt?new Date(u.joinedAt).toLocaleString("id-ID"):"Tanggal tidak tersedia"}</small><div class="mail-actions"><button onclick="window.openOwnerMemberMail('${u.id}')">KIRIM / LIHAT PESAN</button></div></div>`).join(""):'<div class="voucher-meta">Belum ada member.</div>'}`;
    $("ownerBody").prepend(panel);$("ownerBody").prepend(inbox);
  }catch(e){console.warn("Panel inbox/member baru:",e)}
};
// Keep the inbox button anchored left after each login and migrate legacy IDs safely.
const originalCheckWarningWithMail=window.checkGlobalWarning;
window.checkGlobalWarning=async()=>{
  await originalCheckWarningWithMail();
  if(currentUser&&currentUser.email!==OWNER_EMAIL){ensureInboxButton();return;}
  if(currentUser?.email===OWNER_EMAIL){
    try{
      const [usersSnap,settingsSnap]=await Promise.all([getDocs(collection(db,"users")),getDoc(doc(db,"settings","config"))]);
      const seen=Number(settingsSnap.exists()?settingsSnap.data().ownerLastSeenAt:0);
      const fresh=usersSnap.docs.map(d=>d.data()).filter(u=>u.email!==OWNER_EMAIL&&!u.isHidden&&Number(u.joinedAt)>seen);
      if(fresh.length)showToast(`✦ Ada ${fresh.length} member baru bergabung! Buka Dashboard Owner.`);
      await setDoc(doc(db,"settings","config"),{ownerLastSeenAt:Date.now()},{merge:true});
    }catch(e){console.warn("Notifikasi member baru:",e);}
  }
};
const originalHandleAuthState=onAuthStateChanged;
// Existing Firebase Auth observer remains the source of truth; ensure public ID after app data loads.
const ensureIdAfterAuth=async()=>{await ensurePublicId();if(userData?.userId&&$("profileUserId"))$("profileUserId").textContent="ID USER: "+userData.userId;};


// ===== CUSTOM DARK DIALOGS (replace browser prompt/confirm panels) =====
window.__customDialog=(opts={})=>new Promise(resolve=>{
  let root=document.getElementById("customDialogRoot");
  if(!root){root=document.createElement("div");root.id="customDialogRoot";root.className="custom-dialog-overlay";document.body.appendChild(root);}
  const input=opts.input?`<input id="customDialogInput" class="form-control" placeholder="${escapeHTML(opts.placeholder||"")}" value="${escapeHTML(opts.value||"")}" ${opts.multiline?"style='min-height:100px'":""}>`:"";
  root.innerHTML=`<div class="custom-dialog-card"><div class="custom-dialog-mark">${opts.input?"✎":"✦"}</div><div class="custom-dialog-title">${escapeHTML(opts.title||"KONFIRMASI")}</div><p>${escapeHTML(opts.message||"")}</p>${input}<div class="custom-dialog-actions"><button class="custom-dialog-cancel" id="customDialogCancel">BATAL</button><button class="custom-dialog-ok" id="customDialogOk">${escapeHTML(opts.okText||"LANJUT")}</button></div></div>`;
  root.classList.add("show");
  const finish=value=>{root.classList.remove("show");root.innerHTML="";resolve(value);};
  root.querySelector("#customDialogCancel").onclick=()=>finish(opts.input?null:false);
  root.querySelector("#customDialogOk").onclick=()=>finish(opts.input?root.querySelector("#customDialogInput").value:true);
  root.onclick=e=>{if(e.target===root)finish(opts.input?null:false)};
  if(opts.input){const el=root.querySelector("#customDialogInput");el.focus();el.onkeydown=e=>{if(e.key==="Enter"&&!opts.multiline){e.preventDefault();finish(el.value)}};}
});
window.uiConfirm=(message,title="KONFIRMASI")=>window.__customDialog({message,title,okText:"YA, LANJUT"});
window.uiPrompt=(message,title="INPUT",placeholder="Masukkan teks...")=>window.__customDialog({message,title,placeholder,input:true,okText:"SIMPAN"});
window.renderOwnerUsersList=()=>{
  const host=$("userListContainer");if(!host)return;
  const q=($("ownerUserSearch")?.value||"").trim().toLowerCase();
  const filtered=ownerUsersCache.filter(u=>[u.username,u.email,u.userId,u.id].some(v=>String(v||"").toLowerCase().includes(q)));
  host.innerHTML=filtered.length?filtered.map(u=>`<div class="owner-user-card"><div class="owner-user-top"><div class="owner-user-avatar">${escapeHTML((u.username||"U").charAt(0).toUpperCase())}</div><div class="owner-user-info"><div class="name">${escapeHTML(u.username||"Tanpa Nama")}</div><div class="email">${escapeHTML(u.email||"Email kosong")}</div><div class="email owner-id">ID: ${escapeHTML(u.userId||"-")}</div></div></div><div class="owner-user-meta"><span class="user-tag">${u.isPremium&&(!u.premiumUntil||Number(u.premiumUntil)>Date.now())?"MEMBER VIP":"MEMBER REGULER"}</span>${u.isPremium?`<span class="user-tag vip">VIP ${escapeHTML(u.vipTier||vipTierFor(u)?.name||"MEMBER")} • ${vipDuration(u)}</span>`:""}<span class="user-tag">Gabung ${u.joinedAt?new Date(u.joinedAt).toLocaleDateString("id-ID"):"-"}</span></div><div class="owner-user-actions"><button class="btn-mini" onclick="window.inspectUser('${u.id}')">PERIKSA</button><button class="btn-mini" onclick="window.openAddHistory('${u.id}')">+ RIWAYAT</button><button class="btn-mini" onclick="window.openPersonalDiscount('${u.id}')">DISKON</button><button class="btn-mini del" onclick="window.deleteUser('${u.id}')">NONAKTIFKAN</button><button class="btn-mini" onclick="window.openOwnerMemberMail('${u.id}')">PESAN</button></div></div>`).join(""):'<div class="voucher-meta">'+(q?'User tidak ditemukan.':'Belum ada user.')+'</div>';

};
// OWNER ORDER CONTROL: read member history and let Owner update order states.
window.refreshOwnerOrders=async()=>{
 if(currentUser?.email!==OWNER_EMAIL)return;
 const host=$("ownerOrdersList");if(!host)return;host.innerHTML='<div class="voucher-meta">Memuat pesanan...</div>';
 try{
  const usersSnap=await getDocs(collection(db,"users"));const rows=[];
  for(const u of usersSnap.docs){const hs=await getDocs(query(collection(db,"users",u.id,"history"),orderBy("createdAt","desc")));hs.forEach(h=>{const d=h.data();const status=String(d.status||"Menunggu konfirmasi").trim().toLowerCase();const isCancelled=status==="dibatalkan"||status==="dibatalkan oleh user"||status==="cancelled"||status==="canceled";if(d.addedBy!=="owner"&&d.orderId&&!isCancelled)rows.push({uid:u.id,hid:h.id,user:u.data(),data:d});});}
  rows.sort((a,b)=>(Number(b.data.createdAt)||0)-(Number(a.data.createdAt)||0));
  if(!rows.length){host.innerHTML='<div class="voucher-meta">Belum ada pesanan aktif dari tombol WhatsApp.</div>';return;}
  const pending=rows.filter(x=>(x.data.status||"").toLowerCase().includes("menunggu")).length;
  host.innerHTML=`<div class="owner-order-summary">${rows.length} order · ${pending} menunggu konfirmasi</div>`+rows.map(x=>{const d=x.data;const status=d.status||"Menunggu konfirmasi";return `<div class="owner-order-card"><b>${escapeHTML(d.title||"Produk")}</b><div class="voucher-meta">${escapeHTML(x.user.username||d.username||"User")} · ID ${escapeHTML(x.user.userId||d.userId||"-")}</div><div class="voucher-meta">${escapeHTML(d.orderId||"-")} · ${escapeHTML(d.admin||"Admin belum dipilih")}</div><div class="owner-order-price">Rp ${money(d.total??d.price??0)}</div><div class="owner-order-status">Status: <b>${escapeHTML(status)}</b></div><div class="owner-order-actions"><button class="btn-mini vip" onclick="window.setOwnerOrderStatus('${x.uid}','${x.hid}','Dikonfirmasi')">KONFIRMASI</button><button class="btn-mini" onclick="window.setOwnerOrderStatus('${x.uid}','${x.hid}','Diproses')">DIPROSES</button><button class="btn-mini" onclick="window.setOwnerOrderStatus('${x.uid}','${x.hid}','Selesai')">SELESAI</button><button class="btn-mini del" onclick="window.setOwnerOrderStatus('${x.uid}','${x.hid}','Dibatalkan')">BATALKAN</button></div></div>`}).join("");
 }catch(e){host.innerHTML='<div class="voucher-meta">Gagal memuat order: '+escapeHTML(e.message)+'</div>';}
};
window.setOwnerOrderStatus=async(uid,hid,status)=>{if(currentUser?.email!==OWNER_EMAIL)return;try{const href=doc(db,"users",uid,"history",hid),hs=await getDoc(href);if(!hs.exists())throw new Error("Order tidak ditemukan");const old=hs.data();await updateDoc(href,{status,updatedAt:Date.now(),updatedBy:"owner"});if(status==="Selesai"&&old.status!=="Selesai"){const ur=doc(db,"users",uid),us=await getDoc(ur);if(us.exists())await updateDoc(ur,{totalBought:(Number(us.data().totalBought)||0)+1});}showToast("Status order diperbarui: "+status);await window.refreshOwnerOrders();}catch(e){showToast("Gagal memperbarui status: "+e.message);}};
const priorDashboardWithOrders=window.openOwnerDashboard;
window.openOwnerDashboard=async function(){const result=await priorDashboardWithOrders.apply(this,arguments);if(currentUser?.email!==OWNER_EMAIL)return result;let panel=$("ownerOrdersPanel");if(!panel){panel=document.createElement("section");panel.id="ownerOrdersPanel";panel.className="owner-panel-card";panel.innerHTML='<div class="owner-panel-title">PESANAN MASUK / KONFIRMASI</div><p class="voucher-meta">Order baru tercatat ketika user menekan Admin 1 atau Admin 2 untuk membuka WhatsApp.</p><button class="btn-main" onclick="window.refreshOwnerOrders()">REFRESH PESANAN</button><div id="ownerOrdersList"></div>';$("ownerBody").prepend(panel);}await window.refreshOwnerOrders();return result;};



// ===== MOTION JUICE UPGRADE: visual-only enhancements =====
(function(){
  const reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Toast variants: keep the existing API and 3-second lifetime.
  const toast=document.getElementById("toast");
  window.showToast=function(message){
    if(!toast)return;
    const msg=String(message??"");
    const kind=/(❌|gagal|error|ditolak|tidak valid|tidak ditemukan|akses ditolak)/i.test(msg)?"error":
      (/(⚠️|peringatan|warning|tunggu|belum|periksa)/i.test(msg)?"warning":
      (/(✅|berhasil|tersimpan|dibuat|diperbarui|diaktifkan|selesai)/i.test(msg)?"success":"info"));
    toast.textContent=msg;
    toast.classList.remove("toast-success","toast-error","toast-warning","toast-info");
    toast.classList.add("toast-"+kind,"show");
    clearTimeout(toast._timer);
    toast._timer=setTimeout(()=>toast.classList.remove("show"),3000);
    if(kind==="success"&&/(vip|pesanan.*selesai|transaksi.*selesai|pembelian.*berhasil)/i.test(msg))window.celebrateConfetti?.();
  };

  // Light confetti burst, no external libraries.
  window.celebrateConfetti=function(){
    if(reduceMotion)return;
    const colors=["#a78bfa","#22d3ee","#34d399","#fbbf24","#fb7185","#f472b6"];
    const count=52;
    for(let i=0;i<count;i++){
      const piece=document.createElement("i");
      piece.className="jb-confetti-piece";
      piece.style.left=(Math.random()*100)+"vw";
      piece.style.background=colors[i%colors.length];
      piece.style.setProperty("--drift",((Math.random()-.5)*220)+"px");
      piece.style.setProperty("--spin",(360+Math.random()*1080)+"deg");
      piece.style.setProperty("--fall",(1.8+Math.random()*1.5)+"s");
      piece.style.animationDelay=(Math.random()*.25)+"s";
      document.body.appendChild(piece);
      setTimeout(()=>piece.remove(),3900);
    }
  };

  // Reversible reveal: cards replay their entrance motion whenever they
  // re-enter the viewport. This also handles cards inserted by Firestore.
  let revealObserver=null;
  const revealTimers=new WeakMap();
  const revealState=new WeakMap();

  function prepareReveal(root){
    if(!root)return;
    Array.from(root.children).forEach((el,index)=>{
      if(el.classList.contains("file-empty"))return;
      if(el.dataset.motionReady!=="1"){
        el.dataset.motionReady="1";
        el.classList.add("motion-reveal");
      }
      el.style.setProperty("--motion-delay",reduceMotion?"0ms":((index%5)*35)+"ms");
      if(revealObserver){
        revealObserver.observe(el);
      }else{
        el.classList.add("is-visible");
        el.style.opacity="1";
        el.style.transform="none";
      }
    });
  }

  if("IntersectionObserver" in window&&!reduceMotion){
    revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        const el=entry.target;
        const wasVisible=revealState.get(el)===true;
        if(entry.isIntersecting){
          if(wasVisible)return;
          revealState.set(el,true);
          const pending=revealTimers.get(el);
          if(pending)cancelAnimationFrame(pending);
          el.classList.remove("is-visible");
          // Force style resolution so removing/re-adding reliably restarts
          // the CSS keyframe animation on Android WebView as well.
          void el.offsetWidth;
          const frame=requestAnimationFrame(()=>{
            el.classList.add("is-visible");
            revealTimers.delete(el);
          });
          revealTimers.set(el,frame);
        }else{
          revealState.set(el,false);
          const pending=revealTimers.get(el);
          if(pending)cancelAnimationFrame(pending);
          revealTimers.delete(el);
          el.classList.remove("is-visible");
        }
      });
    },{threshold:0.08,rootMargin:"0px 0px -2% 0px"});
  }

  const productGrid=document.getElementById("productGrid");
  const fileGrid=document.getElementById("fileGrid");
  [productGrid,fileGrid].forEach(root=>{
    if(!root)return;
    prepareReveal(root);
    if("MutationObserver" in window){
      new MutationObserver(()=>prepareReveal(root)).observe(root,{childList:true});
    }
  });
  // Fade/slide between main tabs without changing the original tab business logic.
  const originalSwitchTab=window.switchTab;
  if(typeof originalSwitchTab==="function"){
    window.switchTab=function(tab){
      const names=["Katalog","Riwayat","Profil","Dashboard"];
      const current=names.map(n=>document.getElementById("tab"+n)).find(el=>el&&getComputedStyle(el).display!=="none");
      if(reduceMotion||!current||current.id==="tab"+tab){originalSwitchTab(tab);const next=document.getElementById("tab"+tab);next?.classList.add("motion-tab-enter");return;}
      current.style.transition="opacity .18s ease,transform .18s ease";
      current.style.opacity="0";current.style.transform="translate3d(0,-5px,0)";
      setTimeout(()=>{
        originalSwitchTab(tab);
        const next=document.getElementById("tab"+tab);
        if(next){
          next.classList.remove("motion-tab-enter");
          next.style.opacity="0";next.style.transform="translate3d(0,9px,0)";
          requestAnimationFrame(()=>requestAnimationFrame(()=>{
            next.style.transition="opacity .42s cubic-bezier(.22,1,.36,1),transform .42s cubic-bezier(.22,1,.36,1)";
            next.style.opacity="1";next.style.transform="translate3d(0,0,0)";
            next.classList.add("motion-tab-enter");
          }));
        }
        current.style.opacity="";current.style.transform="";current.style.transition="";
      },180);
    };
  }
})();
