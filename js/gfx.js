import * as THREE from 'three';

/* ============================================================
   gfx.js — グラフィック基盤（v2 抜本改修）
   プロシージャルテクスチャ / ポストプロセス / パーティクル / SVGアイコン
   すべて自前生成・自前実装（外部素材のライセンス表は docs/graphics-research.md）
   ============================================================ */

let _seed = 1234567;
function srand(){ _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; }
function srange(a,b){ return a + srand() * (b - a); }
function spick(arr){ return arr[Math.floor(srand() * arr.length)]; }
export function reseed(n){ _seed = n; }

const texCache = {};
let maxAniso = 4;
export function setAnisotropy(n){ maxAniso = Math.min(8, n || 4); }

function canvasTex(key, w, h, draw, opts = {}){
  if(texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if(opts.repeat){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  texCache[key] = t;
  return t;
}
function hex(c){ return '#' + new THREE.Color(c).getHexString(); }
function shade(c, f){ const col = new THREE.Color(c); col.multiplyScalar(f); return '#' + col.getHexString(); }
function mixHex(a, b, t){ return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }

/* ---------- 地面マップ（村全体を1枚に描く 2048px） ---------- */
/* ワールド座標 x[-88,88] z[-87,63] → canvas。北(-z)が上（フェーズ1で村を拡大） */
export function groundTexture(){
  return canvasTex('ground2048', 2048, 2048, (ctx, W, H) => {
    reseed(987654);
    const X = x => (x + 88) / 176 * W;
    const Y = z => (z + 87) / 150 * H;
    const S = W / 176; // px per unit (x)
    // 草地ベース: 縦グラデーション＋まだら
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4da653'); g.addColorStop(0.45, '#5cb85c');
    g.addColorStop(0.78, '#6cc463'); g.addColorStop(1, '#7cc96a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for(let i = 0; i < 900; i++){
      const x = srand() * W, y = srand() * H, r = srange(30, 150);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = spick(['rgba(46,140,62,0.20)','rgba(140,220,110,0.18)','rgba(90,190,80,0.20)','rgba(180,235,140,0.14)']);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // 本家風 三角パターン（うっすら）
    ctx.fillStyle = 'rgba(255,255,230,0.055)';
    const tw = 46, th = 40;
    for(let row = 0; row * th < H + th; row++){
      for(let col = 0; col * tw < W + tw; col++){
        const cx = col * tw + (row % 2 ? tw / 2 : 0), cy = row * th;
        ctx.beginPath();
        ctx.moveTo(cx, cy - th * 0.42); ctx.lineTo(cx + tw * 0.42, cy + th * 0.36); ctx.lineTo(cx - tw * 0.42, cy + th * 0.36);
        ctx.closePath(); ctx.fill();
      }
    }
    // 草の細かい斑点・クローバー
    for(let i = 0; i < 26000; i++){
      const x = srand() * W, y = srand() * H;
      ctx.fillStyle = spick(['rgba(30,110,45,0.35)','rgba(160,235,130,0.35)','rgba(90,200,90,0.4)','rgba(255,255,200,0.16)']);
      ctx.fillRect(x, y, srange(1.5, 3.5), srange(2.5, 6));
    }
    for(let i = 0; i < 700; i++){
      const x = srand() * W, y = srand() * H;
      ctx.fillStyle = 'rgba(220,255,190,0.5)';
      for(let j = 0; j < 3; j++){ ctx.beginPath(); ctx.arc(x + Math.cos(j * 2.1) * 3.4, y + Math.sin(j * 2.1) * 3.4, 3.2, 0, 7); ctx.fill(); }
    }
    // 川の土手・池のふち（砂色）
    ctx.fillStyle = '#e2cd96';
    ctx.fillRect(0, Y(-23.4), W, Y(-17.6) - Y(-23.4));
    ctx.fillRect(X(20.6), Y(-40), X(27.4) - X(20.6), Y(-17.6) - Y(-40)); // 東の支流
    ctx.beginPath(); ctx.ellipse(X(-17), Y(10), 5.6 * S, 5.6 * S * 176 / 150, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(X(-34), Y(6), 6.1 * S, 6.1 * S * 176 / 150, 0, 0, 7); ctx.fill(); // 西の池
    // 北の丘・崖の陰影（高台）
    const cliffG = ctx.createLinearGradient(0, Y(-46), 0, Y(-29));
    cliffG.addColorStop(0, 'rgba(46,120,66,0.55)'); cliffG.addColorStop(0.75, 'rgba(90,170,90,0.25)');
    cliffG.addColorStop(1, 'rgba(90,170,90,0)');
    ctx.fillStyle = cliffG; ctx.fillRect(X(-46), Y(-46), X(46) - X(-46), Y(-29) - Y(-46));
    // 東の花畑・果樹園の土、西の森の深緑
    ctx.fillStyle = 'rgba(122,84,48,0.35)';
    ctx.beginPath(); ctx.ellipse(X(36), Y(8), 8.5 * S, 5.5 * S, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(30,105,55,0.32)';
    ctx.beginPath(); ctx.ellipse(X(-36), Y(-6), 10 * S, 13 * S, 0, 0, 7); ctx.fill();
    for(let i = 0; i < 2600; i++){
      const fx = X(36) + (srand() - 0.5) * 15 * S, fy = Y(8) + (srand() - 0.5) * 9.5 * S;
      ctx.fillStyle = spick(['#ff8fab','#ffd166','#ffffff','#ff6b6b','#c39bd3','#7fd4e8']);
      ctx.beginPath(); ctx.arc(fx, fy, srange(2.4, 4.6), 0, 7); ctx.fill();
    }
    // 砂浜
    const sg = ctx.createLinearGradient(0, Y(14.6), 0, Y(19.5));
    sg.addColorStop(0, 'rgba(242,221,174,0)'); sg.addColorStop(0.35, '#f2ddae');
    sg.addColorStop(0.8, '#eed49e'); sg.addColorStop(1, '#e3c48c');
    ctx.fillStyle = sg; ctx.fillRect(0, Y(14.6), W, H - Y(14.6));
    for(let i = 0; i < 9000; i++){
      const x = srand() * W, y = Y(15.2) + srand() * (H - Y(15.2));
      ctx.fillStyle = spick(['rgba(190,150,90,0.35)','rgba(255,250,225,0.5)','rgba(220,180,120,0.4)']);
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    // 道（土の道＋縁の石）
    function path(x1, z1, x2, z2, wUnits){
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#cdb183'; ctx.lineWidth = wUnits * S + 12;
      ctx.beginPath(); ctx.moveTo(X(x1), Y(z1)); ctx.lineTo(X(x2), Y(z2)); ctx.stroke();
      ctx.strokeStyle = '#eedcb2'; ctx.lineWidth = wUnits * S;
      ctx.beginPath(); ctx.moveTo(X(x1), Y(z1)); ctx.lineTo(X(x2), Y(z2)); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,248,225,0.5)'; ctx.lineWidth = wUnits * S * 0.55;
      ctx.beginPath(); ctx.moveTo(X(x1), Y(z1)); ctx.lineTo(X(x2), Y(z2)); ctx.stroke();
      // 小石
      const len = Math.hypot(x2 - x1, z2 - z1);
      for(let i = 0; i < len * 13; i++){
        const t = srand(), off = srange(-0.42, 0.42) * wUnits;
        const px = X(x1 + (x2 - x1) * t) + off * S * (Math.abs(z2 - z1) > Math.abs(x2 - x1) ? 1 : 0);
        const py = Y(z1 + (z2 - z1) * t) + off * S * (Math.abs(z2 - z1) > Math.abs(x2 - x1) ? 0 : 1);
        ctx.fillStyle = spick(['rgba(180,152,105,0.4)','rgba(255,250,230,0.5)','rgba(210,182,132,0.4)']);
        ctx.beginPath(); ctx.ellipse(px, py, srange(1.6, 3.6), srange(1.3, 2.8), srand() * 3, 0, 7); ctx.fill();
      }
    }
    path(0, -24, 0, 16.5, 3.4);          // 本通り
    path(-42, -7, 42, -7, 3.0);          // 横道 北（東西の新区画へ）
    path(-42, 4, 42, 4, 2.8);            // 横道 南
    path(-6.5, 10.6, -6.5, 13.5, 2.0);   // 自宅前
    path(7.5, 11, 7.5, 13.5, 2.2);       // 店前
    path(-17, 4, -17, 5.6, 1.8);         // 池へ
    path(-28, -18, -28, 15, 2.6);        // 西の森通り
    path(31, -18, 31, 15, 2.6);          // 東の通り
    path(-28, 12.5, -40, 12.5, 2.2);     // キャンプ場へ
    path(31, -4, 36, -4, 2.2);           // 博物館前
    path(0, -24, 0, -38, 2.6);           // 北の丘へ（駅の先）
    path(0, -34, 20, -34, 2.2);          // 滝の展望へ
    path(-28, -7, -34, -7, 2.0);         // 西の池へ
    // 広場（石畳）
    const pcx = X(0), pcy = Y(2), pr = 5.6 * S;
    ctx.beginPath(); ctx.arc(pcx, pcy, pr + 10, 0, 7); ctx.fillStyle = '#b99a68'; ctx.fill();
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, 7); ctx.fillStyle = '#ecdcba'; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, 7); ctx.clip();
    for(let ring = 1; ring <= 5; ring++){
      ctx.beginPath(); ctx.arc(pcx, pcy, pr * ring / 5, 0, 7);
      ctx.strokeStyle = 'rgba(165,135,90,0.65)'; ctx.lineWidth = 4; ctx.stroke();
    }
    for(let i = 0; i < 24; i++){
      const a = i / 24 * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(pcx + Math.cos(a) * pr * 0.2, pcy + Math.sin(a) * pr * 0.2);
      ctx.lineTo(pcx + Math.cos(a) * pr, pcy + Math.sin(a) * pr);
      ctx.strokeStyle = 'rgba(165,135,90,0.5)'; ctx.lineWidth = 3.4; ctx.stroke();
    }
    for(let i = 0; i < 2600; i++){
      const a = srand() * 7, r = Math.sqrt(srand()) * pr;
      ctx.fillStyle = spick(['rgba(190,160,110,0.4)','rgba(255,250,235,0.55)']);
      ctx.fillRect(pcx + Math.cos(a) * r, pcy + Math.sin(a) * r, 3, 3);
    }
    // 中央メダリオン（星）
    ctx.fillStyle = 'rgba(229,107,111,0.75)';
    ctx.beginPath();
    for(let i = 0; i < 10; i++){
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? pr * 0.085 : pr * 0.19;
      const px = pcx + Math.cos(a) * r, py = pcy + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // 木の下の土・花壇
    const beds = [[-6.5,11.8],[7.5,12.2],[-13,-1.6],[13,-3.4],[-15,8.6],[15,7.6],[-8,-10.4],[9,-11.4],[3.4,-2.2],[-3.6,5.6]];
    beds.forEach(([bx, bz])=>{
      ctx.beginPath(); ctx.ellipse(X(bx), Y(bz), 1.9 * S, 0.85 * S, 0, 0, 7);
      ctx.fillStyle = '#8a6a44'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(X(bx), Y(bz), 1.72 * S, 0.7 * S, 0, 0, 7);
      ctx.fillStyle = '#75572f'; ctx.fill();
      for(let i = 0; i < 90; i++){
        const a = srand() * 7, r = Math.sqrt(srand());
        ctx.fillStyle = spick(['#ff8fab','#ffd166','#ffffff','#ff6b6b','#c39bd3','#7fd4e8']);
        ctx.beginPath(); ctx.arc(X(bx) + Math.cos(a) * r * 1.6 * S, Y(bz) + Math.sin(a) * r * 0.58 * S, srange(3, 5.4), 0, 7); ctx.fill();
      }
    });
    // 飛び石（池・川岸）
    for(let i = 0; i < 60; i++){
      const a = srand() * 7;
      const px = X(-17) + Math.cos(a) * srange(4.9, 5.5) * S, py = Y(10) + Math.sin(a) * srange(4.9, 5.5) * S;
      ctx.fillStyle = spick(['#b8b0a2','#a29a8c','#c9c2b4']);
      ctx.beginPath(); ctx.ellipse(px, py, srange(5, 10), srange(4, 7), a, 0, 7); ctx.fill();
    }
  });
}

/* ---------- 繰り返し素材テクスチャ ---------- */
export function woodTexture(base = 0xa9743f, repeat = [1,1]){
  return canvasTex('wood' + base + repeat, 256, 256, (ctx, W, H) => {
    reseed(base);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, W, H);
    for(let p = 0; p < 4; p++){
      const y0 = p * 64;
      ctx.fillStyle = shade(base, srange(0.92, 1.08)); ctx.fillRect(0, y0, W, 64);
      for(let i = 0; i < 26; i++){
        ctx.strokeStyle = `rgba(70,45,20,${srange(0.08, 0.24)})`;
        ctx.lineWidth = srange(0.8, 2.2);
        ctx.beginPath();
        const yy = y0 + srand() * 64;
        ctx.moveTo(0, yy);
        ctx.bezierCurveTo(W * 0.3, yy + srange(-4, 4), W * 0.7, yy + srange(-4, 4), W, yy + srange(-3, 3));
        ctx.stroke();
      }
      if(srand() < 0.8){
        const kx = srand() * W, ky = y0 + srange(14, 50);
        ctx.strokeStyle = 'rgba(70,45,20,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(kx, ky, 7, 4.6, 0, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(kx, ky, 3.4, 2.2, 0, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(60,38,16,0.55)'; ctx.fillRect(0, y0 + 62, W, 2.4);
      ctx.fillStyle = 'rgba(255,235,200,0.20)'; ctx.fillRect(0, y0, W, 2);
    }
  }, { repeat });
}
export function roofTexture(base = 0xe56b6f, repeat = [3,2]){
  return canvasTex('roof' + base + repeat, 256, 256, (ctx, W, H) => {
    reseed(base + 7);
    ctx.fillStyle = shade(base, 0.82); ctx.fillRect(0, 0, W, H);
    const rows = 6, cols = 6, tw = W / cols, th = H / rows;
    for(let r = 0; r < rows; r++){
      for(let c = -1; c < cols + 1; c++){
        const cx = c * tw + (r % 2 ? tw / 2 : 0) + tw / 2, cy = r * th;
        const grad = ctx.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0);
        grad.addColorStop(0, shade(base, 0.78));
        grad.addColorStop(0.5, shade(base, srange(1.02, 1.14)));
        grad.addColorStop(1, shade(base, 0.74));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - tw / 2, cy);
        ctx.lineTo(cx + tw / 2, cy);
        ctx.lineTo(cx + tw / 2, cy + th * 0.72);
        ctx.arc(cx, cy + th * 0.72, tw / 2, 0, Math.PI);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(60,25,25,0.35)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath(); ctx.ellipse(cx - tw * 0.14, cy + th * 0.4, tw * 0.13, th * 0.3, 0.2, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(0, r * th + th * 1.14, W, 5);
    }
  }, { repeat });
}
export function stuccoTexture(base = 0xfff1d6, repeat = [2,1]){
  return canvasTex('stucco' + base + repeat, 256, 256, (ctx, W, H) => {
    reseed(base + 13);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, W, H);
    for(let i = 0; i < 260; i++){
      const x = srand() * W, y = srand() * H, r = srange(8, 42);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, srand() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(150,120,85,0.10)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    for(let i = 0; i < 5200; i++){
      ctx.fillStyle = srand() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(140,110,80,0.12)';
      ctx.fillRect(srand() * W, srand() * H, 1.8, 1.8);
    }
    // 下部のレンガ帯
    ctx.fillStyle = 'rgba(176,116,88,0.9)'; ctx.fillRect(0, H - 34, W, 34);
    ctx.strokeStyle = 'rgba(255,240,220,0.75)'; ctx.lineWidth = 2.4;
    for(let r = 0; r < 2; r++){
      ctx.beginPath(); ctx.moveTo(0, H - 34 + r * 17); ctx.lineTo(W, H - 34 + r * 17); ctx.stroke();
      for(let c = 0; c < 6; c++){
        const x = c * (W / 6) + (r % 2 ? W / 12 : 0);
        ctx.beginPath(); ctx.moveTo(x, H - 34 + r * 17); ctx.lineTo(x, H - 17 + r * 17); ctx.stroke();
      }
    }
  }, { repeat });
}
export function barkTexture(repeat = [2,1]){
  return canvasTex('bark' + repeat, 256, 256, (ctx, W, H) => {
    reseed(4242);
    ctx.fillStyle = '#8a5a38'; ctx.fillRect(0, 0, W, H);
    for(let i = 0; i < 90; i++){
      const x = srand() * W;
      ctx.strokeStyle = spick(['rgba(60,38,18,0.55)','rgba(120,80,45,0.6)','rgba(170,120,75,0.5)']);
      ctx.lineWidth = srange(2.5, 7);
      ctx.beginPath(); ctx.moveTo(x, -6);
      ctx.bezierCurveTo(x + srange(-13, 13), H * 0.33, x + srange(-13, 13), H * 0.66, x + srange(-9, 9), H + 6);
      ctx.stroke();
    }
    for(let i = 0; i < 8; i++){
      const kx = srand() * W, ky = srand() * H;
      ctx.strokeStyle = 'rgba(52,32,14,0.65)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(kx, ky, 8, 12, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(kx, ky, 3.6, 6, 0, 0, 7); ctx.stroke();
    }
  }, { repeat });
}
export function leafTexture(base = 0x4fae52){
  return canvasTex('leaf' + base, 256, 256, (ctx, W, H) => {
    reseed(base + 29);
    ctx.fillStyle = shade(base, 0.94); ctx.fillRect(0, 0, W, H);
    for(let i = 0; i < 1500; i++){
      const x = srand() * W, y = srand() * H, a = srand() * Math.PI * 2, s = srange(6, 13);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = mixHex(base, spick([0x3f9448, 0x74c96a, 0xa8e58e, 0x5fbc5a, 0xc4f0a0]), srand() * 0.62);
      ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.52, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(30,90,40,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
      ctx.restore();
    }
    for(let i = 0; i < 260; i++){
      ctx.fillStyle = 'rgba(230,255,200,0.20)';
      ctx.beginPath(); ctx.arc(srand() * W, srand() * H, srange(1.6, 3.6), 0, 7); ctx.fill();
    }
  }, { repeat: [2,2] });
}
export function fabricTexture(kind, c1, c2, repeat = [2,2]){
  return canvasTex('fab' + kind + c1 + c2 + repeat, 256, 256, (ctx, W, H) => {
    reseed(c1 + kind.length);
    ctx.fillStyle = hex(c1); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = hex(c2);
    if(kind === 'stripe'){
      for(let y = 0; y < H; y += 64) ctx.fillRect(0, y, W, 30);
    }else if(kind === 'check'){
      ctx.globalAlpha = 0.55;
      for(let x = 0; x < W; x += 64) ctx.fillRect(x, 0, 30, H);
      for(let y = 0; y < H; y += 64) ctx.fillRect(0, y, W, 30);
      ctx.globalAlpha = 1;
    }else if(kind === 'dot'){
      for(let r = 0; r < 4; r++) for(let c = 0; c < 4; c++){
        ctx.beginPath(); ctx.arc(c * 64 + (r % 2 ? 48 : 16), r * 64 + 32, 11, 0, 7); ctx.fill();
      }
    }else if(kind === 'star'){
      for(let r = 0; r < 3; r++) for(let c = 0; c < 3; c++){
        const cx = c * 86 + (r % 2 ? 64 : 30), cy = r * 86 + 44;
        ctx.beginPath();
        for(let i = 0; i < 10; i++){
          const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 9 : 21;
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
    }else if(kind === 'leaf'){
      for(let i = 0; i < 46; i++){
        const x = srand() * W, y = srand() * H, a = srand() * 7;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, 0, 17, 8, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
    }
    // 織り目
    ctx.globalAlpha = 0.05; ctx.fillStyle = '#000';
    for(let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.globalAlpha = 1;
  }, { repeat });
}
export function stoneTexture(base = 0xb8b0a2, repeat = [2,2]){
  return canvasTex('stone' + base + repeat, 256, 256, (ctx, W, H) => {
    reseed(base + 3);
    ctx.fillStyle = shade(base, 0.72); ctx.fillRect(0, 0, W, H);
    for(let r = 0; r < 4; r++) for(let c = 0; c < 4; c++){
      const x = c * 64 + (r % 2 ? 30 : 4), y = r * 64 + 5;
      ctx.fillStyle = shade(base, srange(0.92, 1.12));
      ctx.beginPath();
      ctx.roundRect(x, y, 56, 54, 17); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.ellipse(x + 20, y + 15, 15, 7, -0.4, 0, 7); ctx.fill();
      for(let i = 0; i < 40; i++){
        ctx.fillStyle = 'rgba(90,85,75,0.22)';
        ctx.fillRect(x + srand() * 52, y + srand() * 50, 2, 2);
      }
    }
  }, { repeat });
}
export function wallpaperTexture(base, pattern){
  return canvasTex('wall' + base + pattern, 256, 256, (ctx, W, H) => {
    reseed(base);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    if(pattern === 'star'){
      for(let r = 0; r < 4; r++) for(let c = 0; c < 4; c++){
        const cx = c * 64 + (r % 2 ? 48 : 16), cy = r * 64 + 32;
        ctx.beginPath();
        for(let i = 0; i < 10; i++){
          const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 6 : 14;
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
    }else if(pattern === 'stripe'){
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      for(let x = 0; x < W; x += 42) ctx.fillRect(x, 0, 19, H);
    }else{
      for(let r = 0; r < 5; r++) for(let c = 0; c < 5; c++){
        ctx.beginPath(); ctx.arc(c * 52 + (r % 2 ? 40 : 14), r * 52 + 26, 7.5, 0, 7); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(120,90,60,0.10)'; ctx.fillRect(0, H - 26, W, 26);
  }, { repeat: [3,2] });
}
export function floorTexture(repeat = [3,3]){
  return canvasTex('floor' + repeat, 256, 256, (ctx, W, H) => {
    reseed(777);
    for(let p = 0; p < 4; p++){
      const x0 = p * 64;
      ctx.fillStyle = spick(['#d9a86c','#e2b478','#d09c5e','#e8bc84']);
      ctx.fillRect(x0, 0, 64, H);
      for(let i = 0; i < 22; i++){
        ctx.strokeStyle = `rgba(120,78,38,${srange(0.1, 0.26)})`; ctx.lineWidth = srange(0.8, 2);
        ctx.beginPath();
        const xx = x0 + srand() * 64;
        ctx.moveTo(xx, 0); ctx.bezierCurveTo(xx + srange(-4, 4), H * 0.3, xx + srange(-4, 4), H * 0.7, xx, H);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(100,64,30,0.6)'; ctx.fillRect(x0 + 62, 0, 2.4, H);
      const jointY = srand() * H;
      ctx.fillRect(x0, jointY, 64, 2.4);
    }
  }, { repeat });
}
export function signTexture(text, sub){
  return canvasTex('sign' + text, 512, 192, (ctx, W, H) => {
    reseed(55);
    ctx.fillStyle = '#fff6e0'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#8a5a38'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.roundRect(10, 10, W - 20, H - 20, 34); ctx.stroke();
    ctx.strokeStyle = '#5da85f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(26, 26, W - 52, H - 52, 24); ctx.stroke();
    // 葉っぱ
    ctx.save(); ctx.translate(74, H / 2); ctx.rotate(-0.6);
    ctx.fillStyle = '#5da85f';
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 20, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3e7d46'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(38, 0); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#4a3b2c';
    ctx.font = '900 62px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2 + 34, H / 2 - (sub ? 24 : 0));
    if(sub){
      ctx.font = '700 32px "Zen Maru Gothic",sans-serif';
      ctx.fillStyle = '#7a6752';
      ctx.fillText(sub, W / 2 + 34, H / 2 + 42);
    }
  });
}
export function doorTexture(base){
  return canvasTex('door' + base, 256, 384, (ctx, W, H) => {
    reseed(base);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, W, H);
    for(let i = 0; i < 40; i++){
      ctx.strokeStyle = `rgba(50,30,12,${srange(0.08, 0.2)})`; ctx.lineWidth = srange(1, 2.6);
      const x = srand() * W;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + srange(-6, 6), H); ctx.stroke();
    }
    [[26,26,W-52,150],[26,200,W-52,150]].forEach(([x,y,w,h])=>{
      ctx.strokeStyle = 'rgba(50,30,12,0.55)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 15); ctx.stroke();
    });
  });
}
/* スプライト用ソフトテクスチャ */
export function softCircleTexture(){
  return canvasTex('softCircle', 128, 128, (ctx, W, H) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
}
export function petalTexture(){
  return canvasTex('petal', 64, 64, (ctx) => {
    ctx.translate(32, 32); ctx.rotate(0.6);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(255,235,242,1)');
    g.addColorStop(0.7, 'rgba(255,183,205,0.95)');
    g.addColorStop(1, 'rgba(255,150,185,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, 7); ctx.fill();
  });
}
export function cloudTexture(){
  return canvasTex('cloud', 256, 128, (ctx, W, H) => {
    reseed(31);
    for(let i = 0; i < 26; i++){
      const x = 40 + srand() * (W - 80), y = 44 + srand() * 44, r = srange(18, 42);
      const g = ctx.createRadialGradient(x, y - r * 0.25, 1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.65, 'rgba(255,252,248,0.55)');
      g.addColorStop(1, 'rgba(255,250,245,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // 下部の陰
    const g2 = ctx.createLinearGradient(0, 60, 0, H);
    g2.addColorStop(0, 'rgba(180,200,230,0)');
    g2.addColorStop(1, 'rgba(165,190,225,0.30)');
    ctx.fillStyle = g2; ctx.fillRect(0, 60, W, H - 60);
  });
}
export function grassBladeTexture(){
  return canvasTex('blade', 128, 128, (ctx, W, H) => {
    reseed(99);
    ctx.clearRect(0, 0, W, H);
    for(let i = 0; i < 15; i++){
      const x = 12 + i * 7.4 + srange(-3, 3), lean = srange(-17, 17), hgt = srange(74, 122);
      const grad = ctx.createLinearGradient(0, H, 0, H - hgt);
      grad.addColorStop(0, '#3f9448'); grad.addColorStop(0.6, '#63c463'); grad.addColorStop(1, '#a8e58e');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 4.2, H);
      ctx.quadraticCurveTo(x - 2, H - hgt * 0.6, x + lean, H - hgt);
      ctx.quadraticCurveTo(x + 2.4, H - hgt * 0.55, x + 4.2, H);
      ctx.closePath(); ctx.fill();
    }
  });
}

/* ---------- ポストプロセス（ブルーム＋カラーグレーディング＋ビネット） ----------
   three.js examples の EffectComposer/UnrealBloomPass 相当を1パスで自前実装。
   MSAA付きHalfFloatレンダーターゲットに描き、合成シェーダで仕上げる。 */
export class PostFX {
  constructor(renderer){
    this.renderer = renderer;
    this.enabled = true;
    this.bloom = 0.55;
    this.rt = new THREE.WebGLRenderTarget(2, 2, {
      type: THREE.HalfFloatType, samples: 4,
      colorSpace: THREE.LinearSRGBColorSpace,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      generateMipmaps: true,
    });
    this.uniforms = {
      tDiffuse: { value: this.rt.texture },
      uTexel: { value: new THREE.Vector2(1/390, 1/844) },
      uBloom: { value: this.bloom },
      uSaturation: { value: 1.06 },
      uWarmth: { value: 0.035 },
      uNight: { value: 0 },
      uTime: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform vec2 uTexel;
        uniform float uBloom, uSaturation, uWarmth, uNight, uTime;
        vec3 bright(vec3 c){
          float l = max(c.r, max(c.g, c.b));
          return c * smoothstep(1.1, 2.3, l);
        }
        void main(){
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          if(uBloom > 0.001){
            vec3 acc = bright(textureLod(tDiffuse, vUv, 2.0).rgb) * 1.4;
            float total = 1.4;
            for(int i = 0; i < 8; i++){
              float a = float(i) / 8.0 * 6.28318;
              vec2 dir = vec2(cos(a), sin(a));
              acc += bright(textureLod(tDiffuse, vUv + dir * uTexel * 6.0, 2.5).rgb) * 0.8;
              acc += bright(textureLod(tDiffuse, vUv + dir * uTexel * 13.0, 3.5).rgb) * 0.45;
              total += 1.25;
            }
            col += (acc / total) * uBloom;
          }
          // カラーグレーディング: 暖色寄り・彩度・影に青緑の空気感
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(vec3(lum), col, uSaturation);
          col *= vec3(1.0 + uWarmth, 1.0, 1.0 - uWarmth * 1.15);
          col += vec3(0.012, 0.02, 0.03) * (1.0 - smoothstep(0.0, 0.55, lum)) * (0.5 + uNight);
          col = mix(col, col * vec3(0.94, 0.99, 1.1), uNight * 0.55);
          // ビネット
          vec2 d = vUv - 0.5;
          col *= 1.0 - dot(d, d) * 0.34;
          gl_FragColor = vec4(max(col,vec3(0.0)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  }
  setQuality(level){
    // 低画質ではマルチサンプルとブルーム専用のミップ生成を省く。
    const samples = [4, 2, 0, 0][level];
    const mips = level < 3;
    if(this.rt.samples === samples && this.rt.texture.generateMipmaps === mips) return;
    this.rt.dispose();
    this.rt.samples = samples;
    this.rt.texture.generateMipmaps = mips;
    this.rt.texture.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  }
  setSize(w, h, pixelRatio){
    const pw = Math.max(2, Math.floor(w * pixelRatio)), ph = Math.max(2, Math.floor(h * pixelRatio));
    this.rt.setSize(pw, ph);
    this.uniforms.uTexel.value.set(1 / pw, 1 / ph);
  }
  render(scene, camera, t, night){
    if(!this.enabled){
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
      return;
    }
    this.uniforms.uTime.value = t;
    this.uniforms.uNight.value = night;
    this.uniforms.uBloom.value = this.bloom;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }
}

/* ---------- パーティクル（花びら・蛍・煙・噴水） ----------
   位置計算は頂点シェーダ。CPU負荷ほぼゼロ。 */
function pointsSystem(count, tex, vertexBody, opts = {}){
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 4);
  for(let i = 0; i < count; i++){
    pos[i*3] = Math.random(); pos[i*3+1] = Math.random(); pos[i*3+2] = Math.random();
    seed[i*4] = Math.random(); seed[i*4+1] = Math.random(); seed[i*4+2] = Math.random(); seed[i*4+3] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const uniforms = {
    uTime: { value: 0 }, uOpacity: { value: 1 },
    uCenter: { value: new THREE.Vector3() },
    uTex: { value: tex }, uPixelRatio: { value: 1 },
    uOrigins: { value: Array.from({length: 8}, () => new THREE.Vector3(0, -50, 0)) },
    uColor: { value: new THREE.Color(opts.color ?? 0xffffff) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uPixelRatio;
      uniform vec3 uCenter;
      uniform vec3 uOrigins[8];
      varying float vAlpha;
      varying float vRot;
      void main(){
        vec3 p; float size; vAlpha = 1.0; vRot = 0.0;
        ${vertexBody}
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = size * uPixelRatio * 120.0 / max(1.0, -mv.z);
      }`,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vAlpha;
      varying float vRot;
      void main(){
        vec2 uv = gl_PointCoord - 0.5;
        float c = cos(vRot), s = sin(vRot);
        uv = mat2(c, -s, s, c) * uv + 0.5;
        vec4 tex = texture2D(uTex, uv);
        gl_FragColor = vec4(uColor, tex.a * vAlpha * uOpacity);
        if(gl_FragColor.a < 0.01) discard;
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = opts.renderOrder ?? 5;
  return { points, uniforms };
}

export function createParticles(){
  const group = new THREE.Group();
  // 花びら・葉っぱ（昼）
  const petals = pointsSystem(240, petalTexture(), `
    float fall = fract(aSeed.y + uTime * (0.016 + aSeed.w * 0.014));
    vec3 box = vec3(46.0, 11.0, 46.0);
    vec3 base = position * box;
    base.x += sin(uTime * 0.7 + aSeed.x * 40.0) * 1.6 + uTime * 0.55;
    base.z += cos(uTime * 0.55 + aSeed.z * 40.0) * 1.4;
    base.y = (1.0 - fall) * box.y + 0.25;
    p = uCenter + mod(base, box) - box * vec3(0.5, 0.0, 0.5);
    size = 0.85 + aSeed.w * 0.95;
    vRot = uTime * (0.8 + aSeed.x) + aSeed.y * 6.28;
    vAlpha = smoothstep(0.0, 0.08, fall) * smoothstep(1.0, 0.92, fall) * 0.78;
  `);
  group.add(petals.points);
  // 蛍（夜）
  const fireflies = pointsSystem(130, softCircleTexture(), `
    vec3 box = vec3(44.0, 3.4, 44.0);
    vec3 base = position * box;
    base.x += sin(uTime * (0.24 + aSeed.w * 0.2) + aSeed.x * 50.0) * 2.4;
    base.z += cos(uTime * (0.2 + aSeed.x * 0.2) + aSeed.z * 50.0) * 2.4;
    base.y = 0.55 + position.y * 2.6 + sin(uTime * 0.9 + aSeed.y * 40.0) * 0.4;
    p = uCenter + mod(base, box) - box * vec3(0.5, 0.0, 0.5);
    float pulse = 0.5 + 0.5 * sin(uTime * (1.4 + aSeed.w * 1.6) + aSeed.x * 60.0);
    size = 1.1 + pulse * 1.5;
    vAlpha = pulse * pulse;
  `, { additive: true, color: 0xffe98a, renderOrder: 6 });
  group.add(fireflies.points);
  // 煙突の煙
  const smoke = pointsSystem(160, softCircleTexture(), `
    vec3 origin = uOrigins[int(aSeed.w * 7.99)];
    float life = fract(aSeed.y + uTime * 0.055);
    p = origin + vec3(
      sin(life * 9.0 + aSeed.x * 20.0) * 0.35 * life + life * 1.7,
      life * 4.6,
      cos(life * 7.0 + aSeed.z * 20.0) * 0.3 * life);
    size = 3.2 + life * 9.0;
    vAlpha = (1.0 - life) * smoothstep(0.0, 0.14, life) * 0.34;
  `, { color: 0xf4f7fa, renderOrder: 4 });
  group.add(smoke.points);
  // 噴水のしぶき
  const fountain = pointsSystem(420, softCircleTexture(), `
    vec3 origin = uOrigins[0];
    float life = fract(aSeed.y + uTime * 0.85);
    float ang = aSeed.x * 6.28318;
    float rad = 0.25 + aSeed.z * 1.55;
    vec3 vel = vec3(cos(ang) * rad, 3.1 + aSeed.w * 1.15, sin(ang) * rad);
    p = origin + vel * life + vec3(0.0, -4.4, 0.0) * life * life;
    size = 0.85 + aSeed.w * 0.9;
    vAlpha = (1.0 - life * 0.75) * 0.85;
  `, { color: 0xd8f2fb, renderOrder: 6 });
  group.add(fountain.points);
  return { group, petals, fireflies, smoke, fountain,
    update(t, center, night, pixelRatio){
      [petals, fireflies, smoke, fountain].forEach(s => {
        s.uniforms.uTime.value = t;
        s.uniforms.uPixelRatio.value = pixelRatio;
        s.uniforms.uCenter.value.copy(center);
      });
      petals.uniforms.uOpacity.value = 1 - night * 0.92;
      fireflies.uniforms.uOpacity.value = Math.max(0, (night - 0.35) / 0.65);
      smoke.uniforms.uOpacity.value = 1 - night * 0.35;
    } };
}

/* ---------- SVGアイコン（絵文字廃止・デュオトーン自作） ---------- */
const P = {
  bag: '<path d="M8.5 7.5V6a3.5 3.5 0 0 1 7 0v1.5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M5.6 7.5h12.8a2 2 0 0 1 2 2v9.2a2.8 2.8 0 0 1-2.8 2.8H6.4a2.8 2.8 0 0 1-2.8-2.8V9.5a2 2 0 0 1 2-2Z" opacity=".3"/><path d="M3.6 12.2h16.8v2.2H3.6Z" opacity=".65"/><path d="M9.4 15.8h5.2a1.3 1.3 0 0 1 1.3 1.3v1.7a1.3 1.3 0 0 1-1.3 1.3H9.4a1.3 1.3 0 0 1-1.3-1.3v-1.7a1.3 1.3 0 0 1 1.3-1.3Z"/>',
  book: '<path d="M12 6.4C10.5 4.9 7.8 4.3 5 4.7a1.7 1.7 0 0 0-1.5 1.7v11.2c0 1 .9 1.7 1.9 1.6 2.5-.4 4.9.1 6.6 1.6 1.7-1.5 4.1-2 6.6-1.6 1 .1 1.9-.6 1.9-1.6V6.4a1.7 1.7 0 0 0-1.5-1.7c-2.8-.4-5.5.2-7 1.7Z" opacity=".3"/><path d="M12 6.4v14.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M6.2 8.6c1.3-.2 2.6 0 3.7.6M6.2 12c1.3-.2 2.6 0 3.7.6M14.1 9.2c1.1-.6 2.4-.8 3.7-.6M14.1 12.6c1.1-.6 2.4-.8 3.7-.6" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  gear: '<path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Z"/><path d="M12 2.8l1.1 2.7 2.8-1 1 2.8 2.9.4-.7 2.8 2.1 2-2.1 2 .7 2.8-2.9.4-1 2.8-2.8-1L12 21.2l-1.1-2.7-2.8 1-1-2.8-2.9-.4.7-2.8-2.1-2 2.1-2-.7-2.8 2.9-.4 1-2.8 2.8 1L12 2.8Z" opacity=".3"/>',
  hand: '<path d="M8.2 11.6V5.4a1.5 1.5 0 0 1 3 0v4.6V4.2a1.5 1.5 0 0 1 3 0V10V4.8a1.5 1.5 0 0 1 3 0v6.4c1.9-.6 3.3.8 3.1 2.7-.3 3.9-2.4 7.3-6.4 7.3-3.6 0-5.3-1.9-7-5.2-.6-1.2-1.3-3.1-.5-4 .7-.9 2-.4 2.8.7V11.6Z" opacity=".9"/>',
  talk: '<path d="M12 3.5c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-1 0-2-.13-2.9-.4L4 20.6l1.1-4.2C3.8 15 3 13.1 3 10.9c0-4.1 4-7.4 9-7.4Z" opacity=".3"/><circle cx="8" cy="10.9" r="1.45"/><circle cx="12" cy="10.9" r="1.45"/><circle cx="16" cy="10.9" r="1.45"/>',
  fish: '<path d="M3 12c2.8-3.8 6.4-5.7 10-5.7 3.9 0 6.7 2.6 8 5.7-1.3 3.1-4.1 5.7-8 5.7-3.6 0-7.2-1.9-10-5.7Z" opacity=".32"/><path d="M3 12c1.7 2.3 3.7 3.9 5.9 4.8L6.6 20c2.9.5 6.6-.8 9-3.1M9 7.2c2.5-1 5.6-.9 8 .6-1.3.5-2.2 1.4-2.7 2.7" opacity=".85"/><circle cx="16.6" cy="10.6" r="1.35"/>',
  net: '<circle cx="10" cy="9" r="6.4" opacity=".28"/><circle cx="10" cy="9" r="6.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 4.6c2.6 2.8 5.4 5.7 8 8.8M14 4.6c-2.6 2.8-5.4 5.7-8 8.8M3.8 9h12.4" stroke="currentColor" stroke-width="1.1" fill="none" opacity=".65"/><path d="M14.8 13.8 20.6 19.6a1.5 1.5 0 0 1-2.1 2.1l-5.8-5.8Z"/>',
  shovel: '<path d="M14.8 3.2a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8l-1.4 1.4-4.6-4.6 1.4-1.4-.6-.6a1 1 0 0 1 0-1.4l-.8.6Z" opacity=".35"/><path d="M13.6 7.6l2.8 2.8-6.9 6.9-2.8-2.8Z"/><path d="M8.4 13.2c-2.9.4-5.2 2.9-5.6 6.2-.1 1 .7 1.8 1.7 1.7 3.3-.4 5.8-2.7 6.2-5.6l-2.3-2.3Z"/>',
  door: '<path d="M6 21.5v-17A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v17h-2.6v-15H8.6v15H6Z" opacity=".35"/><circle cx="14.2" cy="12.2" r="1.35"/><path d="M3.5 21.5h17v-1.8h-17Z"/>',
  pin: '<path d="M14.5 3.5a2.4 2.4 0 0 1 3.4 0l2.6 2.6a2.4 2.4 0 0 1 0 3.4l-2.3 2.3-6.3-6.3Z" opacity=".35"/><path d="M11 7.2l5.8 5.8-7.4 7.4a1.6 1.6 0 0 1-2.3 0l-1.7-1.7a1.6 1.6 0 0 1 0-2.3Z"/><circle cx="15.4" cy="8.6" r="1.5"/>',
  fruit: '<path d="M12 8.2c.4-2.6 2-4.4 4.7-4.9.2 2.8-1.4 4.8-4 5.4" opacity=".55"/><path d="M12 8.6c-1.2-1.1-3-1.5-4.6-.8-2.6 1.1-3.7 4.4-2.9 7.6.8 3.1 3.1 6 5.1 6 1 0 1.4-.4 2.4-.4s1.4.4 2.4.4c2 0 4.3-2.9 5.1-6 .8-3.2-.3-6.5-2.9-7.6-1.6-.7-3.4-.3-4.6.8Z" opacity=".9"/><ellipse cx="8.6" cy="12.4" rx="1.5" ry="2.6" fill="#fff" opacity=".38" transform="rotate(-18 8.6 12.4)"/>',
  butterfly: '<path d="M11 10.5C8.6 5.9 4.9 3.9 3.2 5.4c-1.6 1.4-.4 4.9 2.2 6.8-2.2.8-3.4 3-2.4 4.7 1.1 1.9 4.9 1.4 8-1.9V10.5Z" opacity=".4"/><path d="M13 10.5c2.4-4.6 6.1-6.6 7.8-5.1 1.6 1.4.4 4.9-2.2 6.8 2.2.8 3.4 3 2.4 4.7-1.1 1.9-4.9 1.4-8-1.9V10.5Z" opacity=".75"/><path d="M12 8.4c-.9 0-1.5.9-1.5 2.1v6.4c0 1.4.7 2.4 1.5 2.4s1.5-1 1.5-2.4v-6.4c0-1.2-.6-2.1-1.5-2.1ZM10.2 7.2C9.4 5.4 8 4.3 6.4 4M13.8 7.2c.8-1.8 2.2-2.9 3.8-3.2" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
  sun: '<circle cx="12" cy="12" r="4.6"/><path d="M12 2.6v2.7M12 18.7v2.7M2.6 12h2.7M18.7 12h2.7M5.2 5.2l1.9 1.9M16.9 16.9l1.9 1.9M18.8 5.2l-1.9 1.9M7.1 16.9l-1.9 1.9" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" opacity=".75"/>',
  moon: '<path d="M19.8 15.6A8.6 8.6 0 0 1 8.4 4.2a.9.9 0 0 0-1.1-1.1A10.4 10.4 0 1 0 20.9 16.7a.9.9 0 0 0-1.1-1.1Z"/>',
  sunrise: '<path d="M6.5 17a5.5 5.5 0 0 1 11 0Z"/><path d="M12 4v2.6M5.6 7.6l1.8 1.8M18.4 7.6l-1.8 1.8M3 20.4h18M6.5 17h11" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/>',
  sunset: '<path d="M6.5 17a5.5 5.5 0 0 1 11 0Z" opacity=".8"/><path d="M12 4v3M10 5.6 12 7.8l2-2.2M5.6 9.4l1.6 1.6M18.4 9.4l-1.6 1.6M3 20.4h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
  question: '<path d="M9.2 9.4A2.9 2.9 0 1 1 12 12.2v1.6a1.5 1.5 0 0 1-3 0v-.6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="10.5" cy="17.8" r="1.6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7l-5.4 2.9 1.1-6L3.2 9.4l6.1-.8Z"/>',
  leaf: '<path d="M20 4C11 4.6 5.4 9 4.6 16.4c-.2 1.9.4 3.3.4 3.3s1.5.5 3.3.3C15.7 19.2 20 13.4 20 4Z" opacity=".45"/><path d="M5 19C8 13.5 12.5 9 18 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  shell: '<path d="M12 4c4.7 0 8.2 3.5 8.2 8 0 4-2.6 6.8-5 8.1H8.8C6.4 18.8 3.8 16 3.8 12 3.8 7.5 7.3 4 12 4Z" opacity=".38"/><path d="M12 20.4V6M6.4 18.6C7.6 13.8 9.6 9.4 12 5.4M17.6 18.6C16.4 13.8 14.4 9.4 12 5.4" stroke="currentColor" stroke-width="1.5" fill="none" opacity=".8"/>',
  bone: '<path d="M7.2 5.2a2.7 2.7 0 1 1 2.6-3.4c.8-.2 1.7.1 2.3.7l5 5c.6.6.9 1.5.7 2.3a2.7 2.7 0 1 1 3.4 2.6 2.7 2.7 0 1 1-2.6 3.4c-.8.2-1.7-.1-2.3-.7l-5-5c-.6-.6-1.5-.9-2.3-.7a2.7 2.7 0 1 1-1.8-4.2Z" transform="rotate(8 12 12)"/>',
  mushroom: '<path d="M12 3.4c4.9 0 8.6 3.4 8.6 7.6 0 1.2-1 2-2.2 2H5.6c-1.2 0-2.2-.8-2.2-2 0-4.2 3.7-7.6 8.6-7.6Z" opacity=".85"/><circle cx="8.6" cy="8.2" r="1.6" fill="#fff" opacity=".8"/><circle cx="15" cy="6.8" r="1.15" fill="#fff" opacity=".8"/><circle cx="16.4" cy="10.4" r="1" fill="#fff" opacity=".65"/><path d="M9.4 13h5.2l.8 6.2a2 2 0 0 1-2 2.3h-2.8a2 2 0 0 1-2-2.3Z" opacity=".45"/>',
  flower: '<g opacity=".55"><circle cx="12" cy="6.4" r="3.4"/><circle cx="17.3" cy="10.3" r="3.4"/><circle cx="15.3" cy="16.3" r="3.4"/><circle cx="8.7" cy="16.3" r="3.4"/><circle cx="6.7" cy="10.3" r="3.4"/></g><circle cx="12" cy="11.6" r="2.7"/>',
  sparkle: '<path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8Z"/><path d="M19 3.4l.8 2.4 2.4.8-2.4.8L19 9.8l-.8-2.4-2.4-.8 2.4-.8Z" opacity=".65"/>',
  chair: '<path d="M7 3.5A1.5 1.5 0 0 1 8.5 2h7A1.5 1.5 0 0 1 17 3.5v7h2.2a1.6 1.6 0 0 1 1.6 1.6V14H3.2v-1.9A1.6 1.6 0 0 1 4.8 10.5H7Z" opacity=".45"/><path d="M5 15.6h2.4v5.9H5zM16.6 15.6H19v5.9h-2.4z"/>',
  table: '<ellipse cx="12" cy="7" rx="8.6" ry="3.2" opacity=".55"/><path d="M10.6 9.8h2.8l.7 8h3.4v2.2h-11v-2.2h3.4Z"/>',
  lamp: '<path d="m12 2.8 2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 14.6l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7Z"/><path d="M11 17.4h2v3.4h-2zM8 20.8h8v1.7H8z" opacity=".6"/>',
  plant: '<path d="M12 12.5C12 8.6 9.6 5.8 5.9 5.2c.2 3.9 2.4 6.7 6.1 7.3Zm0 0c0-4.4 2.6-7.4 6.8-8-.1 4.4-2.6 7.4-6.8 8Zm0 0V8.2" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M5.4 13.4h13.2l-1.4 7.2a2 2 0 0 1-2 1.6H8.8a2 2 0 0 1-2-1.6Z" opacity=".55"/>',
  rug: '<ellipse cx="12" cy="12" rx="9" ry="7.4" opacity=".32"/><ellipse cx="12" cy="12" rx="6" ry="4.8" opacity=".55"/><ellipse cx="12" cy="12" rx="2.8" ry="2.1"/>',
  shelf: '<path d="M4 3.5h16v17H4Z" opacity=".3"/><path d="M4 9.2h16M4 15h16" stroke="currentColor" stroke-width="1.8"/><path d="M7 5.2v3.4M9.6 5.2v3.4M13 5.6v3M7.2 11v3.4M10 11v3.4M15.4 11.4v3M8 16.8v3M11.2 16.8v3M15 16.8v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  bed: '<path d="M3 18.5v-9a1.5 1.5 0 0 1 3 0v3h13.5A2.5 2.5 0 0 1 22 15v3.5h-2.4v-2.2H5.4v2.2Z" opacity=".5"/><circle cx="8.8" cy="10.6" r="2.5"/><path d="M12.4 12.5h6.4a2.2 2.2 0 0 1 2.2 2.2v1.6h-8.6Z"/>',
  tv: '<rect x="3" y="6.5" width="18" height="12" rx="2.4" opacity=".4"/><path d="M8.5 3.4 12 6.2l3.5-2.8" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="m10.4 9.8 4.6 2.7-4.6 2.7Z"/><path d="M8.5 21.2h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  swatch: '<rect x="4" y="3.5" width="16" height="17" rx="2.6" opacity=".35"/><circle cx="9" cy="9" r="1.7"/><circle cx="15" cy="9" r="1.7" opacity=".7"/><circle cx="9" cy="15" r="1.7" opacity=".7"/><circle cx="15" cy="15" r="1.7"/>',
  tag: '<path d="M4.2 4.2h7l9.1 9.1a2 2 0 0 1 0 2.9l-4.2 4.2a2 2 0 0 1-2.9 0L4.2 11.3Z" opacity=".45"/><circle cx="8.4" cy="8.4" r="1.8"/>',
  home: '<path d="m12 3.2 9 8h-2.7v8.6a1.7 1.7 0 0 1-1.7 1.7h-3.4v-6.2H10.8v6.2H7.4a1.7 1.7 0 0 1-1.7-1.7v-8.6H3Z"/>',
  heart: '<path d="M12 20.6C6.4 16.9 3.4 13.6 3.4 9.9 3.4 7 5.6 4.9 8.2 4.9c1.5 0 3 .8 3.8 2 .8-1.2 2.3-2 3.8-2 2.6 0 4.8 2.1 4.8 5 0 3.7-3 7-8.6 10.7Z"/>',
  coin: '<circle cx="12" cy="12" r="8.6" opacity=".45"/><circle cx="12" cy="12" r="5.6" opacity=".8"/><path d="m12 8.6 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3Z" fill="#fff" opacity=".85"/>',
  check: '<path d="m5 12.6 4.4 4.4L19 7.4" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  sofa: '<path d="M6 11V7.4A2.4 2.4 0 0 1 8.4 5h7.2A2.4 2.4 0 0 1 18 7.4V11h1a2.6 2.6 0 0 1 2.6 2.6V18h-2.2v1.8h-2.4V18H7v1.8H4.6V18H2.4v-4.4A2.6 2.6 0 0 1 5 11Z" opacity=".55"/><path d="M6 13.6h12v2.6H6Z"/>',
  music: '<path d="M9.5 18.4V6.2L19 4v11.6" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/><circle cx="6.8" cy="18.4" r="2.9"/><circle cx="16.3" cy="15.6" r="2.9"/>',
  quality: '<path d="M4 19.5h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="5.4" y="13" width="3.2" height="5" rx="1" opacity=".45"/><rect x="10.4" y="9.4" width="3.2" height="8.6" rx="1" opacity=".7"/><rect x="15.4" y="5.4" width="3.2" height="12.6" rx="1"/>',
  axe: '<path d="M13.5 3.2c3.8.4 6.6 2.8 7.6 6.4-2.9 1.5-6 1.4-8.7-.3l1.1-6.1Z" opacity=".85"/><path d="M12.8 5.4 5.2 20a1.7 1.7 0 0 1-3-1.6L9.8 3.8a1.7 1.7 0 0 1 3 1.6Z"/>',
  watering: '<path d="M9 8.5h8.5a2 2 0 0 1 2 2v7a2.5 2.5 0 0 1-2.5 2.5h-6A2.5 2.5 0 0 1 8.5 17.5v-7A2 2 0 0 1 9 8.5Z" opacity=".5"/><path d="M8.8 10.2 3.6 6.4a1.4 1.4 0 0 1 1.6-2.3l4.6 3.2ZM12 8.5V6a2.4 2.4 0 0 1 4.8 0v2.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M4.4 8.8c-.8 1.2-1 2-.4 2.8M7 9.4c-.6 1-.7 1.8-.2 2.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".8"/>',
  slingshot: '<path d="M7 3.5v6.2c0 2 1.6 3.4 3.6 3.8l-.8 6.2a1.8 1.8 0 0 0 3.6.6l1-6.8c2-.4 3.6-1.8 3.6-3.8V3.5h-3v5.6c0 .8-.6 1.4-1.4 1.4h-2.2c-.8 0-1.4-.6-1.4-1.4V3.5Z"/><path d="M7 4.6 12.4 9M18 4.6 12.4 9" stroke="currentColor" stroke-width="1.6" opacity=".65"/>',
  rod: '<path d="M4.5 19.5 17.8 3.6a1.4 1.4 0 0 1 2.2 1.7L8.6 19.2a2.2 2.2 0 0 1-4.1.3Z" opacity=".85"/><path d="M19.6 4.4c.4 4.4-.4 8.2-2.6 11.4" stroke="currentColor" stroke-width="1.4" fill="none" opacity=".7"/><circle cx="16.4" cy="17.4" r="1.9"/><circle cx="16.4" cy="17.4" r="0.8" fill="#fff"/>',
  museum: '<path d="m12 3 9 5.2H3Z"/><path d="M5 10.4h2.6V18H5zM10.7 10.4h2.6V18h-2.6zM16.4 10.4H19V18h-2.6z" opacity=".55"/><path d="M3.4 19.6h17.2v1.9H3.4Z"/>',
  tool: '<path d="M14.6 3.4a4.6 4.6 0 0 0-4.4 6L3.8 15.8a2.5 2.5 0 1 0 3.5 3.5l6.4-6.4a4.6 4.6 0 0 0 6-4.4l-3.2 3.2-2.8-.7-.7-2.8Z"/>',
  wood: '<path d="M4.5 15.5c-1.6-1.6-1.6-4.2 0-5.8L15 4.2c1.6-1.6 4.2-1.6 5.8 0s1.6 4.2 0 5.8L10.3 20.5c-1.6 1.6-4.2 1.6-5.8 0Z" opacity=".45"/><circle cx="7.4" cy="16.6" r="2.5"/><circle cx="7.4" cy="16.6" r="1.1" fill="#fff" opacity=".8"/>',
  carrot:'<path d="M3 21Q8 2 15 9T3 21M14 7Q13 1 16 1L17 6Q21 0 23 4L19 7Q25 8 21 11L17 10Z"/>',
  wheat:'<path d="M11 23v-4Q4 18 4 13Q10 13 11 17V12Q4 11 4 6Q10 6 11 10Q8 4 12 1Q16 4 13 10Q14 6 20 6Q20 11 13 12V17Q14 13 20 13Q20 18 13 19V23Z"/>',
  tomato:'<path d="M8 7C-2 6 1 25 12 21C23 25 26 6 16 7L18 12L12 9L6 12Z"/><path d="M5 4L11 5L13 1L14 5L20 4L15 7L16 9L12 7L8 9L9 7Z"/>',
  pumpkin:'<ellipse cx="12" cy="14" rx="5" ry="8"/><path d="M7 6C-1 6-1 21 7 21Q3 14 7 6M17 6C25 6 25 21 17 21Q21 14 17 6M11 5L9 1L13 1L14 5Z"/>',
  berry:'<path d="M3 10Q3 4 12 7Q21 4 21 10Q21 16 12 23Q3 16 3 10M5 2L11 4L14 1L15 4L20 2L16 6H8Z"/><path d="M8 10V12M16 10V12M12 15V17" stroke="#d84b64" stroke-width="2"/>',
  drink:'<path d="M3 7H18V17Q18 21 11 21T3 17ZM17 9Q25 8 22 15Q21 17 17 17V15Q23 13 18 11Z"/><path d="M8 5Q6 3 8 1M13 5Q11 3 13 1" fill="none" stroke="currentColor" stroke-width="2"/>',
  bread:'<path d="M4 12C-1 8 4 3 8 4Q12 1 16 4C21 3 25 9 20 12V21H4Z"/><path d="M9 7L7 11M14 7L12 11" stroke="#cf9143" stroke-width="2"/>',
  dish: '<path d="M2 11h20a10 10 0 0 1-20 0M7 21h10v2H7Z"/><path d="M7 8q2-1 0-3M12 8q2-2 0-6M17 8q2-1 0-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  seed: '<path d="M12 21v-7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 13.5C12 9.6 9.4 6.8 5.6 6.2c.2 4 2.6 6.9 6.4 7.3Zm0 0c0-4.4 2.6-7.4 6.8-8-.1 4.4-2.6 7.4-6.8 8Z"/>',
  gift: '<rect x="4" y="9.5" width="16" height="11" rx="1.6" opacity=".5"/><path d="M3.4 6.2h17.2v3.6H3.4ZM10.8 6.2h2.4v14.3h-2.4Z"/><path d="M12 6.2C10 6.2 7.8 5 7.8 3.4c0-1.2 1-2 2.2-1.7 1.5.4 2 2.4 2 4.5Zm0 0c2 0 4.2-1.2 4.2-2.8 0-1.2-1-2-2.2-1.7-1.5.4-2 2.4-2 4.5Z"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.2" opacity=".4"/><path d="m4 7.5 8 6 8-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6Z" opacity=".4"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="11" r="2.2"/>',
  shirt: '<path d="M9 4.5 3.5 8l2.3 3.4L8 10v9.5h8V10l2.2 1.4L20.5 8 15 4.5a3.2 3.2 0 0 1-6 0Z" opacity=".75"/>',
  hat: '<path d="M5 16.5a7 7 0 0 1 14 0Z" opacity=".7"/><path d="M2.5 16.5h19a1.8 1.8 0 0 1 0 3.6h-19a1.8 1.8 0 0 1 0-3.6Z"/>',
  boat: '<path d="M4 15h16l-2.2 4.6a2 2 0 0 1-1.8 1.1H8A2 2 0 0 1 6.2 19.6Z"/><path d="M12 3v12M12 4l6 7h-6M12 7 7.5 12H12" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round" opacity=".8"/>',
  medal: '<circle cx="12" cy="14.5" r="5.6" opacity=".75"/><path d="m12 11.2 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3Z" fill="#fff"/><path d="M8.5 9.6 6 3.5h4.2L12 8l1.8-4.5H18L15.5 9.6" opacity=".5"/>',
  rain: '<path d="M7 15a4.6 4.6 0 0 1 .8-9.1A5.6 5.6 0 0 1 18.6 8 4 4 0 0 1 17.5 15Z" opacity=".55"/><path d="M8 18l-1 2.6M12.5 18l-1 2.6M17 18l-1 2.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="12" r="2"/>',
};
export function iconSvg(name, cls = ''){
  const body = P[name] || P.sparkle;
  return `<svg class="icSvg ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
}
const ITEM_ICON = {
  fish_aji:'fish', fish_tai:'fish', fish_saba:'fish', fish_funa:'fish', fish_koi:'fish',
  fish_ika:'fish', fish_unagi:'fish', fish_hoshi:'star',
  bug_chou:'butterfly', bug_ageha:'butterfly', bug_tento:'butterfly', bug_kabuto:'butterfly',
  bug_hotaru:'sparkle', bug_tonbo:'butterfly',
  fruit_mikan:'fruit', fruit_ringo:'fruit', fruit_momo:'fruit',
  fossil:'bone', shell:'shell', flower:'flower', kinoko:'mushroom',
  chair:'chair', table:'table', lamp:'lamp', plant:'plant', rug:'rug',
  shelf:'shelf', bed:'bed', tv:'tv',
  sofa:'sofa', piano:'music', aquarium:'fish', fireplace:'sparkle',
  carrot:'carrot',tomato:'tomato',pumpkin:'pumpkin',berry:'berry',wheat:'wheat',mint:'leaf',corn:'wheat',turnip:'seed',
  tea:'drink',cider:'drink',sundae:'drink',bread:'bread',pie:'bread',tart:'bread',pizza:'bread',crepe:'bread',salad:'leaf',
  basket:'bag',teapot:'dish',globe:'boat',beacon:'star',
  wood:'wood', moneybag:'coin', seed:'seed', sapling:'seed',
};
const ITEM_TINT = {
  fish:'#3a9fd0', bug:'#9b7ec8', fruit:'#f28c28', fossil:'#a98a5f',
  shell:'#f2a7bb', flower:'#ff8fab', food:'#e56b6f', material:'#a9743f',
  treasure:'#ffb84d', seed:'#5da85f',
};
export function itemIconSvg(id, kind){
  const byKind = { dish:'dish', crop:'seed', fish:'fish', bug:'butterfly', fruit:'fruit', fossil:'bone' };
  const name = ITEM_ICON[id] || byKind[kind] || 'sparkle';
  const tint = ({salad:'#589c66',tea:'#55988d',cider:'#ca6253',pie:'#d78233',jam:'#d05269',bread:'#d5a146',tart:'#c76876',sundae:'#539dba',carrot:'#e58230',wheat:'#dcab48',tomato:'#e96043',mint:'#42a282',corn:'#eeb834',turnip:'#96ae65',berry:'#de5978',pumpkin:'#d47b30'})[id] || (kind==='dish'?'#bd7154':ITEM_TINT[kind]) || '#5da85f';
  return `<span class="icBadge" style="--tint:${tint}">${iconSvg(name)}</span>`;
}
