(function(){
 const ADMIN_NUMBERS={1:"6283117700295",2:"6288268165787"};
 const $id=id=>document.getElementById(id);
 window.toggleSiteMenu=function(open){
  const drawer=$id("siteMenuDrawer"),backdrop=$id("siteMenuBackdrop"),trigger=$id("siteMenuTrigger");
  if(!drawer||!backdrop)return;
  const active=!!open;drawer.classList.toggle("open",active);backdrop.classList.toggle("show",active);
  drawer.setAttribute("aria-hidden",String(!active));trigger?.setAttribute("aria-expanded",String(active));
  document.body.classList.toggle("site-menu-active",active);
 };
 window.contactStoreAdmin=function(which){
  const number=ADMIN_NUMBERS[which];if(!number)return;
  const msg="Halo Admin JB DANZ X DAPZ, saya ingin bertanya tentang produk di store.";
  window.open("https://wa.me/"+number+"?text="+encodeURIComponent(msg),"_blank","noopener");
 };
 window.copyStoreAdmin=async function(which){
  const number=ADMIN_NUMBERS[which];if(!number)return;
  try{await navigator.clipboard.writeText("+"+number);window.showToast?.("Nomor Admin "+which+" berhasil disalin");}
  catch(e){const t=document.createElement("textarea");t.value="+"+number;document.body.appendChild(t);t.select();try{document.execCommand("copy");window.showToast?.("Nomor Admin disalin");}catch(_){window.showToast?.("Gagal menyalin nomor");}t.remove();}
 };
 window.openStoreInfo=function(){
  showInfo("Informasi Store",`
   <p><b>JB DANZ X DAPZ STORE</b> menyediakan katalog akun dan file digital. Ketersediaan, detail akun, dan harga mengikuti informasi yang tampil pada produk.</p>
   <h4>SEBELUM TRANSAKSI</h4><p>Pastikan membaca spesifikasi produk, status Ready/Sold, harga akhir, serta ketentuan yang diberikan admin. Jangan mengirim pembayaran sebelum detail pesanan dikonfirmasi.</p>
   <h4>CUSTOMER SERVICE</h4><p>Admin 1: +62 831-1770-0295<br>Admin 2: +62 882-6816-5787</p>
   <p>Gunakan tombol chat untuk menghubungi admin. Jam operasional tidak ditampilkan karena belum ada jadwal resmi yang dikonfigurasi.</p>
   <div class="info-call"><button onclick="window.contactStoreAdmin(1)">Chat Admin 1</button><button onclick="window.contactStoreAdmin(2)">Chat Admin 2</button></div>`);
 };
 window.openOrderGuide=function(){
  showInfo("Panduan Cara Order",`
   <div class="guide-step"><b>01</b><span>Pilih produk dengan status <b>Ready</b>, lalu buka detailnya.</span></div>
   <div class="guide-step"><b>02</b><span>Baca spesifikasi, harga, dan informasi diskon atau voucher yang berlaku.</span></div>
   <div class="guide-step"><b>03</b><span>Tekan tombol Admin 1 atau Admin 2. Pesan pesanan akan disiapkan melalui WhatsApp.</span></div>
   <div class="guide-step"><b>04</b><span>Konfirmasi ketersediaan, detail akun, total pembayaran, dan instruksi transaksi dengan admin.</span></div>
   <div class="guide-step"><b>05</b><span>Simpan bukti percakapan dan pembayaran. Periksa produk setelah diterima.</span></div>
   <p>Catatan: tombol order membuka WhatsApp; transaksi belum dianggap selesai hanya dengan membuka chat.</p>`);
 };
 window.openStoreFaq=function(){
  showInfo("Pertanyaan Umum",`
   <h4>Bagaimana cara membeli?</h4><p>Pilih produk Ready, buka detail, lalu hubungi admin melalui tombol WhatsApp.</p>
   <h4>Kenapa produk tidak bisa dipesan?</h4><p>Produk berstatus Sold mungkin sudah tidak tersedia. Hubungi admin untuk memastikan stok.</p>
   <h4>Bagaimana diskon VIP digunakan?</h4><p>Diskon VIP mengikuti tier akun dan aturan produk yang ditampilkan. Periksa ringkasan harga sebelum order.</p>
   <h4>Bagaimana jika pembayaran atau pesanan bermasalah?</h4><p>Hubungi admin yang menangani pesanan dan sertakan ID order serta bukti percakapan/pembayaran.</p>
   <h4>Apakah admin selalu online?</h4><p>Status online dan jam operasional belum disediakan di aplikasi. Silakan kirim pesan WhatsApp untuk konfirmasi.</p>`);
 };
 function showInfo(title,content){const modal=$id("siteInfoModal");if(!modal)return;$id("siteInfoTitle").textContent=title;$id("siteInfoContent").innerHTML=content;modal.classList.add("show");}
 window.closeSiteInfo=function(){$id("siteInfoModal")?.classList.remove("show");};
 window.clearCatalogSearch=function(){const input=$id("catalogLiveSearch");if(input){input.value="";input.dispatchEvent(new Event("input"));input.focus();}};
 function applyCatalogSearch(){
  const input=$id("catalogLiveSearch");if(!input)return;
  const q=input.value.trim().toLocaleLowerCase("id");
  const clear=$id("catalogSearchClear");if(clear)clear.style.display=q?"block":"none";
  let visible=0,total=0;
  ["productGrid","fileGrid","panelProductGrid"].forEach(id=>{
   const root=$id(id);if(!root)return;
   [...root.children].forEach(card=>{
    if(card.classList.contains("file-empty"))return;
    total++;const match=!q||card.innerText.toLocaleLowerCase("id").includes(q);
    card.dataset.searchHidden=match?"0":"1";card.style.display=match?"":"none";if(match)visible++;
   });
  });
  const hint=$id("catalogSearchHint");if(hint)hint.textContent=q?(visible+" hasil cocok dari katalog akun dan file"):"Cari cepat di katalog akun dan file";
 }
 document.addEventListener("DOMContentLoaded",()=>{
  $id("catalogLiveSearch")?.addEventListener("input",applyCatalogSearch);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){window.toggleSiteMenu(false);window.closeSiteInfo();}});
  // Keep search results accurate after the app refreshes its product/file grids.
  const targets=[$id("productGrid"),$id("fileGrid"),$id("panelProductGrid")].filter(Boolean);
  if(window.MutationObserver)targets.forEach(target=>new MutationObserver(()=>applyCatalogSearch()).observe(target,{childList:true,subtree:false}));
 });
})();
