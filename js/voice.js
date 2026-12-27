/* ============================================================
   どうぶつ語ボイスエンジン
   セリフの読み（ひらがな）を1モーラずつに分け、ボイスバンクの
   1音サンプルを短く切り詰めて高速連続再生する（本家風の早口）。
   ユーザー録音が assets/voice/ に置かれるまでは仮シンセ音で鳴る。
   録音の仕方は docs/voice-recording.md、収録ツールは tools/voice-recorder.html
   ============================================================ */

// 収録対象の全モーラ（五十音＋濁音・半濁音＋拗音＋特殊）
export const VOICE_MORAE = [
  'あ','い','う','え','お',
  'か','き','く','け','こ','さ','し','す','せ','そ',
  'た','ち','つ','て','と','な','に','ぬ','ね','の',
  'は','ひ','ふ','へ','ほ','ま','み','む','め','も',
  'や','ゆ','よ','ら','り','る','れ','ろ','わ','を','ん',
  'が','ぎ','ぐ','げ','ご','ざ','じ','ず','ぜ','ぞ',
  'だ','ぢ','づ','で','ど','ば','び','ぶ','べ','ぼ',
  'ぱ','ぴ','ぷ','ぺ','ぽ',
  'きゃ','きゅ','きょ','しゃ','しゅ','しょ','ちゃ','ちゅ','ちょ',
  'にゃ','にゅ','にょ','ひゃ','ひゅ','ひょ','みゃ','みゅ','みょ',
  'りゃ','りゅ','りょ','ぎゃ','ぎゅ','ぎょ','じゃ','じゅ','じょ',
  'ぢゃ','ぢゅ','ぢょ','びゃ','びゅ','びょ','ぴゃ','ぴゅ','ぴょ',
  'ぁ','ぃ','ぅ','ぇ','ぉ',
];
// ファイル名はローマ字（assets/voice/ka.wav 等）。対応表は manifest.json でも上書き可
export const MORA_FILE = {};
(function buildFileMap(){
  const rows = [
    'a i u e o','ka ki ku ke ko','sa shi su se so','ta chi tsu te to',
    'na ni nu ne no','ha hi fu he ho','ma mi mu me mo','ya yu yo',
    'ra ri ru re ro','wa wo n',
    'ga gi gu ge go','za ji zu ze zo','da ji2 zu2 de do',
    'ba bi bu be bo','pa pi pu pe po',
    'kya kyu kyo','sha shu sho','cha chu cho','nya nyu nyo',
    'hya hyu hyo','mya myu myo','rya ryu ryo','gya gyu gyo',
    'ja ju jo','ja2 ju2 jo2','bya byu byo','pya pyu pyo',
    'xa xi xu xe xo',
  ];
  const names = rows.join(' ').split(' ');
  VOICE_MORAE.forEach((m,i)=>{ MORA_FILE[m] = names[i] + '.wav'; });
})();

// 住民ごとの声の描き分け（ピッチ倍率・速度・フィルタ周波数）
export const VOICE_PROFILES = {
  'もち':   { rate:1.55, speed:1.15, filter:5200 }, // うさぎ・元気で高い
  'ぽんた': { rate:0.92, speed:0.92, filter:3200 }, // たぬき・のんびり
  'ひまり': { rate:1.75, speed:1.22, filter:6000 }, // ひよこ・いちばん高い
  'ごん':   { rate:0.62, speed:0.95, filter:2200 }, // いのしし・低く太い
  'ゆき':   { rate:1.32, speed:0.98, filter:4600 }, // きつね・おっとり
  'みそ':   { rate:1.18, speed:1.08, filter:4200 }, // ねこ・気まぐれ
  '_default': { rate:1.1, speed:1.0, filter:4000 },
};

