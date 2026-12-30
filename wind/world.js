// The same shore and bridge data drive rendering, navigation, and the chart.
export const islands=[
  {name:'風待ちの港',x:-3.5,z:-4,w:18,d:18,grass:0x9bcf62},
  {name:'蜜柑の丘',x:19,z:-2,w:18,d:20,grass:0xbdd761},
  {name:'こだまの森',x:-2,z:-27,w:18,d:17,grass:0x71bc75},
  {name:'星砂の岬',x:21,z:-27,w:19,d:18,grass:0xd1db77},
];
export const bridges=[
  {x:7.75,z:-1,len:5.7,cross:true,level:0,name:'潮風橋'},
  {x:-3,z:-15.75,len:6.5,cross:false,level:3,name:'こだま橋'},
  {x:9.25,z:-26,len:5.5,cross:true,level:7,name:'星渡り橋'},
  {x:18,z:-15,len:7,cross:false,level:10,name:'朝焼け橋'},
];
export const roads=[
 [[0,5],[0,1],[-1,0],[-3.8,-1],[-4,-4]],
 [[-12,0],[-8,0],[-4,-1],[0,0],[3,-.8],[5.7,-1]],
 [[2,-5.2],[2,-1]], [[-9,1],[-9,-8],[-7,-10],[-3,-10],[-3,-13.5]],
 [[-3,-10],[2.4,-10],[2.4,-5]], [[-9,3.5],[-9,0]],
 [[10,-1],[15,-1],[19,0],[24,-1],[27,0]], [[18,-12],[18,-6],[19,0],[19,8]],
 [[-3,-18],[-3,-25],[1,-26],[7,-26]],[[-10,-25],[-3,-25],[-4,-33]],
 [[11,-26],[18,-26],[25,-27],[29,-27]],[[18,-18],[18,-26],[20,-34]],
];
export const folks={
  fennec:['コルク','きつね',0xed8835,0x2ba395,'apple','いつか、自分宛ての手紙も書いてみたいな。','切手を逆さに貼ると、会いたいって意味なんだって。'],
  cat:['サバ','ねこ',0x929fb1,0xe55d46,'shell','潮の満ち引きで、お店の香りも変わるんだ。','お客さん第一、昼寝は第二。たまに逆かな。'],
  bear:['ポッケ','くま',0xb8764b,0x609ccc,'pie','ふかふかの土。パン生地みたいでしょ？','種はね、暗いところで春の夢を見るんだ。'],
  bird:['リリ','ことり',0xf9cd52,0xf48487,'mint','追い風が来たら、羽を広げてじっとするの。','今日は雲の上にも畑を作ってみたい気分！'],
  rabbit:['シロップ','うさぎ',0xfff1dd,0xdb7279,'jam','木の年輪にね、昔の嵐の跡が残ってるよ。','耳を澄まして。遠い海の音がするでしょ。'],
  panda:['モリオ','レッサーパンダ',0xc75c37,0xffb435,'soup','風車の羽根は、少しだけひねってあるんだ。','木を削るときの香り、封筒に入れて送れたらなあ。'],
  otter:['ナギ','かわうそ',0x98603d,0x5278ad,'grill','渡り鳥はこの岬で、ひと晩だけ休むの。','海の色をぜんぶ覚えて、明日と比べてるんだ。'],
  koala:['ルウ','コアラ',0xa7a4a8,0x826ac4,'startea','夜の光は、どこかの誰かのおかえりになる。','星砂を並べたら、空の地図になるかな。'],
};
export const objects=[];
function place(kind,id,x,z,r=.45,extra={}){
  objects.push({kind,id,x,z,r,key:kind+'@'+x+','+z,...extra});
}
export const buildings={post:'風待ち郵便局',market:'青空商店',home:'わが家',mill:'風の粉ひき小屋',museum:'森の標本館',light:'岬の灯台',cafe:'木もれび食堂',studio:'貝がら工房'};
for(const [id,x,z,r] of [['post',-4,-4.85,2.08],['market',2.2,-5,1.8],['home',-9,-6,1.9],['mill',14,-6,2],['cafe',23,-6,2],['museum',-6.8,-29,2],['light',21,-30,2.1],['studio',26,-24,1.8]]) place('house',id,x,z,r);
for(const [id,x,z] of [['fennec',-1.97,.84],['cat',2.3,-2.18],['bear',15,1.8],['bird',22.4,-2.1],['rabbit',-5,-24],['panda',1,-27.8],['otter',16,-23],['koala',22,-26.6]]) place('pal',id,x,z,.47);
for(const [i,[x,z,angle]] of [[.1,5,0],[19,8,0],[-11,-25,-1],[30.5,-27,1]].entries()) place('dock','dock'+i,x,z,0,{angle});
for(const [i,[x,z]] of [[-3,-12.6],[6.5,-26],[18,-11.4]].entries()) place('gate','gate'+i,x,z,.1,{bridge:i+1});
for(const [x,z] of [[-8.4,2.8],[-7,2.8],[16.2,-3.4],[17.6,-3.4],[16.2,-5.1],[17.6,-5.1],[20.25,-3.4],[21.65,-3.4]]) place('plot','plot',x,z,0);
for(const [id,spots] of Object.entries({
 apple:[[-6,1.98],[3.64,2.3],[-.5,-8.7],[-10.7,-1.95],[-7,-10.6],[24.3,3.8]],
 orange:[[12,-4],[13.5,3.5],[17,5.5],[21,4],[25,-3.3],[23,-10],[26,1],[26.1,5.2]],
 wood:[[-11,3],[-7,-2],[-1.2,-5.85],[4.45,-8.5],[-11,-10.5],[-5.2,-8.6],[1.5,-11.45],[12,2],[15.6,-9.7],[26.3,-8],[23,6.1],[-9,-22],[-7.5,-32],[-4,-32],[-.6,-30],[1,-34],[5,-30],[3.6,-21],[.6,-23],[-6,-21],[15,-30],[20.5,-20.5],[27.6,-32],[28,-20]],
 stone:[[-4.05,3.25],[-11,-4],[.4,-10.8],[12,4],[24.7,6],[-8,-26],[1,-32],[13.4,-23],[24,-33]],
 mint:[[-4.8,1],[-7.5,-7.6],[3.4,-10.6],[20,2.3],[13,-9],[24,1.4],[0,-20],[3,-29],[24,-22],[27,-29]],
 shell:[[1.9,4],[-2.25,4.2],[-9.45,4.1],[4.45,.7],[15,6.8],[22,7],[-1,-19.5],[18.5,-19.4],[29,-25],[26,-19.6]],
 mushroom:[[-8.8,-31],[-2.4,-29],[4,-33],[4.5,-24],[-7,-23],[-1,-25]],
 crystal:[[14.2,-28.4],[19,-33],[23.45,-27.6],[27.5,-21.6],[25.2,-30.5]],
 dig:[[-6.55,-5.5],[-2,-10.8],[12.8,1],[20,-9.5],[-7,-26],[3,-31],[15,-24.6],[25,-32]],
 bug:[[1.62,.38],[-8.5,-2.9],[-3.9,-9.3],[12,-2],[21,1.4],[24.4,-8.4],[-2,-22],[-8,-27],[2,-28.4],[14.5,-25.8],[24.3,-28.6],[24.5,-20]],
})){
 for(const [x,z] of spots) place(id==='bug'||id==='dig'?id:'gather',id,x,z,
   ['wood','apple','orange'].includes(id)?.62:['stone','crystal'].includes(id)?.48:0);
}
export const trees=['wood','apple','orange'];
export const spot=id=>objects.find(o=>o.id===id);
export function area(x,z){return (x>8?1:0)+(z< -15?2:0)}
export function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
export function shore(x,z,b){
 const u=Math.abs(x-b.x)-b.w/2+3,v=Math.abs(z-b.z)-b.d/2+3;
 return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)-3;
}
export function crossing(x,z){
 return bridges.find(b=>Math.abs(x-b.x)<(b.cross?b.len/2+.28:1.05)&&Math.abs(z-b.z)<(b.cross?1.05:b.len/2+.28));
}
export function onLand(x,z,level){
 const b=crossing(x,z);
 if(b&&b.level<=level)return true;
 return shore(x,z,islands[area(x,z)])<-.28;
}
export function canStand(x,z,level,except){
 if(!onLand(x,z,level))return false;
 return !objects.some(o=>o!==except&&o.r>0&&Math.abs(x-o.x)<o.r+.29&&Math.hypot(x-o.x,z-o.z)<o.r+.29);
}
export function inRange(o,p){
 const r=o.r+(o.kind==='house'?1.32:o.kind==='dock'?2.55:o.kind==='bug'?1.95:1.57);
 return distance(o,p)<r;
}
// Bounded A* over a half-metre grid. Accept the first unobstructed approach tile.
export function route(start,target,level,interact=false){
 const step=.5,key=(x,z)=>x*256+z;
 const goal=interact?p=>inRange(target,p):p=>distance(target,p)<.43;
 const initial={x:Math.round(start.x/step),z:Math.round(start.z/step),g:0,f:0};
 const frontier=[initial],costs=new Map([[key(initial.x,initial.z),0]]);
 const path=[];
 for(let n=0;frontier.length&&n<7400;n++){
  let j=0;
  for(let k=1;k<frontier.length;k++)if(frontier[k].f<frontier[j].f)j=k;
  const t=frontier.splice(j,1)[0];
  if(t.g>costs.get(key(t.x,t.z)))continue;
  const p={x:t.x*step,z:t.z*step};
  if(goal(p)){
   for(let a=t;a;a=a.prev)path.push({x:a.x*step,z:a.z*step});
   return path.reverse();
  }
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const x=t.x+dx,z=t.z+dz,g=t.g+(dx*dz?Math.SQRT2:1),i=key(x,z);
   if(g>=(costs.get(i)??Infinity)||!canStand(x*step,z*step,level))continue;
   if(!canStand((x-dx*.5)*step,(z-dz*.5)*step,level))continue;
   costs.set(i,g);
   frontier.push({x,z,g,f:g+Math.hypot(x-target.x/step,z-target.z/step),prev:t});
  }
 }
 return null;
}
