import {selectOwnEntry} from './signature-zip.js';
const $=id=>document.getElementById(id);let me=null,docs=[],image='',assetDigest='',busy=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=s=>{$('status').textContent=s};
async function api(path,data){const r=await fetch(path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const x=await r.json();if(!r.ok)throw Error(x.error||'Permintaan gagal');return x}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){msg(e.message)}finally{busy=false}}
async function refresh(){docs=await api('/api/documents');$('documents').innerHTML=docs.length?docs.map(d=>'<article><div><strong>'+esc(d.staff.name)+'</strong><small>'+esc(d.staff.profession)+' · '+d.approvedCount+'/'+d.requiredCount+' persetujuan</small><small>Hash PDF: '+esc(d.reviewHash.slice(0,16))+'…</small></div><div><a href="/api/documents/'+d.id+'/review" target="_blank" rel="noopener">Periksa PDF 12 halaman</a> '+(d.final?'<a href="/api/documents/'+d.id+'/final" target="_blank" rel="noopener">PDF final</a>':d.myDuties&&!d.myApproved?'<label class="check"><input type="checkbox" data-id="'+d.id+'"> Pilih</label>':'<small>'+ (d.myApproved?'Sudah disetujui oleh Anda':'Menunggu pejabat lain')+'</small>')+'</div></article>').join(''):'<p>Belum ada dokumen dalam kewenangan akun ini.</p>'}
async function show(u){me=u;$('login').hidden=true;$('workspace').hidden=false;$('identity').textContent=u.name+' · '+u.role;$('submitBox').hidden=!u.permissions.includes('admin');$('signBox').hidden=!u.permissions.some(p=>['reviewer','committee'].includes(p));await refresh()}
$('loginBtn').onclick=()=>run(async()=>{const u=await api('/api/login',{id:$('user').value,password:$('pass').value});$('pass').value='';await show(u);msg('Berhasil masuk')});
$('logout').onclick=()=>run(async()=>{await api('/api/logout',{});location.reload()});
$('refresh').onclick=()=>run(refresh);
$('submit').onclick=()=>run(async()=>{const f=$('pack').files[0];if(!f||f.size>8*1024*1024)throw Error('Pilih paket JSON maksimal 8 MB');const report=await api('/api/submit',JSON.parse(await f.text()));msg(report.map(r=>r.staffId+': '+(r.error||'diajukan')).join('\n'));await refresh()});
async function prepareImage(f){image='';assetDigest='';$('confirm').checked=false;$('assetConsent').checked=false;if(!f||f.size>5*1024*1024||!['image/png','image/jpeg'].includes(f.type))throw Error('Pilih PNG/JPG maksimal 5 MB');const bitmap=await createImageBitmap(f);const scale=Math.min(1,800/bitmap.width,400/bitmap.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();const im=ctx.getImageData(0,0,c.width,c.height),d=im.data;let x0=c.width,y0=c.height,x1=-1,y1=-1;for(let i=0;i<d.length;i+=4){const min=Math.min(d[i],d[i+1],d[i+2]),max=Math.max(d[i],d[i+1],d[i+2]);if(min>=245&&max-min<12)d[i+3]=0;else if(min>=215&&max-min<15)d[i+3]=Math.round(d[i+3]*(245-min)/30);if(d[i+3]>35){const k=i/4,x=k%c.width,y=Math.floor(k/c.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}if(x1-x0<5||y1-y0<5)throw Error('Goresan tidak ditemukan');ctx.putImageData(im,0,0);const pad=8,out=document.createElement('canvas');out.width=x1-x0+1+2*pad;out.height=y1-y0+1+2*pad;out.getContext('2d').drawImage(c,x0,y0,x1-x0+1,y1-y0+1,pad,pad,x1-x0+1,y1-y0+1);image=out.toDataURL('image/png');if(image.length>800000){image='';throw Error('PNG terlalu besar')}const cv=$('canvas'),p=cv.getContext('2d'),r=Math.min(cv.width/out.width,cv.height/out.height);p.clearRect(0,0,cv.width,cv.height);p.drawImage(out,(cv.width-out.width*r)/2,(cv.height-out.height*r)/2,out.width*r,out.height*r);msg('Periksa pratinjau tanda tangan sebelum menyetujui.')}
$('signature').onchange=()=>run(()=>prepareImage($('signature').files[0]));
$('signatureZip').onchange=()=>run(async()=>{
 const input=$('signatureZip'),f=input.files[0];image='';assetDigest='';$('confirm').checked=false;$('assetConsent').checked=false;$('canvas').getContext('2d').clearRect(0,0,400,160);
 try{
  if(!f||f.size>10*1024*1024)throw Error('Pilih ZIP maksimal 10 MB.');
  if(!window.JSZip)throw Error('Pembaca ZIP tidak tersedia.');
  const z=await window.JSZip.loadAsync(await f.arrayBuffer()),entries=Object.values(z.files);
  if(entries.length>150)throw Error('ZIP berisi terlalu banyak file.');
  const entry=selectOwnEntry(entries,me);
  // Read only the selected entry; reject large declared and decoded sizes.
  if(!Number.isSafeInteger(entry._data?.uncompressedSize)||entry._data.uncompressedSize>5*1024*1024)throw Error('PNG melebihi batas ukuran.');
  const data=await entry.async('uint8array');
  if(data.length>5*1024*1024||data.length<24||![137,80,78,71,13,10,26,10].every((b,i)=>data[i]===b))throw Error('File bukan PNG yang valid.');
  const d=new DataView(data.buffer,data.byteOffset,data.byteLength),w=d.getUint32(16),h=d.getUint32(20);
  if(!w||!h||w>4000||h>4000||w*h>4000000)throw Error('Dimensi PNG terlalu besar.');
  await prepareImage(new Blob([data],{type:'image/png'}));
  $('assetStatus').textContent='PNG pribadi dipilih dari ZIP. Periksa gambar, lalu simpan aset jika sesuai.';
 }finally{input.value=''}
});
async function loadAsset(){
 const a=await api('/api/my-signature');if(!a)throw Error('Belum ada aset tersimpan');
 const im=new Image();im.src=a.image;await im.decode();const cv=$('canvas'),ctx=cv.getContext('2d'),r=Math.min(cv.width/im.width,cv.height/im.height);
 ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(im,(cv.width-im.width*r)/2,(cv.height-im.height*r)/2,im.width*r,im.height*r);
 image=a.image;assetDigest=a.digest;$('confirm').checked=false;$('assetStatus').textContent='Aset pribadi dimuat. Persetujuan tetap diperlukan untuk setiap dokumen.';
}
$('loadAsset').onclick=()=>run(loadAsset);
$('saveAsset').onclick=()=>run(async()=>{const password=$('assetPassword').value;$('assetPassword').value='';if(!image||!$('assetConsent').checked||!password)throw Error('Periksa gambar, konfirmasi kepemilikan dan isi kata sandi.');const a=await api('/api/my-signature',{image,password,confirmed:true});assetDigest=a.digest;$('assetConsent').checked=false;$('confirm').checked=false;$('assetStatus').textContent='Aset pribadi tersimpan terenkripsi. Belum ada dokumen yang disetujui.'});
$('removeAsset').onclick=()=>run(async()=>{const password=$('assetPassword').value;$('assetPassword').value='';if(!$('assetConsent').checked||!password)throw Error('Konfirmasi dan kata sandi diperlukan.');if(!confirm('Hapus aset tanda tangan pribadi? PDF yang telah disetujui tetap utuh.'))return;await api('/api/my-signature/remove',{password,confirmed:true});image='';assetDigest='';$('assetConsent').checked=false;$('confirm').checked=false;$('canvas').getContext('2d').clearRect(0,0,400,160);$('assetStatus').textContent='Aset pribadi dihapus.'});
$('approve').onclick=()=>run(async()=>{if(!image||!$('confirm').checked)throw Error('Unggah gambar milik sendiri dan konfirmasi pemeriksaan');const selected=[...$('documents').querySelectorAll('[data-id]:checked')].map(el=>docs.find(d=>d.id===el.dataset.id)).filter(Boolean);if(!selected.length||selected.length>20)throw Error('Pilih 1–20 dokumen yang sudah diperiksa');if(!confirm('Setujui '+selected.length+' dokumen terpilih dengan akun Anda?'))return;const report=[];for(const d of selected){try{const x=await api('/api/documents/'+d.id+'/approve',{reviewHash:d.reviewHash,...(assetDigest?{assetDigest}:{image}),confirmed:true});report.push(d.staff.name+': '+(x.final?'final':'menunggu persetujuan lain'))}catch(e){report.push(d.staff.name+': '+e.message)}}$('confirm').checked=false;$('signature').value='';image='';assetDigest='';$('canvas').getContext('2d').clearRect(0,0,400,160);msg(report.join('\n'));await refresh()});
api('/api/me').then(show).catch(()=>{});
