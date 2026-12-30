import {objects,folks,area,canStand} from './world.js';

export const KEY='kazemachi_post_1';
export const items={};
function add(list,type){
 for(const [id,name,value,hint] of list)items[id]={name,value,hint,type};
}
add([
 ['apple','赤りんご',24,'港の丸い木'],['orange','みかん',30,'丘の果樹'],
 ['wood','木材',15,'実のない木'],['stone','石ころ',19,'灰色の岩'],
 ['mint','野生ミント',26,'薄紫の花'],['shell','桜貝',35,'波打ち際'],
 ['mushroom','森きのこ',42,'森の赤いかさ'],['crystal','星水晶',60,'岬の紫の結晶']
],'野山');
export const seeds={carrot:['にんじん',25,24],wheat:['小麦',35,27],berry:['木いちご',45,48],squash:['かぼちゃ',70,73]};
add(Object.entries(seeds).map(([k,[name,,v]])=>[k,name,v,'畑で育てる']),'畑');
export const species={
 fish:[
  ['メダカ','アジ','サクラダイ','月のマンボウ'],
  ['コイ','ヤマメ','夕焼け金魚','錦の竜魚'],
  ['ニジマス','イワナ','森の古代魚','夜光うなぎ'],
  ['カサゴ','トビウオ','シーラカンス','星くじら'],
 ],
 bug:[
  ['ハナアブ','モンキチョウ','ナナホシ','青いアゲハ'],
  ['ミツバチ','マダラチョウ','コガネムシ','虹のタマムシ'],
  ['オオカマキリ','クワガタ','カブトムシ','森のホタル'],
  ['シオカラトンボ','白い蛾','ハナカマキリ','星のモルフォ'],
 ],
 dig:[
  ['陶器のかけら','古い切手','琥珀','船長の銀貨'],
  ['木のボタン','風車の歯車','花の化石','金のひづめ'],
  ['土の鈴','黒い矢じり','三葉虫','翡翠の小鳥'],
  ['海のガラス','白い珊瑚','アンモナイト','流れ星のかけら'],
 ]
};
export const category={fish:'さかな',bug:'虫',dig:'宝物'};
for(const [key,zones] of Object.entries(species)){
 zones.forEach((list,i)=>add(list.map((name,j)=>[key+i+j,name,[37,68,110,215][j],['港','丘','森','岬'][i]+['・よく出会う','・ときどき','・大成功がねらい目','・夜に多い'][j]]),category[key]));
}
// A recipe remains portable once unlocked. First crafts and growing a crop
// register in the journal even if the result was used immediately.
export const recipes={
 tea:['りんご紅茶',0,88,{apple:1,mint:1}],
 jam:['夕焼けジャム',0,119,{apple:1,orange:1}],
 bread:['丸パン',0,94,{wheat:2}],
 salad:['畑のサラダ',0,129,{carrot:1,mint:1,apple:1}],
 pie:['りんごパイ',2,147,{apple:2,wheat:1}],
 soup:['きのこスープ',3,168,{mushroom:1,carrot:1,mint:1}],
 grill:['魚の香草焼き',3,166,{'#fish':1,mint:1}],
 cake:['森のケーキ',5,276,{wheat:2,berry:2}],
 pot:['金色シチュー',5,311,{squash:1,mushroom:2,carrot:1}],
 startea:['星空ソーダ',7,295,{crystal:1,berry:1,orange:1}],
 feast:['虹色タルト',10,505,{startea:1,apple:1,orange:1,berry:1,wheat:1}],
 plank:['橋板',0,73,{wood:3}],
 ink:['森のインク',3,143,{mushroom:1,mint:2}],
 gear:['風車の部品',3,211,{plank:1,stone:2}],
 paper:['花びら便箋',3,134,{wood:1,mint:1,'#bug':1}],
 chime:['貝の風鈴',5,231,{shell:3,wood:2}],
 lens:['星のレンズ',7,358,{crystal:3,shell:1}],
 compass:['星の方位磁針',8,545,{crystal:1,gear:1,'#dig':1}],
 beacon:['夜明けのランプ',9,789,{lens:1,gear:1,ink:1}],
 bouquet:['森の花束',10,370,{berry:1,mint:2,paper:1}],
};
for(const [key,[name,,price]] of Object.entries(recipes))add([[key,name,price,'手作りで完成']],Object.keys(recipes).indexOf(key)<11?'料理':'工作');
export const story=[
 ['fennec','コルクにあいさつ','待っていたよ、新しい郵便屋さん！　嵐で北の橋が落ちてから、島のみんなに手紙が届かないんだ。まずは商店のサバに、港のりんごを届けてくれる？',{},40,'配達かばんを受け取った'],
 ['cat','サバにりんごを届ける','ひと口かじったら、ちょっと元気になった。橋の修理、ぼくも手伝うよ。丘のポッケが材料を探してるんだ。',{apple:1},55,'東の丘へ出発しよう'],
 ['bear','橋の材料を集める','丸太を支える石はここに。板はこう渡して……よし、港から北へ渡れるよ！　向こう岸のシロップに、あたたかいお茶をお願い。',{plank:1,stone:2},100,'こだま橋が開通'],
 ['rabbit','森へ、温かいお茶を','島から久しぶりのお客さん！　ほっとしたら、手が動くようになった。モリオと風車を直すよ。',{tea:1},100,'森のレシピが使えるよ'],
 ['panda','止まった風車','羽根が回ると、海の向こうまで笛の音が届くんだ。岬のなかまに、ぼくらの無事が伝わりますように。',{gear:1},165,'丘の風車が動き出した'],
 ['bird','空から見た岬','灰色の煙が三つ。あれは「元気だよ」っていう、岬の合図！　蝶の羽の色で、返事の便箋を作ろう。',{'#bug':1},110,'岬からの返事が届いた'],
 ['fennec','手紙が渡る橋','みんなが持ってきた木に、最後の板を打ちつけて。今度は手紙を持って、ちゃんと会いに行ける！',{paper:1,plank:1},210,'森と岬を結ぶ星渡り橋が開通'],
 ['otter','岬へ届ける焼き魚','ありがとう。ずっと灯台の番をしていて、お腹ぺこぺこだったんだ。この海には、まだ沈んだ宝物があるんだよ。',{grill:1},180,'工房に新しい設計図が届いた'],
 ['koala','砂の下の記憶','ひとつはずっと前の航海のもの。もうひとつは、灯台守だった祖父の忘れ物だ。ありがとう、会えた気がした。',{'#dig':2},240,'灯りのレシピを覚えた'],
 ['bear','ふたつの岸から','風の道も潮の道も、これでひとつの輪になった。海が荒れた日も、好きな道で帰っておいで。',{plank:2,stone:2},270,'朝焼け橋が開通'],
 ['koala','灯りよ、海を越えて','これが岬の光！　祖父の手紙にあったとおり、波が金色だよ。港からも見えるかな。',{beacon:1},480,'星砂の灯台が点灯'],
 ['cat','お祝いの食卓','いつもの材料でも、みんなで食べると味が違うね。今度はぼくから、森のふたりに差し入れだ！',{bread:1,jam:1},250,'お祝いの支度が始まった'],
 ['rabbit','甘いものを半分こ','モリオが黙って半分残してくれた。いつだって先に全部食べちゃうのに。ふふっ。',{cake:1},310,'森からお礼の便り'],
 ['panda','風が歌う窓辺','風車の音に、高い音が重なってる。岬の貝は、遠い海のことを歌っているのかな。',{chime:1},340,'港へ風の音を送った'],
 ['bird','風を読む練習','針は北を向くけれど、わたしはどっちに行ってもいいんだ。そう思うと、飛ぶのが楽しみ！',{compass:1},590,'リリが空の配達員になった'],
 ['otter','あの夜の星図','コップの底に光る星。あの夜、岬で見たみたいにきれいだ。ルウにも一杯、いいかな。',{startea:2},630,'岬に乾杯'],
 ['bear','かぼちゃの大鍋','みんなの分まで作ったの？　じゃあ、とびきり大きいテーブルを用意しなくちゃ。',{pot:1,bouquet:1},760,'祝祭のテーブルが完成'],
 ['fennec','最後の宛先','最後の手紙は、ぼくからきみに。宛先は「みんなをつないだ郵便屋さんへ」。これからも一緒に、島の明日を届けよう。',{feast:1},1000,'四つの島の郵便屋さん・星空の制服を獲得'],
];
export const favors={
 fennec:'君の初めての消印、ぼくの宝物箱にしまってあるよ。',cat:'店の奥、窓ぎわの席はきみ専用にしとくからね。',
 bear:'いつか大きな畑を借りたら、半分ずつ好きなものを育てよう。',bird:'空から一番見つけやすいのはね、きみの帽子なんだよ。',
 rabbit:'郵便屋さんの足音なら、目をつぶってもわかるよ。',panda:'風車を直すとき、ぼくが一番頼りにするのはきみだよ。',
 otter:'ずっとひとりで見ていた夕暮れを、今度は一緒に。',koala:'星に名前をつけたんだ。どれがきみの星か、今度教えるね。'
};
export const upgrades={
 boots:['風のくつ',380,'歩く速さが25%アップ'],net:['達人の網',360,'虫捕りの制限時間が延びる'],
 rod:['白波の釣り竿',420,'魚を釣れる範囲が広がる'],spade:['銀のシャベル',490,'発掘で掘れる回数が増える'],
 basket:['大きなかご',755,'木材と果物の収穫が1つ増える'],water:['銅のじょうろ',555,'畑の作物が倍の速さで育つ'],
};
export const outfits=['海風ブルー','木の実レッド','若葉グリーン','藤の花','星降る夜'];
export const projects={
 bench:['ピクニックベンチ',{plank:2,stone:1},'港の西の海辺'],
 arch:['花のアーチ',{paper:2,wood:3,mint:3},'丘の入口'],
 camp:['森のキャンプ場',{plank:2,chime:1,stone:3},'森の東の空き地'],
 planet:['天体望遠鏡',{lens:1,compass:1},'岬の南の海辺'],
};
export function fresh(){
 return {version:1,x:0,z:1.1,day:1,time:540,level:0,coins:120,style:0,sound:false,
  bag:{},used:{},plots:{},friends:{},talk:{},gifts:{},seen:{},gear:{},built:{},stamps:{},donated:{},lostCount:0,orders:0,orderIndex:0,best:0,boost:0,record:{},stats:{caught:0,harvest:0,crafted:0}};
}
export function restore(raw){
 const s=JSON.parse(raw);
 if(!s||s.version!==1||!Number.isInteger(s.level)||s.level<0||s.level>story.length||!s.bag||!s.used)throw Error('save');
 const saved={...fresh(),...s};
 if(!Number.isFinite(s.x)||!Number.isFinite(s.z)||!canStand(s.x,s.z,s.level)){saved.x=0;saved.z=1.1}
 return saved;
}
export const qty=(s,k)=>s.bag[k]||0;
export const title=k=>items[k]?.name??(category[k.slice(1)]+'（種類自由）');
export const matching=(s,k)=>k.startsWith('#')?
 Object.keys(s.bag).filter(id=>id.startsWith(k.slice(1))&&qty(s,id)).sort((a,b)=>items[a].value-items[b].value):[k];
