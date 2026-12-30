// 村の絵合わせ。片方が開いた状態から同じ札を押してもペアにはしない。
export const cards=[
  ['leaf','葉っぱ','#54a05d'],['star','星','#eca637'],['flower','花','#d86680'],
  ['fish','魚','#4b96c4'],['butterfly','蝶','#9568be'],['fruit','果物','#d65a41'],
  ['boat','船','#367b87'],['shell','貝がら','#d6815f'],['mushroom','きのこ','#a85c4b'],
  ['sun','太陽','#db823d'],['snow','雪','#6cb0cd'],['moon','月','#505882'],
];
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
export function deal(size){
  const pack=shuffle(cards.map((_,i)=>i)).slice(0,size);
  return {size,deck:shuffle([...pack,...pack]),open:[],found:[],turns:0};
}
export function flip(game,i){
  const {deck,found,open}=game;
  if(!Number.isInteger(i)||i<0||i>=deck.length||found.includes(deck[i])||open.includes(i)||open.length>=2) return;
  open.push(i);
  if(open.length===1) return 'first';
  game.turns++;
  if(deck[open[0]]!==deck[i]) return 'miss';
  found.push(deck[i]); game.open=[];
  return found.length===game.size?'clear':'pair';
}
export function reward(h,game,day){
  if(game.found.length!==game.size) return 0;
  const key=game.size;
  h.pairs??={};
  const old=h.pairs[key];
  h.pairs[key]={best:Math.min(old?.best??Infinity,game.turns),day};
  return old?.day===day?0:key*100+Math.max(0,key*2-game.turns)*50;
}
export function setupPairs(root,icon,h,day,onWin,pop){
  let game,won;
  const levels=[[4,'はじめて'],[6,'ふつう'],[8,'名人']];
  function draw(){
    const done=game&&game.found.length===game.size;
    const stats=h.pairs?.[game?.size];
    root.innerHTML='<div class="pairs">'+(!game?
      '<p class="panelNote">２枚ずつめくって、同じ絵を探そう。各コース、毎日最初のクリアで賞金が出るよ。少ない手数ならボーナスも！</p>'+
      levels.map(([size,title])=>{
        const rec=h.pairs?.[size];
        return `<button class="wideBtn" data-deal="${size}">${title} ・ ${size} 組<small>${rec?'最短 '+rec.best+' 手　':''}${rec?.day===day()?'本日受取済み':size*100+' コイン〜'}</small></button>`;
      }).join(''):
      `<div class="pairStats" aria-live="polite">${game.turns} 手　${game.found.length} / ${game.size} 組　${done?'完成！':game.open.length===2?'おしい！':game.open.length?'あと１枚':'どれにする？'}</div>
       <div class="pairBoard">${game.deck.map((id,i)=>{
         const [ic,label,tint]=cards[id],hit=game.found.includes(id),show=hit||game.open.includes(i);
         return `<button data-card="${i}" aria-label="${i+1}番 ${show?label:'裏'}" style="--pair:${tint}" class="${show?'face':''}" ${hit?'disabled':''}>
           ${icon(show?ic:'sparkle')}</button>`;
       }).join('')}</div>
       ${done?`<p>最短 ${stats.best} 手　${won?'＋'+won+' コイン！':'また明日も遊ぼう！'}</p>`:''}
       <button class="wideBtn soft" data-deal="0">コース選択に戻る</button>`)+ '</div>';
    root.querySelectorAll('[data-deal]').forEach(b=>b.onclick=()=>{
      const size=Number(b.dataset.deal); game=size?deal(size):null;
      draw();pop();
    });
    root.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{
      const state=flip(game,Number(b.dataset.card));
      if(!state) return;
      if(state==='clear'){
        won=reward(h,game,day()); onWin(won);
      }else pop();
      draw();
      if(state==='miss'){
        const visible=root.querySelector('.pairBoard');
        setTimeout(()=>{
          if(!visible.isConnected) return;
          game.open=[];
          draw();
        },850);
      }
    });
  }
  draw();
}
