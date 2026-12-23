'use strict';
// Takes the pictures for the manuals from the real programs. node pictures.js <ear|studio|class> <en|zh|ru> <picture folder>
// Masterclass uses the sample lessons in masterclass/test/samples (or the folder MEDIA): clip.mp4, lesson.m4a, Left hand.png, Handout.pdf, Bowing variants.docx
const path = require('path'), fs = require('fs'), [, , prog, lang, OUT] = process.argv, J = JSON.stringify, look = lang === 'zh' ? 'g' : 'c', dir = { ear: 'ear-trainer', studio: 'practice-studio', class: 'masterclass' }[prog];
const drive = require(path.join(__dirname, '..', dir, 'tools', 'drive.js')), out = path.join(OUT, 'shots', lang), NAME = { en: 'Anna', zh: '李安', ru: 'Анна' }[lang];
// plays a list of notes with the program's own sounds, with some mistakes, so that the coach has something to mark
const RENDER = `window.take=async(ns,spb,inst)=>{const idx=(await(await fetch('sounds/index.json')).json())[inst],end=Math.max(...ns.map(n=>n.t+n.d))*spb+1.2,c=new OfflineAudioContext(1,Math.ceil(end*22050),22050);for(const n of ns){const k=idx.reduce((a,b)=>Math.abs(b-n.m)<Math.abs(a-n.m)?b:a),b=await c.decodeAudioData(await(await fetch('sounds/'+inst+'/'+k+'.mp3')).arrayBuffer()),o=c.createBufferSource(),g=c.createGain(),t=.3+n.t*spb;o.buffer=b;o.playbackRate.value=2**((n.m-k)/12);o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.8,t);g.gain.setValueAtTime(.8,t+n.d*spb*.85);g.gain.linearRampToValueAtTime(0,t+n.d*spb*.95);o.start(t);o.stop(t+n.d*spb)}return(await c.startRendering()).getChannelData(0)}`;
(async () => {
  const a = await drive({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }), { ev, wait } = a; await a.size(1366, 768); fs.mkdirSync(out, { recursive: true });
  const click = s => ev(`(()=>{const e=document.querySelector(${J(s)});if(!e)throw Error('missing '+${J(s)});e.click()})()`), set = (s, v) => ev(`(()=>{const e=document.querySelector(${J(s)});e.value=${J(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`), until = async s => { for (let i = 0; i < 200 && !await ev(s); i++) await wait(60); };
  const pic = async n => { await wait(350); await a.shot(path.join(out, `${prog}-${look}-${n}.png`)); }, dress = async () => { await click('[data-k=settings]'); await click(`[data-act=lang][data-v=${lang}]`); await ev(`K.close();K.S.look='${look}';K.S.calm=true;K.draw()`); };
  const settings = async () => { await click('[data-k=settings]'); await ev(`(()=>{const w=document.createTreeWalker(document.querySelector('.dlg'),4);let n;while(n=w.nextNode())n.data=n.data.replace(/[A-Z]:\\\\\\S*music-\\w+/,'C:\\\\Users\\\\Anna\\\\AppData\\\\Roaming\\\\Masterclass')})()`); await pic('settings'); await ev('K.close()'); };
  if (prog === 'class') {
    const M = f => path.join(process.env.MEDIA || path.join(__dirname, '..', 'masterclass', 'test', 'samples'), f); await set('#pw', 'long password'); await set('#pw2', 'long password'); await click('[data-act=create]'); await until('K.dialog&&K.dialog.locked'); await click('.dlg [data-act=print]'); await until(`!document.querySelector('.dlg [data-act=ok]').disabled`); await click('.dlg [data-act=ok]'); await until(`K.room==='home'`); await dress();
    await click('[data-act=newc]'); await set('#ct', { en: 'Cello masterclass', zh: '大提琴大师课', ru: 'Мастер-класс виолончели' }[lang]); await set('#ci', { en: 'cello', zh: '大提琴', ru: 'виолончель' }[lang]); await set('#ca', 'Prof. Hartmann'); await click('.dlg [data-act=ok]'); await until(`CLASS.C.length===1&&K.room==='desk'&&!K.dialog`);
    await ev(`CLASS.addFiles(${J(['lesson.m4a', 'clip.mp4', 'Left hand.png', 'Handout.pdf', 'Bowing variants.docx'].map(M))})`); await wait(1500);
    for (const n of { en: ['Anna Keller', 'David Stone', 'Maria Lund'], zh: ['李安', '王明', '陈静'], ru: ['Анна Орлова', 'Павел Крылов', 'Мария Белова'] }[lang]) await ev(`host.call('v:addStudent',CLASS.cid,${J(n)},0)`);
    await ev('K.go("desk",true)'); await pic('desk'); await ev('K.go("stus",true)'); await wait(500); await pic('stus'); await ev('CLASS.show(CLASS.cid,CLASS.all(CLASS.course())[0].i.id)'); await wait(1200); await pic('les'); await ev('K.go("home",true)'); await pic('home');
  } else {
    await set('#pname', NAME); await click('[data-act=add]'); await wait(500); await dress();
    if (prog === 'ear') {
      for (const [k, n, r] of [['iv', 24, .85], ['ch', 18, .7], ['md', 14, .6]]) await ev(`(()=>{K.go('${k}',true);for(let i=0;i<${n};i++){EAR.make('${k}');const o=Math.random()<${r};EAR.answer(o?EAR.Q.it.key:(EAR.Q.opts||[]).find?.(x=>(x.key||x)!==EAR.Q.it.key)?.key||EAR.Q.it.key)}})()`);
      for (let i = 0; i < 5; i++) await ev(`K.go('hm',true);EAR.hm.on.lv(3);EAR.hm.make();EAR.Q.ans=EAR.Q.seqn.slice();if(${i}>2)EAR.Q.ans[2]=EAR.Q.ans[1];EAR.hm.check()`);
      await ev(`K.go('iv',true)`); await pic('iv'); await ev(`K.go('hm',true);EAR.hm.on.lv(3);EAR.hm.make();EAR.Q.ans=EAR.Q.seqn.slice();EAR.Q.ans[2]=EAR.Q.ans[1];EAR.hm.check()`); await pic('hm');
      await ev(`K.go('dc',true);EAR.dc.on.bars(4);EAR.dc.make();EAR.Q.ans=EAR.Q.m.notes.map(x=>({...x}));EAR.dc.check()`); await pic('dc'); await ev(`K.go('pr',true)`); await pic('pr'); await ev(`K.go('home',true)`); await pic('home');
    } else {
      await ev(RENDER); await ev(`(async()=>{STUDIO.pick(Score.BUILT.find(s=>s.id==='ode'),0);K.go('co',true);const ns=Score.line(STUDIO.P.parts[0]).map(n=>({...n}));ns[7].m+=2;ns[20].m+=1;ns[30].t+=ns[30].d*.45;ns[30].d*=.55;await STUDIO.C.analyse(await take(ns.filter((n,i)=>i!==13),60/STUDIO.P.bpm*1.07,'violin'));STUDIO.C.sel=7;K.draw()})()`); await pic('co');
      await ev(`STUDIO.D.takes['ode#0']=[70,82,91].map((s,i)=>({at:Date.now()-i*864e5,title:'Ode',sc:s,notes:s,rh:s,tune:s,bpm:90,want:90,from:0,to:16,all:true}))`);
      await ev(`(async()=>{STUDIO.pick(Score.BUILT.find(s=>s.id==='minuet'),0);K.go('pn',true);const G=STUDIO.G2;G.speed=120;G.reset();G.start();const end=performance.now()+3000;while(performance.now()<end){const w=G.notes.find(n=>!n.s);if(w&&w.t<=G.pos+.05)G.notes.filter(n=>n.t===w.t&&!n.s).forEach(n=>{STUDIO.Keys.on(n.m);STUDIO.Keys.off(n.m)});await new Promise(r=>setTimeout(r,8))}G.pause()})()`); await pic('pn');
      await ev(`K.go('gt',true);STUDIO.GT.res={s:'wrong',ch:STUDIO.GT.ch,b:{r:9,q:'min'},missing:[7],extra:[9]};K.draw()`); await pic('gt'); await ev(`STUDIO.pick(Score.BUILT.find(s=>s.id==='canon'),0);K.go('or',true)`); await pic('or');
      await ev(`K.go('to',true)`); await wait(300); await ev(`(()=>{const x=new Float32Array(22050);for(let i=0;i<x.length;i++)x[i]=.2*Math.sin(2*Math.PI*441.3*i/22050);Mic.inject(x)})()`); await pic('to'); for (const r of ['lib', 'home']) { await ev(`K.go('${r}',true)`); await pic(r); }
    }
  }
  await settings(); console.log(prog, lang, J(await ev('TESTLOG')), a.errors.join(' | ').slice(0, 400)); await a.close(); fs.rmSync(a.data, { recursive: true, force: true }); process.exit();
})().catch(e => { console.error(prog, lang, e); process.exit(1); });
