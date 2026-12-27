import * as THREE from 'three';
import { setAnisotropy, groundTexture, woodTexture, roofTexture, stuccoTexture,
  barkTexture, leafTexture, fabricTexture, stoneTexture, wallpaperTexture, floorTexture,
  signTexture, doorTexture, softCircleTexture, cloudTexture, grassBladeTexture,
  PostFX, createParticles, iconSvg, itemIconSvg } from './gfx.js';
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
};
const FURNITURE = {
  chair:{name:'まるいす',icon:'🪑',price:600},
  table:{name:'きのテーブル',icon:'🟫',price:900},
  lamp:{name:'ほしランプ',icon:'⭐',price:1200},
  plant:{name:'はちうえ',icon:'🪴',price:500},
  rug:{name:'まるラグ',icon:'🟠',price:700},
  shelf:{name:'ほんだな',icon:'📚',price:1500},
  bed:{name:'ふかふかベッド',icon:'🛏️',price:2000},
  tv:{name:'ちいさなテレビ',icon:'📺',price:1800},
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
const SAVE_KEY='hoshizora_mura_v1';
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
};
let S = JSON.parse(JSON.stringify(DEFAULT_SAVE));
let HAS_SAVE=false;
try{ const raw=localStorage.getItem(SAVE_KEY);
  if(raw){ S={...S,...JSON.parse(raw)}; HAS_SAVE=!!S.started; } }catch(e){}
const playerName=()=>S.playerName||'むらびと';
const villageName=()=>S.villageName||'うみかぜ村';
let saveTimer=null;
function save(){
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){}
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

/* ---------- サウンド（フリー素材BGM/SE＋どうぶつ語ボイス） ----------
   BGM/SE出典は docs/graphics-research.md クレジット表と README 参照。
   素材が読み込めない場合は従来シンセへ自動フォールバックする。 */
