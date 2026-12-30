import * as THREE from 'three';
import { setAnisotropy, groundTexture, woodTexture, roofTexture, stuccoTexture,
  barkTexture, leafTexture, fabricTexture, stoneTexture, wallpaperTexture, floorTexture,
  signTexture, doorTexture, softCircleTexture, cloudTexture, grassBladeTexture,
  PostFX, createParticles, iconSvg, itemIconSvg } from './gfx.js';
import {setupPairs} from './pairs.js';
import {birthdayKey,farm,crops,recipes,effects,prizes,stops,chapters,favorites,freshHarvest,progress,
  report,sow,water,gather,cook,deliver,dayNumber} from './harvest.js';
import {journal,timeLeft} from './journal.js';
import {buildHarvestScene,makePrize} from './harvest-scene.js';
import { VoiceEngine } from './voice.js';

/* ============================================================
   とびだせ どうぶつたちの森
   オリジナル3Dライフシム（非商用）。three.js r185 (MIT)。
   設計: docs/research.md / docs/design.md
   ============================================================ */
const $ = s => document.querySelector(s);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp = (a,b,t)=>a+(b-a)*t;
const rand = (a=1,b)=> b===undefined ? Math.random()*a : a+Math.random()*(b-a);
const randi = (a,b)=>Math.floor(rand(a,b+1));
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const dist2d = (a,b)=>Math.hypot(a.x-b.x, a.z-b.z);
const TAU = Math.PI*2;
function angLerp(a,b,t){ let d=(b-a)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return a+d*t; }
const params = new URLSearchParams(location.search);

/* ---------- アイテム定義 ---------- */
const ITEMS = {
  // さかな
  fish_aji:{name:'あじ',icon:'🐟',price:120,kind:'fish'},
  fish_tai:{name:'たい',icon:'🐠',price:420,kind:'fish'},
  fish_saba:{name:'さば',icon:'🐟',price:180,kind:'fish'},
  fish_funa:{name:'ふな',icon:'🐟',price:90,kind:'fish'},
  fish_koi:{name:'にしきごい',icon:'🎏',price:900,kind:'fish'},
  fish_ika:{name:'いか',icon:'🦑',price:350,kind:'fish'},
  fish_unagi:{name:'うなぎ',icon:'🐍',price:650,kind:'fish'},
  fish_hoshi:{name:'ほしざかな',icon:'⭐',price:1500,kind:'fish'},
  // むし
  bug_chou:{name:'もんしろちょう',icon:'🦋',price:140,kind:'bug'},
  bug_ageha:{name:'あげはちょう',icon:'🦋',price:320,kind:'bug'},
  bug_tento:{name:'てんとうむし',icon:'🐞',price:160,kind:'bug'},
  bug_kabuto:{name:'かぶとむし',icon:'🪲',price:700,kind:'bug'},
  bug_hotaru:{name:'ほたる',icon:'✨',price:450,kind:'bug'},
  bug_tonbo:{name:'あかとんぼ',icon:'🪰',price:200,kind:'bug'},
  // 収集
  fruit_mikan:{name:'みかん',icon:'🍊',price:100,kind:'fruit'},
  fruit_ringo:{name:'りんご',icon:'🍎',price:100,kind:'fruit'},
  fruit_momo:{name:'もも',icon:'🍑',price:140,kind:'fruit'},
  fossil:{name:'かせき',icon:'🦴',price:800,kind:'fossil'},
  shell:{name:'きれいなかいがら',icon:'🐚',price:80,kind:'shell'},
  flower:{name:'のはな',icon:'🌼',price:60,kind:'flower'},
  kinoko:{name:'きのこ',icon:'🍄',price:110,kind:'food'},
  wood:{name:'きのえだ',icon:'🪵',price:90,kind:'material'},
  moneybag:{name:'おかねぶくろ',icon:'💰',price:500,kind:'treasure'},
  seed:{name:'はなのたね',icon:'🌱',price:60,kind:'seed'},
  sapling:{name:'きのなえ',icon:'🌿',price:300,kind:'seed'},
  // フェーズ2: 魚24種・虫24種・化石8種・南国果物（出現条件は SPECIES）
  fish_iwashi:{name:'いわし',price:90,kind:'fish'}, fish_sanma:{name:'さんま',price:220,kind:'fish'},
  fish_buri:{name:'ぶり',price:780,kind:'fish'}, fish_suzuki:{name:'すずき',price:520,kind:'fish'},
  fish_hirame:{name:'ひらめ',price:640,kind:'fish'}, fish_karei:{name:'かれい',price:380,kind:'fish'},
  fish_anago:{name:'あなご',price:460,kind:'fish'}, fish_tako:{name:'たこ',price:560,kind:'fish'},
  fish_kurage:{name:'くらげ',price:300,kind:'fish'}, fish_fugu:{name:'ふぐ',price:720,kind:'fish'},
  fish_dojou:{name:'どじょう',price:140,kind:'fish'}, fish_namazu:{name:'なまず',price:580,kind:'fish'},
  fish_wakasagi:{name:'わかさぎ',price:160,kind:'fish'}, fish_ayu:{name:'あゆ',price:440,kind:'fish'},
  fish_maguro:{name:'まぐろ',price:2400,kind:'fish'}, fish_ei:{name:'えい',price:1100,kind:'fish'},
  bug_kuwagata:{name:'くわがた',price:820,kind:'bug'}, bug_semi:{name:'せみ',price:260,kind:'bug'},
  bug_koorogi:{name:'こおろぎ',price:180,kind:'bug'}, bug_batta:{name:'ばった',price:150,kind:'bug'},
  bug_kamakiri:{name:'かまきり',price:430,kind:'bug'}, bug_mitsubachi:{name:'みつばち',price:340,kind:'bug'},
  bug_katatsumuri:{name:'かたつむり',price:200,kind:'bug'}, bug_dangomushi:{name:'だんごむし',price:120,kind:'bug'},
  bug_aosuji:{name:'あおすじあげは',price:380,kind:'bug'}, bug_kichou:{name:'きちょう',price:240,kind:'bug'},
  bug_shijimi:{name:'べにしじみ',price:210,kind:'bug'}, bug_kuroageha:{name:'くろあげは',price:520,kind:'bug'},
  bug_oniyanma:{name:'おにやんま',price:900,kind:'bug'}, bug_shiokara:{name:'しおからとんぼ',price:280,kind:'bug'},
  bug_gen:{name:'げんごろう',price:610,kind:'bug'}, bug_minomushi:{name:'みのむし',price:330,kind:'bug'},
  bug_kabutomushi2:{name:'のこぎりくわがた',price:980,kind:'bug'}, bug_kaeru:{name:'あまがえる',price:260,kind:'bug'},
  fossil_amber:{name:'こはく',price:1200,kind:'fossil'}, fossil_shell:{name:'アンモナイト',price:1500,kind:'fossil'},
  fossil_leaf:{name:'はっぱのかせき',price:900,kind:'fossil'}, fossil_tooth:{name:'きょうりゅうの歯',price:1800,kind:'fossil'},
  fossil_egg:{name:'かせきのたまご',price:1600,kind:'fossil'}, fossil_trilobite:{name:'さんようちゅう',price:1400,kind:'fossil'},
  fossil_bone2:{name:'おおきなほね',price:1100,kind:'fossil'},
  fruit_banana:{name:'バナナ',price:220,kind:'fruit'}, fruit_mango:{name:'マンゴー',price:420,kind:'fruit'},
  fruit_coconut:{name:'ココナッツ',price:300,kind:'fruit'}, fruit_pine:{name:'パイナップル',price:520,kind:'fruit'},
  island_coin:{name:'なんごくコイン',price:0,kind:'treasure'},
};
for(const [id,c] of Object.entries(crops)) ITEMS[id]={...c,kind:'crop'};
for(const [id,c] of Object.entries(recipes)) ITEMS[id]={...c,kind:'dish'};
/* 出現条件: months=月(1-12,空=通年) hours=[開始,終了] place=sea/river/pond/island/any
   w=重み rain=雨で増える habitat=虫の居場所 color=虫の色 */
const SPECIES={
  fish_aji:{place:'sea',w:30},fish_saba:{place:'sea',w:24},fish_tai:{place:'sea',w:16},
  fish_ika:{place:'sea',hours:[17,5],w:18},fish_hoshi:{place:'sea',hours:[19,4],w:3},
  fish_iwashi:{place:'sea',w:30},fish_sanma:{place:'sea',months:[9,10,11],w:22},
  fish_buri:{place:'sea',months:[12,1,2],w:10},fish_suzuki:{place:'sea',w:12,rain:1.6},
  fish_hirame:{place:'sea',w:9},fish_karei:{place:'sea',months:[11,12,1,2,3],w:12},
  fish_anago:{place:'sea',hours:[18,5],w:12},fish_tako:{place:'sea',months:[6,7,8],w:10},
  fish_kurage:{place:'sea',months:[7,8,9],w:14},fish_fugu:{place:'sea',months:[12,1,2],w:7},
  fish_maguro:{place:'sea',w:3},fish_ei:{place:'sea',months:[5,6,7,8],w:5},
  fish_funa:{place:'river',w:30},fish_koi:{place:'pond',w:9},fish_unagi:{place:'river',hours:[18,5],w:16,rain:1.5},
  fish_dojou:{place:'pond',w:22},fish_namazu:{place:'river',hours:[19,4],w:9,rain:1.8},
  fish_wakasagi:{place:'pond',months:[12,1,2],w:20},fish_ayu:{place:'river',months:[6,7,8],w:14},
  bug_chou:{habitat:'flower',hours:[7,17],w:26,color:0xffffff},bug_ageha:{habitat:'flower',hours:[8,17],w:16,color:0x3a6fd8},
  bug_tento:{habitat:'flower',hours:[7,18],w:18,color:0xe5453c},bug_kabuto:{habitat:'forest',hours:[18,5],months:[6,7,8],w:12,color:0x5c4230},
  bug_hotaru:{habitat:'pond',hours:[19,3],months:[6,7],w:18,color:0xfff2a8},bug_tonbo:{habitat:'pond',hours:[9,18],months:[8,9,10],w:16,color:0xe56b6f},
  bug_kuwagata:{habitat:'forest',hours:[18,5],months:[6,7,8],w:10,color:0x3a2e26},
  bug_semi:{habitat:'forest',hours:[8,17],months:[7,8],w:22,color:0x8a9a5b},
  bug_koorogi:{habitat:'grass',hours:[17,23],months:[9,10,11],w:18,color:0x6e5638},
  bug_batta:{habitat:'grass',hours:[8,17],months:[5,6,7,8,9,10],w:20,color:0x7ab648},
  bug_kamakiri:{habitat:'grass',hours:[8,17],months:[8,9,10],w:11,color:0x5da85f},
  bug_mitsubachi:{habitat:'flower',hours:[8,16],w:15,color:0xffd166},
  bug_katatsumuri:{habitat:'grass',w:14,rain:3,color:0xc9a86a},
  bug_dangomushi:{habitat:'forest',w:16,color:0x8a8f96},
  bug_aosuji:{habitat:'flower',hours:[8,16],months:[5,6,7,8],w:12,color:0x4fb3d9},
  bug_kichou:{habitat:'flower',hours:[8,17],w:16,color:0xf6e27a},
  bug_shijimi:{habitat:'flower',hours:[9,17],w:15,color:0xf28c4a},
  bug_kuroageha:{habitat:'flower',hours:[8,17],months:[5,6,7,8,9],w:8,color:0x33302e},
  bug_oniyanma:{habitat:'pond',hours:[9,17],months:[7,8],w:6,color:0x3a6a4a},
  bug_shiokara:{habitat:'pond',hours:[9,17],months:[6,7,8,9],w:14,color:0x7ec8e3},
  bug_gen:{habitat:'pond',hours:[18,5],w:9,color:0x4a5a3a},
  bug_minomushi:{habitat:'forest',months:[11,12,1,2],w:13,color:0xa9743f},
  bug_kabutomushi2:{habitat:'forest',hours:[18,5],months:[7,8],w:7,color:0x6e3a26},
  bug_kaeru:{habitat:'pond',w:13,rain:2.6,color:0x6fc463},
};
// 水域ごとの新しい出会い。南の島には通年で出る固有種もいる。
const discoveries={
  fish_medaka:['めだか',120,{place:'pond',w:22,hours:[6,18]}],
  fish_kingyo:['らんちゅう',860,{place:'pond',w:5}],
  fish_kawaebi:['かわえび',240,{place:'river',w:14,hours:[16,6]}],
  fish_yamame:['やまめ',570,{place:'river',w:9,months:[3,4,5,9,10,11]}],
  fish_ito:['いとう',2200,{place:'river',w:4,months:[12,1,2],hours:[16,9]}],
  fish_sango:['サンゴハゼ',490,{place:'island',w:19}],
  fish_manta:['マンタ',2600,{place:'island',w:6,hours:[17,7]}],
  fish_nimo:['くまのみ',750,{place:'island',w:14,hours:[7,18]}],
  bug_morpho:['そらいろちょう',950,{habitat:'island',w:14,color:0x1dc7ed,wing:true}],
  bug_sunset:['ゆうやけとんぼ',720,{habitat:'island',hours:[16,21],w:16,color:0xff643b}],
  bug_gold:['こがねむし',620,{habitat:'forest',months:[4,5,6,7,8],w:9,color:0xca9f22,beetle:true}],
  bug_hanamy:['ハナムグリ',320,{habitat:'flower',hours:[6,16],w:10,color:0x5c9252,beetle:true}],
  bug_luna:['つきのはね',1300,{habitat:'forest',hours:[20,5],w:5,color:0xbaffdb,wing:true}],
  bug_ito:['いととんぼ',340,{habitat:'pond',hours:[6,16],w:13,color:0x2fa9d8}],
  bug_snow:['ゆきちょう',810,{habitat:'grass',months:[12,1,2],w:11,color:0x9ed6ff,wing:true}],
  bug_aki:['あきあげは',680,{habitat:'flower',months:[9,10,11],hours:[8,18],w:13,color:0xdd6329,wing:true}],
  fossil_coral:['サンゴのかせき',1150],fossil_fern:['シダのかせき',980],
  fossil_fin:['ひれのかせき',1350],fossil_claw:['竜のつめ',2100],
};
for(const [id,[name,price,meta]] of Object.entries(discoveries)){
  ITEMS[id]={name,price,kind:id.split('_')[0]};
  if(meta) SPECIES[id]=meta;
}
const FOSSIL_KINDS=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='fossil');
const CLOTHING={
  shirt_leaf:{name:'はっぱシャツ',price:800,kind:'shirt',shirt:[0x4fb3a9,0xffffff,'leaf']},
  shirt_sakura:{name:'さくらワンピ',price:1400,kind:'shirt',shirt:[0xff8fab,0xffffff,'dot']},
  shirt_stripe:{name:'しましまシャツ',price:900,kind:'shirt',shirt:[0x5d94b8,0xffffff,'stripe']},
  shirt_star:{name:'ほしぞらパーカー',price:1600,kind:'shirt',shirt:[0x4a5480,0xffd166,'star']},
  shirt_check:{name:'チェックシャツ',price:1000,kind:'shirt',shirt:[0xe56b6f,0xffffff,'check']},
  shirt_sun:{name:'ひまわりシャツ',price:1200,kind:'shirt',shirt:[0xffd166,0xffffff,'dot']},
  hat_straw:{name:'むぎわらぼうし',price:700,kind:'hat',hat:'straw'},
  hat_cap:{name:'キャップ',price:800,kind:'hat',hat:'cap'},
  hat_ribbon:{name:'リボン',price:900,kind:'hat',hat:'ribbon'},
  hat_flower:{name:'はなかんむり',price:1100,kind:'hat',hat:'flower'},
  hat_none:{name:'ぼうしなし',price:0,kind:'hat',hat:null},
};
const HAIR_COLORS=[0x6e4f33,0x33302e,0xb87333,0xf2d492,0xf2a7bb,0x7ec8e3,0x9b7ec8,0xe56b6f];
const HAIR_NAMES=['ちゃいろ','くろ','あかるい茶','きん','ピンク','みずいろ','むらさき','あか'];
const BIRTHDAYS={mochi:'4-12',ponta:'9-3',himari:'7-20',gon:'11-8',yuki:'1-26',miso:'2-22'};
const ORDINANCES={
  early:{name:'早起きの村',desc:'お店は朝6時から。住民も早起きになる'},
  night:{name:'夜更かしの村',desc:'お店は夜12時まで。住民も夜型になる'},
  beauty:{name:'美しい村',desc:'花が交配しやすく、売値が1割アップ'},
};
const PUBLIC_WORKS={
  bench2:{name:'ほしのベンチ',cost:8000,spot:[6,12.5]},lamp2:{name:'さくら街灯',cost:12000,spot:[-6,-12]},
  flowerbed:{name:'大きな花壇',cost:10000,spot:[14,9]},arch:{name:'村の入口アーチ',cost:25000,spot:[0,15.8]},
  windmill:{name:'小さな風車',cost:40000,spot:[-24,-16]},statue:{name:'どうぶつ像',cost:30000,spot:[5.8,-0.5]},
  clock:{name:'はな時計',cost:20000,spot:[-14,12]},fountain2:{name:'ミニ噴水',cost:35000,spot:[28,-8]},
};
const ACHIEVEMENTS=[
  ['first_fish','はじめての釣り','fish',1],['fish_50','釣り名人','fish',50],['fish_dex','さかな博士','fishDex',24],
  ['bug_30','虫とり名人','bug',30],['bug_dex','むし博士','bugDex',24],
  ['donate_10','博物館の恩人','donate',10],['donate_30','博物館の大恩人','donate',30],
  ['quest_10','おつかい上手','quest',10],['letter_5','文通上手','letter',5],
  ['rich','おかねもち','earned',100000],['works_3','村づくり推進','works',3],
  ['island','なんごくデビュー','island',1],['friend','みんなと仲良し','friendship',60],
  ['angler','全32種のさかな','fishDex',32],['collector','全32種のむし','bugDex',32],
  ['bones','化石の研究家','fossilDex',12],['curator','全76種を展示','museum',76],
  ['match','絵合わせの名人','matches',5],
  ['first_harvest','とれたて野菜','harvested',2],['big_harvest','畑のたつじん','harvested',100],
  ['recipe_book','旅の料理人','recipes',18],['post','出前のお得意さま','orders',10],
  ['stars','星の案内人','stamps',10],['potluck','みんなの食卓','gifts',12],
  ['flower_20','花いっぱい','flowers',60],
];
/* 道具（フェーズ1）: 店で購入し、持ち替えて使う */
const TOOLS={
  rod:{name:'つりざお',icon:'rod',price:400,desc:'水辺で魚を釣る'},
  net:{name:'むしとりあみ',icon:'net',price:400,desc:'虫を捕まえる'},
  shovel:{name:'スコップ',icon:'shovel',price:600,desc:'化石・埋蔵物を掘る／花や苗を植え替える'},
  axe:{name:'オノ',icon:'axe',price:900,desc:'木を切って枝を集める'},
  watering:{name:'ジョウロ',icon:'watering',price:600,desc:'花に水をやって交配させる'},
  slingshot:{name:'パチンコ',icon:'slingshot',price:1000,desc:'風船プレゼントを落とす'},
};
const TOOL_ORDER=['rod','net','shovel','axe','watering','slingshot'];
const FURNITURE = {
  ...prizes,
  chair:{name:'まるいす',icon:'🪑',price:600},
  table:{name:'きのテーブル',icon:'🟫',price:900},
  lamp:{name:'ほしランプ',icon:'⭐',price:1200},
  plant:{name:'はちうえ',icon:'🪴',price:500},
  rug:{name:'まるラグ',icon:'🟠',price:700},
  shelf:{name:'ほんだな',icon:'📚',price:1500},
  bed:{name:'ふかふかベッド',icon:'🛏️',price:2000},
  tv:{name:'ちいさなテレビ',icon:'📺',price:1800},
  sofa:{name:'まるソファ',icon:'🛋️',price:2400},
  piano:{name:'ちいさなピアノ',icon:'🎹',price:5200},
  aquarium:{name:'すいそう',icon:'🐠',price:2800},
  fireplace:{name:'だんろ',icon:'🔥',price:3600},
};
const WALLPAPERS = [
  {name:'クリーム',color:0xf6e3c2,pattern:'dot'},{name:'そらいろ',color:0xbfe0f2,pattern:'stripe'},
  {name:'さくら',color:0xf6cfda,pattern:'dot'},{name:'みどり',color:0xcfe6c4,pattern:'stripe'},
  {name:'よぞら',color:0x4a5480,pattern:'star'},
];

/* ---------- 住民定義（完全オリジナル） ---------- */
const VILLAGERS = [
  {id:'mochi',name:'もち',species:'うさぎ',personality:'genki',body:0xffffff,accent:0xf2a7bb,ear:'long',
   home:[-13,-6],pitch:880,
   lines:['きょうも いい天気だね！走り回りたい気分！','あの丘の上から見る海、さいこうなんだよ！','ねえねえ、虫とり勝負しない？負けないよ！'],
   night:['ふぁ…ねむいけど、星がきれいで起きちゃった。','夜の村って、しずかで いいよね。']},
  {id:'ponta',name:'ぽんた',species:'たぬき',personality:'nonbiri',body:0xb08a63,accent:0x6e4f33,ear:'round',
   home:[13,-8],pitch:520,
   lines:['やあ。木かげで ひとやすみ中だよ。','果物って、木から落ちる瞬間が いちばん甘い気がするね。','急がなくても、村は逃げないよ。'],
   night:['夜風が 気持ちいいねえ。','ほたる、見たかい？川のほうに いるよ。']},
  {id:'himari',name:'ひまり',species:'ひよこ',personality:'akarui',body:0xffd94d,accent:0xf28c28,ear:'tuft',
   home:[-15,4],pitch:990,
   lines:['おはよー！…あ、もう昼か。まあいっか！','お店の新しい家具、見た？かわいかったー！','歌ってたら、鳥が返事してくれたの！'],
   night:['夜でも元気！…は、うそ。ちょっと眠い。','星って数えると 眠くなるって本当かな？']},
  {id:'gon',name:'ごん',species:'いのしし',personality:'aniki',body:0x8a6a52,accent:0x5c4230,ear:'point',
   home:[15,3],pitch:340,
   lines:['おう！鍛えてるか？丘を走ると脚に効くぜ。','釣りは根性だ。待つ時間も修行だな。','困ったことがあったら言えよ。力仕事なら任せな。'],
   night:['夜の見回り中だ。安心して寝な。','月明かりで走るのも悪くないぜ。']},
  {id:'yuki',name:'ゆき',species:'きつね',personality:'ottori',body:0xf4f0e8,accent:0xd8c8e8,ear:'point',
   home:[-8,-15],pitch:760,
   lines:['あら、こんにちは。花の香りが いいでしょう？','本を読むなら、池のそばが おすすめよ。','あなたの家の模様替え、今度見せてね。'],
   night:['月がきれいね。お茶でも どう？','夜の花は、昼と違う顔をするのよ。']},
  {id:'miso',name:'みそ',species:'ねこ',personality:'kimagure',body:0xf0a860,accent:0xc46a2a,ear:'point',
   home:[9,-16],pitch:660,
   lines:['にゃ。…じゃなくて、やあ。','魚の匂いがする。釣れたら見せてよ。','昼寝の場所は秘密。教えたら取られちゃうからね。'],
   night:['夜はあたしの時間。目が光るでしょ？','星空の下の散歩、最高だよ。']},
];

/* ---------- セーブ ---------- */
// 自己テスト・撮影で本番の村を上書きしない。
const SAVE_KEY='hoshizora_mura_v1'+(params.get('test')==='1'?'_test':params.has('scene')?'_scene':'');
const todayStr=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;};
const DEFAULT_SAVE = {
  money:1200, bag:{}, furniture:{chair:1,plant:1,rug:1,table:1},
  placed:[{id:'rug',x:0,z:0,rot:0},{id:'table',x:-2,z:-1,rot:0},{id:'chair',x:-2,z:1,rot:3.14},{id:'plant',x:3,z:-2,rot:0}],
  wallpaper:0,
  friendship:{}, dex:{}, pos:[0,10], timeMode:'real', fixedHour:10,
  fossilDay:'', fossilDug:[], fruitDay:'', greetedDay:{}, started:false,
  // 導入（本家式）で決まるもの
  playerName:'', villageName:'', gender:'boy', face:0, hairColor:0x6e4f33,
  iris:0x5a3a22, skin:0xffd9b3, loan:0, tentSpot:-1, introDone:false, birthday:'',
  // フェーズ1拡張（v2）
  saveVersion:4, harvest:freshHarvest(), tools:{}, tool:null, houseLevel:0, museum:{},
  flowers:null, flowerDay:'', plantedTrees:[], choppedDay:'', chopped:[],
  buriedDay:'', buriedDug:[], bgmVol:35, seVol:80, muted:false, balloonDay:'',
  // フェーズ2（v3）
  quests:{}, letters:[], sentLetters:[], clothing:{owned:[],shirt:null,hat:undefined,hairStyle:null},
  savings:0, ordinance:null, publicWorks:{built:{},donated:{}},
  achievements:{}, stats:{}, weatherMode:'auto', weatherOverride:'sunny',
  seasonMode:'auto', seasonOverride:'spring', boardPosts:[], islandCoins:0,
  residentSwap:{}, movedOut:{}, guestFriend:{}, birthdayGiftDay:{}, dailyDay:'',
  dexCount:{}, eventDay:'', contestBest:0,
};
let S = JSON.parse(JSON.stringify(DEFAULT_SAVE));
let HAS_SAVE=false, RAW_SAVE_VERSION=0;
try{ const raw=params.get('test')==='1'||params.has('scene')?null:localStorage.getItem(SAVE_KEY);
  if(raw){ const parsed=JSON.parse(raw); RAW_SAVE_VERSION=parsed.saveVersion||0;
    S={...S,...parsed}; HAS_SAVE=!!S.started; } }catch(e){}
/* セーブ移行: 旧セーブの名前・村名・見た目・所持金・家具はそのまま引き継ぐ */
(function migrateSave(){
  const wasV1=!(RAW_SAVE_VERSION>=2);
  if(!S.tools||typeof S.tools!=='object') S.tools={};
  if(wasV1&&S.started){
    // 旧版で無料だった釣り・虫とり・掘削は道具として付与して遊びを止めない
    S.tools.rod=S.tools.net=S.tools.shovel=true;
    if(S.introDone&&!S.loan) S.houseLevel=Math.max(S.houseLevel||0,1);
  }
  if(!S.museum||typeof S.museum!=='object') S.museum={};
  if(!Array.isArray(S.plantedTrees)) S.plantedTrees=[];
  if(!Array.isArray(S.chopped)) S.chopped=[];
  if(!Array.isArray(S.buriedDug)) S.buriedDug=[];
  if(typeof S.bgmVol!=='number') S.bgmVol=35;
  if(typeof S.seVol!=='number') S.seVol=80;
  if(S.tool&&!S.tools[S.tool]) S.tool=null;
  // 旧座標は新区画でもそのまま有効。範囲外だけ丸める
  if(Array.isArray(S.pos)){
    S.pos[0]=clamp(S.pos[0]||0,-43,43);
    S.pos[1]=clamp(S.pos[1]??10,-43,17);
  }
  // v2→v3移行: フェーズ2の器を用意（既存の名前・所持金・家具・図鑑はそのまま）
  const def=JSON.parse(JSON.stringify(DEFAULT_SAVE));
  ['quests','letters','sentLetters','clothing','publicWorks','achievements','stats',
   'boardPosts','residentSwap','movedOut','guestFriend','birthdayGiftDay','dexCount']
   .forEach(k=>{ if(S[k]===undefined||S[k]===null) S[k]=def[k]; });
  if(!S.clothing.owned) S.clothing.owned=[];
  if(!S.publicWorks.built) S.publicWorks={built:{},donated:{}};
  if(typeof S.savings!=='number') S.savings=0;
  if(typeof S.islandCoins!=='number') S.islandCoins=0;
  if(!S.weatherMode) S.weatherMode='auto';
  if(!S.seasonMode) S.seasonMode='auto';
  S.harvest={...freshHarvest(),...S.harvest};
  S.birthday=birthdayKey(S.birthday)||S.birthday;
  S.saveVersion=4;
})();
const playerName=()=>S.playerName||'むらびと';
const villageName=()=>S.villageName||'うみかぜ村';
let saveFailed=false;
function save(){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify(S));
    saveFailed=false;
    return true;
  }catch{
    if(!saveFailed) setTimeout(()=>toast('保存できません。ブラウザの空き容量と保存設定を確認してね。',6000),0);
    saveFailed=true;
    return false;
  }
}
function addItem(id,n=1){ S.bag[id]=(S.bag[id]||0)+n; if(S.bag[id]<=0)delete S.bag[id]; save(); }
function bagCount(){ return Object.values(S.bag).reduce((a,b)=>a+b,0); }

/* ---------- 時間 ---------- */
function gameHour(){
  if(S.timeMode==='fixed') return S.fixedHour;
  const d=new Date(); return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;
}
function phaseOf(h){
  if(h>=5&&h<8) return {key:'morning',label:'あさ',icon:'sunrise'};
  if(h>=8&&h<16) return {key:'day',label:'ひる',icon:'sun'};
  if(h>=16&&h<18.5) return {key:'evening',label:'ゆうがた',icon:'sunset'};
  return {key:'night',label:'よる',icon:'moon'};
}
/* 季節・天気（現実日付連動＋設定で変更可。天気は日付シードで決定的: expansion-research #1） */
function gameMonth(){
  if(S.seasonMode==='fixed') return {spring:4,summer:7,autumn:10,winter:1}[S.seasonOverride]||4;
  return new Date().getMonth()+1;
}
function seasonOf(){
  if(S.seasonMode==='fixed') return S.seasonOverride||'spring';
  const m=new Date().getMonth()+1;
  return m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter';
}
const SEASON_LABEL={spring:'はる',summer:'なつ',autumn:'あき',winter:'ふゆ'};
const WEATHER_LABEL={sunny:'はれ',cloudy:'くもり',rain:'あめ',snow:'ゆき'};
function dateSeed(str){ let h=2166136261; for(const c of str){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return (h>>>0)/4294967296; }
function weatherOf(){
  if(S.weatherMode==='fixed') return S.weatherOverride||'sunny';
  const r=dateSeed(todayStr()+'weather'), season=seasonOf();
  if(season==='winter') return r<0.34?'snow':r<0.55?'cloudy':'sunny';
  if(season==='summer') return r<0.22?'rain':r<0.42?'cloudy':'sunny';
  return r<0.26?'rain':r<0.48?'cloudy':'sunny';
}
function hourIn(h,range){
  if(!range) return true;
  const [a,b]=range;
  return a<=b?(h>=a&&h<b):(h>=a||h<b);
}
function speciesAvailable(id){
  const m=SPECIES[id]; if(!m) return true;
  if(m.months&&!m.months.includes(gameMonth())) return false;
  if(!hourIn(gameHour(),m.hours)) return false;
  return true;
}
function speciesWeight(id){
  const m=SPECIES[id]||{}; let w=m.w||10;
  const wth=weatherOf();
  if(wth==='rain'&&m.rain) w*=m.rain;
  if(wth==='snow') w*=0.55;
  if(S.ordinance==='beauty'&&ITEMS[id]&&ITEMS[id].kind==='bug') w*=1.15;
  return w;
}
function pickSpecies(ids){
  const avail=ids.filter(speciesAvailable);
  const pool=avail.length?avail:ids;
  let total=pool.reduce((a,id)=>a+speciesWeight(id),0), r=rand(total);
  for(const id of pool){ if((r-=speciesWeight(id))<=0) return id; }
  return pool[0];
}
function addStat(key,n=1){
  S.stats[key]=(S.stats[key]||0)+n;
  checkAchievements();
}
function checkAchievements(){
  if(typeof toast!=='function') return;
  const vals={...S.stats,fossilDex:FOSSIL_KINDS.filter(id=>S.dex[id]).length,museum:progress(S,'museum'),recipes:progress(S,'recipes'),stamps:progress(S,'stamps'),fish:S.stats.fish||0,bug:S.stats.bug||0,donate:S.stats.donate||0,
    quest:S.stats.quest||0,letter:S.stats.letter||0,earned:S.stats.earned||0,
    works:Object.keys(S.publicWorks.built||{}).length,island:S.stats.island||0,
    friendship:Object.values(S.friendship||{}).reduce((a,b)=>a+b,0),
    flowers:(S.flowers||[]).length,
    fishDex:Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='fish'&&S.dex[id]).length,
    bugDex:Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='bug'&&S.dex[id]).length};
  ACHIEVEMENTS.forEach(([id,name,key,need])=>{
    if(!S.achievements[id]&&(vals[key]||0)>=need){
      S.achievements[id]=todayStr();
      const reward=1000;
      S.money+=reward; if(typeof updateMoney==='function') updateMoney();
      setTimeout(()=>toast(`バッジ「${name}」を手に入れた！ お祝い ${reward} コイン`,3600),800);
    }
  });
  save();
}

/* ---------- サウンド（フリー素材BGM/SE＋どうぶつ語ボイス） ----------
   BGM/SE出典は docs/graphics-research.md クレジット表と README 参照。
   素材が読み込めない場合は従来シンセへ自動フォールバックする。 */
const AudioSys = {
  ctx:null, master:null, bgmTimer:null, bgmStep:0, muted:!!S.muted,
  buffers:{}, bgmNodes:{}, bgmKey:null, voice:null,
  // 新BGM素材（bgm2_*）が届いていれば優先し、無ければ従来素材へフォールバック
  BGM_FILES:{morning:'assets/audio/bgm2_morning.ogg',day:'assets/audio/bgm2_day.ogg',
    evening:'assets/audio/bgm2_evening.ogg',night:'assets/audio/bgm2_night.ogg',
    shop:'assets/audio/bgm2_shop.ogg',indoor:'assets/audio/bgm2_indoor.ogg',
    museum:'assets/audio/bgm2_museum.ogg'},
  BGM_FALLBACK:{morning:'assets/audio/bgm_morning.ogg',day:'assets/audio/bgm_day.ogg',
    evening:'assets/audio/bgm_evening.ogg',night:'assets/audio/bgm_night.ogg',
    shop:'assets/audio/bgm_shop.ogg',indoor:'assets/audio/bgm_morning.ogg',
    museum:'assets/audio/bgm_morning.ogg'},
  SE_FILES:{coin:'assets/audio/se_coin.ogg',jingle:'assets/audio/se_jingle.ogg',
    pop:'assets/audio/se_pop.ogg',door:'assets/audio/se_door.ogg',
    step:'assets/audio/se_step.ogg',talk:'assets/audio/se_talk.ogg'},
  init(){
    if(this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext||window.webkitAudioContext; if(!AC) return;
    this.ctx=new AC();
    this.master=this.ctx.createGain(); this.master.gain.value=this.muted?0:0.9;
    const comp=this.ctx.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(this.ctx.destination);
    // BGMは「禍々しくうるさい」指摘を受けて大幅に下げた（既定35%・夜はさらに半分）
    this.bgmGain=this.ctx.createGain(); this.bgmGain.connect(this.master);
    this.seGain=this.ctx.createGain(); this.seGain.connect(this.master);
    this.applyVolumes();
    this.voice=new VoiceEngine(()=>this.ctx,()=>this.seGain);
    this.voice.loadBank();
    this.loadSE();
    this.startAmbience(); this.startBgmFiles();
  },
  setMuted(muted){
    this.muted=S.muted=muted;
    if(this.ctx) this.master.gain.setTargetAtTime(muted?0:0.9,this.ctx.currentTime,0.025);
    save();
  },
  applyVolumes(){
    if(!this.ctx) return;
    const bgm=clamp((S.bgmVol??35)/100,0,1), se=clamp((S.seVol??80)/100,0,1);
    this.bgmGain.gain.setTargetAtTime(0.6*Math.pow(bgm,1.5),this.ctx.currentTime,0.15);
    this.seGain.gain.setTargetAtTime(0.9*se,this.ctx.currentTime,0.05);
  },
  bgmLevel(key){
    if(this.muted) return 0;
    // 調査担当の推奨ゲイン（docs/expansion-research.md）。夜曲自体も最も静かに統一済み
    if(key==='night') return 0.5;
    if(key==='indoor'||key==='shop'||key==='museum') return 0.55;
    return 0.6;
  },
  async loadBuffer(url){
    if(this.buffers[url]) return this.buffers[url];
    const res=await fetch(url); if(!res.ok) throw new Error(url);
    const buf=await this.ctx.decodeAudioData(await res.arrayBuffer());
    this.buffers[url]=buf; return buf;
  },
  loadSE(){
    Object.values(this.SE_FILES).forEach(url=>this.loadBuffer(url).catch(()=>{}));
  },
  playFile(url,vol=0.8,rate=1){
    const buf=this.buffers[url];
    if(!buf||!this.ctx||this.muted) return false;
    const src=this.ctx.createBufferSource(); src.buffer=buf; src.playbackRate.value=rate;
    const g=this.ctx.createGain(); g.gain.value=vol;
    src.connect(g); g.connect(this.seGain); src.start();
    return true;
  },
  // フリー素材BGMを時間帯/場所でクロスフェード。読めなければシンセBGMへ
  startBgmFiles(){
    const check=async()=>{
      if(!this.ctx) return;
      const key=(typeof ui!=='undefined'&&ui.inside==='shop')?'shop'
        :(typeof ui!=='undefined'&&ui.inside==='museum')?'museum'
        :(typeof ui!=='undefined'&&ui.inside)?'indoor':phaseOf(gameHour()).key;
      if(key!==this.bgmKey && !document.hidden){
        try{
          let buf;
          try{ buf=await this.loadBuffer(this.BGM_FILES[key]); }
          catch(e){ buf=await this.loadBuffer(this.BGM_FALLBACK[key]); }
          if(this.bgmKey===key) return;
          const src=this.ctx.createBufferSource(); src.buffer=buf; src.loop=true;
          const g=this.ctx.createGain(); g.gain.value=0;
          src.connect(g); g.connect(this.bgmGain); src.start();
          const t=this.ctx.currentTime;
          g.gain.linearRampToValueAtTime(this.bgmLevel(key),t+2.2);
          Object.entries(this.bgmNodes).forEach(([k,node])=>{
            node.gain.gain.cancelScheduledValues(t);
            node.gain.gain.setValueAtTime(node.gain.gain.value,t);
            node.gain.gain.linearRampToValueAtTime(0,t+2.2);
            setTimeout(()=>{ try{node.src.stop();}catch(e){} },2400);
            delete this.bgmNodes[k];
          });
          this.bgmNodes[key]={src,gain:g};
          this.bgmKey=key;
        }catch(e){
          if(!this.bgmTimer) this.startBgm(); // 素材が読めない環境はシンセで代替
        }
      }
      // ミュート・夜の静けさに追随
      const node=this.bgmNodes[this.bgmKey];
      if(node) node.gain.gain.setTargetAtTime(this.bgmLevel(this.bgmKey),this.ctx.currentTime,0.6);
      setTimeout(check,2500);
    };
    check();
  },
  tone(freq,dur,type='sine',vol=0.2,when=0,slideTo=null,dest=null){
    if(!this.ctx||this.muted) return;
    if(![freq,dur,vol,when].every(Number.isFinite)||freq<=0||dur<=0) return;
    if(slideTo!==null&&(!Number.isFinite(slideTo)||slideTo<=0)) slideTo=null;
    const t=this.ctx.currentTime+when, o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(dest||this.seGain); o.start(t); o.stop(t+dur+0.05);
  },
  noise(dur,vol=0.15,filterFreq=800,when=0,type='lowpass'){
    if(!this.ctx||this.muted) return;
    if(![dur,vol,filterFreq,when].every(Number.isFinite)||dur<=0) return;
    const t=this.ctx.currentTime+when, len=Math.floor(this.ctx.sampleRate*dur);
    const buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    const src=this.ctx.createBufferSource(); src.buffer=buf;
    const f=this.ctx.createBiquadFilter(); f.type=type; f.frequency.value=filterFreq;
    const g=this.ctx.createGain();
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+0.03);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(f); f.connect(g); g.connect(this.seGain); src.start(t);
  },
  pop(){ if(!this.playFile(this.SE_FILES.pop,0.5)) this.tone(620,0.12,'sine',0.22,0,980); },
  footstep(grass=true){
    if(!this.playFile(this.SE_FILES.step,grass?0.16:0.24,grass?0.9+Math.random()*0.15:1.15))
      this.noise(0.07,0.05,grass?500:900);
  },
  blip(pitch=700){ this.tone(pitch*rand(0.94,1.06),0.07,'triangle',0.10); },
  splash(){ this.noise(0.35,0.22,1400,0,'bandpass'); this.tone(300,0.25,'sine',0.10,0,140); },
  bite(){ this.tone(1180,0.1,'square',0.10); this.tone(1560,0.14,'square',0.10,0.09); },
  jingle(){
    if(!this.playFile(this.SE_FILES.jingle,0.75))
      [523,659,784,1047].forEach((f,i)=>this.tone(f,0.34,'triangle',0.20,i*0.11));
  },
  coin(){
    if(!this.playFile(this.SE_FILES.coin,0.7)){
      this.tone(1320,0.1,'square',0.10); this.tone(1760,0.22,'square',0.10,0.07);
    }
  },
  swing(){ this.noise(0.18,0.16,2200,0,'bandpass'); },
  dig(){ this.noise(0.16,0.2,380); this.tone(120,0.14,'sine',0.14,0,70); },
  shakeTree(){ this.noise(0.5,0.14,3000,0,'highpass'); },
  chop(){ this.noise(0.09,0.3,900); this.tone(150,0.12,'triangle',0.22,0,80); },
  waterPour(){ this.noise(0.55,0.1,2600,0,'bandpass'); this.noise(0.4,0.06,4200,0.08,'highpass'); },
  shoot(){ this.tone(900,0.16,'square',0.07,0,240); this.noise(0.1,0.08,3000,0,'bandpass'); },
  balloonPop(){ this.noise(0.12,0.28,1800); this.tone(520,0.18,'sine',0.14,0,180); },
  equip(){ this.pop(); this.tone(880,0.1,'triangle',0.1,0.05,1180); },
  thud(){ this.tone(95,0.18,'sine',0.2,0,55); this.noise(0.12,0.12,420); },
  door(){
    if(!this.playFile(this.SE_FILES.door,0.8)){
      this.tone(392,0.16,'triangle',0.16); this.tone(587,0.24,'triangle',0.16,0.12);
    }
  },
  speak(text,name,pitch){ if(this.voice&&!this.muted) this.voice.speak(text,name,pitch); },
  stopVoice(){ if(this.voice) this.voice.stop(); },
  startAmbience(){
    // 波の音（ループするノイズ＋LFO）
    const ctx=this.ctx, len=ctx.sampleRate*3;
    const buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
    let last=0; for(let i=0;i<len;i++){ const w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[i]=last*3.2; }
    const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
    const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=520;
    const g=ctx.createGain(); g.gain.value=0.05;
    const lfo=ctx.createOscillator(); lfo.frequency.value=0.09;
    const lfoG=ctx.createGain(); lfoG.gain.value=0.028;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(); lfo.start();
    this.ambGain=g;
    // 鳥 / 虫の声をランダムに
    const chirp=()=>{
      if(this.ctx && !this.muted){
        const h=gameHour();
        if(h>5.5&&h<17.5){ const f0=rand(2400,3400);
          for(let i=0;i<randi(2,4);i++) this.tone(f0*rand(0.95,1.15),0.09,'sine',0.028,i*0.13,f0*1.25,this.bgmGain);
        } else if(h>=18.5||h<4.5){
          for(let i=0;i<6;i++) this.tone(4200,0.05,'sine',0.016,i*0.09,null,this.bgmGain);
        }
      }
      setTimeout(chirp, rand(3500,9000));
    };
    setTimeout(chirp,1800);
  },
  startBgm(){
    // 時間帯で変わる、のんびりした生成BGM（ペンタトニック）
    const scales={morning:[0,2,4,7,9],day:[0,2,4,7,9],evening:[0,2,3,7,8],night:[0,3,5,7,10]};
    const roots={morning:262,day:294,evening:247,night:220};
    const tick=()=>{
      if(this.ctx && !this.muted && !document.hidden){
        const ph=phaseOf(gameHour()).key, scale=scales[ph], root=roots[ph];
        const s=this.bgmStep++;
        if(s%8===0){ // コードのパッド
          [0,2,4].forEach(i=>{
            const f=root*Math.pow(2,scale[i%scale.length]/12)/2;
            this.tone(f,3.6,'triangle',0.05,0,null,this.bgmGain);
          });
        }
        if(Math.random()<0.72){ // メロディ（プラック）
          const deg=pick(scale)+ (Math.random()<0.25?12:0);
          const f=root*Math.pow(2,deg/12);
          this.tone(f,0.9,'sine',0.11,0,null,this.bgmGain);
          this.tone(f*2,0.4,'sine',0.025,0,null,this.bgmGain);
        }
        if(s%4===2 && Math.random()<0.5){ // ベース
          this.tone(root/2,0.8,'triangle',0.07,0,null,this.bgmGain);
        }
      }
      this.bgmTimer=setTimeout(tick, phaseOf(gameHour()).key==='night'?620:520);
    };
    tick();
  }
};

/* ---------- レンダラ / シーン ---------- */
const canvas=$('#game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.info.autoReset=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
renderer.outputColorSpace=THREE.SRGBColorSpace;
setAnisotropy(renderer.capabilities.getMaxAnisotropy());
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xd8ecf2,58,135);
const camera=new THREE.PerspectiveCamera(52,1,0.1,320);

/* 画質マネージャ: fpsを見て解像度・ブルーム・影を段階調整（iPhone 14 Plusで60fps目標） */
const Quality={
  level:params.get('quality')!==null?clamp(Math.trunc(+params.get('quality'))||0,0,3):0, // 0=最高 1 2 3=最低
  ratios:[Math.min(devicePixelRatio||1,2),Math.min(devicePixelRatio||1,1.6),Math.min(devicePixelRatio||1,1.25),1],
  fpsEma:60, cooldown:0, manual:null,
  ratio(){
    // 超高解像度端末の描画バッファの上限。画質変更で解像度が逆転しないようにする。
    return Math.min(this.ratios[this.level],Math.sqrt(3600000/(innerWidth*innerHeight)));
  },
  apply(){
    const r=this.ratio();
    renderer.setPixelRatio(r);
    resize();
    post.bloom=[0.22,0.16,0.10,0][this.level];
    post.setQuality(this.level);
    const shadowSize=[2048,1536,1024,1024][this.level];
    if(sun.shadow.mapSize.x!==shadowSize){
      sun.shadow.mapSize.set(shadowSize,shadowSize);
      if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; }
    }
    if(grassMesh) grassMesh.count=Math.floor(grassTotal*[1,0.75,0.5,0.32][this.level]);
  },
  update(dt){
    if(dt<=0) return;
    this.fpsEma=lerp(this.fpsEma,1/Math.max(dt,0.001),0.04);
    this.cooldown-=dt;
    if(this.manual!==null||this.cooldown>0) return;
    if(this.fpsEma<42&&this.level<3){ this.level++; this.cooldown=4; this.apply(); }
    else if(this.fpsEma>57&&this.level>0){ this.level--; this.cooldown=8; this.apply(); }
  },
};
const post=new PostFX(renderer);
if(params.get('post')==='0') post.enabled=false;
post.bloom=[0.22,0.16,0.10,0][Quality.level];
post.setQuality(Quality.level);
let grassMesh=null, grassTotal=0;
function resize(){
  const w=innerWidth,h=innerHeight;
  if(renderer.getPixelRatio()!==Quality.ratio()) renderer.setPixelRatio(Quality.ratio());
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
  post.setSize(w,h,renderer.getPixelRatio());
}
addEventListener('resize',resize);
renderer.setPixelRatio(Quality.ratio());
resize();

/* 環境光IBL: 小さなグラデーションシーンからPMREMを生成（RoomEnvironment相当を自前で） */
{
  const envScene=new THREE.Scene();
  const grad=new THREE.Mesh(new THREE.SphereGeometry(10,16,12),new THREE.ShaderMaterial({
    side:THREE.BackSide,
    vertexShader:'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`varying vec3 vP; void main(){
      float h=normalize(vP).y;
      vec3 col=mix(vec3(0.42,0.5,0.34),vec3(0.62,0.82,0.98),smoothstep(-0.4,0.55,h));
      col+=vec3(1.0,0.92,0.75)*pow(max(dot(normalize(vP),normalize(vec3(0.45,0.75,0.35))),0.0),18.0)*2.2;
      gl_FragColor=vec4(col,1.0); }`,
  }));
  envScene.add(grad);
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(envScene,0.04).texture;
  scene.environmentIntensity=0.5;
  pmrem.dispose();
}

/* 地面が奥へ丸く転がる湾曲（シェーダ上だけ。判定は平面のまま）
   参考技法: three.js事例の rolling-log カメラ表現を自前実装 */
const bendUniform={value:0}; // フォーカスZ
const bendAmtUniform={value:1}; // 室内では0
const timeUniform={value:0};
const cutaway={value:0};
const playerPosUniform={value:new THREE.Vector3(0,0,10)}; // 草の押し分け用
let ISLAND_ON=false; // 南の島にいるか（ui定義前から参照するため）
/* 全マテリアル共通の質感強化:
   地面湾曲 + ワールド座標ノイズの微細な色むら + 柔らかいリムライト（粘土の縁の光）
   参考技法: toon/rim shader事例（docs/graphics-research.md）を自前実装 */
function bendify(mat,opts={}){
  const detail=opts.detail??0.055, rim=opts.rim??0.16, wind=opts.wind??0;
  const groundDetail=opts.groundDetail?1:0;
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uFocusZ=bendUniform;
    sh.uniforms.uBendAmt=bendAmtUniform;
    sh.uniforms.uTime=timeUniform;
    sh.uniforms.uPlayer=playerPosUniform;
    sh.uniforms.uCutaway=cutaway;
    sh.vertexShader=('uniform float uFocusZ;\nuniform float uBendAmt;\nuniform float uTime;\nuniform vec3 uPlayer;\n'+
      'varying vec3 vWPos;\nvarying vec3 vWNormal;\n'+sh.vertexShader)
      .replace('#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
         vWNormal = normalize(mat3(modelMatrix) * objectNormal);`)
      .replace('#include <begin_vertex>',
        `#include <begin_vertex>
         ${wind?`{
           vec4 ip = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
           float sway = sin(uTime*1.9 + ip.x*0.85 + ip.z*0.7) + sin(uTime*3.1 + ip.x*2.2)*0.4;
           float bendK = smoothstep(0.0, 0.85, transformed.y) * ${wind.toFixed(3)};
           transformed.x += sway * bendK;
           transformed.z += cos(uTime*1.5 + ip.z*0.9) * bendK * 0.6;
           // 草の押し分け（boona13 threejs-grass-water-shaders の push field 技法を自前実装）
           vec2 away = ip.xz - uPlayer.xz;
           float pd = length(away);
           float push = (1.0 - smoothstep(0.15, 1.25, pd)) * 0.85;
           if(push > 0.001){
             vec3 wpush = vec3(away.x / max(pd, 0.05), 0.0, away.y / max(pd, 0.05)) * push;
             vec3 lpush = transpose(mat3(instanceMatrix)) * wpush;
             float pk = smoothstep(0.0, 0.85, transformed.y);
             transformed.x += lpush.x * pk;
             transformed.z += lpush.z * pk;
             transformed.y -= push * 0.32 * pk;
           }
         }`:''}
         vec4 wp4 = modelMatrix * vec4(transformed,1.0);
         #ifdef USE_INSTANCING
           wp4 = modelMatrix * instanceMatrix * vec4(transformed,1.0);
         #endif
         vWPos = wp4.xyz;
         `)
      // 局所座標を曲げると縮尺や回転の異なるパーツが離れるため、ワールド座標で統一。
      .replace('#include <project_vertex>', `
         float dz = max(0.0, uFocusZ - wp4.z);
         wp4.y -= dz*dz*0.0031*uBendAmt;
         vec4 mvPosition = viewMatrix * wp4;
         gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader=('uniform vec3 uPlayer; uniform float uCutaway; varying vec3 vWPos;\nvarying vec3 vWNormal;\n'+sh.fragmentShader)
      .replace('#include <color_fragment>',
        `#include <color_fragment>
         {
           // 視線の手前の屋根・樹冠だけを丸く抜く。足元や背後の背景は残す。
           if(uCutaway>0.5 && vWPos.z>uPlayer.z+1.2 && vWPos.y>uPlayer.y+0.5){
             vec3 delta = mat3(viewMatrix)*(vWPos-uPlayer-vec3(0.,1.45,0.));
             float edge = length(delta.xy*vec2(0.93,0.8)) + delta.z*0.075;
             float grain = fract(dot(floor(gl_FragCoord.xy),vec2(0.75488,0.56984)));
             if(edge<1.65+grain*0.45) discard;
           }
           vec2 np = vWPos.xz * 2.6 + vWPos.yy * 1.3;
           float n1 = fract(sin(dot(floor(np), vec2(127.1,311.7))) * 43758.5453);
           float n2 = fract(sin(dot(floor(np*3.7), vec2(269.5,183.3))) * 28001.8384);
           diffuseColor.rgb *= 1.0 + (n1 - 0.5) * ${detail.toFixed(3)} + (n2 - 0.5) * ${(detail*0.6).toFixed(3)};
           ${groundDetail?`
           // 地面の近景ディテール: ワールド座標タイルで草の斑点を重ね、単位解像度を補う
           vec2 gp = vWPos.xz * 7.0;
           float g1 = fract(sin(dot(floor(gp), vec2(127.1,311.7))) * 43758.5453);
           vec2 gp2 = vWPos.xz * 23.0;
           float g2 = fract(sin(dot(floor(gp2), vec2(269.5,183.3))) * 28001.8384);
           float tri = step(0.82, fract((vWPos.x + vWPos.z) * 0.9)) * step(0.82, fract((vWPos.x - vWPos.z) * 0.9));
           diffuseColor.rgb *= 1.0 + (g1 - 0.5) * 0.13 + (g2 - 0.5) * 0.09 + tri * 0.045;
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.82,1.06,0.78), step(0.93,g2)*0.5);
           `:''}
         }`)
      .replace('#include <opaque_fragment>',
        `{
           vec3 V = normalize(cameraPosition - vWPos);
           float fres = pow(1.0 - clamp(dot(normalize(vWNormal), V), 0.0, 1.0), 3.0);
           outgoingLight += fres * ${rim.toFixed(3)} * diffuseColor.rgb * 1.6;
         }
         #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'bend'+detail+'_'+rim+'_'+wind+'_'+groundDetail;
  return mat;
}
const matCache={};
function clay(color,rough=0.92){
  const key=color+'_'+rough;
  if(!matCache[key]) matCache[key]=bendify(new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0}));
  return matCache[key];
}
/* テクスチャ付きマテリアル（屋根・壁・木・葉・布など） */
const texMatCache={};
function texMat(key,map,{color=0xffffff,rough=0.9,bump=0.6,detail=0.03,rim=0.13}={}){
  if(!texMatCache[key]){
    texMatCache[key]=bendify(new THREE.MeshStandardMaterial({
      color,map,roughness:rough,metalness:0,
      bumpMap:map,bumpScale:bump,
    }),{detail,rim});
  }
  return texMatCache[key];
}
const roofMat=c=>texMat('roof'+c,roofTexture(c),{rough:0.85,bump:1.4});
const wallMat=c=>texMat('wall'+c,stuccoTexture(c),{rough:0.95,bump:0.35});
const woodMat=(c=0xa9743f,r=[1,1])=>texMat('wood'+c+r,woodTexture(c,r),{rough:0.88,bump:0.7});
const barkMat=()=>texMat('bark',barkTexture(),{rough:1,bump:1.6,detail:0.08});
const leafMat=c=>texMat('leaf'+c,leafTexture(c),{rough:0.95,bump:1.1,detail:0.05,rim:0.22});
const stoneMat=(c=0xb8b0a2,r=[2,2])=>texMat('stone'+c+r,stoneTexture(c,r),{rough:0.95,bump:1.2});
const fabricMat=(kind,c1,c2)=>texMat('fab'+kind+c1+c2,fabricTexture(kind,c1,c2),{rough:0.96,bump:0.25,rim:0.2});
function mesh(geo,mat,x=0,y=0,z=0,shadow=true){
  const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z);
  if(shadow){ m.castShadow=true; m.receiveShadow=true; }
  return m;
}
const SPHERE=new THREE.SphereGeometry(1,13,10);
const SPHERE_LOW=new THREE.SphereGeometry(1,9,7);
const BOX=new THREE.BoxGeometry(1,1,1);
const CYL=new THREE.CylinderGeometry(1,1,1,12);
function ball(mat,sx,sy,sz,x,y,z){
  const geo=Math.max(sx,sy,sz)<0.42?SPHERE_LOW:SPHERE;
  const m=mesh(geo,mat,x,y,z); m.scale.set(sx,sy,sz); return m;
}
function box(mat,sx,sy,sz,x,y,z,ry=0){ const m=mesh(BOX,mat,x,y,z); m.scale.set(sx,sy,sz); m.rotation.y=ry; return m; }
function cyl(mat,r,h,x,y,z,rTop=null){
  const g=rTop===null?CYL:new THREE.CylinderGeometry(rTop,1,1,20);
  const m=mesh(g,mat,x,y,z); m.scale.set(r,h,r); return m;
}
/* 粘土の手づくり感: 頂点を少しだけ不規則にずらす */
function lumpy(geo,amt=0.05,seed=1){
  const pos=geo.attributes.position, v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    const n=Math.sin(v.x*12.9+seed)*Math.cos(v.y*9.7+seed*2)*Math.sin(v.z*11.3+seed*3);
    const s=1+n*amt; pos.setXYZ(i,v.x*s,v.y*s,v.z*s);
  }
  geo.computeVertexNormals(); return geo;
}

/* ---------- 空・光 ---------- */
const skyUniforms={
  top:{value:new THREE.Color(0x5db9e8)}, mid:{value:new THREE.Color(0xa8dcf2)},
  bot:{value:new THREE.Color(0xfdf3d8)}, sunDir:{value:new THREE.Vector3(0.4,0.8,0.3)},
  sunCol:{value:new THREE.Color(0xfff2c8)}, night:{value:0},
};
const sky=new THREE.Mesh(new THREE.SphereGeometry(180,32,20),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,
  vertexShader:`varying vec3 vDir; void main(){ vDir=normalize(position);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader:`varying vec3 vDir; uniform vec3 top,mid,bot,sunCol; uniform vec3 sunDir; uniform float night;
    float hash(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
    void main(){
      float h=clamp(vDir.y,-0.1,1.0);
      vec3 col=mix(bot,mid,smoothstep(-0.02,0.2,h));
      col=mix(col,top,smoothstep(0.16,0.72,h));
      // 地平線の空気感（本家風の暖かい霞）
      col=mix(col,bot*1.04,pow(1.0-clamp(h,0.0,1.0),6.0)*0.55);
      float s=max(dot(vDir,normalize(sunDir)),0.0);
      col+=sunCol*(pow(s,340.0)*2.4+pow(s,42.0)*0.5+pow(s,7.0)*0.24);
      // 月
      vec3 moonDir=normalize(vec3(-0.42,0.72,0.28));
      float m=max(dot(vDir,moonDir),0.0);
      col+=vec3(0.92,0.95,1.0)*(smoothstep(0.9993,0.9997,m)*1.5+pow(m,180.0)*0.35)*night;
      col-=vec3(0.1)*smoothstep(0.99955,0.99985,max(dot(vDir,normalize(moonDir+vec3(0.012,0.006,0.0))),0.0))*night;
      if(night>0.02 && vDir.y>0.02){
        vec3 cell=floor(vDir*190.0);
        float star=step(0.9965,hash(cell))*night;
        float tw=0.75+0.25*sin(hash(cell+7.0)*40.0);
        col+=vec3(0.9,0.94,1.0)*star*tw*smoothstep(0.02,0.32,vDir.y)*1.25;
        vec3 cell2=floor(vDir*90.0);
        col+=vec3(1.0,0.96,0.85)*step(0.9985,hash(cell2+3.0))*night*smoothstep(0.05,0.4,vDir.y)*1.6;
      }
      gl_FragColor=vec4(col,1.0);
    }`
}));
scene.add(sky);
const hemi=new THREE.HemisphereLight(0xd8f0ff,0x7da95c,0.8); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d6,2.6);
sun.castShadow=true;
sun.shadow.mapSize.set([2048,1536,1024,1024][Quality.level],[2048,1536,1024,1024][Quality.level]);
sun.shadow.camera.left=-24; sun.shadow.camera.right=24;
sun.shadow.camera.top=24; sun.shadow.camera.bottom=-24;
sun.shadow.camera.near=1; sun.shadow.camera.far=140;
sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.025;
sun.shadow.radius=4;
scene.add(sun); scene.add(sun.target);
const moonLight=new THREE.DirectionalLight(0x9db8ff,0); scene.add(moonLight);

/* 雲（ソフトスプライト＋粘土の綿あめ） */
const clouds=[];
const cloudMats=[];
{
  const tex=cloudTexture();
  for(let i=0;i<16;i++){
    const mat=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:rand(0.75,0.96),
      depthWrite:false,fog:false});
    cloudMats.push(mat);
    const sp=new THREE.Sprite(mat);
    const w=rand(17,34);
    sp.scale.set(w,w*0.42,1);
    sp.position.set(rand(-95,95),rand(25,44),rand(-105,18));
    scene.add(sp); clouds.push(sp);
  }
}
/* 遠くの丘・山並み（ジオラマの奥行き） */
{
  const hillCols=[0x5da85f,0x4f9e6a,0x6fb873,0x558f5e];
  [[-52,-62,34,13],[8,-70,44,17],[58,-58,32,12],[-72,-24,30,11],[74,-20,30,12],[-64,26,26,9],[66,30,28,10]]
  .forEach(([x,z,r,h],i)=>{
    const hill=mesh(lumpy(new THREE.SphereGeometry(1,26,16),0.06,i*3+1),
      bendify(new THREE.MeshStandardMaterial({color:hillCols[i%4],roughness:1}),{detail:0.09,rim:0.1}),x,-h*0.32,z,false);
    hill.scale.set(r,h,r*0.72); hill.receiveShadow=false;
    scene.add(hill);
    // 丘の木影ドット
    for(let j=0;j<14;j++){
      const a=rand(TAU), rr=rand(0.25,0.8);
      const tx=x+Math.cos(a)*r*rr, tz=z+Math.sin(a)*r*0.72*rr;
      const ty=h*Math.sqrt(Math.max(0,1-rr*rr))-h*0.32;
      const t=ball(clay(pick([0x3f9448,0x4fae52,0x5fbc5a])),rand(1.6,2.6),rand(1.8,2.8),rand(1.6,2.6),tx,ty+1.2,tz);
      t.castShadow=false; t.receiveShadow=false; scene.add(t);
    }
  });
}

/* ---------- 村の地形 ---------- */
/* フェーズ1: 歩行可能範囲 52×47 → 88×61（面積約2.2倍）＋室内9棟 */
const WORLD={minX:-44,maxX:44,minZ:-44,maxZ:24};
/* 北の丘の高台（見た目と歩行高さを一致させる）。坂は本通りと東の展望路 */
function groundY(x,z){
  if(z>=-30) return 0;
  const ramp=clamp((-30-z)/7,0,1);
  const onPath=Math.abs(x)<3.2||Math.abs(z+34)<2.6||x>18;
  return (onPath?ramp:clamp((-31.5-z)/3.5,0,1))*2.1;
}
const colliders=[]; // {x,z,r}
function addCollider(x,z,r){ colliders.push({x,z,r}); }
const worldGroup=new THREE.Group(); scene.add(worldGroup);

/* 地面: 頂点カラーで草・砂浜・道を描く */
function groundColor(x,z){
  // 南は砂浜→海
  if(z>17.5) return new THREE.Color(0xf2ddae);
  if(z>15.5) return new THREE.Color(0xe8d49a).lerp(new THREE.Color(0x8fce6e),(17.5-z)/2*0.55);
  // 広場（中央）
  const plazaD=Math.hypot(x,z-2);
  if(plazaD<5.4) return new THREE.Color(0xe9d9b8);
  // 道: 縦の本通りと横道
  if(Math.abs(x)<1.7 && z>-24 && z<17) return new THREE.Color(0xe6d3ac);
  if(Math.abs(z+7)<1.5 && Math.abs(x)<19) return new THREE.Color(0xe6d3ac);
  if(Math.abs(z-4)<1.4 && Math.abs(x)<19) return new THREE.Color(0xe6d3ac);
  // 川の土手
  if(Math.abs(z+20.5)<2.6) return new THREE.Color(0xdcc794);
  // 草地（まだら）
  const n=Math.sin(x*0.55)*Math.cos(z*0.48)+Math.sin((x+z)*0.23);
  const c=new THREE.Color(0x54b34a).lerp(new THREE.Color(0x84cc60),clamp(0.5+n*0.28,0,1));
  if(Math.sin(x*2.1+z*1.7)>0.86) c.lerp(new THREE.Color(0xb5e58e),0.5);
  return c;
}
{
  const geo=new THREE.PlaneGeometry(176,150,128,110);
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i)-12;
    pos.setZ(i,z);
    let y=groundY(x,z);
    // 支流の川床は滝つぼまで丘に埋めない
    if(z>=-40.5&&z<-22&&Math.abs(x-24)<2.3) y=-0.06;
    if(z<-44) y+=Math.min(3.2,(-44-z)*0.14);          // 村境の山なみ
    if(Math.abs(x)>45) y+=(Math.abs(x)-45)*0.09;      // 左右の丘
    if(z>18.2) y-=(z-18.2)*0.16; // 海へ沈む砂浜
    pos.setY(i,y);
  }
  geo.computeVertexNormals();
  const gtex=groundTexture();
  const ground=new THREE.Mesh(geo,bendify(new THREE.MeshStandardMaterial({
    map:gtex,bumpMap:gtex,bumpScale:0.55,roughness:0.98,
  }),{detail:0.028,rim:0.05,groundDetail:true}));
  window.__groundMat=ground.material;
  ground.receiveShadow=true; worldGroup.add(ground);
}
/* 海（南）＋ 川（北）＋ 池 */
const ripple={value:new THREE.Vector3(0,0,-10)};
function splashAt(point){
  ripple.value.set(point.x,point.z,timeUniform.value);
  AudioSys.splash();
}
const waterUniforms={uTime:timeUniform,uFocusZ:bendUniform,uBendAmt:bendAmtUniform,uSplash:ripple,uDeep:{value:new THREE.Color(0x1f7fb8)},
  uShallow:{value:new THREE.Color(0x63c7e0)},uNight:{value:0},uSunDir:{value:new THREE.Vector3(0.4,0.8,0.3)}};
function waterMat(kind=0){
  return new THREE.ShaderMaterial({transparent:true,
    uniforms:{...waterUniforms,uKind:{value:kind}},
    vertexShader:`varying vec3 vWp; uniform float uTime,uFocusZ,uBendAmt;
      void main(){
        vec3 p=position;
        vec4 wp=modelMatrix*vec4(p,1.0);
        wp.y += sin(wp.x*1.3+uTime*1.7)*sin(wp.z*1.6-uTime*1.3)*0.035;
        float dz=max(0.0,uFocusZ-wp.z);
        wp.y-=dz*dz*0.0031*uBendAmt;
        vWp=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:`varying vec3 vWp;
      uniform float uTime,uNight,uKind;
      uniform vec3 uDeep,uShallow,uSunDir,uSplash;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 p=vWp.xz;
        float n1=noise(p*1.15+vec2(uTime*0.32,uTime*0.18));
        float n2=noise(p*2.6-vec2(uTime*0.22,uTime*0.4));
        float n3=noise(p*6.5+vec2(-uTime*0.7,uTime*0.55));
        // 岸までの距離（海/川/池で切り替え）
        float shore;
        if(uKind<0.5) shore=vWp.z>100.0 ? length(p-vec2(0.,212.))-14.5 : vWp.z-17.35;
        else if(uKind<1.5) shore=1.95-abs(vWp.z+20.5);
        else if(uKind<2.5) shore=4.65-length(vWp.xz-vec2(-17.0,10.0));
        else if(uKind<3.5) shore=9.0;
        else if(uKind<4.5) shore=5.1-length(vWp.xz-vec2(-34.0,6.0));
        else shore=2.0-abs(vWp.x-24.0);
        float shallowK=1.0-smoothstep(0.0,3.2,shore);
        vec3 col=mix(uDeep,uShallow,clamp(0.22+n1*0.42+shallowK*0.5,0.0,1.0));
        // コースティクス風の光の網
        float caustic=pow(1.0-abs(n2*2.0-1.0),6.0)*0.22+pow(1.0-abs(n3*2.0-1.0),9.0)*0.16;
        col+=caustic*vec3(0.75,0.95,1.0)*(0.45+shallowK*0.8)*(1.0-uNight*0.75);
        // 太陽グリント
        vec3 V=normalize(cameraPosition-vWp);
        vec3 N=normalize(vec3((n2-0.5)*0.55,1.0,(n1-0.5)*0.55));
        float spec=pow(max(dot(reflect(-normalize(uSunDir),N),V),0.0),90.0);
        col+=spec*vec3(1.0,0.95,0.82)*(1.15-uNight*0.7);
        float fres=pow(1.0-clamp(dot(N,V),0.0,1.0),3.0);
        col=mix(col,vec3(0.72,0.88,0.97),fres*0.38*(1.0-uNight*0.6));
        // 岸の泡（寄せては返す帯）
        float foamBand=(1.0-smoothstep(0.12,0.85,shore))*(0.55+0.45*sin(shore*7.0-uTime*2.3+n2*3.0));
        float foam=smoothstep(0.62,0.95,foamBand+n3*0.35)*step(0.0,shore+0.4);
        col=mix(col,vec3(0.99),clamp(foam,0.0,1.0)*0.85);
        col=mix(col,col*vec3(0.3,0.42,0.68)+vec3(0.02,0.03,0.07),uNight);
        // 浮きの着水点から二重の波紋
        float age=uTime-uSplash.z;
        if(age<1.6 && uKind!=3.0){
          float d=length(p-uSplash.xy)-age*1.35;
          float ring=1.0-smoothstep(0.015,0.075,min(abs(d),abs(d+0.33)));
          col=mix(col,vec3(0.88,0.99,1.0),ring*(1.0-age/1.6)*0.86);
        }
        float alpha=mix(0.94,0.78,shallowK)+foam*0.2;
        gl_FragColor=vec4(col,clamp(alpha,0.0,0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
}
{
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(220,52,48,16),waterMat(0));
  sea.rotation.x=-Math.PI/2; sea.position.set(0,0.02,42); worldGroup.add(sea);
  const river=new THREE.Mesh(new THREE.PlaneGeometry(120,4.1,64,4),waterMat(1));
  river.rotation.x=-Math.PI/2; river.position.set(0,0.04,-20.5); worldGroup.add(river);
  const branch=new THREE.Mesh(new THREE.PlaneGeometry(4.3,21,4,32),waterMat(5));
  branch.rotation.x=-Math.PI/2; branch.position.set(24,0.05,-29.5); worldGroup.add(branch);
  const pond=new THREE.Mesh(new THREE.CircleGeometry(4.65,44),waterMat(2));
  pond.rotation.x=-Math.PI/2; pond.position.set(-17,0.04,10); worldGroup.add(pond);
  const pond2=new THREE.Mesh(new THREE.CircleGeometry(5.1,44),waterMat(4));
  pond2.rotation.x=-Math.PI/2; pond2.position.set(-34,0.04,6); worldGroup.add(pond2);
  // 池のふち
  [[-17,10,4.6],[-34,6,5.05]].forEach(([px,pz,pr])=>{
    const rim=mesh(new THREE.TorusGeometry(pr,0.32,10,44),clay(0xdcc794),px,0.05,pz);
    rim.rotation.x=Math.PI/2; rim.scale.z=0.45; worldGroup.add(rim);
  });
  // 滝（北の丘から支流へ）: 半透明の帯＋水しぶきの白い泡
  const fallMat=bendify(new THREE.MeshStandardMaterial({color:0xbfe9f7,transparent:true,opacity:0.72,
    roughness:0.15,emissive:0x6fb8d8,emissiveIntensity:0.35,side:THREE.DoubleSide}));
  const fall=new THREE.Mesh(new THREE.PlaneGeometry(3.4,4.6,1,8),fallMat);
  fall.position.set(24,1.55,-39.6); fall.rotation.x=0.32; worldGroup.add(fall);
  const fall2=fall.clone(); fall2.position.set(24,0.9,-38.9); fall2.scale.set(0.72,0.62,1);
  worldGroup.add(fall2);
  for(let i=0;i<9;i++){
    const foam=ball(clay(0xffffff),rand(0.4,0.8),0.22,rand(0.4,0.7),
      24+rand(-1.5,1.5),0.16,-38.2+rand(-0.7,0.7));
    foam.castShadow=false; worldGroup.add(foam);
  }
  // 崖の岩肌（北の高台の縁）
  for(let x=-42;x<=42;x+=3.4){
    if(Math.abs(x)<4||x>19) continue;
    const rock=mesh(lumpy(new THREE.DodecahedronGeometry(rand(1.2,1.9),1),0.09,x),
      clay(0x9a8a76),x+rand(-0.6,0.6),0.75,-30.6+rand(-0.4,0.4));
    rock.scale.y=0.95; rock.rotation.y=rand(TAU); worldGroup.add(rock);
  }
}
/* 橋（本川3本＋支流1本）と桟橋 */
const BRIDGES=[{x:0,z:-20.5,vertical:true},{x:-28,z:-20.5,vertical:true},
  {x:31,z:-20.5,vertical:true},{x:24,z:-28,vertical:false}];
function makeBridge(bx,bz,vertical){
  const g=new THREE.Group(); g.position.set(bx,0,bz);
  if(!vertical) g.rotation.y=Math.PI/2;
  const wood=clay(0xa9743f), wood2=clay(0xc08a4e);
  for(let i=0;i<9;i++){
    const t=i/8, z=lerp(-2.5,2.5,t), y=Math.sin(t*Math.PI)*0.85;
    const plank=box(i%2?wood:wood2,3.4,0.22,0.72,0,y+0.25,z);
    plank.rotation.x=Math.cos(t*Math.PI)*-0.42; g.add(plank);
  }
  [-1.75,1.75].forEach(x=>{
    for(let i=0;i<5;i++){ const t=i/4;
      g.add(cyl(wood,0.11,1.0,x,Math.sin(t*Math.PI)*0.85+0.75,lerp(-2.3,2.3,t))); }
    g.add(box(wood2,0.16,0.16,5.4,x,1.55,0));
  });
  worldGroup.add(g);
}
BRIDGES.forEach(b=>makeBridge(b.x,b.z,b.vertical));
/* 桟橋（東の浜から海へ。先で釣りができる） */
{
  const g=new THREE.Group(); g.position.set(31,0,19.5);
  for(let i=0;i<8;i++) g.add(box(i%2?clay(0xa9743f):clay(0xc08a4e),3.0,0.18,0.85,0,0.42,-2.6+i*0.92));
  [-1.35,1.35].forEach(x=>{ for(let i=0;i<4;i++)
    g.add(cyl(clay(0x8a5a38),0.13,1.1,x,-0.1,-2.4+i*2.1)); });
  g.add(box(clay(0xc08a4e),0.14,0.14,6.6,-1.45,1.05,0.6));
  g.add(box(clay(0xc08a4e),0.14,0.14,6.6,1.45,1.05,0.6));
  worldGroup.add(g);
}
function onBridge(x,z){
  return BRIDGES.some(b=>b.vertical
    ? Math.abs(x-b.x)<=2.1&&Math.abs(z-b.z)<2.7
    : Math.abs(z-b.z)<=2.1&&Math.abs(x-b.x)<2.7);
}
function onPier(x,z){ return Math.abs(x-31)<=1.7&&z>16.4&&z<23.4; }
function isWater(x,z){
  if(ISLAND_ON) return Math.hypot(x-0,z-212)>14.6;
  if(onBridge(x,z)||onPier(x,z)) return false;
  if(z>17.4) return true;                       // 海
  if(Math.abs(z+20.5)<1.9) return true;         // 本川
  if(Math.abs(x-24)<2.0&&z<-19&&z>-40) return true; // 東の支流
  if(Math.hypot(x+17,z-10)<4.7) return true;    // 池
  if(Math.hypot(x+34,z-6)<5.15) return true;    // 西の池
  return false;
}
function nearWater(x,z){
  for(const [dx,dz] of [[0,1.6],[0,-1.6],[1.6,0],[-1.6,0],[1.1,1.1],[-1.1,1.1],[1.1,-1.1],[-1.1,-1.1]])
    if(isWater(x+dx,z+dz)) return {x:x+dx,z:z+dz};
  return null;
}

/* ---------- 木・果物 ---------- */
const fruitTrees=[]; // {x,z,item,group,fruits:[mesh],hasFruit}
const allTrees=[];   // {x,z,group,fruit,choppable,hits,felled}
function makeTree(x,z,opts={}){
  const g=new THREE.Group(); g.position.set(x,groundY(x,z),z);
  if(opts.choppable) g.userData.noMerge=true;
  const trunk=mesh(lumpy(new THREE.CylinderGeometry(0.3,0.52,2.5,14,4),0.05,x),barkMat(),0,1.22,0);
  trunk.rotation.z=rand(-0.045,0.045); g.add(trunk);
  // 根の張り出し
  for(let i=0;i<4;i++){
    const a=i/4*TAU+rand(0.5);
    const root=ball(barkMat(),0.52,0.2,0.26,Math.cos(a)*0.48,0.1,Math.sin(a)*0.48);
    root.rotation.y=-a; g.add(root);
  }
  // 枝
  for(let i=0;i<3;i++){
    const a=i/3*TAU+rand(0.8);
    const branch=cyl(barkMat(),0.13,1.5,Math.cos(a)*0.55,2.65,Math.sin(a)*0.55,0.45);
    branch.rotation.set(Math.sin(a)*0.85,0,-Math.cos(a)*0.85);
    g.add(branch);
  }
  const greens=[0x3f9448,0x4fae52,0x5fbc5a,0x6fc463];
  const lm1=leafMat(pick(greens)), lm2=leafMat(pick(greens));
  if(opts.pine){
    [2.5,3.55,4.55,5.4].forEach((y,i)=>{
      const cone=mesh(lumpy(new THREE.ConeGeometry(1.85-i*0.4,2.1,18,3),0.07,i+x),leafMat(0x3e7d52),0,y,0);
      g.add(cone);
      // 雪のような明るい縁（昼の光の当たり）
      const tip=ball(leafMat(0x5da873),0.5-i*0.08,0.3,0.5-i*0.08,0.3,y+0.55,0.25);
      g.add(tip);
    });
  }else{
    const blobs=randi(5,6);
    for(let i=0;i<blobs;i++){
      const a=i/blobs*TAU+rand(0.7), r=i===0?0:rand(0.75,1.35);
      const b=ball(i%2?lm1:lm2,rand(1.05,1.55),rand(0.92,1.3),rand(1.05,1.55),
        Math.cos(a)*r,3.25+rand(-0.3,0.7)+(i===0?0.62:0),Math.sin(a)*r);
      b.geometry=lumpy(new THREE.SphereGeometry(1,13,10),0.075,x*3+i*7);
      g.add(b);
    }
    // 木漏れ日の明るい葉クラスタ
    for(let i=0;i<4;i++){
      const a=rand(TAU);
      const hl=ball(leafMat(0x8fd86e),rand(0.5,0.8),rand(0.4,0.6),rand(0.5,0.8),
        Math.cos(a)*rand(0.9,1.5),rand(3.7,4.6),Math.sin(a)*rand(0.9,1.5));
      g.add(hl);
    }
  }
  worldGroup.add(g); addCollider(x,z,0.55);
  const treeRec={x,z,group:g,fruit:opts.fruit||null,choppable:!!opts.choppable,hits:0,felled:false,shakeT:0};
  allTrees.push(treeRec);
  if(opts.fruit){
    // 幹・葉は静的結合し、実だけ個別に残す（ドローコール対策）
    const fruits=[];
    const fc=opts.fruit==='fruit_mikan'?0xf58a2a:opts.fruit==='fruit_ringo'?0xe5453c:0xf6a8bc;
    const fruitMat=bendify(new THREE.MeshStandardMaterial({color:fc,roughness:0.32}),{rim:0.3,detail:0.02});
    for(let i=0;i<3;i++){
      const a=rand(TAU);
      const fg=new THREE.Group(); fg.userData.noMerge=true;
      fg.position.set(Math.cos(a)*1.5,rand(2.35,3.15),Math.sin(a)*1.5);
      const f=ball(fruitMat,0.27,0.26,0.27,0,0,0); fg.add(f);
      fg.add(cyl(clay(0x6e4f33),0.035,0.22,0,0.3,0));
      const lf=ball(leafMat(0x4fae52),0.2,0.06,0.11,0.16,0.36,0); lf.rotation.z=-0.5; fg.add(lf);
      const hl=ball(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.55}),
        0.07,0.1,0.04,-0.11,0.12,0.22); hl.castShadow=false; fg.add(hl);
      g.add(fg); fruits.push(fg);
    }
    const ft={x,z,item:opts.fruit,group:g,fruits,hasFruit:true,shakeT:0};
    fruitTrees.push(ft); treeRec.fruitTree=ft;
  }
  return g;
}
const treeSpots=[
  [-21,-13],[-19,-3],[-22,7],[-20,14.5],[-11,13.5],[-6,15],[7,14.5],[13,13],[20,14],[22,6],
  [21,-4],[19,-13],[11,-12.5],[-11,-12],[-5,-17.5],[6,-17],[17,8.5],[-18,-17],[23,-17],[-23,-8],
  [4,8.5],[-4.5,9.5],[18,-1],[-19,11],
];
treeSpots.forEach(([x,z],i)=>{
  const fruit=i%3===0?pick(['fruit_mikan','fruit_ringo','fruit_momo']):null;
  makeTree(x+rand(-0.7,0.7),z+rand(-0.7,0.7),{fruit,pine:i%5===4});
});
/* 新区画の木: 西の森（針葉樹中心・斧で切れる木あり）／東の果樹園／北の丘 */
const westForest=[[-38,-14],[-33,-15],[-41,-8],[-36,-3],[-42,2],[-39,11],[-31,13],[-42,14],
  [-30,-12],[-37,-17],[-26,9],[-25,-15]];
westForest.forEach(([x,z],i)=>{
  makeTree(x+rand(-0.6,0.6),z+rand(-0.6,0.6),
    {pine:i%3!==2,choppable:i%2===0,fruit:i===5?'fruit_ringo':null});
});
const orchard=[[36,1],[40,1],[36,-2.5],[40,-2.5],[38,12.5],[42,8],[34,13.5],[41,14]];
orchard.forEach(([x,z],i)=>{
  makeTree(x,z,{fruit:['fruit_mikan','fruit_ringo','fruit_momo'][i%3]});
});
const eastTrees=[[27,8],[42,-13],[38,-15],[27,-14],[42,3]];
eastTrees.forEach(([x,z],i)=>makeTree(x,z,{pine:i%2===0,choppable:i===1}));
const hillTrees=[[-14,-36],[-8,-40],[8,-39],[14,-36],[-20,-38],[18,-41],[-4,-42],[6,-34.5]];
hillTrees.forEach(([x,z],i)=>makeTree(x,z,{pine:i%3===0,choppable:i===2}));
/* 丘の上の大木（シンボルツリー） */
{
  const g=makeTree(0,-27.5,{});
  g.scale.setScalar(1.85);
}
/* 草・花（クロスクワッド草＋花びら花・インスタンシング・風シェーダ） */
{
  const dummy=new THREE.Object3D(), col=new THREE.Color();
  const onGrass=(x,z)=>!(Math.abs(x-farm.x)<3.3&&Math.abs(z-farm.z)<2.4)&&!isWater(x,z)&&z<15.2&&Math.hypot(x,z-2)>6.3&&
    !(Math.abs(x)<2.1&&z>-38&&z<17)&&!(Math.abs(z+7)<1.9&&Math.abs(x)<43)&&
    !(Math.abs(z-4)<1.8&&Math.abs(x)<43)&&!(Math.abs(x+28)<1.8&&z>-18&&z<15)&&
    !(Math.abs(x-31)<1.8&&z>-18&&z<15);
  // 草: 2枚交差クワッド＋アルファ草テクスチャ、頂点シェーダで風に揺れる
  const quad1=new THREE.PlaneGeometry(0.85,0.62); quad1.translate(0,0.3,0);
  const quad2=quad1.clone(); quad2.rotateY(Math.PI/2);
  const bladeGeo=mergeGeos([quad1,quad2]);
  const GRASS_N=11500;
  const grassMat=bendify(new THREE.MeshStandardMaterial({
    map:grassBladeTexture(),alphaTest:0.42,side:THREE.DoubleSide,roughness:1,
  }),{wind:0.09,detail:0.02,rim:0.3});
  const grass=new THREE.InstancedMesh(bladeGeo,grassMat,GRASS_N);
  let placed=0,guard=0;
  while(placed<GRASS_N&&guard++<160000){
    const x=rand(-44,44),z=rand(-43,16);
    if(!onGrass(x,z)) continue;
    dummy.position.set(x,groundY(x,z),z);
    dummy.rotation.set(0,rand(TAU),0);
    const s=rand(0.65,1.2); dummy.scale.set(s,s*rand(0.7,1.05),s);
    dummy.updateMatrix();
    grass.setMatrixAt(placed,dummy.matrix);
    grass.setColorAt(placed,col.setHSL(0.285+rand(-0.035,0.035),0.55,rand(0.52,0.7)));
    placed++;
  }
  grassTotal=placed; grassMesh=grass;
  grass.count=Math.floor(placed*[1,0.75,0.5,0.32][Quality.level]);
  grass.receiveShadow=true;
  worldGroup.add(grass);

  // 花: 花びら5枚＋中心＋茎＋葉を別インスタンスで
  const FLOWER_N=620;
  const petalGeo=new THREE.SphereGeometry(1,7,5); petalGeo.scale(0.13,0.045,0.19);
  const petals=new THREE.InstancedMesh(petalGeo,
    bendify(new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.75}),{rim:0.25,detail:0.02}),FLOWER_N*5);
  const centerGeo=new THREE.SphereGeometry(0.085,8,6); centerGeo.scale(1,0.62,1);
  const centers=new THREE.InstancedMesh(centerGeo,clay(0xffd94d),FLOWER_N);
  const stemGeo=new THREE.CylinderGeometry(0.028,0.042,0.42,6); stemGeo.translate(0,0.21,0);
  const stems=new THREE.InstancedMesh(stemGeo,clay(0x4f9e4d),FLOWER_N);
  const leafGeo=new THREE.SphereGeometry(1,7,5); leafGeo.scale(0.16,0.04,0.09);
  const fleaves=new THREE.InstancedMesh(leafGeo,clay(0x5fb357),FLOWER_N*2);
  const petalCols=[0xff8fab,0xffd166,0xffffff,0xc39bd3,0xff6b6b,0x7fd4e8,0xffa8c5,0xf6e27a];
  placed=0; guard=0;
  while(placed<FLOWER_N&&guard++<20000){
    // 花壇の近くに寄せる
    let x,z;
    if(Math.random()<0.55){
      const bed=pick([[-6.5,11.8],[7.5,12.2],[-13,-1.6],[13,-3.4],[-15,8.6],[15,7.6],[-8,-10.4],[9,-11.4],
        [36,8],[38,6],[34,10],[-34,-1],[31,-11],[-28,12]]);
      x=bed[0]+rand(-2.6,2.6); z=bed[1]+rand(-1.4,1.4);
    }else{ x=rand(-43,43); z=rand(-42,15); }
    if(!onGrass(x,z)&&Math.random()<0.7) continue;
    if(isWater(x,z)) continue;
    const gy=groundY(x,z);
    const s=rand(0.85,1.45), rot=rand(TAU), pc=pick(petalCols);
    dummy.position.set(x,gy,z); dummy.rotation.set(0,rot,0); dummy.scale.set(s,s,s);
    dummy.updateMatrix(); stems.setMatrixAt(placed,dummy.matrix);
    dummy.position.set(x,gy+0.44*s,z); dummy.updateMatrix();
    centers.setMatrixAt(placed,dummy.matrix);
    for(let k=0;k<5;k++){
      const a=rot+k/5*TAU;
      dummy.position.set(x+Math.cos(a)*0.16*s,gy+0.42*s,z+Math.sin(a)*0.16*s);
      dummy.rotation.set(0.35,-a+Math.PI/2,0);
      dummy.scale.set(s,s,s); dummy.updateMatrix();
      petals.setMatrixAt(placed*5+k,dummy.matrix);
      petals.setColorAt(placed*5+k,col.set(pc).offsetHSL(0,0,rand(-0.03,0.03)));
    }
    for(let k=0;k<2;k++){
      const a=rot+k*2.4+0.8;
      dummy.position.set(x+Math.cos(a)*0.14*s,gy+0.16*s,z+Math.sin(a)*0.14*s);
      dummy.rotation.set(0.5,-a,0.4); dummy.scale.set(s,s,s); dummy.updateMatrix();
      fleaves.setMatrixAt(placed*2+k,dummy.matrix);
    }
    placed++;
  }
  petals.count=placed*5; centers.count=placed; stems.count=placed; fleaves.count=placed*2;
  worldGroup.add(petals,centers,stems,fleaves);

  // 低木・茂み
  const bushSpots=[[-10,2.5],[10.5,1.5],[-4,-4.8],[5,-5.2],[-18,-13],[18,-12],[-21,10],[21,9],
    [-11,-18],[12,-18.2],[-3,14.6],[4.2,14.4],[-15.5,-8.5],[16,-6],[0,-25.5],[-19,15],[20,15.2],
    [-32,-10],[-40,7],[34,-13],[40,11],[-12,-35],[12,-37],[28,13],[-26,14]];
  bushSpots.forEach(([x,z],bi)=>{
    const g=new THREE.Group(); g.position.set(x,groundY(x,z),z);
    const n=randi(3,5);
    for(let i=0;i<n;i++){
      const b=ball(leafMat(pick([0x3f9448,0x4fae52,0x5fbc5a])),
        rand(0.65,1.0),rand(0.55,0.85),rand(0.65,1.0),rand(-0.7,0.7),rand(0.45,0.8),rand(-0.55,0.55));
      b.geometry=lumpy(new THREE.SphereGeometry(1,13,10),0.08,bi*5+i);
      g.add(b);
    }
    for(let i=0;i<7;i++){
      const a=rand(TAU);
      g.add(ball(clay(pick([0xff8fab,0xffffff,0xffd166])),0.09,0.09,0.09,
        Math.cos(a)*rand(0.5,1.0),rand(0.7,1.25),Math.sin(a)*rand(0.5,0.9)));
    }
    worldGroup.add(g); addCollider(x,z,1.05);
  });
}
/* ジオメトリ結合ヘルパ（属性を揃えて連結） */
function mergeGeos(geos){
  const pos=[],nor=[],uv=[],idx=[]; let base=0;
  geos.forEach(g=>{
    const pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;
    for(let i=0;i<pa.count;i++){
      pos.push(pa.getX(i),pa.getY(i),pa.getZ(i));
      nor.push(na.getX(i),na.getY(i),na.getZ(i));
      uv.push(ua?ua.getX(i):0,ua?ua.getY(i):0);
    }
    if(g.index) for(let i=0;i<g.index.count;i++) idx.push(base+g.index.getX(i));
    else for(let i=0;i<pa.count;i++) idx.push(base+i);
    base+=pa.count;
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  return geo;
}
/* 岩・きのこ・貝がら・化石スポット */
const pickups=[]; // {x,z,item,group,taken}
function addPickup(x,z,item,build){
  const g=new THREE.Group(); g.position.set(x,groundY(x,z),z); g.userData.noMerge=true; build(g);
  worldGroup.add(g); const p={x,z,item,group:g,taken:false}; pickups.push(p); return p;
}
[[-9,16.8],[3,17.2],[12,16.6],[19,17.1],[-16,17.3],[-28,16.9],[26,17.2],[38,16.7],[-38,17.1]].forEach(([x,z])=>{
  addPickup(x,z,'shell',g=>{
    const s=ball(clay(0xffe3ec),0.3,0.16,0.26,0,0.1,0); s.rotation.y=rand(TAU); g.add(s);
    g.add(ball(clay(0xffb7cd),0.18,0.1,0.16,0.16,0.12,0.1));
  });
});
[[-20,-10],[14,-14],[-7,12],[-36,-8],[-31,-4],[39,-10],[-10,-36]].forEach(([x,z])=>{
  addPickup(x,z,'kinoko',g=>{
    g.add(cyl(clay(0xfff3dd),0.13,0.3,0,0.15,0));
    const cap=ball(clay(0xe56b6f),0.34,0.22,0.34,0,0.36,0); g.add(cap);
    g.add(ball(clay(0xffffff),0.07,0.05,0.07,0.14,0.48,0.1));
    g.add(ball(clay(0xffffff),0.05,0.04,0.05,-0.15,0.45,-0.06));
  });
});
const fossilSpots=[[-12,-10.5],[16,10.5],[-3,-14],[21,-10],[-34,-12],[36,-13],[-6,-37],[17,-34]];
fossilSpots.forEach(([x,z],i)=>{
  const g=new THREE.Group(); g.position.set(x,groundY(x,z),z); g.userData.noMerge=true;
  const crack=mesh(new THREE.CircleGeometry(0.55,18),new THREE.MeshStandardMaterial({color:0x9a7a52,roughness:1}),0,0.03,0,false);
  crack.rotation.x=-Math.PI/2; crack.receiveShadow=true; g.add(crack);
  for(let j=0;j<3;j++) g.add(ball(clay(0x7d6242),0.16,0.07,0.1,rand(-0.3,0.3),0.05,rand(-0.3,0.3)));
  const sparkle=ball(new THREE.MeshBasicMaterial({color:0xfff2a8}),0.09,0.09,0.09,0,0.5,0);
  sparkle.castShadow=false; g.add(sparkle);
  worldGroup.add(g);
  pickups.push({x,z,item:'fossil',group:g,taken:false,fossilIndex:i,sparkle,dig:true});
});
/* 埋蔵物スポット（スコップで掘る。日替わりで復活） */
const buriedSpots=[[-24,1],[26,1],[-2,13],[12,-17],[-38,13],[40,5]];
buriedSpots.forEach(([x,z],i)=>{
  const g=new THREE.Group(); g.position.set(x,groundY(x,z),z); g.userData.noMerge=true;
  const crack=mesh(new THREE.CircleGeometry(0.5,18),new THREE.MeshStandardMaterial({color:0x8a6a44,roughness:1}),0,0.03,0,false);
  crack.rotation.x=-Math.PI/2; crack.receiveShadow=true; g.add(crack);
  const sparkle=ball(new THREE.MeshBasicMaterial({color:0xffd94d}),0.1,0.1,0.1,0,0.5,0);
  sparkle.castShadow=false; g.add(sparkle);
  worldGroup.add(g);
  pickups.push({x,z,item:'moneybag',group:g,taken:false,buriedIndex:i,sparkle,dig:true,buried:true});
});
[[-23,2],[23,11],[-14,-18.5],[24,-14],[10,16],[-41,-2],[43,-6],[-18,-39],[20,-37]].forEach(([x,z])=>{
  const rock=mesh(lumpy(new THREE.DodecahedronGeometry(rand(0.7,1.1),1),0.08,x),clay(0xa8a29a),x,groundY(x,z)+0.42,z);
  rock.scale.y=0.72; rock.rotation.y=rand(TAU); worldGroup.add(rock); addCollider(x,z,0.95);
});

/* ---------- 家・お店 ---------- */
const doors=[]; // {x,z,kind:'home'|'shop'|'villager',id,label}
const smokeOrigins=[];
function makeWindow(parent,wx,wy,wz,w=1.06,h=1.06,curtain=0xffb7cd){
  const wood=woodMat(0x9a6a42);
  parent.add(box(wood,w+0.22,h+0.22,0.14,wx,wy,wz));
  const winMat=bendify(new THREE.MeshStandardMaterial({
    color:0xa8d8ee,roughness:0.12,metalness:0.05,emissive:0x000000,
    envMapIntensity:1.4,
  }),{detail:0,rim:0.35});
  windowMats.push(winMat);
  const win=box(winMat,w,h,0.1,wx,wy,wz+0.05); win.castShadow=false; parent.add(win);
  // カーテン（両脇）
  const curMat=fabricMat('stripe',curtain,0xffffff);
  [-1,1].forEach(s=>{
    const cur=ball(curMat,w*0.2,h*0.52,0.09,wx+s*w*0.36,wy,wz+0.12);
    cur.castShadow=false; parent.add(cur);
  });
  parent.add(box(wood,0.08,h,0.12,wx,wy,wz+0.1));
  parent.add(box(wood,w,0.08,0.12,wx,wy,wz+0.1));
  // 窓台
  parent.add(box(wood,w+0.34,0.13,0.34,wx,wy-h/2-0.14,wz+0.1));
  return winMat;
}
function makeHouse(x,z,wallColor,roofColor,doorInfo,scale=1){
  const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(scale);
  const wall=wallMat(wallColor), roof=roofMat(roofColor), wood=woodMat(0x9a6a42);
  // 石の基礎
  g.add(box(stoneMat(0xb8b0a2,[3,1]),4.85,0.55,4.45,0,0.27,0));
  const body=box(wall,4.6,3.1,4.2,0,2.02,0); g.add(body);
  // 角柱・梁
  [[-2.28,-2.08],[2.28,-2.08],[-2.28,2.08],[2.28,2.08]].forEach(([cx,cz])=>{
    g.add(box(wood,0.3,3.2,0.3,cx,2.02,cz));
  });
  g.add(box(wood,4.85,0.3,0.24,0,3.5,2.12));
  g.add(box(wood,4.85,0.3,0.24,0,3.5,-2.12));
  // 切妻（妻壁の三角）
  const gableShape=new THREE.Shape();
  gableShape.moveTo(-2.3,0); gableShape.lineTo(2.3,0); gableShape.lineTo(0,1.55); gableShape.closePath();
  const gableGeo=new THREE.ExtrudeGeometry(gableShape,{depth:0.24,bevelEnabled:false});
  [-2.1,1.86].forEach(gz=>{
    const gable=mesh(gableGeo,wall,0,3.57,gz); g.add(gable);
  });
  // 瓦屋根（厚み＋軒の縁取り）
  const roofL=box(roof,5.5,0.3,3.25,0,4.42,1.22); roofL.rotation.x=0.72; g.add(roofL);
  const roofR=box(roof,5.5,0.3,3.25,0,4.42,-1.22); roofR.rotation.x=-0.72; g.add(roofR);
  const eaveL=box(wood,5.55,0.22,0.3,0,3.62,2.42); g.add(eaveL);
  const eaveR=box(wood,5.55,0.22,0.3,0,3.62,-2.42); g.add(eaveR);
  const ridge=cyl(roof,0.36,5.5,0,5.22,0); ridge.rotation.z=Math.PI/2; g.add(ridge);
  for(let i=-2;i<=2;i++) g.add(ball(roof,0.2,0.2,0.2,i*1.15,5.3,0));
  // ドア（木目＋パネル＋リース＋小窓）
  const doorMat=texMat('door'+roofColor,doorTexture(0x8a5a38),{rough:0.85,bump:0.8});
  g.add(box(wood,1.34,2.3,0.18,0,1.62,2.12));
  const door=box(doorMat,1.08,2.08,0.14,0,1.56,2.2); g.add(door);
  const arch=ball(doorMat,0.54,0.4,0.09,0,2.6,2.2); g.add(arch);
  const dwin=ball(bendify(new THREE.MeshStandardMaterial({color:0xcdeefb,roughness:0.15,emissive:0x000000}),{rim:0.3}),
    0.24,0.24,0.06,0,2.18,2.3);
  dwin.castShadow=false; g.add(dwin); windowMats.push(dwin.material);
  const knob=ball(bendify(new THREE.MeshStandardMaterial({color:0xd9a83c,roughness:0.3,metalness:0.75}),{rim:0.4}),
    0.1,0.1,0.1,0.38,1.5,2.32); g.add(knob);
  const wreath=mesh(new THREE.TorusGeometry(0.3,0.11,10,22),leafMat(0x3f9448),0,1.72,2.34);
  g.add(wreath);
  for(let i=0;i<6;i++){
    const a=i/6*TAU;
    g.add(ball(clay(pick([0xe5453c,0xffd166,0xff8fab])),0.07,0.07,0.07,
      Math.cos(a)*0.3,1.72+Math.sin(a)*0.3,2.44));
  }
  // 窓＋雨戸＋花箱
  [-1.55,1.55].forEach(wx=>{
    makeWindow(g,wx,2.25,2.12,1.0,1.05,pick([0xffb7cd,0xa8d8ee,0xffe29a]));
    [-1,1].forEach(s=>{
      const shutter=box(fabricMat('stripe',roofColor,0xffffff),0.42,1.24,0.09,wx+s*0.82,2.25,2.16);
      g.add(shutter);
    });
    g.add(box(wood,1.24,0.34,0.46,wx,1.52,2.36));
    for(let i=0;i<4;i++){
      const fx=wx-0.45+i*0.3;
      g.add(ball(leafMat(0x4fae52),0.17,0.14,0.17,fx,1.76,2.38));
      g.add(ball(clay(pick([0xff8fab,0xffd166,0xff6b6b,0xffffff])),0.11,0.1,0.11,fx,1.9,2.42));
    }
  });
  // 側面の小窓
  const sideWin=box(wood,0.14,0.95,0.95,2.32,2.3,0); g.add(sideWin);
  // 煙突（レンガ＋煙の発生点）
  g.add(box(stoneMat(0xb0765a,[1,2]),0.66,1.7,0.66,1.55,5.0,-0.7));
  g.add(box(clay(0x8a6a52),0.86,0.26,0.86,1.55,5.92,-0.7));
  smokeOrigins.push(new THREE.Vector3(x+1.55*scale,6.1*scale,z-0.7*scale));
  // 玄関ステップ・マット・ポスト・植木鉢
  g.add(box(stoneMat(0xc9c2b4,[2,1]),1.9,0.22,0.85,0,0.42,2.55));
  g.add(box(stoneMat(0xbfb7a8,[2,1]),2.2,0.2,1.05,0,0.16,2.72));
  const mat=box(fabricMat('stripe',0xe56b6f,0xfff3dd),1.4,0.07,0.8,0,0.56,2.5); g.add(mat);
  g.add(cyl(wood,0.09,1.0,1.95,0.5,2.75));
  const postBox=box(clay(roofColor),0.66,0.54,0.52,1.95,1.24,2.75); g.add(postBox);
  const postRoof=mesh(new THREE.CylinderGeometry(0.36,0.36,0.68,14,1,false,0,Math.PI),clay(roofColor),1.95,1.5,2.75);
  postRoof.rotation.z=Math.PI/2; postRoof.rotation.y=Math.PI/2; g.add(postRoof);
  const flag=box(clay(0xe5453c),0.08,0.42,0.2,2.32,1.5,2.75); flag.rotation.z=-0.5; g.add(flag);
  [-1.15,1.15].forEach(px=>{
    g.add(cyl(clay(0xc46a4a),0.34,0.5,px,0.25,2.6,0.78));
    g.add(ball(leafMat(0x4fae52),0.4,0.34,0.4,px,0.72,2.6));
    for(let i=0;i<4;i++) g.add(ball(clay(pick([0xff8fab,0xffd166])),0.09,0.09,0.09,
      px+rand(-0.28,0.28),0.92,2.6+rand(-0.24,0.24)));
  });
  worldGroup.add(g);
  addCollider(x,z,2.95*scale);
  if(doorInfo) doors.push({x,z:z+3.35*scale,...doorInfo});
  return g;
}
const windowMats=[];
const homeGroup=makeHouse(-6.5,7.5,0xfff1d6,0xe56b6f,{kind:'home',label:'じぶんの家'});
homeGroup.scale.setScalar(1+(S.houseLevel||0)*0.09);
VILLAGERS.forEach((v,i)=>{
  const roofs=[0x7ec8e3,0x5da85f,0xffb84d,0x9b7ec8,0xf2a7bb,0x4fb3a9];
  const walls=[0xffffff,0xf6e3c2,0xfff6c9,0xe8dcc8,0xfdfdfd,0xffe8d6];
  makeHouse(v.home[0],v.home[1],walls[i],roofs[i],{kind:'villager',id:v.id,label:v.name+'の家'},0.88);
});
/* お店「うみかぜ商店」 */
{
  const g=new THREE.Group(); g.position.set(7.5,0,7.5);
  g.add(box(stoneMat(0xb8b0a2,[4,1]),6.5,0.55,4.9,0,0.27,0));
  g.add(box(wallMat(0xd8ecf7),6.2,3.6,4.6,0,2.3,0));
  [[-3.05,-2.25],[3.05,-2.25],[-3.05,2.25],[3.05,2.25]].forEach(([cx,cz])=>{
    g.add(box(woodMat(0x7a5a3c),0.34,3.7,0.34,cx,2.3,cz));
  });
  const gableShape=new THREE.Shape();
  gableShape.moveTo(-3.1,0); gableShape.lineTo(3.1,0); gableShape.lineTo(0,1.7); gableShape.closePath();
  const gableGeo=new THREE.ExtrudeGeometry(gableShape,{depth:0.26,bevelEnabled:false});
  [-2.3,2.04].forEach(gz=>g.add(mesh(gableGeo,wallMat(0xd8ecf7),0,4.1,gz)));
  const roofL=box(roofMat(0x3e7d46),7.0,0.32,3.55,0,5.0,1.32); roofL.rotation.x=0.68; g.add(roofL);
  const roofR=box(roofMat(0x3e7d46),7.0,0.32,3.55,0,5.0,-1.32); roofR.rotation.x=-0.68; g.add(roofR);
  const ridge=cyl(roofMat(0x3e7d46),0.38,7.0,0,5.88,0); ridge.rotation.z=Math.PI/2; g.add(ridge);
  g.add(box(woodMat(0x7a5a3c),7.05,0.24,0.32,0,4.16,2.62));
  // 日よけ（ストライプ＋スカラップ縁）
  const awningMat=fabricMat('stripe',0xe56b6f,0xffffff);
  const awning=box(awningMat,6.0,0.1,1.85,0,3.42,3.05); awning.rotation.x=0.46; g.add(awning);
  for(let i=0;i<10;i++){
    const sc=ball(awningMat,0.3,0.2,0.12,-2.7+i*0.6,3.02,3.82); g.add(sc);
  }
  [-2.85,2.85].forEach(px=>{
    const pole=cyl(woodMat(0x9a6a42),0.07,3.0,px,1.5,3.75); g.add(pole);
  });
  // ショーウィンドウ（商品が見える）
  [-1.95,1.95].forEach(wx=>{
    makeWindow(g,wx,2.0,2.32,1.65,1.65,0xffe29a);
    // 陳列品
    for(let i=0;i<3;i++){
      g.add(ball(clay(pick([0xf58a2a,0xe5453c,0x7ec8e3,0xffd166])),0.17,0.17,0.17,
        wx-0.45+i*0.45,1.42,2.52));
    }
    g.add(box(woodMat(0xc08a4e),1.5,0.14,0.5,wx,1.24,2.5));
  });
  // ドア
  g.add(box(woodMat(0x9a6a42),1.5,2.6,0.18,0,1.82,2.32));
  g.add(box(texMat('doorshop',doorTexture(0x5d8a4a),{rough:0.85,bump:0.8}),1.24,2.38,0.14,0,1.74,2.4));
  g.add(ball(bendify(new THREE.MeshStandardMaterial({color:0xd9a83c,roughness:0.3,metalness:0.75}),{rim:0.4}),
    0.11,0.11,0.11,0.46,1.7,2.52));
  const shopWin=ball(bendify(new THREE.MeshStandardMaterial({color:0xcdeefb,roughness:0.15,emissive:0x000000}),{rim:0.3}),
    0.3,0.3,0.06,0,2.45,2.5);
  shopWin.castShadow=false; g.add(shopWin); windowMats.push(shopWin.material);
  // 看板（文字テクスチャ）
  const signMat=texMat('signshop',signTexture('うみかぜ商店','まいにち 7:00 - 22:00'),{rough:0.8,bump:0.2});
  const sign=box(signMat,3.6,1.3,0.18,0,4.55,2.62); g.add(sign);
  g.add(box(woodMat(0x8a5a38),3.85,0.2,0.3,0,5.28,2.62));
  // 店先: 木箱・樽・植木鉢・ベンチ
  [[-2.6,3.5],[2.6,3.5]].forEach(([cx,cz])=>{
    g.add(box(woodMat(0xc08a4e),1.15,0.72,1.15,cx,0.36,cz));
    g.add(box(woodMat(0xa9743f),1.22,0.16,1.22,cx,0.78,cz));
    for(let i=0;i<5;i++) g.add(ball(clay(pick([0xf58a2a,0xe5453c,0xf6a8bc])),0.2,0.2,0.2,
      cx+rand(-0.32,0.32),0.98,cz+rand(-0.32,0.32)));
  });
  const barrel=cyl(woodMat(0xa9743f,[3,1]),0.52,1.05,-3.6,0.53,3.1,0.82); g.add(barrel);
  [0.22,0.85].forEach(by=>{
    const hoop=mesh(new THREE.TorusGeometry(0.5,0.045,8,24),clay(0x6e6258),-3.6,by,3.1);
    hoop.rotation.x=Math.PI/2; g.add(hoop);
  });
  smokeOrigins.push(new THREE.Vector3(9.2,6.3,6.6));
  g.add(box(stoneMat(0xb0765a,[1,2]),0.66,1.6,0.66,1.7,5.6,-0.9));
  worldGroup.add(g); addCollider(7.5,7.5,3.6);
  doors.push({x:7.5,z:10.9,kind:'shop',label:'うみかぜ商店'});
}
/* 駅・役場・テント・導入キャラ（本家式の開始構成用） */
let stationSignMat=null;
{
  // 駅（北のはずれ、川の橋の先）
  const st=new THREE.Group(); st.position.set(0,0,-25.5);
  st.add(box(stoneMat(0xb8b0a2,[6,1]),11,0.5,3.4,0,0.25,0.6)); // ホーム
  st.add(box(clay(0xfff3d6),11,0.12,0.5,0,0.54,2.05)); // 白線
  // 線路
  [-0.75,0.75].forEach(dz=>{
    const rail=box(bendify(new THREE.MeshStandardMaterial({color:0x9aa4ac,roughness:0.35,metalness:0.7}),{rim:0.3}),
      34,0.1,0.12,0,0.16,-2.6+dz); st.add(rail);
  });
  for(let i=-16;i<=16;i+=2) st.add(box(woodMat(0x6e4f33),0.5,0.09,2.3,i,0.06,-2.6));
  st.add(box(woodMat(0x8a6a4a),34,0.06,3.1,0,0.02,-2.6));
  // 駅舎
  const hall=new THREE.Group(); hall.position.set(-3.4,0,1.2); st.add(hall);
  hall.add(box(wallMat(0xfdf3da),4.6,3.1,3.2,0,2.0,0));
  const roofL2=box(roofMat(0x5d8a4a),5.4,0.3,2.5,0,3.95,0.85); roofL2.rotation.x=0.62; hall.add(roofL2);
  const roofR2=box(roofMat(0x5d8a4a),5.4,0.3,2.5,0,3.95,-0.85); roofR2.rotation.x=-0.62; hall.add(roofR2);
  const ridge2=cyl(roofMat(0x5d8a4a),0.3,5.4,0,4.55,0); ridge2.rotation.z=Math.PI/2; hall.add(ridge2);
  hall.add(box(woodMat(0x9a6a42),1.3,2.3,0.16,0,1.6,1.62));
  makeWindow(hall,-1.5,2.2,1.62,1.0,1.0,0xffe29a);
  makeWindow(hall,1.5,2.2,1.62,1.0,1.0,0xffe29a);
  // 駅名標（村名が決まったら差し替える）
  stationSignMat=texMat('stationsign',signTexture(villageName()+'駅','ようこそ'),{rough:0.8,bump:0.2});
  const ssign=box(stationSignMat,3.4,1.05,0.16,2.6,2.9,1.4); st.add(ssign);
  [-1.2,1.2].forEach(dx=>st.add(cyl(woodMat(0x6e4f33),0.09,2.9,2.6+dx,1.45,1.4)));
  // ベンチと時計
  const benchS=new THREE.Group(); benchS.position.set(3.2,0.5,1.6); st.add(benchS);
  benchS.add(box(woodMat(0xc08a4e),2.2,0.14,0.55,0,0.55,0));
  benchS.add(box(woodMat(0xc08a4e),2.2,0.5,0.12,0,0.95,0.26));
  worldGroup.add(st); addCollider(-3.4,-24.3,2.6);
  doors.push({x:0,z:-22.6,kind:'station',label:'えき'});
}
{
  // 役場（西の丘側、時計塔付き）
  const th=new THREE.Group(); th.position.set(-18,0,-13);
  th.add(box(stoneMat(0xb8b0a2,[5,1]),7.4,0.55,5.4,0,0.27,0));
  th.add(box(wallMat(0xf6e8d2),6.8,4.0,4.8,0,2.5,0));
  [[-3.3,-2.3],[3.3,-2.3],[-3.3,2.3],[3.3,2.3]].forEach(([cx,cz])=>{
    th.add(box(woodMat(0x7a5a3c),0.36,4.1,0.36,cx,2.5,cz));
  });
  const gableShape2=new THREE.Shape();
  gableShape2.moveTo(-3.4,0); gableShape2.lineTo(3.4,0); gableShape2.lineTo(0,1.9); gableShape2.closePath();
  const gableGeo2=new THREE.ExtrudeGeometry(gableShape2,{depth:0.26,bevelEnabled:false});
  [-2.4,2.14].forEach(gz=>th.add(mesh(gableGeo2,wallMat(0xf6e8d2),0,4.5,gz)));
  const roofL3=box(roofMat(0x8a5a9e),7.8,0.32,3.7,0,5.5,1.4); roofL3.rotation.x=0.66; th.add(roofL3);
  const roofR3=box(roofMat(0x8a5a9e),7.8,0.32,3.7,0,5.5,-1.4); roofR3.rotation.x=-0.66; th.add(roofR3);
  const ridge3=cyl(roofMat(0x8a5a9e),0.4,7.8,0,6.45,0); ridge3.rotation.z=Math.PI/2; th.add(ridge3);
  // 時計塔
  th.add(box(wallMat(0xfdf3da),1.7,3.4,1.7,0,7.6,0));
  const clockFace=ball(clay(0xffffff),0.62,0.62,0.1,0,8.3,0.88); th.add(clockFace);
  const hand1=box(clay(0x4a3b2c),0.07,0.44,0.05,0,8.42,0.97); th.add(hand1);
  const hand2=box(clay(0x4a3b2c),0.36,0.07,0.05,0.14,8.3,0.97); th.add(hand2);
  const towerRoof=mesh(lumpy(new THREE.ConeGeometry(1.5,1.5,4),0.03,7),roofMat(0x8a5a9e),0,10.0,0);
  towerRoof.rotation.y=Math.PI/4; th.add(towerRoof);
  th.add(ball(clay(0xd9a83c),0.16,0.16,0.16,0,10.85,0));
  // ドア・窓・看板
  th.add(box(woodMat(0x9a6a42),1.7,2.9,0.18,0,1.95,2.42));
  th.add(box(texMat('doortown',doorTexture(0x8a5a9e),{rough:0.85,bump:0.8}),1.42,2.62,0.14,0,1.86,2.5));
  makeWindow(th,-2.2,2.7,2.42,1.15,1.3,0xd8c8e8);
  makeWindow(th,2.2,2.7,2.42,1.15,1.3,0xd8c8e8);
  const signT=box(texMat('signtown',signTexture('役場','むらの まどぐち'),{rough:0.8,bump:0.2}),
    3.0,1.05,0.16,0,4.05,2.55); th.add(signT);
  worldGroup.add(th); addCollider(-18,-13,4.0);
  doors.push({x:-18,z:-9.7,kind:'townhall',label:'役場'});
}
/* 博物館（東の新区画） */
{
  const mu=new THREE.Group(); mu.position.set(36,0,-8);
  mu.add(box(stoneMat(0xc9c2b4,[6,1]),9.2,0.55,6.2,0,0.27,0));
  mu.add(box(wallMat(0xfdf6e3),8.4,4.4,5.4,0,2.7,0));
  // 正面の柱と三角屋根
  [-3.4,-1.15,1.15,3.4].forEach(cx=>{
    mu.add(cyl(stoneMat(0xe8e0cc,[1,3]),0.34,4.3,cx,2.65,3.15));
    mu.add(box(stoneMat(0xd8cfb8),0.95,0.3,0.95,cx,4.9,3.15));
    mu.add(box(stoneMat(0xd8cfb8),0.95,0.3,0.95,cx,0.65,3.15));
  });
  const pedShape=new THREE.Shape();
  pedShape.moveTo(-4.7,0); pedShape.lineTo(4.7,0); pedShape.lineTo(0,1.9); pedShape.closePath();
  const ped=mesh(new THREE.ExtrudeGeometry(pedShape,{depth:0.5,bevelEnabled:false}),
    wallMat(0xfdf6e3),0,4.95,2.85); mu.add(ped);
  const roofMu=box(roofMat(0x4a7a9e),9.4,0.32,6.6,0,5.35,-0.3); roofMu.rotation.x=0.1; mu.add(roofMu);
  const dome=ball(roofMat(0x5d94b8),2.3,1.7,2.3,0,6.1,-0.6); mu.add(dome);
  mu.add(ball(clay(0xd9a83c),0.24,0.24,0.24,0,7.95,-0.6));
  // 大きなアーチ窓とドア
  [-2.7,2.7].forEach(wx=>makeWindow(mu,wx,2.9,2.72,1.5,2.2,0xa8d8ee));
  mu.add(box(woodMat(0x7a5a3c),1.9,3.1,0.2,0,2.05,2.72));
  mu.add(box(texMat('doormuseum',doorTexture(0x4a7a9e),{rough:0.85,bump:0.8}),1.6,2.82,0.16,0,1.95,2.82));
  const signMu=box(texMat('signmuseum',signTexture('はくぶつかん','きぞうを うけつけ中'),{rough:0.8,bump:0.2}),
    3.8,1.15,0.16,0,4.35,3.35); mu.add(signMu);
  // 前庭: 化石の骨格モニュメントと花壇
  const bone=clay(0xf3ead2);
  const spine=cyl(bone,0.14,2.6,-4.9,1.25,3.4); spine.rotation.z=1.15; mu.add(spine);
  for(let i=0;i<4;i++){
    const rib=mesh(new THREE.TorusGeometry(0.62-i*0.07,0.07,8,18,Math.PI),bone,
      -5.7+i*0.55,1.15,3.4);
    rib.rotation.z=0; mu.add(rib);
  }
  mu.add(ball(bone,0.42,0.34,0.5,-6.35,1.95,3.4));
  worldGroup.add(mu); addCollider(36,-8,4.9);
  doors.push({x:36,z:-3.9,kind:'museum',label:'はくぶつかん'});
}
/* キャンプ場（西）・展望台（北の丘）・新区画の街灯と道標 */
{
  const camp=new THREE.Group(); camp.position.set(-38,0,12.5);
  const tri=new THREE.Shape();
  tri.moveTo(-1.9,0); tri.lineTo(1.9,0); tri.lineTo(0,2.4); tri.closePath();
  camp.add(mesh(new THREE.ExtrudeGeometry(tri,{depth:3.1,bevelEnabled:false}),
    fabricMat('stripe',0x5d94b8,0xffffff),0,0,-1.55));
  camp.add(box(fabricMat('dot',0xffd166,0xffffff),1.0,1.5,0.08,0,0.75,1.6));
  // 焚き火
  for(let i=0;i<7;i++){
    const a=i/7*TAU;
    camp.add(ball(clay(0xa8a29a),0.24,0.18,0.24,3.1+Math.cos(a)*0.75,0.12,1.2+Math.sin(a)*0.75));
  }
  const flame=ball(bendify(new THREE.MeshStandardMaterial({color:0xffa63c,emissive:0xff7a1e,
    emissiveIntensity:1.5,roughness:0.6}),{rim:0.4}),0.42,0.68,0.42,3.1,0.55,1.2);
  flame.castShadow=false; camp.add(flame); camp.userData.flame=flame;
  camp.add(cyl(woodMat(0x8a5a38),0.14,1.3,3.1,0.16,1.2));
  [[1.9,2.6],[4.4,2.4]].forEach(([lx,lz])=>{
    const log=cyl(woodMat(0xa9743f),0.3,1.7,lx,0.3,lz); log.rotation.z=Math.PI/2; camp.add(log);
  });
  worldGroup.add(camp); addCollider(-38,12.5,2.2); addCollider(-34.9,13.7,1.0);
  window.__campfire=camp;
  // 展望台
  const deck=new THREE.Group(); deck.position.set(15,groundY(15,-34),-34);
  deck.add(box(woodMat(0xc08a4e,[4,3]),5.4,0.28,4.2,0,0.35,0));
  [[-2.5,-1.9],[2.5,-1.9],[-2.5,1.9],[2.5,1.9]].forEach(([lx,lz])=>
    deck.add(cyl(woodMat(0x8a5a38),0.14,0.8,lx,0.1,lz)));
  deck.add(box(woodMat(0xa9743f),5.4,0.14,0.14,0,1.35,-2.0));
  deck.add(box(woodMat(0xa9743f),0.14,0.14,4.2,-2.62,1.35,0));
  deck.add(box(woodMat(0xa9743f),0.14,0.14,4.2,2.62,1.35,0));
  for(let i=-2;i<=2;i++) deck.add(cyl(woodMat(0x8a5a38),0.07,0.95,i*1.25,0.9,-2.0));
  const scope=cyl(clay(0xd9a83c),0.17,1.5,0,1.65,-1.2,0.55);
  scope.rotation.x=1.15; deck.add(scope);
  deck.add(cyl(clay(0x6e6258),0.09,1.1,0,0.95,-0.9));
  worldGroup.add(deck);
}
/* テント（住む場所決めで出現） */
const TENT_SPOTS=[{x:-13,z:11.5,label:'西の原っぱ'},{x:14,z:11.5,label:'東の原っぱ'},{x:-19.5,z:-1.5,label:'西の丘のふもと'}];
const tentGroup=new THREE.Group(); tentGroup.visible=false; worldGroup.add(tentGroup);
{
  const canvasMat=fabricMat('stripe',0xf2a65a,0xfff3d6);
  const tri=new THREE.Shape();
  tri.moveTo(-1.7,0); tri.lineTo(1.7,0); tri.lineTo(0,2.2); tri.closePath();
  const tentGeo=new THREE.ExtrudeGeometry(tri,{depth:2.8,bevelEnabled:false});
  const tent=mesh(tentGeo,canvasMat,0,0,-1.4); tentGroup.add(tent);
  const flap=box(fabricMat('dot',0xe56b6f,0xffffff),0.95,1.35,0.08,0,0.68,1.44);
  flap.rotation.x=-0.12; tentGroup.add(flap);
  tentGroup.add(cyl(woodMat(0x8a5a38),0.06,0.8,0,2.45,0));
  const flag=box(clay(0xe56b6f),0.62,0.34,0.04,0.33,2.72,0); tentGroup.add(flag);
  const mat1=cyl(fabricMat('check',0x7ec8e3,0xffffff),1.15,0.06,0,0.03,2.3); tentGroup.add(mat1);
  const lampT=ball(bendify(new THREE.MeshStandardMaterial({color:0xfff2c8,emissive:0xffc86e,emissiveIntensity:0.7,roughness:0.4}),{rim:0.4}),
    0.2,0.26,0.2,1.5,0.45,1.9); tentGroup.add(lampT);
}
function placeTent(i){
  if(S.houseLevel>0||i<0||i>=TENT_SPOTS.length){ tentGroup.visible=false; return; }
  tentGroup.position.set(TENT_SPOTS[i].x,0,TENT_SPOTS[i].z);
  tentGroup.visible=true;
}
placeTent(S.tentSpot);
/* 広場の記念樹（村長就任で植える苗木） */
const sapling=new THREE.Group(); sapling.position.set(0,0,-4.6);
{
  sapling.add(cyl(barkMat(),0.09,0.9,0,0.45,0,0.7));
  sapling.add(ball(leafMat(0x5da85f),0.55,0.5,0.55,0,1.25,0));
  sapling.add(ball(leafMat(0x79c47d),0.4,0.36,0.4,0.4,1.05,0.2));
  sapling.add(ball(leafMat(0x4fae52),0.36,0.32,0.36,-0.38,1.1,-0.15));
  const fenceM=woodMat(0xc08a4e);
  for(let i=0;i<8;i++){
    const a=i/8*TAU;
    sapling.add(box(fenceM,0.1,0.55,0.1,Math.sin(a)*1.05,0.28,Math.cos(a)*1.05));
  }
}
sapling.visible=!!S.introDone;
worldGroup.add(sapling);
/* 導入キャラ: 秘書のモカ（いぬ）／車掌のミケ（ねこ）
   実体は makeAnimal2 定義後（住民生成の直後）に作る */
const secretary={name:'モカ',pitch:840,group:new THREE.Group()};
const guide={name:'ミケ',pitch:600,group:new THREE.Group()};

/* 電車（外観: 駅への到着演出） */
const trainExt=new THREE.Group(); trainExt.visible=false; worldGroup.add(trainExt);
{
  const bodyMat=texMat('trainbody',fabricTexture('stripe',0x5da85f,0xfdf6e0),{rough:0.5,bump:0.15,rim:0.3});
  for(let car=0;car<2;car++){
    const c=new THREE.Group(); c.position.x=car*11.5;
    c.add(box(bodyMat,11,3.1,3.0,0,2.15,0));
    c.add(box(clay(0x4a5a6a),11.2,0.5,3.2,0,3.95,0));
    c.add(box(clay(0x3a3f46),11,0.7,2.7,0,0.55,0));
    for(let w=0;w<5;w++){
      const win=box(bendify(new THREE.MeshStandardMaterial({color:0xcdeefb,roughness:0.15,emissive:0x8899aa,emissiveIntensity:0.25}),{rim:0.3}),
        1.35,1.15,0.1,-4+w*2,2.6,1.52);
      win.castShadow=false; c.add(win);
    }
    [-4.2,-1.4,1.4,4.2].forEach(wx=>{
      const wheel=cyl(clay(0x2e3238),0.52,0.3,wx,0.52,1.15); wheel.rotation.x=Math.PI/2; c.add(wheel);
      const wheel2=cyl(clay(0x2e3238),0.52,0.3,wx,0.52,-1.15); wheel2.rotation.x=Math.PI/2; c.add(wheel2);
    });
    trainExt.add(c);
  }
  const nose=ball(bodyMat,1.6,1.55,1.5,-5.6,2.15,0); trainExt.add(nose);
  const light1=ball(bendify(new THREE.MeshStandardMaterial({color:0xfff2c8,emissive:0xffd98a,emissiveIntensity:1.4}),{rim:0.4}),
    0.24,0.24,0.24,-6.9,1.9,0.8); trainExt.add(light1);
  const light2=light1.clone(); light2.position.z=-0.8; trainExt.add(light2);
  trainExt.position.set(60,0,-28.1);
}
/* 電車（車内: 導入の質問シーン） */
const trainIn=new THREE.Group(); trainIn.visible=false; trainIn.position.set(0,0,90); scene.add(trainIn);
const trainScenery=[];
{
  const floor=box(woodMat(0x9a6a42,[6,3]),13,0.2,6.4,0,-0.1,0); trainIn.add(floor);
  const wallIn=wallMat(0xf6ead2);
  trainIn.add(box(wallIn,13,1.1,0.25,0,0.55,-3.1));           // 窓下の壁
  trainIn.add(box(wallIn,13,1.0,0.25,0,4.3,-3.1));            // 窓上の壁
  for(let i=-3;i<=3;i++) trainIn.add(box(woodMat(0x7a5a3c),0.32,2.7,0.3,i*2.05,2.45,-3.1)); // 窓柱
  trainIn.add(box(wallIn,0.25,4.8,6.4,-6.5,2.4,0));
  trainIn.add(box(wallIn,0.25,4.8,6.4,6.5,2.4,0));
  trainIn.add(box(wallIn,13,4.8,0.25,0,2.4,3.2));             // 背面（カメラ側は開ける想定で低く）
  trainIn.children[trainIn.children.length-1].scale.y=0.32;
  trainIn.children[trainIn.children.length-1].position.y=0.75;
  const ceil=box(wallMat(0xe8dcc2),13,0.25,6.4,0,4.9,0); trainIn.add(ceil);
  for(let i=-2;i<=2;i++){
    const lampBall=ball(bendify(new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xffe2a0,emissiveIntensity:0.9,roughness:0.4}),{rim:0.4}),
      0.3,0.22,0.3,i*2.6,4.62,0);
    lampBall.castShadow=false; trainIn.add(lampBall);
  }
  // 座席（向かい合わせ2列）
  const seatMat=fabricMat('check',0x5d8a4a,0xffe29a);
  [[-1.6,-1.15,0],[1.6,-1.15,0],[-1.6,1.35,Math.PI],[1.6,1.35,Math.PI]].forEach(([sx,sz,ry])=>{
    const seat=new THREE.Group(); seat.position.set(sx,0,sz); seat.rotation.y=ry;
    seat.add(box(seatMat,2.6,0.32,1.05,0,0.78,0));
    seat.add(box(seatMat,2.6,1.25,0.3,0,1.45,-0.48));
    seat.add(box(woodMat(0x7a5a3c),2.4,0.62,0.85,0,0.31,0));
    trainIn.add(seat);
  });
  // 荷物棚・吊り革
  trainIn.add(box(woodMat(0xc08a4e),12,0.12,0.8,0,3.95,-2.6));
  for(let i=-4;i<=4;i++){
    trainIn.add(cyl(clay(0x8a8f96),0.025,0.55,i*1.35,4.35,-0.6));
    const strap=mesh(new THREE.TorusGeometry(0.17,0.04,8,20),clay(0xe56b6f),i*1.35,4.0,-0.6);
    trainIn.add(strap);
  }
  // 車窓の景色（流れる丘・木・海）
  const sea=box(bendify(new THREE.MeshStandardMaterial({color:0x3a9fd8,roughness:0.25}),{detail:0,rim:0.3}),
    90,3.2,0.2,0,1.0,-16); sea.castShadow=false; trainIn.add(sea);
  const hillMat=leafMat(0x6db86a);
  for(let i=0;i<14;i++){
    const hill=ball(hillMat,rand(3,6),rand(1.6,3),2.2,rand(-42,42),0.4,-11-rand(3));
    hill.castShadow=false; trainIn.add(hill); trainScenery.push({obj:hill,speed:5.5});
  }
  for(let i=0;i<22;i++){
    const tree=new THREE.Group();
    tree.add(cyl(barkMat(),0.16,1.4,0,0.7,0,0.7));
    tree.add(ball(leafMat(pick([0x4fae52,0x79c47d,0xf2a7bb,0xffd166])),rand(0.8,1.3),rand(0.9,1.4),0.9,0,2.0,0));
    tree.position.set(rand(-44,44),0,-6.5-rand(2.5));
    tree.traverse(o=>{ o.castShadow=false; });
    trainIn.add(tree); trainScenery.push({obj:tree,speed:11});
  }
  for(let i=0;i<10;i++){
    const pole=cyl(woodMat(0x6e4f33),0.09,4.4,rand(-44,44),2.2,-5.2);
    pole.castShadow=false; trainIn.add(pole); trainScenery.push({obj:pole,speed:14});
  }
}

/* 広場: 噴水・掲示板・街灯・ベンチ・柵 */
const lampMats=[];
const lampGlowMat=new THREE.MeshBasicMaterial({color:0xffdf9e,transparent:true,opacity:0,
  blending:THREE.AdditiveBlending,depthWrite:false});
function makeLamp(x,z){
  const g=new THREE.Group(); g.position.set(x,groundY(x,z),z);
  const iron=bendify(new THREE.MeshStandardMaterial({color:0x3d4f45,roughness:0.55,metalness:0.35}),{rim:0.25});
  g.add(cyl(iron,0.3,0.34,0,0.17,0,0.7));
  g.add(cyl(iron,0.085,2.75,0,1.55,0));
  g.add(ball(iron,0.16,0.12,0.16,0,1.1,0));
  g.add(ball(iron,0.14,0.1,0.14,0,2.45,0));
  const bulbMat=bendify(new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0x000000,roughness:0.35}),{detail:0,rim:0.4});
  lampMats.push(bulbMat);
  const bulb=ball(bulbMat,0.34,0.44,0.34,0,3.08,0); bulb.castShadow=false; g.add(bulb);
  // ガラスの格子
  for(let i=0;i<4;i++){
    const a=i/4*TAU;
    const bar=box(iron,0.05,0.82,0.05,Math.cos(a)*0.35,3.08,Math.sin(a)*0.35);
    g.add(bar);
  }
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:softCircleTexture(),color:0xffdf9e,
    transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  glow.scale.set(2.6,2.6,1); glow.position.y=3.08; g.add(glow);
  lampGlows.push(glow.material);
  const cap=mesh(lumpy(new THREE.ConeGeometry(0.55,0.5,14),0.04,x),roofMat(0x3e7d46),0,3.68,0); g.add(cap);
  g.add(ball(clay(0xd9a83c),0.09,0.13,0.09,0,4.0,0));
  worldGroup.add(g); addCollider(x,z,0.35);
}
const lampGlows=[];
[[-4.6,-2.6],[4.6,-2.6],[-4.6,6.6],[4.6,6.6],[-2.6,13],[2.6,13],[-2.6,-12],[2.6,-12],[-16,-4.5],[16,-4.5],
 [-25.6,-5],[25.6,-5],[-30.4,6],[33.4,6],[-25.6,13],[33.4,13],[2.6,-32],[-2.6,-36]]
  .forEach(([x,z])=>makeLamp(x,z));
{
  // 噴水（石材＋2段＋しぶきパーティクル）
  const g=new THREE.Group(); g.position.set(0,0,2);
  const stone=stoneMat(0xcfd8dc,[6,1]);
  const basin=cyl(stone,2.55,0.8,0,0.4,0,0.94); g.add(basin);
  const rimT=mesh(new THREE.TorusGeometry(2.48,0.17,12,44),stone,0,0.82,0);
  rimT.rotation.x=Math.PI/2; g.add(rimT);
  const water=new THREE.Mesh(new THREE.CircleGeometry(2.32,40),waterMat(3));
  water.rotation.x=-Math.PI/2; water.position.y=0.85; g.add(water);
  g.add(cyl(stone,0.55,0.5,0,0.95,0,0.8));
  g.add(cyl(stone,0.3,1.35,0,1.75,0,0.62));
  const bowl=cyl(stone,1.12,0.34,0,2.5,0,0.72); g.add(bowl);
  const bowlWater=new THREE.Mesh(new THREE.CircleGeometry(0.92,32),waterMat(3));
  bowlWater.rotation.x=-Math.PI/2; bowlWater.position.y=2.72; g.add(bowlWater);
  g.add(cyl(stone,0.16,0.62,0,2.95,0,0.6));
  const drop=ball(bendify(new THREE.MeshStandardMaterial({color:0xbfe9f7,roughness:0.12,transparent:true,opacity:0.9}),{rim:0.5}),
    0.22,0.34,0.22,0,3.42,0);
  drop.castShadow=false; g.add(drop); g.userData.drop=drop;
  // 噴水まわりの花壇リング
  for(let i=0;i<16;i++){
    const a=i/16*TAU;
    const fx=Math.cos(a)*3.15, fz=Math.sin(a)*3.15;
    g.add(ball(leafMat(0x4fae52),0.34,0.26,0.34,fx,0.24,fz));
    g.add(ball(clay(pick([0xff8fab,0xffd166,0xffffff,0xff6b6b])),0.13,0.12,0.13,fx,0.5,fz));
  }
  worldGroup.add(g); addCollider(0,2,2.85);
  window.__fountain=g;
  // 掲示板
  const b=new THREE.Group(); b.position.set(3.4,0,-3.4); b.rotation.y=-0.35;
  b.add(cyl(woodMat(0x8a5a38),0.12,2.1,-0.92,1.05,0)); b.add(cyl(woodMat(0x8a5a38),0.12,2.1,0.92,1.05,0));
  b.add(box(woodMat(0xc08a4e),2.45,1.6,0.16,0,1.85,0));
  b.add(box(texMat('board',signTexture('村だより','どうぶつたちの森'),{rough:0.85}),2.15,1.32,0.1,0,1.85,0.08));
  const roofB=box(roofMat(0xe56b6f),2.85,0.18,0.95,0,2.85,0.12); roofB.rotation.x=0.3; b.add(roofB);
  worldGroup.add(b); addCollider(3.4,-3.4,0.8);
  doors.push({x:3.4,z:-2.2,kind:'board',label:'けいじばん'});
  // ベンチ（板張り＋鉄脚）
  [[-3.6,4.6,0.7],[3.6,4.6,-0.7],[-2.2,14.8,0],[2.2,-14.6,Math.PI],
   [-29.5,1.5,1.2],[29.5,1.5,-1.2],[36,3.4,Math.PI],[-34,12.8,0]].forEach(([x,z,ry])=>{
    const bench=new THREE.Group(); bench.position.set(x,groundY(x,z),z); bench.rotation.y=ry;
    for(let i=0;i<3;i++) bench.add(box(woodMat(0xc08a4e),2.0,0.13,0.2,0,0.58,-0.24+i*0.24));
    for(let i=0;i<2;i++){
      const back=box(woodMat(0xc08a4e),2.0,0.24,0.12,0,0.95+i*0.34,-0.36-i*0.05);
      back.rotation.x=-0.16; bench.add(back);
    }
    [-0.82,0.82].forEach(lx=>{
      bench.add(box(clay(0x4a5a52),0.14,0.58,0.6,lx,0.29,0));
      const arm=box(woodMat(0xa9743f),0.14,0.1,0.72,lx,0.86,0.02); bench.add(arm);
      bench.add(box(clay(0x4a5a52),0.12,0.3,0.12,lx,0.7,0.3));
    });
    worldGroup.add(bench); addCollider(x,z,0.85);
  });
  /* 小物で密度を上げる: 道標・舟・パラソル・井戸・洗濯物 */
  function signpost(x,z,ry,text){
    const s=new THREE.Group(); s.position.set(x,0,z); s.rotation.y=ry;
    s.add(cyl(woodMat(0x8a5a38),0.09,1.7,0,0.85,0));
    const board=box(texMat('sign'+text,signTexture(text,''),{rough:0.85}),1.5,0.56,0.1,0.35,1.42,0);
    s.add(board);
    const tip=mesh(new THREE.ConeGeometry(0.28,0.5,4),woodMat(0xc08a4e),1.32,1.42,0);
    tip.rotation.z=-Math.PI/2; tip.scale.z=0.35; s.add(tip);
    worldGroup.add(s); addCollider(x,z,0.35);
  }
  signpost(2.3,13.6,-0.4,'うみ');
  signpost(-2.3,-13.8,2.8,'かわ');
  signpost(2.4,-5.6,-0.3,'おみせ');
  signpost(-20.5,-5.6,-1.2,'にしの森');
  signpost(20.5,-5.6,1.2,'はくぶつかん');
  signpost(2.4,-30.5,-0.3,'きたの丘');
  signpost(-26.4,10.5,-1.2,'キャンプ場');
  // 浜辺の舟
  {
    const boat=new THREE.Group(); boat.position.set(-9.5,0.12,16.9); boat.rotation.y=0.65; boat.rotation.z=0.06;
    const hull=ball(woodMat(0x7ec8e3,[2,1]),2.1,0.62,0.85,0,0.42,0); boat.add(hull);
    const inner=ball(woodMat(0xc08a4e),1.85,0.5,0.66,0,0.62,0); boat.add(inner);
    [-0.7,0.35].forEach(bx=>boat.add(box(woodMat(0xa9743f),0.34,0.12,1.25,bx,0.78,0)));
    const mast=cyl(woodMat(0x8a5a38),0.06,2.6,0.15,1.9,0); boat.add(mast);
    const sailShape=new THREE.Shape();
    sailShape.moveTo(0,0); sailShape.lineTo(0,2.1); sailShape.lineTo(1.35,0.25); sailShape.closePath();
    const sail=mesh(new THREE.ShapeGeometry(sailShape),
      bendify(new THREE.MeshStandardMaterial({map:fabricTexture('stripe',0xffffff,0xe56b6f),
        side:THREE.DoubleSide,roughness:0.9}),{rim:0.2}),0.22,0.95,0);
    sail.castShadow=true; boat.add(sail);
    worldGroup.add(boat); addCollider(-9.5,16.9,1.7);
  }
  // パラソル＋レジャーシート
  [[6.5,15.9,0xe56b6f],[-14,16.1,0x7ec8e3]].forEach(([x,z,c])=>{
    const u=new THREE.Group(); u.position.set(x,0,z);
    const pole=cyl(clay(0xf3e6cf),0.05,2.5,0,1.25,0); pole.rotation.z=0.14; u.add(pole);
    const canopy=mesh(lumpy(new THREE.ConeGeometry(1.85,0.62,18),0.03,x),
      fabricMat('stripe',c,0xffffff),0.18,2.62,0);
    u.add(canopy);
    const sheet=box(fabricMat('check',c,0xffffff),2.3,0.05,1.7,0.4,0.05,1.15);
    sheet.castShadow=false; u.add(sheet);
    u.add(ball(clay(0xffd166),0.34,0.34,0.34,1.25,0.34,1.5));
    worldGroup.add(u); addCollider(x,z,0.4);
  });
  // 井戸
  {
    const well=new THREE.Group(); well.position.set(-11.5,0,-12.5);
    well.add(cyl(stoneMat(0xb8b0a2,[5,1]),0.95,0.85,0,0.43,0,0.9));
    const ww=new THREE.Mesh(new THREE.CircleGeometry(0.8,26),waterMat(3));
    ww.rotation.x=-Math.PI/2; ww.position.y=0.72; well.add(ww);
    [-0.95,0.95].forEach(px=>well.add(cyl(woodMat(0x8a5a38),0.1,2.2,px,1.1,0)));
    const wr1=box(roofMat(0x9b7ec8),2.5,0.16,1.15,0,2.42,0.42); wr1.rotation.x=0.62; well.add(wr1);
    const wr2=box(roofMat(0x9b7ec8),2.5,0.16,1.15,0,2.42,-0.42); wr2.rotation.x=-0.62; well.add(wr2);
    const crank=cyl(woodMat(0xa9743f),0.09,1.9,0,1.95,0); crank.rotation.z=Math.PI/2; well.add(crank);
    well.add(cyl(clay(0xd8c8a8),0.025,0.85,0,1.55,0));
    well.add(cyl(woodMat(0xc08a4e),0.3,0.42,0,1.0,0,0.8));
    worldGroup.add(well); addCollider(-11.5,-12.5,1.15);
  }
  // 洗濯物（自宅の庭）
  {
    const line=new THREE.Group(); line.position.set(-9.2,0,5.2); line.rotation.y=0.5;
    [-1.7,1.7].forEach(px=>line.add(cyl(woodMat(0x8a5a38),0.07,2.1,px,1.05,0)));
    const rope=cyl(clay(0xf3e6cf),0.02,3.5,0,2.02,0); rope.rotation.z=Math.PI/2; line.add(rope);
    [[-1.1,0x7ec8e3,'stripe'],[-0.25,0xffffff,'dot'],[0.65,0xffb7cd,'check'],[1.35,0xffe29a,'stripe']]
    .forEach(([cx,c,kind])=>{
      const cloth=box(fabricMat(kind,c,0xffffff),0.72,0.92,0.05,cx,1.52,0);
      cloth.rotation.x=rand(-0.06,0.06); line.add(cloth);
    });
    worldGroup.add(line);
  }
}
/* 柵（家の庭まわり） */
function fenceRun(x1,z1,x2,z2){
  const len=Math.hypot(x2-x1,z2-z1), n=Math.max(2,Math.round(len/0.52));
  const g=new THREE.Group(); const wood=woodMat(0xf3e6cf);
  const ang=Math.atan2(x2-x1,z2-z1);
  for(let i=0;i<=n;i++){
    const t=i/n, x=lerp(x1,x2,t), z=lerp(z1,z2,t);
    const post=box(wood,0.2,0.92,0.07,x,0.46,z);
    post.rotation.y=ang; g.add(post);
    const tip=mesh(new THREE.ConeGeometry(0.15,0.26,4),wood,x,1.04,z);
    tip.rotation.y=ang+Math.PI/4; tip.scale.z=0.5; g.add(tip);
  }
  [0.3,0.68].forEach(h=>{
    const rail=box(wood,0.07,0.13,len,(x1+x2)/2,h,(z1+z2)/2);
    rail.rotation.y=ang; g.add(rail);
  });
  worldGroup.add(g);
}
fenceRun(-10.5,10.6,-2.5,10.6); fenceRun(-10.5,4.4,-10.5,10.6); fenceRun(-2.5,4.4,-2.5,10.6);
fenceRun(3.6,11,11.4,11);

/* 静的オブジェクトをマテリアルごとに結合（ドローコール削減・スマホ性能対策）
   trimesh/Open3D的な「素材は事前に整形・統合する」考え方のランタイム版 */
// 後から動かすものは静的結合の対象外。
for(const movable of [tentGroup,sapling,trainExt,homeGroup]) {
  movable.userData.noMerge=true;
  mergeStaticParts(movable);
}
const mergedChunks=[]; // {mesh,x,z} 距離LOD用
(function mergeStatic(){
  worldGroup.updateMatrixWorld(true);
  const clayMats=new Set([...Object.values(matCache),...Object.values(texMatCache)]);
  const byMat=new Map(), remove=[];
  worldGroup.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!clayMats.has(o.material)) return;
    let p=o; while(p){ if(p.userData&&p.userData.noMerge) return; p=p.parent; }
    // マテリアル×空間チャンク（22m格子）で結合し、視錐台カリング＋距離LODを効かせる
    const wp=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const chunk=Math.floor(wp.x/22)+':'+Math.floor(wp.z/22);
    const key=chunk;
    if(!byMat.has(key)) byMat.set(key,new Map());
    const inner=byMat.get(key);
    if(!inner.has(o.material)) inner.set(o.material,[]);
    inner.get(o.material).push(o); remove.push(o);
  });
  const v=new THREE.Vector3(), nm=new THREE.Matrix3();
  byMat.forEach((inner,chunkKey)=>inner.forEach((meshes,mat)=>{
    const pos=[],nor=[],uv=[],idx=[]; let base=0;
    meshes.forEach(m=>{
      const g=m.geometry, pa=g.attributes.position, na=g.attributes.normal, ua=g.attributes.uv;
      nm.getNormalMatrix(m.matrixWorld);
      for(let i=0;i<pa.count;i++){
        v.fromBufferAttribute(pa,i).applyMatrix4(m.matrixWorld);
        pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();
        nor.push(v.x,v.y,v.z);
        uv.push(ua?ua.getX(i):0,ua?ua.getY(i):0);
      }
      if(g.index){ for(let i=0;i<g.index.count;i++) idx.push(base+g.index.getX(i)); }
      else{ for(let i=0;i<pa.count;i++) idx.push(base+i); }
      base+=pa.count;
    });
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    const merged=new THREE.Mesh(geo,mat);
    merged.castShadow=true; merged.receiveShadow=true;
    worldGroup.add(merged);
    const [cx,cz]=chunkKey.split(':').map(Number);
    mergedChunks.push({mesh:merged,x:cx*22+11,z:cz*22+11});
  }));
  remove.forEach(m=>{ if(m.parent) m.parent.remove(m); });
})();

/* ---------- キャラクター造形（粘土ちび） ---------- */
function makeFace(head,opts={}){
  const eyeMat=new THREE.MeshStandardMaterial({color:0x33302e,roughness:0.35});
  const eyes=[];
  [-0.21,0.21].forEach(ex=>{
    const e=ball(eyeMat,0.075,0.11,0.05,ex,0.06,0.52); e.castShadow=false; head.add(e); eyes.push(e);
    const hl=ball(new THREE.MeshBasicMaterial({color:0xffffff}),0.028,0.028,0.02,ex+0.03,0.11,0.565);
    hl.castShadow=false; head.add(hl);
  });
  // ほっぺ
  [-0.36,0.36].forEach(cx=>{
    const ch=ball(new THREE.MeshStandardMaterial({color:0xffa8b8,roughness:1,transparent:true,opacity:0.75}),
      0.11,0.07,0.04,cx,-0.1,0.47); ch.castShadow=false; head.add(ch);
  });
  // 口
  const mouth=mesh(new THREE.TorusGeometry(0.09,0.028,8,16,Math.PI),eyeMat,0,-0.12,0.53,false);
  mouth.rotation.z=Math.PI; mouth.rotation.x=0.15; head.add(mouth);
  if(opts.nose) head.add(ball(clay(opts.nose),0.09,0.07,0.07,0,-0.03,0.56));
  return {eyes,mouth};
}
function makeChibi({skin=0xffd9b3,shirt=0x5da85f,pants=0x5b7fb8,hair=0x6e4f33,hat=null}={}){
  const g=new THREE.Group();
  const body=new THREE.Group(); g.add(body);
  // 脚
  const legL=new THREE.Group(), legR=new THREE.Group();
  legL.position.set(-0.17,0.52,0); legR.position.set(0.17,0.52,0);
  [legL,legR].forEach(leg=>{
    const l=cyl(clay(pants),0.15,0.5,0,-0.22,0); leg.add(l);
    const shoe=ball(clay(0xffffff),0.17,0.12,0.26,0,-0.46,0.07); leg.add(shoe);
    body.add(leg);
  });
  // 胴（まるい）
  const torso=ball(clay(shirt),0.46,0.52,0.4,0,0.95,0); body.add(torso);
  const belly=ball(clay(0xffffff),0.23,0.29,0.08,0,0.88,0.37); belly.castShadow=false; body.add(belly);
  // 腕
  const armL=new THREE.Group(), armR=new THREE.Group();
  armL.position.set(-0.46,1.22,0); armR.position.set(0.46,1.22,0);
  [armL,armR].forEach(arm=>{
    const a=cyl(clay(shirt),0.13,0.52,0,-0.24,0); arm.add(a);
    arm.add(ball(clay(skin),0.14,0.14,0.14,0,-0.54,0));
    body.add(arm);
  });
  armL.rotation.z=0.28; armR.rotation.z=-0.28;
  // 頭（大きい）
  const head=new THREE.Group(); head.position.set(0,1.78,0); body.add(head);
  const skull=ball(clay(skin),0.58,0.55,0.54,0,0,0); head.add(skull);
  const face=makeFace(head);
  // 髪（前髪＋後ろ）
  const hairMat=clay(hair);
  const cap=ball(hairMat,0.62,0.5,0.58,0,0.22,-0.06); head.add(cap);
  const fringe=ball(hairMat,0.56,0.3,0.3,0,0.34,0.36); head.add(fringe);
  [-0.52,0.52].forEach(sx=>head.add(ball(hairMat,0.2,0.42,0.3,sx,-0.05,-0.02)));
  const tuft=ball(hairMat,0.16,0.3,0.16,0.12,0.72,0); tuft.rotation.z=-0.5; head.add(tuft);
  if(hat==='straw'){
    const brim=cyl(clay(0xf2d492),0.85,0.07,0,0.42,0); head.add(brim);
    head.add(ball(clay(0xf2d492),0.5,0.34,0.5,0,0.52,0));
    const band=cyl(clay(0xe56b6f),0.52,0.16,0,0.44,0); head.add(band);
  }
  g.userData={body,head,armL,armR,legL,legR,eyes:face.eyes,mouth:face.mouth};
  return g;
}
function makeAnimal(v){
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body);
  const bodyMat=clay(v.body), accentMat=clay(v.accent);
  const legL=new THREE.Group(), legR=new THREE.Group();
  legL.position.set(-0.17,0.5,0); legR.position.set(0.17,0.5,0);
  [legL,legR].forEach(leg=>{
    leg.add(cyl(bodyMat,0.15,0.48,0,-0.22,0));
    leg.add(ball(accentMat,0.18,0.12,0.27,0,-0.45,0.07));
    body.add(leg);
  });
  const shirtCols={mochi:0xff8fab,ponta:0x5da85f,himari:0x7ec8e3,gon:0xe56b6f,yuki:0x9b7ec8,miso:0x4fb3a9};
  const torso=ball(clay(shirtCols[v.id]||0x5da85f),0.47,0.53,0.41,0,0.95,0); body.add(torso);
  body.add(ball(clay(0xffffff),0.29,0.33,0.12,0,0.88,0.34));
  const armL=new THREE.Group(), armR=new THREE.Group();
  armL.position.set(-0.47,1.22,0); armR.position.set(0.47,1.22,0);
  [armL,armR].forEach(arm=>{
    arm.add(cyl(clay(shirtCols[v.id]||0x5da85f),0.13,0.5,0,-0.23,0));
    arm.add(ball(bodyMat,0.15,0.15,0.15,0,-0.53,0));
    body.add(arm);
  });
  armL.rotation.z=0.28; armR.rotation.z=-0.28;
  // しっぽ
  const tail=ball(bodyMat,0.2,0.2,0.34,0,0.72,-0.48); tail.rotation.x=-0.6; body.add(tail);
  if(v.id==='ponta'){ const t2=ball(accentMat,0.16,0.16,0.2,0,0.86,-0.62); body.add(t2); }
  const head=new THREE.Group(); head.position.set(0,1.8,0); body.add(head);
  head.add(ball(bodyMat,0.6,0.56,0.55,0,0,0));
  // マズル
  head.add(ball(clay(0xfff6ea),0.3,0.22,0.2,0,-0.16,0.42));
  const face=makeFace(head,{nose:v.id==='gon'?0xf2a7bb:0x8a5a5a});
  // 耳
  if(v.ear==='long'){
    [-0.26,0.26].forEach(ex=>{
      const ear=new THREE.Group(); ear.position.set(ex,0.48,0); ear.rotation.z=ex<0?0.16:-0.16;
      ear.add(ball(bodyMat,0.17,0.55,0.1,0,0.5,0));
      ear.add(ball(clay(0xffc2d4),0.09,0.4,0.05,0,0.48,0.07));
      head.add(ear);
    });
  }else if(v.ear==='round'){
    [-0.42,0.42].forEach(ex=>{
      head.add(ball(bodyMat,0.22,0.22,0.12,ex,0.44,0));
      head.add(ball(clay(0xffc2d4),0.11,0.11,0.06,ex,0.44,0.08));
    });
    // たぬきの模様
    [-0.24,0.24].forEach(ex=>head.add(ball(accentMat,0.17,0.2,0.08,ex,0.05,0.5)));
  }else if(v.ear==='tuft'){
    for(let i=-1;i<=1;i++){
      const t=ball(accentMat,0.1,0.3,0.1,i*0.14,0.62,0); t.rotation.z=i*0.4; head.add(t);
    }
    const beak=mesh(new THREE.ConeGeometry(0.14,0.3,10),accentMat,0,-0.1,0.6);
    beak.rotation.x=Math.PI/2; head.add(beak);
  }else{ // point
    [-0.36,0.36].forEach(ex=>{
      const ear=mesh(new THREE.ConeGeometry(0.24,0.55,12),bodyMat,ex,0.58,0);
      ear.rotation.z=ex<0?0.22:-0.22; head.add(ear);
      const inner=mesh(new THREE.ConeGeometry(0.12,0.32,10),clay(0xffc2d4),ex*0.96,0.54,0.1);
      inner.rotation.z=ex<0?0.22:-0.22; head.add(inner);
    });
    if(v.id==='gon'){ // 牙
      [-0.16,0.16].forEach(tx=>{
        const tusk=mesh(new THREE.ConeGeometry(0.06,0.24,8),clay(0xfff6ea),tx,-0.24,0.52);
        head.add(tusk);
      });
    }
    if(v.id==='miso'){ // しま模様
      [-0.18,0,0.18].forEach(sx=>head.add(box(accentMat,0.09,0.2,0.05,sx,0.42,0.5)));
    }
  }
  g.userData={body,head,armL,armR,legL,legR,eyes:face.eyes,mouth:face.mouth};
  return g;
}
/* 歩行アニメ共通 */
function animateWalk(u,t,speed01){
  const sw=Math.sin(t*9.5)*0.6*speed01;
  u.legL.rotation.x=sw; u.legR.rotation.x=-sw;
  u.armL.rotation.x=-sw*0.85; u.armR.rotation.x=sw*0.85;
  u.body.position.y=Math.abs(Math.sin(t*9.5))*0.1*speed01 + Math.sin(t*2.2)*0.018;
  u.body.rotation.z=Math.sin(t*9.5)*0.05*speed01;
  u.body.rotation.x=speed01*0.07;
  u.head.rotation.z=Math.sin(t*4.75)*0.035;
  u.head.rotation.x=Math.sin(t*9.5)*0.03*speed01;
  if(u.tail) u.tail.rotation.y=Math.sin(t*(3.2+speed01*5))*0.38;
  if(u.ears) u.ears.forEach((e,i)=>{
    e.rotation.x=Math.sin(t*9.5+i*1.3)*0.09*speed01+Math.sin(t*1.8+i)*0.03;
  });
}
function blink(u,t,seed){
  const c=(t+seed)%3.9;
  const s=c<0.1?0.1:1;
  u.eyes.forEach(e=>{ if(e.isGroup) e.scale.y=s; else e.scale.y=0.11*s; });
}

/* ---------- キャラクター造形 v2（顔・髪・服・質感まで作り込み） ---------- */
const _skinCache={}, _glossyCache={};
function skinMat(c){
  if(!_skinCache[c]) _skinCache[c]=bendify(new THREE.MeshStandardMaterial({color:c,roughness:0.62}),{detail:0.015,rim:0.28});
  return _skinCache[c];
}
function glossyMat(c,rough=0.3){
  const k=c+'_'+rough;
  if(!_glossyCache[k]) _glossyCache[k]=bendify(new THREE.MeshStandardMaterial({color:c,roughness:rough}),{detail:0.01,rim:0.38});
  return _glossyCache[k];
}
/* キャラの静的パーツをグループ内・マテリアルごとに結合（ドローコール削減）
   アニメーションピボット（腕・脚・頭・しっぽ・耳・目）の階層は保つ */
function mergeStaticParts(root){
  const groups=[];
  root.traverse(o=>{ if(o.isGroup) groups.push(o); });
  groups.forEach(gr=>{
    const byMat=new Map();
    [...gr.children].forEach(child=>{
      if(!child.isMesh) return;
      if(child.material&&child.material.transparent) return;
      if(!byMat.has(child.material)) byMat.set(child.material,[]);
      byMat.get(child.material).push(child);
    });
    byMat.forEach((meshes,mat)=>{
      if(meshes.length<2) return;
      const geos=meshes.map(m=>{
        m.updateMatrix();
        const g=m.geometry.clone();
        g.applyMatrix4(m.matrix);
        return g;
      });
      const merged=new THREE.Mesh(mergeGeos(geos),mat);
      merged.castShadow=meshes.some(m=>m.castShadow);
      merged.receiveShadow=meshes.some(m=>m.receiveShadow);
      meshes.forEach(m=>gr.remove(m));
      gr.add(merged);
    });
  });
  return root;
}
function makeFace2(head,{iris=0x5a3a22,nose=0xe8a87c,muzzle=null,lashes=true}={}){
  const eyeDark=glossyMat(0x2e2622,0.22);
  const eyes=[], brows=[];
  [-0.21,0.21].forEach(ex=>{
    const eye=new THREE.Group(); eye.position.set(ex,0.07,0.5);
    const white=ball(bendify(new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.25}),{rim:0.3}),
      0.105,0.145,0.055,0,0,0); white.castShadow=false; eye.add(white);
    const irisM=ball(glossyMat(iris,0.18),0.072,0.105,0.04,0,-0.012,0.038);
    irisM.castShadow=false; eye.add(irisM);
    const pupil=ball(eyeDark,0.038,0.062,0.03,0,-0.012,0.062); pupil.castShadow=false; eye.add(pupil);
    const hl=ball(new THREE.MeshBasicMaterial({color:0xffffff}),0.026,0.026,0.015,0.03,0.045,0.085);
    hl.castShadow=false; eye.add(hl);
    const hl2=ball(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.8}),
      0.014,0.014,0.01,-0.028,-0.05,0.085); hl2.castShadow=false; eye.add(hl2);
    if(lashes){
      const lash=box(eyeDark,0.15,0.035,0.03,ex>0?0.045:-0.045,0.145,0.03);
      lash.rotation.z=ex>0?-0.5:0.5; lash.castShadow=false; eye.add(lash);
    }
    // まぶた（瞬き用に目グループごと潰す）
    head.add(eye); eyes.push(eye);
    // 眉
    const brow=box(glossyMat(iris,0.6),0.17,0.04,0.03,ex,0.3,0.52);
    brow.rotation.z=ex>0?-0.14:0.14; brow.castShadow=false; head.add(brow); brows.push(brow);
  });
  // ほっぺ（グラデーション風に2枚）
  [-0.37,0.37].forEach(cx=>{
    const ch=ball(new THREE.MeshStandardMaterial({color:0xff9eb0,roughness:1,transparent:true,opacity:0.62}),
      0.13,0.085,0.045,cx,-0.12,0.46); ch.castShadow=false; head.add(ch);
    const ch2=ball(new THREE.MeshStandardMaterial({color:0xffb7c5,roughness:1,transparent:true,opacity:0.5}),
      0.09,0.06,0.04,cx*0.96,-0.1,0.485); ch2.castShadow=false; head.add(ch2);
  });
  // 鼻
  if(nose){
    const n=ball(skinMat(nose),0.055,0.07,0.06,0,-0.045,0.555); n.castShadow=false; head.add(n);
  }
  // 口: 笑顔ライン＋開いた口（表情切替）
  const mouth=mesh(new THREE.TorusGeometry(0.1,0.03,8,20,Math.PI),eyeDark,0,-0.14,0.53,false);
  mouth.rotation.z=Math.PI; mouth.rotation.x=0.12; head.add(mouth);
  const mouthOpen=ball(glossyMat(0x8a4a3a,0.4),0.085,0.105,0.04,0,-0.21,0.52);
  mouthOpen.castShadow=false; mouthOpen.visible=false; head.add(mouthOpen);
  const tongue=ball(glossyMat(0xf28b9a,0.45),0.055,0.04,0.03,0,-0.26,0.54);
  tongue.castShadow=false; tongue.visible=false; head.add(tongue);
  if(muzzle){
    const mz=ball(skinMat(muzzle),0.31,0.23,0.21,0,-0.17,0.4); head.add(mz);
  }
  return {eyes,brows,mouth,mouthOpen,tongue};
}
function setExpression(u,kind){
  if(!u||!u.mouth) return;
  const open=kind==='happy'||kind==='surprise'||kind==='angry';
  u.mouth.visible=!open;
  if(u.mouthOpen) u.mouthOpen.visible=open;
  if(u.tongue) u.tongue.visible=kind==='happy';
  u.mouth.rotation.z=kind==='sad'?0:Math.PI;
  u.mouth.position.y=kind==='sad'?-0.24:-0.14;
  u.eyes.forEach(e=>{ e.scale.y=kind==='happy'?0.55:kind==='sleepy'?0.18:kind==='surprise'?1.18:1; });
  if(u.brows) u.brows.forEach((b,i)=>{
    const s=i===0?-1:1;
    b.rotation.z=kind==='angry'?s*-0.62:kind==='sad'?s*0.5:kind==='surprise'?s*-0.05:s*-0.14;
    b.position.y=kind==='surprise'?0.38:kind==='sleepy'?0.26:0.3;
  });
  u.expression=kind;
}
function makeHand(skin){
  const hand=new THREE.Group();
  hand.add(ball(skinMat(skin),0.135,0.15,0.13,0,0,0));
  for(let i=0;i<3;i++){
    const f=ball(skinMat(skin),0.045,0.09,0.045,-0.07+i*0.07,-0.15,0.03);
    hand.add(f);
  }
  const thumb=ball(skinMat(skin),0.05,0.085,0.05,0.13,-0.05,0.05);
  thumb.rotation.z=-0.6; hand.add(thumb);
  return hand;
}
function makeShoe(color,accent=0xffffff){
  const shoe=new THREE.Group();
  const sole=ball(clay(accent),0.19,0.09,0.31,0,0.02,0.06); shoe.add(sole);
  const upper=ball(glossyMat(color,0.42),0.175,0.15,0.28,0,0.13,0.03); shoe.add(upper);
  const toe=ball(clay(accent),0.17,0.11,0.14,0,0.1,0.26); shoe.add(toe);
  const strap=box(clay(accent),0.3,0.07,0.12,0,0.24,0.08); shoe.add(strap);
  return shoe;
}
function makeChibi2({skin=0xffd9b3,shirt=[0x4fb3a9,0xffffff,'leaf'],pants=0x5b7fb8,hair=0x6e4f33,hat=null,iris=0x5a3a22,hairStyle='short'}={}){
  const g=new THREE.Group();
  const body=new THREE.Group(); g.add(body);
  const shirtMat=fabricMat(shirt[2],shirt[0],shirt[1]);
  // 脚: 短パン＋素肌＋靴下＋靴
  const legL=new THREE.Group(), legR=new THREE.Group();
  legL.position.set(-0.18,0.58,0); legR.position.set(0.18,0.58,0);
  [legL,legR].forEach(leg=>{
    leg.add(cyl(fabricMat('check',pants,0xffffff),0.19,0.34,0,-0.1,0,0.85));
    leg.add(cyl(skinMat(skin),0.13,0.3,0,-0.36,0));
    leg.add(cyl(clay(0xffffff),0.145,0.14,0,-0.5,0));
    const shoe=makeShoe(0xe56b6f); shoe.position.set(0,-0.62,0.02); leg.add(shoe);
    body.add(leg);
  });
  // 胴: 服の厚み・襟・ボタン・裾
  const torso=ball(shirtMat,0.5,0.56,0.43,0,1.02,0); body.add(torso);
  const hem=cyl(shirtMat,0.5,0.18,0,0.62,0,0.92); body.add(hem);
  const collar=mesh(new THREE.TorusGeometry(0.24,0.09,10,22),clay(0xffffff),0,1.5,0.05);
  collar.rotation.x=Math.PI/2-0.25; body.add(collar);
  [1.28,1.08,0.88].forEach(by=>{
    const btn=ball(glossyMat(0xfff3dd,0.35),0.045,0.045,0.03,0,by,0.44);
    btn.castShadow=false; body.add(btn);
  });
  const pocket=box(fabricMat('dot',0xffd166,0xffffff),0.2,0.18,0.05,-0.26,1.12,0.4);
  pocket.rotation.x=-0.15; body.add(pocket);
  // 腕: 袖＋手
  const armL=new THREE.Group(), armR=new THREE.Group();
  armL.position.set(-0.5,1.32,0); armR.position.set(0.5,1.32,0);
  [armL,armR].forEach((arm,i)=>{
    const sleeve=cyl(shirtMat,0.18,0.34,0,-0.14,0,0.8); arm.add(sleeve);
    arm.add(cyl(clay(0xffffff),0.16,0.12,0,-0.34,0));
    arm.add(cyl(skinMat(skin),0.115,0.3,0,-0.5,0));
    const hand=makeHand(skin); hand.position.set(0,-0.72,0); arm.add(hand);
    body.add(arm);
  });
  armL.rotation.z=0.3; armR.rotation.z=-0.3;
  // 頭: 耳・顔・髪の束
  const head=new THREE.Group(); head.position.set(0,1.92,0); body.add(head);
  [-0.56,0.56].forEach(ex=>{
    head.add(ball(skinMat(skin),0.13,0.17,0.09,ex,-0.02,0));
    head.add(ball(skinMat(0xf2b98a),0.07,0.1,0.05,ex*1.02,-0.02,0.05));
  });
  const skull=ball(skinMat(skin),0.6,0.57,0.56,0,0,0); head.add(skull);
  const face=makeFace2(head,{iris});
  const hairMat=bendify(new THREE.MeshStandardMaterial({color:hair,roughness:0.55}),{detail:0.06,rim:0.34});
  const cap=ball(hairMat,0.65,0.52,0.61,0,0.24,-0.07); head.add(cap);
  // 前髪の束（5房）
  for(let i=-2;i<=2;i++){
    const lock=ball(hairMat,0.19,0.34-Math.abs(i)*0.035,0.2,i*0.21,0.36-Math.abs(i)*0.03,0.44);
    lock.rotation.z=i*0.16; lock.rotation.x=0.25; head.add(lock);
  }
  // 横髪・後ろ髪（髪型で長さが変わる: short / bob / long）
  const hairLen=hairStyle==='long'?1.7:hairStyle==='bob'?1.25:1;
  [-0.55,0.55].forEach(sx=>{
    const side=ball(hairMat,0.2,0.48*hairLen,0.32,sx,-0.08-0.16*(hairLen-1),-0.04); head.add(side);
    const tip=ball(hairMat,0.15,0.3,0.2,sx*0.98,-0.48-0.55*(hairLen-1),0.02); tip.rotation.z=sx>0?-0.2:0.2; head.add(tip);
  });
  const back=ball(hairMat,0.58,0.52*hairLen,0.3,0,-0.05-0.2*(hairLen-1),-0.4); head.add(back);
  if(hairStyle==='long'){
    const tail=ball(hairMat,0.34,0.62,0.24,0,-0.95,-0.42); head.add(tail);
    const ribbon=ball(clay(0xe56b6f),0.2,0.13,0.1,0.3,0.62,0.3); ribbon.rotation.z=0.5; head.add(ribbon);
    const ribbon2=ball(clay(0xf28b8f),0.17,0.11,0.09,0.42,0.52,0.34); ribbon2.rotation.z=-0.4; head.add(ribbon2);
  }
  const tuft=ball(hairMat,0.15,0.34,0.15,0.14,0.78,-0.02); tuft.rotation.z=-0.55; head.add(tuft);
  const tuft2=ball(hairMat,0.12,0.26,0.12,-0.08,0.74,0.06); tuft2.rotation.z=0.4; head.add(tuft2);
  if(hat==='straw'){
    const strawMat=fabricMat('stripe',0xf2d492,0xe3bc72);
    const brim=cyl(strawMat,0.82,0.06,0,0.46,0); brim.rotation.x=0.05; head.add(brim);
    const crown=ball(strawMat,0.52,0.36,0.52,0,0.56,0); head.add(crown);
    const band=cyl(fabricMat('dot',0xe56b6f,0xffffff),0.54,0.17,0,0.48,0); head.add(band);
    const bow=ball(clay(0xe56b6f),0.16,0.11,0.08,0.5,0.52,0.28); bow.rotation.z=0.5; head.add(bow);
    const bow2=ball(clay(0xf28b8f),0.14,0.1,0.08,0.58,0.42,0.3); bow2.rotation.z=-0.4; head.add(bow2);
  }else if(hat==='cap'){
    const capMat=fabricMat('stripe',0xe56b6f,0xffffff);
    const crown=ball(capMat,0.62,0.42,0.6,0,0.42,-0.04); head.add(crown);
    const brim=ball(capMat,0.5,0.08,0.42,0,0.34,0.62); head.add(brim);
    head.add(ball(clay(0xffd166),0.11,0.11,0.11,0,0.82,-0.04));
  }else if(hat==='ribbon'){
    const r1=ball(clay(0xe56b6f),0.26,0.17,0.1,-0.2,0.72,0.28); r1.rotation.z=0.55; head.add(r1);
    const r2=ball(clay(0xf28b8f),0.26,0.17,0.1,0.2,0.72,0.28); r2.rotation.z=-0.55; head.add(r2);
    head.add(ball(clay(0xffd166),0.11,0.11,0.09,0,0.72,0.34));
  }else if(hat==='flower'){
    for(let i=0;i<7;i++){
      const a=i/7*TAU;
      const f=ball(clay([0xff8fab,0xffd166,0xffffff,0xc39bd3][i%4]),0.14,0.11,0.14,
        Math.cos(a)*0.52,0.52+Math.sin(a*2)*0.05,Math.sin(a)*0.5);
      head.add(f);
    }
  }
  // 影の接地感（コンタクトシャドウ）
  const blob=new THREE.Mesh(new THREE.CircleGeometry(0.62,24),
    new THREE.MeshBasicMaterial({map:softCircleTexture(),color:0x2a4a2a,transparent:true,opacity:0.32,depthWrite:false}));
  blob.rotation.x=-Math.PI/2; blob.position.y=0.025; blob.renderOrder=1; g.add(blob);
  g.userData={body,head,armL,armR,legL,legR,eyes:face.eyes,mouth:face.mouth,
    mouthOpen:face.mouthOpen,tongue:face.tongue,brows:face.brows,blob};
  return mergeStaticParts(g);
}
const VILLAGER_OUTFITS={
  mochi:{shirt:[0xff8fab,0xffffff,'dot'],bottom:0xffffff,skirt:true,iris:0xc44a6a,shoe:0xe56b6f},
  ponta:{shirt:[0x5da85f,0xffe29a,'check'],bottom:0x8a6a4a,iris:0x4a3320,shoe:0x6e4f33},
  himari:{shirt:[0x7ec8e3,0xffffff,'stripe'],bottom:0xffd166,skirt:true,iris:0x3a6a8a,shoe:0xf28c28},
  gon:{shirt:[0xe56b6f,0x5c4230,'stripe'],bottom:0x4a5a6a,iris:0x33241a,shoe:0x4a3b2c},
  yuki:{shirt:[0x9b7ec8,0xffffff,'star'],bottom:0xe8dcc8,skirt:true,iris:0x6a4a9a,shoe:0x9b7ec8},
  miso:{shirt:[0x4fb3a9,0xffd166,'leaf'],bottom:0x5b7fb8,iris:0x2a7a6a,shoe:0x3a8a80},
};
function makeAnimal2(v){
  const outfit=(v.guestId==='sora'?{shirt:[0xffd166,0xffffff,'stripe'],bottom:0x5d94b8,skirt:true,iris:0x3a6a8a,shoe:0xf28c28}
    :v.guestId==='kuma'?{shirt:[0x5da85f,0xffe29a,'check'],bottom:0x6e4f33,iris:0x4a3320,shoe:0x6e4f33}
    :VILLAGER_OUTFITS[v.id])||VILLAGER_OUTFITS.mochi;
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body);
  const bodyMat=skinMat(v.body), accentMat=skinMat(v.accent);
  const shirtMat=fabricMat(outfit.shirt[2],outfit.shirt[0],outfit.shirt[1]);
  const legL=new THREE.Group(), legR=new THREE.Group();
  legL.position.set(-0.18,0.58,0); legR.position.set(0.18,0.58,0);
  [legL,legR].forEach(leg=>{
    leg.add(cyl(bodyMat,0.16,0.42,0,-0.24,0));
    const shoe=makeShoe(outfit.shoe); shoe.position.set(0,-0.62,0.02); leg.add(shoe);
    body.add(leg);
  });
  if(outfit.skirt){
    const skirt=cyl(fabricMat('check',outfit.bottom,0xffffff),0.62,0.5,0,0.68,0,0.68);
    body.add(skirt);
    const skirtHem=mesh(new THREE.TorusGeometry(0.6,0.07,8,26),clay(0xffffff),0,0.45,0);
    skirtHem.rotation.x=Math.PI/2; body.add(skirtHem);
  }else{
    body.add(cyl(fabricMat('check',outfit.bottom,0xffffff),0.48,0.42,0,0.66,0,0.9));
  }
  const torso=ball(shirtMat,0.51,0.57,0.44,0,1.06,0); body.add(torso);
  const belly=ball(clay(0xfff6ea),0.3,0.36,0.13,0,0.98,0.36); belly.castShadow=false; body.add(belly);
  const collar=mesh(new THREE.TorusGeometry(0.25,0.09,10,22),clay(0xffffff),0,1.54,0.05);
  collar.rotation.x=Math.PI/2-0.25; body.add(collar);
  // リボン/ネクタイ
  if(outfit.skirt){
    const bow=ball(clay(outfit.shirt[0]),0.15,0.1,0.07,-0.13,1.48,0.44); bow.rotation.z=0.55; body.add(bow);
    const bow2=ball(clay(outfit.shirt[0]),0.15,0.1,0.07,0.13,1.48,0.44); bow2.rotation.z=-0.55; body.add(bow2);
    body.add(ball(clay(0xffd166),0.07,0.07,0.06,0,1.48,0.48));
  }else{
    const tie=box(clay(outfit.shirt[0]),0.16,0.42,0.06,0,1.28,0.45); tie.rotation.x=-0.12; body.add(tie);
  }
  const armL=new THREE.Group(), armR=new THREE.Group();
  armL.position.set(-0.51,1.36,0); armR.position.set(0.51,1.36,0);
  [armL,armR].forEach(arm=>{
    arm.add(cyl(shirtMat,0.185,0.36,0,-0.15,0,0.8));
    arm.add(cyl(bodyMat,0.13,0.32,0,-0.48,0));
    const paw=ball(bodyMat,0.16,0.17,0.16,0,-0.72,0); arm.add(paw);
    for(let i=0;i<3;i++) arm.add(ball(accentMat,0.045,0.07,0.045,-0.07+i*0.07,-0.86,0.06));
    body.add(arm);
  });
  armL.rotation.z=0.3; armR.rotation.z=-0.3;
  // しっぽ（種別）
  const tail=new THREE.Group(); tail.position.set(0,0.78,-0.42); body.add(tail);
  if(v.id==='mochi'){
    tail.add(ball(clay(0xffffff),0.24,0.24,0.24,0,0.05,-0.14));
  }else if(v.id==='ponta'||v.id==='yuki'){
    const t1=ball(bodyMat,0.26,0.3,0.52,0,0.12,-0.3); t1.rotation.x=-0.7; tail.add(t1);
    const t2=ball(clay(0xfff6ea),0.2,0.22,0.3,0,0.42,-0.52); t2.rotation.x=-0.7; tail.add(t2);
    if(v.id==='ponta') tail.add(ball(accentMat,0.27,0.14,0.3,0,0.26,-0.42));
  }else if(v.id==='miso'){
    const t1=cyl(bodyMat,0.11,0.85,0,0.3,-0.28,0.7); t1.rotation.x=0.85; tail.add(t1);
    [-0.12,-0.34].forEach((tz,i)=>tail.add(ball(accentMat,0.13,0.13,0.13,0,0.42+i*0.22,tz-0.18)));
  }else if(v.id==='himari'){
    for(let i=-1;i<=1;i++){
      const f=ball(accentMat,0.13,0.3,0.08,i*0.15,0.22,-0.2);
      f.rotation.x=-0.8; f.rotation.z=i*0.35; tail.add(f);
    }
  }else{
    const t1=cyl(accentMat,0.06,0.6,0,0.05,-0.26,0.6); t1.rotation.x=1.15; tail.add(t1);
    tail.add(ball(accentMat,0.13,0.18,0.13,0,-0.08,-0.5));
  }
  // 頭
  const head=new THREE.Group(); head.position.set(0,1.94,0); body.add(head);
  const skull=ball(bodyMat,0.62,0.58,0.57,0,0,0); head.add(skull);
  const face=makeFace2(head,{iris:outfit.iris,
    nose:v.id==='himari'?null:(v.id==='gon'?0xf2a7bb:0x8a5a5a),
    muzzle:v.id==='himari'?null:0xfff6ea});
  const ears=[];
  if(v.ear==='long'){
    [-0.27,0.27].forEach(ex=>{
      const ear=new THREE.Group(); ear.position.set(ex,0.5,0); ear.rotation.z=ex<0?0.15:-0.15;
      ear.add(ball(bodyMat,0.18,0.58,0.11,0,0.52,0));
      ear.add(ball(skinMat(0xffc2d4),0.1,0.44,0.06,0,0.5,0.07));
      ear.add(ball(bodyMat,0.13,0.2,0.09,0,1.02,0));
      head.add(ear); ears.push(ear);
    });
    const bow=ball(clay(0xe56b6f),0.14,0.1,0.07,0.3,0.52,0.3); bow.rotation.z=0.5; head.add(bow);
  }else if(v.ear==='round'){
    [-0.44,0.44].forEach(ex=>{
      const ear=new THREE.Group(); ear.position.set(ex,0.46,0);
      ear.add(ball(bodyMat,0.24,0.24,0.13,0,0,0));
      ear.add(ball(skinMat(0xffc2d4),0.12,0.12,0.07,0,0,0.09));
      head.add(ear); ears.push(ear);
    });
    if(v.id==='ponta'){
      [-0.25,0.25].forEach(ex=>{
        const patch=ball(accentMat,0.19,0.23,0.09,ex,0.06,0.5);
        patch.rotation.z=ex>0?-0.3:0.3; patch.castShadow=false; head.add(patch);
      });
    }
  }else if(v.ear==='tuft'){
    for(let i=-1;i<=1;i++){
      const t=ball(accentMat,0.11,0.34,0.11,i*0.15,0.66,0); t.rotation.z=i*0.42; head.add(t); ears.push(t);
    }
    const beak=mesh(new THREE.ConeGeometry(0.16,0.34,12),glossyMat(0xf28c28,0.4),0,-0.1,0.62);
    beak.rotation.x=Math.PI/2+0.18; head.add(beak);
    const beakLow=mesh(new THREE.ConeGeometry(0.12,0.24,12),glossyMat(0xf6a83c,0.4),0,-0.2,0.58);
    beakLow.rotation.x=Math.PI/2+0.35; head.add(beakLow);
    [-0.34,0.34].forEach(ex=>{
      const wing=ball(bodyMat,0.1,0.3,0.2,ex,-0.18,0.42); wing.rotation.z=ex>0?-0.4:0.4; head.add(wing);
    });
  }else{
    [-0.38,0.38].forEach(ex=>{
      const ear=new THREE.Group(); ear.position.set(ex,0.5,0); ear.rotation.z=ex<0?0.2:-0.2;
      ear.add(mesh(new THREE.ConeGeometry(0.26,0.62,14),bodyMat,0,0.26,0));
      const inner=mesh(new THREE.ConeGeometry(0.14,0.4,12),skinMat(0xffc2d4),0,0.2,0.1);
      ear.add(inner);
      ear.add(ball(accentMat,0.09,0.14,0.09,0,0.58,0));
      head.add(ear); ears.push(ear);
    });
    if(v.id==='gon'){
      [-0.17,0.17].forEach(tx=>{
        const tusk=mesh(new THREE.ConeGeometry(0.065,0.28,10),clay(0xfff6ea),tx,-0.2,0.54);
        tusk.rotation.x=-0.25; head.add(tusk);
      });
      for(let i=-1;i<=1;i++){
        const mane=ball(accentMat,0.13,0.3,0.13,i*0.16,0.62,-0.05);
        mane.rotation.z=i*0.35; head.add(mane);
      }
    }
    if(v.id==='miso'){
      [-0.2,0,0.2].forEach(sx=>{
        const stripe=box(accentMat,0.1,0.24,0.06,sx,0.44,0.52);
        stripe.rotation.x=0.3; stripe.castShadow=false; head.add(stripe);
      });
      [-1,1].forEach(s=>{
        for(let i=0;i<3;i++){
          const whisker=cyl(clay(0xffffff),0.012,0.5,s*0.52,-0.14+i*0.07,0.48);
          whisker.rotation.z=Math.PI/2+(i-1)*0.22*s;
          whisker.castShadow=false; head.add(whisker);
        }
      });
    }
    if(v.id==='yuki'){
      [-0.42,0.42].forEach(ex=>{
        const cheekFur=ball(clay(0xfff6ea),0.2,0.34,0.16,ex,-0.28,0.28);
        cheekFur.rotation.z=ex>0?-0.35:0.35; head.add(cheekFur);
      });
      const flower=ball(clay(0xff8fab),0.13,0.13,0.08,0.42,0.42,0.42); head.add(flower);
      head.add(ball(clay(0xffd166),0.06,0.06,0.05,0.42,0.42,0.5));
    }
  }
  const blob=new THREE.Mesh(new THREE.CircleGeometry(0.62,24),
    new THREE.MeshBasicMaterial({map:softCircleTexture(),color:0x2a4a2a,transparent:true,opacity:0.32,depthWrite:false}));
  blob.rotation.x=-Math.PI/2; blob.position.y=0.025; blob.renderOrder=1; g.add(blob);
  g.userData={body,head,armL,armR,legL,legR,eyes:face.eyes,mouth:face.mouth,
    mouthOpen:face.mouthOpen,tongue:face.tongue,brows:face.brows,tail,ears,blob};
  return mergeStaticParts(g);
}

/* 主人公 */
const player={
  group:makeChibi2({hat:'straw'}), pos:new THREE.Vector3(S.pos[0]||0,0,S.pos[1]??10),
  angle:Math.PI, speed:0, target:null, walkT:0, tool:null, toolGroup:new THREE.Group(),
};
player.group.position.copy(player.pos);
player.group.scale.setScalar(1.12);
scene.add(player.group);
player.group.userData.armR.add(player.toolGroup);
player.toolGroup.position.set(0,-0.58,0.05);
/* 導入の質問で決まった見た目を主人公に反映する */
function applyPlayerLook(){
  const girl=S.gender==='girl';
  const cloth=S.clothing||{};
  const shirtDef=cloth.shirt&&CLOTHING[cloth.shirt]?CLOTHING[cloth.shirt].shirt:null;
  const look={
    skin:S.skin, hair:S.hairColor, iris:S.iris,
    hairStyle:cloth.hairStyle||(girl?(S.face===2?'long':'bob'):'short'),
    shirt:shirtDef||(girl?[0xff8fab,0xffffff,'dot']:[0x4fb3a9,0xffffff,'leaf']),
    pants:girl?0xe56b6f:0x5b7fb8,
    hat:cloth.hat!==undefined?cloth.hat:(girl?null:'straw'),
  };
  const old=player.group;
  const pos=old.position.clone(), rotY=old.rotation.y;
  scene.remove(old);
  player.group=makeChibi2(look);
  player.group.position.copy(pos);
  player.group.rotation.y=rotY;
  player.group.scale.setScalar(1.12);
  scene.add(player.group);
  player.group.userData.armR.add(player.toolGroup);
  player.toolGroup.position.set(0,-0.58,0.05);
}
function setTool(kind){
  player.tool=kind;
  while(player.toolGroup.children.length) player.toolGroup.remove(player.toolGroup.children[0]);
  if(kind==='rod'){
    const rod=cyl(clay(0x8a5a38),0.05,3.0,0,1.05,0.6,0.35);
    rod.rotation.x=1.05; player.toolGroup.add(rod);
    player.toolGroup.add(ball(clay(0xe56b6f),0.09,0.09,0.09,0,0.12,0.1));
  }else if(kind==='net'){
    const stick=cyl(clay(0x8a5a38),0.035,1.5,0,0.55,0.3);
    stick.rotation.x=0.7; player.toolGroup.add(stick);
    const hoop=mesh(new THREE.TorusGeometry(0.42,0.045,8,24),clay(0x7ec8e3),0,1.25,0.85);
    hoop.rotation.x=0.5; player.toolGroup.add(hoop);
    const bagNet=ball(new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:0.35,roughness:1}),
      0.4,0.5,0.4,0,1.05,0.95);
    bagNet.castShadow=false; player.toolGroup.add(bagNet);
  }else if(kind==='shovel'){
    const stick=cyl(clay(0x8a5a38),0.04,1.1,0,0.4,0.25); stick.rotation.x=0.8; player.toolGroup.add(stick);
    const blade=box(clay(0xb8c4cc),0.34,0.5,0.07,0,0.85,0.68); blade.rotation.x=0.8; player.toolGroup.add(blade);
  }else if(kind==='axe'){
    const stick=cyl(clay(0xa9743f),0.045,1.25,0,0.45,0.28); stick.rotation.x=0.75; player.toolGroup.add(stick);
    const head=box(clay(0x9aa4ac),0.16,0.52,0.62,0,0.95,0.72); head.rotation.x=0.75; player.toolGroup.add(head);
    const edge=box(clay(0xd8e2ea),0.1,0.58,0.2,0,0.82,1.02); edge.rotation.x=0.75; player.toolGroup.add(edge);
  }else if(kind==='watering'){
    const body=cyl(clay(0x5d94b8),0.34,0.55,0,0.25,0.42,0.85); player.toolGroup.add(body);
    const spout=cyl(clay(0x4a7a9e),0.07,0.75,0,0.42,0.85,0.5); spout.rotation.x=1.05; player.toolGroup.add(spout);
    const rose=ball(clay(0xffd166),0.17,0.13,0.17,0,0.62,1.18); player.toolGroup.add(rose);
    const handle=mesh(new THREE.TorusGeometry(0.3,0.05,8,20,Math.PI),clay(0x4a7a9e),0,0.58,0.42);
    player.toolGroup.add(handle);
  }else if(kind==='slingshot'){
    const grip=cyl(clay(0x8a5a38),0.05,0.55,0,0.2,0.3); grip.rotation.x=0.5; player.toolGroup.add(grip);
    [-1,1].forEach(s=>{
      const fork=cyl(clay(0xa9743f),0.04,0.55,s*0.17,0.62,0.48);
      fork.rotation.z=s*-0.42; fork.rotation.x=0.35; player.toolGroup.add(fork);
    });
    const band=box(clay(0xe56b6f),0.62,0.06,0.06,0,0.88,0.58); player.toolGroup.add(band);
    player.toolGroup.add(ball(clay(0x8a8f96),0.09,0.09,0.09,0,0.82,0.5));
  }
  updateToolChip();
}
function updateToolChip(){
  const label=$('#toolLabel'), icon=$('#toolIcon');
  if(!label) return;
  const t=S.tool?TOOLS[S.tool]:null;
  label.textContent=t?t.name:'どうぐ';
  const name=t?t.icon:'tool';
  if(icon.dataset.icon!==name){ icon.dataset.icon=name; icon.innerHTML=iconSvg(name); }
}
function equipTool(kind){
  if(kind&&!S.tools[kind]){ toast(`${TOOLS[kind].name}を持っていないよ。お店で買えるよ`); return false; }
  S.tool=kind; save(); setTool(kind); AudioSys.equip();
  toast(kind?`${TOOLS[kind].name}を持った`:'道具をしまった',1500);
  return true;
}
/* 道具の振り: 構え→振り→ヒットストップ的間→フォロー（桜井原則） */
const toolAnim={t:1,dur:0.55,onHit:null,hitDone:true,kind:null};
function swingTool(kind,onHit){
  if(S.tool!==kind) setTool(kind);
  toolAnim.t=0; toolAnim.onHit=onHit; toolAnim.hitDone=false; toolAnim.kind=kind;
  AudioSys.swing();
}
function updateToolAnim(dt){
  if(toolAnim.t>=1) return;
  toolAnim.t+=dt/toolAnim.dur;
  const t=clamp(toolAnim.t,0,1), arm=player.group.userData.armR;
  if(!arm) return;
  if(t<0.22){ // 構え（瞬時に大きく）
    arm.rotation.x=lerp(0,-2.5,t/0.22);
  }else if(t<0.38){ // 振り抜き
    arm.rotation.x=lerp(-2.5,-0.55,(t-0.22)/0.16);
  }else if(t<0.52){ // ヒットストップ的間（余韻を粘る）
    arm.rotation.x=-0.55+Math.sin(t*90)*0.03;
  }else{ // フォローから戻る
    arm.rotation.x=lerp(-0.55,0,(t-0.52)/0.48);
  }
  if(!toolAnim.hitDone&&t>0.34){
    toolAnim.hitDone=true;
    if(toolAnim.onHit) toolAnim.onHit();
  }
  if(toolAnim.t>=1){ arm.rotation.x=0; }
}

/* 住民AI */
/* 引っ越し・新規住民: 空き家に入った来客はセーブの residentSwap で姿を差し替える */
const GUESTS={
  sora:{id:'sora',name:'そら',species:'ことり',personality:'akarui',body:0x7ec8e3,accent:0x3a6fd8,ear:'tuft',pitch:920,
    lines:['空から見た村、とってもきれいだったよ！','歌うと風が返事してくれるんだ。','この村に住めたらいいなあ。'],
    night:['星空って、空の地図みたいだね。','夜は羽を休める時間だよ。']},
  kuma:{id:'kuma',name:'くまのすけ',species:'くま',personality:'nonbiri',body:0x9a6a4a,accent:0x6e4f33,ear:'round',pitch:430,
    lines:['はちみつ、好きかい？森で見つけたんだ。','のんびり昼寝するのが一番だね。','この村は空気がおいしいね。'],
    night:['夜は静かで、よく眠れそうだ。','月明かりの森もいいもんだよ。']},
};
Object.entries(S.residentSwap||{}).forEach(([slot,guestId])=>{
  const v=VILLAGERS.find(x=>x.id===slot), g=GUESTS[guestId];
  if(v&&g) Object.assign(v,{name:g.name,species:g.species,personality:g.personality,
    body:g.body,accent:g.accent,ear:g.ear,pitch:g.pitch,lines:g.lines,night:g.night,guestId});
});
const villagers=VILLAGERS.map((v,i)=>{
  const group=makeAnimal2(v);
  const start=[v.home[0]+rand(-2,2),v.home[1]+4.5];
  group.position.set(start[0],0,start[1]);
  group.scale.setScalar(1.12);
  scene.add(group);
  return {...v,group,pos:group.position,angle:rand(TAU),target:null,wait:rand(1,4),
    walkT:rand(10),speed:0,seed:i*1.37,homePos:{x:v.home[0],z:v.home[1]+4.2}};
});
/* 導入キャラの実体 */
secretary.group=makeAnimal2({id:'yuki',name:'モカ',body:0xf6e3c2,accent:0xc98a5a,ear:'round'});
secretary.group.position.set(-15.6,0,-9.2); secretary.group.rotation.y=0.4;
secretary.group.scale.setScalar(1.12); scene.add(secretary.group);
guide.group=makeAnimal2({id:'miso',name:'ミケ',body:0xb8bcc4,accent:0x6a6e78,ear:'point'});
guide.group.scale.setScalar(1.12); guide.group.visible=false; scene.add(guide.group);
const shopkeeper={name:'ポポ',pitch:500,group:null};
shopkeeper.group=makeAnimal2({id:'ponta',name:'ポポ',body:0xc98a5a,accent:0x7a4f2c,ear:'tuft'});
shopkeeper.group.scale.setScalar(1.12); shopkeeper.group.visible=false;
shopkeeper.group.position.set(0,0,-0.9); scene.add(shopkeeper.group);
const hangouts=[{x:0,z:-1.5},{x:-4,z:5.5},{x:4.5,z:5},{x:-14,z:8},{x:12,z:12.5},{x:0,z:14},{x:-2,z:-13},{x:8,z:-5},
  {x:-31,z:0},{x:33,z:9},{x:36,z:3},{x:-34,z:11},{x:0,z:-34},{x:28,z:14}];
function villagerGoal(v,h){
  // 生活リズム: 夜は家の前、朝は広場、昼はあちこち（条例で前後する）
  const homeH=S.ordinance==='night'?24:S.ordinance==='early'?21:22;
  const wakeH=S.ordinance==='early'?4.5:S.ordinance==='night'?7:5.5;
  if(h>=homeH||h<wakeH) return v.homePos;
  if(h<9) return pick(hangouts.slice(0,3));
  if(v.personality==='genki') return pick(hangouts);
  if(v.personality==='nonbiri') return pick([hangouts[3],hangouts[5],v.homePos]);
  if(v.personality==='aniki') return pick([{x:0,z:-16},{x:0,z:12},{x:0,z:-1.5}]);
  if(v.personality==='kimagure'&&h>=18) return {x:-14.5,z:-18.5};
  return pick(hangouts);
}

/* 虫 */
const bugs=[];
function makeBug(kind){
  const g=new THREE.Group();
  const meta=SPECIES[kind]||{};
  if(meta.wing||['bug_chou','bug_ageha','bug_aosuji','bug_kichou','bug_shijimi','bug_kuroageha','bug_mitsubachi'].includes(kind)){
    const col=meta.color||0xffffff;
    const wm=new THREE.MeshStandardMaterial({color:col,roughness:0.7,side:THREE.DoubleSide});
    const wl=ball(wm,0.3,0.05,0.22,-0.28,0,0), wr=ball(wm,0.3,0.05,0.22,0.28,0,0);
    wl.castShadow=wr.castShadow=false; g.add(wl,wr);
    g.add(ball(clay(0x4a3b2c),0.07,0.07,0.26,0,0,0));
    g.userData.wings=[wl,wr];
  }else if(kind==='bug_hotaru'){
    const b=ball(new THREE.MeshStandardMaterial({color:0xfff2a8,emissive:0xffd94d,emissiveIntensity:1.6}),0.13,0.13,0.13,0,0,0);
    b.castShadow=false; g.add(b);
    const glow=ball(new THREE.MeshBasicMaterial({color:0xffe98a,transparent:true,opacity:0.3}),0.34,0.34,0.34,0,0,0);
    glow.castShadow=false; g.add(glow);
  }else if(['bug_kabuto','bug_kuwagata','bug_kabutomushi2'].includes(kind)){
    g.add(ball(clay(meta.color||0x5c4230),0.26,0.2,0.36,0,0,0));
    if(kind==='bug_kabuto'){
      const horn=mesh(new THREE.ConeGeometry(0.08,0.5,8),clay(0x4a3325),0,0.16,0.42);
      horn.rotation.x=1.9; g.add(horn);
    }else[-0.14,0.14].forEach(hx=>{
      const jaw=mesh(new THREE.ConeGeometry(0.06,0.44,8),clay(0x3a2e26),hx,0.12,0.44);
      jaw.rotation.x=1.7; jaw.rotation.z=hx>0?-0.35:0.35; g.add(jaw);
    });
  }else if(meta.beetle||['bug_tento','bug_dangomushi','bug_gen','bug_koorogi','bug_batta','bug_kamakiri','bug_semi','bug_minomushi'].includes(kind)){
    const col=meta.color||0xe5453c;
    g.add(ball(clay(col),0.2,0.16,0.28,0,0,0));
    g.add(ball(clay(0x33302e),0.11,0.1,0.11,0,0.06,0.28));
    if(kind==='bug_tento'){
      g.add(ball(clay(0x33302e),0.05,0.04,0.05,0.08,0.13,0.05));
      g.add(ball(clay(0x33302e),0.05,0.04,0.05,-0.1,0.12,-0.06));
    }
    if(['bug_batta','bug_koorogi','bug_kamakiri'].includes(kind)){
      [-0.16,0.16].forEach(lx=>{
        const leg=cyl(clay(col),0.035,0.42,lx,-0.08,-0.12);
        leg.rotation.z=lx>0?-0.9:0.9; g.add(leg);
      });
    }
    if(kind==='bug_semi'){
      const wm=new THREE.MeshStandardMaterial({color:0xd8f2fb,transparent:true,opacity:0.6,side:THREE.DoubleSide});
      const wl=ball(wm,0.3,0.03,0.16,-0.26,0.1,-0.08), wr=ball(wm,0.3,0.03,0.16,0.26,0.1,-0.08);
      wl.castShadow=wr.castShadow=false; g.add(wl,wr); g.userData.wings=[wl,wr];
    }
  }else if(kind==='bug_katatsumuri'){
    g.add(ball(clay(0xf2e3c2),0.3,0.14,0.16,0,-0.05,0.05));
    const shellB=ball(clay(0xc98a5a),0.22,0.22,0.2,0,0.12,-0.12); g.add(shellB);
    [-0.08,0.08].forEach(ax=>g.add(cyl(clay(0xf2e3c2),0.025,0.3,ax,0.18,0.32)));
  }else if(kind==='bug_kaeru'){
    g.add(ball(clay(0x6fc463),0.26,0.2,0.3,0,0,0));
    [-0.13,0.13].forEach(ex=>{
      g.add(ball(clay(0xffffff),0.09,0.09,0.09,ex,0.18,0.2));
      g.add(ball(clay(0x33302e),0.045,0.045,0.045,ex,0.2,0.27));
    });
  }else{ // とんぼ
    g.add(ball(clay(meta.color||0xe56b6f),0.06,0.06,0.42,0,0,0));
    const wm=new THREE.MeshStandardMaterial({color:0xd8f2fb,transparent:true,opacity:0.65,side:THREE.DoubleSide});
    const wl=ball(wm,0.42,0.02,0.1,-0.4,0.05,0.1), wr=ball(wm,0.42,0.02,0.1,0.4,0.05,0.1);
    wl.castShadow=wr.castShadow=false; g.add(wl,wr);
    g.userData.wings=[wl,wr];
  }
  return g;
}
const HABITAT_SPOTS={
  flower:[[36,8],[7.5,12],[-13,-1.6],[13,-3.4],[-6.5,11.8]],
  forest:[[-36,-6],[-33,-13],[27,-13],[-12,-36],[14,-36]],
  pond:[[-17,14.5],[-34,11],[3,-17.5],[-28,-17.5]],
  grass:[[0,12],[-20,8],[20,6],[-8,-12],[12,12]],
  island:[[0,206],[6,214],[-6,214],[0,218]],
};
function bugKindsNow(){
  return Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='bug');
}
function spawnOneBug(){
  const onIsland=ISLAND_ON;
  let pool=bugKindsNow().filter(speciesAvailable);
  if(!onIsland) pool=pool.filter(id=>SPECIES[id].habitat!=='island');
  else pool=pool.filter(id=>SPECIES[id].habitat==='island'||['bug_ageha','bug_kuroageha','bug_kabuto','bug_kuwagata','bug_mitsubachi','bug_kaeru'].includes(id));
  if(!pool.length) pool=['bug_dangomushi'];
  const kind=pickSpecies(pool);
  const hab=onIsland?'island':(SPECIES[kind]&&SPECIES[kind].habitat)||'grass';
  const spot=pick(HABITAT_SPOTS[hab]||HABITAT_SPOTS.grass);
  const x=spot[0]+rand(-3.5,3.5), z=spot[1]+rand(-2.5,2.5);
  const g=makeBug(kind);
  g.position.set(x,rand(0.8,1.6),z);
  scene.add(g);
  const rec={kind,group:g,pos:g.position,t:rand(100),center:{x,z},caught:false};
  bugs.push(rec);
  return rec;
}
function spawnBugs(){
  bugs.forEach(b=>scene.remove(b.group)); bugs.length=0;
  const n=ISLAND_ON?8:weatherOf()==='snow'?3:weatherOf()==='rain'?5:7;
  for(let i=0;i<n;i++) spawnOneBug();
}
spawnBugs();

/* ---------- 家の中（模様替え） ---------- */
const interior=new THREE.Group(); interior.visible=false; scene.add(interior);
const HOME_SIZES=[{w:9,d:8},{w:11,d:9},{w:13,d:10},{w:15,d:11}];
const HOME_COSTS=[10000,30000,80000,180000]; // 頭金→増築1→2→3
function homeRoom(){ return HOME_SIZES[clamp(S.houseLevel||0,0,3)]; }
let ROOM={w:9,d:8};
let roomWallMat,roomFloorMat;
{
  roomFloorMat=new THREE.MeshStandardMaterial({map:floorTexture([4,4]),roughness:0.72,
    bumpMap:floorTexture([4,4]),bumpScale:0.5});
  const floor=mesh(BOX,roomFloorMat,0,-0.11,1.8); floor.scale.set(ROOM.w+1.6,0.22,ROOM.d+5.4);
  floor.castShadow=false; interior.add(floor);
  // 床板の線
  for(let i=-4;i<=4;i++){
    const line=box(new THREE.MeshStandardMaterial({color:0xc08a4e,roughness:1}),ROOM.w,0.02,0.06,0,0.012,i*0.95);
    line.castShadow=false; interior.add(line);
  }
  roomWallMat=new THREE.MeshStandardMaterial({
    map:wallpaperTexture(WALLPAPERS[S.wallpaper].color,WALLPAPERS[S.wallpaper].pattern),roughness:0.96});
  const back=mesh(BOX,roomWallMat,0,3.4,-ROOM.d/2-0.25); back.scale.set(ROOM.w+1.6,7.2,0.5); back.castShadow=false; interior.add(back);
  [-1,1].forEach(s=>{
    const side=mesh(BOX,roomWallMat,s*(ROOM.w/2+0.25),3.4,0); side.scale.set(0.5,7.2,ROOM.d+1.6);
    side.castShadow=false; interior.add(side);
  });
  // 窓（外の光）
  const winMat=new THREE.MeshStandardMaterial({color:0xbfe6f5,emissive:0x9fd4ee,emissiveIntensity:0.55,roughness:0.3});
  windowMats.push(winMat);
  interior.add(box(clay(0xffffff),2.2,2.2,0.18,0,3.1,-ROOM.d/2+0.05));
  const win=box(winMat,1.9,1.9,0.2,0,3.1,-ROOM.d/2+0.06); win.castShadow=false; interior.add(win);
  interior.add(box(clay(0xffffff),0.12,1.9,0.22,0,3.1,-ROOM.d/2+0.07));
  interior.add(box(clay(0xffffff),1.9,0.12,0.22,0,3.1,-ROOM.d/2+0.07));
  // カーテン
  [-1.28,1.28].forEach(cx=>{
    const cur=ball(clay(0xffb7cd),0.3,1.05,0.16,cx,3.05,-ROOM.d/2+0.28); interior.add(cur);
  });
  // ドア（手前）
  const doorG=new THREE.Group(); doorG.position.set(3.4,0,ROOM.d/2+0.4);
  doorG.add(box(clay(0x7a4f2c),1.3,2.5,0.18,0,1.25,0));
  doorG.add(ball(clay(0xffd166),0.1,0.1,0.1,0.45,1.25,-0.14));
  interior.add(doorG);
  // 壁の絵
  const pic=box(clay(0xffffff),1.3,1.0,0.1,-3,3.2,-ROOM.d/2+0.08); interior.add(pic);
  interior.add(ball(clay(0xffd166),0.28,0.28,0.06,-3.25,3.45,-ROOM.d/2+0.15));
  interior.add(ball(clay(0x5da85f),0.55,0.3,0.06,-2.95,2.95,-ROOM.d/2+0.15));
  // 天井ランプ
  const lampMat=new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xffdf9e,emissiveIntensity:0.9});
  lampMats.push(lampMat);
  interior.add(cyl(clay(0x8a6a52),0.04,1.0,0,5.1,0.8));
  const shade=mesh(new THREE.CylinderGeometry(0.27,0.56,0.52,16),lampMat,0,4.55,0.8);
  shade.castShadow=false; interior.add(shade);
  const roomLight=new THREE.PointLight(0xffe2b0,14,16,1.6);
  roomLight.position.set(0,4.2,0.5); interior.add(roomLight);
}
const homeShell=new THREE.Group();
[...interior.children].forEach(c=>homeShell.add(c));
interior.add(homeShell);
function applyHomeSize(){
  ROOM=homeRoom();
  homeShell.scale.set(ROOM.w/9,1,ROOM.d/8);
}
applyHomeSize();
const starGlow=bendify(new THREE.MeshStandardMaterial({color:0xffec95,emissive:0xffb522,emissiveIntensity:1.5}));
function buildFurniture(id){
  if(prizes[id]) return makePrize(id,{box,ball,cyl,clay,wood:woodMat(0xa9743f),glow:starGlow});
  const g=new THREE.Group();
  const wood=woodMat(0xa9743f), wood2=woodMat(0xc08a4e);
  if(id==='chair'){
    g.add(cyl(fabricMat('dot',0xe56b6f,0xffffff),0.52,0.24,0,0.62,0));
    g.add(ball(fabricMat('dot',0xf28b8f,0xffffff),0.5,0.18,0.5,0,0.78,0));
    const back=ball(fabricMat('dot',0xe56b6f,0xffffff),0.52,0.62,0.18,0,1.25,-0.42); g.add(back);
    [[-0.36,-0.36],[0.36,-0.36],[-0.36,0.36],[0.36,0.36]].forEach(([x,z])=>g.add(cyl(wood,0.07,0.55,x,0.28,z)));
  }else if(id==='table'){
    g.add(cyl(wood2,0.95,0.16,0,0.92,0));
    g.add(cyl(wood,0.14,0.85,0,0.45,0));
    g.add(cyl(wood,0.5,0.12,0,0.07,0));
    g.add(ball(clay(0xffffff),0.24,0.14,0.24,0.3,1.06,0.15)); // カップ
    g.add(ball(clay(0xf58a2a),0.17,0.17,0.17,-0.35,1.14,-0.1)); // みかん
  }else if(id==='lamp'){
    g.add(cyl(clay(0x8a6a52),0.36,0.12,0,0.06,0));
    g.add(cyl(clay(0x8a6a52),0.06,1.5,0,0.85,0));
    const starMat=new THREE.MeshStandardMaterial({color:0xffe98a,emissive:0xffd94d,emissiveIntensity:1.1,roughness:0.5});
    lampMats.push(starMat);
    const star=mesh(new THREE.OctahedronGeometry(0.52,0),starMat,0,1.95,0);
    star.scale.y=1.25; star.castShadow=false; g.add(star);
  }else if(id==='plant'){
    g.add(cyl(clay(0xc46a4a),0.42,0.62,0,0.31,0,0.78));
    g.add(cyl(clay(0xa95438),0.46,0.14,0,0.64,0));
    for(let i=0;i<6;i++){
      const a=i/6*TAU, leaf=ball(clay(pick([0x4f9e4d,0x5fb357,0x6fc463])),0.16,0.55,0.3,
        Math.cos(a)*0.3,1.15,Math.sin(a)*0.3);
      leaf.rotation.set(Math.sin(a)*0.7,0,-Math.cos(a)*0.7); g.add(leaf);
    }
  }else if(id==='rug'){
    const rug=cyl(fabricMat('check',0xf2a65a,0xfff3dd),1.25,0.06,0,0.03,0); rug.castShadow=false; g.add(rug);
    const inner=cyl(fabricMat('dot',0xffd9a0,0xffffff),0.85,0.07,0,0.035,0); inner.castShadow=false; g.add(inner);
    const center=cyl(fabricMat('star',0xe56b6f,0xffe29a),0.4,0.08,0,0.04,0); center.castShadow=false; g.add(center);
  }else if(id==='shelf'){
    g.add(box(wood,1.7,2.3,0.5,0,1.15,-0.1));
    [0.55,1.25,1.95].forEach(y=>{
      g.add(box(wood2,1.5,0.1,0.55,0,y,0.05));
      let bx=-0.62;
      while(bx<0.55){
        const bw=rand(0.13,0.2);
        g.add(box(clay(pick([0xe56b6f,0x7ec8e3,0xffd166,0x5da85f,0x9b7ec8,0xf2a7bb])),
          bw,rand(0.42,0.58),0.36,bx+bw/2,y+0.3,0.08));
        bx+=bw+0.03;
      }
    });
  }else if(id==='bed'){
    g.add(box(wood2,1.9,0.5,2.9,0,0.32,0));
    g.add(box(clay(0xffffff),1.75,0.34,2.75,0,0.72,0));
    const blanket=box(fabricMat('star',0x7ec8e3,0xffffff),1.82,0.24,1.85,0,0.86,0.42); g.add(blanket);
    g.add(ball(clay(0xffffff),0.62,0.2,0.42,0,0.95,-1.05));
    g.add(box(wood,1.9,1.15,0.18,0,0.85,-1.5));
    g.add(ball(clay(0xffd166),0.2,0.2,0.2,0.45,1.0,0.5));
  }else if(id==='tv'){
    g.add(box(wood,1.7,0.55,0.6,0,0.28,0));
    g.add(box(clay(0x3a3f4a),1.75,1.1,0.14,0,1.35,0));
    const screenMat=new THREE.MeshStandardMaterial({color:0x9fd8ef,emissive:0x6fb8d8,emissiveIntensity:0.7,roughness:0.3});
    windowMats.push(screenMat);
    const scr=box(screenMat,1.55,0.92,0.16,0,1.35,0.01); scr.castShadow=false; g.add(scr);
    g.add(ball(clay(0xffd166),0.17,0.17,0.05,-0.45,1.58,0.1));
    g.add(ball(clay(0x5da85f),0.5,0.22,0.05,0.1,1.08,0.1));
  }else if(id==='sofa'){
    const fab=fabricMat('dot',0x7ec8e3,0xffffff);
    g.add(box(fab,2.5,0.62,1.15,0,0.55,0));
    g.add(box(fab,2.5,1.05,0.34,0,1.15,-0.46));
    [-1.18,1.18].forEach(x=>g.add(ball(fab,0.34,0.55,0.62,x,0.95,0)));
    [-0.6,0.6].forEach(x=>g.add(ball(fabricMat('check',0xffd166,0xffffff),0.42,0.42,0.2,x,1.0,-0.25)));
  }else if(id==='piano'){
    g.add(box(clay(0x4a3b2c),2.3,1.5,0.85,0,1.05,-0.15));
    g.add(box(clay(0xffffff),2.05,0.14,0.5,0,0.92,0.42));
    for(let i=0;i<10;i++) g.add(box(clay(0x2e2a26),0.11,0.16,0.3,-0.9+i*0.2,0.98,0.5));
    [-0.95,0.95].forEach(x=>g.add(box(clay(0x4a3b2c),0.18,0.62,0.7,x,0.31,0)));
    g.add(box(wood,1.15,0.16,0.45,0,0.58,1.05));
  }else if(id==='aquarium'){
    g.add(box(wood,1.9,0.75,0.85,0,0.38,0));
    const glass=new THREE.MeshStandardMaterial({color:0x9fd8ef,transparent:true,opacity:0.55,roughness:0.15});
    const tank=box(glass,1.8,1.05,0.78,0,1.32,0); tank.castShadow=false; g.add(tank);
    g.add(ball(clay(0xf58a2a),0.2,0.13,0.09,-0.4,1.35,0.1));
    g.add(ball(clay(0xe56b6f),0.17,0.11,0.08,0.35,1.55,-0.08));
    g.add(ball(clay(0x4f9e4d),0.14,0.4,0.14,0.68,1.15,0.12));
  }else if(id==='fireplace'){
    g.add(box(stoneMat(0xb0765a,[3,3]),1.9,2.5,0.8,0,1.25,-0.2));
    g.add(box(clay(0x3a2e26),1.05,1.05,0.3,0,0.72,0.24));
    const flameMat=new THREE.MeshStandardMaterial({color:0xffa63c,emissive:0xff7a1e,emissiveIntensity:1.6});
    lampMats.push(flameMat);
    const fl=ball(flameMat,0.34,0.52,0.2,0,0.72,0.34); fl.castShadow=false; g.add(fl);
    g.add(box(wood2,2.15,0.18,0.95,0,2.58,-0.2));
    g.add(cyl(wood,0.13,0.9,0,0.3,0.36));
  }
  return g;
}
const placedGroup=new THREE.Group(); interior.add(placedGroup);
function refreshPlaced(){
  while(placedGroup.children.length) placedGroup.remove(placedGroup.children[0]);
  S.placed.forEach(p=>{
    const f=buildFurniture(p.id);
    f.position.set(p.x,0,p.z); f.rotation.y=p.rot||0;
    placedGroup.add(f);
  });
}
refreshPlaced();

/* ---------- 入室できる室内（住民の家・店・役場・博物館） ---------- */
const interiors={}; // id -> {group,w,d,label,exit:{x,z},npcId}
function makeRoomShell(w,d,wallColor,pattern,floorRepeat=[4,4]){
  const g=new THREE.Group();
  const floorMat=new THREE.MeshStandardMaterial({map:floorTexture(floorRepeat),roughness:0.72});
  const floor=mesh(BOX,floorMat,0,-0.11,1.8); floor.scale.set(w+1.6,0.22,d+5.4);
  floor.castShadow=false; g.add(floor);
  const wallMatI=new THREE.MeshStandardMaterial({map:wallpaperTexture(wallColor,pattern),roughness:0.96});
  const back=mesh(BOX,wallMatI,0,3.4,-d/2-0.25); back.scale.set(w+1.6,7.2,0.5); back.castShadow=false; g.add(back);
  [-1,1].forEach(s=>{
    const side=mesh(BOX,wallMatI,s*(w/2+0.25),3.4,0); side.scale.set(0.5,7.2,d+1.6);
    side.castShadow=false; g.add(side);
  });
  const winMat=new THREE.MeshStandardMaterial({color:0xbfe6f5,emissive:0x9fd4ee,emissiveIntensity:0.5,roughness:0.3});
  windowMats.push(winMat);
  [-w/4,w/4].forEach(wx=>{
    g.add(box(clay(0xffffff),1.85,1.85,0.16,wx,3.15,-d/2+0.05));
    const win=box(winMat,1.58,1.58,0.18,wx,3.15,-d/2+0.06); win.castShadow=false; g.add(win);
    g.add(box(clay(0xffffff),0.1,1.58,0.2,wx,3.15,-d/2+0.07));
  });
  const doorG=new THREE.Group(); doorG.position.set(w/2-1.1,0,d/2+0.4);
  doorG.add(box(clay(0x7a4f2c),1.3,2.5,0.18,0,1.25,0));
  doorG.add(ball(clay(0xffd166),0.1,0.1,0.1,0.45,1.25,-0.14));
  g.add(doorG);
  const lampMat=new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xffdf9e,emissiveIntensity:0.9});
  lampMats.push(lampMat);
  g.add(cyl(clay(0x8a6a52),0.04,1.0,0,5.1,0.6));
  const shade=mesh(new THREE.CylinderGeometry(0.27,0.56,0.52,16),lampMat,0,4.55,0.6);
  shade.castShadow=false; g.add(shade);
  const light=new THREE.PointLight(0xffe2b0,14,18,1.6);
  light.position.set(0,4.2,0.4); g.add(light);
  g.visible=false; scene.add(g);
  return g;
}
function furnishRoom(g,list){
  list.forEach(([id,x,z,rot=0])=>{
    const f=buildFurniture(id); f.position.set(x,0,z); f.rotation.y=rot; g.add(f);
  });
}
/* 住民の家（性格で家具と壁紙が違う） */
const VILLAGER_ROOMS={
  mochi:{wall:0xf6cfda,pattern:'dot',items:[['rug',0,0],['bed',-2.6,-2.2,Math.PI/2],['table',1.8,-1.6],['chair',1.8,0.2,Math.PI],['plant',3.2,-2.6],['lamp',-3.3,1.8]]},
  ponta:{wall:0xcfe6c4,pattern:'stripe',items:[['rug',0,0.4],['sofa',0,-2.4],['table',0,-0.7],['shelf',-3.4,-2.4],['plant',3.3,-2.5],['tv',2.6,1.6,-Math.PI/2]]},
  himari:{wall:0xfff0b8,pattern:'dot',items:[['rug',0,0],['piano',-2.2,-2.5],['chair',-2.2,-0.9,Math.PI],['table',2.2,-1.8],['plant',3.4,0.8],['lamp',3.2,-2.8]]},
  gon:{wall:0xd8c8b0,pattern:'stripe',items:[['rug',0,0.2],['bed',2.7,-2.2,-Math.PI/2],['table',-1.8,-1.8],['chair',-1.8,0,Math.PI],['fireplace',-3.5,-2.6,Math.PI/2],['shelf',3.4,1.4,-Math.PI/2]]},
  yuki:{wall:0xe4dcf2,pattern:'star',items:[['rug',0,0],['shelf',-3.4,-2.4],['sofa',1.4,-2.3],['table',1.4,-0.7],['plant',3.4,-2.6],['lamp',-3.3,1.6],['aquarium',3.3,1.2,-Math.PI/2]]},
  miso:{wall:0xbfe0f2,pattern:'stripe',items:[['rug',0,0.3],['aquarium',-2.6,-2.6],['sofa',1.8,-2.2],['table',0.4,-0.5],['bed',3.0,1.4,-Math.PI/2],['plant',-3.4,1.8]]},
};
VILLAGERS.forEach(v=>{
  const spec=VILLAGER_ROOMS[v.id];
  const g=makeRoomShell(9,8,spec.wall,spec.pattern);
  furnishRoom(g,spec.items);
  interiors['villager_'+v.id]={group:g,w:9,d:8,label:v.name+'の家',
    exit:{x:v.home[0],z:v.home[1]+3.6},npcId:v.id};
});
/* 商店の室内（棚・カウンター・店主ポポ） */
{
  const g=makeRoomShell(12,9,0xd8ecf7,'stripe',[5,4]);
  // 商品棚（3列）
  [-3.6,0,3.6].forEach(sx=>{
    const shelf=new THREE.Group(); shelf.position.set(sx,0,-2.9);
    shelf.add(box(woodMat(0xa9743f),2.9,2.5,0.7,0,1.25,0));
    [0.6,1.35,2.1].forEach(y=>{
      shelf.add(box(woodMat(0xc08a4e),2.7,0.12,0.85,0,y,0.08));
      for(let i=0;i<5;i++)
        shelf.add(ball(clay(pick([0xf58a2a,0xe5453c,0x7ec8e3,0xffd166,0x5da85f,0xf2a7bb])),
          0.21,0.21,0.21,-1.05+i*0.53,y+0.32,0.16));
    });
    g.add(shelf);
  });
  // カウンターとレジ
  const counter=new THREE.Group(); counter.position.set(0,0,0.4);
  counter.add(box(woodMat(0x8a5a38),5.6,1.15,1.0,0,0.58,0));
  counter.add(box(woodMat(0xc08a4e),5.9,0.16,1.25,0,1.22,0));
  counter.add(box(clay(0x4a5a52),0.85,0.7,0.7,1.7,1.65,-0.1));
  counter.add(box(clay(0xbfe6f5),0.6,0.4,0.1,1.7,1.85,0.28));
  counter.add(ball(clay(0xffd166),0.16,0.16,0.16,-1.6,1.45,0.1));
  g.add(counter);
  furnishRoom(g,[['plant',-5.2,2.6],['plant',5.2,2.6],['rug',0,2.8],['lamp',-5.3,-3.4],['lamp',5.3,-3.4]]);
  interiors.shop={group:g,w:12,d:9,label:'うみかぜ商店',exit:{x:7.5,z:11.4},npcId:'shopkeeper'};
}
/* 役場の室内（受付カウンター・掲示板・金庫） */
{
  const g=makeRoomShell(12,9,0xf6e8d2,'dot',[5,4]);
  const counter=new THREE.Group(); counter.position.set(0,0,-0.6);
  counter.add(box(woodMat(0x7a5a3c),6.4,1.2,1.05,0,0.6,0));
  counter.add(box(woodMat(0xc08a4e),6.7,0.16,1.3,0,1.28,0));
  counter.add(box(clay(0xffffff),0.9,0.08,0.65,-1.8,1.4,0.1));
  counter.add(box(clay(0xe56b6f),0.5,0.3,0.4,1.9,1.5,0));
  g.add(counter);
  const board=box(texMat('townboard',signTexture('むらだより','おしらせ'),{rough:0.85}),3.4,2.0,0.14,-3.9,2.9,-4.35);
  g.add(board);
  const safe=box(clay(0x5a6a72),1.5,1.7,1.1,4.6,0.85,-3.6); g.add(safe);
  const dial=cyl(clay(0xd9a83c),0.3,0.14,4.6,1.05,-3.0); dial.rotation.x=Math.PI/2; g.add(dial);
  furnishRoom(g,[['sofa',-3.6,2.4,Math.PI],['table',-3.6,3.6],['plant',5.2,2.8],['rug',0,2.6],['shelf',5.3,-1.2,-Math.PI/2]]);
  interiors.townhall={group:g,w:12,d:9,label:'役場',exit:{x:-18,z:-9.2},npcId:'secretary'};
}
/* 博物館の室内（水槽・虫ケース・化石展示） */
const museumFish=[];
{
  const g=makeRoomShell(14,10,0xe8e4d2,'stripe',[6,4]);
  // 大水槽（魚が泳ぐ）
  const tank=new THREE.Group(); tank.position.set(-3.8,0,-3.4);
  tank.add(box(woodMat(0x7a5a3c),5.6,0.7,1.5,0,0.35,0));
  const waterBox=box(new THREE.MeshStandardMaterial({color:0x3a9fd8,transparent:true,opacity:0.5,roughness:0.15}),
    5.4,2.5,1.35,0,1.95,0);
  waterBox.castShadow=false; tank.add(waterBox);
  for(let i=0;i<7;i++){
    const fish=new THREE.Group();
    const fc=pick([0xf58a2a,0xe5453c,0xffd166,0x7ec8e3,0xf2a7bb]);
    fish.add(ball(clay(fc),0.42,0.2,0.13,0,0,0));
    const tail=ball(clay(fc),0.2,0.26,0.05,-0.5,0,0); fish.add(tail);
    fish.add(ball(clay(0x33302e),0.05,0.05,0.05,0.3,0.07,0.11));
    fish.position.set(rand(-2.2,2.2),rand(1.1,2.9),rand(-0.35,0.35));
    tank.add(fish);
    museumFish.push({group:fish,baseY:fish.position.y,t:rand(10),dir:Math.random()<0.5?1:-1});
  }
  g.add(tank);
  // 虫ケース
  const bugCase=new THREE.Group(); bugCase.position.set(3.6,0,-3.6);
  bugCase.add(box(woodMat(0x8a5a38),4.6,0.75,1.3,0,0.38,0));
  const glass=box(new THREE.MeshStandardMaterial({color:0xd8f2fb,transparent:true,opacity:0.35,roughness:0.12}),
    4.4,1.9,1.15,0,1.75,0);
  glass.castShadow=false; bugCase.add(glass);
  bugCase.add(ball(leafMat(0x4fae52),1.7,0.5,0.45,0,0.95,0));
  for(let i=0;i<5;i++){
    const b=ball(clay(pick([0xff8fab,0x7ec8e3,0xffd166,0xffffff])),0.2,0.1,0.26,
      -1.7+i*0.85,1.55+Math.sin(i*2)*0.35,0.15);
    bugCase.add(b);
  }
  g.add(bugCase);
  // 化石の骨格展示
  const fossil=new THREE.Group(); fossil.position.set(0,0,0.6);
  fossil.add(cyl(stoneMat(0xc9c2b4,[4,1]),2.5,0.45,0,0.23,0));
  const bone=clay(0xf3ead2);
  const spine=cyl(bone,0.13,3.4,0,1.75,0); spine.rotation.z=1.25; fossil.add(spine);
  for(let i=0;i<5;i++){
    const rib=mesh(new THREE.TorusGeometry(0.78-i*0.08,0.07,8,20,Math.PI),bone,-1.15+i*0.58,1.55,0);
    fossil.add(rib);
  }
  fossil.add(ball(bone,0.55,0.42,0.62,-1.95,2.35,0));
  [[-0.9,0.35],[0.9,0.35],[-0.9,-0.35],[0.9,-0.35]].forEach(([lx,lz])=>
    fossil.add(cyl(bone,0.11,1.25,lx,0.95,lz)));
  g.add(fossil);
  // 受付
  const desk=new THREE.Group(); desk.position.set(5.4,0,1.8); desk.rotation.y=-Math.PI/2;
  desk.add(box(woodMat(0x7a5a3c),3.2,1.15,1.0,0,0.58,0));
  desk.add(box(woodMat(0xc08a4e),3.45,0.15,1.2,0,1.22,0));
  g.add(desk);
  furnishRoom(g,[['plant',-6.2,3.4],['plant',6.2,-3.8],['rug',0,3.2],['lamp',-6.3,-3.8]]);
  interiors.museum={group:g,w:14,d:10,label:'はくぶつかん',exit:{x:36,z:-3.4},npcId:null};
}
function currentRoom(){
  if(ui.inside==='home') return {w:homeRoom().w,d:homeRoom().d,label:'じぶんの家'};
  return interiors[ui.inside]||null;
}

/* ---------- パーティクル（花びら・蛍・煙・噴水） ---------- */
const particles=createParticles();
scene.add(particles.group);
smokeOrigins.slice(0,8).forEach((o,i)=>particles.smoke.uniforms.uOrigins.value[i].copy(o));
particles.fountain.uniforms.uOrigins.value[0].set(0,3.25,2);

/* ---------- 交配する花（ジョウロ） ---------- */
const FLOWER_COLORS=[0xff8fab,0xffd166,0xffffff,0xe5453c,0xc39bd3,0x7fd4e8];
const FLOWER_NAMES=['ピンク','きいろ','しろ','あか','むらさき','みずいろ'];
if(!Array.isArray(S.flowers)){
  S.flowers=[];
  const beds=[[36,8],[38,6],[34,10],[-6.5,11.8],[7.5,12.2],[-13,-1.6],[13,-3.4]];
  beds.forEach(([bx,bz],bi)=>{
    for(let i=0;i<6;i++)
      S.flowers.push({x:+(bx+rand(-1.8,1.8)).toFixed(1),z:+(bz+rand(-0.9,0.9)).toFixed(1),
        c:(bi+i)%FLOWER_COLORS.length,watered:''});
  });
}
const flowerGroup=new THREE.Group(); flowerGroup.userData.noMerge=true; worldGroup.add(flowerGroup);
function refreshFlowers(){
  while(flowerGroup.children.length) flowerGroup.remove(flowerGroup.children[0]);
  const dummy=new THREE.Object3D(), col=new THREE.Color();
  const n=Math.max(1,S.flowers.length);
  const petalGeo=new THREE.SphereGeometry(1,10,7); petalGeo.scale(0.17,0.06,0.25);
  const petals=new THREE.InstancedMesh(petalGeo,
    bendify(new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.7}),{rim:0.3,detail:0.02}),n*5);
  const centers=new THREE.InstancedMesh(new THREE.SphereGeometry(0.11,10,8),clay(0xffd94d),n);
  const stemGeo=new THREE.CylinderGeometry(0.035,0.05,0.55,6); stemGeo.translate(0,0.27,0);
  const stems=new THREE.InstancedMesh(stemGeo,clay(0x4f9e4d),n);
  S.flowers.forEach((f,i)=>{
    const gy=groundY(f.x,f.z), wet=f.watered===todayStr(), s=wet?1.35:1.1;
    dummy.position.set(f.x,gy,f.z); dummy.rotation.set(0,i*1.7,0); dummy.scale.set(s,s,s);
    dummy.updateMatrix(); stems.setMatrixAt(i,dummy.matrix);
    dummy.position.set(f.x,gy+0.58*s,f.z); dummy.updateMatrix();
    centers.setMatrixAt(i,dummy.matrix);
    for(let k=0;k<5;k++){
      const a=i*1.7+k/5*TAU;
      dummy.position.set(f.x+Math.cos(a)*0.21*s,gy+0.55*s,f.z+Math.sin(a)*0.21*s);
      dummy.rotation.set(0.35,-a+Math.PI/2,0); dummy.scale.set(s,s,s); dummy.updateMatrix();
      petals.setMatrixAt(i*5+k,dummy.matrix);
      petals.setColorAt(i*5+k,col.set(FLOWER_COLORS[f.c]||0xff8fab));
    }
  });
  petals.count=S.flowers.length*5; centers.count=S.flowers.length; stems.count=S.flowers.length;
  flowerGroup.add(petals,centers,stems);
}
refreshFlowers();
function breedFlowers(){
  const today=todayStr();
  if(S.flowerDay===today) return;
  const watered=S.flowers.filter(f=>f.watered&&f.watered!==today);
  let born=0;
  watered.forEach(f=>{
    if(born>=6||S.flowers.length>=140) return;
    const near=S.flowers.filter(o=>o!==f&&Math.hypot(o.x-f.x,o.z-f.z)<2.2);
    if(!near.length||Math.random()<(S.ordinance==='beauty'?0.22:0.45)) return;
    const mate=pick(near);
    const nx=+(f.x+rand(-1.1,1.1)).toFixed(1), nz=+(f.z+rand(-1.1,1.1)).toFixed(1);
    if(isWater(nx,nz)) return;
    // 交配: 親の色を混ぜる（同色同士はまれに新しい色）
    const c=f.c===mate.c?(Math.random()<0.3?randi(0,FLOWER_COLORS.length-1):f.c)
      :(Math.random()<0.5?f.c:mate.c);
    S.flowers.push({x:nx,z:nz,c,watered:''}); born++;
  });
  S.flowers.forEach(f=>{ if(f.watered!==today) f.watered=''; });
  S.flowerDay=today;
  if(born){ refreshFlowers(); save(); }
}

/* ---------- 植えた木（苗の移植） ---------- */
function spawnPlantedTree(pt){
  const age=pt.day===todayStr()?0:1;
  const g=makeTree(pt.x,pt.z,{pine:false});
  g.scale.setScalar(age?0.85:0.42);
  return g;
}
S.plantedTrees.forEach(spawnPlantedTree);

/* ---------- 風船プレゼント（パチンコ） ---------- */
const balloon={group:null,pos:new THREE.Vector3(),active:false,timer:rand(50,110),falling:false,vy:0};
function spawnBalloon(){
  if(balloon.group) scene.remove(balloon.group);
  const g=new THREE.Group();
  const cols=[0xe56b6f,0x7ec8e3,0xffd166];
  [-0.42,0,0.42].forEach((dx,i)=>{
    const b=ball(clay(cols[i]),0.52,0.62,0.52,dx,1.55+((i===1)?0.35:0),0);
    b.castShadow=false; g.add(b);
    const str=cyl(clay(0xffffff),0.02,1.15,dx*0.55,0.72,0);
    str.rotation.z=dx*0.5; g.add(str);
  });
  const boxM=box(fabricMat('check',0xe56b6f,0xffffff),0.85,0.7,0.85,0,0,0); g.add(boxM);
  g.add(box(clay(0xffd166),0.92,0.16,0.92,0,0.38,0));
  g.add(box(clay(0xffd166),0.2,0.74,0.9,0,0,0));
  balloon.pos.set(-46,rand(7.5,9.5),rand(-14,12));
  g.position.copy(balloon.pos);
  scene.add(g);
  balloon.group=g; balloon.active=true; balloon.falling=false; balloon.vy=0;
  toast('風船プレゼントが流れてきた！パチンコで落とそう',3200);
}
function updateBalloon(dt,t){
  if(!balloon.active){
    balloon.timer-=dt;
    if(balloon.timer<=0&&ui.started&&!ui.inside&&!ui.intro) spawnBalloon();
    return;
  }
  if(balloon.falling){
    balloon.vy+=7*dt;
    balloon.pos.y-=balloon.vy*dt;
    balloon.group.rotation.z=Math.sin(t*6)*0.24;
    const gy=groundY(balloon.pos.x,balloon.pos.z)+0.45;
    if(balloon.pos.y<=gy){
      balloon.pos.y=gy; balloon.active=false; balloon.timer=rand(150,280);
      AudioSys.thud();
      const g=balloon.group;
      pickups.push({x:balloon.pos.x,z:balloon.pos.z,item:'gift',group:g,taken:false,gift:true,sceneLevel:true});
      toast('プレゼントが落ちた！拾ってみよう');
    }
  }else{
    balloon.pos.x+=dt*1.55;
    balloon.pos.y+=Math.sin(t*1.4)*dt*0.35;
    balloon.group.rotation.z=Math.sin(t*1.1)*0.08;
    if(balloon.pos.x>47){
      balloon.active=false; balloon.timer=rand(120,240);
      scene.remove(balloon.group); balloon.group=null;
    }
  }
  if(balloon.group) balloon.group.position.copy(balloon.pos);
}

/* ---------- UI 状態 ---------- */
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.innerHTML=iconSvg(el.dataset.icon);
});
$('#dlgNext').innerHTML='<svg class="icSvg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.5 4.5 8h15Z"/></svg>';
const ui={
  started:false, mode:'title', // title | intro | play | dialogue | panel | fishing | decorate
  inside:false, panelKind:null, decorateSel:null, intro:false,
};
let toastTimer=null;
function toast(msg,ms=2400){
  const el=$('#toast'); el.textContent=msg; el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.add('hidden'),ms);
}
let getTimer=null;
function getCard(itemId,sub=''){
  const it=ITEMS[itemId]||FURNITURE[itemId];
  $('#getIcon').innerHTML=itemIconSvg(itemId,it.kind||'furniture'); $('#getName').textContent=it.name+' を手に入れた！';
  $('#getSub').textContent=sub;
  const el=$('#getCard'); el.classList.remove('hidden');
  el.style.animation='none'; void el.offsetWidth; el.style.animation='';
  clearTimeout(getTimer); getTimer=setTimeout(()=>el.classList.add('hidden'),2600);
}
function updateMoney(){ $('#moneyVal').textContent=S.money.toLocaleString(); }
updateMoney();

/* 会話 */
let dlg={lines:[],index:0,name:'',pitch:700,onDone:null,typing:null,full:''};
function showDialogue(name,lines,pitch=700,onDone=null){
  ui.mode='dialogue';
  dlg={lines:Array.isArray(lines)?lines:[lines],index:0,name,pitch,onDone,typing:null,full:''};
  $('#dlgName').textContent=name;
  $('#dialogue').classList.remove('hidden');
  $('#hintBar').classList.add('hidden');
  typeLine();
}
function typeLine(){
  const text=dlg.lines[dlg.index]; dlg.full=text;
  const el=$('#dlgText'); el.textContent='';
  let i=0; clearInterval(dlg.typing);
  AudioSys.speak(text,dlg.name,dlg.pitch); // どうぶつ語ボイス（文字送りと同期）
  dlg.typing=setInterval(()=>{
    i++; el.textContent=text.slice(0,i);
    if(i>=text.length) clearInterval(dlg.typing);
  },34);
}
function advanceDialogue(){
  const el=$('#dlgText');
  if(el.textContent.length<dlg.full.length){ clearInterval(dlg.typing); AudioSys.stopVoice(); el.textContent=dlg.full; return; }
  dlg.index++;
  if(dlg.index>=dlg.lines.length){
    $('#dialogue').classList.add('hidden');
    ui.mode=ui.intro?'intro':'play';
    const cb=dlg.onDone; dlg.onDone=null; if(cb)cb();
  }else typeLine();
}
$('#dialogue').addEventListener('pointerdown',e=>{ e.stopPropagation(); advanceDialogue(); });

/* ============================================================
   フェーズ2: システム増量（収集・住民関係・経済・季節天気・島・村づくり）
   参考: docs/expansion-research.md（qamotech/pi の日付シード天気・図鑑、
   konbini-town-3d の季節/積雪、worldweft の「ルールが正・文は演出」、
   game-buildagon の環境のご褒美、goozz-ui の厚い粘土ボタン）
   ============================================================ */
function sellPrice(id){
  const it=ITEMS[id]; if(!it) return 0;
  let p=it.price;
  if(dailyShopStock().hot===id) p*=2;
  if(S.ordinance==='beauty') p=Math.floor(p*1.1);
  return p;
}
let _shopCache={day:'',stock:null};
function dailyShopStock(){
  const day=todayStr();
  if(_shopCache.day===day&&_shopCache.month===gameMonth()) return _shopCache.stock;
  const seeded=(arr,n,salt)=>{
    const copy=[...arr], out=[];
    for(let i=0;i<n&&copy.length;i++){
      const idx=Math.floor(dateSeed(day+salt+i)*copy.length);
      out.push(copy.splice(idx,1)[0]);
    }
    return out;
  };
  const furniture=seeded(Object.keys(FURNITURE).filter(id=>!prizes[id]),5,'fur');
  const clothing=seeded(Object.keys(CLOTHING).filter(id=>id!=='hat_none'),4,'clo');
  const hotPool=Object.keys(ITEMS).filter(id=>['fish','bug','fruit','crop','dish'].includes(ITEMS[id].kind)&&
    (!SPECIES[id]?.months||SPECIES[id].months.includes(gameMonth())));
  const stock={furniture,clothing,sale:furniture[0],
    hot:hotPool[Math.floor(dateSeed(day+'hot')*hotPool.length)]};
  _shopCache={day,month:gameMonth(),stock};
  return stock;
}
function eventOf(){
  const m=gameMonth();
  if(m>=3&&m<=4) return {id:'sakura',name:'さくらまつり',desc:'桜が咲いて、花びらが舞っているよ。'};
  if(m>=7&&m<=8) return {id:'summer',name:'なつまつり',desc:'夜は花火が上がるよ。島の大会もおすすめ。'};
  if(m>=10&&m<=11) return {id:'harvest',name:'しゅうかくさい',desc:'果物と化石が豊作の季節だよ。'};
  if(m===12||m===1) return {id:'snow',name:'ゆきまつり',desc:'村が雪化粧。あたたかくして出かけよう。'};
  return null;
}
function todayNotice(){
  const ev=eventOf(), wth=weatherOf();
  const parts=[`${SEASON_LABEL[seasonOf()]}の${villageName()}、天気は${WEATHER_LABEL[wth]}。`];
  if(ev) parts.push(`「${ev.name}」開催中。${ev.desc}`);
  parts.push(`今日の高額買取は${ITEMS[dailyShopStock().hot].name}（2倍）。`);
  const bday=villagers.find(v=>BIRTHDAYS[v.id]===`${new Date().getMonth()+1}-${new Date().getDate()}`);
  if(bday) parts.push(`今日は${bday.name}の誕生日！プレゼントをあげよう。`);
  if(wth==='rain') parts.push('雨の日は魚が早く食いつくよ。');
  return parts.join(' ');
}
function mapSvg(){
  const X=x=>((x+46)/92*340+10).toFixed(1), Y=z=>((z+46)/72*250+8).toFixed(1);
  const dot=(x,z,c,r=5)=>`<circle cx="${X(x)}" cy="${Y(z)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2"/>`;
  const label=(x,z,t)=>`<text x="${X(x)}" y="${Y(z)}" font-size="10.5" font-weight="800" fill="#4a3b2c" text-anchor="middle">${t}</text>`;
  return `<svg class="mapSvg" viewBox="0 0 360 268" role="img" aria-label="村の地図">
    <rect width="360" height="268" fill="#a8dcf2"/>
    <rect x="8" y="6" width="344" height="196" rx="26" fill="#79c47d"/>
    <rect x="8" y="196" width="344" height="34" fill="#f2ddae"/>
    <rect x="8" y="228" width="344" height="40" fill="#63c7e0"/>
    <rect x="8" y="${Y(-22.4)}" width="344" height="11" fill="#63c7e0"/>
    <ellipse cx="${X(-17)}" cy="${Y(10)}" rx="17" ry="14" fill="#63c7e0"/>
    <ellipse cx="${X(-34)}" cy="${Y(6)}" rx="18" ry="15" fill="#63c7e0"/>
    <rect x="${X(-1.6)}" y="8" width="12" height="196" fill="#eedcb2"/>
    <circle cx="${X(0)}" cy="${Y(2)}" r="19" fill="#e9d9b8"/>
    <rect x="${X(22)}" y="${Y(-40)}" width="15" height="64" fill="#63c7e0"/>
    ${BRIDGES.map(b=>`<rect x="${X(b.x-2.5)}" y="${Y(b.z-2.5)}" width="18" height="18" fill="#c48b56" rx="3"/>`).join('')}
    ${stops.filter(s=>!s.island).map(s=>dot(s.x,s.z,S.harvest.stamps[s.id]?'#ffaa24':'#61788b',4)).join('')}
    ${dot(farm.x,farm.z,'#915b28',6)}${label(-9,-3,'畑')}
    ${dot(-36,-6,'#3e7d46',9)}${label(-36,-11,'西の森')}
    ${dot(-35,12,'#ffb84d',6)}${label(-35,16.5,'キャンプ')}
    ${dot(36,-8,'#4a7a9e',7)}${label(36,-13,'博物館')}
    ${dot(38,8,'#ff8fab',8)}${label(33,13,'花畑・果樹園')}
    ${dot(0,-34,'#5da85f',8)}${label(0,-38.5,'北の丘・滝')}
    ${dot(-18,-13,'#9b7ec8',6)}${label(-18,-17.5,'役場')}
    ${dot(7.5,7.5,'#e56b6f',6)}${label(7.5,12,'お店')}
    ${dot(-6.5,7.5,'#ffb84d',6)}${label(-6.5,12,'家')}
    ${dot(31,20,'#8a5a38',6)}${label(25,15.5,'桟橋→島')}
    ${ISLAND_ON?'':dot(ui.inside?S.pos[0]:player.pos.x,ui.inside?S.pos[1]:player.pos.z,'#e5453c',7)}
    <g><ellipse cx="54" cy="246" rx="34" ry="15" fill="#f2ddae"/>
    <circle cx="54" cy="240" r="9" fill="#5da85f"/>
    <text x="54" y="252" font-size="10.5" font-weight="800" fill="#4a3b2c" text-anchor="middle">なんごく島</text>
    ${ISLAND_ON?'<circle cx="54" cy="240" r="6" fill="#e5453c" stroke="#fff" stroke-width="2"/>':''}</g>
    <text x="18" y="24" font-size="12" font-weight="900" fill="#fff">北 ↑</text>
  </svg>`;
}
/* 手紙 */
const LETTER_PRESETS=[
  {label:'「元気？村は今日も平和だよ」',body:'元気にしてる？\n村は今日も平和だよ。\nまた話そうね。'},
  {label:'「今度いっしょに釣りしよう」',body:'今度いっしょに釣りをしない？\n海辺で待ってるよ。'},
  {label:'「ありがとう、いつも助かってる」',body:'いつもありがとう。\nあなたがいてくれて、村が明るいよ。'},
  {label:'「おいしい果物、見つけたよ」',body:'おいしい果物を見つけたよ。\n今度おすそ分けするね。'},
];
function villagerById(id){ return villagers.find(v=>v.id===id); }
function sendLetter(toId,presetIdx){
  const v=villagerById(toId); if(!v) return;
  const preset=LETTER_PRESETS[presetIdx]||LETTER_PRESETS[0];
  S.sentLetters.push({to:toId,body:preset.body,day:todayStr(),replied:false});
  S.friendship[toId]=(S.friendship[toId]||0)+1;
  save(); addStat('letter'); AudioSys.jingle();
  toast(`${v.name}に手紙を出した！返事は明日届くよ`);
}
function deliverLetters(){
  const today=todayStr();
  let arrived=0;
  S.sentLetters.forEach(l=>{
    if(!l.replied&&l.day!==today){
      l.replied=true; arrived++;
      const v=villagerById(l.to);
      const gift=pick(['fruit_mikan','fruit_ringo','flower','shell','seed',null]);
      S.letters.push({from:v?v.name:'だれか',day:today,read:false,gift,
        body:`${playerName()}へ\n手紙ありがとう！うれしかったよ。\n${pick(['今日はいい天気で、散歩が気持ちよかった。','お店でかわいい家具を見つけたんだ。','海の音を聞きながら昼寝しちゃった。','あなたの村づくり、応援してるよ。'])}\nまた書いてね。\n${v?v.name:''}より`});
    }
  });
  // 誕生日・イベントの手紙
  const bdayKey=today+'-player-bday';
  const d=new Date();
  if(S.birthday&&S.birthday===`${d.getMonth()+1}-${d.getDate()}`&&
     !S.letters.some(l=>l.key===bdayKey)){
    S.letters.push({key:bdayKey,from:'村のみんな',day:today,read:false,gift:'fruit_momo',money:1000,
      body:`${playerName()}村長、お誕生日おめでとう！\n村のみんなからプレゼントだよ。\nこれからもよろしくね。`});
    arrived++;
  }
  if(arrived){ save(); updateMailBadge(); }
  return arrived;
}
function updateMailBadge(){
  const badge=$('#mailBadge'); if(!badge) return;
  const n=S.letters.filter(l=>!l.read).length;
  badge.textContent=n; badge.classList.toggle('hidden',n===0);
}
/* 貯金・ローン・公共事業 */
function bankAction(action){
  const move=(amount,fn,msg)=>{
    if(amount<=0){ toast('金額が足りないよ'); return; }
    fn(amount); updateMoney(); save(); AudioSys.coin(); toast(msg.replace(/^\d+/,amount.toLocaleString()));
  };
  if(action==='dep1000') move(Math.min(1000,S.money),a=>{S.money-=a;S.savings+=a;},'1000コイン預けた');
  else if(action==='dep10000') move(Math.min(10000,S.money),a=>{S.money-=a;S.savings+=a;},'10000コイン預けた');
  else if(action==='wd1000') move(Math.min(1000,S.savings),a=>{S.savings-=a;S.money+=a;},'1000コイン引き出した');
  else if(action==='wdall') move(S.savings,a=>{S.savings=0;S.money+=a;},'貯金を全部引き出した');
  else if(action.startsWith('loan')){
    const amount=action==='loanall'?Math.min(S.loan,S.money):Math.min(1000,S.loan,S.money);
    move(amount,a=>{
      S.money-=a; S.loan-=a;
      if(S.loan<=0){ S.loan=0; S.houseLevel=Math.max(S.houseLevel||0,1);
        homeGroup.scale.setScalar(1+S.houseLevel*0.09); placeTent(-1); applyHomeSize();
        setTimeout(()=>toast('ローン完済！テントから家になったよ',3600),600);
      }
    },`ローンを${amount.toLocaleString()}コイン返した（残り${(S.loan-amount).toLocaleString()}）`);
  }
}
function donateWork(id,amount){
  const w=PUBLIC_WORKS[id]; if(!w||S.publicWorks.built[id]) return false;
  const pay=Math.min(amount,S.money,w.cost-(S.publicWorks.donated[id]||0));
  if(pay<=0){ toast('寄付できるコインがないよ'); return false; }
  S.money-=pay; S.publicWorks.donated[id]=(S.publicWorks.donated[id]||0)+pay;
  updateMoney(); AudioSys.coin();
  if(S.publicWorks.donated[id]>=w.cost){
    S.publicWorks.built[id]=todayStr();
    buildPublicWork(id);
    AudioSys.jingle();
    toast(`公共事業「${w.name}」が完成した！`,4200);
    checkAchievements();
  }else toast(`「${w.name}」に${pay.toLocaleString()}コイン寄付した`);
  save();
  return true;
}
/* しぐさ・プレゼント・おつかい */
let emoteState={kind:null,t:0};
function doEmote(kind){
  emoteState={kind,t:kind==='sit'?6:2.6};
  setExpression(player.group.userData,kind==='dance'?'happy':kind);
  AudioSys.pop();
  const nearV=nearest(villagers.filter(x=>x.group.visible),4,v=>v.pos);
  if(nearV&&kind!=='sit'){
    setExpression(nearV.group.userData,'happy');
    setTimeout(()=>setExpression(nearV.group.userData,'normal'),1800);
  }
  if(kind==='sleepy') toast('ちょっと眠い…家で寝ると回復するよ');
}
function giveGift(v,itemId){
  if(!v||(S.bag[itemId]||0)<=0) return;
  addItem(itemId,-1);
  const isBirthday=BIRTHDAYS[v.id]===`${new Date().getMonth()+1}-${new Date().getDate()}`;
  const favorite=favorites[v.guestId||v.id]===itemId;
  const gain=(isBirthday?4:2)+(favorite?3:0);
  if(recipes[itemId]) addStat('gifts');
  S.friendship[v.id]=(S.friendship[v.id]||0)+gain; save();
  setExpression(v.group.userData,'happy');
  const reward=isBirthday?pick([800,1000,1500]):pick([0,0,300,500]);
  showDialogue(v.name,[
    favorite?`わあ、${ITEMS[itemId].name}！ これ、大好物なんだ。ひと口ずつ、大事に食べるね。`:isBirthday?`わあ、誕生日プレゼント！${ITEMS[itemId].name}、ありがとう！`:
      `え、${ITEMS[itemId].name}をくれるの？ありがとう！`,
    reward?`お礼に${reward}コインあげるね。`:'大切にするね。',
  ],v.pitch,()=>{
    setExpression(v.group.userData,'normal');
    if(reward){ S.money+=reward; updateMoney(); save(); AudioSys.coin(); }
    checkAchievements();
  });
}
function questText(q){
  const v=villagerById(q.from);
  if(q.type==='deliver') return `${villagerById(q.to)?.name}に${ITEMS[q.item].name}を届けて`;
  return `${ITEMS[q.item].name}を持ってきて`;
}
function maybeOfferQuest(v){
  if(S.quests[v.id]||Math.random()>0.42) return null;
  const type=pick(['fetch','fetch','deliver','catch']);
  let item;
  if(type==='catch') item=pickSpecies(Object.keys(ITEMS).filter(id=>
    ['fish','bug'].includes(ITEMS[id].kind)&&speciesAvailable(id)&&SPECIES[id].habitat!=='island'&&SPECIES[id].place!=='island'));
  else item=pick(['fruit_mikan','fruit_ringo','fruit_momo','shell','carrot','kinoko','wood']);
  const to=type==='deliver'?pick(villagers.filter(x=>x.id!==v.id&&!S.movedOut[x.id]))?.id:null;
  if(type==='deliver'&&!to) return null;
  const q={from:v.id,type,item,to,reward:Math.max(400,ITEMS[item].price*3),day:todayStr()};
  S.quests[v.id]=q; save();
  return q;
}
function completeQuestIfPossible(v){
  // 配達先として話しかけられた場合
  const deliverQ=Object.values(S.quests).find(q=>q.type==='deliver'&&q.to===v.id);
  if(deliverQ&&(S.bag[deliverQ.item]||0)>0){
    addItem(deliverQ.item,-1);
    delete S.quests[deliverQ.from];
    S.friendship[v.id]=(S.friendship[v.id]||0)+2;
    S.friendship[deliverQ.from]=(S.friendship[deliverQ.from]||0)+2;
    S.money+=deliverQ.reward; updateMoney(); save(); addStat('quest');
    return [`あ、${ITEMS[deliverQ.item].name}！${villagerById(deliverQ.from)?.name}からだね。ありがとう！`,
      `お礼に${deliverQ.reward}コイン渡すね。`];
  }
  const q=S.quests[v.id];
  if(q&&q.type!=='deliver'&&(S.bag[q.item]||0)>0){
    addItem(q.item,-1);
    delete S.quests[v.id];
    S.friendship[v.id]=(S.friendship[v.id]||0)+3;
    S.money+=q.reward; updateMoney(); save(); addStat('quest');
    return [`${ITEMS[q.item].name}、持ってきてくれたんだ！助かったよ。`,
      `お礼に${q.reward}コインあげるね。また頼んでいい？`];
  }
  return null;
}

/* パネル */
function openPanel(kind){
  player.target=null;
  $('#panelBody').scrollTop=0;
  ui.mode='panel'; ui.panelKind=kind;
  $('#panelWrap').classList.remove('hidden');
  renderPanel();
}
function closePanel(){
  $('#panelWrap').classList.add('hidden');
  if(ui.mode==='panel') ui.mode='play';
  ui.panelKind=null;
}
$('#panelClose').addEventListener('click',()=>{ AudioSys.pop(); closePanel(); });
$('#panelWrap').addEventListener('pointerdown',e=>{ if(e.target.id==='panelWrap') closePanel(); });
function esc(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function renderPanel(){
  const body=$('#panelBody'), title=$('#panelTitle'), kind=ui.panelKind;
  if(kind==='pairs'){
    title.innerHTML=iconSvg('star')+' 星の絵合わせ';
    setupPairs(body,iconSvg,S.harvest,todayStr,coins=>{
      S.money+=coins; updateMoney(); addStat('matches'); AudioSys.jingle();
    },()=>AudioSys.pop());
  }
  else if(kind==='journal'){
    title.innerHTML=iconSvg('star')+' 森の手帳';
    drawJournal();
  }
  else if(kind==='bag'){
    title.innerHTML=iconSvg('bag')+' ポケット';
    const tab=ui.bagTab||'items';
    const tabs=`<div class="seg">${[['items','もちもの'],['clothes','ふく・ぼうし'],['emote','しぐさ']].map(([t,l])=>
      `<button data-bagtab="${t}" class="${tab===t?'on':''}">${l}</button>`).join('')}</div>`;
    if(tab==='clothes'){
      const owned=S.clothing.owned||[];
      body.innerHTML=tabs+'<p class="panelNote">服と帽子はお店の日替わりで買えるよ。髪型・髪色もお店で変えられる。</p>'+
        (owned.length?owned.map(id=>{ const c=CLOTHING[id]; if(!c) return '';
          const wearing=c.kind==='shirt'?S.clothing.shirt===id:S.clothing.hat===c.hat;
          return `<div class="row"><div class="ic"><span class="icBadge" style="--tint:#f2a7bb">${iconSvg(c.kind==='shirt'?'shirt':'hat')}</span></div>
            <div class="grow"><div class="nm">${esc(c.name)}</div><div class="sub">${c.kind==='shirt'?'ふく':'ぼうし'}</div></div>
            <button data-wear="${id}" ${wearing?'disabled':''}>${wearing?'着てる':'着る'}</button></div>`; }).join('')
          :'<p class="panelNote">まだ服を持っていないよ。うみかぜ商店をのぞいてみて。</p>');
      body.querySelectorAll('[data-wear]').forEach(b=>b.addEventListener('click',()=>{
        const c=CLOTHING[b.dataset.wear];
        if(c.kind==='shirt') S.clothing.shirt=b.dataset.wear; else S.clothing.hat=c.hat;
        save(); applyPlayerLook(); AudioSys.jingle(); toast(`${c.name}に着替えた！`); renderPanel();
      }));
    }else if(tab==='emote'){
      body.innerHTML=tabs+'<p class="panelNote">しぐさで気持ちを表そう。住民の前でやると反応してくれるかも。</p>'+
        [['happy','わらう'],['dance','おどる'],['sit','すわる'],['sleepy','ねむる'],['surprise','びっくり'],['sad','しょんぼり']]
        .map(([e,l])=>`<button class="wideBtn soft" data-emote="${e}">${l}</button>`).join('');
      body.querySelectorAll('[data-emote]').forEach(b=>b.addEventListener('click',()=>{
        closePanel(); doEmote(b.dataset.emote);
      }));
    }else{
      const entries=Object.entries(S.bag);
      const nearV=nearest(villagers.filter(x=>!S.movedOut[x.id]&&x.group.visible),3.2,v=>v.pos);
      body.innerHTML=tabs+`<p class="panelNote">持ち物 ${bagCount()} こ。お店で売るとコインになるよ。${nearV?`${nearV.name}にプレゼントもできるよ。`:''}</p>`+
        (entries.length?'<div class="grid">'+entries.map(([id,n])=>{ const it=ITEMS[id];
          const usable=(id==='seed'||id==='sapling')&&!ui.inside&&!ISLAND_ON;
          const edible=it.kind==='fruit'||id==='kinoko'||recipes[id];
          return `<div class="cell"><div class="ic">${itemIconSvg(id,it.kind)}</div><div class="nm">${esc(it.name)}</div><div class="ct">×${n}・${it.price}コイン</div>
            ${recipes[id]?'<div class="ct">'+effects[recipes[id].effect]+'・３分</div>':''}
            ${usable?`<button data-plant="${id}">うえる</button>`:''}
            ${edible?`<button data-eat="${id}">たべる</button>`:''}
            ${nearV?`<button data-gift="${id}">あげる</button>`:''}</div>`;
        }).join('')+'</div>'
        :'<p class="panelNote">まだ何も持っていないよ。釣りや虫とり、果物集めをしてみよう！</p>');
      body.querySelectorAll('[data-plant]').forEach(b=>b.addEventListener('click',()=>{
        plantItem(b.dataset.plant); closePanel();
      }));
      body.querySelectorAll('[data-eat]').forEach(b=>b.addEventListener('click',()=>{
        const dish=recipes[b.dataset.eat];
        if(!S.bag[b.dataset.eat]) return;
        if(dish) S.harvest.meal={effect:dish.effect,end:Date.now()+180000};
        addItem(b.dataset.eat,-1); closePanel(); doEmote('happy');
        toast(`${ITEMS[b.dataset.eat].name}、おいしい！`);
      }));
      body.querySelectorAll('[data-gift]').forEach(b=>b.addEventListener('click',()=>{
        const id=b.dataset.gift; closePanel(); giveGift(nearV,id);
      }));
    }
    body.querySelectorAll('[data-bagtab]').forEach(b=>b.addEventListener('click',()=>{
      ui.bagTab=b.dataset.bagtab; AudioSys.pop(); renderPanel();
    }));
  }
  else if(kind==='tools'){
    title.innerHTML=iconSvg('tool')+' どうぐ';
    body.innerHTML='<p class="panelNote">持ち替える道具を選んでね。持っていない道具はお店で買えるよ。</p>'+
      '<div class="toolGrid">'+
      TOOL_ORDER.map(id=>{ const t=TOOLS[id], owned=!!S.tools[id];
        return `<button class="toolCell ${S.tool===id?'on':''}" data-tool="${id}" ${owned?'':'disabled'}>
          ${iconSvg(t.icon)}<span>${esc(t.name)}</span>
          <span class="sub">${owned?(S.tool===id?'持ってる':'持ち替える'):t.price+'コイン'}</span></button>`;
      }).join('')+
      `<button class="toolCell ${!S.tool?'on':''}" data-tool="">${iconSvg('hand')}<span>しまう</span><span class="sub">素手になる</span></button></div>`+
      TOOL_ORDER.map(id=>`<div class="row"><div class="ic"><span class="icBadge" style="--tint:#5da85f">${iconSvg(TOOLS[id].icon)}</span></div>
        <div class="grow"><div class="nm">${esc(TOOLS[id].name)}</div><div class="sub">${esc(TOOLS[id].desc)}</div></div></div>`).join('');
    body.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{
      equipTool(b.dataset.tool||null); closePanel();
    }));
  }
  else if(kind==='museum'){
    title.innerHTML=iconSvg('museum')+' はくぶつかん';
    const donatable=Object.entries(S.bag).filter(([id])=>
      ['fish','bug','fossil'].includes(ITEMS[id].kind)&&!S.museum[id]);
    const total=Object.keys(S.museum).length;
    const catCount=k=>Object.keys(S.museum).filter(id=>ITEMS[id]&&ITEMS[id].kind===k).length;
    const pages=Math.max(1,...['fish','bug','fossil'].map(k=>Math.ceil(catCount(k)/8)));
    const catTotal=k=>Object.keys(ITEMS).filter(id=>ITEMS[id].kind===k).length;
    body.innerHTML=`<p class="panelNote">魚・虫・化石を寄贈すると展示されるよ。展示 ${total} 種類（魚 ${catCount('fish')}/${catTotal('fish')}・虫 ${catCount('bug')}/${catTotal('bug')}・化石 ${catCount('fossil')}/${catTotal('fossil')}）。展示台には各８種類ずつ並ぶよ。</p>
      ${pages>1?`<button class="wideBtn soft" id="nextExhibit">展示を入れ替える（現在 ${(ui.exhibitPage||0)+1}/${pages}）</button>`:''}
      <div class="secTitle">きぞうする</div>`+
      (donatable.length? donatable.map(([id,n])=>{ const it=ITEMS[id];
        return `<div class="row"><div class="ic">${itemIconSvg(id,it.kind)}</div>
          <div class="grow"><div class="nm">${esc(it.name)} ×${n}</div>
          <div class="sub">${S.museum[id]?'展示中':'まだ展示されていない'}</div></div>
          <button data-donate="${id}">きぞう</button></div>`; }).join('')
        :'<p class="panelNote">寄贈できるものがないみたい。釣りや虫とり、化石掘りをしてみて。</p>')
      +`<div class="secTitle">てんじ中</div>`+
      (total? '<div class="grid">'+Object.keys(S.museum).map(id=>{
        const it=ITEMS[id];
        return `<div class="cell"><div class="ic">${itemIconSvg(id,it.kind)}</div><div class="nm">${esc(it.name)}</div><div class="ct">展示中</div></div>`;
      }).join('')+'</div>' : '<p class="panelNote">まだ何も展示されていないよ。</p>');
    if(pages>1) $('#nextExhibit').onclick=()=>{
      ui.exhibitPage=((ui.exhibitPage||0)+1)%pages; refreshMuseumExhibits(); closePanel();
    };
    body.querySelectorAll('[data-donate]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.donate;
      if(!S.bag[id]||S.museum[id]) return;
      addItem(id,-1);
      const isNew=!S.museum[id]; S.museum[id]=true; S.dex[id]=true; save();
      ui.exhibitPage=Math.floor((catCount(ITEMS[id].kind)-1)/8);
      addStat('donate'); refreshMuseumExhibits();
      AudioSys.jingle();
      toast(isNew?`${ITEMS[id].name}を展示した！`:`${ITEMS[id].name}を寄贈した。ありがとう！`);
      renderPanel();
    }));
  }
  else if(kind==='dex'){
    title.innerHTML=iconSvg('book')+' ずかん';
    const tab=ui.dexTab||'fish';
    const groups={fish:'さかな',bug:'むし',fossil:'かせき'};
    const ids=Object.keys(ITEMS).filter(id=>ITEMS[id].kind===tab&&
      (!ui.dexFilter||(ui.dexFilter==='now'?speciesAvailable(id):!S.museum[id])));
    const hint=id=>{
      const m=SPECIES[id]; if(!m) return '地面のキラキラを掘ろう';
      const place={sea:'海',river:'川',pond:'池',island:'南の島'}[m.place]||{island:'南の島',flower:'花畑',forest:'森',pond:'池のそば',grass:'草むら'}[m.habitat]||'村';
      const months=m.months?m.months.map(x=>x+'月').join('・'):'通年';
      const hours=m.hours?`${m.hours[0]}時〜${m.hours[1]}時`:'いつでも';
      return `${place}・${months}・${hours}${m.rain?'・雨で増える':''}`;
    };
    const cell=id=>{ const it=ITEMS[id], got=S.dex[id];
      return `<div class="cell"><div class="ic">${got?itemIconSvg(id,it.kind):itemIconSvg('unknown',it.kind)}</div>
        <div class="nm">${got?esc(it.name):'？？？'}</div>
        <div class="ct">${got?`×${S.dexCount[id]||1}${S.museum[id]?'・展示中':'・未寄贈'}`:'まだ'}</div>
        <div class="ct">${esc(hint(id))}</div></div>`; };
    body.innerHTML=`<div class="seg">${Object.entries(groups).map(([t,l])=>{
        const list=Object.keys(ITEMS).filter(id=>ITEMS[id].kind===t);
        return `<button data-dextab="${t}" class="${tab===t?'on':''}">${l} ${list.filter(id=>S.dex[id]).length}/${list.length}</button>`;
      }).join('')}</div>
      <p class="panelNote">今は${SEASON_LABEL[seasonOf()]}・${WEATHER_LABEL[weatherOf()]}。季節と時間と場所で出会える生き物が変わるよ。</p>
      <div class="seg">${[['','全部'],['now','今の季節・時刻'],['missing','未寄贈']].map(([k,l])=>
        `<button data-filter="${k}" class="${(ui.dexFilter||'')===k?'on':''}">${l}</button>`).join('')}</div>
      <div class="grid">${ids.map(cell).join('')}</div>
      ${ids.length?'':'<p class="panelNote">該当する種類はないよ。</p>'}
      <div class="secTitle">住民との仲良し度</div>`+
      villagers.map(v=>{ const f=S.friendship[v.id]||0;
        const hearts='♥'.repeat(Math.min(5,Math.floor(f/3)))+'♡'.repeat(5-Math.min(5,Math.floor(f/3)));
        const quest=S.quests[v.id];
        return `<div class="row"><div class="ic"><span class="icBadge villagerBadge">${esc(v.name[0])}</span></div>
          <div class="grow"><div class="nm">${esc(v.name)}</div><div class="sub">${esc(v.species)}・誕生日 ${BIRTHDAYS[v.id]?BIRTHDAYS[v.id].replace('-','月')+'日':'？'}${quest?'・おつかい中':''}${S.movedOut[v.id]?'・引っ越し済み':''}</div></div>
          <div class="heart">${hearts}</div></div>`;
      }).join('')+
      `<button class="wideBtn soft" id="openBadges">バッジを見る（${Object.keys(S.achievements).length}/${ACHIEVEMENTS.length}）</button>`;
    body.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
      ui.dexFilter=b.dataset.filter; renderPanel();
    });
    body.querySelectorAll('[data-dextab]').forEach(b=>b.addEventListener('click',()=>{
      ui.dexTab=b.dataset.dextab; AudioSys.pop(); renderPanel();
    }));
    const ob=$('#openBadges');
    if(ob) ob.addEventListener('click',()=>openPanel('badges'));
  }
  else if(kind==='shop'){
    title.innerHTML=iconSvg('leaf')+' うみかぜ商店';
    const entries=Object.entries(S.bag);
    // まとめ売りでも未展示の標本と依頼品を各１個ずつ確保。
    const surplus=entries.map(([id,n])=>{
      const reserve=Object.values(S.quests).filter(q=>q.item===id).length+
        Number(!S.museum[id]&&['fish','bug','fossil'].includes(ITEMS[id].kind));
      return [id,Math.max(0,n-reserve)];
    }).filter(([,n])=>n>0);
    const safeTotal=surplus.reduce((a,[id,n])=>a+sellPrice(id)*n,0);
    const sellTotal=entries.reduce((a,[id,n])=>a+sellPrice(id)*n,0);
    const stock=dailyShopStock();
    body.innerHTML=`<p class="panelNote">いらっしゃい！今日の高額買取は「${ITEMS[stock.hot].name}」（2倍）。品揃えは日替わりだよ。所持金 ${S.money.toLocaleString()} コイン</p>
      <div class="secTitle">うる</div>`+
      (entries.length? entries.map(([id,n])=>{ const it=ITEMS[id];
        return `<div class="row"><div class="ic">${itemIconSvg(id,it.kind)}</div><div class="grow"><div class="nm">${esc(it.name)} ×${n}</div>
          <div class="sub">1つ ${sellPrice(id)} コイン${id===stock.hot?'（高額買取！）':''}</div></div>
          <button data-sell="${id}">うる</button></div>`; }).join('')
        +`${safeTotal!==sellTotal?`<button class="wideBtn" id="sellExtra" ${safeTotal?'':'disabled'}>未寄贈・依頼品を残して売る（${safeTotal}）</button>`:''}
        <button class="wideBtn soft" id="sellAll">ぜんぶ売る（${sellTotal.toLocaleString()} コイン）</button>`
        :'<p class="panelNote">売れるものがないみたい。</p>')
      +`<div class="secTitle">どうぐを買う</div>`+
      TOOL_ORDER.map(id=>{ const t=TOOLS[id], owned=!!S.tools[id];
        return `<div class="row"><div class="ic"><span class="icBadge" style="--tint:#5da85f">${iconSvg(t.icon)}</span></div>
          <div class="grow"><div class="nm">${esc(t.name)}</div><div class="sub">${esc(t.desc)}・${t.price.toLocaleString()}コイン</div></div>
          <button data-buytool="${id}" ${owned||S.money<t.price?'disabled':''}>${owned?'持ってる':'買う'}</button></div>`;
      }).join('')
      +`<div class="secTitle">たね・苗を買う</div>`+
      ['seed','sapling'].map(id=>{ const it=ITEMS[id];
        return `<div class="row"><div class="ic">${itemIconSvg(id,it.kind)}</div>
          <div class="grow"><div class="nm">${esc(it.name)}</div><div class="sub">${it.price}コイン・持ってる ×${S.bag[id]||0}</div></div>
          <button data-buyitem="${id}" ${S.money<it.price?'disabled':''}>買う</button></div>`;
      }).join('')
      +`<div class="secTitle">今日のかぐ（日替わり）</div>`+
      stock.furniture.map(id=>{ const f=FURNITURE[id];
        const owned=S.furniture[id]||0;
        const price=id===stock.sale?Math.floor(f.price*0.7):f.price;
        return `<div class="row"><div class="ic">${itemIconSvg(id,'furniture')}</div><div class="grow"><div class="nm">${esc(f.name)}</div>
          <div class="sub">${price.toLocaleString()} コイン${id===stock.sale?'（セール！）':''}${owned?`・持ってる ×${owned}`:''}</div></div>
          <button data-buy="${id}" data-price="${price}" ${S.money<price?'disabled':''}>買う</button></div>`; }).join('')
      +`<div class="secTitle">今日のふく・ぼうし</div>`+
      stock.clothing.map(id=>{ const c=CLOTHING[id];
        const owned=(S.clothing.owned||[]).includes(id);
        return `<div class="row"><div class="ic"><span class="icBadge" style="--tint:#f2a7bb">${iconSvg(c.kind==='shirt'?'shirt':'hat')}</span></div>
          <div class="grow"><div class="nm">${esc(c.name)}</div><div class="sub">${c.price.toLocaleString()} コイン</div></div>
          <button data-buycloth="${id}" ${owned||S.money<c.price?'disabled':''}>${owned?'持ってる':'買う'}</button></div>`; }).join('')
      +`<div class="secTitle">髪型・髪色（500コイン）</div>
        <div class="seg">${[['short','ショート'],['bob','ボブ'],['long','ロング']].map(([s,l])=>
          `<button data-hair="${s}" class="${(S.clothing.hairStyle||'')===s?'on':''}">${l}</button>`).join('')}</div>
        <div class="seg">${HAIR_COLORS.map((c,i)=>
          `<button data-haircolor="${i}" class="${S.hairColor===c?'on':''}">${HAIR_NAMES[i]}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-sell]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.sell, price=sellPrice(id);
      addItem(id,-1); S.money+=price; updateMoney(); save();
      addStat('earned',price);
      AudioSys.coin(); renderPanel();
    }));
    const sx=$('#sellExtra');
    if(sx) sx.onclick=()=>{
      for(const [id,n] of surplus) if((S.bag[id]-=n)===0) delete S.bag[id];
      S.money+=safeTotal; updateMoney(); addStat('earned',safeTotal);
      AudioSys.coin(); toast(`未寄贈の標本と依頼品を残して ＋${safeTotal}コイン`); renderPanel();
    };
    const sa=$('#sellAll');
    if(sa) sa.addEventListener('click',()=>{
      if(safeTotal!==sellTotal&&!confirm('まだ寄贈していない標本やおつかいの品も売る？')) return;
      let total=0; Object.entries(S.bag).forEach(([id,n])=>total+=sellPrice(id)*n);
      S.bag={}; S.money+=total; updateMoney(); save(); AudioSys.coin();
      addStat('earned',total);
      toast(`ぜんぶ売って ${total.toLocaleString()} コイン！`); renderPanel();
    });
    body.querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.buy, f=FURNITURE[id], price=+b.dataset.price||f.price;
      if(S.money<price) return;
      S.money-=price; S.furniture[id]=(S.furniture[id]||0)+1;
      updateMoney(); save(); AudioSys.jingle();
      toast(`${f.name} を買った！家で置けるよ`); renderPanel();
    }));
    body.querySelectorAll('[data-buycloth]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.buycloth, c=CLOTHING[id];
      if(S.money<c.price||S.clothing.owned.includes(id)) return;
      S.money-=c.price; S.clothing.owned.push(id);
      if(c.kind==='shirt') S.clothing.shirt=id; else S.clothing.hat=c.hat;
      updateMoney(); save(); applyPlayerLook(); AudioSys.jingle();
      toast(`${c.name}を買って、その場で着替えた！`); renderPanel();
    }));
    body.querySelectorAll('[data-hair]').forEach(b=>b.addEventListener('click',()=>{
      if(S.money<500){ toast('500コイン必要だよ'); return; }
      S.money-=500; S.clothing.hairStyle=b.dataset.hair;
      updateMoney(); save(); applyPlayerLook(); AudioSys.jingle();
      toast('髪型を変えた！'); renderPanel();
    }));
    body.querySelectorAll('[data-haircolor]').forEach(b=>b.addEventListener('click',()=>{
      if(S.money<500){ toast('500コイン必要だよ'); return; }
      S.money-=500; S.hairColor=HAIR_COLORS[+b.dataset.haircolor];
      updateMoney(); save(); applyPlayerLook(); AudioSys.jingle();
      toast('髪色を変えた！'); renderPanel();
    }));
    body.querySelectorAll('[data-buytool]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.buytool, t=TOOLS[id];
      if(S.money<t.price||S.tools[id]) return;
      S.money-=t.price; S.tools[id]=true;
      updateMoney(); save(); AudioSys.jingle();
      equipTool(id);
      toast(`${t.name}を買った！左下ボタンで持ち替えられるよ`); renderPanel();
    }));
    body.querySelectorAll('[data-buyitem]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.buyitem, it=ITEMS[id];
      if(S.money<it.price) return;
      S.money-=it.price; addItem(id);
      updateMoney(); save(); AudioSys.coin();
      toast(`${it.name}を買った！持ち物から植えられるよ`); renderPanel();
    }));
  }
  else if(kind==='settings'){
    title.innerHTML=iconSvg('gear')+' せってい';
    const modes=[['real','現実の時間'],['fixed','時間を決める']];
    const hours=[[7,'あさ'],[10,'ひる'],[17,'ゆうがた'],[21,'よる'],[0,'まよなか']];
    body.innerHTML=`
      <div class="secTitle">村の時間</div>
      <div class="seg">${modes.map(([m,l])=>`<button data-tmode="${m}" class="${S.timeMode===m?'on':''}">${l}</button>`).join('')}</div>
      <div class="seg">${hours.map(([h,l])=>`<button data-hour="${h}" class="${S.timeMode==='fixed'&&S.fixedHour===h?'on':''}">${l}</button>`).join('')}</div>
      <p class="panelNote">現実の時間と連動すると、朝・昼・夕方・夜で村の顔が変わるよ。夜しか遊べないときは「時間を決める」がおすすめ。</p>
      <div class="secTitle">画質</div>
      <div class="seg">${[['auto','自動'],['0','高'],['1','中'],['3','低']].map(([q,l])=>
        `<button data-quality="${q}" class="${(Quality.manual===null?'auto':String(Quality.manual))===q?'on':''}">${l}</button>`).join('')}</div>
      <p class="panelNote">自動は端末の速さに合わせて解像度と光の演出を調整するよ。</p>
      <div class="secTitle">音</div>
      <div class="row"><div class="grow"><div class="nm">BGMの音量</div><div class="sub">夜は自動でさらに小さくなるよ</div></div>
        <div class="nm" id="bgmVolVal">${S.bgmVol}</div></div>
      <input type="range" class="volRange" id="bgmVol" min="0" max="100" value="${S.bgmVol}" aria-label="BGMの音量">
      <div class="row"><div class="grow"><div class="nm">効果音の音量</div></div>
        <div class="nm" id="seVolVal">${S.seVol}</div></div>
      <input type="range" class="volRange" id="seVol" min="0" max="100" value="${S.seVol}" aria-label="効果音の音量">
      <div class="seg"><button id="sndOn" class="${!AudioSys.muted?'on':''}">音あり</button>
      <button id="sndOff" class="${AudioSys.muted?'on':''}">音なし</button></div>
      <div class="secTitle">天気（今は${WEATHER_LABEL[weatherOf()]}）</div>
      <div class="seg">${[['auto','日付で決まる'],['fixed','自分で決める']].map(([m,l])=>
        `<button data-wmode="${m}" class="${S.weatherMode===m?'on':''}">${l}</button>`).join('')}</div>
      <div class="seg">${Object.entries(WEATHER_LABEL).map(([w,l])=>
        `<button data-weather="${w}" class="${S.weatherMode==='fixed'&&S.weatherOverride===w?'on':''}">${l}</button>`).join('')}</div>
      <div class="secTitle">季節（今は${SEASON_LABEL[seasonOf()]}）</div>
      <div class="seg">${[['auto','現実の季節'],['fixed','自分で決める']].map(([m,l])=>
        `<button data-smode="${m}" class="${S.seasonMode===m?'on':''}">${l}</button>`).join('')}</div>
      <div class="seg">${Object.entries(SEASON_LABEL).map(([s,l])=>
        `<button data-season="${s}" class="${S.seasonMode==='fixed'&&S.seasonOverride===s?'on':''}">${l}</button>`).join('')}</div>
      <p class="panelNote">雨の日は魚が早く食いつき、かたつむりやカエルが増えるよ。雪の日は虫が少なくなる。季節で桜・紅葉・雪景色に変わるよ。</p>
      <div class="secTitle">あそびかた</div>
      <p class="panelNote">・画面をドラッグすると、触った場所にスティックが出て歩けるよ<br>
      ・タップ移動もできるよ。PCでは矢印／WASD、Shiftで忍び足、Eで行動<br>
      ・森の手帳（J）でお祭りを進めよう。噴水の西の畑でにんじんの種をまいてみて<br>
      ・右下のボタンで行動、左下のボタンで道具を持ち替える<br>
      ・つりざおで釣り、あみで虫とり、スコップで化石・埋蔵物<br>
      ・オノで木を切り、ジョウロで花を育て、パチンコで風船を落とす<br>
      ・住民の家・お店・役場・博物館に入れるよ<br>
      ・西の森、東の果樹園、北の丘と滝、桟橋まで村が広がったよ</p>
      <button class="wideBtn soft" id="saveNow">いまセーブする</button>
      <button class="wideBtn" id="resetSave">データを消して最初から</button>`;
    body.querySelectorAll('[data-tmode]').forEach(b=>b.addEventListener('click',()=>{
      S.timeMode=b.dataset.tmode; save(); spawnBugs(); renderPanel(); AudioSys.pop();
    }));
    body.querySelectorAll('[data-hour]').forEach(b=>b.addEventListener('click',()=>{
      S.timeMode='fixed'; S.fixedHour=+b.dataset.hour; save(); spawnBugs(); renderPanel(); AudioSys.pop();
    }));
    body.querySelectorAll('[data-quality]').forEach(b=>b.addEventListener('click',()=>{
      const q=b.dataset.quality;
      if(q==='auto'){ Quality.manual=null; }
      else{ Quality.manual=+q; Quality.level=+q; Quality.apply(); }
      renderPanel(); AudioSys.pop();
    }));
    $('#sndOn').addEventListener('click',()=>{ AudioSys.setMuted(false); renderPanel(); });
    $('#sndOff').addEventListener('click',()=>{ AudioSys.setMuted(true); renderPanel(); });
    $('#bgmVol').addEventListener('input',e=>{
      S.bgmVol=+e.target.value; $('#bgmVolVal').textContent=S.bgmVol;
      AudioSys.init(); AudioSys.applyVolumes(); save();
    });
    $('#seVol').addEventListener('input',e=>{
      S.seVol=+e.target.value; $('#seVolVal').textContent=S.seVol;
      AudioSys.init(); AudioSys.applyVolumes(); save();
    });
    body.querySelectorAll('[data-wmode]').forEach(b=>b.addEventListener('click',()=>{
      S.weatherMode=b.dataset.wmode; save(); applySeasonWeather(); spawnBugs(); renderPanel(); AudioSys.pop();
    }));
    body.querySelectorAll('[data-weather]').forEach(b=>b.addEventListener('click',()=>{
      S.weatherMode='fixed'; S.weatherOverride=b.dataset.weather;
      save(); applySeasonWeather(); spawnBugs(); renderPanel(); AudioSys.pop();
    }));
    body.querySelectorAll('[data-smode]').forEach(b=>b.addEventListener('click',()=>{
      S.seasonMode=b.dataset.smode; save(); applySeasonWeather(); spawnBugs(); renderPanel(); AudioSys.pop();
    }));
    body.querySelectorAll('[data-season]').forEach(b=>b.addEventListener('click',()=>{
      S.seasonMode='fixed'; S.seasonOverride=b.dataset.season;
      save(); applySeasonWeather(); spawnBugs(); renderPanel(); AudioSys.pop();
    }));
    $('#saveNow').addEventListener('click',()=>{ if(save()) toast('セーブしたよ！'); AudioSys.pop(); });
    $('#resetSave').addEventListener('click',()=>{
      if(confirm('村のデータを消して最初から始める？')){ ui.started=false; localStorage.removeItem(SAVE_KEY); location.reload(); }
    });
  }
  else if(kind==='map'){
    title.innerHTML=iconSvg('map')+' 村の地図';
    body.innerHTML=mapSvg()+`<p class="panelNote">${esc(villageName())}は${SEASON_LABEL[seasonOf()]}・${WEATHER_LABEL[weatherOf()]}。西の森、東の果樹園と博物館、北の丘と滝、桟橋から南の島へ行けるよ。</p>
      <p class="panelNote">小さな点は星の標。ともすと青から金色になるよ。</p>
      <div class="seg">${[['farm','畑'],['shop','商店'],['museum','博物館'],['townhall','役場'],['boat','桟橋'],['home','自宅']].map(([k,l])=>
        `<button data-guide="${k}">${l}</button>`).join('')}</div>
      <div class="secTitle">今日のお知らせ</div><p class="panelNote">${esc(todayNotice())}</p>`;
    body.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>journalCommand('go:'+b.dataset.guide));
  }
  else if(kind==='mail'){
    title.innerHTML=iconSvg('mail')+' てがみ';
    const tab=ui.mailTab||'inbox';
    const tabs=`<div class="seg">${[['inbox',`うけとる（${S.letters.filter(l=>!l.read).length}）`],['write','かく']].map(([t,l])=>
      `<button data-mailtab="${t}" class="${tab===t?'on':''}">${l}</button>`).join('')}</div>`;
    if(tab==='write'){
      const to=ui.mailTo||villagers[0].id;
      body.innerHTML=tabs+`<div class="secTitle">あて先</div>
        <div class="seg">${villagers.map(v=>`<button data-mailto="${v.id}" class="${to===v.id?'on':''}">${esc(v.name)}</button>`).join('')}</div>
        <div class="secTitle">文面</div>
        ${LETTER_PRESETS.map((p,i)=>`<button class="wideBtn soft" data-sendletter="${i}">${esc(p.label)}</button>`).join('')}
        <p class="panelNote">手紙は郵便ポストから届くよ。返事は明日、ポストに届くはず。</p>`;
      body.querySelectorAll('[data-mailto]').forEach(b=>b.addEventListener('click',()=>{
        ui.mailTo=b.dataset.mailto; renderPanel();
      }));
      body.querySelectorAll('[data-sendletter]').forEach(b=>b.addEventListener('click',()=>{
        sendLetter(ui.mailTo||villagers[0].id,+b.dataset.sendletter);
        ui.mailTab='inbox'; renderPanel();
      }));
    }else{
      body.innerHTML=tabs+(S.letters.length?[...S.letters].reverse().map((l,i)=>{
        const idx=S.letters.length-1-i;
        return `<div class="row"><div class="ic"><span class="icBadge" style="--tint:#7ec8e3">${iconSvg('mail')}</span></div>
          <div class="grow"><div class="nm">${esc(l.from)}から ${l.read?'':'（未読）'}</div>
          <div class="sub">${esc(l.day)}${l.gift?'・プレゼント付き':''}</div></div>
          <button data-readletter="${idx}">${ui.openLetter===idx?'閉じる':'読む'}</button>
          ${ui.openLetter===idx?`<div class="letterBody">${esc(l.body)}</div>`:''}</div>`;
      }).join(''):'<p class="panelNote">まだ手紙はないよ。住民に手紙を書いてみよう。</p>');
      body.querySelectorAll('[data-readletter]').forEach(b=>b.addEventListener('click',()=>{
        const idx=+b.dataset.readletter, l=S.letters[idx];
        if(ui.openLetter===idx){ ui.openLetter=-1; renderPanel(); return; }
        ui.openLetter=idx;
        if(l&&!l.read){
          l.read=true;
          if(l.gift){ addItem(l.gift); setTimeout(()=>getCard(l.gift,l.from+'からのプレゼント'),300); }
          if(l.money){ S.money+=l.money; updateMoney(); }
          save(); updateMailBadge();
        }
        AudioSys.pop(); renderPanel();
      }));
    }
    body.querySelectorAll('[data-mailtab]').forEach(b=>b.addEventListener('click',()=>{
      ui.mailTab=b.dataset.mailtab; AudioSys.pop(); renderPanel();
    }));
  }
  else if(kind==='board'){
    title.innerHTML=iconSvg('pin')+' けいじばん';
    body.innerHTML=`<div class="secTitle">村だより</div><p class="panelNote">${esc(todayNotice())}</p>
      <div class="secTitle">みんなの投稿</div>`+
      (S.boardPosts.length?[...S.boardPosts].reverse().map(p=>
        `<div class="row"><div class="grow"><div class="nm">${esc(p.text)}</div>
        <div class="sub">${esc(p.who)}・${esc(p.day)}</div></div></div>`).join('')
        :'<p class="panelNote">まだ投稿がないよ。</p>')+
      `<div class="secTitle">投稿する</div>
       <div class="nameRow2"><input id="boardInput" type="text" maxlength="40" placeholder="40もじまで">
       <button id="boardPost">投稿</button></div>
       <div class="seg">${['いい天気！','釣り大会したい','花がきれい','島に行きたい'].map(t=>
         `<button data-boardpreset="${t}">${t}</button>`).join('')}</div>`;
    const post=text=>{
      if(!text.trim()) return;
      S.boardPosts.push({who:playerName(),text:text.trim().slice(0,40),day:todayStr()});
      if(S.boardPosts.length>30) S.boardPosts.shift();
      save(); AudioSys.jingle(); toast('掲示板に投稿した！'); renderPanel();
    };
    $('#boardPost').addEventListener('click',()=>post($('#boardInput').value));
    body.querySelectorAll('[data-boardpreset]').forEach(b=>b.addEventListener('click',()=>post(b.dataset.boardpreset)));
  }
  else if(kind==='townhall'){
    title.innerHTML=iconSvg('home')+' 役場の窓口';
    const level=S.houseLevel||0;
    body.innerHTML=`<p class="panelNote">所持金 ${S.money.toLocaleString()} コイン／貯金 ${S.savings.toLocaleString()} コイン／ローン残り ${S.loan.toLocaleString()} コイン／家は増築${level}段階</p>
      <div class="secTitle">貯金・ローン</div>
      <div class="seg">
        <button data-bank="dep1000">千 預ける</button><button data-bank="dep10000">1万 預ける</button>
        <button data-bank="wd1000">千 引出す</button><button data-bank="wdall">全部 引出す</button>
      </div>
      ${S.loan>0?`<div class="seg"><button data-bank="loan1000">ローン1000返す</button>
        <button data-bank="loanall">ローンを全部返す</button></div>`
        :level<3?`<button class="wideBtn soft" id="expandBtn">増築する（${(HOME_COSTS[level+1]||0).toLocaleString()}コイン）</button>`
        :'<p class="panelNote">お家は最大まで増築済みだよ。</p>'}
      <div class="secTitle">条例（1つだけ）</div>
      ${Object.entries(ORDINANCES).map(([id,o])=>`
        <div class="row"><div class="grow"><div class="nm">${esc(o.name)}</div><div class="sub">${esc(o.desc)}</div></div>
        <button data-ordinance="${id}" ${S.ordinance===id?'disabled':''}>${S.ordinance===id?'施行中':'決める'}</button></div>`).join('')}
      <div class="secTitle">公共事業（寄付で建つ）</div>
      ${Object.entries(PUBLIC_WORKS).map(([id,w])=>{
        const built=S.publicWorks.built[id], donated=S.publicWorks.donated[id]||0;
        return `<div class="row"><div class="grow"><div class="nm">${esc(w.name)}</div>
          <div class="sub">${built?'完成！':`寄付 ${donated.toLocaleString()} / ${w.cost.toLocaleString()} コイン`}</div></div>
          ${built?'':`<button data-donatework="${id}">1000寄付</button>`}</div>`; }).join('')}
      <p class="panelNote">住民も毎日少しずつ寄付してくれるよ。完成したら村に現れる。</p>`;
    body.querySelectorAll('[data-bank]').forEach(b=>b.addEventListener('click',()=>{
      bankAction(b.dataset.bank); renderPanel();
    }));
    const eb=$('#expandBtn');
    if(eb) eb.addEventListener('click',()=>{ closePanel(); townhallCounter(); });
    body.querySelectorAll('[data-ordinance]').forEach(b=>b.addEventListener('click',()=>{
      S.ordinance=b.dataset.ordinance; save(); AudioSys.jingle();
      toast(`条例「${ORDINANCES[S.ordinance].name}」を決めた！`); renderPanel();
    }));
    body.querySelectorAll('[data-donatework]').forEach(b=>b.addEventListener('click',()=>{
      donateWork(b.dataset.donatework,1000); renderPanel();
    }));
  }
  else if(kind==='badges'){
    title.innerHTML=iconSvg('medal')+' バッジ';
    body.innerHTML=ACHIEVEMENTS.map(([id,name])=>{
      const got=S.achievements[id];
      return `<div class="row"><div class="ic"><span class="icBadge" style="--tint:${got?'#ffb84d':'#b8b0a2'}">${iconSvg('medal')}</span></div>
        <div class="grow"><div class="nm">${esc(name)}</div><div class="sub">${got?got+' に達成':'まだ'}</div></div></div>`;
    }).join('');
  }
  else if(kind==='island'){
    title.innerHTML=iconSvg('boat')+' なんごく島';
    body.innerHTML=`<p class="panelNote">なんごくコイン ${S.islandCoins} まい。島では3分間の大会ができるよ。コインは限定家具と交換できる。</p>
      <div class="secTitle">大会（3分）</div>
      ${[['fish','釣り大会'],['bug','虫とり大会'],['dig','宝探し（掘る）']].map(([k,l])=>
        `<button class="wideBtn soft" data-contest="${k}" ${contest.active?'disabled':''}>${l}をはじめる</button>`).join('')}
      <p class="panelNote">自己ベスト ${S.contestBest} こ。大会中にとった数でコインがもらえるよ。</p>
      <div class="secTitle">コイン交換</div>
      ${[['aquarium',3],['piano',8],['fireplace',6],['sofa',5]].map(([id,cost])=>
        `<div class="row"><div class="ic">${itemIconSvg(id,'furniture')}</div>
        <div class="grow"><div class="nm">${esc(FURNITURE[id].name)}</div><div class="sub">${cost} まい</div></div>
        <button data-islandbuy="${id}" data-cost="${cost}" ${S.islandCoins<cost?'disabled':''}>交換</button></div>`).join('')}
      <button class="wideBtn" id="islandReturn" ${contest.active?'disabled':''}>${contest.active?'大会中':'船で村へ帰る'}</button>`;
    body.querySelectorAll('[data-contest]').forEach(b=>b.addEventListener('click',()=>{
      closePanel(); startContest(b.dataset.contest);
    }));
    body.querySelectorAll('[data-islandbuy]').forEach(b=>b.addEventListener('click',()=>{
      const cost=+b.dataset.cost;
      if(S.islandCoins<cost) return;
      S.islandCoins-=cost; S.furniture[b.dataset.islandbuy]=(S.furniture[b.dataset.islandbuy]||0)+1;
      save(); AudioSys.jingle(); toast(`${FURNITURE[b.dataset.islandbuy].name}と交換した！`); renderPanel();
    }));
    $('#islandReturn').addEventListener('click',()=>{ closePanel(); travelIsland(false); });
  }
  else if(kind==='decorate'){
    title.innerHTML=iconSvg('sofa')+' もようがえ';
    const owned=Object.entries(S.furniture).filter(([,n])=>n>0);
    const placedCount=id=>S.placed.filter(p=>p.id===id).length;
    body.innerHTML=`<p class="panelNote">家具を選んでから、部屋の床をタップすると置けるよ。置いた家具をタップすると回せる／片付けられる。</p>
      <div class="grid">`+
      (owned.length? owned.map(([id,n])=>{ const f=FURNITURE[id], left=n-placedCount(id);
        return `<div class="cell"><div class="ic">${itemIconSvg(id,'furniture')}</div><div class="nm">${esc(f.name)}</div>
          <div class="ct">のこり ${left}</div>
          <button data-place="${id}" ${left<=0?'disabled':''}>置く</button></div>`; }).join('')
        :'<p class="panelNote">家具がないよ。お店で買ってみて。</p>')
      +`</div><button class="wideBtn soft" id="editRoom">家具を回す・片付ける</button><div class="secTitle">かべがみ</div><div class="seg">`+
      WALLPAPERS.map((w,i)=>`<button data-wall="${i}" class="${S.wallpaper===i?'on':''}">${esc(w.name)}</button>`).join('')
      +`</div><button class="wideBtn soft" id="clearRoom">家具をぜんぶ片付ける</button>`;
    body.querySelectorAll('[data-place]').forEach(b=>b.addEventListener('click',()=>{
      ui.decorateSel=b.dataset.place; closePanel(); ui.mode='decorate';
      $('#actionLabel').textContent='おわる';
      toast('床をタップして置こう。右下で終了'); AudioSys.pop();
    }));
    body.querySelectorAll('[data-wall]').forEach(b=>b.addEventListener('click',()=>{
      S.wallpaper=+b.dataset.wall;
      roomWallMat.map=wallpaperTexture(WALLPAPERS[S.wallpaper].color,WALLPAPERS[S.wallpaper].pattern);
      roomWallMat.needsUpdate=true;
      save(); renderPanel(); AudioSys.pop();
    }));
    $('#editRoom').onclick=()=>{
      closePanel(); ui.mode='decorate'; ui.decorateSel=null;
      $('#actionLabel').textContent='おわる';
      toast('家具をタップして回転。１周で片付けるよ');
    };
    $('#clearRoom').addEventListener('click',()=>{
      if(S.placed.length&&!confirm('家具を全部しまう？')) return;
      S.placed=[]; refreshPlaced(); save(); renderPanel(); toast('片付けたよ');
    });
  }
}
for(const [id,kind] of Object.entries({Tool:'tools',Bag:'bag',Dex:'dex',Map:'map',Mail:'mail',Settings:'settings',Journal:'journal'})){
  $('#btn'+id).addEventListener('click',()=>{
    if(ui.mode!=='play'&&ui.mode!=='decorate') return;
    AudioSys.init(); AudioSys.pop();
    if(kind==='journal') showJournal('story');
    else openPanel(kind);
  });
}

/* ---------- フェーズ2の3Dオブジェクト ---------- */
/* 郵便ポスト（自宅前）と船（桟橋） */
{
  const post=new THREE.Group(); post.position.set(-3.4,0,11.6);
  post.add(cyl(woodMat(0x8a5a38),0.09,1.05,0,0.53,0));
  post.add(box(clay(0xe56b6f),0.72,0.62,0.52,0,1.32,0));
  const roofP=mesh(new THREE.ConeGeometry(0.58,0.42,4),clay(0xc44a4e),0,1.84,0);
  roofP.rotation.y=Math.PI/4; post.add(roofP);
  post.add(box(clay(0xffffff),0.44,0.09,0.05,0,1.42,0.28));
  post.add(ball(clay(0xffd166),0.09,0.09,0.09,0.3,1.18,0.28));
  mergeStaticParts(post);
  worldGroup.add(post); addCollider(-3.4,11.6,0.45);
  doors.push({x:-3.4,z:12.6,kind:'mailbox',label:'ゆうびんポスト'});
  const boat=new THREE.Group(); boat.position.set(33.6,0.1,21.5); boat.rotation.y=-0.5;
  const hull=ball(woodMat(0xe56b6f,[2,1]),1.15,0.72,2.5,0,0.55,0); boat.add(hull);
  boat.add(ball(woodMat(0xc08a4e),0.92,0.55,2.2,0,0.78,0));
  boat.add(cyl(woodMat(0x8a5a38),0.07,3.0,0,2.2,-0.2));
  const sailShape=new THREE.Shape();
  sailShape.moveTo(0,0); sailShape.lineTo(0,2.3); sailShape.lineTo(1.5,0.3); sailShape.closePath();
  const sail=mesh(new THREE.ShapeGeometry(sailShape),
    bendify(new THREE.MeshStandardMaterial({map:fabricTexture('stripe',0xffffff,0x4fb3a9),
      side:THREE.DoubleSide,roughness:0.9}),{rim:0.2}),0.08,1.15,-0.2);
  boat.add(sail);
  boat.add(ball(clay(0xffd166),0.22,0.22,0.22,0,3.85,-0.2));
  mergeStaticParts(boat);
  scene.add(boat);
  window.__boat=boat;
  doors.push({x:31,z:22.6,kind:'boat',label:'なんごく島への船'});
}
/* 公共事業の建物 */
const publicWorkGroup=new THREE.Group(); worldGroup.add(publicWorkGroup);
function buildPublicWork(id){
  const w=PUBLIC_WORKS[id]; if(!w) return;
  if(publicWorkGroup.children.some(c=>c.userData.workId===id)) return;
  const [x,z]=w.spot;
  const g=new THREE.Group(); g.position.set(x,groundY(x,z),z); g.userData.workId=id;
  if(id==='bench2'||id==='clock'){
    g.add(box(woodMat(0xc08a4e),2.2,0.16,0.62,0,0.58,0));
    g.add(box(woodMat(0xc08a4e),2.2,0.55,0.14,0,1.0,-0.32));
    [-0.9,0.9].forEach(lx=>g.add(box(clay(0x4a5a52),0.16,0.58,0.62,lx,0.29,0)));
    if(id==='clock'){
      g.add(cyl(clay(0xffffff),0.85,0.18,0,0.1,1.5));
      for(let i=0;i<12;i++){ const a=i/12*TAU;
        g.add(ball(clay([0xff8fab,0xffd166,0xffffff][i%3]),0.13,0.11,0.13,
          Math.cos(a)*0.62,0.24,1.5+Math.sin(a)*0.62)); }
    }
  }else if(id==='lamp2'){
    g.add(cyl(clay(0x8a5a9e),0.09,3.0,0,1.5,0));
    const bulb=ball(clay(0xffc2d4),0.42,0.5,0.42,0,3.25,0); bulb.castShadow=false; g.add(bulb);
    g.add(mesh(new THREE.ConeGeometry(0.62,0.5,12),roofMat(0xe56b6f),0,3.85,0));
  }else if(id==='flowerbed'){
    g.add(cyl(stoneMat(0xb8b0a2,[4,1]),1.7,0.5,0,0.25,0));
    g.add(cyl(clay(0x6e5638),1.5,0.24,0,0.55,0));
    for(let i=0;i<14;i++){ const a=rand(TAU), r=rand(0.3,1.25);
      g.add(ball(leafMat(0x4fae52),0.24,0.2,0.24,Math.cos(a)*r,0.78,Math.sin(a)*r));
      g.add(ball(clay(pick([0xff8fab,0xffd166,0xffffff,0xc39bd3])),0.14,0.13,0.14,
        Math.cos(a)*r,1.0,Math.sin(a)*r)); }
  }else if(id==='arch'){
    [-2.2,2.2].forEach(px=>{
      g.add(cyl(woodMat(0x8a5a38),0.24,4.4,px,2.2,0));
      g.add(ball(leafMat(0x5da85f),0.55,0.5,0.55,px,4.55,0));
    });
    const beam=box(woodMat(0xa9743f),5.6,0.42,0.42,0,4.25,0); g.add(beam);
    const sign=box(texMat('signarch',signTexture(villageName(),''),{rough:0.85}),3.2,0.95,0.16,0,3.55,0.1);
    g.add(sign);
    for(let i=0;i<9;i++) g.add(ball(clay([0xff8fab,0xffd166,0x7ec8e3][i%3]),0.16,0.16,0.16,-2+i*0.5,4.62,0));
  }else if(id==='windmill'){
    g.add(cyl(stoneMat(0xe8dcc8,[3,2]),1.35,4.6,0,2.3,0,0.68));
    g.add(mesh(new THREE.ConeGeometry(1.55,1.5,14),roofMat(0xe56b6f),0,5.3,0));
    const blades=new THREE.Group(); blades.position.set(0,4.3,1.25); blades.userData.spin=true;
    for(let i=0;i<4;i++){
      const blade=box(fabricMat('stripe',0xffffff,0xe56b6f),0.55,2.3,0.08,0,1.25,0);
      const holder=new THREE.Group(); holder.rotation.z=i*Math.PI/2; holder.add(blade); blades.add(holder);
    }
    g.add(blades); g.userData.blades=blades;
    g.add(box(woodMat(0x8a5a38),0.9,1.6,0.16,0,0.8,1.05));
  }else if(id==='statue'){
    g.add(cyl(stoneMat(0xc9c2b4,[4,1]),1.05,0.7,0,0.35,0));
    g.add(ball(clay(0xd8cfb8),0.62,0.72,0.55,0,1.45,0));
    g.add(ball(clay(0xd8cfb8),0.55,0.52,0.5,0,2.45,0));
    [-0.3,0.3].forEach(ex=>{
      const ear=mesh(new THREE.ConeGeometry(0.2,0.55,10),clay(0xd8cfb8),ex,3.1,0); g.add(ear);
    });
    g.add(ball(clay(0xffd166),0.14,0.14,0.14,0,2.3,0.5));
  }else if(id==='fountain2'){
    g.add(cyl(stoneMat(0xcfd8dc,[5,1]),1.7,0.65,0,0.33,0,0.92));
    const water=new THREE.Mesh(new THREE.CircleGeometry(1.45,30),waterMat(3));
    water.rotation.x=-Math.PI/2; water.position.y=0.62; g.add(water);
    g.add(cyl(stoneMat(0xcfd8dc),0.24,1.3,0,1.1,0,0.65));
    const drop=ball(clay(0xbfe9f7),0.2,0.32,0.2,0,1.95,0); drop.castShadow=false; g.add(drop);
  }
  mergeStaticParts(g);
  publicWorkGroup.add(g);
  addCollider(x,z,id==='arch'?0.4:1.15);
}
Object.keys(S.publicWorks.built||{}).forEach(buildPublicWork);
/* 季節・イベント装飾（広場のバナーと提灯） */
const decoGroup=new THREE.Group(); worldGroup.add(decoGroup);
{
  const cols=[0xff8fab,0xffd166,0x7ec8e3,0x5da85f,0xc39bd3];
  for(let i=0;i<12;i++){
    const a=i/12*TAU, x=Math.cos(a)*6.4, z=2+Math.sin(a)*6.4;
    const pole=cyl(woodMat(0x8a5a38),0.07,3.1,x,1.55,z); decoGroup.add(pole);
    const flag=box(fabricMat('stripe',cols[i%5],0xffffff),0.85,0.55,0.06,x,2.85,z);
    flag.rotation.y=-a; decoGroup.add(flag);
    const lantern=ball(bendify(new THREE.MeshStandardMaterial({color:cols[(i+2)%5],
      emissive:cols[(i+2)%5],emissiveIntensity:0.55,roughness:0.7}),{rim:0.3}),
      0.3,0.38,0.3,x,2.25,z);
    lantern.castShadow=false; decoGroup.add(lantern);
  }
  mergeStaticParts(decoGroup);
}
/* 天気・季節パーティクル（雨・雪・桜・紅葉） */
const weatherFx=(()=>{
  const N=1100;
  const geo=new THREE.BufferGeometry();
  const pos=new Float32Array(N*3), seed=new Float32Array(N);
  for(let i=0;i<N;i++){
    pos[i*3]=rand(-26,26); pos[i*3+1]=rand(0,22); pos[i*3+2]=rand(-26,26);
    seed[i]=rand(100);
  }
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const mat=new THREE.PointsMaterial({color:0xffffff,size:0.16,transparent:true,opacity:0.85,
    depthWrite:false,sizeAttenuation:true});
  const points=new THREE.Points(geo,mat);
  points.frustumCulled=false;
  scene.add(points);
  return {points,pos,seed,N,mat,mode:'none'};
})();
function updateWeatherFx(dt,t){
  const wth=weatherOf(), season=seasonOf();
  let mode='none';
  if(!ui.inside){
    if(wth==='rain') mode='rain';
    else if(ISLAND_ON) mode='none'; // 南の島は常夏
    else if(wth==='snow'||season==='winter'&&wth==='cloudy') mode='snow';
    else if(season==='spring') mode='petal';
    else if(season==='autumn') mode='leaf';
  }
  weatherFx.mode=mode;
  weatherFx.points.visible=mode!=='none';
  if(mode==='none') return;
  const conf={rain:{color:0x5f9fd6,size:0.17,fall:17,sway:0.4,op:0.92},
    snow:{color:0xffffff,size:0.2,fall:2.1,sway:1.1,op:0.95},
    petal:{color:0xffc2d4,size:0.17,fall:1.15,sway:1.7,op:0.9},
    leaf:{color:0xf28c4a,size:0.19,fall:1.5,sway:1.9,op:0.92}}[mode];
  weatherFx.mat.color.set(conf.color);
  weatherFx.mat.size=conf.size;
  weatherFx.mat.opacity=conf.op;
  const cx=player.pos.x, cz=player.pos.z;
  for(let i=0;i<weatherFx.N;i++){
    let y=weatherFx.pos[i*3+1]-conf.fall*dt*(0.75+((weatherFx.seed[i]*7)%1)*0.5);
    let x=weatherFx.pos[i*3]+Math.sin(t*1.6+weatherFx.seed[i])*conf.sway*dt;
    let z=weatherFx.pos[i*3+2]+Math.cos(t*1.3+weatherFx.seed[i]*2)*conf.sway*0.6*dt;
    if(y<0){ y=rand(16,23); x=cx+rand(-26,26); z=cz+rand(-26,26); }
    if(x<cx-28)x+=56; if(x>cx+28)x-=56;
    if(z<cz-28)z+=56; if(z>cz+28)z-=56;
    weatherFx.pos[i*3]=x; weatherFx.pos[i*3+1]=y; weatherFx.pos[i*3+2]=z;
  }
  weatherFx.points.geometry.attributes.position.needsUpdate=true;
}
/* 花火（なつまつりの夜） */
const fireworks=(()=>{
  const N=360;
  const geo=new THREE.BufferGeometry();
  const pos=new Float32Array(N*3).fill(-999), vel=new Float32Array(N*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const mat=new THREE.PointsMaterial({color:0xffd166,size:0.34,transparent:true,opacity:0.95,
    depthWrite:false});
  const points=new THREE.Points(geo,mat); points.frustumCulled=false;
  scene.add(points);
  let life=0;
  return {
    burst(x,y,z,color){
      mat.color.set(color); life=1.6;
      for(let i=0;i<N;i++){
        pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z;
        const a=rand(TAU), b=Math.acos(rand(-1,1)), sp=rand(3.5,8.5);
        vel[i*3]=Math.sin(b)*Math.cos(a)*sp;
        vel[i*3+1]=Math.cos(b)*sp;
        vel[i*3+2]=Math.sin(b)*Math.sin(a)*sp;
      }
      geo.attributes.position.needsUpdate=true;
    },
    update(dt){
      if(life<=0) return;
      life-=dt;
      mat.opacity=Math.max(0,life/1.6)*0.95;
      for(let i=0;i<N;i++){
        vel[i*3+1]-=3.4*dt;
        pos[i*3]+=vel[i*3]*dt; pos[i*3+1]+=vel[i*3+1]*dt; pos[i*3+2]+=vel[i*3+2]*dt;
      }
      geo.attributes.position.needsUpdate=true;
    },
  };
})();
/* 季節・天気の見た目を反映（konbini-town-3d の積雪/濡れ地面・AllWeatherJS の風統一を参考に自前実装） */
function applySeasonWeather(){
  const season=seasonOf(), wth=weatherOf();
  const leafTint={spring:[1.5,0.85,1.12],summer:[1,1,1],autumn:[1.75,0.72,0.32],
    winter:[1.45,1.85,2.05]}[season];
  Object.entries(texMatCache).forEach(([key,mat])=>{
    if(key.startsWith('leaf')) mat.color.setRGB(...leafTint);
  });
  const groundMat=window.__groundMat;
  if(groundMat){
    const gt=season==='winter'?[1.68,1.82,1.95]:season==='autumn'?[1.22,1.02,0.78]:
      wth==='rain'?[0.8,0.87,0.84]:[1,1,1];
    groundMat.color.setRGB(...gt);
    groundMat.roughness=wth==='rain'?0.55:0.98;
  }
  decoGroup.visible=!!eventOf();
  if(wth==='rain'&&S.flowers) S.flowers.forEach(f=>f.watered=todayStr());
  updateMailBadge();
}
/* 南の島（桟橋の船から行けるミニゲーム島） */
const ISLAND={x:0,z:212,r:15};
const islandGroup=new THREE.Group(); islandGroup.position.set(ISLAND.x,0,ISLAND.z);
scene.add(islandGroup);
const islandDigSpots=[];
{
  const sea=new THREE.Mesh(new THREE.CircleGeometry(70,40),waterMat(0));
  sea.rotation.x=-Math.PI/2; sea.position.y=-0.25; islandGroup.add(sea);
  const sand=cyl(clay(0xf2ddae),ISLAND.r,0.7,0,-0.1,0,0.94); sand.receiveShadow=true; islandGroup.add(sand);
  const grassTop=cyl(clay(0x6cc463),10.5,0.5,0,0.28,-1,0.96); grassTop.receiveShadow=true; islandGroup.add(grassTop);
  // ヤシの木（南国果物付き）
  const palm=(x,z,fruit)=>{
    const g=new THREE.Group(); g.position.set(x,0.35,z); g.rotation.z=rand(-0.16,0.16);
    for(let i=0;i<4;i++) g.add(cyl(barkMat(),0.24-i*0.03,1.15,i*0.16,0.55+i*1.05,0,0.85));
    for(let i=0;i<7;i++){
      const a=i/7*TAU;
      const leaf=ball(leafMat(0x3fae6a),1.65,0.16,0.42,0.65+Math.cos(a)*1.35,4.85,Math.sin(a)*1.35);
      leaf.rotation.y=-a; leaf.rotation.z=Math.cos(a)*0.42; g.add(leaf);
    }
    if(fruit) for(let i=0;i<3;i++){
      const a=rand(TAU);
      const fg=new THREE.Group(); fg.userData.noMerge=true;
      fg.position.set(0.65+Math.cos(a)*0.85,4.15,Math.sin(a)*0.85);
      const fc={fruit_banana:0xffd94d,fruit_mango:0xf6a83c,fruit_coconut:0x8a6a4a,fruit_pine:0xe8c84a}[fruit];
      fg.add(ball(clay(fc),0.3,0.38,0.3,0,0,0));
      fg.add(ball(leafMat(0x4fae52),0.2,0.08,0.12,0.14,0.42,0));
      g.add(fg);
      fruitTrees.push({x:ISLAND.x+x+fg.position.x,z:ISLAND.z+z+fg.position.z,
        item:fruit,group:g,fruits:[fg],hasFruit:true,shakeT:0,island:true});
    }
    islandGroup.add(g);
  };
  palm(-7,-5,'fruit_banana'); palm(6.5,-6,'fruit_mango'); palm(-4,5,'fruit_coconut');
  palm(8,4,'fruit_pine'); palm(0,-9,null); palm(-10,1,null);
  // 小屋と看板と桟橋
  const hut=new THREE.Group(); hut.position.set(-3,0.4,-2);
  hut.add(box(wallMat(0xfdf3da),3.6,2.5,3.0,0,1.25,0));
  const roofH=mesh(new THREE.ConeGeometry(3.1,1.7,4),fabricMat('stripe',0xf2a65a,0xfff3d6),0,3.3,0);
  roofH.rotation.y=Math.PI/4; hut.add(roofH);
  hut.add(box(woodMat(0x8a5a38),1.0,1.8,0.14,0,0.95,1.53));
  islandGroup.add(hut);
  const sign=box(texMat('signisland',signTexture('なんごく島','大会と宝探し'),{rough:0.85}),
    2.6,0.95,0.14,2.8,1.5,7.5);
  islandGroup.add(sign);
  islandGroup.add(cyl(woodMat(0x8a5a38),0.09,1.6,2.8,0.8,7.5));
  for(let i=0;i<6;i++) islandGroup.add(box(i%2?woodMat(0xa9743f):woodMat(0xc08a4e),
    2.6,0.18,0.9,0,0.35,12.5+i*0.95));
  // 宝探しの掘りスポット
  [[-8,7],[9,-2],[4,9],[-2,-10],[11,7],[-11,-4]].forEach(([x,z],i)=>{
    const g=new THREE.Group(); g.position.set(x,0.42,z); g.userData.noMerge=true;
    const crack=mesh(new THREE.CircleGeometry(0.52,16),
      new THREE.MeshStandardMaterial({color:0xd8b878,roughness:1}),0,0.03,0,false);
    crack.rotation.x=-Math.PI/2; g.add(crack);
    const sparkle=ball(new THREE.MeshBasicMaterial({color:0xfff2a8}),0.1,0.1,0.1,0,0.5,0);
    sparkle.castShadow=false; g.add(sparkle);
    islandGroup.add(g);
    const p={x:ISLAND.x+x,z:ISLAND.z+z,item:'moneybag',group:g,taken:false,
      dig:true,islandDig:true,sparkle};
    pickups.push(p); islandDigSpots.push(p);
  });
  // 貝がら・南国の花
  for(let i=0;i<10;i++){
    const a=rand(TAU);
    islandGroup.add(ball(clay(pick([0xff8fab,0xffd166,0xffffff])),0.2,0.16,0.2,
      Math.cos(a)*rand(6,10),0.65,-1+Math.sin(a)*rand(5,8)));
  }
}
mergeStaticParts(islandGroup);
islandGroup.visible=false;
async function travelIsland(toIsland){
  if(ui.mode==='travel'||ISLAND_ON===toIsland) return;
  if(contest.active){ toast('大会が終わるまで島で遊ぼう！'); return; }
  ui.mode='travel';
  AudioSys.door();
  await fadeTo(true);
  ISLAND_ON=toIsland; ui.onIsland=toIsland;
  worldGroup.visible=!toIsland; // 村全体を描画から外して島を軽くする
  islandGroup.visible=toIsland;
  if(toIsland){
    player.pos.set(ISLAND.x,0.4,ISLAND.z+11); player.angle=Math.PI;
    villagers.forEach(v=>v.group.visible=false);
    pets.forEach(p=>p.group.visible=false);
    addStat('island');
    toast('なんごく島に着いた！看板で大会、船で帰れるよ',3600);
  }else{
    player.pos.set(31,0.5,21.5); player.angle=Math.PI;
    villagers.forEach(v=>{ if(!S.movedOut[v.id]) v.group.visible=true; });
    pets.forEach(p=>p.group.visible=true);
    toast('村に帰ってきた');
  }
  player.target=null;
  camPos.set(player.pos.x,12.3,player.pos.z+13.4);
  spawnBugs();
  save();
  await fadeTo(false);
  ui.mode='play';
}
/* 星あかり祭の進行・案内。座標は村と島で共通のワールド座標。 */
const harvestScene=buildHarvestScene({
  world:worldGroup,island:islandGroup,groundY,clay,box,ball,cyl,mesh,merge:mergeStaticParts,
  wood:woodMat(0xa36037),glow:starGlow,
  sign:texMat('signFarm',signTexture('みんなの畑','種まき と 収穫')),
});
const book={tab:'story',filter:'all',order:null,target:null};
function nearFarm(){
  return !ISLAND_ON&&!ui.inside&&Math.abs(player.pos.x-farm.x)<3.9&&Math.abs(player.pos.z-farm.z)<3.1;
}
function mealIs(effect){
  const m=S.harvest.meal;
  return m?.effect===effect&&Date.now()<m.end;
}
function showJournal(tab){
  book.tab=tab;
  openPanel('journal');
}
function drawJournal(){
  const day=todayStr();
  const quests=Object.values(S.quests).map(q=>({
    item:q.item,text:questText(q),dest:q.to||q.from,
    sub:`${villagerById(q.from)?.name}より ・ ${q.reward}コイン ・ あと${Math.max(0,3-dayNumber(day)+dayNumber(q.day))}日`,
  }));
  $('#panelBody').innerHTML=journal({S,...book,items:ITEMS,day,season:seasonOf(),rain:weatherOf()==='rain',
    near:nearFarm(),people:villagers.filter(v=>!S.movedOut[v.id]),quests,now:Date.now()});
}
function destination(id){
  if(!id) return null;
  if(id==='farm') return farm;
  if(id==='plaza') return {x:0,z:5.5,name:'噴水広場'};
  const stop=stops.find(s=>s.id===id);
  if(stop) return stop;
  const v=villagerById(id);
  if(v&&!S.movedOut[v.id]){
    if(!villagerAtHome(v)) return {x:v.pos.x,z:v.pos.z,name:v.name};
    return {...doors.find(d=>d.id===id),name:v.name+'の家'};
  }
  const door=doors.find(d=>d.kind===id);
  return door&&{...door,name:door.label};
}
function updateGuide(){
  const el=$('#waypoint');
  let goal=destination(book.target);
  el.classList.toggle('hidden',!goal||ui.mode!=='play');
  if(!goal||ui.mode!=='play') return;
  const p=player.pos;
  if(ui.inside) goal={x:0,z:currentRoom().d/2,name:'出口'};
  else if(ISLAND_ON&&!goal.island) goal={x:0,z:225,name:'村への船'};
  else if(!ISLAND_ON&&goal.island) goal={x:31,z:22.6,name:'島への船'};
  if(!ISLAND_ON&&!ui.inside&&(p.z+20.5)*(goal.z+20.5)<0&&Math.abs(p.z+20.5)>2){
    const score=x=>Math.hypot(x-p.x,p.z+20.5)+Math.hypot(x-goal.x,goal.z+20.5);
    const x=[0,-28,31].sort((a,b)=>score(a)-score(b))[0];
    goal={x,z:-20.5,name:'川の橋'};
  }
  const d=dist2d(goal,p);
  $('#wayArrow').style.transform='rotate('+Math.atan2(goal.x-p.x,p.z-goal.z)+'rad)';
  $('#wayName').textContent=goal.name+' '+(d<2?'到着':Math.ceil(d)+'m');
}
function celebrate(){
  if(ISLAND_ON||ui.inside||Math.hypot(player.pos.x,player.pos.z-2)>8){
    book.target='plaza'; closePanel(); toast('噴水のそばで手帳から花火をあげよう'); return;
  }
  book.target=null; closePanel();
  for(let i=0;i<5;i++) setTimeout(()=>{
    if(ui.inside||ISLAND_ON) return;
    fireworks.burst(player.pos.x+Math.sin(i*2)*3,6+i%2,player.pos.z-9,[0xffac60,0x8cdcf5,0xff8292,0xa7f0b0,0xffd166][i]);
    AudioSys.pop();
  },1300*i);
}
function journalCommand(cmd){
  const [op,id]=cmd.split(':'),now=Date.now(),h=S.harvest;
  let msg='';
  if(op==='tab'||op==='filter'||op==='order'){
    if(op==='tab') book.tab=id;
    else book.tab='kitchen';
    book.order=op==='order'?id:null;
    book.filter=op==='filter'?id:'all';
    $('#panelBody').scrollTop=0;
  }else if(op==='go'){
    book.target=id; closePanel(); updateGuide(); return;
  }else if(op==='pairs'){
    openPanel('pairs'); return;
  }else if(op==='report'){
    const c=report(S);
    if(!c) return;
    msg=c.coins+'コイン'+(c.prize?'と'+prizes[c.prize].name:'')+'を受け取った！';
    if(h.chapter===chapters.length){
      save(); updateMoney(); harvestScene.sync(h,now); celebrate(); AudioSys.jingle(); return;
    }
  }else if(op==='fire'){
    celebrate(); return;
  }else if(op==='cook'&&cook(S,id)){
    addStat('cooked');
    msg=recipes[id].name+'ができた！';
  }else if(op==='deliver'){
    const coins=deliver(S,id,todayStr());
    if(coins){ addStat('orders'); addStat('earned',coins); msg='お届け完了！ ＋'+coins+'コイン'; }
  }else if(nearFarm()){
    if(op==='sow'&&sow(S,id,now,seasonOf(),weatherOf()==='rain')){
      addStat('sown'); msg=crops[id].name+'の種をまいた！';
    }else if(op==='water'&&S.tools.watering&&water(S,now)){
      AudioSys.waterPour(); msg='畑に水をあげた！';
    }else if(op==='gather'){
      const result=gather(S,now);
      if(Object.keys(result).length){
        addStat('harvested',Object.values(result).reduce((a,b)=>a+b,0));
        msg=Object.entries(result).map(([k,n])=>crops[k].name+' ×'+n).join('、')+' 収穫！';
      }
    }
  }
  if(msg){
    updateMoney(); save(); harvestScene.sync(h,now);
    AudioSys.jingle(); toast(msg);
  }else AudioSys.pop();
  drawJournal();
}
function lightStar(s){
  if(S.harvest.stamps[s.id]) return;
  S.harvest.stamps[s.id]=todayStr();
  if(book.target===s.id) book.target=null;
  S.money+=180; updateMoney(); checkAchievements();
  harvestScene.sync(S.harvest,Date.now());
  AudioSys.jingle();
  showDialogue(s.name,[s.note,`星の標をともした！　${progress(S,'stamps')} / ${stops.length}　＋180コイン`],680);
}
$('#panelBody').addEventListener('click',e=>{
  const button=e.target.closest('[data-j]');
  if(button&&!button.disabled&&ui.panelKind==='journal') journalCommand(button.dataset.j);
});
$('#waypoint').onclick=()=>{ book.target=null; updateGuide(); };
let bookTick=0;
function updateBook(now){
  const h=S.harvest,c=chapters[h.chapter],meal=h.meal;
  if(weatherOf()==='rain'&&water(S,now)) save();
  harvestScene.sync(h,now);
  const ripe=h.plots.filter(p=>p&&p.end<=now).length;
  const complete=c&&progress(S,c.key)>=c.goal;
  $('#journalHint').textContent=complete?'お礼あり':ripe?('収穫 '+ripe):c?'第'+(h.chapter+1)+'話':'星あかり祭';
  $('#btnJournal').classList.toggle('ready',!!(complete||ripe));
  $('#meal').textContent=meal&&now<meal.end?effects[meal.effect]+'　'+Math.ceil((meal.end-now)/1000)+'秒':'';
  if(ui.started&&!ui.intro&&S.dailyDay!==todayStr()&&!ISLAND_ON&&!ui.inside){
    dailyReset();
    runDailyPhase2();
    if(ui.panelKind==='journal') drawJournal();
  }
  if(ui.panelKind==='journal'&&book.tab==='farm'){
    // 操作中のボタンを交換せず、成長タイマーと収穫可否だけを更新。
    const slots=$('#panelBody').querySelectorAll('.jPlots>div');
    const ripeChange=ripe!==$('#panelBody').querySelectorAll('.ripe').length;
    if(ripeChange) drawJournal();
    else h.plots.forEach((p,i)=>{
      if(p&&p.end>now) slots[i].querySelector('small').textContent=(p.wet?'水済 ':'')+timeLeft(Math.ceil((p.end-now)/1000));
    });
  }
}
updateBook(Date.now());

const contest={active:false,kind:null,endsAt:0,count:0};
function startContest(kind){
  if(contest.active) return;
  contest.active=true; contest.kind=kind; contest.count=0;
  contest.endsAt=performance.now()+180000;
  AudioSys.jingle();
  toast(`${{fish:'釣り大会',bug:'虫とり大会',dig:'宝探し'}[kind]}スタート！3分間だよ`,3600);
  updateContestChip();
}
function contestCount(kind){
  if(contest.active&&contest.kind===kind&&performance.now()<contest.endsAt){
    contest.count++;
    toast(`大会 ${contest.count} こ！`,1400);
    updateContestChip();
  }
}
function updateContestChip(){
  const el=$('#placeChip');
  if(contest.active){
    const left=Math.max(0,Math.ceil((contest.endsAt-performance.now())/1000));
    el.textContent=`大会 ${contest.count}こ・残り${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
    el.classList.remove('hidden');
  }else if(!ui.inside) el.classList.add('hidden');
}
function finishContest(){
  if(!contest.active) return;
  if(ui.mode==='dialogue'||ui.mode==='choice') return;
  if(ui.mode==='fishing') endFishing();
  if(ui.mode==='panel') closePanel();
  contest.active=false;
  const coins=Math.ceil(contest.count/2);
  S.islandCoins+=coins;
  if(contest.count>S.contestBest) S.contestBest=contest.count;
  save(); AudioSys.jingle(); updateContestChip();
  showDialogue('なんごく島',[`大会おわり！${contest.count}こ集めたね。`,
    `なんごくコインを${coins}まい渡すよ。看板で交換できるよ。`],600);
}
/* キャンプの来客（新規住民候補） */
const guestState={id:null,group:null,pos:new THREE.Vector3(-33,0,9),angle:0,wait:0,target:null,walkT:0};
function guestToday(){
  const taken=Object.values(S.residentSwap||{});
  const candidates=Object.keys(GUESTS).filter(id=>!taken.includes(id));
  if(!candidates.length) return null;
  const hasVacancy=Object.keys(S.movedOut||{}).some(id=>S.movedOut[id]);
  if(hasVacancy) return candidates[0];
  return dateSeed(todayStr()+'guest')<0.45?candidates[Math.floor(dateSeed(todayStr()+'guest2')*candidates.length)]:null;
}
function refreshGuest(){
  const id=guestToday();
  if(guestState.group){ scene.remove(guestState.group); guestState.group=null; }
  guestState.id=id;
  if(!id) return;
  const g=GUESTS[id];
  guestState.group=makeAnimal2({...g,guestId:id});
  guestState.group.scale.setScalar(1.12);
  guestState.group.position.copy(guestState.pos);
  scene.add(guestState.group);
}
function talkGuest(){
  const g=GUESTS[guestState.id]; if(!g||!guestState.group) return;
  player.angle=Math.atan2(guestState.pos.x-player.pos.x,guestState.pos.z-player.pos.z);
  const vacancy=Object.keys(S.movedOut||{}).find(id=>S.movedOut[id]);
  const friend=(S.guestFriend[g.id]||0)+1;
  S.guestFriend[g.id]=friend; save();
  setExpression(guestState.group.userData,'happy');
  const lines=[`やあ、ぼくは${g.name}。${g.species}だよ。`,pick(g.lines)];
  if(vacancy&&friend>=2){
    lines.push('空き家があるって聞いたよ。ぼく、この村に住んでもいい？');
    showDialogue(g.name,lines,g.pitch,async()=>{
      setExpression(guestState.group.userData,'normal');
      const choice=await choose(['住んでいいよ！','また今度ね']);
      if(choice===0){
        S.residentSwap[vacancy]=g.id;
        delete S.movedOut[vacancy];
        S.friendship[vacancy]=5;
        const v=villagerById(vacancy);
        scene.remove(v.group);
        const model=makeAnimal2({...g,guestId:g.id});
        model.scale.setScalar(1.12);
        model.position.set(v.homePos.x,0,v.homePos.z);
        trimShadowCasters(model);
        scene.add(model);
        Object.assign(v,g,{id:vacancy,guestId:g.id,group:model,pos:model.position,target:null,wait:2});
        interiors['villager_'+vacancy].label=g.name+'の家';
        doors.find(d=>d.kind==='villager'&&d.id===vacancy).label=g.name+'の家';
        save(); AudioSys.jingle();
        toast(`${g.name}が村に引っ越してきた！ 家に遊びに行こう`,4200);
        refreshGuest();
      }
    });
  }else{
    if(vacancy) lines.push('この村、気に入ったなあ。もっと仲良くなりたいな。');
    showDialogue(g.name,lines,g.pitch,()=>setExpression(guestState.group.userData,'normal'));
  }
}
/* 博物館展示の実体化（寄贈した種類が台に並ぶ） */
let museumExhibitGroup=null;
function refreshMuseumExhibits(){
  const room=interiors.museum; if(!room) return;
  if(museumExhibitGroup) room.group.remove(museumExhibitGroup);
  museumExhibitGroup=new THREE.Group();
  // 展示は魚・虫・化石の各列８台。受付から入れ替え可能。
  const ids=Object.keys(S.museum).filter(id=>ITEMS[id]);
  for(const category of ['fish','bug','fossil']){
    const list=ids.filter(id=>ITEMS[id].kind===category);
    const start=((ui.exhibitPage||0)%Math.max(1,Math.ceil(list.length/8)))*8;
    list.slice(start,start+8).forEach((id,i)=>{
      const kind=ITEMS[id].kind;
      const x=-5.6+(i%8)*1.6, z=kind==='fossil'?2.6:kind==='bug'?-0.6:1.2;
      const ped=cyl(stoneMat(0xc9c2b4),0.42,0.75,x,0.38,z);
      museumExhibitGroup.add(ped);
      let obj;
      if(kind==='fish'){
        obj=new THREE.Group();
        const tint=clay([0xf58a2a,0x42a2b2,0xe56862,0x6982c2,0xf6c754][Math.floor(dateSeed(id)*5)]);
        obj.add(ball(tint,0.42,0.2,0.13,0,0,0));
        obj.add(ball(tint,0.2,0.26,0.05,-0.5,0,0));
        obj.add(ball(clay(0x322e35),0.045,0.045,0.04,0.22,0.04,0.12));
      }else if(kind==='bug'){ obj=makeBug(id); obj.scale.setScalar(1.15); }
      else{
        obj=new THREE.Group();
        obj.add(ball(clay(0xf3ead2),0.34,0.26,0.3,0,0,0));
        obj.add(cyl(clay(0xe8dcc2),0.09,0.7,0.3,0.15,0));
      }
      obj.position.set(x,1.05,z);
      museumExhibitGroup.add(obj);
    });
  }
  room.group.add(museumExhibitGroup);
}
refreshMuseumExhibits();
/* キャラの影は体と頭だけに絞り、影マップのドローコールを減らす */
function trimShadowCasters(group){
  const u=group.userData;
  const keep=new Set();
  [u.body,u.head].forEach(part=>{ if(part) part.traverse(o=>keep.add(o)); });
  group.traverse(o=>{ if(o.isMesh&&!keep.has(o)) o.castShadow=false; });
}
trimShadowCasters(player.group);
villagers.forEach(v=>{
  trimShadowCasters(v.group);
  if(S.movedOut[v.id]) v.group.visible=false;
});
refreshGuest();
applySeasonWeather();
updateMailBadge();

/* ---------- インタラクション ---------- */
function plantItem(id){
  if((S.bag[id]||0)<=0||ui.inside) return false;
  const fx=player.pos.x+Math.sin(player.angle)*1.1;
  const fz=player.pos.z+Math.cos(player.angle)*1.1;
  if(ISLAND_ON||(Math.abs(fx-farm.x)<3.5&&Math.abs(fz)<2.5)||isWater(fx,fz)){ toast('そこには植えられないよ'); return false; }
  addItem(id,-1);
  if(id==='seed'){
    S.flowers.push({x:+fx.toFixed(1),z:+fz.toFixed(1),c:randi(0,FLOWER_COLORS.length-1),watered:todayStr()});
    refreshFlowers(); save();
    AudioSys.pop(); toast('はなのたねを植えた！水をやると交配するかも');
  }else{
    const pt={x:+fx.toFixed(1),z:+fz.toFixed(1),day:todayStr()};
    S.plantedTrees.push(pt); spawnPlantedTree(pt); save();
    AudioSys.pop(); toast('きのなえを植えた！明日には大きくなるよ');
  }
  return true;
}
function waterFlower(f){
  swingTool('watering',()=>{
    AudioSys.waterPour();
    f.watered=todayStr(); refreshFlowers(); save();
    toast(`${FLOWER_NAMES[f.c]}の花に水をやった。明日、交配するかも`);
  });
}
function chopTree(tree){
  player.angle=Math.atan2(tree.x-player.pos.x,tree.z-player.pos.z);
  swingTool('axe',()=>{
    AudioSys.chop(); tree.shakeT=0.6; tree.hits=(tree.hits||0)+1;
    if(tree.fruitTree&&tree.fruitTree.hasFruit) shakeTree(tree.fruitTree);
    if(tree.choppable&&tree.hits>=3&&!tree.felled){
      tree.felled=true;
      tree.group.visible=false;
      const stump=new THREE.Group();
      stump.position.set(tree.x,groundY(tree.x,tree.z),tree.z);
      stump.add(cyl(barkMat(),0.52,0.55,0,0.28,0));
      stump.add(cyl(woodMat(0xe8d0a8),0.46,0.08,0,0.58,0));
      scene.add(stump); tree.stump=stump;
      S.chopped.push(allTrees.indexOf(tree)); S.choppedDay=todayStr(); save();
      for(let i=0;i<3;i++)
        addPickup(tree.x+rand(-1.4,1.4),tree.z+rand(0.7,1.7),'wood',g=>{
          const log=cyl(woodMat(0xa9743f),0.17,0.95,0,0.18,0);
          log.rotation.z=Math.PI/2; log.rotation.y=rand(TAU); g.add(log);
        });
      AudioSys.thud();
      toast('木を切り倒した！枝が落ちたよ。明日また生えるよ');
    }else{
      addPickup(tree.x+rand(-1.2,1.2),tree.z+rand(0.8,1.6),'wood',g=>{
        const log=cyl(woodMat(0xa9743f),0.17,0.95,0,0.18,0);
        log.rotation.z=Math.PI/2; log.rotation.y=rand(TAU); g.add(log);
      });
      toast(tree.choppable?`コーン！あと${3-tree.hits}回で切れそう`:'枝が落ちた！');
    }
  });
}
function shootBalloon(){
  player.angle=Math.atan2(balloon.pos.x-player.pos.x,balloon.pos.z-player.pos.z);
  swingTool('slingshot',()=>{
    AudioSys.shoot();
    const d=Math.hypot(balloon.pos.x-player.pos.x,balloon.pos.z-player.pos.z);
    if(balloon.active&&!balloon.falling&&d<11){
      balloon.falling=true; balloon.vy=0;
      setTimeout(()=>AudioSys.balloonPop(),180);
      toast('当たった！');
    }else toast('届かない…風船の下に近づいて');
  });
}
let currentAction=null; // {icon,label,run}
function nearest(list,maxD,fn){
  let best=null,bd=maxD;
  list.forEach(it=>{ const p=fn(it), d=Math.hypot(player.pos.x-p.x,player.pos.z-p.z);
    if(d<bd){ bd=d; best=it; } });
  return best;
}
function toolGate(toolId,action){
  if(S.tool===toolId) return action;
  if(S.tools[toolId]) return {icon:TOOLS[toolId].icon,label:'持ち替える',
    run:()=>equipTool(toolId)};
  return {icon:TOOLS[toolId].icon,label:'道具がいる',
    run:()=>toast(`${TOOLS[toolId].name}が必要だよ。うみかぜ商店で買えるよ`)};
}
function detectAction(){
  if(ui.mode!=='play') return null;
  if(!ui.inside){
    const star=nearest(stops.filter(s=>!S.harvest.stamps[s.id]&&s.island===ISLAND_ON),2.15,s=>s);
    if(star) return {icon:'star',label:'ともす',run:()=>lightStar(star)};
    if(nearFarm())
      return {icon:'seed',label:'畑の世話',run:()=>{ book.target=null; showJournal('farm'); }};
  }
  if(ISLAND_ON){
    if(Math.hypot(player.pos.x-ISLAND.x,player.pos.z-(ISLAND.z+13))<3.2)
      return {icon:'boat',label:'船で帰る',run:()=>travelIsland(false)};
    if(Math.hypot(player.pos.x-(ISLAND.x+2.8),player.pos.z-(ISLAND.z+7.5))<3)
      return {icon:'pin',label:'大会・交換',run:()=>openPanel('island')};
    const fruit=nearest(pickups.filter(p=>!p.taken&&p.islandFruit),2.1,p=>p);
    if(fruit) return {icon:'hand',label:'ひろう',run:()=>pickUp(fruit)};
    const pk=nearest(pickups.filter(p=>!p.taken&&p.islandDig),1.9,p=>p);
    if(pk&&(S.tool==='shovel'||contest.kind==='dig'&&contest.active)) return toolGate('shovel',{icon:'shovel',label:'ほる',run:()=>digFossil(pk)});
    const bug=nearest(bugs.filter(b=>!b.caught),3.4,b=>b.pos);
    if(bug&&S.tool==='net') return toolGate('net',{icon:'net',label:'むしとり',run:()=>catchBug(bug)});
    const tree=nearest(fruitTrees.filter(t=>t.hasFruit&&t.island),2.6,t=>t);
    if(tree) return {icon:'fruit',label:'ゆらす',run:()=>shakeTree(tree)};
    if(pk) return toolGate('shovel',{icon:'shovel',label:'ほる',run:()=>digFossil(pk)});
    if(bug&&S.tool!=='rod') return toolGate('net',{icon:'net',label:'むしとり',run:()=>catchBug(bug)});
    const water=nearWater(player.pos.x,player.pos.z);
    if(water) return toolGate('rod',{icon:'fish',label:'つる',run:()=>startFishing(water)});
    return {icon:'hand',label:'しらべる',run:()=>{ AudioSys.pop();
      toast(pick(['南国の風が気持ちいい','ヤシの木が揺れている','波の音が心地いい'])); }};
  }
  if(ui.inside){
    const room=currentRoom();
    if(player.pos.z>room.d/2-0.9) return {icon:'door',label:'そとへ',run:exitInterior};
    if(ui.inside==='home'){
      const bed=S.placed.find(f=>f.id==='bed'&&Math.hypot(player.pos.x-f.x,player.pos.z-f.z)<2.2);
      if(bed) return {icon:'bed',label:'ねる',run:sleepAtHome};
      return {icon:'sofa',label:'もようがえ',run:()=>openPanel('decorate')};
    }
    if(ui.inside==='shop'&&player.pos.z<2.2)
      return {icon:'talk',label:'ポポとはなす',run:shopCounter};
    if(ui.inside==='townhall'&&player.pos.z<1.6)
      return {icon:'talk',label:'モカとはなす',run:talkTownhall};
    if(ui.inside==='museum'&&player.pos.x>3.4&&player.pos.z>0&&player.pos.z<3.6)
      return {icon:'museum',label:'きぞうする',run:()=>openPanel('museum')};
    if(ui.inside.startsWith('villager_')){
      const v=villagers.find(x=>x.id===ui.inside.slice(9));
      if(v&&v.group.visible&&dist2d(player.pos,v.pos)<3)
        return {icon:'talk',label:'はなす',run:()=>talkTo(v,true)};
      return {icon:'hand',label:'へやを見る',run:()=>{
        AudioSys.pop();
        toast(v?`${v.name}の部屋だ。${pick(['いい匂いがする','家具の置き方が素敵だ','のんびりした空気だ'])}`:'誰かの部屋だ');
      }};
    }
    return {icon:'hand',label:'しらべる',run:()=>{ AudioSys.pop(); toast(room.label+'の中だ'); }};
  }
  const v=nearest(villagers.filter(x=>x.group.visible&&!S.movedOut[x.id]),2.6,v=>v.pos);
  if(v) return {icon:'talk',label:'はなす',run:()=>talkTo(v)};
  if(guestState.group&&guestState.group.visible&&
     Math.hypot(player.pos.x-guestState.pos.x,player.pos.z-guestState.pos.z)<2.8)
    return {icon:'talk',label:'はなす',run:talkGuest};
  const fallen=nearest(pickups.filter(p=>p.sceneLevel&&!p.taken),1.9,p=>p);
  if(fallen) return {icon:'hand',label:'ひろう',run:()=>pickUp(fallen)};
  if(Math.hypot(player.pos.x,player.pos.z-2)<4.05&&player.pos.z>2.5)
    return {icon:'star',label:'絵合わせ',run:()=>openPanel('pairs')};
  const benchSpots=[[-3.6,4.6],[3.6,4.6],[-2.2,14.8],[2.2,-14.6],[-29.5,1.5],[29.5,1.5]];
  const bench=benchSpots.find(([x,z])=>Math.hypot(player.pos.x-x,player.pos.z-z)<1.7);
  if(bench) return {icon:'chair',label:'すわる',run:()=>{ doEmote('sit'); toast('ベンチでひとやすみ'); }};
  const door=nearest(doors,2.6,d=>d);
  if(door) return {icon:door.kind==='shop'?'leaf':door.kind==='board'?'pin':door.kind==='museum'?'museum':
      door.kind==='mailbox'?'mail':door.kind==='boat'?'boat':'door',
    label:door.kind==='shop'?'おみせに入る':door.kind==='board'?'よむ':
      door.kind==='townhall'?'役場に入る':door.kind==='station'?'えき':
      door.kind==='museum'?'博物館に入る':door.kind==='mailbox'?'てがみ':
      door.kind==='boat'?'島へ行く':'入る',
    run:()=>useDoor(door)};
  const chosenWater=S.tool==='rod'&&nearWater(player.pos.x,player.pos.z);
  if(chosenWater) return {icon:'fish',label:'つる',run:()=>startFishing(chosenWater)};
  const pk=nearest(pickups.filter(p=>!p.taken),1.9,p=>p);
  if(pk){
    if(pk.dig) return toolGate('shovel',{icon:'shovel',label:'ほる',run:()=>digFossil(pk)});
    return {icon:'hand',label:'ひろう',run:()=>pickUp(pk)};
  }
  if(balloon.active&&!balloon.falling&&
     Math.hypot(balloon.pos.x-player.pos.x,balloon.pos.z-player.pos.z)<11)
    return toolGate('slingshot',{icon:'slingshot',label:'落とす',run:shootBalloon});
  const bug=nearest(bugs.filter(b=>!b.caught),3.4,b=>b.pos);
  if(bug) return toolGate('net',{icon:'net',label:'むしとり',run:()=>catchBug(bug)});
  const anyTree=nearest(allTrees.filter(t=>!t.felled),2.4,t=>t);
  if(anyTree&&S.tool==='axe')
    return {icon:'axe',label:'木を切る',run:()=>chopTree(anyTree)};
  const flower=nearest(S.flowers,1.9,f=>f);
  if(flower&&S.tool==='watering')
    return {icon:'watering',label:'水をやる',run:()=>waterFlower(flower)};
  if(flower&&S.tool==='shovel')
    return {icon:'shovel',label:'花を植え替える',run:()=>{
      swingTool('shovel',()=>{
        AudioSys.dig();
        S.flowers.splice(S.flowers.indexOf(flower),1);
        refreshFlowers(); addItem('seed'); save();
        toast('花を掘り上げて、たねとして持ち帰った');
      });
    }};
  const tree=nearest(fruitTrees.filter(t=>t.hasFruit),2.3,t=>t);
  if(tree) return {icon:'fruit',label:'ゆらす',run:()=>shakeTree(tree)};
  const water=nearWater(player.pos.x,player.pos.z);
  if(water) return toolGate('rod',{icon:'fish',label:'つる',run:()=>startFishing(water)});
  if(flower) return {icon:'flower',label:'花を見る',run:()=>{
    AudioSys.pop();
    toast(`${FLOWER_NAMES[flower.c]}の花だ。${flower.watered===todayStr()?'水をやったばかりで元気だ':'ジョウロで水をやると交配するかも'}`);
  }};
  return {icon:'hand',label:'しらべる',run:()=>{
    AudioSys.pop();
    const h=gameHour();
    toast(pick(h>=18.5||h<5?['星がきれいだなあ','夜風が気持ちいい','どこかで虫の声がする']
      :['いい天気だなあ','海の匂いがする','村は今日ものんびりだ']));
  }};
}
function talkTo(v,indoor=false){
  player.angle=Math.atan2(v.pos.x-player.pos.x,v.pos.z-player.pos.z);
  v.angle=Math.atan2(player.pos.x-v.pos.x,player.pos.z-v.pos.z);
  v.wait=Math.max(v.wait,3.5); v.target=null;
  const h=gameHour(), night=h>=19||h<5.5;
  const f=S.friendship[v.id]||0;
  const today=todayStr();
  let lines=[];
  const d=new Date();
  const isBirthday=BIRTHDAYS[v.id]===`${d.getMonth()+1}-${d.getDate()}`;
  // おつかい完了が最優先（済んだらすぐ撤収できる: 桜井原則）
  const questDone=completeQuestIfPossible(v);
  if(questDone){
    lines.push(...questDone);
  }else{
    if(indoor) lines.push(pick([
      `あ、${playerName()}。家に来てくれたんだ。ゆっくりしてって。`,
      '部屋、見てってよ。模様替えしたばかりなんだ。',
      'お茶でも淹れようか。座って座って。',
    ]));
    if(isBirthday) lines.push('今日はぼくの誕生日なんだ！覚えててくれた？');
    if(S.greetedDay[v.id]!==today){
      S.greetedDay[v.id]=today;
      if(S.playerName) lines.push(pick([
        `やあ、${playerName()}村長！`,`${playerName()}、こんにちは！`,
        `あ、${playerName()}だ。${villageName()}は今日もいい感じだよ。`]));
      const wth=weatherOf();
      if(wth==='rain') lines.push(pick(['雨の日は魚がよく釣れるらしいよ。','かたつむり、見た？雨の日は多いんだ。']));
      else if(wth==='snow') lines.push('雪だねえ。足跡つけるの、楽しいよね。');
      else if(seasonOf()==='spring') lines.push('桜がきれいだね。花びらが舞ってるよ。');
      else if(seasonOf()==='autumn') lines.push('紅葉がきれいだね。さんまの季節だよ。');
      lines.push(night?pick(v.night):pick(v.lines));
      if(S.harvest.chapter===chapters.length) lines.push('広場の星、夜になるとほんとうにきれい。あの灯り、ずっと残そうね。');
      else if(S.harvest.chapter>=1) lines.push(`${recipes[favorites[v.guestId||v.id]].name}の香りがすると、ついお腹が鳴るんだ。`);
      if(f>=15) lines.push('あなたとは、もう家族みたいだね。');
      else if(f>=6) lines.push('いつも話しかけてくれて、ありがとうね。');
    }else{
      lines.push(pick(night?v.night:v.lines));
      if(f>=10) lines.push(pick(['ねえ、今度島に行ってみない？','手紙、書いてくれたらうれしいな。','公共事業、進んでる？楽しみだね。']));
    }
    // おつかい依頼 or プレゼント
    const quest=maybeOfferQuest(v);
    if(quest) lines.push(`お願いがあるんだ。${questText(quest)}くれない？お礼は${quest.reward}コインだよ。`);
    else if(S.quests[v.id]) lines.push(`この前のお願い、覚えてる？ ${questText(S.quests[v.id])}ね。`);
  }
  let gift=null;
  if(!questDone&&Math.random()<(f>=10?0.3:0.18)){
    gift=pick(['fruit_mikan','fruit_ringo','fruit_momo','flower','shell']);
    lines.push(`そうだ、これあげる。${ITEMS[gift].name}だよ。`);
  }
  // 引っ越し相談（仲良し度が低い住民が月1回ほど）
  const considerMove=!questDone&&f<3&&dateSeed(today+v.id+'move')<0.06&&!S.movedOut[v.id];
  S.friendship[v.id]=(S.friendship[v.id]||0)+1; save();
  setExpression(v.group.userData,considerMove?'sad':'happy');
  setExpression(player.group.userData,'happy');
  if(considerMove) lines.push('実は…引っ越しを考えてるんだ。新しい村も見てみたいなって。');
  showDialogue(v.name,lines,v.pitch,async()=>{
    setExpression(player.group.userData,'normal');
    if(gift){ addItem(gift); AudioSys.jingle(); getCard(gift,v.name+'からのプレゼント'); }
    if(considerMove){
      const choice=await choose(['行かないでほしい','見送るよ']);
      if(choice===0){
        S.friendship[v.id]+=5; save();
        setExpression(v.group.userData,'happy');
        showDialogue(v.name,['…わかった。もう少し、この村にいるよ。ありがとう。'],v.pitch,
          ()=>setExpression(v.group.userData,'normal'));
      }else{
        S.movedOut[v.id]=today;
        for(const q of Object.values(S.quests)) if(q.to===v.id||q.from===v.id) delete S.quests[q.from];
        save();
        v.group.visible=false;
        toast(`${v.name}は引っ越していった。キャンプに新しい来客が来るかも`,4200);
        refreshGuest();
      }
    }else setExpression(v.group.userData,'normal');
    checkAchievements();
  });
}
function useDoor(door){
  AudioSys.door();
  if(door.kind==='home') enterHouse();
  else if(door.kind==='shop'){
    const h=gameHour();
    const openH=S.ordinance==='early'?6:7, closeH=S.ordinance==='night'?24:22;
    if(h>=closeH||h<openH){ showDialogue('うみかぜ商店',[`ごめんね、今は閉まってるんだ。朝${openH}時から夜${closeH===24?12:closeH}時まで開いてるよ。`],560); }
    else enterInterior('shop');
  }
  else if(door.kind==='mailbox'){ deliverLetters(); openPanel('mail'); }
  else if(door.kind==='boat'){ travelIsland(true); }
  else if(door.kind==='museum'){ enterInterior('museum'); }
  else if(door.kind==='station'){
    showDialogue(villageName()+'駅',[
      `${villageName()}駅だ。電車は、のんびり走っているらしい。`,
      'また旅に出たくなったら、ここから出発できるよ。',
    ],600);
  }
  else if(door.kind==='townhall'){ enterInterior('townhall'); }
  else if(door.kind==='board'){ openPanel('board'); }
  else if(door.kind==='villager'){ enterInterior('villager_'+door.id); }
}
function shopCounter(){
  showDialogue('ポポ',[
    `いらっしゃい、${playerName()}村長！うみかぜ商店へようこそ。`,
    '道具も家具も種も置いてるよ。持ち物は買い取るからね。',
  ],shopkeeper.pitch,()=>openPanel('shop'));
}
async function sleepAtHome(){
  setExpression(player.group.userData,'sleepy');
  await fadeTo(true);
  save();
  const arrived=deliverLetters();
  await waitMs(500);
  await fadeTo(false);
  setExpression(player.group.userData,'happy');
  toast(arrived?'よく寝た！手紙が届いているみたい':'よく寝た！すっきりした',3200);
  setTimeout(()=>setExpression(player.group.userData,'normal'),2000);
}
function talkTownhall(){
  showDialogue('モカ',[
    `${playerName()}村長、こんにちは！${villageName()}は${SEASON_LABEL[seasonOf()]}・${WEATHER_LABEL[weatherOf()]}です。`,
    '増築・ローンの相談ですか？それとも貯金・条例・公共事業ですか？',
  ],secretary.pitch,async()=>{
    const choice=await choose(['増築・ローン','貯金・条例・公共事業','やめておく']);
    if(choice===0) townhallCounter();
    else if(choice===1) openPanel('townhall');
  });
}
function townhallCounter(){
  const level=S.houseLevel||0;
  if(S.loan>0){
    if(S.money>=S.loan){
      const pay=S.loan;
      S.money-=pay; S.loan=0; S.houseLevel=Math.max(level,1);
      homeGroup.scale.setScalar(1+S.houseLevel*0.09); placeTent(-1); applyHomeSize();
      updateMoney(); save(); AudioSys.coin();
      showDialogue('モカ',[
        `${playerName()}村長、家の頭金ですね。${pay.toLocaleString()}コイン、たしかに受け取りました！`,
        'テントから家への建て替えが完了しました。おめでとうございます！',
        `次は増築もできますよ。費用は ${HOME_COSTS[1].toLocaleString()}コインです。`,
      ],secretary.pitch);
    }else{
      showDialogue('モカ',[
        `${playerName()}村長、こんにちは。家の頭金は ${S.loan.toLocaleString()}コインの一括払いです。`,
        `今のお持ちは ${S.money.toLocaleString()}コインですね。釣りや虫とり、道具を使った収集で稼いでください。`,
      ],secretary.pitch);
    }
    return;
  }
  if(level<3){
    const cost=HOME_COSTS[level+1]||HOME_COSTS[3];
    if(S.money>=cost){
      S.money-=cost; S.houseLevel=level+1;
      homeGroup.scale.setScalar(1+S.houseLevel*0.09); placeTent(-1); applyHomeSize();
      updateMoney(); save(); AudioSys.coin(); AudioSys.jingle();
      showDialogue('モカ',[
        `増築の手続きですね。${cost.toLocaleString()}コイン、受け取りました！`,
        `お家が広くなりましたよ（増築 ${S.houseLevel} 段階目）。家具をたくさん置けますね。`,
      ],secretary.pitch);
    }else{
      showDialogue('モカ',[
        `${playerName()}村長、こんにちは！${villageName()}は今日も平和です。`,
        `次の増築は ${cost.toLocaleString()}コインです。今のお持ちは ${S.money.toLocaleString()}コインですね。`,
        '博物館への寄贈や、風船プレゼントも村の楽しみですよ。',
      ],secretary.pitch);
    }
    return;
  }
  showDialogue('モカ',[
    `${playerName()}村長、こんにちは！お家は最大まで増築済みです。`,
    '何かあったら、いつでも役場に来てくださいね。',
  ],secretary.pitch);
}
function villagerAtHome(v){
  const h=gameHour();
  if(h>=(S.ordinance==='night'?24:21)||h<(S.ordinance==='early'?4.5:S.ordinance==='night'?7:6.5)) return true;
  if(v.personality==='nonbiri') return h>=13&&h<16;
  if(v.personality==='ottori') return h>=15&&h<18;
  if(v.personality==='kimagure') return h>=10&&h<12;
  return false;
}
function enterInterior(id){
  ui.inside=id;
  worldGroup.visible=false;
  bugs.forEach(b=>b.group.visible=false);
  pets.forEach(p=>p.group.visible=false);
  villagers.forEach(v=>v.group.visible=false);
  secretary.group.visible=false; shopkeeper.group.visible=false;
  interior.visible=(id==='home');
  Object.entries(interiors).forEach(([k,r])=>r.group.visible=(k===id));
  const room=currentRoom();
  player.pos.set(0,0,room.d/2-1.1); player.angle=Math.PI; player.target=null;
  sun.castShadow=false;
  camPos.set(0,7.6,room.d/2+7.8);
  // 室内NPC
  if(id.startsWith('villager_')){
    const v=villagers.find(x=>x.id===id.slice(9));
    if(v&&!S.movedOut[v.id]&&villagerAtHome(v)){
      v.group.visible=true;
      v.pos.set(rand(-1.5,1.5),0,-1.2); v.angle=0; v.target=null; v.wait=9999;
      v.group.position.copy(v.pos); v.group.rotation.y=0;
      toast(`${v.name}が家にいた！話しかけてみよう`);
    }else if(v){
      toast(`${v.name}は外出中みたい。部屋を見せてもらおう`);
    }
  }
  if(id==='shop'){
    shopkeeper.group.visible=true;
    shopkeeper.group.position.set(0,0,-1.1); shopkeeper.group.rotation.y=0;
  }
  if(id==='townhall'){
    secretary.group.visible=true;
    secretary.group.position.set(0,0,-2.2); secretary.group.rotation.y=0;
  }
  $('#placeChip').innerHTML=iconSvg(id==='museum'?'museum':'home')+' '+room.label;
  $('#placeChip').classList.remove('hidden');
  if(id==='home') toast('おかえり！右下ボタンで模様替えできるよ');
  else if(id==='museum') toast('博物館だ。右の受付で寄贈できるよ');
  else if(id==='shop') toast('いらっしゃい！カウンターでポポに話しかけてね');
}
function enterHouse(){ enterInterior('home'); }
function exitInterior(){
  const id=ui.inside, room=currentRoom();
  ui.inside=false;
  interior.visible=false;
  Object.values(interiors).forEach(r=>r.group.visible=false);
  worldGroup.visible=!ISLAND_ON;
  bugs.forEach(b=>b.group.visible=!b.caught);
  pets.forEach(p=>p.group.visible=!ISLAND_ON);
  villagers.forEach(v=>{
    v.group.visible=!ISLAND_ON&&!S.movedOut[v.id];
    if(id==='villager_'+v.id){ v.pos.set(v.homePos.x,0,v.homePos.z); v.wait=rand(1,3); v.target=null; }
  });
  secretary.group.visible=true;
  secretary.group.position.set(-15.6,0,-9.2); secretary.group.rotation.y=0.4;
  shopkeeper.group.visible=false;
  const exit=id==='home'?{x:-6.5,z:11.2}:(interiors[id]?interiors[id].exit:{x:0,z:10});
  S.pos=[exit.x,exit.z]; save();
  player.pos.set(exit.x,0,exit.z); player.angle=0; player.target=null;
  sun.castShadow=true;
  camPos.set(exit.x,12.3,exit.z+13.4);
  $('#placeChip').classList.add('hidden');
  AudioSys.door();
}
function exitHouse(){ exitInterior(); }
function pickUp(pk){
  if(pk.taken) return;
  pk.taken=true; pk.group.visible=false;
  if(pk.sceneLevel){ pk.group.removeFromParent(); pickups.splice(pickups.indexOf(pk),1); }
  if(pk.gift){
    AudioSys.jingle();
    if(Math.random()<0.55){
      const fid=pick(Object.keys(FURNITURE).filter(id=>!prizes[id]));
      S.furniture[fid]=(S.furniture[fid]||0)+1; save();
      getCard(fid,'風船プレゼント！家に置けるよ');
    }else{
      const amount=pick([500,1000,1500,3000]);
      S.money+=amount; updateMoney(); save();
      toast(`風船プレゼント！${amount.toLocaleString()}コイン入っていた！`,3400);
    }
    return;
  }
  addItem(pk.item); AudioSys.pop(); AudioSys.jingle();
  getCard(pk.item,`${ITEMS[pk.item].price} コインで売れる`);
}
function digFossil(pk){
  swingTool('shovel',()=>{
    AudioSys.dig();
    pk.taken=true; pk.group.visible=false;
    if(pk.islandDig){
      const item=pick(['moneybag','fruit_mango','fruit_pine','island_coin','island_coin']);
      if(item==='island_coin'){ S.islandCoins++; save(); toast('なんごくコインを掘り当てた！'); }
      else { addItem(item); getCard(item,'島の宝物！'); }
      AudioSys.jingle(); contestCount('dig');
      setTimeout(()=>{ pk.taken=false; pk.group.visible=true; },60000);
    }else if(pk.buried){
      S.buriedDug.push(pk.buriedIndex); S.buriedDay=todayStr(); save();
      const item=pick(['moneybag','moneybag','seed','sapling',pick(FOSSIL_KINDS)]);
      if(ITEMS[item].kind==='fossil'){
        S.dex[item]=true; S.dexCount[item]=(S.dexCount[item]||0)+1; addStat('fossil');
      }
      addItem(item); AudioSys.jingle();
      getCard(item,item==='moneybag'?'埋まっていたお宝！お店で売れる':'掘り当てた！');
    }else{
      S.fossilDug.push(pk.fossilIndex); S.fossilDay=todayStr(); save();
      const missing=FOSSIL_KINDS.filter(id=>!S.dex[id]);
      const fid=pick(missing.length&&Math.random()<0.55?missing:FOSSIL_KINDS);
      addItem(fid); S.dex[fid]=true; S.dexCount[fid]=(S.dexCount[fid]||0)+1; save();
      addStat('fossil'); contestCount('dig');
      AudioSys.jingle();
      getCard(fid,'博物館に寄贈したり、お店で売ったりできる');
    }
  });
}
const fallingFruits=[];
function shakeTree(tree){
  if(!tree.hasFruit) return;
  AudioSys.shakeTree(); tree.shakeT=0.7;
  tree.hasFruit=false;
  tree.buds=tree.fruits.map(f=>f.clone());
  tree.fruits.forEach((f,i)=>{
    const wp=new THREE.Vector3(); f.getWorldPosition(wp);
    scene.attach(f);
    f.position.copy(wp);
    fallingFruits.push({mesh:f,vy:0,item:tree.item,islandFruit:!!tree.island,
      tx:tree.x+rand(-1.3,1.3),tz:tree.z+rand(0.8,1.8),delay:i*0.14});
  });
  tree.fruits=[];
  S.fruitDay=todayStr(); save();
}
function catchBug(bug){
  player.angle=Math.atan2(bug.pos.x-player.pos.x,bug.pos.z-player.pos.z);
  swingTool('net',null);
  const d=dist2d(player.pos,bug.pos);
  const chance=clamp(1.15-d*0.22+(mealIs('hush')?0.25:0),0.25,0.98);
  if(Math.random()<chance){
    bug.caught=true; bug.group.visible=false;
    addItem(bug.kind);
    const isNew=!S.dex[bug.kind]; S.dex[bug.kind]=true;
    S.dexCount[bug.kind]=(S.dexCount[bug.kind]||0)+1; save();
    addStat('bug'); contestCount('bug');
    AudioSys.jingle();
    getCard(bug.kind,isNew?'ずかんに登録した！':`${ITEMS[bug.kind].price} コインで売れる`);
    setTimeout(()=>{ // 新しい虫が湧く
      const idx=bugs.indexOf(bug); if(idx>=0){ scene.remove(bug.group); bugs.splice(idx,1); spawnOneBug(); }
    },4000);
  }else{
    toast('あっ、逃げちゃった…');
    bug.center.x+=rand(-4,4); bug.center.z+=rand(-4,4);
    constrainBug(bug.center);
  }
}

/* 釣り */
const shadowFishMat=new THREE.MeshStandardMaterial({color:0x2a4a5e,transparent:true,opacity:0.55,roughness:1});
const fishing={state:'idle',bobber:null,line:null,fishShadow:null,timer:0,biteAt:0,water:null};
function startFishing(water){
  if(!water) return;
  ui.mode='fishing'; fishing.state='cast'; fishing.water=water; fishing.timer=0;
  setTool('rod');
  player.angle=Math.atan2(water.x-player.pos.x,water.z-player.pos.z);
  player.target=null;
  const bob=new THREE.Group();
  bob.add(ball(clay(0xffffff),0.13,0.13,0.13,0,0,0));
  bob.add(ball(clay(0xe56b6f),0.13,0.08,0.13,0,0.07,0));
  bob.position.set(player.pos.x,1.6,player.pos.z);
  scene.add(bob); fishing.bobber=bob;
  const shadow=ball(shadowFishMat,
    0.5,0.08,0.22,water.x+rand(-3,3),0.1,water.z+rand(-1,1));
  shadow.castShadow=false; scene.add(shadow); fishing.fishShadow=shadow;
  fishing.from=player.pos.clone();
  fishing.to=new THREE.Vector3(water.x+Math.sin(player.angle)*1.2,0.12,water.z+Math.cos(player.angle)*1.2);
  if(!isWater(fishing.to.x,fishing.to.z)) fishing.to.set(water.x,0.12,water.z);
  if(!isWater(shadow.position.x,shadow.position.z)) shadow.position.copy(fishing.to);
  fishing.species=pickFish();
  const size=ITEMS[fishing.species].price>=900?1.5:ITEMS[fishing.species].price>=320?1.12:0.8;
  shadow.scale.multiplyScalar(size);
  AudioSys.swing();
  $('#hintBar').textContent='うきを見ててね…';
  $('#hintBar').classList.remove('hidden');
  $('#actionLabel').textContent='あげる'; $('#actionIcon').dataset.icon='fish'; $('#actionIcon').innerHTML=iconSvg('fish');
}
function endFishing(msg){
  $('#btnAction').classList.remove('bite');
  if(fishing.bobber) scene.remove(fishing.bobber);
  if(fishing.fishShadow) scene.remove(fishing.fishShadow);
  fishing.bobber=fishing.fishShadow=null; fishing.state='idle';
  setTool(S.tool); ui.mode='play';
  $('#hintBar').classList.add('hidden');
  if(msg) toast(msg);
}
function fishingPlace(){
  if(ISLAND_ON) return 'island';
  if(player.pos.z>13||onPier(player.pos.x,player.pos.z)) return 'sea';
  if(Math.hypot(player.pos.x+17,player.pos.z-10)<7||Math.hypot(player.pos.x+34,player.pos.z-6)<7.5) return 'pond';
  return 'river';
}
function pickFish(){
  const place=fishingPlace();
  let pool=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='fish'&&
    (SPECIES[id].place===place||(place==='island'&&SPECIES[id].place==='sea')||
     (place==='pond'&&SPECIES[id].place==='river'&&Math.random()<0.4)));
  if(place==='island') pool=pool.concat(['fish_maguro','fish_tai','fish_ei','fish_tako']);
  return pickSpecies(pool);
}
function fishingAction(){
  if(fishing.state==='bite'){
    const id=fishing.species;
    addItem(id);
    const isNew=!S.dex[id]; S.dex[id]=true;
    S.dexCount[id]=(S.dexCount[id]||0)+1; save();
    addStat('fish'); contestCount('fish');
    splashAt(fishing.to); AudioSys.jingle();
    endFishing();
    getCard(id,isNew?'ずかんに登録した！':`${ITEMS[id].price} コインで売れる`);
  }else if(fishing.state==='wait'||fishing.state==='approach'){
    endFishing('あげちゃった。もう一回投げてみよう');
  }
}
function updateFishing(dt,t){
  if(fishing.state==='idle'||!fishing.bobber) return;
  fishing.timer+=dt;
  const bob=fishing.bobber, sh=fishing.fishShadow;
  if(fishing.state==='cast'){
    const k=clamp(fishing.timer/0.65,0,1);
    bob.position.lerpVectors(fishing.from.clone().setY(1.6),fishing.to,k);
    bob.position.y+=Math.sin(k*Math.PI)*1.5;
    if(k>=1){ fishing.state='wait'; fishing.timer=0;
      fishing.biteAt=rand(2.2,5.5)*(mealIs('tide')?0.65:1)*(weatherOf()==='rain'?0.62:weatherOf()==='snow'?1.35:1);
      splashAt(bob.position); }
  }else if(fishing.state==='wait'||fishing.state==='approach'||fishing.state==='bite'){
    bob.position.y=fishing.to.y+Math.sin(t*2.6)*0.05;
    // 接近が始まるまでは影を水中で待機させる。
    if(fishing.timer>fishing.biteAt-1.6 && fishing.state==='wait') fishing.state='approach';
    if(fishing.state==='approach'){
      sh.position.x=lerp(sh.position.x,bob.position.x,dt*1.4);
      sh.position.z=lerp(sh.position.z,bob.position.z,dt*1.4);
      sh.rotation.y=Math.atan2(bob.position.x-sh.position.x,bob.position.z-sh.position.z);
      if(fishing.timer>=fishing.biteAt){
        fishing.state='bite'; fishing.timer=0;
        AudioSys.bite(); splashAt(bob.position);
        $('#btnAction').classList.add('bite');
        $('#hintBar').textContent='❗ いまだ！ボタンを押して！';
        bob.position.y-=0.16;
      }
    }
    if(fishing.state==='bite'){
      bob.position.y=fishing.to.y-0.14+Math.sin(t*22)*0.05;
      if(fishing.timer>0.85) endFishing('逃げられちゃった…次こそ！');
    }
    if(fishing.state==='wait'&&fishing.timer>14) endFishing('今日は釣れないみたい…');
  }
}
$('#btnAction').addEventListener('pointerdown',e=>{
  e.preventDefault(); e.stopPropagation();
  AudioSys.init();
  if(ui.mode==='decorate'){ ui.decorateSel=null; ui.mode='play'; return; }
  if(ui.mode==='dialogue'){ advanceDialogue(); return; }
  if(ui.mode==='fishing'){ fishingAction(); return; }
  if(ui.mode==='play'&&toolAnim.hitDone) detectAction()?.run();
});

/* ---------- 入力: フローティングスティック＋タップ移動 ---------- */
const input={stickId:null,baseX:0,baseY:0,dx:0,dy:0,downAt:0,downX:0,downY:0,stickShown:false,keys:{}};
const raycaster=new THREE.Raycaster();
function screenToGround(cx,cy){
  const ndc=new THREE.Vector2((cx/innerWidth)*2-1,-(cy/innerHeight)*2+1);
  raycaster.setFromCamera(ndc,camera);
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-player.pos.y);
  const out=new THREE.Vector3();
  return raycaster.ray.intersectPlane(plane,out)?out:null;
}
canvas.addEventListener('pointerdown',e=>{
  AudioSys.init();
  if(!ui.started) return;
  if(ui.mode==='dialogue'){ advanceDialogue(); return; }
  if(ui.mode==='fishing'){ fishingAction(); return; }
  if(ui.mode==='decorate'){ decorateTap(e.clientX,e.clientY); return; }
  if(ui.mode!=='play') return;
  input.stickId=e.pointerId; input.baseX=input.downX=e.clientX; input.baseY=input.downY=e.clientY;
  input.dx=input.dy=0; input.downAt=performance.now(); input.stickShown=false;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==input.stickId) return;
  const dx=e.clientX-input.baseX, dy=e.clientY-input.baseY;
  const d=Math.hypot(dx,dy);
  if(!input.stickShown && d>14){
    input.stickShown=true;
    const base=$('#stickBase');
    base.style.left=input.baseX+'px'; base.style.top=input.baseY+'px';
    base.classList.remove('hidden');
    player.target=null;
  }
  if(input.stickShown){
    const max=52, k=d>max?max/d:1;
    const knob=$('#stickKnob');
    knob.style.transform=`translate(calc(-50% + ${dx*k}px), calc(-50% + ${dy*k}px))`;
    const dead=8;
    if(d<dead){ input.dx=input.dy=0; }
    else{ input.dx=dx/Math.max(d,1)*clamp(d/max,0,1); input.dy=dy/Math.max(d,1)*clamp(d/max,0,1); }
  }
});
function endPointer(e){
  if(e.pointerId!==input.stickId) return;
  const wasStick=input.stickShown;
  const dtMs=performance.now()-input.downAt;
  const moved=Math.hypot(e.clientX-input.downX,e.clientY-input.downY);
  input.stickId=null; input.dx=input.dy=0; input.stickShown=false;
  $('#stickBase').classList.add('hidden');
  $('#stickKnob').style.transform='translate(-50%,-50%)';
  if(!wasStick && dtMs<350 && moved<12 && ui.mode==='play'){
    // タップ移動
    const p=screenToGround(e.clientX,e.clientY);
    if(p){
      const room=ui.inside?currentRoom():null;
      const tx=ISLAND_ON?clamp(p.x,-14,14):clamp(p.x,room?-room.w/2+0.4:WORLD.minX,room?room.w/2-0.4:WORLD.maxX);
      const tz=ISLAND_ON?clamp(p.z,ISLAND.z-14,ISLAND.z+17):clamp(p.z,room?-room.d/2+0.4:WORLD.minZ,room?room.d/2-0.2:23);
      player.target={x:tx,z:tz};
      const marker=$('#tapMarker');
      marker.style.left=e.clientX+'px'; marker.style.top=e.clientY+'px';
      marker.classList.remove('hidden');
      marker.style.animation='none'; void marker.offsetWidth; marker.style.animation='';
      setTimeout(()=>marker.classList.add('hidden'),560);
    }
  }
}
canvas.addEventListener('pointerup',endPointer);
canvas.addEventListener('pointercancel',endPointer);
addEventListener('keydown',e=>{
  if(e.isComposing||e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey) return;
  if(e.key==='Escape'&&ui.mode==='decorate'){ ui.decorateSel=null; ui.mode='play'; return; }
  if(e.key==='Escape'&&ui.mode==='panel'){ closePanel(); return; }
  if(e.repeat) return;
  if(e.key.toLowerCase()==='j'&&ui.mode==='play'){ showJournal('story'); return; }
  input.keys[e.key.toLowerCase()]=true;
  if(ui.mode==='play'&&!ui.inside){
    const idx=['1','2','3','4','5','6'].indexOf(e.key);
    if(idx>=0) equipTool(TOOL_ORDER[idx]);
    if(e.key.toLowerCase()==='q'){
      const owned=TOOL_ORDER.filter(id=>S.tools[id]);
      if(owned.length){
        const next=owned[(owned.indexOf(S.tool)+1)%owned.length];
        equipTool(next);
      }
    }
  }
  if(ui.mode!=='panel'&&(e.key===' '||e.key.toLowerCase()==='e')){
    e.preventDefault();
    if(ui.mode==='dialogue') advanceDialogue();
    else if(ui.mode==='fishing') fishingAction();
    else if(ui.mode==='play'&&toolAnim.hitDone) detectAction()?.run();
  }
});
addEventListener('blur',()=>{input.keys={}; input.dx=input.dy=0; input.stickId=null; $('#stickBase').classList.add('hidden');});
addEventListener('keyup',e=>{ input.keys[e.key.toLowerCase()]=false; });
document.addEventListener('contextmenu',e=>e.preventDefault());

/* 模様替えタップ */
function decorateTap(cx,cy){
  const p=screenToGround(cx,cy); if(!p) return;
  const hr=homeRoom();
  const gx=clamp(Math.round(p.x),-Math.floor(hr.w/2)+0.5,Math.floor(hr.w/2)-0.5),
        gz=clamp(Math.round(p.z),-Math.floor(hr.d/2)+0.5,Math.floor(hr.d/2)-0.5);
  const existing=S.placed.findIndex(f=>Math.abs(f.x-gx)<0.6&&Math.abs(f.z-gz)<0.6);
  if(existing>=0){
    const f=S.placed[existing];
    if((f.rot||0)>=Math.PI*1.5-0.01){ S.placed.splice(existing,1); toast('片付けたよ'); }
    else { f.rot=(f.rot||0)+Math.PI/2; toast(f.rot>=Math.PI*1.5-0.01?'もう一度で片付け':'回したよ'); }
    refreshPlaced(); save(); AudioSys.pop();
    return;
  }
  if(ui.decorateSel){
    S.placed.push({id:ui.decorateSel,x:gx,z:gz,rot:0});
    refreshPlaced(); save(); AudioSys.pop();
    const left=(S.furniture[ui.decorateSel]||0)-S.placed.filter(f=>f.id===ui.decorateSel).length;
    toast(left>0?`置いたよ。のこり ${left}（タップで続けて置ける）`:'置いたよ！');
    if(left<=0){ ui.decorateSel=null; ui.mode='play'; }
  }
}

/* ---------- 移動・衝突 ---------- */
function collide(pos,r=0.45){
  if(ui.inside){
    const room=currentRoom();
    pos.x=clamp(pos.x,-room.w/2+0.4,room.w/2-0.4);
    pos.z=clamp(pos.z,-room.d/2+0.5,room.d/2-0.15);
    if(ui.inside==='home') S.placed.forEach(f=>{
      if(f.id==='rug') return;
      const dx=pos.x-f.x,dz=pos.z-f.z,d=Math.hypot(dx,dz),min=0.95;
      if(d<min&&d>0.001){ pos.x=f.x+dx/d*min; pos.z=f.z+dz/d*min; }
    });
    return;
  }
  if(ISLAND_ON){
    const dx=pos.x-ISLAND.x, dz=pos.z-ISLAND.z, d=Math.hypot(dx,dz);
    const onDock=Math.abs(pos.x-ISLAND.x)<1.6&&pos.z>ISLAND.z+11;
    if(!onDock&&d>14.2){ pos.x=ISLAND.x+dx/d*14.2; pos.z=ISLAND.z+dz/d*14.2; }
    if(onDock) pos.z=Math.min(pos.z,ISLAND.z+17.2);
    return;
  }
  pos.x=clamp(pos.x,WORLD.minX,WORLD.maxX);
  pos.z=clamp(pos.z,WORLD.minZ,onPier(pos.x,pos.z)?23.1:17.15);
  if(isWater(pos.x,pos.z)){
    // 水には入れない（橋・桟橋は通れる）
    if(pos.z>17.4) pos.z=17.15;
    else if(Math.abs(pos.z+20.5)<1.9) pos.z=pos.z<-20.5?-22.5:-18.5;
    else if(Math.abs(pos.x-24)<2.0&&pos.z<-19) pos.x=pos.x<24?21.9:26.1;
    [[-17,10,4.7],[-34,6,5.15]].forEach(([px,pz,pr])=>{
      if(Math.hypot(pos.x-px,pos.z-pz)<pr){
        const a=Math.atan2(pos.x-px,pos.z-pz);
        pos.x=px+Math.sin(a)*pr; pos.z=pz+Math.cos(a)*pr;
      }
    });
  }
  colliders.forEach(c=>{
    const dx=pos.x-c.x,dz=pos.z-c.z,d=Math.hypot(dx,dz),min=c.r+r*0.6;
    if(d<min&&d>0.001){ pos.x=c.x+dx/d*min; pos.z=c.z+dz/d*min; }
  });
}
let stepAcc=0,nextPositionSave=0;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&ui.started&&!ui.intro) save();
});
function updatePlayer(dt,t){
  let mx=0,mz=0;
  if(ui.mode==='play'||ui.mode==='decorate'){
    mx=input.dx; mz=input.dy;
    if(input.keys['a']||input.keys['arrowleft']) mx-=1;
    if(input.keys['d']||input.keys['arrowright']) mx+=1;
    if(input.keys['w']||input.keys['arrowup']) mz-=1;
    if(input.keys['s']||input.keys['arrowdown']) mz+=1;
    const len=Math.hypot(mx,mz);
    if(len>1){ mx/=len; mz/=len; }
    if(len>0.12) player.target=null;
    else if(player.target){
      const dx=player.target.x-player.pos.x, dz=player.target.z-player.pos.z;
      const d=Math.hypot(dx,dz);
      if(d<0.35) player.target=null;
      else{ mx=dx/d; mz=dz/d; }
    }
  }
  const speedMax=input.keys.shift?2.2:mealIs('step')?7.2:5.4;
  const moving=Math.hypot(mx,mz)>0.1;
  player.speed=lerp(player.speed,moving?speedMax*Math.min(1,Math.hypot(mx,mz)):0,1-Math.pow(0.0001,dt));
  if(moving){
    const targetAngle=Math.atan2(mx,mz);
    player.angle=angLerp(player.angle,targetAngle,1-Math.pow(0.000001,dt));
    player.pos.x+=Math.sin(player.angle)*player.speed*dt;
    player.pos.z+=Math.cos(player.angle)*player.speed*dt;
    collide(player.pos);
    player.walkT+=dt*(0.6+player.speed/speedMax*0.7);
    stepAcc+=player.speed*dt;
    if(stepAcc>2.1){ stepAcc=0; AudioSys.footstep(player.pos.z<15.5); }
    if(!ui.inside&&!ISLAND_ON){
      S.pos=[+player.pos.x.toFixed(1),+player.pos.z.toFixed(1)];
      if(t>=nextPositionSave){ save(); nextPositionSave=t+1; }
    }
  }
  player.pos.y=ui.inside?0:ISLAND_ON?0.42:(onPier(player.pos.x,player.pos.z)?0.5:groundY(player.pos.x,player.pos.z));
  player.group.position.copy(player.pos);
  player.group.rotation.y=player.angle;
  animateWalk(player.group.userData,player.walkT,clamp(player.speed/speedMax,0,1));
  updateToolAnim(dt);
  blink(player.group.userData,t,0);
}
/* 村のペット: Kenney Cube Pets (CC0) の既存glTFモデルを実際に読み込む。
   住民は二足歩行＋服＋表情が本家に近いため自前造形のまま、ペットは
   アニメーション付き既存モデル（idle/walk/dance等）を徘徊させる。 */
const pets=[];
(function loadPets(){
  const defs=[
    {file:'assets/models/animal-bunny.glb',x:-4.5,z:9.5,scale:0.62},
    {file:'assets/models/animal-cat.glb',x:5.5,z:6.5,scale:0.58},
    {file:'assets/models/animal-fox.glb',x:-8,z:13.5,scale:0.6},
  ];
  import('../lib/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>{
    const loader=new GLTFLoader();
    defs.forEach((def,i)=>{
      loader.load(def.file,gltf=>{
        const g=gltf.scene;
        g.scale.setScalar(def.scale);
        g.position.set(def.x,0,def.z);
        g.traverse(o=>{
          if(o.isMesh){ o.castShadow=true; o.receiveShadow=true;
            if(o.material&&o.material.isMeshStandardMaterial) bendify(o.material,{detail:0.01,rim:0.3}); }
        });
        const mixer=new THREE.AnimationMixer(g);
        const clips={};
        gltf.animations.forEach(c=>{ clips[c.name]=mixer.clipAction(c); });
        if(clips.idle) clips.idle.play();
        scene.add(g);
        pets.push({group:g,mixer,clips,pos:{x:def.x,z:def.z},angle:rand(Math.PI*2),
          target:null,wait:rand(1,4),state:'idle',seed:i*7.3});
      },undefined,err=>console.warn('pet load failed',def.file,err));
    });
  }).catch(err=>console.warn('GLTFLoader failed',err));
})();
function petSetState(p,state){
  if(p.state===state) return;
  const from=p.clips[p.state],to=p.clips[state]||p.clips.idle;
  if(to){ to.reset().fadeIn(0.25).play(); }
  if(from&&from!==to) from.fadeOut(0.25);
  p.state=state;
}
function updatePets(dt,t){
  pets.forEach(p=>{
    p.mixer.update(dt);
    p.wait-=dt;
    if(!p.target&&p.wait<=0){
      if(Math.random()<0.18){ petSetState(p,'dance'); p.wait=rand(2,4); return; }
      p.target={x:clamp(p.pos.x+rand(-9,9),-34,36),z:clamp(p.pos.z+rand(-6,6),-14,15)};
    }
    if(p.target){
      const dx=p.target.x-p.pos.x,dz=p.target.z-p.pos.z,d=Math.hypot(dx,dz);
      if(d<0.4){ p.target=null; p.wait=rand(2,6); petSetState(p,'idle'); }
      else{
        petSetState(p,'walk');
        p.angle=angLerp(p.angle,Math.atan2(dx,dz),1-Math.pow(0.001,dt));
        const sp=1.1;
        const nx=p.pos.x+Math.sin(p.angle)*sp*dt,nz=p.pos.z+Math.cos(p.angle)*sp*dt;
        if(isWater(nx,nz)){ p.target=null; p.wait=1; petSetState(p,'idle'); }
        else{ p.pos.x=nx; p.pos.z=nz; }
      }
    }else if(p.state==='dance'&&p.wait<=0){ petSetState(p,'idle'); p.wait=rand(1,3); }
    p.group.position.set(p.pos.x,groundY(p.pos.x,p.pos.z),p.pos.z);
    p.group.rotation.y=p.angle;
    p.group.visible=Math.hypot(p.pos.x-player.pos.x,p.pos.z-player.pos.z)<58;
  });
}
function updateVillagers(dt,t){
  const h=gameHour();
  villagers.forEach(v=>{
    if(ui.mode==='dialogue'&&dlg.name===v.name){
      animateWalk(v.group.userData,v.walkT,0); blink(v.group.userData,t,v.seed); return;
    }
    v.wait-=dt;
    if(!v.target&&v.wait<=0){
      const goal=villagerGoal(v,h);
      v.target={x:goal.x+rand(-2.5,2.5),z:goal.z+rand(-2,2)};
    }
    let speed01=0;
    if(v.target){
      const dx=v.target.x-v.pos.x,dz=v.target.z-v.pos.z,d=Math.hypot(dx,dz);
      if(d<0.5){ v.target=null; v.wait=rand(2.5,7); }
      else{
        const sp=v.personality==='genki'?2.5:v.personality==='nonbiri'?1.25:1.8;
        v.angle=angLerp(v.angle,Math.atan2(dx,dz),1-Math.pow(0.001,dt));
        v.pos.x+=Math.sin(v.angle)*sp*dt;
        v.pos.z+=Math.cos(v.angle)*sp*dt;
        const before={x:v.pos.x,z:v.pos.z};
        // 住民も水・建物を避ける（簡易）
        if(isWater(v.pos.x,v.pos.z)){ v.pos.x=before.x-Math.sin(v.angle)*sp*dt*2; v.pos.z=before.z-Math.cos(v.angle)*sp*dt*2; v.target=null; v.wait=1; }
        colliders.forEach(c=>{
          const ddx=v.pos.x-c.x,ddz=v.pos.z-c.z,dd=Math.hypot(ddx,ddz),min=c.r+0.3;
          if(dd<min&&dd>0.001){ v.pos.x=c.x+ddx/dd*min; v.pos.z=c.z+ddz/dd*min; }
        });
        v.pos.x=clamp(v.pos.x,WORLD.minX,WORLD.maxX);
        v.pos.z=clamp(v.pos.z,WORLD.minZ,17.5);
        v.pos.y=groundY(v.pos.x,v.pos.z);
        v.walkT+=dt; speed01=sp/3;
      }
    }
    v.group.rotation.y=v.angle;
    if(!ui.inside) v.group.visible=!ISLAND_ON&&!S.movedOut[v.id]&&!villagerAtHome(v)&&Math.hypot(v.pos.x-player.pos.x,v.pos.z-player.pos.z)<58;
    animateWalk(v.group.userData,v.walkT,speed01);
    blink(v.group.userData,t,v.seed);
  });
}
function constrainBug(center){
  if(ISLAND_ON){
    const d=Math.hypot(center.x,center.z-ISLAND.z);
    if(d>11){ center.x*=11/d; center.z=ISLAND.z+(center.z-ISLAND.z)*11/d; }
  }else{
    center.x=clamp(center.x,-42,42); center.z=clamp(center.z,-40,16);
  }
}
function updateBugs(dt,t){
  bugs.forEach(b=>{
    if(b.caught) return;
    b.t+=dt;
    const flee=!mealIs('hush')&&dist2d(player.pos,b.pos)<2.2&&player.speed>3;
    if(flee){
      b.center.x+=(b.pos.x-player.pos.x)*dt*3;
      b.center.z+=(b.pos.z-player.pos.z)*dt*3;
      constrainBug(b.center);
    }
    const a=b.t*0.55;
    b.pos.x=b.center.x+Math.sin(a*1.3)*2.4+Math.sin(b.t*2.1)*0.4;
    b.pos.z=b.center.z+Math.cos(a)*2.0+Math.cos(b.t*1.7)*0.4;
    b.pos.y=(ISLAND_ON?0.53:groundY(b.pos.x,b.pos.z))+(b.kind==='bug_tento'?0.45:1.25)+Math.sin(b.t*3.2)*0.28;
    b.group.rotation.y=Math.atan2(Math.cos(a*1.3),-Math.sin(a));
    const wings=b.group.userData.wings;
    if(wings){ const f=Math.sin(t*26+b.t)*0.85; wings[0].rotation.z=f; wings[1].rotation.z=-f; }
  });
}
function updateFalling(dt){
  for(let i=fallingFruits.length-1;i>=0;i--){
    const f=fallingFruits[i];
    if(f.delay>0){ f.delay-=dt; continue; }
    f.vy+=18*dt; f.mesh.position.y-=f.vy*dt;
    f.mesh.position.x=lerp(f.mesh.position.x,f.tx,dt*3);
    f.mesh.position.z=lerp(f.mesh.position.z,f.tz,dt*3);
    const y=(f.islandFruit?0.53:groundY(f.tx,f.tz))+0.29;
    if(f.mesh.position.y<=y){
      f.mesh.position.set(f.tx,y,f.tz);
      (f.islandFruit?islandGroup:worldGroup).attach(f.mesh);
      pickups.push({x:f.tx,z:f.tz,item:f.item,group:f.mesh,taken:false,sceneLevel:true,islandFruit:f.islandFruit});
      fallingFruits.splice(i,1);
      AudioSys.pop();
    }
  }
}

/* ---------- 昼夜・環境 ---------- */
const ENV_KEYS=[
  // hour, skyTop, skyMid, skyBot, sunCol, sunI, hemiI, fog, night
  [0,   0x141c3d,0x27335e,0x3d4470,0x8fa8e8,0.12,0.34,0x27335e,1],
  [4.5, 0x1d2a52,0x3a4a7d,0x6a6a92,0xa8bce8,0.18,0.4,0x3a4a7d,0.92],
  [6,   0x6a9fd8,0xf2b8a0,0xffdfae,0xffc890,1.15,0.62,0xf2cfae,0.25],
  [8,   0x3fa9e0,0x8fd0f0,0xd9f2f7,0xfff1d6,2.5,0.88,0xbfe3f2,0],
  [15,  0x3f9fd8,0x8ac8ec,0xd4eef5,0xffeec9,2.45,0.86,0xb8ddf0,0],
  [17.5,0x5a8fd0,0xf0a878,0xffd9a0,0xffb066,1.7,0.68,0xf0c8a0,0.12],
  [18.8,0x3a4a8d,0xb87a9a,0xf0a878,0xff8a5c,0.7,0.5,0x8a7aa8,0.55],
  [20,  0x1a2450,0x323e6e,0x4a4a78,0x9db8ff,0.16,0.38,0x323e6e,0.95],
  [24,  0x141c3d,0x27335e,0x3d4470,0x8fa8e8,0.12,0.34,0x27335e,1],
];
const _c1=new THREE.Color(),_c2=new THREE.Color();
function envAt(h){
  let a=ENV_KEYS[0],b=ENV_KEYS[ENV_KEYS.length-1];
  for(let i=0;i<ENV_KEYS.length-1;i++)
    if(h>=ENV_KEYS[i][0]&&h<=ENV_KEYS[i+1][0]){ a=ENV_KEYS[i]; b=ENV_KEYS[i+1]; break; }
  const t=(h-a[0])/Math.max(0.001,b[0]-a[0]);
  const mixC=(i)=>_c1.set(a[i]).lerp(_c2.set(b[i]),t).clone();
  return {top:mixC(1),mid:mixC(2),bot:mixC(3),sunCol:mixC(4),
    sunI:lerp(a[5],b[5],t),hemiI:lerp(a[6],b[6],t),fog:mixC(7),night:lerp(a[8],b[8],t)};
}
let lastPhaseKey='';
let currentNight=0;
function updateEnvironment(){
  const h=gameHour(), env=envAt(h);
  skyUniforms.top.value.copy(env.top); skyUniforms.mid.value.copy(env.mid);
  skyUniforms.bot.value.copy(env.bot); skyUniforms.sunCol.value.copy(env.sunCol);
  skyUniforms.night.value=env.night;
  scene.fog.color.copy(env.fog);
  hemi.intensity=env.hemiI;
  hemi.color.copy(env.mid).lerp(_c1.set(0xffffff),0.4);
  // 太陽の位置（6時=東, 12時=南上空, 18時=西）
  const sunA=(h-6)/12*Math.PI;
  const sunPos=new THREE.Vector3(Math.cos(sunA)*60,Math.max(6,Math.sin(sunA)*55),26);
  if(env.night>0.6){ // 月明かり
    sun.position.copy(player.pos).add(new THREE.Vector3(-24,42,18));
    sun.color.set(0xaec4ff); sun.intensity=0.55;
    skyUniforms.sunDir.value.set(-0.4,0.75,0.3);
  }else{
    sun.position.copy(player.pos).add(sunPos);
    sun.color.copy(env.sunCol); sun.intensity=env.sunI;
    skyUniforms.sunDir.value.copy(sunPos).normalize();
  }
  sun.target.position.copy(player.pos);
  waterUniforms.uNight.value=env.night;
  waterUniforms.uSunDir.value.copy(skyUniforms.sunDir.value);
  const lampOn=env.night>0.35;
  lampMats.forEach(m=>{ m.emissive.set(lampOn?0xffc978:0x000000); m.emissiveIntensity=lampOn?1.6:0.1; });
  lampGlowMat.opacity=env.night*0.17;
  lampGlows.forEach(m=>{ m.opacity=env.night*0.5; });
  windowMats.forEach(m=>{ m.emissive.set(lampOn?0xffc978:0x000000); m.emissiveIntensity=lampOn?0.95:0; });
  cloudMats.forEach(m=>{
    m.color.copy(env.bot).lerp(_c1.set(0xffffff),0.55).lerp(_c2.set(0x2a3350),env.night*0.72);
    m.opacity=0.92-env.night*0.35;
  });
  scene.environmentIntensity=lerp(0.52,0.22,env.night);
  renderer.toneMappingExposure=lerp(1.13,0.99,env.night);
  currentNight=env.night;
  // 天気の影響（曇り/雨/雪で空と光を落とし、霧を濃くする）
  const wth=weatherOf();
  if(wth!=='sunny'){
    const dim=wth==='cloudy'?0.82:wth==='rain'?0.66:0.78;
    sun.intensity*=dim; hemi.intensity*=0.92;
    skyUniforms.top.value.lerp(_c1.set(wth==='snow'?0xcfe0ea:0x8fa5b5),0.55);
    skyUniforms.mid.value.lerp(_c1.set(wth==='snow'?0xe8f0f4:0xa8b8c2),0.5);
    scene.fog.color.lerp(_c1.set(wth==='snow'?0xe2ecf2:0x9db2ba),0.55);
    scene.fog.near=wth==='rain'?34:44; scene.fog.far=wth==='rain'?92:118;
    cloudMats.forEach(m=>{ m.opacity=0.98; m.color.lerp(_c2.set(0x7e8b96),0.45); });
    renderer.toneMappingExposure*=0.94;
  }else{ scene.fog.near=52; scene.fog.far=138; }
  // 時計UI
  const d=new Date(), ph=phaseOf(h);
  const hh=Math.floor(h), mm=S.timeMode==='fixed'?0:d.getMinutes();
  $('#clockDate').textContent=`${d.getMonth()+1}月${d.getDate()}日`;
  $('#clockTime').textContent=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
  if($('#clockPhase').dataset.icon!==ph.icon){
    $('#clockPhase').dataset.icon=ph.icon;
    $('#clockPhase').innerHTML=iconSvg(ph.icon);
  }
  if(ph.key!==lastPhaseKey){
    if(lastPhaseKey) spawnBugs();
    lastPhaseKey=ph.key;
  }
}

/* ---------- カメラ・メインループ ---------- */
const camPos=new THREE.Vector3(0,15,24);
function updateCamera(dt){
  if(ui.inside){
    const room=currentRoom();
    const target=new THREE.Vector3(player.pos.x*0.35,7.6,room.d/2+7.8);
    camPos.lerp(target,1-Math.pow(0.001,dt));
    camera.position.copy(camPos);
    camera.lookAt(player.pos.x*0.45,0.7,-1.2);
    bendAmtUniform.value=0; // 室内は湾曲なし
    return;
  }
  bendAmtUniform.value=1;
  const portrait=camera.aspect<1;
  const back=portrait?13.4:14.5, height=portrait?12.3:11.5;
  const target=new THREE.Vector3(player.pos.x,height+player.pos.y,player.pos.z+back);
  camPos.lerp(target,1-Math.pow(0.002,dt));
  camera.position.copy(camPos);
  camera.lookAt(player.pos.x,1.4+player.pos.y,player.pos.z-2.6);
  bendUniform.value=player.pos.z+2;
  sky.position.copy(camera.position);
}
let lastPanelRender=0;
let lastT=performance.now(), elapsed=0, hintTimer=0, frameCount=0;
function loop(now){
  requestAnimationFrame(loop);
  const rawDt=(now-lastT)/1000;
  const dt=clamp(rawDt,0,0.05); lastT=now; elapsed+=dt;
  const t=elapsed;
  timeUniform.value=t;
  if(ui.mode!=='panel') Quality.update(rawDt);
  particles.group.visible=!ui.inside;
  particles.update(t,player.pos,currentNight,renderer.getPixelRatio());
  clouds.forEach((c,i)=>{ c.position.x+=dt*(0.35+i*0.02); if(c.position.x>95)c.position.x=-95; });
  fruitTrees.forEach(tree=>{
    if(tree.shakeT>0){ tree.shakeT-=dt;
      tree.fruits.forEach(f=>{ f.position.x+=Math.sin(t*34)*0.004; });
    }
  });
  allTrees.forEach(tree=>{
    if(tree.shakeT>0){ tree.shakeT-=dt;
      if(tree.choppable) tree.group.rotation.z=Math.sin(t*34)*0.03*clamp(tree.shakeT/0.6,0,1);
      if(tree.shakeT<=0) tree.group.rotation.z=0;
    }
  });
  if(window.__campfire&&window.__campfire.userData.flame){
    const fl=window.__campfire.userData.flame;
    fl.scale.set(0.42+Math.sin(t*11)*0.05,0.68+Math.sin(t*13+1)*0.1,0.42);
  }
  if(ui.inside==='museum') museumFish.forEach(f=>{
    f.t+=dt;
    f.group.position.x+=f.dir*dt*0.55;
    if(f.group.position.x>2.3) f.dir=-1;
    if(f.group.position.x<-2.3) f.dir=1;
    f.group.rotation.y=f.dir>0?0:Math.PI;
    f.group.position.y=f.baseY+Math.sin(f.t*2.2)*0.14;
  });
  pickups.forEach(p=>{
    if(p.sparkle&&!p.taken){
      p.sparkle.position.y=0.45+Math.sin(t*3.4+p.x)*0.14;
      const s=0.08+Math.sin(t*5+p.z)*0.035; p.sparkle.scale.set(s,s,s);
    }
  });
  const fountain=window.__fountain;
  if(fountain&&fountain.userData.drop){
    fountain.userData.drop.position.y=2.58+Math.sin(t*4.2)*0.1;
    fountain.userData.drop.scale.y=0.3+Math.sin(t*4.2)*0.06;
  }
  /* フェーズ2の毎フレーム更新 */
  cutaway.value=ui.started&&!ui.inside&&!ui.intro?1:0;
  harvestScene.animate(t,player.pos);
  if(now>=bookTick){
    bookTick=now+500;
    updateBook(Date.now());
  }
  if(frameCount%5===0) updateGuide();
  updateWeatherFx(dt,t);
  if(window.__boat) window.__boat.position.y=0.1+Math.sin(t*1.4)*0.09;
  publicWorkGroup.children.forEach(g=>{
    if(g.userData.blades) g.userData.blades.rotation.z+=dt*0.55;
  });
  if(contest.active){
    updateContestChip();
    if(performance.now()>=contest.endsAt) finishContest();
  }
  // しぐさポーズ
  if(emoteState.kind){
    emoteState.t-=dt;
    const u=player.group.userData;
    if(emoteState.kind==='dance'){
      u.armL.rotation.x=Math.sin(t*9)*1.9; u.armR.rotation.x=-Math.sin(t*9)*1.9;
      u.body.position.y=Math.abs(Math.sin(t*9))*0.22;
      player.group.rotation.y+=dt*2.4;
    }else if(emoteState.kind==='sit'){
      u.body.position.y=-0.55;
      u.legL.rotation.x=-1.35; u.legR.rotation.x=-1.35;
      u.armL.rotation.x=0.25; u.armR.rotation.x=0.25;
    }else if(emoteState.kind==='sleepy'){
      u.head.rotation.x=0.24+Math.sin(t*1.8)*0.1;
    }else if(emoteState.kind==='happy'){
      u.armL.rotation.x=-2.7; u.armR.rotation.x=-2.7;
      u.body.position.y=Math.abs(Math.sin(t*8))*0.18;
    }
    if(emoteState.t<=0){
      emoteState.kind=null;
      u.body.position.y=0; u.head.rotation.x=0;
      setExpression(u,'normal');
    }
  }
  // キャンプ来客の散歩
  if(guestState.group&&guestState.group.visible&&!ui.inside&&!ISLAND_ON){
    guestState.walkT+=dt;
    guestState.wait-=dt;
    if(guestState.wait<=0&&!guestState.target){
      guestState.target=new THREE.Vector3(-33+rand(-4,4),0,9+rand(-3.5,3.5));
    }
    if(guestState.target){
      const d=guestState.target.clone().sub(guestState.pos); d.y=0;
      if(d.length()<0.4){ guestState.target=null; guestState.wait=rand(2,5); }
      else{
        guestState.angle=Math.atan2(d.x,d.z);
        guestState.pos.addScaledVector(d.normalize(),dt*1.25);
      }
    }
    guestState.group.position.set(guestState.pos.x,groundY(guestState.pos.x,guestState.pos.z),guestState.pos.z);
    guestState.group.rotation.y=guestState.angle;
    animateWalk(guestState.group.userData,t,guestState.target?0.65:0);
  }
  // 静的結合チャンクの距離LOD（0.25秒ごと）
  if(frameCount%15===0){
    mergedChunks.forEach(c=>{
      const d=Math.hypot(player.pos.x-c.x,player.pos.z-c.z);
      c.mesh.visible=d<54&&!ISLAND_ON;
      c.mesh.castShadow=d<38;
    });
    islandGroup.visible=ISLAND_ON||player.pos.z>16;
  }
  // なつまつりの花火（夜）
  fireworks.update(dt);
  if(eventOf()?.id==='summer'&&currentNight>0.6&&!ui.inside&&Math.random()<dt*0.45){
    fireworks.burst(player.pos.x+rand(-18,18),rand(15,21),player.pos.z-rand(10,26),
      pick([0xff8fab,0xffd166,0x7ec8e3,0xc39bd3]));
    AudioSys.pop();
  }
  if(ui.intro){
    updateIntroScene(dt,t);
  }else if(ui.started){
    updatePlayer(dt,t);
    playerPosUniform.value.copy(player.pos);
    if(!ui.inside){
      updateBugs(dt,t);
      if(!ISLAND_ON){ updateVillagers(dt,t); updatePets(dt,t); updateBalloon(dt,t); }
    }
    updateFishing(dt,t);
    updateFalling(dt);
    // アクションボタン更新
    if(ui.mode==='play'){
      currentAction=detectAction();
      if(currentAction){
        if($('#actionIcon').dataset.icon!==currentAction.icon){
          $('#actionIcon').dataset.icon=currentAction.icon;
          $('#actionIcon').innerHTML=iconSvg(currentAction.icon);
        }
        $('#actionLabel').textContent=currentAction.label;
      }
      hintTimer-=dt;
      if(hintTimer<=0){
        hintTimer=0.4;
        const hint=$('#hintBar');
        if(!ui.inside&&nearWater(player.pos.x,player.pos.z)){ hint.textContent='水辺だ。釣りができるよ'; hint.classList.remove('hidden'); }
        else if(!ui.inside&&nearest(bugs.filter(b=>!b.caught),3.4,b=>b.pos)){ hint.textContent='虫がいる！近づいて捕まえよう'; hint.classList.remove('hidden'); }
        else hint.classList.add('hidden');
      }
    }
  }else{
    // タイトル背景: ゆっくり村を眺める
    const a=t*0.05;
    camera.position.set(Math.sin(a)*16,13,16+Math.cos(a)*6);
    camera.lookAt(0,1.5,-2);
    bendUniform.value=4;
    sky.position.copy(camera.position);
    updateVillagers(dt,t); updateBugs(dt,t); updatePets(dt,t);
    player.group.position.copy(player.pos);
    animateWalk(player.group.userData,t,0);
  }
  updateEnvironment();
  if(ui.started&&!ui.intro) updateCamera(dt);
  frameCount++;
  if(params.get('freeze')==='1'&&frameCount>8) return; // 撮影用に描画を止める
  if(frameCount%[2,3,4,6][Quality.level]===0||frameCount<3) renderer.shadowMap.needsUpdate=true;
  // パネルの背後はぼかされるので、タイマーや入力はそのまま描画だけを間引く。
  if(ui.mode==='panel'&&now-lastPanelRender<100) return;
  lastPanelRender=now;
  renderer.info.reset();
  post.render(scene,camera,t,currentNight);
}
requestAnimationFrame(loop);

/* ---------- 日次リセット ---------- */
function dailyReset(){
  const today=todayStr();
  if(S.fossilDay!==today){
    S.fossilDug=[]; S.fossilDay=today;
    for(const p of pickups) if(p.fossilIndex!=null){p.taken=false;p.group.visible=true;}
  }else{
    pickups.forEach(p=>{ if(p.dig&&S.fossilDug.includes(p.fossilIndex)){ p.taken=true; p.group.visible=false; } });
  }
  if(S.fruitDay!==today){
    S.fruitDay=today;
    for(const tree of fruitTrees){
      if(tree.hasFruit||!tree.buds) continue;
      tree.fruits=tree.buds;
      tree.group.add(...tree.fruits);
      tree.hasFruit=true; tree.buds=null;
    }
    for(const p of pickups) if(['shell','kinoko'].includes(p.item)){
      p.taken=false; p.group.visible=true;
    }
  }
  if(S.buriedDay!==today){
    S.buriedDug=[]; S.buriedDay=today;
    for(const p of pickups) if(p.buried){p.taken=false;p.group.visible=true;}
  }
  else pickups.forEach(p=>{
    if(p.buried&&S.buriedDug.includes(p.buriedIndex)){ p.taken=true; p.group.visible=false; }
  });
  if(S.choppedDay!==today){
    S.chopped=[]; S.choppedDay=today;
    for(const t of allTrees) if(t.felled){
      t.group.visible=true; t.felled=false; t.hits=0; t.stump?.removeFromParent();
    }
  }
  else S.chopped.forEach(i=>{
    const tree=allTrees[i];
    if(tree){ tree.felled=true; tree.group.visible=false; }
  });
  breedFlowers();
  save();
}
dailyReset();
/* フェーズ2の日次処理（利息・住民の寄付・手紙配達・おつかい期限・来客） */
function runDailyPhase2(force=false){
  const today=todayStr();
  if(!force&&S.dailyDay===today) return 0;
  const first=S.dailyDay==='';
  S.dailyDay=today;
  let notes=0;
  if(!first&&S.savings>0){
    const interest=Math.min(2000,Math.floor(S.savings*0.001));
    if(interest>0){ S.savings+=interest; notes++; }
  }
  // 住民が公共事業に少しずつ寄付する
  const pending=Object.keys(PUBLIC_WORKS).find(id=>
    !S.publicWorks.built[id]&&(S.publicWorks.donated[id]||0)>0);
  if(pending){
    const amount=200+Math.floor(dateSeed(today+'donate')*600);
    S.publicWorks.donated[pending]=Math.min(PUBLIC_WORKS[pending].cost,
      (S.publicWorks.donated[pending]||0)+amount);
    if(S.publicWorks.donated[pending]>=PUBLIC_WORKS[pending].cost){
      S.publicWorks.built[pending]=today;
      buildPublicWork(pending);
      setTimeout(()=>toast(`住民の寄付で「${PUBLIC_WORKS[pending].name}」が完成した！`,4200),2500);
    }
    notes++;
  }
  // 3日以上前のおつかいは期限切れ
  Object.entries(S.quests).forEach(([id,q])=>{
    if(q.day){
      const age=dayNumber(today)-dayNumber(q.day);
      if(age>=3) delete S.quests[id];
    }
  });
  notes+=deliverLetters();
  refreshGuest();
  applySeasonWeather();
  save();
  return notes;
}
runDailyPhase2();

/* ---------- スタート / 導入（本家式の開始構成） ----------
   タイトル → はじめから: 村の全景ムービー → 電車の中で質問
   （名前→性別→村名→顔立ち）→ 駅到着 → 住民と秘書の歓迎 →
   村長就任・記念樹 → 役場 → テント場所決め → ローン説明 → 自由行動。
   つづきから: セーブした名前・村名・見た目で再開。 */
const introCam={pos:new THREE.Vector3(24,19,34),look:new THREE.Vector3(0,1.5,-4)};
const introLookCur=new THREE.Vector3(0,1.5,-4);
let introAborted=false, introTrainTarget=null;
function setIntroCam(x,y,z,lx,ly,lz,snap=false){
  introCam.pos.set(x,y,z); introCam.look.set(lx,ly,lz);
  if(snap){ camera.position.copy(introCam.pos); introLookCur.copy(introCam.look); }
}
function updateIntroScene(dt,t){
  const k=1-Math.pow(0.02,dt);
  camera.position.lerp(introCam.pos,k);
  introLookCur.lerp(introCam.look,k);
  camera.lookAt(introLookCur);
  sky.position.copy(camera.position);
  bendAmtUniform.value=trainIn.visible?0:1;
  bendUniform.value=player.pos.z+2;
  particles.group.visible=!trainIn.visible;
  if(trainIn.visible){
    trainScenery.forEach(s=>{
      s.obj.position.x-=s.speed*dt;
      if(s.obj.position.x<-46) s.obj.position.x=46;
    });
    // 車体の揺れ
    trainIn.position.y=Math.sin(t*7)*0.03;
    guide.group.position.y=0.35+Math.sin(t*7+0.6)*0.02;
    player.group.position.y=0.35+Math.sin(t*7)*0.02;
  }
  if(introTrainTarget!==null&&trainExt.visible){
    trainExt.position.x+=(introTrainTarget-trainExt.position.x)*Math.min(1,dt*0.55);
    if(Math.abs(trainExt.position.x-introTrainTarget)<0.15) introTrainTarget=null;
  }
  animateWalk(player.group.userData,t,0); blink(player.group.userData,t,0.5);
  if(guide.group.visible){ animateWalk(guide.group.userData,t,0); blink(guide.group.userData,t,1.1); }
  animateWalk(secretary.group.userData,t,0); blink(secretary.group.userData,t,2.2);
  villagers.forEach(v=>{ animateWalk(v.group.userData,v.walkT,0); blink(v.group.userData,t,v.seed); });
}
const waitMs=ms=>new Promise(r=>setTimeout(r,ms));
function say(name,lines,pitch=700){
  if(introAborted) return Promise.resolve(false);
  return new Promise(resolve=>{
    showDialogue(name,lines,pitch,()=>resolve(!introAborted));
  });
}
function choose(options){
  if(ui.intro&&introAborted) return Promise.resolve(-1);
  return new Promise(resolve=>{
    if(!ui.intro) ui.mode='choice';
    const box=$('#choiceBox'); box.innerHTML=''; box.classList.remove('hidden');
    options.forEach((label,i)=>{
      const b=document.createElement('button');
      b.className='choiceBtn'; b.textContent=label;
      b.addEventListener('click',()=>{
        AudioSys.pop(); box.classList.add('hidden'); box.innerHTML='';
        if(ui.mode==='choice') ui.mode='play';
        resolve(ui.intro&&introAborted?-1:i);
      });
      box.appendChild(b);
    });
  });
}
function askName(label,placeholder){
  if(introAborted) return Promise.resolve('');
  return new Promise(resolve=>{
    const box=$('#nameBox'), input=$('#nameInput');
    $('#nameLabel').textContent=label;
    const birthday=label.includes('たんじょうび');
    const limit=birthday?10:6;
    input.maxLength=limit; input.value=''; input.placeholder=placeholder;
    $('#nameCount').textContent=birthday?'例 12/31':'0 / 6';
    box.classList.remove('hidden');
    setTimeout(()=>{ try{ input.focus(); }catch(e){} },80);
    const onInput=()=>{
      const v=[...input.value].slice(0,limit).join('');
      if(v!==input.value) input.value=v;
      $('#nameCount').textContent=birthday?(birthdayKey(v)?'これでOK！':'例 12/31'):[...v].length+' / 6';
    };
    const done=()=>{
      const v=input.value.trim();
      if(birthday&&!birthdayKey(v)){ input.focus(); toast('月と日を「12/31」のように入れてね'); return; }
      if(!v){ input.focus(); toast('1もじ以上入れてね'); return; }
      cleanup(); AudioSys.pop(); resolve(introAborted?'':v);
    };
    const onKey=e=>{ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); done(); } };
    const cleanup=()=>{
      box.classList.add('hidden');
      input.removeEventListener('input',onInput);
      input.removeEventListener('keydown',onKey);
      $('#nameOk').removeEventListener('click',done);
      input.blur();
    };
    input.addEventListener('input',onInput);
    input.addEventListener('keydown',onKey);
    $('#nameOk').addEventListener('click',done);
  });
}
async function fadeTo(on){
  const el=$('#fadeBlack');
  el.classList.remove('hidden');
  requestAnimationFrame(()=>el.classList.toggle('on',on));
  await waitMs(720);
  if(!on) el.classList.add('hidden');
}
function confirmBox(text){
  return new Promise(resolve=>{
    $('#confirmText').textContent=text;
    $('#confirmBox').classList.remove('hidden');
    const done=v=>{
      $('#confirmBox').classList.add('hidden');
      $('#confirmYes').onclick=null; $('#confirmNo').onclick=null;
      resolve(v);
    };
    $('#confirmYes').onclick=()=>done(true);
    $('#confirmNo').onclick=()=>done(false);
  });
}
function updateStationSign(){
  if(stationSignMat){
    stationSignMat.map=signTexture(villageName()+'駅','ようこそ');
    stationSignMat.needsUpdate=true;
  }
}
function setVillagersAt(list){
  villagers.forEach((v,i)=>{
    const p=list[i%list.length];
    v.pos.set(p[0],0,p[1]); v.target=null; v.wait=9999;
    v.angle=p[2]!==undefined?p[2]:Math.atan2(player.pos.x-p[0],player.pos.z-p[1]);
    v.group.rotation.y=v.angle;
  });
}
function finishIntro(skipped=false){
  if(!ui.intro) return;
  clearInterval(dlg.typing); AudioSys.stopVoice();
  $('#nameInput').blur();
  introAborted=true;
  if(!S.playerName) S.playerName='むらびと';
  if(!S.villageName) S.villageName='うみかぜ村';
  if(S.tentSpot<0){ S.tentSpot=0; }
  if(!S.loan&&!S.introDone) S.loan=10000;
  S.started=true; S.introDone=true; HAS_SAVE=true;
  if(!S.tools.rod&&!S.tools.net){ S.tools.rod=true; S.tools.net=true; S.tool='rod'; }
  setTool(S.tool);
  placeTent(S.tentSpot);
  sapling.visible=true;
  S.pos=[0,-1.2]; dailyReset(); runDailyPhase2();
  updateStationSign(); applyPlayerLook(); save();
  // 世界を通常状態へ戻す
  trainIn.visible=false; guide.group.visible=false;
  worldGroup.visible=true; interior.visible=false; ui.inside=false;
  villagers.forEach(v=>{ v.group.visible=true; v.wait=rand(0.5,3); v.target=null; });
  bugs.forEach(b=>b.group.visible=!b.caught);
  secretary.group.position.set(-15.6,0,-9.2); secretary.group.rotation.y=0.4;
  if(trainExt.visible) trainExt.position.x=-2;
  player.pos.set(0,0,-1.2); player.angle=0; player.target=null;
  player.group.position.copy(player.pos); player.group.rotation.y=0;
  ui.intro=false; ui.started=true; ui.mode='play';
  $('#dialogue').classList.add('hidden');
  $('#choiceBox').classList.add('hidden');
  $('#nameBox').classList.add('hidden');
  $('#btnSkip').classList.add('hidden');
  $('#fadeBlack').classList.remove('on'); $('#fadeBlack').classList.add('hidden');
  $('#title').classList.add('hidden');
  $('#hud').classList.remove('hidden');
  camPos.set(player.pos.x,12.3,player.pos.z+13.4);
  updateMoney();
  toast(skipped?`${villageName()}へようこそ、${playerName()}村長！`
    :`左上の「森の手帳」を開いてみよう、${playerName()}村長！`,3400);
}
async function beginIntro(){
  introAborted=false;
  ui.intro=true; ui.started=true; ui.mode='intro';
  $('#title').classList.add('hidden');
  $('#hud').classList.add('hidden');
  $('#btnSkip').classList.remove('hidden');
  AudioSys.init();
  applyPlayerLook();
  /* 1. ストーリームービー: 村の全景 */
  worldGroup.visible=true; trainIn.visible=false; guide.group.visible=false;
  player.pos.set(0,0,10); player.group.position.copy(player.pos);
  setVillagersAt([[0,6],[ -4,5],[4,5],[-8,8],[8,8],[0,-8]]);
  setIntroCam(27,21,36,0,1,-4,true);
  introCam.pos.set(-22,15,24); // ゆっくりパン
  if(!await say('どうぶつたちの森',[
    '海辺の丘に、小さな村がある。',
    '今日、その村に新しい村長がやってくるらしい。',
    '物語は、村へ向かう電車の中からはじまる――。',
  ],720)) return;
  await fadeTo(true); if(introAborted) return;
  /* 2. 電車の中: 案内役ミケの質問 */
  worldGroup.visible=false;
  villagers.forEach(v=>v.group.visible=false);
  bugs.forEach(b=>b.group.visible=false);
  trainIn.visible=true; guide.group.visible=true;
  guide.group.position.set(-1.6,0.35,88.85); guide.group.rotation.y=0.25;
  player.pos.set(1.6,0.35,91.35); player.group.position.copy(player.pos);
  player.group.rotation.y=Math.PI-0.25; player.angle=Math.PI;
  setIntroCam(0.4,3.4,97.8,0,1.7,90,true);
  await fadeTo(false); if(introAborted) return;
  AudioSys.door();
  if(!await say('ミケ',[
    'おや、こんにちは。いい旅日和だねえ。',
    'ぼくは車掌のミケ。この電車は、海辺の丘の村へ向かっているよ。',
    'きみも引っ越しかい？よかったら、名前を教えてくれないかな。',
  ],guide.pitch)) return;
  // 名前→名前の印象への受け答えで性別が決まる（本家式）
  let name='';
  while(!name){
    name=await askName('なまえを おしえてね','れい: たいち');
    if(introAborted||!name) return;
    if(!await say('ミケ',[`${name}、か。いい名前だね。覚えたよ。`],guide.pitch)) return;
    const impression=await choose(['カッコイイだろ','カワイイでしょ','違うよ']);
    if(introAborted||impression<0) return;
    if(impression===2){ name=''; continue; } // 入力し直し
    const assumedGirl=impression===1;
    if(!await say('ミケ',[
      assumedGirl?'女の子っぽくて、ピッタリだねえ。':'男らしくて、ピッタリだねえ。',
    ],guide.pitch)) return;
    const confirm=await choose(['ありがとう！',
      assumedGirl?'男なんだけど…':'女なんですけど…']);
    if(introAborted||confirm<0) return;
    S.gender=(assumedGirl!==(confirm===1))?'girl':'boy';
  }
  S.playerName=name; save(); applyPlayerLook();
  player.group.position.copy(player.pos); player.group.rotation.y=Math.PI-0.25;
  if(!await say('ミケ',[
    'そうかそうか。じゃあ、行き先を聞いてもいいかな。',
    'きみが引っ越す村の名前は、なんて言うんだい？',
  ],guide.pitch)) return;
  const vname=await askName('村の名前を おしえてね','れい: うみかぜ');
  if(introAborted||!vname) return;
  S.villageName=vname.replace(/村$/,'')+'村'; save(); updateStationSign();
  if(!await say('ミケ',[
    `${S.villageName}かあ。海の風が気持ちいい、いい村だよ。`,
    'もうすぐ着くから、少しだけおしゃべりしよう。',
    'きみの好きな季節は、いつだい？',
  ],guide.pitch)) return;
  const season=await choose(['はる','なつ','あき','ふゆ']);
  if(introAborted||season<0) return;
  S.hairColor=[0x8a5a3c,0x3a2a1e,0xb06a2a,0xd8d8e0][season];
  if(!await say('ミケ',['なるほどね。じゃあ、海と山、どっちが好きだい？'],guide.pitch)) return;
  const seaOrHill=await choose(['うみ','やま']);
  if(introAborted||seaOrHill<0) return;
  S.iris=seaOrHill===0?0x2a6a9a:0x3a7a3c;
  if(!await say('ミケ',['ふむふむ。最後に、朝型かい？夜型かい？'],guide.pitch)) return;
  const morning=await choose(['朝型だよ','夜型だよ']);
  if(introAborted||morning<0) return;
  S.skin=morning===0?0xffe3c2:0xf2c49b;
  S.face=(season+morning)%3;
  applyPlayerLook();
  player.group.position.copy(player.pos); player.group.rotation.y=Math.PI-0.25;
  save();
  if(!await say('ミケ',[
    `ありがとう、${name}。きみのことが少し分かった気がするよ。`,
    `おっと、もうすぐ${S.villageName}駅だ。忘れ物はないかい？`,
    'それじゃあ、よい村暮らしを。いってらっしゃい！',
  ],guide.pitch)) return;
  await fadeTo(true); if(introAborted) return;
  /* 3. 駅到着〜歓迎 */
  trainIn.visible=false; guide.group.visible=false;
  worldGroup.visible=true;
  villagers.forEach((v,i)=>v.group.visible=i<3); // 出迎えは住民3人（本家式）
  player.pos.set(2.6,0,-23.6); player.angle=0;
  player.group.position.copy(player.pos); player.group.rotation.y=0;
  secretary.group.position.set(0.4,0,-21.6); secretary.group.rotation.y=Math.PI;
  setVillagersAt([[-3.4,-21.2,Math.PI],[-1.6,-20.6,Math.PI],[2.2,-20.6,Math.PI],
    [4.0,-21.2,Math.PI],[-5.2,-22,Math.PI],[5.8,-22,Math.PI]]);
  trainExt.visible=true; trainExt.position.set(58,0,-28.1); introTrainTarget=-2;
  setIntroCam(6.5,8.5,-14.5,0,1.4,-22.8,true);
  await fadeTo(false); if(introAborted) return;
  await waitMs(2600); if(introAborted) return;
  AudioSys.jingle();
  if(!await say('モカ',[
    `${name}さんですね！${S.villageName}へようこそ。秘書のモカです。`,
    '新しい村長がこの列車で来ると聞いて、みんなでお迎えに来ました！',
  ],secretary.pitch)) return;
  if(!await say('もち',[`わーい！${name}村長だー！待ってたよ！`],880)) return;
  if(!await say('ぽんた',['やあ、ようこそ。急がなくていいからね。'],520)) return;
  if(!await say('モカ',[
    'え？村長じゃない？またまた〜、ご謙遜を。',
    `それでは${name}村長、まずは役場で住民登録をしましょう。こちらへどうぞ！`,
  ],secretary.pitch)) return;
  await fadeTo(true); if(introAborted) return;
  /* 4. 役場〜テント場所決め〜住民登録（誕生日）〜頭金 */
  player.pos.set(-16.4,0,-8.2); player.angle=Math.PI+0.5;
  player.group.position.copy(player.pos); player.group.rotation.y=player.angle;
  secretary.group.position.set(-18,0,-9.6); secretary.group.rotation.y=0.3;
  villagers.forEach(v=>v.group.visible=true);
  setVillagersAt([[-13,-6],[-20,-5],[-12,-10],[-21,-10],[-14,-3],[-22,-7]]);
  setIntroCam(-11.5,8,-1,-17,1.6,-10,true);
  await fadeTo(false); if(introAborted) return;
  if(!await say('モカ',[
    'ここが役場です。村の手続きは、だいたいここでできますよ。',
    '住民登録には住所が必要なんですが、まだお家が無いんですよね。',
    'まずはテントを張る場所を選びましょう。どこがいいですか？',
  ],secretary.pitch)) return;
  const spot=await choose(TENT_SPOTS.map(s=>s.label));
  if(introAborted||spot<0) return;
  S.tentSpot=spot; placeTent(spot); save();
  if(!await say('モカ',[
    `${TENT_SPOTS[spot].label}ですね。いい場所です！テントを張っておきました。`,
    'では住民登録を続けますね。お誕生日を教えてください。',
  ],secretary.pitch)) return;
  const birthday=await askName('たんじょうびを おしえてね','れい: 12/31');
  if(introAborted||!birthday) return;
  S.birthday=birthdayKey(birthday); save();
  if(!await say('モカ',[
    `ありがとうございます。${birthday}ですね。村民カードをお渡しします。`,
    '家を建てるには、頭金として10,000コインを一括でお支払いください。',
    '釣りや虫とり、果物集めで稼いで、役場へ持ってきてくださいね。',
    '最後に、村長就任のセレモニーを広場で行いましょう！',
  ],secretary.pitch)) return;
  await fadeTo(true); if(introAborted) return;
  /* 5. 広場: 村長就任セレモニー・記念樹 */
  player.pos.set(0,0,-2.2); player.angle=Math.PI;
  player.group.position.copy(player.pos); player.group.rotation.y=Math.PI;
  secretary.group.position.set(1.9,0,-3.4); secretary.group.rotation.y=-0.7;
  setVillagersAt([[-3,-0.6],[-1.8,0.6],[1.8,0.6],[3,-0.6],[-4.2,-2.4],[4.2,-2.4]]);
  setIntroCam(0,11.5,13.5,0,1.0,-3.6,true);
  await fadeTo(false); if(introAborted) return;
  if(!await say('モカ',[
    `それでは、${name}村長の就任を記念して、広場に苗木を植えましょう。`,
    'この木が育つように、村も育っていくといいですね。',
  ],secretary.pitch)) return;
  sapling.visible=true; AudioSys.jingle();
  toast('記念樹を植えた！',2600);
  await waitMs(900); if(introAborted) return;
  if(!await say('ひまり',['おめでとー！村長、これからよろしくね！'],990)) return;
  if(!await say('モカ',[
    `これで手続きは完了です。${name}村長、${S.villageName}での暮らしを楽しんでください！`,
    '困ったときは、役場で生活のアドバイスを聞いてくださいね。',
  ],secretary.pitch)) return;
  finishIntro(false);
}
$('#btnSkip').addEventListener('click',()=>{ if(ui.intro) finishIntro(true); });

function resetSaveForNewGame(){
  const keep={timeMode:S.timeMode,fixedHour:S.fixedHour,muted:S.muted,bgmVol:S.bgmVol,seVol:S.seVol};
  S={...JSON.parse(JSON.stringify(DEFAULT_SAVE)),...keep};
  HAS_SAVE=false;
  book.target=null; updateBook(Date.now());
  S.flowers=null;
  // 花を初期配置に戻す（refreshFlowers前に再生成）
  S.flowers=[];
  [[36,8],[38,6],[34,10],[-6.5,11.8],[7.5,12.2],[-13,-1.6],[13,-3.4]].forEach(([bx,bz],bi)=>{
    for(let i=0;i<6;i++)
      S.flowers.push({x:+(bx+rand(-1.8,1.8)).toFixed(1),z:+(bz+rand(-0.9,0.9)).toFixed(1),
        c:(bi+i)%FLOWER_COLORS.length,watered:''});
  });
  refreshFlowers(); setTool(null); applyHomeSize();
  homeGroup.scale.setScalar(1);
  placeTent(-1); sapling.visible=false;
  updateMoney(); refreshPlaced(); updateStationSign();
  player.pos.set(0,0,10); player.angle=Math.PI; player.target=null;
  player.group.position.copy(player.pos);
  save();
}
async function startNewGame(){
  if(ui.started) return;
  AudioSys.init(); AudioSys.pop();
  if(HAS_SAVE){
    const ok=await confirmBox(
      `${playerName()}村長の${villageName()}の記録が残っています。\nはじめからやり直すと、今の記録は消えてしまいます。\n本当によろしいですか？`);
    if(!ok) return;
  }
  resetSaveForNewGame();
  beginIntro();
}
function startGame(){ // つづきから（テスト・撮影用の即時開始も兼ねる）
  if(ui.started) return;
  ui.started=true; ui.mode='play';
  $('#title').classList.add('hidden');
  $('#hud').classList.remove('hidden');
  AudioSys.init(); AudioSys.door();
  applyPlayerLook(); updateStationSign(); placeTent(S.tentSpot);
  setTool(S.tool); applyHomeSize();
  sapling.visible=!!S.introDone;
  camPos.set(player.pos.x,12.3,player.pos.z+13.4);
  if(S.introDone) toast(`おかえりなさい、${playerName()}村長！`,2800);
  else if(!params.get('autostart')&&!params.get('scene')&&!params.get('test'))
    toast(`${villageName()}へようこそ！`,2800);
}
function refreshTitleMenu(){
  const btn=$('#btnContinue'), info=$('#saveInfo');
  btn.disabled=!HAS_SAVE;
  $('#titleMenu').classList.toggle('hasSave',HAS_SAVE);
  if(HAS_SAVE){
    info.classList.remove('hidden');
    info.textContent=`${playerName()}村長 ・ ${villageName()} ・ ${S.money.toLocaleString()}コイン`;
  }else info.classList.add('hidden');
}
refreshTitleMenu();
$('#btnNew').addEventListener('click',startNewGame);
$('#btnContinue').addEventListener('click',()=>{ if(HAS_SAVE) startGame(); });

/* ---------- テスト用フック（自動検証・スクリーンショット用） ---------- */
window.__HOSHIZORA__={
  get S(){return S;},ui,player,villagers,bugs,pickups,fruitTrees,doors,AudioSys,scene,renderer,camera,
  post,Quality,particles,
  renderInfo(){ return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    quality:Quality.level,fps:Math.round(Quality.fpsEma),pixelRatio:renderer.getPixelRatio()}; },
  start:startGame,startNewGame,beginIntro,finishIntro,talkTo,openPanel,closePanel,enterHouse,exitHouse,
  enterInterior,exitInterior,equipTool,shopCounter,townhallCounter,
  chopTree,waterFlower,plantItem,shootBalloon,spawnBalloon,breedFlowers,
  startFishing,fishingAction,catchBug,shakeTree,digFossil,pickUp,detectAction,
  allTrees,interiors,homeRoom,groundY,isWater,onBridge,onPier,nearWater,
  balloon,TOOLS,HOME_COSTS,WORLD,save,villagerAtHome,
  /* フェーズ2 */
  ITEMS,SPECIES,CLOTHING,PUBLIC_WORKS,ORDINANCES,ACHIEVEMENTS,GUESTS,
  seasonOf,weatherOf,applySeasonWeather,sellPrice,dailyShopStock,todayNotice,eventOf,
  sendLetter,deliverLetters,bankAction,donateWork,doEmote,giveGift,
  maybeOfferQuest,completeQuestIfPossible,questText,travelIsland,startContest,finishContest,
  contest,guestState,refreshGuest,talkGuest,runDailyPhase2,refreshMuseumExhibits,
  checkAchievements,addStat,speciesAvailable,pickFish,fishingPlace,
  setWeather(mode,override){ S.weatherMode=mode; if(override)S.weatherOverride=override;
    applySeasonWeather(); spawnBugs(); save(); },
  setSeason(mode,override){ S.seasonMode=mode; if(override)S.seasonOverride=override;
    applySeasonWeather(); spawnBugs(); save(); },
  forceQuest(villagerId,item,type='fetch'){
    const q={from:villagerId,type,item,to:type==='deliver'?
      villagers.find(v=>v.id!==villagerId).id:null,
      reward:Math.max(400,ITEMS[item].price*3),day:todayStr()};
    S.quests[villagerId]=q; save(); return q;
  },
  finishContestNow(){ contest.endsAt=performance.now()-1; },
  setPos(x,z){ player.pos.set(x,0,z); },
  setHour(h){ S.timeMode='fixed'; S.fixedHour=h; spawnBugs(); },
  state(){ return {mode:ui.mode,intro:ui.intro,inside:ui.inside,money:S.money,bag:{...S.bag},
    pos:[+player.pos.x.toFixed(2),+player.pos.z.toFixed(2)],
    action:currentAction?currentAction.label:null,
    playerName:S.playerName,villageName:S.villageName,gender:S.gender,
    loan:S.loan,tentSpot:S.tentSpot,introDone:S.introDone,birthday:S.birthday||'',
    placed:S.placed.length,friendship:{...S.friendship},dex:Object.keys(S.dex),
    tools:{...S.tools},tool:S.tool,houseLevel:S.houseLevel,
    museum:{...S.museum},flowers:S.flowers?S.flowers.length:0,
    plantedTrees:S.plantedTrees.length,bgmVol:S.bgmVol,seVol:S.seVol,
    saveVersion:S.saveVersion,
    season:seasonOf(),weather:weatherOf(),savings:S.savings,ordinance:S.ordinance,
    publicWorks:JSON.parse(JSON.stringify(S.publicWorks)),
    achievements:Object.keys(S.achievements).length,
    lettersUnread:S.letters.filter(l=>!l.read).length,letters:S.letters.length,
    islandCoins:S.islandCoins,onIsland:ISLAND_ON,contest:{...contest},
    quests:JSON.parse(JSON.stringify(S.quests)),clothing:JSON.parse(JSON.stringify(S.clothing)),
    stats:{...S.stats},dexCount:{...S.dexCount},movedOut:{...S.movedOut},
    guest:guestState.id,boardPosts:S.boardPosts.length,contestBest:S.contestBest}; },
};
(function autoScene(){
  if(params.get('quality')!==null){
    Quality.manual=clamp(Math.trunc(+params.get('quality'))||0,0,3); Quality.level=Quality.manual; Quality.apply();
  }
  if(params.get('post')==='0') post.enabled=false;
  const sceneParam=params.get('scene');
  if(params.get('autostart')==='1'||sceneParam){
    S.started=true; // 撮影用: 初回案内を出さない
    startGame();
    if(params.get('hour')) window.__HOSHIZORA__.setHour(+params.get('hour'));
    if(params.get('x')&&params.get('z')) player.pos.set(+params.get('x'),0,+params.get('z'));
    if(sceneParam==="farm"){ player.pos.set(-8,0,3); camPos.set(-8,12.3,16.4); }
    if(sceneParam==="house") enterHouse();
    if(sceneParam==='decorate'){ enterHouse(); openPanel('decorate'); }
    if(sceneParam==='bag'){ addItem('fish_tai'); addItem('bug_ageha'); addItem('fruit_mikan',3); openPanel('bag'); }
    if(sceneParam==='shop') openPanel('shop');
    if(sceneParam==='settings') openPanel('settings');
    if(sceneParam==='dex') openPanel('dex');
    if(sceneParam==='talk'){ const v=villagers[0]; v.pos.set(-2.2,0,4.8); v.target=null; v.wait=99;
      player.pos.set(-1.3,0,6.7); camPos.set(-1.8,12.3,20.1); talkTo(v); }
    if(sceneParam==='fish'){
      player.pos.set(0,0,16.8); player.angle=0;
      const w=nearWater(player.pos.x,player.pos.z); if(w) startFishing(w);
    }
    if(sceneParam&&sceneParam.startsWith('inside_')) enterInterior(sceneParam.slice(7));
    if(sceneParam==='museum') enterInterior('museum');
    if(sceneParam==='shoproom') enterInterior('shop');
    if(sceneParam==='townhallroom') enterInterior('townhall');
    if(sceneParam==='tools'){ Object.keys(TOOLS).forEach(id=>S.tools[id]=true); openPanel('tools'); }
    if(sceneParam==='balloon'){ spawnBalloon(); balloon.pos.set(player.pos.x+3,7,player.pos.z-4);
      balloon.group.position.copy(balloon.pos); balloon.timer=999; }
    if(sceneParam==='west'){ player.pos.set(-34,0,10); camPos.set(-34,12.3,23.4); }
    if(sceneParam==='east'){ player.pos.set(36,0,-2); camPos.set(36,12.3,11.4); }
    if(sceneParam==='hill'){ player.pos.set(-8,0,-34); camPos.set(-8,14,-20); }
    if(sceneParam==='camp'){ player.pos.set(-35,0,-11); camPos.set(-35,12.3,2.4); }
    if(sceneParam==='pier'){ player.pos.set(31,0,20); camPos.set(31,12.3,33); }
    if(sceneParam==='stick'){
      const base=$('#stickBase');
      base.style.left='110px'; base.style.top='620px'; base.classList.remove('hidden');
      $('#stickKnob').style.transform='translate(calc(-50% + 34px), calc(-50% - 30px))';
    }
  }
  if(params.get('test')==='1'){
    const log=[]; const ok=(name,cond)=>log.push((cond?'PASS ':'FAIL ')+name);
    startGame();
    ok('start',ui.started&&ui.mode==='play');
    window.__HOSHIZORA__.setHour(10);
    player.pos.set(0,0,16.8);
    ok('nearWater',!!nearWater(player.pos.x,player.pos.z));
    const w=nearWater(player.pos.x,player.pos.z); startFishing(w);
    ok('fishingCast',fishing.state==='cast');
    fishing.state='bite'; fishingAction();
    ok('fishCaught',Object.keys(S.bag).some(id=>ITEMS[id].kind==='fish'));
    const v=villagers[0]; player.pos.set(v.pos.x,0,v.pos.z+1.6);
    talkTo(v); ok('dialogue',ui.mode==='dialogue');
    for(let i=0;i<16&&ui.mode==='dialogue';i++) advanceDialogue();
    ok('dialogueEnd',ui.mode==='play');
    ok('friendship',(S.friendship[v.id]||0)>=1);
    const tree=fruitTrees.find(t=>t.hasFruit);
    player.pos.set(tree.x,0,tree.z+1.6); shakeTree(tree);
    ok('shakeTree',!tree.hasFruit&&fallingFruits.length===3);
    S.tools.rod=S.tools.net=S.tools.shovel=true; equipTool('shovel');
    const flush=()=>{ updateToolAnim(0.5); updateToolAnim(0.6); };
    const pk=pickups.find(p=>p.dig&&!p.buried&&!p.taken);
    if(pk){ player.pos.set(pk.x,0,pk.z+1); digFossil(pk); flush();
      ok('fossil',FOSSIL_KINDS.some(id=>(S.bag[id]||0)>=1)); }
    enterHouse(); ok('inside',ui.inside&&interior.visible);
    S.placed.push({id:'chair',x:2,z:-1,rot:0}); refreshPlaced();
    ok('placed',placedGroup.children.length>=1);
    exitHouse(); ok('outside',!ui.inside);
    openPanel('shop'); ok('shopPanel',ui.panelKind==='shop');
    const before=S.money;
    const sellBtn=document.querySelector('[data-sell]');
    if(sellBtn){ sellBtn.click(); ok('sell',S.money>before); } else ok('sell',false);
    closePanel();
    // --- フェーズ1 ---
    ok('worldExpanded',WORLD.maxX-WORLD.minX>=88&&WORLD.minZ<=-44);
    ok('bridgeWest',onBridge(-28,-20.5)&&onBridge(31,-20.5)&&onBridge(24,-28));
    ok('pier',onPier(31,20)&&!isWater(31,20));
    ok('streamWater',isWater(24,-34)&&isWater(-34,6));
    ok('hillHeight',groundY(-8,-36)>1.5&&groundY(0,6)===0);
    ['villager_mochi','villager_ponta','villager_himari','villager_gon','villager_yuki','villager_miso',
     'shop','townhall','museum'].forEach(id=>{
      enterInterior(id);
      ok('enter_'+id,ui.inside===id);
      exitInterior();
      ok('exit_'+id,!ui.inside);
    });
    // 道具購入・装備
    S.money+=10000; updateMoney();
    openPanel('shop');
    const buyBtn=document.querySelector('[data-buytool="axe"]');
    if(buyBtn&&!buyBtn.disabled){ buyBtn.click(); ok('buyTool',S.tools.axe&&S.tool==='axe'); }
    else ok('buyTool',!!S.tools.axe); // 既所持セーブでも通す
    closePanel();
    equipTool('rod'); ok('equipRod',S.tool==='rod');
    // オノで木を切る
    const ct=allTrees.find(t=>t.choppable&&!t.felled);
    if(ct){ equipTool('axe'); chopTree(ct); flush(); ok('chop',(ct.hits||0)>=1||ct.felled); }
    else ok('chop',false);
    // ジョウロ
    S.tools.watering=true; equipTool('watering');
    if(S.flowers.length){ waterFlower(S.flowers[0]); flush(); ok('water',S.flowers[0].watered===todayStr()); }
    else ok('water',false);
    // 種を植える
    player.pos.set(36,0,9);
    const fc=S.flowers.length; addItem('seed'); plantItem('seed');
    ok('plantSeed',S.flowers.length===fc+1);
    // パチンコ風船
    S.tools.slingshot=true; equipTool('slingshot');
    spawnBalloon(); balloon.pos.set(player.pos.x+2,7,player.pos.z-2);
    shootBalloon(); flush(); ok('balloonShoot',balloon.falling===true);
    // 博物館寄贈
    addItem('fossil'); openPanel('museum');
    const donBtn=document.querySelector('[data-donate="fossil"]');
    if(donBtn){ donBtn.click(); ok('donate',!!S.museum.fossil); } else ok('donate',false);
    closePanel();
    // 増築
    S.loan=0; S.houseLevel=1; S.money+=HOME_COSTS[2];
    enterInterior('townhall'); townhallCounter();
    ok('expandHouse',S.houseLevel===2&&homeRoom().w>11);
    for(let i=0;i<6&&ui.mode==='dialogue';i++) advanceDialogue();
    exitInterior();
    // 音量設定
    S.bgmVol=20; S.seVol=60; AudioSys.applyVolumes();
    ok('volumes',S.bgmVol===20&&S.seVol===60);
    window.__HOSHIZORA__.setHour(21);
    ok('nightPhase',phaseOf(gameHour()).key==='night');
    // --- フェーズ2 ---
    const fishKinds=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='fish');
    const bugKinds=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='bug');
    ok('fish32',fishKinds.length===32);
    ok('bug32',bugKinds.length===32);
    ok('fossil12',FOSSIL_KINDS.length===12);
    ok('speciesMeta',fishKinds.every(id=>SPECIES[id])&&bugKinds.every(id=>SPECIES[id]));
    window.__HOSHIZORA__.setSeason('fixed','winter');
    window.__HOSHIZORA__.setWeather('fixed','snow');
    ok('winterSnow',seasonOf()==='winter'&&weatherOf()==='snow');
    ok('snowBugsFew',bugs.length<=3);
    window.__HOSHIZORA__.setSeason('fixed','summer');
    window.__HOSHIZORA__.setWeather('fixed','rain');
    ok('summerRain',seasonOf()==='summer'&&weatherOf()==='rain');
    ok('hotSellPrice',sellPrice(dailyShopStock().hot)===ITEMS[dailyShopStock().hot].price*2||
      S.ordinance==='beauty');
    ok('dailyStock',dailyShopStock().furniture.length===5&&dailyShopStock().clothing.length===4);
    // おつかい
    const qv=villagers[1];
    window.__HOSHIZORA__.forceQuest(qv.id,'fruit_mikan');
    addItem('fruit_mikan');
    const moneyBeforeQ=S.money;
    const qLines=completeQuestIfPossible(qv);
    ok('questComplete',!!qLines&&S.money>moneyBeforeQ&&!S.quests[qv.id]);
    // 手紙
    sendLetter(villagers[2].id,0);
    S.sentLetters[S.sentLetters.length-1].day='2000-01-01';
    const arrived=deliverLetters();
    ok('letterReply',arrived>=1&&S.letters.length>=1);
    // 服・髪
    S.money+=5000; updateMoney(); openPanel('shop');
    const clothBtn=document.querySelector('[data-buycloth]');
    if(clothBtn){ clothBtn.click();
      ok('buyClothing',S.clothing.owned.length>=1&&
        (!!S.clothing.shirt||!!S.clothing.hat)); }
    else ok('buyClothing',false);
    const hairBtn=document.querySelector('[data-hair="long"]');
    if(hairBtn){ hairBtn.click(); ok('hairStyle',S.clothing.hairStyle==='long'); }
    else ok('hairStyle',false);
    closePanel();
    // 貯金・ローン一部返済
    const moneyBeforeBank=S.money;
    bankAction('dep1000');
    ok('deposit',S.savings>=1000&&S.money===moneyBeforeBank-1000);
    bankAction('wd1000');
    ok('withdraw',S.money===moneyBeforeBank);
    // 条例
    S.ordinance='beauty'; save();
    ok('ordinanceBeauty',sellPrice('shell')>=Math.floor(ITEMS.shell.price*1.1));
    S.ordinance=null; save();
    // 公共事業
    S.money+=20000; updateMoney();
    donateWork('bench2',8000);
    ok('publicWork',!!S.publicWorks.built.bench2&&
      publicWorkGroup.children.some(c=>c.userData.workId==='bench2'));
    // 掲示板
    openPanel('board');
    const boardInput=$('#boardInput');
    if(boardInput){ boardInput.value='テスト投稿'; $('#boardPost').click();
      ok('boardPost',S.boardPosts.some(p=>p.text==='テスト投稿')); }
    else ok('boardPost',false);
    closePanel();
    // 実績
    addStat('quest',5);
    ok('achievement',Object.keys(S.achievements).length>=1);
    // 図鑑・地図・手紙パネル
    openPanel('dex'); ok('dexPanel',ui.panelKind==='dex'); closePanel();
    openPanel('map'); ok('mapPanel',ui.panelKind==='map'&&!!document.querySelector('.mapSvg')); closePanel();
    openPanel('mail'); ok('mailPanel',ui.panelKind==='mail'); closePanel();
    openPanel('badges'); ok('badgesPanel',ui.panelKind==='badges'); closePanel();
    // 島（非同期の往復はQAで実操作、ここでは状態遷移の部品を確認）
    ok('islandDigSpots',islandDigSpots.length>=6);
    ok('contestStart',(()=>{ startContest('fish'); contestCount('fish');
      const good=contest.active&&contest.count===1; contest.active=false; return good; })());
    ok('saveV4',S.saveVersion===4&&!!S.publicWorks&&!!S.clothing);
    save();
    const raw=localStorage.getItem(SAVE_KEY);
    ok('save',!!raw&&JSON.parse(raw).money===S.money);
    const el=$('#testlog'); el.classList.remove('hidden');
    el.textContent=log.join('\n')+'\nSTATE '+JSON.stringify(window.__HOSHIZORA__.state());
    document.title='TESTDONE';
  }
})();
