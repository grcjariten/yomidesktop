'use strict';
const {contained}=require('./core.cjs');

// Pointer tracking is independent of Shift, including the journey into the popup.
const OnTheWayMargin=40;  // DIP
const HandDrift=150;      // DIP the hand may move after a click while the word is being read and looked up
// Point inside the convex hull of the given points (monotone chain).
function insideHull(points,p){
  const pts=[...points].sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
  const half=list=>{const h=[];for(const q of list){while(h.length>=2&&cross(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q);}h.pop();return h;};
  const hull=[...half(pts),...half([...pts].reverse())];
  for(let i=0;i<hull.length;i++)if(cross(hull[i],hull[(i+1)%hull.length],p)<0)return false;
  return hull.length>=3;
}

class PopupSession {
  constructor({visible,bounds,close,keepOpen=()=>false,delay=180,schedule=setTimeout,cancel=clearTimeout}){
    Object.assign(this,{visible,bounds,close,keepOpen,delay,schedule,cancel});
    this.active=false;this.pending=false;this.entered=false;this.anchor=null;this.point=null;
    this.origin=null;this.lastShownAnchor=null;this.lastShownOrigin=null;this.drifted=null;
    this.timer=null;this.gesture=0;this.suppressed=null;this.latestSequence=0;this.dismissedThrough=0;
  }
  cancelClose(){if(this.timer!==null){this.cancel(this.timer);this.timer=null;}}
  reset(){this.cancelClose();this.active=false;this.pending=false;this.entered=false;this.anchor=null;this.origin=null;this.lastShownAnchor=null;this.lastShownOrigin=null;this.drifted=null;this.dismissedThrough=this.latestSequence;}
  newReader(){this.reset();this.gesture=0;this.suppressed=null;this.latestSequence=0;this.dismissedThrough=0;}
  // With the popup open, a press on its word or inside it only closes it. Anywhere else, or while nothing is visible
  // yet, it is a new look: a press must never be spent on closing something the user cannot see.
  shiftDown(gesture,point=this.point){
    this.gesture=gesture;this.point=point;
    const onPopup=this.visible()&&Boolean(point)&&(contained(point,this.bounds())||this.atSource(this.lastShownAnchor,this.lastShownOrigin));
    this.suppressed=onPopup?gesture:null;
    if(this.active||this.visible())this.close();
  }
  // Game pointer: every press is a new look (the open popup was already closed by the caller).
  gameDown(gesture){this.gesture=gesture;this.suppressed=null;}
  noteScan(sequence){if(Number.isInteger(sequence))this.latestSequence=Math.max(this.latestSequence,sequence);}
  accepts({gesture,sequence}={}){
    if(gesture!==undefined&&(gesture!==this.gesture||gesture===this.suppressed))return false;
    return sequence===undefined||(sequence>this.dismissedThrough&&sequence>=this.latestSequence);
  }
  begin(point,anchor,preservePointer=false){
    this.cancelClose();this.active=true;this.pending=true;this.entered=false;this.drifted=null;if(!preservePointer||!this.point)this.point=point;
    this.anchor=anchor||{x:point.x-2,y:point.y-2,width:5,height:5};
    this.origin=point;
    this.check();
  }
  shown(anchor){
    // The hand drifted off the word before the popup appeared: from there it is still on its way to it.
    this.drifted=this.waiting()&&!this.atSource(anchor)?this.point:null;
    this.pending=false;this.anchor=anchor;this.lastShownAnchor=anchor;this.lastShownOrigin=this.origin;this.check();
  }
  empty(){
    this.pending=false;
    if(this.visible()&&this.atSource(this.lastShownAnchor,this.lastShownOrigin)){this.anchor=this.lastShownAnchor;this.origin=this.lastShownOrigin;}
    else{this.anchor=null;this.origin=null;}
    this.check();
  }
  atSource(anchor=this.anchor,origin=this.origin){
    if(!this.point)return false;
    const nearby=anchor&&contained(this.point,{x:anchor.x-6,y:anchor.y-6,width:anchor.width+12,height:anchor.height+12});
    return nearby||Boolean(origin&&Math.abs(this.point.x-origin.x)<=8&&Math.abs(this.point.y-origin.y)<=8);
  }
  // Nothing to judge until the word has been read and looked up: a small movement must not cancel the search.
  waiting(){return Boolean(this.pending&&this.point&&this.origin&&Math.hypot(this.point.x-this.origin.x,this.point.y-this.origin.y)<=HandDrift);}
  // On the way into the popup the hand rarely moves straight or fast: anywhere in the area spanned by the word and
  // the popup (plus a margin) keeps it open for as long as it takes. Once the pointer has been inside, leaving it
  // closes after the usual delay.
  onTheWay(){
    if(!this.point||!this.anchor||!this.visible())return false;
    const popup=this.bounds();if(!popup)return false;
    const m=OnTheWayMargin,corners=[];
    for(const r of [this.anchor,popup])for(const x of [r.x-m,r.x+r.width+m])for(const y of [r.y-m,r.y+r.height+m])corners.push({x,y});
    if(this.drifted)for(const x of [this.drifted.x-m,this.drifted.x+m])for(const y of [this.drifted.y-m,this.drifted.y+m])corners.push({x,y});
    return insideHull(corners,this.point);
  }
  pointer(point){this.point=point;this.check();}
  check(){
    if(!this.active||!this.point)return;
    if(this.visible()&&contained(this.point,this.bounds())){this.entered=true;this.cancelClose();return;}
    if(!this.entered&&(this.waiting()||this.atSource()||this.onTheWay())){this.cancelClose();return;}
    // Chosen in the panel: only a click elsewhere, Esc or the key close it, not the pointer moving away.
    if(this.visible()&&this.keepOpen()){this.cancelClose();return;}
    if(this.timer===null)this.timer=this.schedule(()=>{this.timer=null;this.close();},this.delay);
  }
}
module.exports={PopupSession};
