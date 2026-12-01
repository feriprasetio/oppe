import assert from 'node:assert/strict';import {selectOwnEntry} from '../backend/signature-zip.js';
const a={id:'reviewer-a',name:'Pejabat Contoh',permissions:['reviewer']},entries=[{name:'Pejabat Contoh.png'},{name:'Pejabat Lain.png'},{name:'notes.txt'}];
assert.equal(selectOwnEntry(entries,a).name,'Pejabat Contoh.png');
assert.throws(()=>selectOwnEntry(entries,{...a,name:'Pejabat'}),/tidak cocok/);
assert.equal(selectOwnEntry(entries,{...a,name:'Pejabat Contoh, S.Kes',signatureFilename:'Pejabat Contoh.png'}).name,'Pejabat Contoh.png');
assert.throws(()=>selectOwnEntry([...entries,{name:'folder/PEJABAT CONTOH.png'}],a),/beberapa/);
assert.throws(()=>selectOwnEntry([{name:'Pejabat Contoh.png',unsafeOriginalName:'../Pejabat Contoh.png'}],a),/tidak cocok/);
assert.throws(()=>selectOwnEntry(entries,{...a,permissions:['admin']}),/Khusus/);
console.log('Private ZIP: exact owner match, verified alias, duplicate rejection, path and role checks passed');