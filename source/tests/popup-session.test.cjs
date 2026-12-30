const test=require('node:test');const assert=require('node:assert/strict');
const {PopupSession}=require('../popup-session.cjs');
function setup(keepOpen){
  let visible=false,timer=null,closes=0;const bounds={x:10,y:40,width:200,height:100};
  const session=new PopupSession({visible:()=>visible,bounds:()=>bounds,close:()=>{visible=false;closes++;session.reset();},keepOpen,schedule:fn=>{timer=fn;return fn;},cancel:id=>{if(timer===id)timer=null;}});
  return {session,bounds,get closes(){return closes;},get visible(){return visible;},open(still=true){if(still)session.pointer({x:15,y:15});session.begin({x:15,y:15},{x:10,y:10,width:20,height:20},true);visible=true;session.shown({x:10,y:10,width:20,height:20});},tick(){const fn=timer;timer=null;fn?.();}};
}
test('moving out after releasing Shift closes popup',()=>{const t=setup();t.open();t.session.pointer({x:400,y:400});assert(t.visible);t.tick();assert(!t.visible);assert.equal(t.closes,1);});
test('pointer can cross the gap into popup and use it',()=>{const t=setup();t.open();t.session.pointer({x:15,y:35});t.session.pointer({x:15,y:50});t.tick();assert(t.visible);t.session.pointer({x:250,y:50});t.tick();assert(!t.visible);});
test('second Shift closes and ignores delayed results for that press',()=>{const t=setup();t.session.shiftDown(1);t.session.noteScan(1);t.open();t.session.shiftDown(2);t.session.noteScan(2);assert(!t.visible);assert(!t.session.accepts({gesture:2,sequence:2}));assert(!t.session.accepts({gesture:1,sequence:1}));t.session.shiftDown(3);t.session.noteScan(3);assert(t.session.accepts({gesture:3,sequence:3}));});
test('dismissal invalidates results that arrive after pointer left',()=>{const t=setup();t.session.shiftDown(1);t.session.noteScan(4);t.open();t.session.pointer({x:400,y:400});t.tick();assert(!t.session.accepts({gesture:1,sequence:4}));});
test('a reader restart resets sequence without blocking future lookups',()=>{const t=setup();t.session.noteScan(100);t.session.reset();t.session.newReader();t.session.shiftDown(1);assert(t.session.accepts({gesture:1,sequence:1}));});
test('asynchronous lookup does not overwrite a newer outside pointer position',()=>{const t=setup();t.open();t.session.pointer({x:400,y:400});t.session.begin({x:15,y:15},{x:10,y:10,width:20,height:20},true);t.tick();assert(!t.visible);});
test('OCR box rounding cannot immediately dismiss the result at its scan point',()=>{const t=setup();t.open();t.session.begin({x:15,y:15},{x:25,y:25,width:10,height:10},true);t.session.shown({x:25,y:25,width:10,height:10});t.tick();assert(t.visible);});
test('small pointer jitter and a missed OCR scan preserve the current popup',()=>{const t=setup();t.open();t.session.pointer({x:33,y:15});t.session.begin({x:33,y:15});t.session.empty();t.tick();assert(t.visible);t.session.pointer({x:400,y:400});t.tick();assert(!t.visible);});
test('an empty scan on a different word still closes the previous popup',()=>{const t=setup();t.open();t.session.pointer({x:400,y:400});t.session.begin({x:400,y:400});t.session.empty();t.tick();assert(!t.visible);});
test('game pointer: a new press after the popup was closed starts a new look',()=>{const t=setup();t.session.shiftDown(1);t.session.noteScan(1);t.open();t.session.reset();t.session.gameDown(2);t.session.noteScan(2);assert(t.session.accepts({gesture:2,sequence:2}));assert(!t.session.accepts({gesture:1,sequence:1}));});
test('a slow or curved trip from the word into the popup keeps it open',()=>{const t=setup();t.open();
  // word at 10..30, popup at 10..210 × 40..140: drift right along the line, then down towards a button on the right
  for(const p of [{x:45,y:20},{x:90,y:25},{x:150,y:33},{x:200,y:38}]){t.session.pointer(p);t.tick();assert(t.visible,JSON.stringify(p));}
  t.session.pointer({x:200,y:60});t.tick();assert(t.visible);t.session.pointer({x:400,y:60});t.tick();assert(!t.visible);});
test('leaving the way to the popup still closes it',()=>{const t=setup();t.open();t.session.pointer({x:60,y:20});t.tick();assert(t.visible);t.session.pointer({x:300,y:5});t.tick();assert(!t.visible);});
test('a movement while the word is being read does not cancel the search',()=>{const t=setup();t.session.shiftDown(1,{x:15,y:15});t.session.noteScan(1);t.session.begin({x:15,y:15});
  t.session.pointer({x:100,y:15});t.tick();assert(t.session.accepts({gesture:1,sequence:1}));t.session.pointer({x:400,y:400});t.tick();assert(!t.session.accepts({gesture:1,sequence:1}));});
test('a hand that drifted before the popup appeared keeps it open, going further away closes it',()=>{const t=setup();t.session.begin({x:15,y:15});t.session.pointer({x:-80,y:15});t.open(false);
  t.tick();assert(t.visible);t.session.pointer({x:-100,y:15});t.tick();assert(t.visible);t.session.pointer({x:-200,y:15});t.tick();assert(!t.visible);});
test('a press while nothing is visible yet is a new look, not a close',()=>{const t=setup();t.session.shiftDown(1,{x:15,y:15});t.session.noteScan(1);t.session.begin({x:15,y:15});t.session.shiftDown(2,{x:15,y:15});t.session.noteScan(2);assert(t.session.accepts({gesture:2,sequence:2}));assert(!t.session.accepts({gesture:1,sequence:1}));});
test('with the popup open, a press on another word looks it up, inside the popup it only closes',()=>{const t=setup();t.open();t.session.shiftDown(1,{x:80,y:20});assert(!t.visible);t.session.noteScan(1);assert(t.session.accepts({gesture:1,sequence:1}));
  t.open();t.session.shiftDown(2,{x:80,y:80});assert(!t.visible);assert(!t.session.accepts({gesture:2,sequence:2}));});
test('after the pointer has been inside, the way back does not keep the popup',()=>{const t=setup();t.open();t.session.pointer({x:50,y:60});t.tick();t.session.pointer({x:50,y:35});t.tick();assert(!t.visible);});
test('keep open: the pointer moving away does not close it, turning the choice off does',()=>{let keep=true;const t=setup(()=>keep);t.open();t.session.pointer({x:900,y:900});t.tick();assert(t.visible);
  t.session.pointer({x:50,y:60});t.session.pointer({x:900,y:900});t.tick();assert(t.visible);keep=false;t.session.pointer({x:901,y:900});t.tick();assert(!t.visible);});
test('keep open: a press on its word closes it, a press elsewhere is a new look, a lost search is still dropped',()=>{const t=setup(()=>true);t.open();t.session.shiftDown(1,{x:15,y:15});assert(!t.visible);
  t.open();t.session.pointer({x:900,y:900});t.session.shiftDown(2,{x:900,y:900});assert(!t.visible);t.session.noteScan(9);assert(t.session.accepts({gesture:2,sequence:9}));
  t.session.begin({x:900,y:900});t.session.pointer({x:400,y:400});t.tick();assert(!t.session.active);});
