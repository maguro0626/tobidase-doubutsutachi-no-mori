import {reward,title} from './game.js';
import {icon} from './icons.js';

export function play(o,{s,show,win,sound}){
 let ended=false,t=0;
 const $=id=>document.getElementById(id);
 const done=perfect=>{
  if(ended)return;
  ended=true;
  const id=reward(s,o,perfect);
  const rare=Number(id.slice(-1))>=2;
  win((perfect?'大成功！　':'')+title(id)+(s.seen[id]===1?'　初発見！':''),o);
  if(rare)sound('se_jingle');
 };
 function lose(msg){
  ended=true;
  show('もう一度！','<p>'+msg+'</p><div class="row"><button class="go" data-go="close">島へ戻る</button></div>','leaf');
 }
 if(o.kind==='dock'){
  const width=s.gear.rod?34:24;
  let caught=0,misses=0,perfect=0,pos=6,target=59+Math.random()*18,lock=0;
  show('波止場の一本釣り','<p>魚が黄色い帯に入ったら「引く」！　2回成功で釣り上げよう。中央に近いほど珍しい魚が出やすいよ。</p>'+
   '<div class="mini-head"><b id="score">成功 0 / 2</b><b id="miss">失敗 0 / 3</b></div><div class="mini fishing" id="sea"><i></i>'+icon('fish',40)+'</div>'+
   '<div class="row"><button id="reel" class="go">引く！</button></div>','fish');
  const zone=$('sea').querySelector('i'),fish=$('sea').querySelector('svg');
  zone.style.width=width+'%';zone.style.left=target-width/2+'%';
  function pull(){
   if(ended||t<lock)return;
   lock=t+.28;
   const diff=Math.abs(pos-target);
   if(diff<=width/2){
    if(diff<width*.21)perfect++;
    if(++caught===2){done(perfect>=1&&misses===0);return}
    sound('se_pop');target=20+Math.random()*19;zone.style.left=target-width/2+'%';
    $('score').textContent='成功 1 / 2';
   }else{
    if(++misses===3){lose('魚が逃げた！　桟橋でまた挑戦できるよ。');return}
    $('miss').textContent='失敗 '+misses+' / 3';
   }
  }
  $('reel').onclick=pull;
  return {key:pull,update(delta){
   if(ended)return;
   t+=Math.min(delta,.1);pos=50-44*Math.cos(t*2.05);fish.style.left=pos+'%';
   fish.style.scale=Math.sin(t*2.05)<0?'-1 1':'1 1';
  }};
 }
 if(o.kind==='bug'){
  let n=0;
  const limit=s.gear.net?16:11;
  show('ひらひら虫捕り','<p>動く蝶を3回タップ。5秒以内なら珍しい虫のチャンス！</p>'+
   '<div class="mini-head"><b id="caught">0 / 3</b><span id="timer"></span></div><div class="mini net"><button id="target" aria-label="蝶を捕まえる">'+icon('bug',49)+'</button></div>','bug');
  const target=$('target');
  target.onclick=()=>{
   if(ended)return;
   if(++n===3){done(t<=5);return}
   sound('se_pop');$('caught').textContent=n+' / 3';
  };
  return {update(delta){
   if(ended)return;
   t+=Math.min(.25,delta);
   if(t>=limit){lose('草むらに隠れちゃった。蝶をタップしてもう一度挑戦しよう。');return}
   $('timer').textContent='あと '+Math.ceil(limit-t)+' 秒';
   target.style.left=(50+31*Math.sin(t*1.7+n*4))+'%';
   target.style.top=(50+26*Math.sin(t*2.38+n*2))+'%';
  }};
 }
 const treasure=Math.floor(Math.random()*16),tries=s.gear.spade?8:6;
 let digs=0;
 show('砂の下の宝探し','<p>マスを掘ると、宝まで縦と横にあと何マスかがわかるよ。3回以内に見つけると大成功！</p>'+
  '<div class="mini-head"><b id="tries">残り '+tries+' 回</b><small>斜めは2マス</small></div><div class="mini dig" id="tiles"></div>','dig');
 for(let i=0;i<16;i++){
  const b=document.createElement('button');
  b.innerHTML=icon('dig',25);b.setAttribute('aria-label',(i+1)+'番を掘る');
  b.onclick=()=>{
   if(ended||b.disabled)return;
   digs++;
   if(i===treasure){done(digs<=3);return}
   b.disabled=true;
   b.textContent=Math.abs((i%4)-(treasure%4))+Math.abs((i>>2)-(treasure>>2));
   $('tries').textContent='残り '+(tries-digs)+' 回';
   if(digs===tries)lose('宝は上から'+((treasure>>2)+1)+'段、左から'+(treasure%4+1)+'番目だったよ。また掘ってみよう。');
   else sound('se_pop');
  };
  $('tiles').append(b);
 }
 return {};
}