const SMALL_Y = 'ゃゅょ';
const SMALL_VOWEL = {'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お'};
// 漢字は読み辞書で置換（セリフに頻出するもの）。未知の漢字は短い間にする
const KANJI_READING = {
  '海':'うみ','丘':'おか','上':'うえ','見':'み','虫':'むし','勝負':'しょうぶ','負':'ま',
  '木':'き','果物':'くだもの','落':'お','瞬間':'しゅんかん','甘':'あま','気':'き','急':'いそ',
  '村':'むら','逃':'に','店':'みせ','新':'あたら','家具':'かぐ','歌':'うた','鳥':'とり',
  '返事':'へんじ','星':'ほし','数':'かぞ','眠':'ねむ','夜':'よる','風':'かぜ','持':'も',
  '川':'かわ','鍛':'きた','走':'はし','脚':'あし','効':'き','釣':'つ','根性':'こんじょう',
  '待':'ま','時間':'じかん','修行':'しゅぎょう','困':'こま','言':'い','力仕事':'ちからしごと',
  '任':'まか','見回':'みまわ','安心':'あんしん','寝':'ね','月明':'つきあ','悪':'わる',
  '花':'はな','香':'かお','本':'ほん','読':'よ','池':'いけ','家':'いえ','模様替':'もようが',
  '今度':'こんど','月':'つき','茶':'ちゃ','昼':'ひる','違':'ちが','顔':'かお','魚':'さかな',
  '匂':'にお','昼寝':'ひるね','場所':'ばしょ','秘密':'ひみつ','教':'おし','取':'と',
  '目':'め','光':'ひか','星空':'ほしぞら','下':'した','散歩':'さんぽ','最高':'さいこう',
  '天気':'てんき','気分':'きぶん','朝':'あさ','閉':'し','開':'あ','掲示板':'けいじばん',
  '中':'なか','鼻歌':'はなうた','窓':'まど','手':'て','振':'ふ','森':'もり','今日':'きょう',
  '明日':'あした','昨日':'きのう','何':'なに','私':'わたし','僕':'ぼく','君':'きみ',
  '買':'か','売':'う','円':'えん','金':'かね','持物':'もちもの','名前':'なまえ',
  '回':'まわ','一緒':'いっしょ','元気':'げんき','大丈夫':'だいじょうぶ','本当':'ほんとう',
};

export function toReading(text){
  let s = String(text);
  // カタカナ→ひらがな
  s = s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  // 漢字辞書（長い語から）
  Object.keys(KANJI_READING).sort((a,b)=>b.length-a.length)
    .forEach(k=>{ s = s.split(k).join(KANJI_READING[k]); });
  return s;
}

// 読みをモーラ列へ。拗音は1モーラ、促音・撥音・長音は特殊モーラとして残す
export function parseMorae(reading){
  const out = [];
  const s = toReading(reading);
  for(let i=0;i<s.length;i++){
    const c = s[i];
    if(c==='っ' || c==='ん' || c==='ー'){ out.push(c); continue; }
    if(SMALL_Y.includes(c) || SMALL_VOWEL[c]){ // 直前と結合（通常は下で処理済み）
      if(out.length) out[out.length-1] += c; else out.push(SMALL_VOWEL[c]||c);
      continue;
    }
    if(/[\u3041-\u3096]/.test(c)){
      const next = s[i+1];
      if(next && (SMALL_Y.includes(next) || SMALL_VOWEL[next])){
        out.push(c + next); i++;
      } else out.push(c);
      continue;
    }
    if('、。！？!?…・ 　'.includes(c)) out.push('、'); // 間
    // 英数字・未知漢字は読み飛ばす
  }
  return out;
}

