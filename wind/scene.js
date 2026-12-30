import * as T from 'three';
import {rainy} from './game.js';
import {islands,area,objects,bridges,trees,shore,distance,spot,crossing} from './world.js';
import {landmarks,lanterns,group,random,ball,box,tube,beam,flower,rail,lamp,flagline,batch,ground,ocean,animal,pickup,bridge,fruit,red,gold,cream,brown,teal} from './art.js';

function meadows(scene,b,i){
 const p=group(scene),rnd=random(301+i*351);
 const palette=[[cream,gold,0xff6767],[0xff9444,cream,0xf24367],[cream,0x81c4ff,0xb885ed],[0xff7965,0x837ee2,cream]][i];
 for(let j=0;j<99;j++){
  const x=b.x+(rnd()-.5)*(b.w-.8),z=b.z+(rnd()-.5)*(b.d-.8);
  if(shore(x,z,b)>-.62||objects.some(o=>distance(o,{x,z})<o.r+.81)||(!i&&Math.hypot(x,z)<3.3))continue;
  for(let k=0;k<5;k++){
   const a=x+rnd()-.5,c=z+rnd()-.5;
   if(j%4===1)flower(p,a,0,c,palette[k%3],.72+rnd()*.37);
   else ball(p,0x79b847,a,.048,c,.049,.105+rnd()*.067,.045).rotation.z=rnd()- .5;
  }
 }
 for(let j=0;j<23;j++){
  const x=b.x+(rnd()-.5)*(b.w+6),z=b.z+(rnd()-.5)*(b.d+6);
  if(shore(x,z,b)<1||crossing(x,z))continue;
  for(let k=0;k<3;k++)ball(p,k?0x83908b:0x637474,x+k*.27,-.639,z-.271*k,.38-k*.054,.45-k*.116,.385);
 }
 if(i===0){
  rail(p,-7.63,1.67,2.7);rail(p,-3.87,4.58,3.1);rail(p,3.6,4.58,2.55);
  rail(p,-6.95,-3.61,2.28,1.57);
  lamp(p,-1.31,4.43);lamp(p,4.69,-2.28);lamp(p,-6.4,-1.47);
  flagline(p,[-2.15,-2.92,3.36],[.254,-2.92,3.36],7);
  flagline(p,[3.86,-2.99,3.14],[4.69,-2.28,2.58],3);
  for(const k of [-1,1]){
   const cx=2.19+k*1.16;
   box(p,brown,cx,.287,-2.42,.95,.54,.61);
   for(let j=0;j<3;j++)box(p,0xce7c40,cx,.125+j*.189,-2.42,1.02,.159,.72);
   for(let j=-1;j<=1;j++)for(let a of [-1,1])ball(p,k===1?gold:red,cx+j*.288,.64,-2.41+a*.157,.142);
  }
  for(const [x,z] of [[-5.25,-2.58],[-3.04,-2.58],[3.5,-1.86],[-4.44,2.57],[2.78,3.44],[-2.84,3.6]]){
   for(let j=0;j<6;j++)flower(p,x+rnd()-.54,0,z+rnd()*.5,palette[j%3],.85+rnd()*.54);
  }
 }else if(i===1){
  rail(p,19.76,-6.17,4.91);rail(p,26.64,-1.71,2.03);lamp(p,10.78,-2.44);lamp(p,19.4,5.2);
  flagline(p,[16,-4.3,3.47],[21.14,-4.16,3.45],12);
 }else if(i===2){
  rail(p,-6.88,-23.85,2.39);lamp(p,-1.7,-19.3);lamp(p,6,-27.37);
  for(let j=0;j<6;j++)lamp(p,-1.35+j,-33);
  for(const [x,z] of [[-9,-33],[3,-34],[4,-20.4],[-9.4,-21.2],[-6,-34]]){
   for(let j=0;j<6;j++)ball(p,j%2?0x2d8662:0x569a41,x+.56*Math.sin(j),.23,z+.47*Math.cos(j),.55,.46,.51);
   for(let j=0;j<10;j++)flower(p,x+rnd()-.52,.411,z+rnd()-.5,0x98baf0);
  }
 }else{
  flagline(p,[23.02,-28.71,3.18],[25.74,-25.74,3.28],10);
  for(const [x,z] of [[13.3,-30.1],[28.4,-23.33],[24,-21.3],[28.6,-29.6],[16.7,-32]]){
   for(let j=0;j<6;j++)ball(p,j%2?0x77af61:0x62a46c,x+.37*Math.sin(j),.16,z+.36*Math.cos(j),.46,.36,.42);
   for(let j=0;j<7;j++)flower(p,x+rnd()-.57,.26,z+rnd()-.59,j%2?0xff8d94:0xffefab,.9);
  }
  rail(p,15,-20,3.6);lamp(p,12.08,-27.51);lamp(p,28.9,-25.62);
 }
 batch(p);
}
export function build(canvas,state){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,7,-7,.2,110);
 const sea=ocean(scene);
 const rainPositions=new Float32Array(480*6);
 const drop=random(42),drops=Array.from({length:480},()=>[drop()*36-18,drop()*15,drop()*30-15]);
 const shower=new T.BufferGeometry();
 shower.setAttribute('position',new T.BufferAttribute(rainPositions,3));
 const rain=new T.LineSegments(shower,new T.LineBasicMaterial({transparent:true,color:0xd5f7ff,opacity:.62,depthWrite:false}));
 rain.frustumCulled=false;scene.add(rain);
 const sky=new T.HemisphereLight(0xfffaff,0xffdeb8,1.82);
 const sun=new T.DirectionalLight(0xfff3dd,2.02);
 scene.add(sun,sun.target,sky);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.1,far:79});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00029;sun.shadow.normalBias=.031;sun.shadow.radius=2.5;
 islands.forEach((b,i)=>{ground(scene,b,i);meadows(scene,b,i)});
 const features=landmarks(scene),lights=lanterns(scene);
 const links=bridges.map(b=>bridge(scene,b));
 const models=new Map(),hero=group(scene),walk=animal(hero,'hero');
 hero.rotation.y=.22;
 const blades=group(scene,14,4.21,-4.31);
 for(let j=0;j<4;j++){
  const b=group(blades);b.rotation.z=j*1.571;
  box(b,brown,0,1.26,0,.104,2.45,.123);box(b,cream,.24,1.56,0,.39,1.718,.057);box(b,red,.24,2.29,0,.39,.206,.08);
 }
 ball(blades,red,0,0,.05,.235);batch(blades);
 const light=group(scene,21,5.7,-30);
 const shaft=new T.Mesh(new T.ConeGeometry(1.72,13,32),new T.MeshBasicMaterial({color:0xffe09a,transparent:true,opacity:.23,depthWrite:false}));
 shaft.rotation.z=1.57;shaft.position.x=6.7;light.add(shaft);
 for(const [j,o] of objects.entries()){
  const g=group(scene,o.x,0,o.z),m={g,j};
  models.set(o,m);
  o.zone=area(o.x,o.z);
  if(o.kind==='pal'){
   m.live=animal(g,o.id);g.rotation.y=o.x<0?.91:-.5;
  }else{
   pickup(g,o);batch(g);
   if(o.id==='orange'||o.id==='apple'){m.fruit=group(g);fruit(m.fruit,o.id);batch(m.fruit)}
   if(o.id==='plot'){
    m.plant=group(g);m.crops={};
    for(const id of ['wheat','berry','squash','carrot'])m.crops[id]=group(m.plant);
    for(let a=-1;a<2;a++)for(let b of [-.25,.25]){
     const stem=a*.345;
     tube(m.crops.wheat,0xd49734,stem,.415,b,.03,.72);
     for(let j=0;j<3;j++)ball(m.crops.wheat,gold,stem+(j-1)*.053,.72-Math.abs(j-1)*.103,b,.06,.148,.063).rotation.z=(1-j)*.5;
     ball(m.crops.berry,0x418e42,stem,.256,b,.191,.202,.192);
     ball(m.crops.berry,0xe33953,stem+.052,.42,b,.105);
     ball(m.crops.berry,0xff5a61,stem-.083,.327,b+.113,.094);
     ball(m.crops.squash,0x509649,stem,.244,b,.189,.169,.196);
     tube(m.crops.squash,gold,stem,.412,b,.043,.117);
     ball(m.crops.carrot,0xff9836,a*.345,.215,b,.143,.227,.143);
     for(let k of [-1,1])ball(m.crops.carrot,0x67bd33,a*.345+.079*k,.427,b,.094,.216,.085).rotation.z=k*-.43;
    }
    for(const g of Object.values(m.crops))batch(g);
   }
  }
 }
 const motes=[];
 for(let i=0;i<54;i++){
  const m=ball(scene,i%3?cream:gold,0,0,0,.044,.037,.021);m.castShadow=false;
  motes.push([m,m.material]);
 }
 const glitter=new T.MeshBasicMaterial({color:0xffef70});
 const pops=Array.from({length:20},(_,i)=>ball(scene,[cream,gold,0xff7448,teal][i%4],0,0,0,.075));
 let burstAt={x:0,z:0},age=2;
 const buoy=[];
 for(const [x,z] of [[4.5,7.35],[-4.65,6.81],[7.78,-6],[12,-16],[-9,-17],[25,11],[30,-16],[-1,9.6]]){
  const g=group(scene,x,-.6,z);ball(g,red,0,0,0,.427,.294,.427);
  tube(g,cream,0,.23,0,.226,.36);ball(g,red,0,.432,0,.214);
  tube(g,brown,0,.78,0,.038,.59);box(g,gold,.185,.984,0,.364,.192,.028);
  batch(g);buoy.push(g);
 }
 const focus=new T.Vector3(),ray=new T.Raycaster(),v=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),0);
 let unit,t=0,initial=true,az=.205;
 let slowFrames=0,lightweight=false,shadowX=-100,shadowZ=-100,oldLevel=-1;
 function conserve(){
  lightweight=true;
  // Keep static shadows between nearby camera positions. Animated models
  // retain the contact shadow drawn below their feet.
  renderer.shadowMap.autoUpdate=false;
  for(const g of [hero,blades,...Array.from(models.values()).filter(m=>m.live).map(m=>m.g)]){
   g.traverse(m=>m.castShadow=false);
  }
  resize();
 }
 function resize(){
  const aspect=innerWidth/innerHeight,h=Math.min(21,Math.max(13.65,10.9/aspect));
  unit=innerHeight/h;
  Object.assign(cam,{top:h/2,bottom:-h/2,left:-h/2*aspect,right:h/2*aspect});
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,lightweight?1:1.65,(lightweight?1050:1850)/Math.max(innerWidth,innerHeight)));
  renderer.setSize(innerWidth,innerHeight,false);
 }
 resize();window.addEventListener('resize',resize);
 function screen(o,y=0){
  v.set(o.x,y,o.z).project(cam);
  return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2};
 }
 function point(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
  ray.ray.intersectPlane(plane,v);return {x:v.x,z:v.z};
 }
 function draw(dt,moving,dir){
  t+=dt;age+=dt;
  if(!lightweight){
   slowFrames=dt>.044?slowFrames+1:Math.max(0,slowFrames-1);
   if(slowFrames>12)conserve();
  }
  const {x,z,level,time}=state;
  const hour=time/60,dark=1-Math.min(1,Math.max(0,Math.min(hour-4.75,20-hour)/1.82));
  for(const [k,g] of Object.entries(features))g.visible=k==='party'?level>=17:!!state.built[k];
  lights(dark,level>=11);
  sea.t.value=t;sea.dusk.value=dark;
  rain.visible=rainy(state);
  if(rain.visible){
   rain.position.set(x,0,z);
   drops.forEach(([u,h,v],i)=>{
    const y=(h+15-t*12%15)%15,a=u+.11*y;
    rainPositions.set([a,y,v,a+.067,y+.61,v],i*6);
   });
   shower.attributes.position.needsUpdate=true;
  }
  sun.intensity=(2.04-dark*1.47)*(rain.visible?.47:1);
  sun.color.setHex(hour>16&&hour<20?0xffbb81:0xfff4dc);
  sky.color.setHex(0xfffaff).lerp(new T.Color(0x8da3ff),dark);
  if(rain.visible)sky.color.multiply(new T.Color(0xcadaff));
  sky.groundColor.setHex(0xffdfbc).lerp(new T.Color(0x987fcf),dark);
  if(!lightweight||oldLevel!==level||Math.hypot(shadowX-x,shadowZ-z)>3.8){
   sun.position.set(x-9,20,z+8);sun.target.position.set(x,0,z);
   if(lightweight){renderer.shadowMap.needsUpdate=true;shadowX=x;shadowZ=z;oldLevel=level}
  }
  focus.lerp(v.set(x,.78,z-.68),initial?1:1-Math.exp(-dt*10));
  initial=false;cam.position.copy(focus).add(v.set(Math.sin(az)*32,27,Math.cos(az)*32));cam.lookAt(focus);cam.updateMatrixWorld();
  hero.position.set(x,crossing(x,z)?.073:0,z);
  const angle=dir-hero.rotation.y;
  hero.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*19));
  walk(t,Number(moving),0,state.style);
  links.forEach((g,i)=>g.visible=level>=bridges[i].level);
  if(level>=5)blades.rotation.z-=dt*.74;
  light.visible=level>=11;light.rotation.y=t*.66;
  buoy.forEach((b,i)=>{b.position.y=-.566+.058*Math.sin(t*2+i);b.rotation.z=.134*Math.cos(t*1.7+i)});
  for(const [o,m] of models){
   const {g,j}=m,dist=distance(o,state);
   const ready=!(state.used[o.key]>Date.now());
   g.visible=dist<Math.max(20,cam.right+8);
   if(!g.visible)continue;
   if(m.live){
    const d=(dist<4?Math.atan2(x-o.x,z-o.z):Math.sin(j*13.1)*.75)-g.rotation.y;
    g.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*4));
    m.live(t+j,0,.14*Math.sin(t+j));
   }else if(trees.includes(o.id)||o.kind==='house'){
    const house=o.kind==='house';
    const hide=o.z>z&&o.z-z<(house?6.7:5.24)&&Math.abs(o.x-x-(o.z-z)*Math.tan(az))<(house?2.46:1.77);
    // Only allocate translucent materials for props that block the courier.
    if(hide&&!m.faders){
     m.faders=[];
     g.traverse(part=>{
      if(!part.isMesh||part.material.transparent)return;
      part.material=part.material.clone();m.faders.push(part.material);
     });
     m.alpha=1;
    }
    if(m.faders&&(hide||m.alpha<1)){
     m.alpha+=((hide?.125:1)-m.alpha)*(1-Math.exp(-dt*16));
     if(m.alpha>.986&&!hide)m.alpha=1;
     for(const mat of m.faders){
      mat.opacity=m.alpha;mat.transparent=m.alpha<1;mat.depthWrite=m.alpha===1;
     }
    }
    if(m.fruit)m.fruit.visible=ready;
   }else if(m.plant){
    const crop=state.plots[o.key];m.plant.visible=!!crop;
    if(crop)for(const k in m.crops)m.crops[k].visible=k===crop.id;
    if(crop)m.plant.scale.y=.31+.69*Math.min(1,1-(crop.end-Date.now())/crop.span);
   }else if(o.kind==='gate')g.visible=bridges[o.bridge].level>level;
   else if(o.kind==='bug'){
    g.visible=ready;g.position.set(o.x+Math.sin(t*1.6+j)*.48,.994+.26*Math.cos(t*2+j),o.z+.25*Math.sin(t*2));
    g.rotation.y=t+j;g.rotation.z=.54*Math.sin(t*9);g.scale.x=.64+.36*Math.sin(t*18);
   }else if(o.kind!=='dock'&&o.id!=='stone')g.visible=ready;
  }
  motes.forEach(([m,dayMaterial],i)=>{
   m.visible=!lightweight||i%3===0;
   m.material=dark>.5?glitter:dayMaterial;
   const a=(t*.7+4.51*i)%24;
   m.position.set(x-12+a,.83+Math.cos(i+t*.764)*.68,z-11+i*17%22);
   m.scale.setScalar(.036+.029*Math.sin(2*t+i));m.rotation.z=t+i;
  });
  pops.forEach((m,i)=>{
   m.visible=age<.94;
   if(m.visible){
    const k=i*2.4,r=.24+age*(1.2+i%3*.46);
    m.position.set(burstAt.x+r*Math.cos(k),1.24+age*(4+i%4)-7*age*age,burstAt.z+r*Math.sin(k));
    m.scale.setScalar(.114*(1-age));
   }
  });
  renderer.render(scene,cam);
 }
 return {draw,screen,point,get unit(){return unit},az,burst(o){burstAt={x:o.x,z:o.z};age=0},info:()=>renderer.info.render};
}
