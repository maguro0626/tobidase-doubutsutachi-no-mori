// プレイ時計（昼夜・季節）を変えても育成時間と注文の日付は変えない。
export const farm={id:'farm',name:'みんなの畑',x:-8,z:0,icon:'seed'};
export const crops={
  carrot:  {name:'にんじん',price:32,cost:0,seconds:45,color:0xf77727,season:'spring'},
  wheat:   {name:'こむぎ',price:42,cost:15,seconds:60,color:0xf3bd45,season:'autumn'},
  tomato:  {name:'トマト',price:55,cost:25,seconds:80,color:0xf24233,season:'summer'},
  mint:    {name:'ミント',price:60,cost:30,seconds:90,color:0x48ae88,season:'spring'},
  corn:    {name:'とうもろこし',price:78,cost:40,seconds:120,color:0xffd236,season:'summer'},
  turnip:  {name:'かぶ',price:95,cost:50,seconds:150,color:0xfff7e0,season:'winter'},
  berry:   {name:'いちご',price:120,cost:60,seconds:180,color:0xe42b58,season:'winter'},
  pumpkin: {name:'かぼちゃ',price:150,cost:80,seconds:240,color:0xee8e1a,season:'autumn'},
};
export const effects={
  tide:'魚が早く食いつく',
  hush:'虫が逃げにくくなる',
  step:'歩く速さが上がる',
};
export const recipes={
  potage:  {name:'ひだまりポタージュ',need:{carrot:2},price:125,effect:'step'},
  bread:   {name:'麦のまるパン',need:{wheat:2},price:155,effect:'tide'},
  salad:   {name:'朝つゆサラダ',need:{tomato:1,carrot:1},price:175,effect:'hush'},
  tea:     {name:'森のミントティー',need:{mint:2},price:205,effect:'hush'},
  soup:    {name:'金色コーンスープ',need:{corn:2},price:245,effect:'tide'},
  stew:    {name:'白かぶのシチュー',need:{turnip:1,carrot:1,wheat:1},price:290,effect:'step'},
  jam:     {name:'いちごジャム',need:{berry:2},price:350,effect:'hush'},
  pie:     {name:'三日月パイ',need:{pumpkin:1,wheat:2},price:380,effect:'tide'},
  pizza:   {name:'きのこのピザ',need:{kinoko:1,tomato:1,wheat:1},price:450,effect:'step'},
  grill:   {name:'あじの香草焼き',need:{fish_aji:1,mint:1},price:360,effect:'hush'},
  tomatoStew:{name:'さばのトマト煮',need:{fish_saba:1,tomato:2},price:490,effect:'tide'},
  fritter: {name:'川魚のフリット',need:{fish_funa:1,corn:1,wheat:1},price:410,effect:'step'},
  cider:   {name:'りんごのソーダ',need:{fruit_ringo:1,mint:1},price:310,effect:'tide'},
  tart:    {name:'ももの花タルト',need:{fruit_momo:1,berry:1,wheat:1},price:520,effect:'step'},
  jelly:   {name:'夕焼けゼリー',need:{fruit_mikan:1,berry:1},price:385,effect:'hush'},
  crepe:   {name:'バナナクレープ',need:{fruit_banana:1,wheat:1},price:510,effect:'tide'},
  curry:   {name:'南の島のカレー',need:{fruit_coconut:1,carrot:1,pumpkin:1},price:880,effect:'step'},
  sundae:  {name:'虹色パフェ',need:{fruit_pine:1,fruit_mango:1,mint:1},price:1650,effect:'hush'},
};
export const favorites={mochi:'potage',ponta:'bread',himari:'salad',gon:'soup',yuki:'tea',miso:'grill',sora:'jam',kuma:'pie'};
export const prizes={
  basket:{name:'麦のピクニックかご',icon:'bag'},
  teapot:{name:'青磁のティーセット',icon:'table'},
  globe:{name:'うみいろ地球儀',icon:'boat'},
  beacon:{name:'星あかりの灯台',icon:'star'},
};
export const stops=[
  ['beach','潮騒の浜',-5,16,'shell','砂の下で、貝が潮の引くのを待っていた。耳をすますと、小さな波の音。'],
  ['well','丘の古井戸',-9,-12,'watering','井戸に向かって名前を呼んだ。少し照れた声が、ひと呼吸遅れて帰ってきた。'],
  ['woods','木もれ日の森',-36,-10,'leaf','松ぼっくりが一列に並んでる。誰かが通った道しるべかな。'],
  ['pond','西の池',-28,7,'fish','向こう岸から水の輪がやってきた。足もとで、もう一つの輪と出会った。'],
  ['ridge','風見の丘',-5,-36,'sun','家も広場も、おもちゃみたい。屋根の色で、みんなの家がわかる。'],
  ['falls','虹の滝',20,-37,'rain','しぶきの中に、ほんの一瞬だけ、手のひらに乗るくらいの虹がかかった。'],
  ['orchard','果樹園',33,0,'fruit','葉っぱの影に、ひとつだけ鳥のくちばしの跡。いちばん甘い実を知ってるんだ。'],
  ['garden','花の小道',39,9,'flower','白い花の上で白い蝶が羽を閉じた。花びらが一枚、増えたみたい。'],
  ['port','出航の岬',29,15,'boat','ロープのこすれる音がした。船の先の水平線に、緑の点が見える。'],
  ['isle','ヤシの入り江',-8,212,'star','流れ着いた小瓶の中には、村で折ったはずの紙の星。おかえり。'],
].map(([id,name,x,z,icon,note])=>({id,name,x,z,icon,note,island:id==='isle'}));
export const chapters=[
  ['土を起こそう','モカ','噴水の西に畑が残っていました。何か植えてみませんか？ にんじんの種なら、いくらでもどうぞ。','畑に種をまく','sown',1,250,'farm'],
  ['最初の味見','もち','芽が出た！ ねえ、にんじん２本で、あったかいスープを作ろうよ。','料理を作る','cooked',1,400,'farm','basket'],
  ['旅のしるし','ぽんた','昔は村じゅうの灯りを集めて、お祭りをしたんだって。星の標を探してみよう。','星の標をともす','stamps',3,600,'trail'],
  ['水辺と木陰','ひまり','博物館に招待状を置いたよ。展示のお隣に、絵を描かせてもらうの！','博物館に違う種類を寄贈','museum',3,800,'museum'],
  ['ひと口の勇気','ごん','できたてを届けに行こうぜ。近くでポケットを開いて、料理を渡すんだ！','住民に料理を贈る','gifts',2,1000,'friends','teapot'],
  ['潮風に乗せて','みそ','海の向こうに、まだ明かりが足りないみたい。東の桟橋から船に乗ってね。','島の標をともす','isle',1,1200,'isle','globe'],
  ['長い食卓','ゆき','お皿は何枚でもあるわ。甘いものと塩気のあるもの、両方あったらいいわね。','違う料理を作る','recipes',8,1600,'kitchen'],
  ['星あかり祭','モカ','最後の灯りを持ち帰ったら、みんなで噴水を囲みましょう。空に花を咲かせますよ！','すべての標をともす','stamps',stops.length,3000,'trail','beacon'],
].map(([name,who,line,task,key,goal,coins,link,prize])=>({name,who,line,task,key,goal,coins,link,prize}));

