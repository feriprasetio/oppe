// This module selects only an account's own file in a locally opened ZIP.
// Explicit verified alias is preferred. Never guess by similarity or take the first match.
const canon=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
export function selectOwnEntry(entries,account){
 if(!account?.id||!account?.permissions?.some(r=>r==='reviewer'||r==='committee'))throw Error('Khusus akun penandatangan.');
 const alias=String(account.signatureFilename||'').trim(), target=canon(alias?alias.replace(/\.png$/i,''):account.name);
 if(!target)throw Error('Nama pemilik aset belum ditetapkan.');
 const matches=entries.filter(e=>!e.dir&&/\.png$/i.test(e.name)&&!e.unsafeOriginalName?.split(/[\\/]/).includes('..')&&!e.name.split(/[\\/]/).includes('..')&&canon(e.name.split('/').pop().replace(/\.png$/i,''))===target);
 if(matches.length!==1)throw Error(matches.length?'Ada beberapa file dengan nama sama. Gunakan PNG individual.':'Nama file tidak cocok dengan akun. Minta admin menetapkan alias nama file terverifikasi, atau unggah PNG milik sendiri.');
 return matches[0];
}
