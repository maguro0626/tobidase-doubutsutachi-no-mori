import * as THREE from 'three';
import {farm,crops,stops,chapters} from './harvest.js';

export function buildHarvestScene({world,island,groundY,clay,box,ball,cyl,mesh,merge,wood,sign,glow}){
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new THREE.Group();
    g.position.set(x,y,z); parent.add(g); return g;
  };
  const gold=clay(0xf6aa2e), cream=clay(0xfff0c3), leaf=clay(0x579840);
  const garden=group(world,farm.x,0,farm.z);
  const frame=group(garden);
  frame.add(box(clay(0xbda058),6.35,0.1,4.55,0,0.055,0));
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      frame.add(cyl(wood,0.1,1.03,3.1*side,0.5,i));
      frame.add(ball(cream,0.12,0.1,0.12,3.1*side,1,i));
    }
    frame.add(box(wood,0.11,0.16,4.2,3.1*side,0.65,0));
    frame.add(cyl(wood,0.11,2.4,side,1.2,-2.1));
  }
  frame.add(box(sign,3.3,1.13,0.14,0,2.1,-1.91));
  for(let i=0;i<9;i++){
    const x=(i-4)*0.42,mat=i%2?cream:clay(0xe05e45);
    frame.add(box(mat,0.42,0.12,0.95,x,2.98,-2.2));
    frame.add(ball(mat,0.21,0.22,0.12,x,2.94,-1.74));
  }
  const beds=[];
  for(let i=0;i<6;i++){
    const x=(i%3-1)*1.94,z=i<3?-1:1;
    frame.add(box(wood,1.82,0.29,1.82,x,0.22,z));
    const soil=box(clay(0x935334),1.66,0.16,1.66,x,0.36,z);
    garden.add(soil); beds.push({soil,plant:group(garden,x,0.43,z)});
  }
  merge(frame);
  const stock=new Map();
  function sprout(id,stage){
    const key=id+stage;
    if(stock.has(key)) return stock.get(key);
    const g=new THREE.Group(),fruit=clay(crops[id].color);
    for(const [x,z] of [[-0.36,-0.3],[0.36,-0.3],[0,0.36]]){
      const tall=id==='corn'||id==='wheat';
      const height=tall?0.88:id==='tomato'?0.64:0.33;
      g.add(cyl(leaf,0.04,height,x,height/2,z));
      for(const k of [-1,1]){
        const blade=ball(leaf,0.27,0.085,0.15,x+k*0.16,height*0.74,z);
        blade.rotation.z=k*0.67;
      }
      if(stage<2) continue;
      if(id==='carrot'||id==='turnip'){
        g.add(ball(fruit,0.23,id==='turnip'?0.21:0.35,0.23,x,0.06,z));
      }else if(id==='pumpkin'){
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          g.add(ball(fruit,0.23,0.29,0.23,x+Math.sin(a)*0.15,0.24,z+Math.cos(a)*0.15));
        }
        g.add(cyl(leaf,0.055,0.2,x,0.55,z));
      }else if(tall){
        for(let j=0;j<4;j++) g.add(ball(fruit,id==='corn'?0.16:0.09,0.16,0.12,
          x+(j%2-0.5)*0.09,height-0.24+j*0.12,z));
      }else if(id==='mint'){
        for(let j=0;j<4;j++) g.add(ball(fruit,0.19,0.27,0.14,x+Math.sin(j*1.57)*0.18,0.47,z+Math.cos(j*1.57)*0.18));
      }else{
        for(const k of [-1,1]) g.add(ball(fruit,0.17,0.2,0.17,x+0.15*k,height-0.06+k*0.06,z+0.12));
        g.add(ball(leaf,0.24,0.07,0.14,x,height+0.14,z+0.1));
      }
    }
    merge(g);
    g.scale.setScalar([0.48,0.82,1][stage]);
    stock.set(key,g);
    return g;
  }
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?0.28:0.56;
    shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:0.12,bevelThickness:0.055,bevelSize:0.055,bevelSegments:2});
  const signs=stops.map(s=>{
    const root=s.island?group(island,s.x,0.5,s.z-island.position.z):group(world,s.x,groundY(s.x,s.z),s.z);
    root.add(cyl(wood,0.095,1.42,0,0.71,0));
    root.add(cyl(cream,0.38,0.2,0,0.12,0));
    root.add(cyl(gold,0.23,0.15,0,1.37,0));
    const star=mesh(geo,gold,0,2.22,0);
    root.add(star);
    return {root,star,s};
  });
  const prize=group(world,0,0,2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=Math.cos(a)*3.15,z=Math.sin(a)*3.15;
    prize.add(cyl(wood,0.035,1.34,x,0.67,z));
    prize.add(ball(i%2?glow:clay(0xff7367),0.23,0.32,0.23,x,1.38,z));
    prize.add(cyl(gold,0.13,0.1,x,1.72,z));
  }
  merge(prize);
  const crown=mesh(geo,glow,0,4.24,0); prize.add(crown);
  function sync(h,now){
    for(const {s,star} of signs) star.material=h.stamps[s.id]?glow:gold;
    prize.visible=h.chapter===chapters.length;
    h.plots.forEach((p,i)=>{
      const bed=beds[i];
      const stage=p&&(now>=p.end?2:now>=(p.start+p.end)/2?1:0);
      const key=p?p.id+stage:'empty';
      bed.soil.material=clay(p?.wet?0x603621:0x935334);
      if(bed.key===key) return;
      bed.key=key; bed.plant.clear();
      if(p) bed.plant.add(sprout(p.id,stage).clone());
    });
  }
  function animate(t,pos){
    garden.visible=Math.abs(pos.x-farm.x)<26&&Math.abs(pos.z)<30;
    crown.rotation.y=Math.sin(t)*0.6;
    for(const {s,root,star} of signs){
      root.visible=Math.abs(s.x-pos.x)<25&&Math.abs(s.z-pos.z)<32;
      if(!root.visible) continue;
      star.position.y=2.22+0.14*Math.sin(t*2+s.x);
      star.rotation.y=0.65*Math.sin(t*1.6+s.z);
    }
  }
  return {sync,animate};
}

