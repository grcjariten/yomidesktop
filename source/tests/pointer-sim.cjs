// SPDX-License-Identifier: GPL-3.0-or-later
// Started by pointer-sim.py: the real main.cjs with a pretend Electron, dictionary and mouse.
const Module=require('module'),path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');
const [,,src,exe]=process.argv;const S=1.25,LOOKUP=60;
const dataDir=fs.mkdtempSync(path.join(process.env.SIM_DATA,'data-'));process.env.YOMIDESKTOP_DATA=dataDir;process.env.YOMIDESKTOP_ROOT=dataDir;
fs.writeFileSync(path.join(dataDir,'dictionary-import.json'),'{}');
fs.writeFileSync(path.join(dataDir,'preferences.json'),JSON.stringify({scanKey:'mouse45',setupDone:true,cardsVersion:2,gamePointer:'off'}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let shown=null,shows=[],popupWin=null,native=null,command=null,panel=null;
class Win{constructor(o){this.o=o;this.b={x:0,y:0,width:o.width,height:o.height};const w=this;
  this.webContents={setWindowOpenHandler(){},on(){},send(){},reload(){},getURL:()=>'file:',getOSProcessId:()=>99999,sendInputEvent(){},
    async executeJavaScript(js){
      if(js.startsWith('Boolean('))return true;
      if(js.includes('yomiBridge["options"]'))return {profileCurrent:0,profiles:[{options:{general:{popupWidth:400,popupHeight:250,popupScalingFactor:1},scanning:{length:16,inputs:[]},sentenceParsing:{scanExtent:200},anki:{cardFormats:[]}}}]};
      if(js.includes('yomiBridge["dictionaries"]'))return [];
      const m=js.match(/^window\.yomiDesktop\.lookup\((.*)\)$/s);
      if(m){const p=JSON.parse(m[1]);w.gen=(w.gen||0)+1;const id=w.gen;await sleep(LOOKUP);if(id!==w.gen)return {stale:true};if(p.query[0]==='友')return {count:0};w.word=p.query.slice(0,2);return {count:1,length:2};}
      return null;}};}
  setMinimumSize(){}setBounds(b){this.b={...b};if(this===popupWin){if(b.x>-30000){shown=this.word;shows.push(this.word);}else shown=null;}}getBounds(){return {...this.b};}
  setPosition(x,y){this.b.x=x;this.b.y=y;}async loadFile(){panel=this;}async loadURL(u){if(/popup\.html/.test(u))popupWin=this;}on(){}show(){}hide(){}showInactive(){this.v=true;}isVisible(){return Boolean(this.v);}isDestroyed(){return false;}moveTop(){}setAlwaysOnTop(){}setIgnoreMouseEvents(){}setContentProtection(){}getNativeWindowHandle(){return Buffer.alloc(8);}destroy(){}
  static getAllWindows(){return [];}}
const r=v=>Math.round(v);const area={x:0,y:0,width:2048,height:1112};
const img={getSize:()=>({width:1,height:1}),toBitmap:()=>Buffer.alloc(4)};
const electron={app:{isPackaged:false,setName(){},setPath(){},getVersion:()=>'0',getPath:()=>'',on(){},once(){},quit(){},exit(){},requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),setLoginItemSettings(){},commandLine:{appendSwitch(){}}},BrowserWindow:Win,
  session:{defaultSession:{extensions:{loadExtension:async()=>({id:'x'})},serviceWorkers:{on(){}}}},ipcMain:{handle(_,f){command=f;},on(){}},
  screen:{screenToDipPoint:p=>({x:r(p.x/S),y:r(p.y/S)}),screenToDipRect:(_,q)=>({x:r(q.x/S),y:r(q.y/S),width:r(q.width/S),height:r(q.height/S)}),getDisplayNearestPoint:()=>({workArea:area})},
  Tray:class{on(){}setImage(){}setToolTip(){}setContextMenu(){}},Menu:{buildFromTemplate:()=>({}),setApplicationMenu(){}},nativeImage:{createFromPath:()=>img,createFromBitmap:()=>img},dialog:{},shell:{},globalShortcut:{unregisterAll(){}}};
const load=Module._load;Module._load=function(id,...a){
  if(id==='electron')return electron;
  if(id==='./vlc.cjs')return {VlcBridge:class{async start(){}release(){}hold(){}windows(){}cursor(){return Promise.resolve();}close(){}owns(){return false;}}};
  if(id==='node:child_process')return {...cp,spawn:(f,ar,o)=>{native=cp.spawn(exe,ar,o);return native;}};
  return load.call(this,id,...a);};
require(path.resolve(src,'main.cjs'));
let mx=0,my=0;const fake=o=>native.stdin.write(JSON.stringify({fake:o})+'\n');
const at=(x,y)=>{mx=x;my=y;fake({x,y});};const btn=d=>fake({button:d});
async function glide(x,y,ms){const x0=mx,y0=my,n=Math.max(1,Math.round(ms/8)),t0=Date.now();for(let i=1;i<=n;i++){const wait=t0+i*ms/n-Date.now();if(wait>0)await sleep(wait);at(r(x0+(x-x0)*i/n),r(y0+(y-y0)*i/n));}}
async function clear(){btn(false);at(1900,1300);await sleep(450);at(1902,1300);await sleep(300);shows=[];if(shown)throw new Error('popup left open');}
async function click(ms=90){btn(true);await sleep(ms);btn(false);}
const cx=(c,row=0)=>[400+26*c+13,200+60*row+13];const word=(c,row=0)=>{const a='今日天気良散歩行思彼女見手紙書読本買店入出会話学校先生友達食',l=a.slice(row)+a.slice(0,row);return l.slice(c,c+2);};
const [SI,SN]=(process.env.SHARD||'0/1').split('/').map(Number);let serialNo=0;
async function run(name,trials,fn){if(!name.includes(process.env.SIM_ONLY||''))return;let ok=0,bad=[];trials=trials.filter(()=>serialNo++%SN===SI);if(!trials.length)return;for(const t of trials){await clear();const res=await fn(t);if(res===true)ok++;else bad.push(JSON.stringify(t)+'→'+res);}console.log(JSON.stringify([name,ok,trials.length,bad]));}
const delays=[60,150,220];
(async()=>{
  await sleep(1800);
  const D=(...ds)=>delays.flatMap(delay=>ds.map(d=>({delay,...d})));
  await run('clic a mouse fermo',D({c:5},{c:9}),async t=>{fake({delay:t.delay});at(...cx(t.c));await sleep(60);await click();await sleep(900);return shown===word(t.c)||shown;});
  const dirs=[[1,0],[0,1],[-1,0],[0.7,-0.7]];
  for(const px of [5,8,12,20,40,80])await run(`clic mentre il mouse si sposta di ${px} px`,D(...dirs.map(d=>({d}))),async t=>{fake({delay:t.delay});const p=cx(8,1);at(...p);await sleep(60);btn(true);const g=glide(p[0]+r(px*t.d[0]),p[1]+r(px*t.d[1]),160);await sleep(80);btn(false);await g;await sleep(900);return shown===word(8,1)||shown;});
  for(const px of [8,12,40])await run(`mouse spostato di ${px} px subito dopo il clic`,D(...dirs.map(d=>({d}))),async t=>{fake({delay:t.delay});const p=cx(8,1);at(...p);await sleep(60);await click(50);await glide(p[0]+r(px*t.d[0]),p[1]+r(px*t.d[1]),60);await sleep(900);return shown===word(8,1)||shown;});
  await run('secondo clic sulla stessa parola dopo uno andato a vuoto',D({px:8},{px:10}),async t=>{fake({delay:t.delay});const p=cx(8,1);at(...p);await sleep(60);await click(50);await glide(p[0]+t.px,p[1],50);await sleep(900);if(shown)return true;await click();await sleep(900);return shown===word(8,1)||shown;});
  await run('riquadro aperto, clic su un’altra parola vicina',D({c:11},{c:14},{c:18},{c:5}),async t=>{fake({delay:t.delay});at(...cx(8,0));await sleep(60);await click();await sleep(700);if(shown!==word(8))return 'prima:'+shown;await glide(...cx(t.c),120);await sleep(60);await click();await sleep(900);return shown===word(t.c)||shown;});
  await run('riquadro aperto, clic sulla stessa parola lo chiude',D({c:8},{c:9}),async t=>{fake({delay:t.delay});at(...cx(8,0));await sleep(60);await click();await sleep(700);if(shown!==word(8))return 'prima:'+shown;await glide(...cx(t.c),60);await sleep(60);await click();await sleep(900);return shown===null||shown;});
  await run('tasto tenuto, mouse lento sulla riga: riquadri lungo la strada e parola finale',D({}),async t=>{fake({delay:t.delay});at(...cx(2,1));await sleep(60);btn(true);await glide(...cx(14,1),2500);const n=shows.length;await sleep(700);btn(false);return n>=(t.delay>150?1:4)&&shown===word(14,1)||n+' '+shown;});
  await run('tasto tenuto, salto veloce su un’altra parola',D({c:20},{c:6}),async t=>{fake({delay:t.delay});at(...cx(12,1));await sleep(60);btn(true);await sleep(30);await glide(...cx(t.c,1),80);await sleep(900);btn(false);await sleep(100);return shown===word(t.c,1)||shown;});
  await run('clic e mouse portato lontano: niente resta aperto',D({}),async t=>{fake({delay:t.delay});at(...cx(8,0));await sleep(60);await click(50);await glide(1500,1100,120);await sleep(1200);return shown===null||shown;});
  await run('clic, poi il mouse entra nel riquadro',D({}),async t=>{fake({delay:t.delay});at(...cx(8,0));await sleep(60);await click(50);await sleep(700);await glide(500+150,330,300);await sleep(500);return shown===word(8)||shown;});
  await run('clic dopo una lettura andata in errore',[{}],async()=>{fake({delay:999});at(...cx(8,0));await sleep(60);await click();await sleep(1300);fake({delay:100});await click();await sleep(900);return shown===word(8)||shown;});
  await run('riquadro disegnato con Ctrl+Shift, poi clic su un’altra parola',D({}),async t=>{fake({delay:t.delay});at(cx(8,2)[0],cx(8,2)[1]-11);await sleep(60);fake({frame:true});await sleep(60);await glide(cx(12,2)[0],cx(12,2)[1]+11,120);await sleep(60);fake({frame:false});await sleep(900);if(shown!==word(10,2))return 'riquadro:'+shown;await glide(...cx(3,0),100);await click();await sleep(900);return shown===word(3,0)||shown;});
  // "Keep the popup open until I click elsewhere", off unless a trial turns it on.
  const keep=on=>command({sender:panel.webContents},'keep-open',{enabled:on});
  const press=async key=>{fake({key});await sleep(120);fake({key:0});await sleep(400);};
  const kept=fn=>async t=>{fake({delay:t.delay});await keep(true);try{at(...cx(8,0));await sleep(60);await click();await sleep(700);if(shown!==word(8))return 'prima:'+shown;return await fn(t);}finally{await keep(false);}};
  const away=async()=>{await glide(1500,1100,120);await sleep(1000);return shown===word(8);};
  await run('tieni aperto: mouse lontano non lo chiude, un clic altrove sì',D({}),kept(async()=>{if(!await away())return 'chiuso da solo';await press(1);return shown===null||shown;}));
  await run('tieni aperto: Esc lo chiude',D({}),kept(async()=>{if(!await away())return 'chiuso da solo';await press(0x1B);return shown===null||shown;}));
  await run('tieni aperto: il clic dentro non lo chiude',D({}),kept(async()=>{await glide(650,330,300);await press(1);if(!await away())return 'chiuso';return shown===word(8)||shown;}));
  await run('tieni aperto: clic del tasto su un’altra parola la cerca',D({c:3,row:2},{c:20,row:0}),kept(async t=>{if(!await away())return 'chiuso da solo';await glide(...cx(t.c,t.row),120);await click();await sleep(900);return shown===word(t.c,t.row)||shown;}));
  await run('tieni aperto: tasto tenuto su una parola senza risultati e sul vuoto',D({}),kept(async()=>{const none=[...Array(30).keys()].find(c=>word(c)[0]==='友');at(...cx(20));await sleep(60);btn(true);await sleep(900);if(shown!==word(20))return 'prima:'+shown;at(...cx(none));await sleep(900);if(shown!==word(20))return 'senza risultati:'+shown;at(1500,1100);await sleep(900);btn(false);await sleep(300);return shown===word(20)||'vuoto:'+shown;}));
  await run('tieni aperto, poi spento: il mouse lontano lo chiude',D({}),kept(async()=>{if(!await away())return 'chiuso da solo';await keep(false);await glide(1400,1000,60);await sleep(400);return shown===null||shown;}));
  native.kill();setTimeout(()=>{fs.rmSync(dataDir,{recursive:true,force:true});process.exit(0);},200);
})().catch(e=>{console.log('ERR',e);native?.kill();process.exit(1);});