const AudioSys = {
  ctx:null, master:null, bgmTimer:null, bgmStep:0, muted:false,
  buffers:{}, bgmNodes:{}, bgmKey:null, voice:null,
  BGM_FILES:{morning:'assets/audio/bgm_morning.ogg',day:'assets/audio/bgm_day.ogg',
    evening:'assets/audio/bgm_evening.ogg',night:'assets/audio/bgm_night.ogg',
    shop:'assets/audio/bgm_shop.ogg',indoor:'assets/audio/bgm_morning.ogg'},
  SE_FILES:{coin:'assets/audio/se_coin.ogg',jingle:'assets/audio/se_jingle.ogg',
    pop:'assets/audio/se_pop.ogg',door:'assets/audio/se_door.ogg',
    step:'assets/audio/se_step.ogg',talk:'assets/audio/se_talk.ogg'},
  init(){
    if(this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext||window.webkitAudioContext; if(!AC) return;
    this.ctx=new AC();
    this.master=this.ctx.createGain(); this.master.gain.value=0.9;
    const comp=this.ctx.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(this.ctx.destination);
    this.bgmGain=this.ctx.createGain(); this.bgmGain.gain.value=0.34; this.bgmGain.connect(this.master);
    this.seGain=this.ctx.createGain(); this.seGain.gain.value=0.8; this.seGain.connect(this.master);
    this.voice=new VoiceEngine(()=>this.ctx,()=>this.seGain);
    this.voice.loadBank();
    this.loadSE();
    this.startAmbience(); this.startBgmFiles();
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
      const key=(typeof ui!=='undefined'&&ui.panelKind==='shop')?'shop'
        :(typeof ui!=='undefined'&&ui.inside)?'indoor':phaseOf(gameHour()).key;
      if(key!==this.bgmKey && !document.hidden){
        try{
          const buf=await this.loadBuffer(this.BGM_FILES[key]);
          if(this.bgmKey===key) return;
          const src=this.ctx.createBufferSource(); src.buffer=buf; src.loop=true;
          const g=this.ctx.createGain(); g.gain.value=0;
          src.connect(g); g.connect(this.bgmGain); src.start();
          const t=this.ctx.currentTime;
          g.gain.linearRampToValueAtTime(this.muted?0:0.85,t+2.2);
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
      // ミュート切替に追随
      const node=this.bgmNodes[this.bgmKey];
      if(node) node.gain.gain.setTargetAtTime(this.muted?0:0.85,this.ctx.currentTime,0.3);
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
  level:params.get('quality')!==null?clamp(+params.get('quality'),0,3):0, // 0=最高 1 2 3=最低
  ratios:[Math.min(devicePixelRatio||1,2),Math.min(devicePixelRatio||1,1.6),1.25,1],
  fpsEma:60, cooldown:0, manual:null,
  ratio(){ return this.ratios[this.level]; },
  apply(){
    const r=this.ratio();
    renderer.setPixelRatio(r);
    resize();
    post.bloom=[0.55,0.45,0.3,0][this.level];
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
post.bloom=[0.55,0.45,0.3,0][Quality.level];
let grassMesh=null, grassTotal=0;
function resize(){
  const w=innerWidth,h=innerHeight;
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
/* 全マテリアル共通の質感強化:
   地面湾曲 + ワールド座標ノイズの微細な色むら + 柔らかいリムライト（粘土の縁の光）
   参考技法: toon/rim shader事例（docs/graphics-research.md）を自前実装 */
function bendify(mat,opts={}){
  const detail=opts.detail??0.055, rim=opts.rim??0.16, wind=opts.wind??0;
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uFocusZ=bendUniform;
    sh.uniforms.uBendAmt=bendAmtUniform;
    sh.uniforms.uTime=timeUniform;
    sh.vertexShader=('uniform float uFocusZ;\nuniform float uBendAmt;\nuniform float uTime;\n'+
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
         }`:''}
         vec4 wp4 = modelMatrix * vec4(transformed,1.0);
         #ifdef USE_INSTANCING
           wp4 = modelMatrix * instanceMatrix * vec4(transformed,1.0);
         #endif
         vWPos = wp4.xyz;
         float dz = uFocusZ - wp4.z;
         if(dz > 0.0) transformed.y -= dz*dz*0.0031*uBendAmt;`);
    sh.fragmentShader=('varying vec3 vWPos;\nvarying vec3 vWNormal;\n'+sh.fragmentShader)
      .replace('#include <color_fragment>',
        `#include <color_fragment>
         {
           vec2 np = vWPos.xz * 2.6 + vWPos.yy * 1.3;
           float n1 = fract(sin(dot(floor(np), vec2(127.1,311.7))) * 43758.5453);
           float n2 = fract(sin(dot(floor(np*3.7), vec2(269.5,183.3))) * 28001.8384);
           diffuseColor.rgb *= 1.0 + (n1 - 0.5) * ${detail.toFixed(3)} + (n2 - 0.5) * ${(detail*0.6).toFixed(3)};
         }`)
      .replace('#include <opaque_fragment>',
        `{
           vec3 V = normalize(cameraPosition - vWPos);
           float fres = pow(1.0 - clamp(dot(normalize(vWNormal), V), 0.0, 1.0), 3.0);
           outgoingLight += fres * ${rim.toFixed(3)} * diffuseColor.rgb * 1.6;
         }
         #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'bend'+detail+'_'+rim+'_'+wind;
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
const SPHERE=new THREE.SphereGeometry(1,16,12);
const SPHERE_LOW=new THREE.SphereGeometry(1,10,8);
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
const WORLD={minX:-26,maxX:26,minZ:-30,maxZ:24};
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
  const geo=new THREE.PlaneGeometry(90,95,96,96);
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i)-4;
    pos.setZ(i,z);
    // 北の丘をなだらかに盛る（見た目のみ、歩行は平面判定）
    let y=0;
    if(z<-24) y=Math.min(2.6,(-24-z)*0.22);
    if(Math.abs(x)>27) y+=(Math.abs(x)-27)*0.10;
    if(z>18.2) y-=(z-18.2)*0.16; // 海へ沈む砂浜
    pos.setY(i,y);
  }
  geo.computeVertexNormals();
  const gtex=groundTexture();
  const ground=new THREE.Mesh(geo,bendify(new THREE.MeshStandardMaterial({
    map:gtex,bumpMap:gtex,bumpScale:0.55,roughness:0.98,
  }),{detail:0.028,rim:0.05}));
  ground.receiveShadow=true; worldGroup.add(ground);
}
/* 海（南）＋ 川（北）＋ 池 */
const waterUniforms={uTime:timeUniform,uDeep:{value:new THREE.Color(0x1f7fb8)},
  uShallow:{value:new THREE.Color(0x63c7e0)},uNight:{value:0},uSunDir:{value:new THREE.Vector3(0.4,0.8,0.3)}};
function waterMat(kind=0){
  return new THREE.ShaderMaterial({transparent:true,
    uniforms:{...waterUniforms,uKind:{value:kind}},
    vertexShader:`varying vec3 vWp; uniform float uTime;
      void main(){
        vec3 p=position;
        vec4 wp=modelMatrix*vec4(p,1.0);
        wp.y += sin(wp.x*1.3+uTime*1.7)*sin(wp.z*1.6-uTime*1.3)*0.035;
        vWp=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:`varying vec3 vWp;
      uniform float uTime,uNight,uKind;
      uniform vec3 uDeep,uShallow,uSunDir;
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
        if(uKind<0.5) shore=vWp.z-17.35;
        else if(uKind<1.5) shore=1.95-abs(vWp.z+20.5);
        else if(uKind<2.5) shore=4.65-length(vWp.xz-vec2(-17.0,10.0));
        else shore=9.0;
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
        float foamBand=smoothstep(0.85,0.12,shore)*(0.55+0.45*sin(shore*7.0-uTime*2.3+n2*3.0));
        float foam=smoothstep(0.62,0.95,foamBand+n3*0.35)*step(0.0,shore+0.4);
        col=mix(col,vec3(0.99),clamp(foam,0.0,1.0)*0.85);
        col=mix(col,col*vec3(0.3,0.42,0.68)+vec3(0.02,0.03,0.07),uNight);
        float alpha=mix(0.94,0.78,shallowK)+foam*0.2;
        gl_FragColor=vec4(col,clamp(alpha,0.0,0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
}
{
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(150,48,48,16),waterMat(0));
  sea.rotation.x=-Math.PI/2; sea.position.set(0,0.02,40); worldGroup.add(sea);
  const river=new THREE.Mesh(new THREE.PlaneGeometry(76,4.1,48,4),waterMat(1));
  river.rotation.x=-Math.PI/2; river.position.set(0,0.04,-20.5); worldGroup.add(river);
  const pond=new THREE.Mesh(new THREE.CircleGeometry(4.65,44),waterMat(2));
  pond.rotation.x=-Math.PI/2; pond.position.set(-17,0.04,10); worldGroup.add(pond);
  // 池のふち
  const rim=mesh(new THREE.TorusGeometry(4.6,0.32,10,40),clay(0xdcc794),-17,0.05,10);
  rim.rotation.x=Math.PI/2; rim.scale.z=0.45; worldGroup.add(rim);
}
/* 橋 */
{
  const g=new THREE.Group(); const wood=clay(0xa9743f), wood2=clay(0xc08a4e);
  for(let i=0;i<9;i++){
    const t=i/8, z=lerp(-23,-18,t), y=Math.sin(t*Math.PI)*0.85;
    const plank=box(i%2?wood:wood2,3.4,0.22,0.72,0,y+0.25,z);
    plank.rotation.x=Math.cos(t*Math.PI)*-0.42; g.add(plank);
  }
  [-1.75,1.75].forEach(x=>{
    for(let i=0;i<5;i++){ const t=i/4;
      g.add(cyl(wood,0.11,1.0,x,Math.sin(t*Math.PI)*0.85+0.75,lerp(-22.8,-18.2,t))); }
    const rail=box(wood2,0.16,0.16,5.4,x,1.55,-20.5); g.add(rail);
  });
  worldGroup.add(g);
}
function isWater(x,z){
  if(z>17.4) return true;                       // 海
  if(Math.abs(z+20.5)<1.9 && Math.abs(x)>2.1) return true; // 川（橋以外）
  if(Math.hypot(x+17,z-10)<4.7) return true;    // 池
  return false;
}
function nearWater(x,z){
  for(const [dx,dz] of [[0,1.6],[0,-1.6],[1.6,0],[-1.6,0],[1.1,1.1],[-1.1,1.1],[1.1,-1.1],[-1.1,-1.1]])
    if(isWater(x+dx,z+dz)) return {x:x+dx,z:z+dz};
  return null;
}

/* ---------- 木・果物 ---------- */
const fruitTrees=[]; // {x,z,item,group,fruits:[mesh],hasFruit}
function makeTree(x,z,opts={}){
  const g=new THREE.Group(); g.position.set(x,0,z);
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
      b.geometry=lumpy(new THREE.SphereGeometry(1,18,13),0.075,x*3+i*7);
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
  if(opts.fruit){
    g.userData.noMerge=true;
    const fruits=[];
    const fc=opts.fruit==='fruit_mikan'?0xf58a2a:opts.fruit==='fruit_ringo'?0xe5453c:0xf6a8bc;
    const fruitMat=bendify(new THREE.MeshStandardMaterial({color:fc,roughness:0.32}),{rim:0.3,detail:0.02});
    for(let i=0;i<3;i++){
      const a=rand(TAU);
      const fg=new THREE.Group();
      fg.position.set(Math.cos(a)*1.5,rand(2.35,3.15),Math.sin(a)*1.5);
      const f=ball(fruitMat,0.27,0.26,0.27,0,0,0); fg.add(f);
      fg.add(cyl(clay(0x6e4f33),0.035,0.22,0,0.3,0));
      const lf=ball(leafMat(0x4fae52),0.2,0.06,0.11,0.16,0.36,0); lf.rotation.z=-0.5; fg.add(lf);
      const hl=ball(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.55}),
        0.07,0.1,0.04,-0.11,0.12,0.22); hl.castShadow=false; fg.add(hl);
      g.add(fg); fruits.push(fg);
    }
    fruitTrees.push({x,z,item:opts.fruit,group:g,fruits,hasFruit:true,shakeT:0});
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
/* 丘の上の大木（シンボルツリー） */
{
  const g=makeTree(0,-27.5,{});
  g.scale.setScalar(1.85);
}
/* 草・花（クロスクワッド草＋花びら花・インスタンシング・風シェーダ） */
{
  const dummy=new THREE.Object3D(), col=new THREE.Color();
  const onGrass=(x,z)=>!isWater(x,z)&&z<15.2&&Math.hypot(x,z-2)>6.3&&
    !(Math.abs(x)<2.1&&z>-24&&z<17)&&!(Math.abs(z+7)<1.9&&Math.abs(x)<19)&&
    !(Math.abs(z-4)<1.8&&Math.abs(x)<19);
  // 草: 2枚交差クワッド＋アルファ草テクスチャ、頂点シェーダで風に揺れる
  const quad1=new THREE.PlaneGeometry(0.85,0.62); quad1.translate(0,0.3,0);
  const quad2=quad1.clone(); quad2.rotateY(Math.PI/2);
  const bladeGeo=mergeGeos([quad1,quad2]);
  const GRASS_N=6500;
  const grassMat=bendify(new THREE.MeshStandardMaterial({
    map:grassBladeTexture(),alphaTest:0.42,side:THREE.DoubleSide,roughness:1,
  }),{wind:0.09,detail:0.02,rim:0.3});
  const grass=new THREE.InstancedMesh(bladeGeo,grassMat,GRASS_N);
  let placed=0,guard=0;
  while(placed<GRASS_N&&guard++<90000){
    // 村の中心ほど濃く
    const x=rand(-28,28),z=rand(-29,16);
    if(!onGrass(x,z)) continue;
    dummy.position.set(x,0,z);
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
  const FLOWER_N=340;
  const petalGeo=new THREE.SphereGeometry(1,10,7); petalGeo.scale(0.13,0.045,0.19);
  const petals=new THREE.InstancedMesh(petalGeo,
    bendify(new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.75}),{rim:0.25,detail:0.02}),FLOWER_N*5);
  const centerGeo=new THREE.SphereGeometry(0.085,10,8); centerGeo.scale(1,0.62,1);
  const centers=new THREE.InstancedMesh(centerGeo,clay(0xffd94d),FLOWER_N);
  const stemGeo=new THREE.CylinderGeometry(0.028,0.042,0.42,6); stemGeo.translate(0,0.21,0);
  const stems=new THREE.InstancedMesh(stemGeo,clay(0x4f9e4d),FLOWER_N);
  const leafGeo=new THREE.SphereGeometry(1,8,6); leafGeo.scale(0.16,0.04,0.09);
  const fleaves=new THREE.InstancedMesh(leafGeo,clay(0x5fb357),FLOWER_N*2);
  const petalCols=[0xff8fab,0xffd166,0xffffff,0xc39bd3,0xff6b6b,0x7fd4e8,0xffa8c5,0xf6e27a];
  placed=0; guard=0;
  while(placed<FLOWER_N&&guard++<20000){
    // 花壇の近くに寄せる
    let x,z;
    if(Math.random()<0.45){
      const bed=pick([[-6.5,11.8],[7.5,12.2],[-13,-1.6],[13,-3.4],[-15,8.6],[15,7.6],[-8,-10.4],[9,-11.4]]);
      x=bed[0]+rand(-1.7,1.7); z=bed[1]+rand(-0.75,0.75);
    }else{ x=rand(-25,25); z=rand(-26,15); }
    if(!onGrass(x,z)&&Math.random()<0.7) continue;
    if(isWater(x,z)) continue;
    const s=rand(0.85,1.45), rot=rand(TAU), pc=pick(petalCols);
    dummy.position.set(x,0,z); dummy.rotation.set(0,rot,0); dummy.scale.set(s,s,s);
    dummy.updateMatrix(); stems.setMatrixAt(placed,dummy.matrix);
    dummy.position.set(x,0.44*s,z); dummy.updateMatrix();
    centers.setMatrixAt(placed,dummy.matrix);
    for(let k=0;k<5;k++){
      const a=rot+k/5*TAU;
      dummy.position.set(x+Math.cos(a)*0.16*s,0.42*s,z+Math.sin(a)*0.16*s);
      dummy.rotation.set(0.35,-a+Math.PI/2,0);
      dummy.scale.set(s,s,s); dummy.updateMatrix();
      petals.setMatrixAt(placed*5+k,dummy.matrix);
      petals.setColorAt(placed*5+k,col.set(pc).offsetHSL(0,0,rand(-0.03,0.03)));
    }
    for(let k=0;k<2;k++){
      const a=rot+k*2.4+0.8;
      dummy.position.set(x+Math.cos(a)*0.14*s,0.16*s,z+Math.sin(a)*0.14*s);
      dummy.rotation.set(0.5,-a,0.4); dummy.scale.set(s,s,s); dummy.updateMatrix();
      fleaves.setMatrixAt(placed*2+k,dummy.matrix);
    }
    placed++;
  }
  petals.count=placed*5; centers.count=placed; stems.count=placed; fleaves.count=placed*2;
  worldGroup.add(petals,centers,stems,fleaves);

  // 低木・茂み
  const bushSpots=[[-10,2.5],[10.5,1.5],[-4,-4.8],[5,-5.2],[-18,-13],[18,-12],[-21,10],[21,9],
    [-11,-18],[12,-18.2],[-3,14.6],[4.2,14.4],[-15.5,-8.5],[16,-6],[0,-25.5],[-19,15],[20,15.2]];
  bushSpots.forEach(([x,z],bi)=>{
    const g=new THREE.Group(); g.position.set(x,0,z);
    const n=randi(3,5);
    for(let i=0;i<n;i++){
      const b=ball(leafMat(pick([0x3f9448,0x4fae52,0x5fbc5a])),
        rand(0.65,1.0),rand(0.55,0.85),rand(0.65,1.0),rand(-0.7,0.7),rand(0.45,0.8),rand(-0.55,0.55));
      b.geometry=lumpy(new THREE.SphereGeometry(1,20,14),0.08,bi*5+i);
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
  const g=new THREE.Group(); g.position.set(x,0,z); g.userData.noMerge=true; build(g);
  worldGroup.add(g); const p={x,z,item,group:g,taken:false}; pickups.push(p); return p;
}
[[-9,16.8],[3,17.2],[12,16.6],[19,17.1],[-16,17.3]].forEach(([x,z])=>{
  addPickup(x,z,'shell',g=>{
    const s=ball(clay(0xffe3ec),0.3,0.16,0.26,0,0.1,0); s.rotation.y=rand(TAU); g.add(s);
    g.add(ball(clay(0xffb7cd),0.18,0.1,0.16,0.16,0.12,0.1));
  });
});
[[-20,-10],[14,-14],[-7,12]].forEach(([x,z])=>{
  addPickup(x,z,'kinoko',g=>{
    g.add(cyl(clay(0xfff3dd),0.13,0.3,0,0.15,0));
    const cap=ball(clay(0xe56b6f),0.34,0.22,0.34,0,0.36,0); g.add(cap);
    g.add(ball(clay(0xffffff),0.07,0.05,0.07,0.14,0.48,0.1));
    g.add(ball(clay(0xffffff),0.05,0.04,0.05,-0.15,0.45,-0.06));
  });
});
const fossilSpots=[[-12,-10.5],[16,10.5],[-3,-14],[21,-10]];
fossilSpots.forEach(([x,z],i)=>{
  const g=new THREE.Group(); g.position.set(x,0,z); g.userData.noMerge=true;
  const crack=mesh(new THREE.CircleGeometry(0.55,18),new THREE.MeshStandardMaterial({color:0x9a7a52,roughness:1}),0,0.03,0,false);
  crack.rotation.x=-Math.PI/2; crack.receiveShadow=true; g.add(crack);
  for(let j=0;j<3;j++) g.add(ball(clay(0x7d6242),0.16,0.07,0.1,rand(-0.3,0.3),0.05,rand(-0.3,0.3)));
  const sparkle=ball(new THREE.MeshBasicMaterial({color:0xfff2a8}),0.09,0.09,0.09,0,0.5,0);
  sparkle.castShadow=false; g.add(sparkle);
  worldGroup.add(g);
  pickups.push({x,z,item:'fossil',group:g,taken:false,fossilIndex:i,sparkle,dig:true});
});
[[-23,2],[23,11],[-14,-18.5],[24,-14],[10,16]].forEach(([x,z])=>{
  const rock=mesh(lumpy(new THREE.DodecahedronGeometry(rand(0.7,1.1),1),0.08,x),clay(0xa8a29a),x,0.42,z);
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
makeHouse(-6.5,7.5,0xfff1d6,0xe56b6f,{kind:'home',label:'じぶんの家'});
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
  if(i<0||i>=TENT_SPOTS.length){ tentGroup.visible=false; return; }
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
  const g=new THREE.Group(); g.position.set(x,0,z);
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
[[-4.6,-2.6],[4.6,-2.6],[-4.6,6.6],[4.6,6.6],[-2.6,13],[2.6,13],[-2.6,-12],[2.6,-12],[-16,-4.5],[16,-4.5]]
  .forEach(([x,z])=>makeLamp(x,z));
{
  // 噴水（石材＋2段＋しぶきパーティクル）
  const g=new THREE.Group(); g.position.set(0,0,2);
  const stone=stoneMat(0xcfd8dc,[6,1]);
  const basin=cyl(stone,2.55,0.8,0,0.4,0,0.94); g.add(basin);
  const rimT=mesh(new THREE.TorusGeometry(2.48,0.17,12,44),stone,0,0.82,0);
  rimT.rotation.x=Math.PI/2; g.add(rimT);
  const water=new THREE.Mesh(new THREE.CircleGeometry(2.32,40),waterMat(3));
  water.rotation.x=-Math.PI/2; water.position.y=0.74; g.add(water);
  g.add(cyl(stone,0.55,0.5,0,0.95,0,0.8));
  g.add(cyl(stone,0.3,1.35,0,1.75,0,0.62));
  const bowl=cyl(stone,1.12,0.34,0,2.5,0,0.72); g.add(bowl);
  const bowlWater=new THREE.Mesh(new THREE.CircleGeometry(0.92,32),waterMat(3));
  bowlWater.rotation.x=-Math.PI/2; bowlWater.position.y=2.66; g.add(bowlWater);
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
  [[-3.6,4.6,0.7],[3.6,4.6,-0.7],[-2.2,14.8,0],[2.2,-14.6,Math.PI]].forEach(([x,z,ry])=>{
    const bench=new THREE.Group(); bench.position.set(x,0,z); bench.rotation.y=ry;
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
(function mergeStatic(){
  worldGroup.updateMatrixWorld(true);
  const clayMats=new Set([...Object.values(matCache),...Object.values(texMatCache)]);
  const byMat=new Map(), remove=[];
  worldGroup.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!clayMats.has(o.material)) return;
    let p=o; while(p){ if(p.userData&&p.userData.noMerge) return; p=p.parent; }
    // マテリアル×空間チャンク（12m格子）で結合し、視錐台カリングを効かせる
    const wp=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const chunk=Math.floor(wp.x/12)+':'+Math.floor(wp.z/12);
    const key=chunk;
    if(!byMat.has(key)) byMat.set(key,new Map());
    const inner=byMat.get(key);
    if(!inner.has(o.material)) inner.set(o.material,[]);
    inner.get(o.material).push(o); remove.push(o);
  });
  const v=new THREE.Vector3(), nm=new THREE.Matrix3();
  byMat.forEach(inner=>inner.forEach((meshes,mat)=>{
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
  const eyes=[];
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
    brow.rotation.z=ex>0?-0.14:0.14; brow.castShadow=false; head.add(brow);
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
  return {eyes,mouth,mouthOpen,tongue};
}
function setExpression(u,kind){
  if(!u||!u.mouth) return;
  const open=kind==='happy'||kind==='surprise';
  u.mouth.visible=!open;
  if(u.mouthOpen) u.mouthOpen.visible=open;
  if(u.tongue) u.tongue.visible=kind==='happy';
  u.eyes.forEach(e=>{ e.scale.y=kind==='happy'?0.55:1; });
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
  }
  // 影の接地感（コンタクトシャドウ）
  const blob=new THREE.Mesh(new THREE.CircleGeometry(0.62,24),
    new THREE.MeshBasicMaterial({map:softCircleTexture(),color:0x2a4a2a,transparent:true,opacity:0.32,depthWrite:false}));
  blob.rotation.x=-Math.PI/2; blob.position.y=0.025; blob.renderOrder=1; g.add(blob);
  g.userData={body,head,armL,armR,legL,legR,eyes:face.eyes,mouth:face.mouth,
    mouthOpen:face.mouthOpen,tongue:face.tongue,blob};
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
  const outfit=VILLAGER_OUTFITS[v.id]||VILLAGER_OUTFITS.mochi;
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
    mouthOpen:face.mouthOpen,tongue:face.tongue,tail,ears,blob};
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
  const look={
    skin:S.skin, hair:S.hairColor, iris:S.iris,
    hairStyle:girl?(S.face===2?'long':'bob'):'short',
    shirt:girl?[0xff8fab,0xffffff,'dot']:[0x4fb3a9,0xffffff,'leaf'],
    pants:girl?0xe56b6f:0x5b7fb8,
    hat:girl?null:'straw',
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
  }
}

/* 住民AI */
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
const hangouts=[{x:0,z:-1.5},{x:-4,z:5.5},{x:4.5,z:5},{x:-14,z:8},{x:12,z:12.5},{x:0,z:14},{x:-2,z:-13},{x:8,z:-5}];
function villagerGoal(v,h){
  // 生活リズム: 夜は家の前、朝は広場、昼はあちこち
  if(h>=22||h<5.5) return v.homePos;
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
  if(kind==='bug_chou'||kind==='bug_ageha'){
    const col=kind==='bug_chou'?0xffffff:0x3a6fd8;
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
  }else if(kind==='bug_kabuto'){
    g.add(ball(clay(0x5c4230),0.26,0.2,0.36,0,0,0));
    const horn=mesh(new THREE.ConeGeometry(0.08,0.5,8),clay(0x4a3325),0,0.16,0.42);
    horn.rotation.x=1.9; g.add(horn);
  }else if(kind==='bug_tento'){
    g.add(ball(clay(0xe5453c),0.2,0.15,0.22,0,0,0));
    g.add(ball(clay(0x33302e),0.05,0.04,0.05,0.08,0.13,0.05));
    g.add(ball(clay(0x33302e),0.05,0.04,0.05,-0.1,0.12,-0.06));
  }else{ // とんぼ
    g.add(ball(clay(0xe56b6f),0.06,0.06,0.42,0,0,0));
    const wm=new THREE.MeshStandardMaterial({color:0xd8f2fb,transparent:true,opacity:0.65,side:THREE.DoubleSide});
    const wl=ball(wm,0.42,0.02,0.1,-0.4,0.05,0.1), wr=ball(wm,0.42,0.02,0.1,0.4,0.05,0.1);
    wl.castShadow=wr.castShadow=false; g.add(wl,wr);
    g.userData.wings=[wl,wr];
  }
  return g;
}
function spawnBugs(){
  bugs.forEach(b=>scene.remove(b.group)); bugs.length=0;
  const h=gameHour(), night=h>=18.5||h<5;
  const kinds=night?['bug_hotaru','bug_hotaru','bug_kabuto']:['bug_chou','bug_ageha','bug_tento','bug_tonbo','bug_chou'];
  kinds.forEach(kind=>{
    const g=makeBug(kind);
    const x=rand(-20,20),z=rand(-16,14);
    g.position.set(x,rand(0.8,1.6),z);
    scene.add(g);
    bugs.push({kind,group:g,pos:g.position,t:rand(100),center:{x,z},caught:false});
  });
}
spawnBugs();

/* ---------- 家の中（模様替え） ---------- */
const interior=new THREE.Group(); interior.visible=false; scene.add(interior);
const ROOM={w:9,d:8}; // x:-4.5..4.5 z:-4..4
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
function buildFurniture(id){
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

/* ---------- パーティクル（花びら・蛍・煙・噴水） ---------- */
const particles=createParticles();
scene.add(particles.group);
smokeOrigins.slice(0,8).forEach((o,i)=>particles.smoke.uniforms.uOrigins.value[i].copy(o));
particles.fountain.uniforms.uOrigins.value[0].set(0,3.25,2);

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

/* パネル */
function openPanel(kind){
  ui.mode='panel'; ui.panelKind=kind;
  $('#panelWrap').classList.remove('hidden');
  renderPanel();
}
function closePanel(){
  $('#panelWrap').classList.add('hidden');
  if(ui.mode==='panel') ui.mode=ui.inside&&ui.decorateSel!==undefined&&false?'decorate':'play';
  ui.panelKind=null;
}
$('#panelClose').addEventListener('click',()=>{ AudioSys.pop(); closePanel(); });
$('#panelWrap').addEventListener('pointerdown',e=>{ if(e.target.id==='panelWrap') closePanel(); });
function esc(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function renderPanel(){
  const body=$('#panelBody'), title=$('#panelTitle'), kind=ui.panelKind;
  if(kind==='bag'){
    title.innerHTML=iconSvg('bag')+' もちもの';
    const entries=Object.entries(S.bag);
    if(!entries.length){ body.innerHTML='<p class="panelNote">まだ何も持っていないよ。釣りや虫とり、果物集めをしてみよう！</p>'; return; }
    body.innerHTML='<p class="panelNote">お店で売るとコインになるよ。</p><div class="grid">'+
      entries.map(([id,n])=>{ const it=ITEMS[id];
        return `<div class="cell"><div class="ic">${itemIconSvg(id,it.kind)}</div><div class="nm">${esc(it.name)}</div><div class="ct">×${n}・${it.price}コイン</div></div>`;
      }).join('')+'</div>';
  }
  else if(kind==='dex'){
    title.innerHTML=iconSvg('book')+' ずかん';
    const fish=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='fish');
    const bug=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='bug');
    const cell=id=>{ const it=ITEMS[id], got=S.dex[id];
      return `<div class="cell"><div class="ic">${got?itemIconSvg(id,it.kind):itemIconSvg('unknown','bug')}</div><div class="nm">${got?esc(it.name):'？？？'}</div><div class="ct">${got?'つかまえた！':'まだ'}</div></div>`; };
    body.innerHTML=`<div class="secTitle">さかな ${fish.filter(id=>S.dex[id]).length}/${fish.length}</div>
      <div class="grid">${fish.map(cell).join('')}</div>
      <div class="secTitle">むし ${bug.filter(id=>S.dex[id]).length}/${bug.length}</div>
      <div class="grid">${bug.map(cell).join('')}</div>
      <div class="secTitle">住民との仲良し度</div>`+
      villagers.map(v=>{ const f=S.friendship[v.id]||0;
        const hearts='♥'.repeat(Math.min(5,Math.floor(f/3)))+'♡'.repeat(5-Math.min(5,Math.floor(f/3)));
        return `<div class="row"><div class="ic"><span class="icBadge villagerBadge">${esc(v.name[0])}</span></div>
          <div class="grow"><div class="nm">${esc(v.name)}</div><div class="sub">${esc(v.species)}・${{genki:'元気',nonbiri:'のんびり',akarui:'明るい',aniki:'兄貴肌',ottori:'おっとり',kimagure:'気まぐれ'}[v.personality]}</div></div>
          <div class="heart">${hearts}</div></div>`;
      }).join('');
  }
  else if(kind==='shop'){
    title.innerHTML=iconSvg('leaf')+' うみかぜ商店';
    const entries=Object.entries(S.bag);
    const sellTotal=entries.reduce((a,[id,n])=>a+ITEMS[id].price*n,0);
    body.innerHTML=`<p class="panelNote">いらっしゃい！持ち物は買い取るよ。家具は家に置けるよ。所持金 ${S.money.toLocaleString()} コイン</p>
      <div class="secTitle">うる</div>`+
      (entries.length? entries.map(([id,n])=>{ const it=ITEMS[id];
        return `<div class="row"><div class="ic">${itemIconSvg(id,it.kind)}</div><div class="grow"><div class="nm">${esc(it.name)} ×${n}</div>
          <div class="sub">1つ ${it.price} コイン</div></div>
          <button data-sell="${id}">うる</button></div>`; }).join('')
        +`<button class="wideBtn soft" id="sellAll">ぜんぶ売る（${sellTotal.toLocaleString()} コイン）</button>`
        :'<p class="panelNote">売れるものがないみたい。</p>')
      +`<div class="secTitle">かぐを買う</div>`+
      Object.entries(FURNITURE).map(([id,f])=>{
        const owned=S.furniture[id]||0;
        return `<div class="row"><div class="ic">${itemIconSvg(id,'furniture')}</div><div class="grow"><div class="nm">${esc(f.name)}</div>
          <div class="sub">${f.price.toLocaleString()} コイン${owned?`・持ってる ×${owned}`:''}</div></div>
          <button data-buy="${id}" ${S.money<f.price?'disabled':''}>買う</button></div>`; }).join('');
    body.querySelectorAll('[data-sell]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.sell; addItem(id,-1); S.money+=ITEMS[id].price; updateMoney(); save();
      AudioSys.coin(); renderPanel();
    }));
    const sa=$('#sellAll');
    if(sa) sa.addEventListener('click',()=>{
      let total=0; Object.entries(S.bag).forEach(([id,n])=>total+=ITEMS[id].price*n);
      S.bag={}; S.money+=total; updateMoney(); save(); AudioSys.coin();
      toast(`ぜんぶ売って ${total.toLocaleString()} コイン！`); renderPanel();
    });
    body.querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.buy, f=FURNITURE[id];
      if(S.money<f.price) return;
      S.money-=f.price; S.furniture[id]=(S.furniture[id]||0)+1;
      updateMoney(); save(); AudioSys.jingle();
      toast(`${f.name} を買った！家で置けるよ`); renderPanel();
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
      <div class="seg"><button id="sndOn" class="${!AudioSys.muted?'on':''}">音あり</button>
      <button id="sndOff" class="${AudioSys.muted?'on':''}">音なし</button></div>
      <div class="secTitle">あそびかた</div>
      <p class="panelNote">・画面をドラッグすると、触った場所にスティックが出て歩けるよ<br>
      ・タップした場所へ歩くこともできる<br>
      ・右下のボタンで、話す・釣る・虫とり・拾うなどの行動<br>
      ・水辺で釣り、虫の近くで虫とり、果物の木は揺らしてみて<br>
      ・地面のキラキラは化石。掘ってみよう</p>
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
    $('#sndOn').addEventListener('click',()=>{ AudioSys.muted=false; renderPanel(); });
    $('#sndOff').addEventListener('click',()=>{ AudioSys.muted=true; renderPanel(); });
    $('#saveNow').addEventListener('click',()=>{ save(); toast('セーブしたよ！'); AudioSys.pop(); });
    $('#resetSave').addEventListener('click',()=>{
      if(confirm('村のデータを消して最初から始める？')){ localStorage.removeItem(SAVE_KEY); location.reload(); }
    });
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
      +`</div><div class="secTitle">かべがみ</div><div class="seg">`+
      WALLPAPERS.map((w,i)=>`<button data-wall="${i}" class="${S.wallpaper===i?'on':''}">${esc(w.name)}</button>`).join('')
      +`</div><button class="wideBtn soft" id="clearRoom">家具をぜんぶ片付ける</button>`;
    body.querySelectorAll('[data-place]').forEach(b=>b.addEventListener('click',()=>{
      ui.decorateSel=b.dataset.place; closePanel(); ui.mode='decorate';
      toast('置きたい場所をタップしてね'); AudioSys.pop();
    }));
    body.querySelectorAll('[data-wall]').forEach(b=>b.addEventListener('click',()=>{
      S.wallpaper=+b.dataset.wall;
      roomWallMat.map=wallpaperTexture(WALLPAPERS[S.wallpaper].color,WALLPAPERS[S.wallpaper].pattern);
      roomWallMat.needsUpdate=true;
      save(); renderPanel(); AudioSys.pop();
    }));
    $('#clearRoom').addEventListener('click',()=>{
      S.placed=[]; refreshPlaced(); save(); renderPanel(); toast('片付けたよ');
    });
  }
}
$('#btnBag').addEventListener('click',()=>{ AudioSys.init(); AudioSys.pop(); openPanel('bag'); });
$('#btnDex').addEventListener('click',()=>{ AudioSys.pop(); openPanel('dex'); });
$('#btnSettings').addEventListener('click',()=>{ AudioSys.pop(); openPanel('settings'); });

/* ---------- インタラクション ---------- */
let currentAction=null; // {icon,label,run}
function nearest(list,maxD,fn){
  let best=null,bd=maxD;
  list.forEach(it=>{ const p=fn(it), d=Math.hypot(player.pos.x-p.x,player.pos.z-p.z);
    if(d<bd){ bd=d; best=it; } });
  return best;
}
function detectAction(){
  if(ui.mode!=='play') return null;
  if(ui.inside){
    if(player.pos.z>3.1) return {icon:'door',label:'そとへ',run:exitHouse};
    return {icon:'sofa',label:'もようがえ',run:()=>openPanel('decorate')};
  }
  const v=nearest(villagers,2.6,v=>v.pos);
  if(v) return {icon:'talk',label:'はなす',run:()=>talkTo(v)};
  const door=nearest(doors,2.4,d=>d);
  if(door) return {icon:door.kind==='shop'?'leaf':door.kind==='board'?'pin':'door',
    label:door.kind==='shop'?'おみせ':door.kind==='board'?'よむ':
      door.kind==='townhall'?'役場':door.kind==='station'?'えき':'入る',
    run:()=>useDoor(door)};
  const pk=nearest(pickups.filter(p=>!p.taken),1.9,p=>p);
  if(pk) return pk.dig?{icon:'shovel',label:'ほる',run:()=>digFossil(pk)}
                      :{icon:'hand',label:'ひろう',run:()=>pickUp(pk)};
  const bug=nearest(bugs.filter(b=>!b.caught),3.4,b=>b.pos);
  if(bug) return {icon:'net',label:'むしとり',run:()=>catchBug(bug)};
  const tree=nearest(fruitTrees.filter(t=>t.hasFruit),2.3,t=>t);
  if(tree) return {icon:'fruit',label:'ゆらす',run:()=>shakeTree(tree)};
  const water=nearWater(player.pos.x,player.pos.z);
  if(water) return {icon:'fish',label:'つる',run:()=>startFishing(water)};
  return {icon:'hand',label:'しらべる',run:()=>{
    AudioSys.pop();
    const h=gameHour();
    toast(pick(h>=18.5||h<5?['星がきれいだなあ','夜風が気持ちいい','どこかで虫の声がする']
      :['いい天気だなあ','海の匂いがする','村は今日ものんびりだ']));
  }};
}
function talkTo(v){
  player.angle=Math.atan2(v.pos.x-player.pos.x,v.pos.z-player.pos.z);
  v.angle=Math.atan2(player.pos.x-v.pos.x,player.pos.z-v.pos.z);
  v.wait=Math.max(v.wait,3.5); v.target=null;
  const h=gameHour(), night=h>=19||h<5.5;
  const f=S.friendship[v.id]||0;
  const today=todayStr();
  let lines=[];
  if(S.greetedDay[v.id]!==today){
    S.greetedDay[v.id]=today;
    if(S.playerName) lines.push(pick([
      `やあ、${playerName()}村長！`,`${playerName()}、こんにちは！`,
      `あ、${playerName()}だ。${villageName()}は今日もいい感じだよ。`]));
    lines.push(night?pick(v.night):pick(v.lines));
    if(f>=6) lines.push('いつも話しかけてくれて、ありがとうね。');
  }else{
    lines.push(pick(night?v.night:v.lines));
  }
  // たまにプレゼント / お願い
  let gift=null;
  if(Math.random()<0.22){
    gift=pick(['fruit_mikan','fruit_ringo','fruit_momo','flower','shell']);
    lines.push(`そうだ、これあげる。${ITEMS[gift].name}だよ。`);
  }else if(Math.random()<0.3){
    const req=pick(['fish_aji','bug_chou','fruit_mikan','shell']);
    if((S.bag[req]||0)>0){
      lines.push(`あ、それ${ITEMS[req].name}？ちょうど欲しかったんだ。交換しない？`);
      lines.push('ありがとう！お礼にコインをあげるね。');
      addItem(req,-1); const pay=ITEMS[req].price*2; S.money+=pay; updateMoney();
      setTimeout(()=>toast(`お礼に ${pay} コインもらった！`),600);
    }else{
      lines.push(`今度、${ITEMS[req].name}を見つけたら見せてほしいな。`);
    }
  }
  S.friendship[v.id]=f+1; save();
  setExpression(v.group.userData,'happy');
  setExpression(player.group.userData,'happy');
  showDialogue(v.name,lines,v.pitch,()=>{
    setExpression(v.group.userData,'normal');
    setExpression(player.group.userData,'normal');
    if(gift){ addItem(gift); AudioSys.jingle(); getCard(gift,v.name+'からのプレゼント'); }
  });
}
function useDoor(door){
  AudioSys.door();
  if(door.kind==='home') enterHouse();
  else if(door.kind==='shop'){
    const h=gameHour();
    if(h>=22||h<7){ showDialogue('うみかぜ商店',['ごめんね、今は閉まってるんだ。朝7時から夜10時まで開いてるよ。'],560); }
    else openPanel('shop');
  }
  else if(door.kind==='station'){
    showDialogue(villageName()+'駅',[
      `${villageName()}駅だ。電車は、のんびり走っているらしい。`,
      'また旅に出たくなったら、ここから出発できるよ。',
    ],600);
  }
  else if(door.kind==='townhall'){
    if(S.loan>0){
      // 頭金は一括払い（本家式）
      if(S.money>=S.loan){
        const pay=S.loan;
        S.money-=pay; S.loan=0; updateMoney(); save();
        AudioSys.coin();
        showDialogue('モカ',[
          `${playerName()}村長、家の頭金ですね。${pay.toLocaleString()}コイン、たしかに受け取りました！`,
          'これでテントから家への建て替え手続きが進められます。おめでとうございます！',
        ],secretary.pitch);
      }else{
        showDialogue('モカ',[
          `${playerName()}村長、こんにちは。家の頭金は ${S.loan.toLocaleString()}コインの一括払いです。`,
          `今のお持ちは ${S.money.toLocaleString()}コインですね。釣りや虫とりで稼いだら、ここへ持ってきてください。`,
        ],secretary.pitch);
      }
    }else{
      showDialogue('モカ',[
        `${playerName()}村長、こんにちは！${villageName()}は今日も平和です。`,
        '何かあったら、いつでも役場に来てくださいね。',
      ],secretary.pitch);
    }
  }
  else if(door.kind==='board'){
    const d=new Date(), ph=phaseOf(gameHour());
    showDialogue('けいじばん',[
      `「${d.getMonth()+1}月${d.getDate()}日　${ph.label}の${villageName()}だより」`,
      pick(['海辺に貝がらが流れ着いているみたい。','川のほとりで、大きな魚の影を見た人がいるらしい。',
        '果物の木は、揺らすと実が落ちるよ。','地面のキラキラは化石のサイン。掘ってみてね。',
        '夜の川辺では、ほたるが見られるかも。','お店の家具で、部屋の模様替えができるよ。']),
    ],600);
  }
  else if(door.kind==='villager'){
    const v=villagers.find(x=>x.id===door.id);
    showDialogue(door.label,[`${v.name}の家だ。${pick(['中から鼻歌が聞こえる。','いい匂いがする。ごはん中かな。','窓から手を振ってくれた。'])}`],v.pitch);
  }
}
function enterHouse(){
  ui.inside=true; interior.visible=true; worldGroup.visible=false;
  villagers.forEach(v=>v.group.visible=false); bugs.forEach(b=>b.group.visible=false);
  player.pos.set(0,0,2.7); player.angle=Math.PI; player.target=null;
  sun.castShadow=false; camPos.set(0,7.4,11.6);
  $('#placeChip').innerHTML=iconSvg('home')+' じぶんの家'; $('#placeChip').classList.remove('hidden');
  toast('おかえり！右下ボタンで模様替えできるよ');
}
function exitHouse(){
  ui.inside=false; interior.visible=false; worldGroup.visible=true;
  villagers.forEach(v=>v.group.visible=true); bugs.forEach(b=>b.group.visible=true);
  player.pos.set(-6.5,0,11.2); player.angle=0; player.target=null;
  sun.castShadow=true; camPos.set(-6.5,12.3,24.6);
  $('#placeChip').classList.add('hidden');
  AudioSys.door();
}
function pickUp(pk){
  pk.taken=true; pk.group.visible=false;
  addItem(pk.item); AudioSys.pop(); AudioSys.jingle();
  getCard(pk.item,`${ITEMS[pk.item].price} コインで売れる`);
}
function digFossil(pk){
  setTool('shovel'); AudioSys.dig();
  player.group.userData.armR.rotation.x=-1.6;
  setTimeout(()=>{ player.group.userData.armR.rotation.x=0; setTool(null); },650);
  pk.taken=true; pk.group.visible=false;
  S.fossilDug.push(pk.fossilIndex); S.fossilDay=todayStr(); save();
  addItem('fossil'); AudioSys.jingle();
  getCard('fossil','お店で高く売れるかも');
}
const fallingFruits=[];
function shakeTree(tree){
  AudioSys.shakeTree(); tree.shakeT=0.7;
  tree.hasFruit=false;
  tree.fruits.forEach((f,i)=>{
    const wp=new THREE.Vector3(); f.getWorldPosition(wp);
    tree.group.remove(f);
    f.position.copy(wp); scene.add(f);
    fallingFruits.push({mesh:f,vy:0,item:tree.item,landed:false,
      tx:tree.x+rand(-1.3,1.3),tz:tree.z+rand(0.8,1.8),delay:i*0.14});
  });
  tree.fruits=[];
  S.fruitDay=todayStr(); save();
}
function catchBug(bug){
  setTool('net'); AudioSys.swing();
  const u=player.group.userData;
  u.armR.rotation.x=-2.2;
  setTimeout(()=>{ u.armR.rotation.x=-0.4; },160);
  setTimeout(()=>{ u.armR.rotation.x=0; setTool(null); },620);
  player.angle=Math.atan2(bug.pos.x-player.pos.x,bug.pos.z-player.pos.z);
  const d=dist2d(player.pos,bug.pos);
  const chance=clamp(1.15-d*0.22,0.25,0.95);
  if(Math.random()<chance){
    bug.caught=true; bug.group.visible=false;
    addItem(bug.kind);
    const isNew=!S.dex[bug.kind]; S.dex[bug.kind]=true; save();
    AudioSys.jingle();
    getCard(bug.kind,isNew?'ずかんに登録した！':`${ITEMS[bug.kind].price} コインで売れる`);
    setTimeout(()=>{ // 新しい虫が湧く
      const idx=bugs.indexOf(bug); if(idx>=0){ scene.remove(bug.group); bugs.splice(idx,1); }
      const h=gameHour(), night=h>=18.5||h<5;
      const kind=night?pick(['bug_hotaru','bug_kabuto']):pick(['bug_chou','bug_ageha','bug_tento','bug_tonbo']);
      const g=makeBug(kind); const x=rand(-20,20),z=rand(-16,14);
      g.position.set(x,1.2,z); scene.add(g);
      bugs.push({kind,group:g,pos:g.position,t:rand(100),center:{x,z},caught:false});
    },4000);
  }else{
    toast('あっ、逃げちゃった…');
    bug.center.x=clamp(bug.center.x+rand(-6,6),-22,22);
    bug.center.z=clamp(bug.center.z+rand(-6,6),-18,15);
  }
}

/* 釣り */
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
  const shadow=ball(new THREE.MeshStandardMaterial({color:0x2a4a5e,transparent:true,opacity:0.55,roughness:1}),
    0.5,0.08,0.22,water.x+rand(-3,3),0.1,water.z+rand(-1,1));
  shadow.castShadow=false; scene.add(shadow); fishing.fishShadow=shadow;
  fishing.from=player.pos.clone();
  fishing.to=new THREE.Vector3(water.x+Math.sin(player.angle)*1.2,0.12,water.z+Math.cos(player.angle)*1.2);
  if(!isWater(fishing.to.x,fishing.to.z)) fishing.to.set(water.x,0.12,water.z);
  AudioSys.swing();
  $('#hintBar').textContent='うきを見ててね…';
  $('#hintBar').classList.remove('hidden');
  $('#actionLabel').textContent='あげる'; $('#actionIcon').dataset.icon='fish'; $('#actionIcon').innerHTML=iconSvg('fish');
}
function endFishing(msg){
  if(fishing.bobber) scene.remove(fishing.bobber);
  if(fishing.fishShadow) scene.remove(fishing.fishShadow);
  fishing.bobber=fishing.fishShadow=null; fishing.state='idle';
  setTool(null); ui.mode='play';
  $('#hintBar').classList.add('hidden');
  if(msg) toast(msg);
}
function pickFish(){
  const h=gameHour(), night=h>=18.5||h<5, sea=player.pos.z>13;
  const table=sea
    ? [['fish_aji',34],['fish_saba',26],['fish_tai',18],['fish_ika',night?18:8],['fish_hoshi',night?4:1]]
    : [['fish_funa',36],['fish_koi',10],['fish_unagi',night?20:7],['fish_aji',20],['fish_hoshi',night?3:0]];
  let total=table.reduce((a,[,w])=>a+w,0), r=rand(total);
  for(const [id,w] of table){ if((r-=w)<=0) return id; }
  return table[0][0];
}
function fishingAction(){
  if(fishing.state==='bite'){
    const id=pickFish();
    addItem(id);
    const isNew=!S.dex[id]; S.dex[id]=true; save();
    AudioSys.splash(); AudioSys.jingle();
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
    if(k>=1){ fishing.state='wait'; fishing.timer=0; fishing.biteAt=rand(2.2,5.5);
      AudioSys.splash(); }
  }else if(fishing.state==='wait'||fishing.state==='approach'||fishing.state==='bite'){
    bob.position.y=fishing.to.y+Math.sin(t*2.6)*0.05;
    const d=dist2d(sh.position,bob.position);
    if(fishing.timer>fishing.biteAt-1.6 && fishing.state==='wait') fishing.state='approach';
    if(fishing.state==='approach'){
      sh.position.x=lerp(sh.position.x,bob.position.x,dt*1.4);
      sh.position.z=lerp(sh.position.z,bob.position.z,dt*1.4);
      sh.rotation.y=Math.atan2(bob.position.x-sh.position.x,bob.position.z-sh.position.z);
      if(fishing.timer>=fishing.biteAt){
        fishing.state='bite'; fishing.timer=0;
        AudioSys.bite(); AudioSys.splash();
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
  if(ui.mode==='dialogue'){ advanceDialogue(); return; }
  if(ui.mode==='fishing'){ fishingAction(); return; }
  if(currentAction) currentAction.run();
});

/* ---------- 入力: フローティングスティック＋タップ移動 ---------- */
const input={stickId:null,baseX:0,baseY:0,dx:0,dy:0,downAt:0,downX:0,downY:0,stickShown:false,keys:{}};
const raycaster=new THREE.Raycaster();
function screenToGround(cx,cy){
  const ndc=new THREE.Vector2((cx/innerWidth)*2-1,-(cy/innerHeight)*2+1);
  raycaster.setFromCamera(ndc,camera);
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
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
      const tx=clamp(p.x,ui.inside?-4:WORLD.minX,ui.inside?4:WORLD.maxX);
      const tz=clamp(p.z,ui.inside?-3.4:WORLD.minZ,ui.inside?3.6:18.2);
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
  input.keys[e.key.toLowerCase()]=true;
  if(e.key===' '||e.key.toLowerCase()==='e'){
    e.preventDefault();
    if(ui.mode==='dialogue') advanceDialogue();
    else if(ui.mode==='fishing') fishingAction();
    else if(currentAction) currentAction.run();
  }
});
addEventListener('keyup',e=>{ input.keys[e.key.toLowerCase()]=false; });
document.addEventListener('contextmenu',e=>e.preventDefault());

/* 模様替えタップ */
function decorateTap(cx,cy){
  const p=screenToGround(cx,cy); if(!p) return;
  const gx=clamp(Math.round(p.x),-4,4), gz=clamp(Math.round(p.z),-3,3);
  const existing=S.placed.findIndex(f=>Math.abs(f.x-gx)<0.6&&Math.abs(f.z-gz)<0.6);
  if(existing>=0){
    const f=S.placed[existing];
    if((f.rot||0)>=Math.PI*1.5){ S.placed.splice(existing,1); toast('片付けたよ'); }
    else { f.rot=(f.rot||0)+Math.PI/2; toast('回したよ。もう一度で片付け'); }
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
    pos.x=clamp(pos.x,-4.1,4.1); pos.z=clamp(pos.z,-3.5,3.7);
    S.placed.forEach(f=>{
      if(f.id==='rug') return;
      const dx=pos.x-f.x,dz=pos.z-f.z,d=Math.hypot(dx,dz),min=0.95;
      if(d<min&&d>0.001){ pos.x=f.x+dx/d*min; pos.z=f.z+dz/d*min; }
    });
    return;
  }
  pos.x=clamp(pos.x,WORLD.minX,WORLD.maxX);
  pos.z=clamp(pos.z,WORLD.minZ,17.15);
  if(isWater(pos.x,pos.z)){
    // 水には入れない（橋は通れる）
    if(!(Math.abs(pos.x)<=2.1&&Math.abs(pos.z+20.5)<2.4)){
      pos.z=pos.z>13?17.15:(pos.z<-18?-18.4:pos.z);
      if(Math.hypot(pos.x+17,pos.z-10)<4.7){
        const a=Math.atan2(pos.x+17,pos.z-10);
        pos.x=-17+Math.sin(a)*4.7; pos.z=10+Math.cos(a)*4.7;
      }
    }
  }
  colliders.forEach(c=>{
    const dx=pos.x-c.x,dz=pos.z-c.z,d=Math.hypot(dx,dz),min=c.r+r*0.6;
    if(d<min&&d>0.001){ pos.x=c.x+dx/d*min; pos.z=c.z+dz/d*min; }
  });
}
let stepAcc=0;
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
  const speedMax=5.4;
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
    if(Math.random()<dt*2) S.pos=[+player.pos.x.toFixed(1),+player.pos.z.toFixed(1)],save();
  }
  player.group.position.copy(player.pos);
  player.group.rotation.y=player.angle;
  animateWalk(player.group.userData,player.walkT,clamp(player.speed/speedMax,0,1));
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
      p.target={x:clamp(p.pos.x+rand(-7,7),-15,15),z:clamp(p.pos.z+rand(-5,5),-2,15)};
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
    p.group.position.set(p.pos.x,0,p.pos.z);
    p.group.rotation.y=p.angle;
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
        v.walkT+=dt; speed01=sp/3;
      }
    }
    v.group.rotation.y=v.angle;
    animateWalk(v.group.userData,v.walkT,speed01);
    blink(v.group.userData,t,v.seed);
  });
}
function updateBugs(dt,t){
  bugs.forEach(b=>{
    if(b.caught) return;
    b.t+=dt;
    const flee=dist2d(player.pos,b.pos)<2.2&&player.speed>3;
    if(flee){ b.center.x=clamp(b.center.x+(b.pos.x-player.pos.x)*dt*3,-23,23);
              b.center.z=clamp(b.center.z+(b.pos.z-player.pos.z)*dt*3,-20,16); }
    const a=b.t*0.55;
    b.pos.x=b.center.x+Math.sin(a*1.3)*2.4+Math.sin(b.t*2.1)*0.4;
    b.pos.z=b.center.z+Math.cos(a)*2.0+Math.cos(b.t*1.7)*0.4;
    b.pos.y=(b.kind==='bug_tento'?0.45:1.25)+Math.sin(b.t*3.2)*0.28;
    b.group.rotation.y=Math.atan2(Math.cos(a*1.3),-Math.sin(a));
    const wings=b.group.userData.wings;
    if(wings){ const f=Math.sin(t*26+b.t)*0.85; wings[0].rotation.z=f; wings[1].rotation.z=-f; }
  });
}
function updateFalling(dt){
  for(let i=fallingFruits.length-1;i>=0;i--){
    const f=fallingFruits[i];
    if(f.delay>0){ f.delay-=dt; continue; }
    if(!f.landed){
      f.vy+=18*dt; f.mesh.position.y-=f.vy*dt;
      f.mesh.position.x=lerp(f.mesh.position.x,f.tx,dt*3);
      f.mesh.position.z=lerp(f.mesh.position.z,f.tz,dt*3);
      if(f.mesh.position.y<=0.26){
        f.mesh.position.y=0.26; f.landed=true; AudioSys.pop();
        pickups.push({x:f.tx,z:f.tz,item:f.item,group:f.mesh,taken:false,sceneLevel:true});
      }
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
    const target=new THREE.Vector3(player.pos.x*0.35,7.4,11.6);
    camPos.lerp(target,1-Math.pow(0.001,dt));
    camera.position.copy(camPos);
    camera.lookAt(player.pos.x*0.45,0.7,-1.2);
    bendAmtUniform.value=0; // 室内は湾曲なし
    return;
  }
  bendAmtUniform.value=1;
  const portrait=camera.aspect<1;
  const back=portrait?13.4:14.5, height=portrait?12.3:11.5;
  const target=new THREE.Vector3(player.pos.x,height,player.pos.z+back);
  camPos.lerp(target,1-Math.pow(0.002,dt));
  camera.position.copy(camPos);
  camera.lookAt(player.pos.x,1.4,player.pos.z-2.6);
  bendUniform.value=player.pos.z+2;
  sky.position.copy(camera.position);
}
let lastT=performance.now(), elapsed=0, hintTimer=0, frameCount=0;
function loop(now){
  requestAnimationFrame(loop);
  const rawDt=(now-lastT)/1000;
  const dt=clamp(rawDt,0,0.05); lastT=now; elapsed+=dt;
  const t=elapsed;
  timeUniform.value=t;
  Quality.update(rawDt);
  particles.group.visible=!ui.inside;
  particles.update(t,player.pos,currentNight,renderer.getPixelRatio());
  clouds.forEach((c,i)=>{ c.position.x+=dt*(0.35+i*0.02); if(c.position.x>95)c.position.x=-95; });
  fruitTrees.forEach(tree=>{
    if(tree.shakeT>0){ tree.shakeT-=dt;
      tree.group.rotation.z=Math.sin(t*34)*0.035*clamp(tree.shakeT/0.7,0,1);
      if(tree.shakeT<=0) tree.group.rotation.z=0;
    }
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
  if(ui.intro){
    updateIntroScene(dt,t);
  }else if(ui.started){
    updatePlayer(dt,t);
    if(!ui.inside){ updateVillagers(dt,t); updateBugs(dt,t); updatePets(dt,t); }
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
  renderer.info.reset();
  post.render(scene,camera,t,currentNight);
}
requestAnimationFrame(loop);

/* ---------- 日次リセット ---------- */
(function dailyReset(){
  const today=todayStr();
  if(S.fossilDay!==today){
    S.fossilDug=[]; S.fossilDay=today;
  }else{
    pickups.forEach(p=>{ if(p.dig&&S.fossilDug.includes(p.fossilIndex)){ p.taken=true; p.group.visible=false; } });
  }
  if(S.fruitDay!==today){ S.fruitDay=today; }
  save();
})();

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
  if(introAborted) return Promise.resolve(-1);
  return new Promise(resolve=>{
    const box=$('#choiceBox'); box.innerHTML=''; box.classList.remove('hidden');
    options.forEach((label,i)=>{
      const b=document.createElement('button');
      b.className='choiceBtn'; b.textContent=label;
      b.addEventListener('click',()=>{
        AudioSys.pop(); box.classList.add('hidden'); box.innerHTML='';
        resolve(introAborted?-1:i);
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
    input.value=''; input.placeholder=placeholder;
    $('#nameCount').textContent='0 / 6';
    box.classList.remove('hidden');
    setTimeout(()=>{ try{ input.focus(); }catch(e){} },80);
    const onInput=()=>{
      const v=[...input.value].slice(0,6).join('');
      if(v!==input.value) input.value=v;
      $('#nameCount').textContent=[...v].length+' / 6';
    };
    const done=()=>{
      const v=input.value.trim();
      if(!v){ input.focus(); toast('1もじ以上入れてね'); return; }
      cleanup(); AudioSys.pop(); resolve(introAborted?'':v);
    };
    const onKey=e=>{ if(e.key==='Enter'){ e.preventDefault(); done(); } };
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
  introAborted=true;
  if(!S.playerName) S.playerName='むらびと';
  if(!S.villageName) S.villageName='うみかぜ村';
  if(S.tentSpot<0){ S.tentSpot=0; }
  if(!S.loan&&!S.introDone) S.loan=10000;
  S.started=true; S.introDone=true; HAS_SAVE=true;
  placeTent(S.tentSpot);
  sapling.visible=true;
  updateStationSign(); applyPlayerLook(); save();
  // 世界を通常状態へ戻す
  trainIn.visible=false; guide.group.visible=false;
  worldGroup.visible=true; interior.visible=false; ui.inside=false;
  villagers.forEach(v=>{ v.group.visible=true; v.wait=rand(0.5,3); v.target=null; });
  bugs.forEach(b=>b.group.visible=true);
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
    :`自由に村を歩けるよ、${playerName()}村長！`,3400);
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
  const birthday=await askName('たんじょうびを おしえてね','れい: 1がつ1にち');
  if(introAborted||!birthday) return;
  S.birthday=birthday; save();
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
  const keep={timeMode:S.timeMode,fixedHour:S.fixedHour};
  S={...JSON.parse(JSON.stringify(DEFAULT_SAVE)),...keep};
  HAS_SAVE=false;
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
  sapling.visible=!!S.introDone;
  camPos.set(player.pos.x,12.3,player.pos.z+13.4);
  if(S.introDone) toast(`おかえりなさい、${playerName()}村長！`,2800);
  else if(!params.get('autostart')&&!params.get('scene')&&!params.get('test'))
    toast(`${villageName()}へようこそ！`,2800);
}
function refreshTitleMenu(){
  const btn=$('#btnContinue'), info=$('#saveInfo');
  btn.disabled=!HAS_SAVE;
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
  S,ui,player,villagers,bugs,pickups,fruitTrees,doors,AudioSys,scene,renderer,camera,
  post,Quality,particles,
  renderInfo(){ return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    quality:Quality.level,fps:Math.round(Quality.fpsEma),pixelRatio:renderer.getPixelRatio()}; },
  start:startGame,startNewGame,beginIntro,finishIntro,talkTo,openPanel,closePanel,enterHouse,exitHouse,
  startFishing,fishingAction,catchBug,shakeTree,digFossil,pickUp,detectAction,
  setPos(x,z){ player.pos.set(x,0,z); },
  setHour(h){ S.timeMode='fixed'; S.fixedHour=h; spawnBugs(); },
  state(){ return {mode:ui.mode,intro:ui.intro,inside:ui.inside,money:S.money,bag:{...S.bag},
    pos:[+player.pos.x.toFixed(2),+player.pos.z.toFixed(2)],
    action:currentAction?currentAction.label:null,
    playerName:S.playerName,villageName:S.villageName,gender:S.gender,
    loan:S.loan,tentSpot:S.tentSpot,introDone:S.introDone,birthday:S.birthday||'',
    placed:S.placed.length,friendship:{...S.friendship},dex:Object.keys(S.dex)}; },
};
(function autoScene(){
  if(params.get('quality')!==null){
    Quality.manual=+params.get('quality'); Quality.level=Quality.manual; Quality.apply();
  }
  if(params.get('post')==='0') post.enabled=false;
  const sceneParam=params.get('scene');
  if(params.get('autostart')==='1'||sceneParam){
    S.started=true; // 撮影用: 初回案内を出さない
    startGame();
    if(params.get('hour')) window.__HOSHIZORA__.setHour(+params.get('hour'));
    if(params.get('x')&&params.get('z')) player.pos.set(+params.get('x'),0,+params.get('z'));
    if(sceneParam==='house') enterHouse();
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
    advanceDialogue(); advanceDialogue(); advanceDialogue(); advanceDialogue();
    ok('dialogueEnd',ui.mode==='play');
    ok('friendship',(S.friendship[v.id]||0)>=1);
    const tree=fruitTrees.find(t=>t.hasFruit);
    player.pos.set(tree.x,0,tree.z+1.6); shakeTree(tree);
    ok('shakeTree',!tree.hasFruit&&fallingFruits.length===3);
    const pk=pickups.find(p=>p.dig&&!p.taken);
    if(pk){ player.pos.set(pk.x,0,pk.z+1); digFossil(pk); ok('fossil',(S.bag.fossil||0)>=1); }
    enterHouse(); ok('inside',ui.inside&&interior.visible);
    S.placed.push({id:'chair',x:2,z:-1,rot:0}); refreshPlaced();
    ok('placed',placedGroup.children.length>=1);
    exitHouse(); ok('outside',!ui.inside);
    openPanel('shop'); ok('shopPanel',ui.panelKind==='shop');
    const before=S.money;
    const sellBtn=document.querySelector('[data-sell]');
    if(sellBtn){ sellBtn.click(); ok('sell',S.money>before); } else ok('sell',false);
    closePanel();
    window.__HOSHIZORA__.setHour(21);
    ok('nightPhase',phaseOf(gameHour()).key==='night');
    save();
    const raw=localStorage.getItem(SAVE_KEY);
    ok('save',!!raw&&JSON.parse(raw).money===S.money);
    const el=$('#testlog'); el.classList.remove('hidden');
    el.textContent=log.join('\n')+'\nSTATE '+JSON.stringify(window.__HOSHIZORA__.state());
    document.title='TESTDONE';
  }
})();