export function makePrize(id,{box,ball,cyl,clay,wood,glow}){
  const g=new THREE.Group(),white=clay(0xffefd1),blue=clay(0x399eb2),red=clay(0xdf5540);
  if(id==='basket'){
    g.add(box(wood,1.55,0.65,1,0,0.35,0));
    g.add(box(red,1.6,0.1,1.1,0,0.7,0));
    for(const k of [-1,1]){
      g.add(cyl(wood,0.05,0.7,k*0.69,1,0));
      g.add(ball(white,0.36,0.17,0.28,k*0.28,0.83,0));
    }
    g.add(box(wood,1.48,0.1,0.1,0,1.35,0));
  }else if(id==='teapot'){
    g.add(box(wood,1.9,0.17,1.3,0,0.11,0));
    g.add(ball(blue,0.49,0.42,0.49,0,0.62,-0.1));
    g.add(cyl(white,0.27,0.1,0,1,-0.1),ball(blue,0.1,0.1,0.1,0,1.1,-0.1));
    const spout=cyl(blue,0.11,0.56,0.51,0.75,-0.1); spout.rotation.z=-0.85; g.add(spout);
    for(const k of [-1,1]) g.add(cyl(white,0.18,0.28,k*0.61,0.33,0.36));
  }else if(id==='globe'){
    g.add(cyl(wood,0.49,0.19,0,0.1,0),cyl(wood,0.1,0.6,0,0.42,0));
    g.add(ball(blue,0.71,0.71,0.71,0,1.28,0));
    for(let i=0;i<9;i++) g.add(ball(clay(0x7eb356),0.24,0.24,0.21,
      Math.sin(i*2.4)*0.53,1.28+0.27*Math.cos(i*4),Math.cos(i*2.4)*0.53));
    g.add(cyl(white,0.72,0.04,0,1.28,0));
  }else if(id==='beacon'){
    for(let i=0;i<5;i++) g.add(cyl(i%2?red:white,0.6-i*0.055,0.38,0,0.19+i*0.38,0));
    g.add(cyl(wood,0.54,0.14,0,1.96,0),cyl(glow,0.32,0.52,0,2.27,0));
    g.add(cyl(red,0.51,0.42,0,2.74,0,0.1));
  }
  return g;
}
