// Real mouse clicks (and a text selection) inside the popup, the first time and after it has been closed and opened again
// (run with --self-test and YOMIDESKTOP_POPUP_CLICKS=1; no dictionaries needed). At 100 % scaling, add
// --force-device-scale-factor=1 on other screens: at 125 % the old fault stayed hidden by a rounding of the size.
const fs=require('node:fs');const path=require('node:path');const {execFile}=require('node:child_process');
exports.run=async({app,popup,popupSession,popupVisible,lookup,data})=>{
  const {screen}=require('electron');const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const page=popup.webContents;const js=page.executeJavaScript.bind(page);
  await js("window.__clicks=0;addEventListener('mousedown',()=>window.__clicks++,true);0");
  // The lookup answers at once: only the window is under test.
  page.executeJavaScript=code=>code.startsWith('window.yomiDesktop.lookup(')?Promise.resolve({count:1,length:3}):js(code);
  const area=screen.getPrimaryDisplay().workArea;const at=screen.dipToScreenPoint({x:area.x+30,y:area.y+area.height-60});
  const out={scale:screen.getPrimaryDisplay().scaleFactor,rounds:[]};let seen=0;
  const mouse=(x,y,dx=0)=>{
    const b=popup.getBounds();const p=screen.dipToScreenPoint({x:Math.round(b.x+x),y:Math.round(b.y+y)});
    return new Promise((ok,no)=>execFile('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'real-click.ps1'),'-x',p.x,'-y',p.y,'-pid0',process.pid,'-dx',dx].map(String),{encoding:'utf8',windowsHide:true},(e,s)=>e?no(e):ok(s.trim())));
  };
  const click=async name=>{
    const {width,height}=popup.getBounds();const window=await mouse(width/2,height/2);
    await wait(250);const n=await js('window.__clicks');out.rounds.push({name,arrived:n>seen,window,visible:popupVisible(),size:popup.getSize()});seen=n;
  };
  for(const parked of [0,400,2500,1000]){
    if(parked){popupSession.close();if(popupVisible())throw new Error('The popup did not close');await wait(parked);}
    await lookup({text:'日本語',offset:0,source:'Test',title:'Test',x:at.x,y:at.y,rect:{x:at.x,y:at.y,width:20,height:20}});
    if(!popupVisible())throw new Error('The popup did not open');await wait(500);await click(parked?'reopened after '+parked+' ms':'first time');
  }
  // The popup has been closed and opened three times: its text can still be selected with the mouse.
  await js("(()=>{const d=document.createElement('div');d.textContent='日本語を勉強しました。日本語を勉強しました。';d.style.cssText='position:fixed;left:20px;top:20px;font:20px sans-serif;z-index:9999;white-space:nowrap';(document.querySelector('#dictionary-entries')||document.body).append(d);})()");
  await wait(100);await mouse(25,34,200);await wait(200);out.selected=await js('getSelection().toString()');
  popupSession.close();out.ok=out.rounds.every(r=>r.arrived)&&out.selected.length>2;
  fs.writeFileSync(path.join(data,'popup-clicks.json'),JSON.stringify(out,null,2));
  if(!out.ok)throw new Error('Clicks lost in the popup: '+JSON.stringify(out));
};