export const count=(s,k)=>matching(s,k).reduce((n,id)=>n+qty(s,id),0);
export const missing=(s,need)=>Object.keys(need).find(k=>count(s,k)<need[k]);
export function give(s,k,n=1){
 s.bag[k]=qty(s,k)+n;s.seen[k]=(s.seen[k]||0)+n;
}
export function spend(s,need){
 if(missing(s,need))return false;
 for(const [key,n] of Object.entries(need)){
  let left=n;
  for(const k of matching(s,key)){
   const take=Math.min(qty(s,k),left);
   s.bag[k]-=take;left-=take;
   if(!left)break;
  }
 }
 return true;
}
export function craft(s,k){
 const rec=recipes[k];
 if(!rec||s.level<rec[1]||!spend(s,rec[3]))return false;
 give(s,k);s.stats.crafted++;return true;
}
export function deliver(s,id){
 const step=story[s.level];
 if(!step||id!==step[0]||!spend(s,step[3]))return false;
 s.coins+=step[4];s.level++;
 s.friends[id]=(s.friends[id]||0)+2;
 if(s.level===story.length)s.style=4;
 return true;
}
export function order(s){
 const goods=['shell','orange','carrot','tea','salad','pie','ink','bread','mushroom','grill','jam','berry','crystal','startea','cake','soup','chime','pot','compass'];
 const list=goods.filter(k=>k==='mushroom'?s.level>=3:k==='crystal'?s.level>=7:s.level>=(recipes[k]?.[1]||0));
 const i=s.orderIndex,k=list[i%list.length];
 const who=Object.keys(folks)[(i*3+1)%(s.level>=7?8:s.level>=3?6:4)];
 const num=recipes[k]?1:2;
 return {who,need:{[k]:num},reward:Math.ceil(items[k].value*num*1.6)+30};
}
export function collect(s,o,now){
 if(o.kind!=='gather'||s.used[o.key]>now)return 0;
 const n=o.id==='wood'?3:o.id==='stone'||o.id==='mint'||o.id==='apple'||o.id==='orange'?2:1;
 const amount=n+(s.gear.basket&&['apple','wood','orange'].includes(o.id)?1:0);
 give(s,o.id,amount);
 s.used[o.key]=now+(o.id==='wood'?27000:42000);
 return amount;
}
export function plant(s,o,k,now){
 if(!seeds[k]||s.plots[o.key])return false;
 const span=seeds[k][1]*(s.gear.water?500:1000)*(rainy(s)?.6:1);
 s.plots[o.key]={id:k,end:now+span,span};return true;
}
export function harvest(s,o,now){
 const crop=s.plots[o.key];
 if(!crop||crop.end>now)return false;
 give(s,crop.id,3);delete s.plots[o.key];s.stats.harvest++;return crop.id;
}
export function reward(s,o,perfect,r=Math.random()){
 const kind=o.kind==='dock'?'fish':o.kind;
 const n=r+(perfect?.095:0)+(rainy(s)&&kind==='fish'?.055:0)+(s.time>=1080||s.time<360?.075:0);
 const rarity=n>=.975?3:n>=.805?2:n>=.47?1:0;
 const id=kind+area(o.x,o.z)+rarity;
 give(s,id);s.stats.caught++;
 if(kind!=='fish')s.used[o.key]=Date.now()+26000;
 return id;
}
export function rest(s){
 s.time=480;s.day++;s.used={};
 for(const crop of Object.values(s.plots))crop.end=0;
}
export function advance(s,seconds){
 s.time+=seconds*1.4;
 if(s.time>=1440){s.time-=1440;s.day++}
}
export const stamps=[
 ['一番切手','初めての配達',s=>s.level>=2,70],
 ['緑の手','作物を5回収穫',s=>s.stats.harvest>=5,150],
 ['海・空・大地','釣りと虫捕りと発掘で各1種',s=>Object.keys(category).every(k=>Object.keys(s.seen).some(id=>id.startsWith(k))),180],
 ['手作り名人','手作りを15回',s=>s.stats.crafted>=15,250],
 ['島の日常','おつかいを10回',s=>s.orders>=10,380],
 ['小さな博物館','標本館に12種類を登録',s=>Object.keys(s.donated).length>=12,450],
 ['島の建築家','4つの名所を完成',s=>Object.keys(s.built).length===4,750],
 ['風より速く','速達を90秒以内に完走',s=>s.best&&s.best<=90,555],
 ['八つの便り','全員となかよし度6以上',s=>Object.keys(folks).every(id=>s.friends[id]>=6),1250],
 ['名探偵','宛名のない手紙を全8通届ける',s=>s.lostCount===8,800],
 ['島の図鑑','全種類を発見',s=>Object.keys(items).every(id=>s.seen[id]),3000],
];
export const placesFor=(s,k)=>objects.filter(o=>(area(o.x,o.z)<(s.level>=7?4:s.level>=3?3:2))&&
 (k==='#fish'?o.kind==='dock':seeds[k]?o.id==='plot':o.id===k.replace('#','')));

