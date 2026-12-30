import {islands,objects,area,folks,buildings,bridges,spot,distance} from './world.js';
import {lost,mystery,rainy,items,qty,count,spend,missing,title,recipes,seeds,craft,plant,harvest,order,story,deliver,favors,upgrades,projects,outfits,stamps,rest,placesFor,category} from './game.js';
import {icon} from './icons.js';

const btn=(dest,name,cls='')=>'<button class="btn '+cls+'" data-go="'+dest+'">'+name+'</button>';
const row=(...parts)=>'<div class="row">'+parts.join('')+'</div>';
const line=(name,desc,action='')=>'<div class="item"><div><b>'+name+'</b><small>'+desc+'</small></div>'+action+'</div>';
const tags=html=>'<div class="tags">'+html+'</div>';
const reward=amount=>'<div class="reward">'+icon('coin',21)+' ＋'+amount+' コイン</div>';
const note=str=>'<div class="note">'+str+'</div>';
const countOf=obj=>Object.keys(obj).length;
const ranks=['顔なじみ','おともだち','親友'];
const types=['野山','畑','さかな','虫','宝物','料理','工作'];
const name=k=>folks[k][0];
const nav=(id,text,cls='go')=>btn('walk:'+id,text,cls);
const left=end=>Math.max(0,Math.ceil((end-Date.now())/1000));
const nearest=(s,list)=>list.sort((a,b)=>distance(a,s)-distance(b,s))[0];