export function freshHarvest(){
  return {plots:Array(6).fill(null),chapter:0,stamps:{},made:{},orders:{},meal:null};
}
export function progress(S,key){
  const h=S.harvest;
  if(key==='museum') return Object.keys(S.museum).length;
  if(key==='isle') return Number(!!h.stamps.isle);
  if(key==='stamps') return Object.keys(h.stamps).length;
  if(key==='recipes') return Object.keys(h.made).length;
  return S.stats[key]||0;
}
export function report(S){
  const h=S.harvest,c=chapters[h.chapter];
  if(!c||progress(S,c.key)<c.goal) return;
  h.chapter++;
  S.money+=c.coins;
  if(c.prize) S.furniture[c.prize]=(S.furniture[c.prize]||0)+1;
  return c;
}
export function sow(S,id,now,season,rain){
  const c=crops[id],i=S.harvest.plots.indexOf(null);
  if(!c||i<0||S.money<c.cost) return false;
  S.money-=c.cost;
  const duration=c.seconds*1000*(season===c.season?0.75:1);
  S.harvest.plots[i]={id,start:now,end:now+duration*(rain?0.65:1),wet:rain};
  return true;
}
export function water(S,now){
  let count=0;
  for(const p of S.harvest.plots){
    if(!p||p.wet||p.end<=now) continue;
    p.end=now+(p.end-now)*0.65;
    p.wet=true; count++;
  }
  return count;
}
export function gather(S,now){
  const result={};
  S.harvest.plots.forEach((p,i)=>{
    if(!p||p.end>now) return;
    const n=p.wet?3:2;
    result[p.id]=(result[p.id]||0)+n;
    S.bag[p.id]=(S.bag[p.id]||0)+n;
    S.harvest.plots[i]=null;
  });
  return result;
}
export function canCook(S,id){
  return !!recipes[id]&&Object.entries(recipes[id].need).every(([k,n])=>S.bag[k]>=n);
}
export function cook(S,id){
  if(!canCook(S,id)) return false;
  for(const [k,n] of Object.entries(recipes[id].need)){
    S.bag[k]-=n;
    if(!S.bag[k]) delete S.bag[k];
  }
  S.bag[id]=(S.bag[id]||0)+1;
  const made=S.harvest.made;
  made[id]=(made[id]||0)+1;
  return true;
}
export function dayNumber(day){
  const [y,m,d]=day.split('-').map(Number);
  return Date.UTC(y,m-1,d)/86400000;
}
// 毎日、畑だけで作れる２品と村・島の食材を使う１品。達成記録は注文枠ごとに保持。
export function menu(day){
  const n=dayNumber(day),ids=Object.keys(recipes);
  return [ids[n%8],ids[(n+3)%8],ids[8+n%(ids.length-8)]];
}
export function deliver(S,id,day){
  const slot=menu(day).indexOf(id);
  if(slot<0||!S.bag[id]||S.harvest.orders[slot]===day) return 0;
  S.harvest.orders[slot]=day;
  if(--S.bag[id]===0) delete S.bag[id];
  const coins=recipes[id].price*2+200;
  S.money+=coins;
  return coins;
}

// 新旧の誕生日表記（全角数字、月日、かな、スラッシュ等）を手紙用の月-日に揃える。
export function birthdayKey(input){
  const m=String(input).normalize('NFKC').trim().match(/^(\d{1,2})(?:月|がつ|[-/.])(\d{1,2})(?:日|にち)?$/);
  if(!m) return '';
  const month=Number(m[1]),d=Number(m[2]);
  if(month<1||month>12||d<1||d>new Date(2000,month,0).getDate()) return '';
  return month+'-'+d;
}
