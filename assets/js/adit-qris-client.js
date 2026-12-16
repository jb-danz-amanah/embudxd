
(()=>{
  // Integrasi mengikuti dokumentasi Adit Official: Firebase Realtime Database langsung.
  const BASE='https://adit-project-3e57c-default-rtdb.asia-southeast1.firebasedatabase.app';
  let currentOrder=null, pollTimer=null, checking=false, paidResolve=null;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function ensureModal(){
    let root=document.getElementById('jbQrisOverlay');if(root)return root;
    root=document.createElement('div');root.id='jbQrisOverlay';
    root.innerHTML=`<section id="jbQrisCard"><div style="font-size:14px;letter-spacing:2px;color:#c4b5fd">JB DANZ X DAPZ STORE</div><h2>PEMBAYARAN QRIS</h2><div class="qris-muted" id="jbQrisProduct">Menyiapkan tagihan...</div><div id="jbQrisTotal">Rp 0</div><img id="jbQrisImage" alt="QRIS pembayaran"><div id="jbQrisStatus">Menghubungi Adit Official...</div><div id="jbQrisOrder"></div><div id="jbQrisActions"><button type="button" id="jbQrisCheck">CEK STATUS</button><button type="button" class="qris-secondary" id="jbQrisHide">SEMBUNYIKAN</button></div><a id="jbQrisSupport" target="_blank" rel="noopener">LANJUT KE WHATSAPP ADMIN</a></section>`;
    document.body.appendChild(root);
    root.querySelector('#jbQrisCheck').onclick=()=>checkStatus(true);
    root.querySelector('#jbQrisHide').onclick=()=>{root.classList.remove('show');let b=document.getElementById('jbQrisReopen');if(!b){b=document.createElement('button');b.id='jbQrisReopen';b.textContent='BUKA QRIS';b.style.cssText='position:fixed;right:14px;bottom:88px;z-index:2499;background:#6d28d9;color:#fff;border:2px solid #000;border-radius:12px;padding:12px;font:18px var(--font);box-shadow:4px 4px #000';b.onclick=()=>{root.classList.add('show');b.remove();};document.body.appendChild(b);}};
    return root;
  }
  function statusText(t){const el=document.getElementById('jbQrisStatus');if(el)el.textContent=t;}
  async function checkStatus(manual=false){
    if(!currentOrder||checking)return;checking=true;
    try{
      const res=await fetch(`${BASE}/orders/${encodeURIComponent(currentOrder)}.json`,{cache:'no-store'});
      if(!res.ok)throw new Error(`HTTP ${res.status}`);
      const data=await res.json();
      if(!data){statusText('Tagihan sedang diproses oleh bot. Menunggu QRIS...');return;}
      if(data.qris_image){
        const img=document.getElementById('jbQrisImage');
        if(img&&img.src!==data.qris_image){img.src=data.qris_image;img.style.display='block';}
        const total=Number(data.total_bayar??data.total??data.amount??0);
        document.getElementById('jbQrisTotal').textContent='Rp '+total.toLocaleString('id-ID');
        if(String(data.status||'').toLowerCase()!=='paid')statusText('QRIS siap. Scan melalui aplikasi pembayaran, lalu tunggu konfirmasi otomatis.');
      }
      if(String(data.status||'').toLowerCase()==='paid'){
        clearInterval(pollTimer);pollTimer=null;currentOrder=null;statusText('PEMBAYARAN BERHASIL TERKONFIRMASI!');
        const actions=document.getElementById('jbQrisActions');
        actions.innerHTML='<button type="button" id="jbQrisDone">SELESAI</button>';
        document.getElementById('jbQrisDone').onclick=()=>document.getElementById('jbQrisOverlay').classList.remove('show');
        if(paidResolve){const fn=paidResolve;paidResolve=null;fn(data);}
      }else if(manual&&!data.qris_image){statusText('QRIS belum tersedia. Bot masih memproses tagihan. Coba cek lagi sebentar.');}
    }catch(e){statusText('Koneksi sedang terganggu. Pengecekan otomatis akan dicoba lagi.');if(manual)console.warn('Adit QRIS status:',e);}
    finally{checking=false;}
  }
  async function pay({amount,product,orderId,supportUrl,idToken}){
    if(!idToken)throw new Error('Sesi login tidak valid. Silakan login ulang.');
    if(paidResolve)throw new Error('Masih ada tagihan QRIS yang belum selesai. Selesaikan dulu tagihan sebelumnya.');
    const nominal=Math.round(Number(amount)||0);
    if(nominal<1000)throw new Error('Nominal minimal pembayaran Rp 1.000.');
    const id=String(orderId||('JB-'+Date.now()+'-'+Math.random().toString(36).slice(2,7))).replace(/[^A-Za-z0-9_-]/g,'-');
    const res=await fetch('/api/create-order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:id,amount:nominal,product:String(product||'Pembelian JB DANZ X DAPZ STORE').slice(0,120),idToken})});
    const result=await res.json().catch(()=>null);
    if(!res.ok||!result?.ok)throw new Error(result?.error||`Gagal membuat tagihan (HTTP ${res.status}).`);
    if(pollTimer)clearInterval(pollTimer);
    currentOrder=id;ensureModal();
    const root=document.getElementById('jbQrisOverlay');root.classList.add('show');
    document.getElementById('jbQrisProduct').textContent=String(product||'Pembelian produk');
    document.getElementById('jbQrisTotal').textContent='Rp '+nominal.toLocaleString('id-ID');
    document.getElementById('jbQrisImage').style.display='none';document.getElementById('jbQrisImage').removeAttribute('src');
    document.getElementById('jbQrisOrder').textContent='ID TAGIHAN: '+id;
    const support=document.getElementById('jbQrisSupport');
    if(supportUrl){support.href=supportUrl;support.style.display='block';}else support.style.display='none';
    statusText('Tagihan dibuat. Menunggu bot menyiapkan QRIS...');
    const promise=new Promise(resolve=>{paidResolve=resolve;});
    await checkStatus();if(paidResolve)pollTimer=setInterval(()=>checkStatus(false),3000);
    return promise;
  }
  window.JBQris={pay,baseUrl:BASE};
})();
