// Developer tool: turns the downloaded sound banks into small per-note files.
const fs=require('fs'),path=require('path'),[,,src,out,...names]=process.argv;
const N={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11},R={piano:[21,108],acoustic_guitar_nylon:[36,84],violin:[55,100],viola:[48,91],cello:[36,81],contrabass:[24,67],flute:[59,98],oboe:[57,93],clarinet:[50,94],bassoon:[34,76],french_horn:[34,79],trumpet:[52,86],harpsichord:[29,89],string_ensemble_1:[28,96],choir_aahs:[36,84]};
for(const n of names){const o=path.join(out,n);fs.mkdirSync(o,{recursive:true});let c=0,b=0;
 if(n==='piano'){for(const f of fs.readdirSync(path.join(src,'piano'))){const m=/^([A-G])(s?)(\d)\.mp3$/.exec(f);if(!m)continue;const k=N[m[1]]+(m[2]?1:0)+12*(+m[3]+1);fs.copyFileSync(path.join(src,'piano',f),path.join(o,k+'.mp3'));c++}}
 else{const t=fs.readFileSync(path.join(src,'sf',n+'.js'),'utf8');for(const m of t.matchAll(/"([A-G]b?)(-?\d)":\s*"data:audio\/mp3;base64,([^"]+)"/g)){const k=N[m[1]]+12*(+m[2]+1);if(k<R[n][0]||k>R[n][1]||k%3)continue;const d=Buffer.from(m[3],'base64');fs.writeFileSync(path.join(o,k+'.mp3'),d);c++;b+=d.length}}
 console.log(n,c,Math.round(b/1024)+'KB')}
const idx={};for(const d of fs.readdirSync(out))if(fs.statSync(path.join(out,d)).isDirectory())idx[d]=fs.readdirSync(path.join(out,d)).map(f=>parseInt(f)).sort((a,b)=>a-b);fs.writeFileSync(path.join(out,'index.json'),JSON.stringify(idx));
