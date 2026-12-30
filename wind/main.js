import {objects,trees,area,bridges,islands,buildings,spot,folks,distance,route,inRange,canStand,crossing} from './world.js';
import {rainy,fresh,restore,advance,KEY,story,items,missing,order,collect,harvest,stamps} from './game.js';
import {icon} from './icons.js';
import {build} from './scene.js';
import {menus} from './menus.js';
import {play} from './mini.js';

const $=id=>document.getElementById(id);
let s=fresh(),storageError=false,toastTimer;
try{
 const raw=localStorage.getItem(KEY);
 if(raw)s=restore(raw);
}catch{storageError=true}
function save(){
 if(storageError)return;
 try{localStorage.setItem(KEY,JSON.stringify(s))}catch{storageError=true;toast('保存できません。ブラウザの空き容量をご確認ください')}
}
const canvas=$('world'),modal=$('sheet'),content=$('content');
let view;
try{view=build(canvas,s)}
catch(e){
 $('loading').innerHTML='<b>島を描画できませんでした</b><small>WebGL 2 を有効にして再読み込みしてください。</small><a href="classic.html">以前の村を開く</a>';
 throw e;
}
const audioCache={};
let music;
const trackName=()=>s.time<360||s.time>=1200?'bgm2_night':s.time>=1020?'bgm2_evening':s.time<540?'bgm2_morning':'bgm2_day';
let currentTrack='';
function ambience(){
 const next=trackName();
 if(s.sound&&(currentTrack!==next||music?.paused)){
  currentTrack=next;sound(next);
 }
}
async function sound(key){
 if(!s.sound)return;
 try{
  if(!audioCache[key]){
   const path='assets/audio/'+key+'.ogg';
   audioCache[key]=(async()=>{
    const parts=(await (await fetch('assets/b64-index.json')).json())[path];
    const data=await Promise.all(Array.from({length:parts},(_,i)=>fetch(path+'.b64.'+(i+1)).then(r=>r.text())));
    const bytes=Uint8Array.from(atob(data.join('').replace(/\s/g,'')),c=>c.charCodeAt(0));
    return new Audio(URL.createObjectURL(new Blob([bytes],{type:'audio/ogg'})));
   })();
  }
  const a=await audioCache[key];
  if(!s.sound||document.hidden)return;
  if(key.startsWith('bgm')){
   if(key!==trackName())return;
   if(music&&music!==a)music.pause();
   music=a;a.volume=.24;a.loop=true;
  }else{a.currentTime=0;a.volume=.43}
  await a.play();
 }catch{delete audioCache[key]}
}
function toggle(){
 s.sound=!s.sound;
 if(s.sound){ambience();sound('se_pop')}
 else{currentTrack='';music?.pause()}
 refresh();save();
}
const keys=new Set();
let travel=null,relay=null,aim=null,dir=.22,drag,joy=null,tick=0,last=performance.now(),saved=0,mini=null;
const openGate=o=>o.kind==='gate'&&s.level>=bridges[o.bridge].level;
const hidden=o=>openGate(o)||(o.kind==='bug'||o.id==='dig'||['mint','shell','mushroom','crystal'].includes(o.id))&&s.used[o.key]>Date.now();
const label=o=>folks[o.id]?.[0]||buildings[o.id]||items[o.id]?.name||({bug:'飛んでいる虫',dock:'釣り桟橋',plot:'畑',dig:'星の掘り跡',gate:'橋の案内'})[o.kind];
function stopDrag(){
 joy=null;drag=null;$('stick').style.display='none';
}
function toast(message){
 const node=$('toast');
 (modal.open?modal:document.body).append(node);
 node.textContent=message;node.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,2600);
}
function close(){
 mini=null;modal.close();$('toast').hidden=true;refresh();save();last=performance.now();
}
function show(title,html,emblem='letter',type=''){
 const wasOpen=modal.open;
 keys.clear();stopDrag();travel=null;mini=null;
 modal.className=type;
 content.innerHTML='<header>'+icon(emblem,31)+'<b>'+title+'</b><button data-go="close" aria-label="閉じる">'+icon('close',27)+'</button></header><section>'+html+'</section>';
 if(!wasOpen)modal.showModal();
 $('toast').hidden=true;
}
function win(msg,o=s){
 close();view.burst(o);sound('se_coin');toast(msg);
}
function go(o,where){
 if(!o&&!where)return;
 const dest=o||where;
 if(o&&inRange(o,s)){interact(o);return}
 const path=route(s,dest,s.level,!!o);
 if(!path){
  toast(area(dest.x,dest.z)>=2&&s.level<7?'配達を進めて橋を直そう':'道の上や近くを選んでね');
  return;
 }
 travel={path,o};keys.clear();stopDrag();refresh();
}
function track(){
 const id=relay?.todo[0]||story[s.level]?.[0]||order(s).who;
 go(spot(id));
}
function startRelay(){
 if(s.level<7||relay)return;
 const todo=['cat','bird','rabbit','otter'].map((k,i)=>Object.keys(folks)[i*2+Math.floor(Math.random()*2)]);
 relay={todo,elapsed:0};close();toast('速達スタート！　4人に好きな順で届けよう');
}
function stopRelay(){relay=null;close()}
const menu=menus({s,show,close,go,win,toast,track,save,sound,toggle,startRelay,stopRelay,get relay(){return relay},get storageError(){return storageError}});
function interact(o){
 travel=null;
 if(!o||!inRange(o,s)||hidden(o)){toast('近くまで歩いてみよう');return}
 dir=Math.atan2(o.x-s.x,o.z-s.z);
 const sec=Math.ceil(((s.used[o.key]||0)-Date.now())/1000);
 if(sec>0){toast('あと '+sec+' 秒でまた採れるよ');return}
 if(o.kind==='gather'){
  const n=collect(s,o,Date.now());
  if(n)win(items[o.id].name+'　＋'+n,o);
 }else if(o.kind==='plot'){
  const id=harvest(s,o,Date.now());
  if(id)win(items[id].name+'　＋3',o);
  else menu.plot(o);
 }else if(['dock','dig','bug'].includes(o.kind)){
  mini=play(o,{s,show,win,toast,save,sound});
 }else if(o.kind==='pal'){
  if(relay?.todo.includes(o.id)){
   relay.todo.splice(relay.todo.indexOf(o.id),1);
   if(!relay.todo.length){
    const seconds=Math.ceil(relay.elapsed),prize=seconds<=90?420:185;
    const record=!s.best||seconds<s.best;
    if(record)s.best=seconds;
    s.coins+=prize;relay=null;
    win((record?'新記録！ ':'速達完了！ ')+seconds+' 秒　＋'+prize+' コイン');
   }else win(label(o)+'に配達！　残り '+relay.todo.length+' 人',o);
   return;
  }
  sound('se_talk');menu.pal(o.id);
 }else if(o.kind==='house'){sound('se_door');menu.building(o.id)}
 else menu.gate(o);
}
function tap(x,y){
 let nearest=null,best=1;
 for(const o of objects){
  if(hidden(o))continue;
  const house=o.kind==='house',tree=trees.includes(o.id);
  const h=house?2.18:tree?2:o.kind==='pal'?1.1:o.kind==='bug'?.96:.27;
  const a=view.screen(o.kind==='dock'?{x:o.x+o.angle,z:o.z+(o.angle?0:1)}:o,h);
  const w=view.unit;
  const rx=house?2.04:tree?1.47:o.kind==='dock'?1.72:.76;
  const ry=house?2.2:tree?1.59:o.kind==='pal'?1.05:rx;
  const k=Math.hypot((x-a.x)/Math.max(25,w*rx),(y-a.y)/Math.max(24,w*ry));
  if(k<best){nearest=o;best=k}
 }
 go(nearest,view.point(x,y));
}
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,n=Math.hypot(dx,dy);
 if(!joy&&n<10)return;
 travel=null;joy={x:dx/Math.max(22,n),z:dy/Math.max(22,n)};
 $('stick').style.cssText='display:block;left:'+drag.x+'px;top:'+drag.y+'px';
 $('stick').firstChild.style.transform='translate('+joy.x*35+'px,'+joy.z*35+'px)';
});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!joy)tap(e.clientX,e.clientY);
 stopDrag();
});
canvas.addEventListener('pointercancel',stopDrag);
function act(){
 if(travel){travel=null;refresh()}
 else if(aim)interact(aim);
 else track();
}
function dispatch(action){
 const [key,...args]=action.split(':');
 switch(key){
  case 'close':close();break;
  case 'act':act();break;
  case 'track':track();break;
  case 'sound':toggle();break;
  default:menu.handle(key,...args);break;
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-go]');
 if(el&&!el.disabled){dispatch(el.dataset.go);return}
 if(e.target===modal){
  const r=modal.getBoundingClientRect();
  if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close();
 }
});
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if(modal.open){
  if(mini&&[' ','e'].includes(k)){e.preventDefault();if(!e.repeat)mini.key?.()}
  return;
 }
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 if(e.repeat)return;
 if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','shift'].includes(k)){keys.add(k);travel=null}
 if(k==='e'||k===' ')act();
 if(k==='escape'){if(travel)travel=null;else dispatch('menu')}
 const shortcut={m:'map',b:'bag',c:'craft',j:'book',q:'letter'}[k];
 if(shortcut)dispatch(shortcut);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();stopDrag();save()});
