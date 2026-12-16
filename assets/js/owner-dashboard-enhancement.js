// Dashboard visual enhancement only: keeps all existing Firebase and Owner handlers intact.
(function(){
  const original=window.openOwnerDashboard;
  if(typeof original!=='function')return;
  window.openOwnerDashboard=async function(){
    const result=await original.apply(this,arguments);
    try{
      const body=document.getElementById('ownerBody');
      if(!body)return result;
      let stats=document.getElementById('ownerRevampedStats');
      if(!stats){stats=document.createElement('section');stats.id='ownerRevampedStats';stats.className='owner-stats';body.prepend(stats);}
      const users=Array.isArray(window.ownerUsersCache)?window.ownerUsersCache:[];
      const activeVip=users.filter(u=>u.isPremium&&(!u.premiumUntil||Number(u.premiumUntil)>Date.now())).length;
      const products=Array.isArray(window.products)?window.products:[];
      const normal=products.filter(p=>p.type!=='file').length;
      const files=products.filter(p=>p.type==='file').length;
      stats.innerHTML=`<div class="owner-stat"><div class="owner-stat-label">TOTAL USER</div><div class="owner-stat-value">${users.length}</div></div><div class="owner-stat"><div class="owner-stat-label">MEMBER VIP AKTIF</div><div class="owner-stat-value">${activeVip}</div></div><div class="owner-stat"><div class="owner-stat-label">PRODUK AKUN</div><div class="owner-stat-value">${normal}</div></div><div class="owner-stat"><div class="owner-stat-label">FILE CHEAT</div><div class="owner-stat-value">${files}</div></div>`;
      const list=document.getElementById('userListContainer');
      if(list)list.classList.add('owner-user-list');
      const search=document.getElementById('ownerUserSearch');
      if(search&&!search.dataset.revamped){search.dataset.revamped='1';search.setAttribute('aria-label','Cari user secara langsung');}
    }catch(e){console.warn('Dashboard visual enhancement:',e)}
    return result;
  };
})();