export function menus(ctx){
 const {s,show,close,go,win,toast,track,save,sound,toggle,startRelay,stopRelay}=ctx;
 let field,recipeTab=0,bagTab='全部',bookTab='野山',currentPal;
 const keys=()=>Object.keys(s.bag).filter(k=>qty(s,k));
 const wallet=()=>s.coins.toLocaleString('ja-JP')+' コイン';
 function chart(full){
  const pos=(x,z)=>'cx="'+x+'" cy="'+z+'"';
  let html='<svg class="'+(full?'map':'')+'" viewBox="-16 -39 50 50" aria-hidden="true">';
  for(const b of bridges){
   const w=b.cross?b.len:2,d=b.cross?2:b.len;
   html+='<rect x="'+(b.x-w/2)+'" y="'+(b.z-d/2)+'" width="'+w+'" height="'+d+'" fill="'+(s.level>=b.level?'#fcdb93':'#479caa')+'"/>';
  }
  for(const [i,b] of islands.entries()){
   const locked=i>1&&s.level<(i===2?3:7);
   html+='<rect x="'+(b.x-b.w/2)+'" y="'+(b.z-b.d/2)+'" rx="3.6" width="'+b.w+'" height="'+b.d+'" fill="'+(locked?'#93baba':'#9ed163')+'" stroke="'+(locked?'#88b1bb':'#ffedab')+'" stroke-width=".84"/>';
   if(full)html+='<text x="'+b.x+'" y="'+(b.z-5.8)+'" font-size="2.4" text-anchor="middle" fill="#28474a">'+b.name+'</text>';
  }
  for(const o of objects)if(o.kind==='pal'||o.kind==='house'){
   const q=ctx.relay?ctx.relay.todo.includes(o.id):(story[s.level]?.[0]||order(s).who)===o.id;
   html+='<circle '+pos(o.x,o.z)+' r="'+(q?1.65:o.kind==='house'?1:.75)+'" fill="'+(q?'#ec5a3a':o.kind==='pal'?'#99552b':'#fff6d5')+'"/>';
  }
  return html+'<circle '+pos(s.x,s.z)+' r="1.53" fill="#265186" stroke="#fff" stroke-width=".8"/></svg>';
 }
 function map(){
  let html=chart(true)+'<div class="hint">青は自分、赤は届け先。名前を選んで歩こう。</div>';
  islands.forEach((b,i)=>{
   const level=[0,0,3,7][i];
   html+='<div class="line">'+b.name+(s.level<level?'<small>第 '+level+' 話で開通</small>':'')+'</div>';
   if(s.level>=level)html+=row(...objects.filter(o=>area(o.x,o.z)===i&&['pal','house','dock'].includes(o.kind)).map(o=>nav(o.id,buildings[o.id]||folks[o.id]?.[0]||'釣り桟橋',o.kind==='pal'?'go':'')));
  });
  show('島の地図',html,'pin');
 }
 function needs(need){
  return tags(Object.entries(need).map(([k,n])=>btn('find:'+k,title(k)+' '+count(s,k)+' / '+n,(count(s,k)>=n?'have':'need'))).join(''));
 }
 function find(k){
  if(recipes[k]){recipeTab=items[k].type==='料理'?0:1;crafting(k);return}
  const specimen=/^(fish|bug|dig)([0-3])[0-3]$/.exec(k);
  let places=specimen?placesFor(s,'#'+specimen[1]).filter(o=>area(o.x,o.z)===Number(specimen[2])):placesFor(s,k);
  if(seeds[k]){
   const planted=places.filter(o=>s.plots[o.key]?.id===k);
   places=planted.length?planted:places.filter(o=>!s.plots[o.key]);
   if(!places.length){toast('畑が満員だよ。先に収穫しよう');return}
  }
  if(!places.length){toast('配達を進めて次の島へ行こう');return}
  const available=places.filter(o=>!left(s.used[o.key]));
  if(!available.length){toast('あと '+Math.min(...places.map(o=>left(s.used[o.key])))+' 秒で復活');return}
  close();go(nearest(s,available));
 }
 function letter(){
  const q=story[s.level],sub=order(s);
  const main=q?'<small>第 '+(s.level+1)+' 話 ／ '+story.length+'</small><h2>'+q[1]+'</h2>'+
   '<p>お届け先　'+islands[area(spot(q[0]).x,spot(q[0]).z)].name+'の'+name(q[0])+'</p>'+
   needs(q[3])+reward(q[4])+row(nav(q[0],name(q[0])+'のところへ'),btn('history','届いた手紙')):
   '<h2>星空の郵便屋さん</h2><p>十八通の手紙が、四つの島を結びました。</p>'+row(btn('history','手紙を読み返す'),btn('relay','速達に挑戦','go'));
  const relay=ctx.relay?note('<b>速達中　好きな順で配達しよう</b>'+row(...ctx.relay.todo.map(k=>nav(k,name(k))))+row(btn('stopRelay','速達をやめる'))):'';
  show('お手紙',relay+note(main)+'<p class="hint">材料を押すと採れる場所や作り方がわかります。お届け先を押すと自動で歩きます。</p>'+
   '<h3>おつかい　完了 '+s.orders+' 件</h3>'+note(name(sub.who)+'からのお願い'+needs(sub.need)+reward(sub.reward)+row(nav(sub.who,'届けに行く'),btn('nextOrder','別のお願い')))+
   row(btn('puzzle','宛名のない手紙','gold'),btn('projects','島づくり'),btn('relay','速達便'),nav('post','郵便局へ','')),'letter');
 }
 function puzzle(){
  const next=mystery(s);
  const idx=s.lostCount;
  const html=next?note('<small>差出人不明　第 '+(idx+1)+' 通</small><p>'+next[1]+'</p>')+
   '<p>この手紙を受け取るのは誰？　予想した相手に届けてみよう。</p><div class="grid">'+
   Object.keys(folks).filter(k=>area(spot(k).x,spot(k).z)<(s.level>=7?4:s.level>=3?3:2)).map(k=>btn('guess:'+k,name(k)+'（'+folks[k][1]+'）')).join('')+'</div>':
   note(idx===lost.length?'8通すべての手紙が、無事に届きました。手帳で記念切手を受け取ってね。':'次の手紙は第 '+(idx===4?3:7)+' 話を終えると届きます。');
  show('宛名のない手紙　'+idx+' / '+lost.length,html+row(btn('friends','住民の手帳'),btn('letter','配達に戻る')),'letter');
 }
 let guess=null;
 function history(){
  show('配達の記録',(s.level?story.slice(0,s.level).map(([k,t,body],i)=>note('<small>第 '+(i+1)+' 話　'+name(k)+'</small><h3>'+t+'</h3><p>'+body+'</p>')).reverse().join(''):'まだ手紙はありません。')+row(btn('letter','お手紙へ')),'letter');
 }
 function pal(id){
  currentPal=id;
  const letter=mystery(s);
  if(guess===id&&letter){
   guess=null;
   const right=id===letter[0];
   if(right){s.lostCount++;s.coins+=165;s.friends[id]=(s.friends[id]||0)+3;save();sound('se_jingle')}
   show(name(id),'<p>'+(right?letter[2]:'あれ？　この手紙は、別の人に宛てたものみたい。')+'</p>'+
    (right?note('手紙が届いた！　♥ ＋3'+reward(165)):note(letter[1]))+
    row(btn('puzzle',right?'次の手紙':'もう一度考える','gold'),btn('chat:'+id,'話を続ける','go')),'letter','dialogue');
   return;
  }
  const f=folks[id],q=story[s.level],sub=order(s),points=s.friends[id]||0;
  const today=s.talk[id]===s.day;
  if(!today){s.friends[id]=points+1;s.talk[id]=s.day;save()}
  const p=s.friends[id]||0;
  const lineOfDay=id==='fennec'&&!s.level?'やあ、風待ちの港へようこそ。きみが新しい郵便屋さん？':p>=6?favors[id]:f[5+(s.day+id.length)%2];
  let html='<small>'+f[1]+'　'+ranks[p>=6?2:p>=3?1:0]+'　♥ '+p+(!today?'（＋1）':'')+'</small><p>'+lineOfDay+'</p>';
  if(q?.[0]===id){
   const m=missing(s,q[3]);
   html+=note('<b>第 '+(s.level+1)+' 話　'+q[1]+'</b>'+needs(q[3])+
    (m?'<small>足りない材料を押して探そう。</small>':row(btn('deliver:'+id,s.level?'届ける　＋'+q[4]+' コイン':'郵便屋さんになる','gold'))));
  }
  if(sub.who===id)html+=note('<b>おつかい</b>'+needs(sub.need)+(missing(s,sub.need)?'':row(btn('order:'+id,'渡す　＋'+sub.reward+' コイン','go'))));
  html+=row(btn('gift:'+id,'贈り物をする'),btn('close','またね'));
  show(f[0],html,'talk','dialogue');
 }
 function complete(id){
  const q=story[s.level];
  if(currentPal!==id||!deliver(s,id))return;
  sound('se_jingle');save();
  show(name(id)+'からの手紙','<p>'+q[2]+'</p>'+note('<b>'+q[5]+'</b>'+reward(q[4]))+
   row(btn('letter','次の手紙へ'),btn('close','島へ戻る','go')),'stamp','dialogue');
 }
 function gift(id){
  const fav=folks[id][4];
  if(s.gifts[id]===s.day){toast('今日はもうプレゼントを渡したよ');return}
  show(name(id)+'への贈り物','<p>好きなものは '+title(fav)+'。贈り物は一人に一日一回。</p>'+
   (keys().map(k=>line(title(k)+' ×'+qty(s,k),k===fav?'大好物　♥ ＋4':'♥ ＋1',btn('give:'+id+':'+k,'渡す',k===fav?'gold':''))).join('')||'かばんは空っぽです。'),'bag');
 }
 function giveGift(id,k){
  if(id!==currentPal||s.gifts[id]===s.day||!spend(s,{[k]:1}))return;
  const favorite=folks[id][4]===k;
  s.gifts[id]=s.day;s.friends[id]=(s.friends[id]||0)+(favorite?4:1);
  if(favorite)s.coins+=95;
  sound('se_coin');save();
  show(name(id),'<p>'+(favorite?'わあ、大好物！　これ、わたしからも受け取ってね。':'ありがとう！　大切にするよ。')+'</p>'+note('なかよし度 ＋'+(favorite?'4'+reward(95):1))+row(btn('close','またね','go')),'talk','dialogue');
 }
 function tabs(action,list,active){
  return '<div class="tabs">'+list.map(k=>btn(action+':'+k,k,k===active?'go':'')).join('')+'</div>';
 }
 function bag(tab=bagTab,market=false){
  bagTab=tab;
  const all=keys(),list=all.filter(k=>tab==='全部'||items[k].type===tab);
  const entries=list.map(k=>{
   const a=items[k],food=a.type==='料理';
   return line(a.name+' ×'+qty(s,k),a.value+' コイン／個',row(food&&!market?btn('eat:'+k,'食べる'):'',btn('sell:'+k+':'+Number(market),'売る','go')));
  }).join('');
  const navs=market?row(btn('shop','道具を買う'),btn('clothes','制服')):'';
  show((market?'青空商店':'かばん')+'　'+wallet(),navs+tabs(market?'sellTab':'bag',['全部',...types],tab)+
   '<small>どこでも1個ずつ売れます。料理を食べると2分間、足が速くなります。</small>'+(entries||note('ここはまだ空っぽです。')),'bag');
 }
 function sell(k,market){
  if(!qty(s,k))return;
  const q=story[s.level];
  if(q&&Object.keys(q[3]).some(id=>(id===k||id.startsWith('#')&&k.startsWith(id.slice(1)))&&count(s,id)<=q[3][id])){
   show('配達に使う品です','<p>'+title(k)+'を1個売ると、お届け用にもう一度集める必要があります。</p>'+row(btn('bag','戻る'),btn('sellNow:'+k+':'+market,'売る','gold')),'coin');return;
  }
  sellNow(k,market);
 }
 function sellNow(k,market){
  if(!spend(s,{[k]:1}))return;
  s.coins+=items[k].value;save();sound('se_coin');bag(bagTab,market==='1');toast('＋'+items[k].value+' コイン');
 }
 function crafting(focus){
  const list=Object.keys(recipes).filter(k=>items[k].type===(recipeTab?'工作':'料理'));
  if(focus)list.sort((a,b)=>Number(b===focus)-Number(a===focus));
  const entries=list.map(k=>{
   const [name,level,price,need]=recipes[k];
   if(level>s.level)return line(name,'第 '+level+' 話のあとに解放');
   return '<div class="item"><div><b>'+name+'　<small>所持 '+qty(s,k)+'</small></b>'+needs(need)+'</div>'+
    (missing(s,need)?btn('find:'+missing(s,need),'探す'):btn('craftOne:'+k,'作る','go'))+'</div>';
  }).join('');
  show('手作り',tabs('craftTab',['料理','工作'],recipeTab?'工作':'料理')+'<small>材料を押すと入手先へ。種類自由の材料は売値の低い順に使います。</small>'+entries,'craft');
 }
 function plot(o){
  field=o;const crop=s.plots[o.key];
  if(crop){
   const k=harvest(s,o,Date.now());
   if(k){win(title(k)+' ＋3',o);return}
   show('小さな畑',note(title(crop.id)+'が育っています。あと '+left(crop.end)+' 秒')+row(btn('water','水をやる（5秒短縮）','go'),btn('close','戻る')),'leaf');
  }else show('畑に種をまこう','<p>種は無料。育つと3個ずつ収穫できます。'+(rainy(s)?'今日は雨で成長が早いよ。':'')+'</p>'+Object.entries(seeds).map(([k,[name,time]])=>line(name,(time/(s.gear.water?2:1)*(rainy(s)?.6:1))+' 秒',btn('sow:'+k,'まく','go'))).join(''),'leaf');
 }
 function shop(){
  show('道具屋　'+wallet(),row(btn('sellTab:全部','品物を売る'),btn('clothes','制服を選ぶ'))+Object.entries(upgrades).map(([k,[label,cost,hint]])=>line(label,hint,s.gear[k]?'購入済み':btn('buy:'+k,cost+' 枚','gold'))).join(''),'bag');
 }
 function clothes(){
  show('制服　'+wallet(),outfits.map((v,i)=>line(v,i===4?'第18話の記念品':'帽子と上着',s.style===i?'着用中':i===4&&s.level<18?'未解放':btn('wear:'+i,i===0||i===4||s.gear[i]?'着る':'240 枚','go'))).join(''),'bag');
 }
 function buy(k,style=false){
  const cost=style?(k===0||k===4||s.gear[k]?0:240):upgrades[k][1];
  if(s.coins<cost){toast('コインが足りません');return}
  if(style)s.style=k;
  s.gear[k]=true;s.coins-=cost;win((style?outfits[k]:upgrades[k][0])+'を装備した');
 }
 function project(){
  show('みんなの島づくり','<p>材料を集めて、島に新しい名所を作ろう。</p>'+Object.entries(projects).map(([k,[title,need,where]])=>note('<b>'+title+'</b>　<small>'+where+'</small>'+
    (s.built[k]?'<p>完成！</p>':needs(need)+row(missing(s,need)?btn('find:'+missing(s,need),'材料を探す'):btn('build:'+k,'組み立てる','go'))))).join(''),'craft');
 }
 function book(tab=bookTab){
  bookTab=tab;
  const list=Object.keys(items).filter(k=>items[k].type===tab);
  const entries=list.map(k=>line((s.seen[k]?title(k):'？？？')+(s.donated[k]?'　✓':''),items[k].hint,
   s.seen[k]?'<small>累計 '+s.seen[k]+'</small>':btn('find:'+k,'探す'))).join('');
  show('島の手帳　'+countOf(s.seen)+' / '+countOf(items),row(btn('stamps','記念切手','gold'),btn('friends','住民'),btn('projects','島づくり'))+tabs('book',types,tab)+entries,'book');
 }
 function album(){
  show('記念切手　'+countOf(s.stamps)+' / '+stamps.length,stamps.map(([label,condition,test,n],i)=>line(label,condition,s.stamps[i]?icon('stamp',32):test(s)?btn('claim:'+i,'＋'+n+' 枚','gold'):'<small>'+n+' 枚</small>')).join(''),'stamp');
 }
 function friends(){
  show('島の住民',Object.entries(folks).map(([k,f])=>line(f[0]+'　♥ '+(s.friends[k]||0),'好物は'+title(f[4])+(s.friends[k]>=6?'<br>'+favors[k]:''),nav(k,'会う'))).join(''),'talk');
 }
 function museum(){
  const list=Object.keys(s.seen).filter(k=>Object.keys(category).some(t=>k.startsWith(t))&&!s.donated[k]);
  show('森の標本館　'+countOf(s.donated)+' / 48','<p>釣った魚、捕まえた虫、掘り出した宝物の記録を残そう。品物は手元に残ります。</p>'+
   (list.map(k=>line(title(k),items[k].hint,btn('register:'+k,'記録 ＋40','go'))).join('')||note('新しい発見をお待ちしています。'))+row(btn('book:さかな','記録を見る')),'book');
 }
 function home(){
  show('わが家',note('<h3>'+s.day+'日目の暮らし</h3><p>収穫 '+s.stats.harvest+' 回　手作り '+s.stats.crafted+' 回<br>釣り・虫・発掘 '+s.stats.caught+' 回</p>')+
   row(btn('clothes','着替える'),btn('projects','島づくり'))+'<p>翌朝まで眠ると作物が実り、採集場所が元に戻ります。雨の日は成長が早く、珍しい魚にも出会いやすくなります。</p>'+row(btn('night','夕方まで休む'),btn('sleep','翌朝まで眠る','go')),'leaf');
 }
 function relay(){
  if(ctx.relay){letter();return}
  show('島めぐり速達便',note('<h3>4通の手紙を、最短ルートで</h3><p>各島から一人ずつ、届ける相手が決まります。配達の順番は自由。90秒以内なら420コイン、それ以外でも185コイン。</p><small>最速記録　'+(s.best?s.best+' 秒':'未挑戦')+'</small>')+(s.level>=7?row(btn('startRelay','スタート','go')):'第7話を終えると遊べます。'),'letter');
 }
 function menu(){
  show('風待ちの郵便屋さん',note('<small>とびだせ どうぶつたちの森</small><h2>風待ちの郵便屋さん</h2>配達 '+s.level+' / '+story.length+'　図鑑 '+countOf(s.seen)+' / '+countOf(items))+
   '<div class="grid">'+btn('help','遊び方','go')+btn('map','島の地図')+btn('friends','住民')+btn('projects','島づくり')+btn('relay','速達便')+btn('stamps','記念切手')+btn('switchSound','音　'+(s.sound?'オン':'オフ'))+btn('save','セーブ')+nav('home','家へ帰る','')+nav('market','商店へ','')+'</div>'+
   '<p class="hint">'+(ctx.storageError?'保存先を利用できません。':'このブラウザに自動保存。前の村のデータは別に残っています。')+'</p><a class="btn" href="./classic.html">以前の村で遊ぶ ↗</a>','book');
 }
 function help(){
  show('遊び方',note('<h3>最初の一通</h3><p>「！」のついたコルクに話しかけよう。左上のお手紙を開くと、必要な品や届け先を選んで自動で歩けます。</p>')+
   '<p>地面や動物をタップして移動。画面を押したままドラッグすると、好きな方向に歩けます。地図から遠くの建物にも向かえます。</p>'+
   '<p>実のない木から木材、岩から石ころを入手。桟橋で魚、蝶のいる所で虫、星の跡で宝物を探せます。料理を食べて速く走ろう。</p>'+
   '<p>PCでは方向キーか WASD で歩き、Shift で走ります。決定は E または空白キー、地図 M、手紙 Q、かばん B、手作り C、手帳 J。Esc で閉じます。</p>','book');
 }
 function building(k){
  if(k==='post')show('風待ち郵便局',note('机の上に、古い手紙の束が置いてある。宛名は雨で消えてしまったようだ。')+row(btn('puzzle','宛名のない手紙','gold'),btn('letter','配達の一覧'),btn('relay','速達便')),'letter');
  if(k==='home')home();
  if(k==='market')bag('全部',true);
  if(k==='mill'||k==='cafe'||k==='studio'){
   recipeTab=k==='studio'?1:0;
   if(k==='mill'&&s.level<5){toast('風車は第5話で動き出すよ');return}
   crafting(k==='mill'?'bread':null);
  }
  if(k==='museum')museum();
  if(k==='light')show('星砂の灯台',note(s.level>=11?'金色の光が水平線を照らしている。':'レンズを直して、ここにもう一度光を。')+row(btn('letter','配達を見る'),btn('relay','速達便')),'sun');
 }
 function gate(o){
  const b=bridges[o.bridge];
  show(b.name,note('第 '+b.level+' 話を終えると通れるようになります。')+row(btn('letter','手紙を見る','go')),'pin');
 }
 const actions={
  bag,sellTab:k=>bag(k,true),eat:k=>{if(spend(s,{[k]:1})){s.boost=Math.max(Date.now(),s.boost)+120000;win('追い風！　2分間スピードアップ')}},
  sell,sellNow,shop,buy,clothes,wear:i=>buy(Number(i),true),book,stamps:album,friends,menu,map,letter,projects:project,help,history,relay,startRelay,stopRelay,
  chat:pal,puzzle,guess:id=>{guess=id;close();go(spot(id))},walk:id=>{close();go(spot(id))},find,deliver:complete,gift,give:giveGift,
  craft:()=>crafting(),craftTab:k=>{recipeTab=Number(k==='工作');crafting()},
  craftOne:k=>{if(craft(s,k)){save();sound('se_pop');crafting(k);toast(title(k)+'を作った！')}},
  order:id=>{
   const sub=order(s);
   if(sub.who===id&&id===currentPal&&spend(s,sub.need)){
    s.coins+=sub.reward;s.orderIndex++;s.orders++;s.friends[id]=(s.friends[id]||0)+2;
    win(name(id)+'から ＋'+sub.reward+' コイン');
   }
  },
  nextOrder:()=>{s.orderIndex++;save();letter()},
  build:k=>{if(!s.built[k]&&spend(s,projects[k][1])){s.built[k]=true;win(projects[k][0]+'が完成！')}},
  claim:i=>{const a=stamps[i];if(!s.stamps[i]&&a[2](s)){s.stamps[i]=true;s.coins+=a[3];save();sound('se_coin');album();toast('＋'+a[3]+' コイン')}},
  register:k=>{if(!s.donated[k]&&s.seen[k]){s.donated[k]=true;s.coins+=40;save();sound('se_coin');museum()}},
  switchSound:()=>{toggle();menu()},
  save:()=>{close();toast(ctx.storageError?'保存できませんでした':'セーブしました')},
  sow:k=>{if(plant(s,field,k,Date.now()))win(title(k)+'の種をまいた',field)},
  water:()=>{const crop=s.plots[field.key];if(crop){crop.end-=5000;save();plot(field)}},
  sleep:()=>{rest(s);win('おはよう！　'+s.day+' 日目の朝です')},
  night:()=>{if(s.time>=1110)rest(s);s.time=1110;win('夕暮れの時間になった')},
 };
 return {handle:(id,...args)=>actions[id]?.(...args),pal,building,plot,gate,chart};
}