document.addEventListener('visibilitychange',()=>{
 last=performance.now();
 if(document.hidden){music?.pause();save()}
 else if(s.sound)ambience();
});
addEventListener('pagehide',save);
document.addEventListener('pointerdown',()=>{if(s.sound&&!music)ambience()},{once:true});
function move(dt){
 const len=dt*4.15*(s.gear.boots?1.25:1)*(s.boost>Date.now()?1.35:1)*(keys.has('shift')?1.21:1);
 if(travel){
  const dest=travel.path[0],d=distance(s,dest),f=Math.min(1,len/(d||1));
  dir=Math.atan2(dest.x-s.x,dest.z-s.z);
  s.x+=(dest.x-s.x)*f;s.z+=(dest.z-s.z)*f;
  if(d<=len){
   travel.path.shift();
   if(!travel.path.length){
    const o=travel.o;travel=null;
    if(o)interact(o);
   }
  }
  return true;
 }
 const has=(a,b)=>Number(keys.has(a)||keys.has(b));
 const h=joy?.x??(has('d','arrowright')-has('a','arrowleft')),v=joy?.z??(has('s','arrowdown')-has('w','arrowup'));
 if(!h&&!v)return false;
 dir=Math.atan2(h,v)+view.az;
 const n=Math.min(1,Math.hypot(h,v));
 const x=s.x+Math.sin(dir)*len*n,z=s.z+Math.cos(dir)*len*n;
 if(canStand(x,s.z,s.level))s.x=x;
 if(canStand(s.x,z,s.level))s.z=z;
 return true;
}
const actions={pal:['talk','話す'],house:['hand','入る'],bug:['bug','虫捕り'],dock:['fish','釣る'],dig:['dig','掘る'],gather:['hand','採る'],plot:['leaf','畑'],gate:['letter','読む']};
const pad=n=>String(Math.floor(n)).padStart(2,'0');
const html=(id,value)=>{const e=$(id);if(e._value!==value){e.innerHTML=value;e._value=value}};
function refresh(){
 const time=pad(s.time/60)+':'+pad(s.time%60);
 html('clock',icon(rainy(s)?'rain':s.time>=1080||s.time<360?'moon':'sun',32)+'<span>'+s.day+' 日目</span><strong>'+time+'</strong>');
 html('money',icon('coin',30)+'<strong>'+s.coins.toLocaleString('ja-JP')+'</strong>');
 html('hamburger',icon('menu',25));
 html('speaker',icon(s.sound?'sound':'mute',24));
 $('speaker').setAttribute('aria-pressed',String(s.sound));
 const mission=story[s.level],id=relay?.todo[0]||mission?.[0]||order(s).who;
 const heading=relay?'速達　残り '+relay.todo.length+' 人':mission?'第 '+(s.level+1)+' 話　'+(!s.level?'はじまりの朝':missing(s,mission[3])?'準備中':'配達できるよ'):'おつかい';
 const target=relay?relay.todo.map(k=>folks[k][0]).join('・'):mission?.[1]||folks[id][0]+'に届けよう';
 html('quest',icon('letter',36)+'<div><small>'+heading+'</small><b>'+target+'</b></div>'+icon('arrow',18));
 const buttons=[['bag','かばん'],['letter','お手紙'],['craft','手作り'],['book','手帳']];
 html('dock',buttons.map(([k,name])=>'<button data-go="'+k+'" class="'+(k==='book'&&stamps.some((a,i)=>a[2](s)&&!s.stamps[i])?'new':'')+'">'+icon(k,35)+name+'</button>').join(''));
 html('chart',menu.chart(false)+'<span>'+(crossing(s.x,s.z)?.name||islands[area(s.x,s.z)].name)+'</span>');
 aim=null;
 let min=Infinity;
 for(const o of objects){
  if(!inRange(o,s)||hidden(o))continue;
  const d=distance(o,s)-o.r+(s.used[o.key]>Date.now()?3:0)-(o.id===id?.72:0);
  if(d<min){min=d;aim=o}
 }
 const [glyph,caption]=travel?['close','止まる']:aim?actions[aim.kind]:['run','案内'];
 html('action',icon(glyph,49)+'<span>'+caption+'</span>');
 const trip=travel?(travel.o?label(travel.o)+'へ移動中':'移動中'):s.boost>Date.now()?'追い風　あと '+Math.ceil((s.boost-Date.now())/1000)+' 秒':'';
 $('travel').hidden=!trip&&!relay;
 html('travel',relay?'速達　'+Math.floor(relay.elapsed)+' 秒　'+trip:trip);
}
function badges(){
 const o=spot(relay?.todo[0]||story[s.level]?.[0]||order(s).who);
 const pin=view.screen(o,2.52);
 $('pin').style.left=pin.x+'px';$('pin').style.top=pin.y+'px';
 html('pin',relay?'✦':'!');
 $('focus').hidden=!aim||aim===o||!!travel;
 if(!$('focus').hidden){
  const pos=view.screen(aim,aim.kind==='pal'?2.45:aim.kind==='house'?3.6:trees.includes(aim.id)?4.2:1.48);
  $('focus').style.left=pos.x+'px';$('focus').style.top=pos.y+'px';
  html('focus',label(aim));
 }
}
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 const delta=Math.max(0,(now-last)/1000);
 if(delta<1/61)return;
 last=now;
 if(modal.open){mini?.update?.(delta);return}
 const dt=Math.min(.32,delta);
 if(relay)relay.elapsed+=delta;
 advance(s,dt);
 let moving=false;
 // Subdivide slow frames to keep collision and travel speed independent.
 for(let remaining=dt;remaining>.0001&&!modal.open;remaining-=.06){
  moving=move(Math.min(.06,remaining))||moving;
 }
 if(now>tick){refresh();tick=now+130}
 if(now>saved){save();if(currentTrack&&currentTrack!==trackName())ambience();saved=now+6000}
 view.draw(dt,moving,dir);badges();
}
view.draw(.12,false,dir);refresh();badges();
$('loading').hidden=true;$('hud').hidden=false;
if(storageError)toast('セーブを読み込めないため、自動保存は停止中です');
requestAnimationFrame(frame);