export class VoiceEngine {
  constructor(getCtx, destination){
    this.getCtx = getCtx;         // () => AudioContext
    this.destination = destination; // () => AudioNode
    this.bank = {};               // モーラ -> AudioBuffer
    this.bankReady = false;
    this.playing = [];            // 再生中ソース（停止用）
    this.timers = [];
  }
  // assets/voice/manifest.json があれば読み、1音ファイルを全部読み込む。
  // 無ければ仮シンセのまま（bankReady=false）。
  async loadBank(base = 'assets/voice/'){
    try{
      const res = await fetch(base + 'manifest.json', {cache:'no-cache'});
      if(!res.ok) return false;
      const manifest = await res.json();
      const ctx = this.getCtx(); if(!ctx) return false;
      const entries = Object.entries(manifest.files || {});
      await Promise.all(entries.map(async ([mora, file])=>{
        try{
          const r = await fetch(base + file);
          if(!r.ok) return;
          this.bank[mora] = await ctx.decodeAudioData(await r.arrayBuffer());
        }catch(e){ /* 欠けた音はシンセ代替 */ }
      }));
      this.bankReady = Object.keys(this.bank).length > 0;
      return this.bankReady;
    }catch(e){ return false; }
  }
  stop(){
    this.timers.forEach(t=>clearTimeout(t)); this.timers = [];
    this.playing.forEach(s=>{ try{ s.stop(); }catch(e){} });
    this.playing = [];
  }
  // セリフを早口で発する。文字送り(34ms/字)と概ね同期するよう
  // 1モーラ約62ms（速度倍率で調整）。戻り値は停止関数。
  speak(text, profileName, basePitch = 700){
    this.stop();
    const ctx = this.getCtx(); if(!ctx) return ()=>{};
    const prof = VOICE_PROFILES[profileName] || VOICE_PROFILES._default;
    const morae = parseMorae(text);
    const stepMs = 62 / prof.speed;
    morae.forEach((mora, i)=>{
      const t = setTimeout(()=>this.playMora(mora, prof, basePitch), i * stepMs);
      this.timers.push(t);
    });
    return ()=>this.stop();
  }
  playMora(mora, prof, basePitch){
    const ctx = this.getCtx(); if(!ctx || ctx.state !== 'running') return;
    const dest = this.destination(); if(!dest) return;
    if(mora === '、') return;                    // 句読点は間
    if(mora === 'っ') return;                    // 促音は無音の詰め
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = prof.filter;
    const gain = ctx.createGain(); gain.gain.value = 0.5;
    filter.connect(gain); gain.connect(dest);

    // 未収録モーラの代替: ぢゃ系→じゃ系、拗音→素の音、小書き母音→母音
    const FALLBACK = { 'ぢゃ':'じゃ', 'ぢゅ':'じゅ', 'ぢょ':'じょ',
      'ぢ':'じ', 'づ':'ず' };
    const buf = this.bank[mora] || this.bank[FALLBACK[mora]] ||
      this.bank[SMALL_VOWEL[mora]] ||
      (mora.length > 1 ? this.bank[mora[0]] : null) ||
      (mora === 'ー' || mora === 'ん' ? this.bank['ん'] : null);
    if(buf){
      // 録音サンプルを短く切り詰めて高速再生（本家風）
      const src = ctx.createBufferSource(); src.buffer = buf;
      src.playbackRate.value = prof.rate * 1.9;
      const rawDur = buf.duration / src.playbackRate;
      const dur = Number.isFinite(rawDur) ? Math.min(rawDur, 0.085) : 0.085;
      gain.gain.setValueAtTime(0.55, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur + 0.02);
      src.connect(filter); src.start(); src.stop(ctx.currentTime + dur + 0.03);
      this.playing.push(src);
      return;
    }
    // 仮シンセ: 母音ごとにフォルマント風の短い音
    const vowel = /[あかさたなはまやらわがざだばぱゃぁ]/.test(mora) ? 'a'
      : /[いきしちにひみりぎじぢびぴぃ]/.test(mora) ? 'i'
      : /[うくすつぬふむるぐずづぶぷゅぅ]/.test(mora) ? 'u'
      : /[えけせてねへめれげぜでべぺぇ]/.test(mora) ? 'e' : 'o';
    const pitch = Number.isFinite(basePitch) && basePitch > 0 ? basePitch : 700;
    const f0 = pitch * prof.rate / 1.1 * (0.94 + Math.random() * 0.12);
    const formant = {a:[730,1090], i:[270,2290], u:[300,870], e:[530,1840], o:[570,840]}[vowel];
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0 * 1.15, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, t + 0.07);
    const bp1 = ctx.createBiquadFilter(); bp1.type='bandpass'; bp1.frequency.value = formant[0] * prof.rate; bp1.Q.value = 1.1;
    const bp2 = ctx.createBiquadFilter(); bp2.type='bandpass'; bp2.frequency.value = formant[1] * prof.rate; bp2.Q.value = 2.2;
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.34, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(bp1); bp1.connect(filter);
    osc.connect(bp2); bp2.connect(g2); g2.connect(filter);
    osc.start(t); osc.stop(t + 0.09);
    this.playing.push(osc);
  }
}
