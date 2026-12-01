import assert from 'node:assert/strict';import {matchSignatureFile,canonName} from '../src/model.js';
const people=[{name:'Martini, S.Si, Apt',nip:'198009042008022001'},{name:'Daryati, S.KM',nip:'197409042000122002'},{name:'Widayati, Amd.Gz',nip:'196908061990032006'},{name:'Eko Priyatmo  A.Md.KG.',nip:'19690413198911100'},{name:'dr. Josepb Nugroho Halomoan Simarmata',nip:'198903112015011001'},{name:'Ns. Trisna Safriana, S.Kep',nip:'198001092000032002'},{name:'FAUZAN SEFTIAWAN, S.ST',nip:'199309242015011002'},{name:'Nia Elfianti, S.Si, Apt',nip:'198209172023212002'}];
const who=f=>matchSignatureFile(f,people).person?.name;
assert.equal(who('Martini'),'Martini, S.Si, Apt');assert.equal(who('Daryati'),'Daryati, S.KM','tidak tertukar dengan Widayati');assert.equal(who('Widayati'),'Widayati, Amd.Gz');
assert.equal(who('Eko Priyatmo'),'Eko Priyatmo  A.Md.KG.','gelar tanpa koma');assert.equal(who('dr. Josepb Nugroho Halomoan Simarmata'),'dr. Josepb Nugroho Halomoan Simarmata');
assert.equal(who('Ns. Trisna Safriana'),'Ns. Trisna Safriana, S.Kep');assert.equal(who('Fauzan Seftiawan'),'FAUZAN SEFTIAWAN, S.ST');
assert.equal(matchSignatureFile('Nia',people).status,'tidak cocok','nama sebagian tidak ditebak');assert.equal(matchSignatureFile('Elfianti Nia',people).status,'tidak cocok');
assert.equal(matchSignatureFile('Martini',[...people,{name:'Martini, Amd.Kep',nip:'1990'}]).status,'ganda','dua orang bernama sama ditolak');
assert.equal(canonName('dr. Ns. Budi, S.Kep'),'budi');console.log('Bulk signature filename matching passed');