// Unaddressed letters reward paying attention to the island and its residents.
// Each pair becomes available when its recipients' island can be reached.
export const lost=[
 ['bear','種をまく大きな手へ。あのとき土の上で半分こした、りんごのお菓子の作り方を送ります。','この字、ばあちゃんだ！　うちの畑の横で、よくパイを焼いてくれたんだ。'],
 ['cat','港のお店で、いつも私の分の貝を取っておいてくれる、ひげの立派な店番さんへ。','仕入れ先の船長からだ。次の船に、珍しい貝を積んでくれるって！'],
 ['bird','海を渡る練習、見ていたよ。翼のちいさなあなたに、ミントの葉を一枚同封します。','あの子も飛べたんだね。わたし、来年はもっと遠くまで行ってくる！'],
 ['fennec','切手を逆さに貼っておきました。意味がわかるのは、きっと郵便局のきみだけ。','会いたい、だって。ぼくの最初の配達先からだよ。返事を書かなくちゃ。'],
 ['panda','木を削るのが得意な森の職人さんへ。直してくれた羽根、ずっと回り続けています。','あの風車、僕と父さんで組み立てたんだ。次はもっと長持ちさせよう。'],
 ['rabbit','長い耳が目印の森の友へ。そちらにも届くように、海の音を小瓶に詰めました。','波の音だ。ほら、この奥にほんの少しだけ、船の汽笛も聞こえるよ。'],
 ['koala','星砂の岬で空を見上げる、丸い耳のあなたへ。新しい星に、名前をつけませんか。','二つ並んだ星を見つけたんだ。あの人と僕の名前をつけようかな。'],
 ['otter','海の色を覚えているきみへ。渡り鳥たちは、今年も無事に南へ着きました。','よかった！　あの日、ちいさな一羽が遅れていて、ずっと気になっていたんだ。'],
];
export const mystery=s=>s.level>=[0,0,0,0,3,3,7,7][s.lostCount]?lost[s.lostCount]:null;
export const rainy=s=>s.day%4===3;
