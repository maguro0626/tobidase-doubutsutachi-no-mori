import * as T from 'three';
import {roads,islands,shore,trees,folks} from './world.js';
export const group=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g;
};
const geo={
 small:new T.SphereGeometry(1,7,5),orb:new T.SphereGeometry(1,13,9),leaf:new T.IcosahedronGeometry(1,0),
 box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,10),
 cone:new T.ConeGeometry(1,1,10),ring:new T.TorusGeometry(1,.075,7,28),
 plane:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
};
const materials=new Map();
export function mat(color){
 if(color.isMaterial)return color;
 if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
 return materials.get(color);
}
function form(p,type,c,x,y,z,w,h,d){
 const m=new T.Mesh(geo[type]||type,mat(c));
 m.position.set(x,y,z);m.scale.set(w,h,d);
 m.receiveShadow=true;m.castShadow=!m.material.transparent&&Math.max(w,h,d)>.12;
 p.add(m);return m;
}
export const ball=(p,c,x,y,z,w,h=w,d=w)=>form(p,Math.max(w,h,d)<.205?'small':'orb',c,x,y,z,w,h,d);
export const box=(p,c,x,y,z,w,h,d)=>form(p,'box',c,x,y,z,w,h,d);
export const tube=(p,c,x,y,z,r,h)=>form(p,'cyl',c,x,y,z,r,h,r);
export const cone=(p,c,x,y,z,r,h)=>form(p,'cone',c,x,y,z,r,h,r);
export const ring=(p,c,x,y,z,r)=>form(p,'ring',c,x,y,z,r,r,r);
export function beam(p,c,a,b,r){
 const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);
 const m=tube(p,c,...av.lerp(bv,.5).toArray(),r,v.length());
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
}
export function random(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
function texture(n,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 draw(canvas.getContext('2d'),n);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
const ao=new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false,map:texture(64,(c,n)=>{
 const grad=c.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#432605');grad.addColorStop(.45,'#432605a8');grad.addColorStop(1,'#43260500');
 c.fillStyle=grad;c.fillRect(0,0,n,n);
})});
export const shadow=(p,x,z,w,d=w)=>form(p,'plane',ao,x,.025,z,w,1,d);
const whiteMat=mat(0xffffff);
// Bake transforms once, retaining separate groups only for moving parts.
export function batch(root){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),groups=new Map();
 root.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh||m.material.map&&m.material!==ao||m.material.isMeshBasicMaterial&&m.material!==ao)return;
  if(!groups.has(m.geometry))groups.set(m.geometry,[]);
  groups.get(m.geometry).push(m);
 });
 for(const [geometry,ms] of groups){
  if(ms.length<2)continue;
  const ambient=ms[0].material===ao;
  const inst=new T.InstancedMesh(geometry,ambient?ao:whiteMat,ms.length);
  inst.receiveShadow=!ambient;inst.castShadow=!ambient&&ms.some(m=>m.castShadow);
  ms.forEach((m,i)=>{
   inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));
   if(!ambient)inst.setColorAt(i,m.material.color);
   m.removeFromParent();
  });
  root.add(inst);
 }
 return root;
}
export function ground(p,b,i){
 const rand=random(179+i);
 const tex=texture(1536,(c,n)=>{
  c.scale(n/b.w,n/b.d);c.translate(-b.x+b.w/2,-b.z+b.d/2);
  c.fillStyle='#'+b.grass.toString(16);c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
  const dot=(x,z,w,h,col)=>{c.beginPath();c.fillStyle=col;c.ellipse(x,z,w,h,0,0,Math.PI*2);c.fill()};
  const dots=(count,size,colors)=>{
   for(let j=0;j<count;j++){
    const x=b.x+(rand()-.5)*b.w,z=b.z+(rand()-.5)*b.d,d=rand()*size;
    dot(x,z,d,d*.75,colors[Math.floor(rand()*colors.length)]);
   }
  };
  dots(1500,.55,['#ffed6f22','#629a4621','#daff7a38']);
  dots(9000,.075,['#fffdaa67','#4678303b','#e3f281aa']);
  c.lineCap=c.lineJoin='round';
  for(const [width,col] of [[1.95,'#88ad4c90'],[1.82,'#d5b772'],[1.7,'#f1d38e'],[1.42,'#f1d796']]){
   c.strokeStyle=col;c.lineWidth=width;
   for(const line of roads){
    c.beginPath();for(const [x,z] of line)c.lineTo(x,z);c.stroke();
   }
  }
  if(!i){
   dot(-.55,.1,3.36,2.37,'#edcf8b');dot(-.55,.1,3.27,2.25,'#f4da9d');
   for(let r=1;r<=3;r++)for(let j=0;j<r*10;j++){
    const a=j*Math.PI*2/(r*10);
    dot(-.55+Math.cos(a)*r*.79,.1+Math.sin(a)*r*.57,.215,.165,j%3?'#ecd098':'#f9e3ae');
   }
  }
  dots(5800,.061,['#fff6c45b','#875e2725']);
  for(let j=0;j<1500;j++){
   const x=b.x+(rand()-.5)*b.w,z=b.z+(rand()-.5)*b.d;
   if(shore(x,z,b)>-.55)dot(x,z,.15,.12,'#fff5b03b');
  }
 });
 const outline=new T.Shape(),w=b.w/2,d=b.d/2;
 outline.moveTo(-w+3,-d);outline.lineTo(w-3,-d);outline.absarc(w-3,-d+3,3,-Math.PI/2,0);
 outline.lineTo(w,d-3);outline.absarc(w-3,d-3,3,0,Math.PI/2);
 outline.lineTo(-w+3,d);outline.absarc(-w+3,d-3,3,Math.PI/2,Math.PI);
 outline.lineTo(-w,-d+3);outline.absarc(-w+3,-d+3,3,Math.PI,Math.PI*1.5);
 const g=new T.ShapeGeometry(outline);g.rotateX(-Math.PI/2);
 const pos=g.attributes.position;
 for(let k=0;k<pos.count;k++)g.attributes.uv.setXY(k,pos.getX(k)/b.w+.5,.5-pos.getZ(k)/b.d);
 const top=form(p,g,new T.MeshLambertMaterial({map:tex}),b.x,0,b.z,1,1,1);
 top.castShadow=false;
 for(const [bottom,height,bevel,c] of [[-.25,.12,.125,b.grass],[-.85,.54,.085,0xc8894a],[-.94,.185,.24,0xf6ca81]]){
  const g=new T.ExtrudeGeometry(outline,{depth:height,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:6});
  g.rotateX(-Math.PI/2);form(p,g,c,b.x,bottom,b.z,1,1,1);
 }
}
export function ocean(scene){
 const uniforms={t:{value:0},dusk:{value:0},edges:{value:islands.map(b=>new T.Vector4(b.x,b.z,b.w/2,b.d/2))}};
 const m=new T.ShaderMaterial({uniforms,
 vertexShader:`varying vec2 p;
 void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec2 p;uniform float t,dusk;uniform vec4 edges[4];
 float shore(vec4 b){vec2 q=abs(p-b.xy)-b.zw+3.; return length(max(q,0.))+min(max(q.x,q.y),0.)-3.;}
 float hash(vec2 uv){return fract(sin(dot(uv,vec2(83.67,29.12)))*17823.142);}
 void main(){
 float d=100.;
 for(int i=0;i<4;i++){d=min(d,shore(edges[i]));}
 float waves=sin(p.x*2.7+t)*.04+sin(p.y*3.1+t*1.2)*.06;
 float r=d+waves+.075*sin(t*2.);
 vec3 c=mix(vec3(.14,.79,.69),vec3(.016,.41,.55),smoothstep(0.,4.8,r));
 c=mix(c,vec3(.018,.26,.45),smoothstep(5.,16.,r));
 float foam=1.-smoothstep(.038,.078,abs(r-.36));
 foam+=.55*(1.-smoothstep(.015,.05,abs(r-.74)))*smoothstep(-.05,.06,waves);
 vec2 uv=p*vec2(.94,2.7)+vec2(waves+t*.11,waves*.5);
 vec2 cell=floor(uv);float h=hash(cell);
 float shine=(1.-smoothstep(.028,.076,abs(fract(uv.y)-.5)))*(1.-smoothstep(.08,.21,abs(fract(uv.x)-.5)))*smoothstep(.55,1.,sin(t*2.+h*62.));
 c+=shine*.52+.04*sin(p.y*5.+sin(p.x*3.+t)+t*.7);
 c=mix(c,vec3(.96,1.,.95),foam*.87);
 gl_FragColor=vec4(mix(c,c*vec3(.2,.21,.37),dusk),1.);
 #include <colorspace_fragment>
 }`});
 const sea=new T.Mesh(new T.PlaneGeometry(260,260),m);sea.rotation.x=-Math.PI/2;sea.position.y=-.61;scene.add(sea);
 return uniforms;
}
export const brown=0x88452d,cream=0xffefc9,red=0xe74f37,teal=0x228e84,gold=0xffbf32;
export function flower(p,x,y,z,col,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s);
 tube(g,0x508934,0,.12,0,.024,.24);
 for(let i=0;i<5;i++)ball(g,col,.094*Math.cos(i*1.257),.25,.094*Math.sin(i*1.257),.085,.054,.086);
 ball(g,gold,0,.294,0,.072,.061,.072);
}
export function tree(p,id,seed){
 const r=random(seed),pine=id==='wood'&&r()<.56;
 const dark=pine?0x197961:0x529e38,light=pine?0x3fab72:id==='orange'?0x98c439:0x82c642;
 shadow(p,0,0,3.5,3);
 tube(p,0x98502c,0,1,0,.275,2.2);
 for(const k of [-1,1])beam(p,brown,[0,1,0],[.66*k,1.73,.06],.15);
 for(let i=0;i<5;i++)ball(p,0x8b4928,.22*Math.cos(i*1.26),.12,.22*Math.sin(i*1.26),.23,.19,.19);
 if(pine){
  for(let i=0;i<3;i++)cone(p,[dark,0x289064,light][i],0,1.91+i*.82,0,1.36-i*.24,2.05);
 }else{
  ball(p,dark,0,2.18,0,1.55,1.13,1.48);
  for(let i=0;i<7;i++){
   const a=i*6.28/7;
   ball(p,i%3?light:0x70b740,.89*Math.cos(a),2.59+r()*.22,.89*Math.sin(a),.82,.81,.82);
  }
  ball(p,light,.04,3.04,0,1.2,1.07,1.12);
  for(let i=0;i<24;i++){
   const a=r()*6.28,f=r()*.8+.35;
   form(p,'leaf',i%2?0xb3da4f:0x98d047,1.48*Math.cos(a)*Math.sin(f),2.57+1.55*Math.cos(f),1.44*Math.sin(a)*Math.sin(f),.21,.1,.19);
  }
 }
}
export function fruit(p,id){
 for(let i=0;i<9;i++){
  const a=i*2.4,s=i%3===0?1.26:1.61;
  const f=group(p,s*Math.cos(a),i%3===0?3.31:2.19+(i%3)*.25,s*Math.sin(a));
  ball(f,id==='apple'?0xf34330:0xff9124,0,0,0,.226,.235,.22);
  ball(f,0xffdfb1,-.065,.105,.174,.041);
  ball(f,0x3c8032,.06,.259,0,.14,.052,.067).rotation.z=.42;
 }
}
export function rail(p,x,z,len,angle=0){
 const g=group(p,x,0,z);g.rotation.y=angle;
 for(const h of [.29,.6]) box(g,0xc98247,0,h,0,len,.14,.105);
 for(let i=0;i<=Math.round(len);i++){
  const xx=(i/Math.round(len)-.5)*len;
  box(g,0xe09953,xx,.43,0,.165,.86,.16);
  box(g,0xffda83,xx,.86,0,.19,.08,.2);
 }
}
export function lamp(p,x,z){
 tube(p,teal,x,1,z,.076,2.05);tube(p,0x335455,x,.17,z,.155,.34);
 tube(p,brown,x,1.86,z,.26,.14);tube(p,0xffda73,x,2.11,z,.21,.4);
 cone(p,0x226570,x,2.49,z,.395,.42);ball(p,gold,x,2.74,z,.08);
}
export function flagline(p,a,b,count){
 let prev;
 for(let i=0;i<=count;i++){
  const t=i/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=a[2]+(b[2]-a[2])*t-Math.sin(t*Math.PI)*.57;
  if(prev)beam(p,brown,prev,[x,y,z],.017);
  prev=[x,y,z];
  if(i&&i<count){
   const f=cone(p,[red,cream,teal,gold][i%4],x,y-.234,z,.211,.44);
   f.scale.z=.036;f.rotation.z=Math.PI;
  }
 }
}
export function house(p,id){
 const roof={home:0xe57334,post:0xce4331,market:0x269d8d,cafe:0xe96750,studio:0x607fc6,museum:0x527f73,mill:0x428f87,light:red}[id];
 const trim={post:0x9f3129,home:0x994124,market:0x186c68}[id]||0x694336;
 const isPost=id==='post';
 shadow(p,0,0,6,5);
 if(id==='light'||id==='mill'){
  for(let i=0;i<6;i++)tube(p,(i%2&&id==='light')?red:cream,0,.45+i*.86,0,1.59-.135*i,.9);
  tube(p,brown,0,5.22,0,1.27,.18);tube(p,gold,0,5.69,0,.86,.92);
  cone(p,roof,0,6.73,0,1.5,1.55);ball(p,gold,0,7.6,0,.14);
  for(let i=0;i<7;i++)tube(p,brown,Math.cos(i*.9)*.88,5.76,Math.sin(i*.9)*.88,.05,.95);
  for(let i=0;i<3;i++)box(p,0x387186,0,1.9+i,1.375-i*.16,.35,.47,.09);
 }else{
  box(p,0xb87751,0,.27,0,3.86,.52,3.37);
  box(p,id==='home'?0xffd989:0xffebbd,0,1.67,0,3.76,2.46,3.25);
  for(const k of [-1,1]){
   for(const j of [-1,1])box(p,brown,1.83*k,1.6,j*1.61,.16,2.5,.16);
   box(p,trim,1.86*k,2.7,0,.16,.22,3.54);
   for(const side of [0,1]){
    const window=side?group(p,1.9*k,1.6,0):group(p,1.18*k,1.52,1.65);
    if(side)window.rotation.y=k*Math.PI/2;
    box(window,brown,0,0,0,.98,1.14,.13);
    box(window,0x417b8c,0,.02,.05,.815,.95,.1);
    box(window,cream,0,0,.12,.058,1,.05);box(window,cream,0,0,.12,.89,.05,.05);
    box(window,0xbd6236,0,-.52,.16,1.07,.23,.32);
    for(let j=-1;j<=1;j++)flower(window,j*.29,-.55,.23,j===0?gold:0xff6771,.86);
   }
  }
  // Overlapping roof courses and round ridge caps
  for(let i=0;i<13;i++)box(p,cream,0,2.76+i*.115,0,3.58-i*.266,.16,3.19);
  for(const k of [-1,1]){
   const slope=group(p);slope.rotation.y=k<0?Math.PI:0;
   box(slope,trim,1.07,3.57,0,2.96,.25,4.05).rotation.z=-.687;
   for(let j=0;j<5;j++){
    const xx=.25+j*.445,yy=4.52-j*.36;
    box(slope,roof,xx,yy,0,.69,.16,4.04).rotation.z=-.60;
    for(let z=-1.9;z<2;z+=.38)beam(slope,roof,[xx-.26,yy+.21,z],[xx+.27,yy-.16,z],.087);
   }
   beam(p,cream,[0,4.38,2.045],[k*2.27,2.59,2.045],.11);
  }
  beam(p,roof,[0,4.59,-2.06],[0,4.59,2.06],.182);
  box(p,0xb77052,1.28,4.08,-1,.57,1.75,.61);box(p,cream,1.28,4.93,-1,.7,.24,.75);
  if(isPost){
   tube(p,cream,0,4.91,0,.53,1.15);cone(p,teal,0,5.88,0,.87,1.08);
   tube(p,brown,0,6.67,0,.039,.91);box(p,red,.37,6.89,0,.7,.4,.044);
   ball(p,gold,0,7.18,0,.097);
   ball(p,cream,0,3.41,2.044,.52,.52,.07);ring(p,brown,0,3.41,2.083,.51);
   beam(p,brown,[0,3.41,2.14],[0,3.8,2.14],.031);beam(p,brown,[0,3.41,2.14],[.24,3.33,2.14],.039);
  }else{
   ball(p,teal,0,3.39,1.65,.42,.42,.1);ring(p,cream,0,3.39,1.73,.42);
   for(let j=0;j<2;j++)box(p,cream,0,3.39,1.82,.78,.07,.07).rotation.z=j*1.571;
  }
  if(id==='market'||id==='cafe'){
   for(let i=-4;i<=4;i++){
    const c=i%2?cream:roof;
    box(p,c,i*.45,2.59,2,.45,.13,1.45).rotation.x=.27;
    ball(p,c,i*.45,2.38,2.67,.224,.215,.13);
   }
   for(const k of [-1,1])tube(p,brown,k*1.83,1.17,2.59,.05,2.36);
  }
 }
 const door=group(p,0,0,1.67);
 box(door,brown,0,.94,0,1.21,1.91,.15);
 ball(door,brown,0,1.83,0,.602,.49,.09);
 const dc=id==='post'?teal:roof;
 ball(door,dc,0,1.8,.085,.51,.425,.08);box(door,dc,0,.95,.1,1,1.74,.1);
 ball(door,0x304c61,0,1.69,.17,.268,.268,.057);ring(door,cream,0,1.69,.21,.26);
 ball(door,gold,.338,.9,.21,.077);
 box(door,0xdbac78,0,.094,.29,1.55,.22,.59);
 if(isPost){
  const m=group(p,1.92,0,2.17);tube(m,0x8c3428,0,.55,0,.15,1);
  box(m,red,0,1.11,0,.71,.77,.55);ball(m,red,0,1.5,0,.37,.22,.29);box(m,0x542e25,0,1.28,.29,.49,.084,.035);
  box(m,cream,0,1.067,.29,.27,.12,.028);
 }
}

export const uniforms=[0x327ba5,0xd84f39,0x26a284,0x995a9d,0x392e54];
export function animal(p,id){
 const hero=id==='hero',fur=hero?0xfff4df:folks[id][2],shirt=hero?uniforms[0]:folks[id][3];
 const bunny=hero||id==='rabbit',bird=id==='bird',fox=id==='fennec',cat=id==='cat',panda=id==='panda';
 const ink=0x392b2a,white=0xfff9df;
 shadow(p,0,0,1.95,1.38);
 const body=group(p),head=group(body,0,1.44,.04);
 const coat=ball(body,shirt,0,.685,0,.45,.507,.382);
 tube(body,cream,0,.915,0,.379,.12);
 const eyes=[],feet=[],arms=[];
 for(const k of [-1,1]){
  const leg=group(body,k*.22,.415,0);
  ball(leg,hero?brown:fur,0,-.24,.046,.185,.174,.235);
  feet.push(leg);
  const arm=group(body,k*.4,.88,0);
  ball(arm,shirt,0,-.12,0,.152,.226,.166);
  ball(arm,bird?gold:fur,0,-.325,0,.132,.157,.124);
  arm.rotation.z=k*.24;arms.push(arm);
 }
 const skull=group(head);
 ball(skull,fur,0,0,0,.724,.633,.623);
 if(fox||panda||id==='otter')ball(skull,white,0,-.183,.253,.652,.321,.362);
 if(id==='koala')ball(skull,0x514445,0,-.037,.59,.128,.188,.104);
 if(cat)for(let i=-1;i<2;i++)ball(skull,0x596779,i*.18,.397,.403,.062,.149,.084).rotation.x=-.54;
 for(const k of [-1,1]){
  if(bunny){
   const ear=group(skull,k*.326,.432,-.066);ear.rotation.z=-k*.206;
   ball(ear,fur,0,.39,0,.189,.533,.15);
   ball(ear,0xffae9f,0,.455,.061,.117,.406,.111);
  }else if(fox||cat||panda){
   const ear=group(skull,k*.462,.43,-.04);ear.rotation.z=-k*.4;
   cone(ear,panda?white:fur,0,.145,0,.314,fox?.83:.6);
   cone(ear,panda?ink:0xef8d77,0,.148,.117,.207,fox?.579:.41);
   if(fox)cone(ear,ink,0,.464,0,.09,.214);
  }else if(!bird){
   const r=id==='koala'?.33:.226;
   ball(skull,fur,k*.581,.397,-.11,r);
   ball(skull,id==='koala'?white:0x713f2a,k*.613,.413,-.012,r*.72,r*.72,r*.67);
  }else ball(skull,fur,k*.072,.6,-.018,.084,.18,.074).rotation.z=k*.54;
  if(panda)ball(skull,0x722e1e,k*.305,.004,.477,.21,.212,.12);
  ball(skull,0xfd9678,k*.411,-.113,.478,.121,.07,.055);
  const eye=group(head,k*.269,.025,panda?.588:.568);
  ball(eye,ink,0,0,0,.069,.101,.047);ball(eye,0xffffff,-.015,.042,.04,.021);
  eyes.push(eye);
  if(!bird)beam(skull,ink,[0,-.145,.626],[k*.069,-.121,.621],.015);
 }
 if(id!=='koala')ball(skull,bird?0xff8f25:ink,0,-.072,.622,bird?.118:.055,bird?.078:.038,bird?.13:.042);
 let cap;
 if(hero){
  cap=ball(head,shirt,0,.513,.14,.58,.215,.495);
  ball(skull,0x25436b,0,.438,.493,.502,.065,.299);
  ball(skull,gold,0,.555,.638,.097,.092,.027);
  box(body,brown,0,.682,.374,.1,.88,.08).rotation.z=.93;
  box(body,0xba3926,.436,.529,.273,.448,.362,.215);
  box(body,red,.436,.616,.3,.466,.19,.221);
  ball(body,gold,.436,.532,.41,.047);
  ball(body,white,0,.519,-.411,.217);
 }else{
  for(const k of [-1,1]) ball(body,cream,k*.1,.797,.36,.14,.096,.073).rotation.z=k*.34;
  ball(body,gold,0,.809,.381,.068);
 }
 batch(skull);
 let color=-1;
 return (t,walk,look=0,style=0)=>{
  if(hero&&style!==color){color=style;cap.material=coat.material=mat(uniforms[style])}
  const step=Math.sin(t*14)*walk;
  body.position.y=Math.abs(step)*.115+.026*Math.sin(t*3);
  head.rotation.z=.043*Math.sin(t*2)+step*.059;
  head.rotation.x=-.214+.035*Math.cos(t*2.4);
  head.rotation.y=look;
  for(const [i,k] of [-1,1].entries()){
   feet[i].rotation.x=k*step*.893;
   arms[i].rotation.x=-k*step*.79-.24;
   eyes[i].scale.y=t%4<.116?.105:1;
  }
 };
}
export function bridge(p,b){
 const g=group(p,b.x,0,b.z);g.rotation.y=b.cross?0:Math.PI/2;
 const n=Math.ceil(b.len/.42);
 for(let j=0;j<n;j++){
  const x=b.len*((j+.5)/n-.5);
  box(g,j%3===0?0xdb8841:0xe4a45a,x,-.05,0,b.len/n-.017,.22,2.47);
  for(const k of [-1,1])tube(g,brown,x,.062,k*.898,.036,.016);
 }
 for(const k of [-1,1]){
  box(g,brown,0,-.21,1.054*k,b.len,.218,.22);
  for(let j=-2;j<=2;j++){
   const x=j*(b.len-.6)/4;
   tube(g,brown,x,.046,k*1.14,.121,1.42);
   tube(g,cream,x,.661,k*1.14,.14,.129);ball(g,teal,x,.82,k*1.14,.152);
  }
  box(g,0xca7030,0,.49,k*1.14,b.len,.126,.135);
 }
 return batch(g);
}
export function pickup(p,o){
 const id=o.id;
 if(trees.includes(id))return tree(p,id,Math.round(o.x*996+o.z*32));
 if(o.kind==='house')return house(p,id);
 if(id==='plot'){
  box(p,0x88402c,0,.014,0,1.29,.112,1.29);
  for(let i=-2;i<=2;i++)ball(p,0xb8643e,i*.233,.089,0,.157,.088,.605);
 }else if(o.kind==='dock'){
  p.rotation.y=o.angle*1.571;
  for(let i=-2;i<=7;i++)box(p,i%2?0xc97a3e:0xe3a159,0,-.046,i*.369,2.32,.22,.35);
  for(const k of [-1,1])for(const z of [.2,2.5]){
   tube(p,brown,k*1.06,-.194,z,.146,1.5);
   tube(p,cream,k*1.06,.479,z,.162,.148);
  }
  const r=ring(p,red,.66,.183,.891,.304);r.rotation.x=1.57;
  for(let i=0;i<4;i++)ball(p,whiteColor,.66+.304*Math.cos(i*1.57),.183,.891+.304*Math.sin(i*1.57),.069);
  beam(p,brown,[-1,.2,.15],[-.98,2.06,.894],.045);tube(p,red,-.98,1.19,.88,.095,.23);
 }else if(o.kind==='gate'){
  tube(p,brown,0,.61,0,.084,1.29);
  for(let i=0;i<2;i++)box(p,i?red:cream,0,.75+i*.31,0,1.25,.274,.12).rotation.z=i?.1:-.09;
 }else if(id==='bug'){
  ball(p,inkColor,0,0,0,.055,.05,.21);
  for(const i of [-1,1])for(const j of [-1,1]){
   ball(p,inkColor,i*.167,0,j*.104,.211,.049,.164);
   ball(p,[0xffa72a,0xea668f,0x5bbcec,0xb18aff][o.zone],i*.16,.033,j*.104,.17,.042,.124);
  }
 }else{
  shadow(p,0,0,1.44,1.23);
  if(id==='dig'){
   for(let i=0;i<4;i++)box(p,brown,0,.031,0,.855,.035,.076).rotation.y=i*.784;
   for(let j=0;j<7;j++)ball(p,0xbf7e49,Math.sin(j)*.435,.08,Math.cos(j)*.43,.098,.073,.082);
  }
  if(id==='stone')for(let i=-1;i<=1;i++)form(p,'leaf',i===0?0x808694:0xa4a5a4,i*.411,.217,.07*i,.438,i===0?.627:.344,.474);
  if(id==='shell'){
   for(let i=-2;i<=2;i++)ball(p,i%2?0xff8b70:0xffb191,-i*.123,.099,.05,.104,.124,.359).rotation.y=i*.299;
   ball(p,cream,0,.111,.33,.176,.096,.084);
  }
  if(id==='mint'){
   for(let j=0;j<7;j++)ball(p,j%2?0x339359:0x55bf4c,Math.sin(j)*.201,.183,Math.cos(j)*.204,.12,.104,.275).rotation.y=j;
   for(let j=-1;j<=1;j++)flower(p,j*.19,.13,j*.09,0xb79bf9,.91);
  }
  if(id==='mushroom')for(let j=-1;j<=1;j++){
   tube(p,cream,j*.301,.19,j*.162,.118,.36);
   ball(p,red,j*.314,j?.35:.52,j*.162,.231,.19,.216);ball(p,cream,j*.314,j?.499:.66,j*.162,.077);
  }
  if(id==='crystal')for(let j=-1;j<=1;j++)cone(p,j?0x98d4ff:0xb27aff,j*.209,.34,0,.221,j?.91:1.54).rotation.z=-j*.345;
 }
}
const inkColor=0x482d45,whiteColor=0xfffcda;

// Each improvement is a permanent change at its construction site.
export function landmarks(scene){
 const bench=group(scene,-6,0,3.87),arch=group(scene,10.71,0,-1);
 const camp=group(scene,3.6,0,-31.05),planet=group(scene,23.2,0,-19.67);
 shadow(bench,0,0,2.8,1.3);
 for(let k of [-1,1]){
  box(bench,teal,k*.851,.48,.22,.125,1.076,.12);
  box(bench,teal,k*.851,.23,-.22,.125,.42,.12);
 }
 for(let i=-1;i<2;i++)box(bench,0xe78432,0,.421,i*.19,2.26,.139,.173);
 for(let j=0;j<2;j++)box(bench,0xf1a53e,0,.704+j*.24,.224,2.26,.203,.102);
 shadow(arch,0,0,1.8,4.6);
 for(const k of [-1,1]){
  tube(arch,cream,0,1.53,k*1.52,.105,3.12);
  tube(arch,0xbb4c28,0,.29,k*1.52,.3,.644);
  for(let j=0;j<9;j++)ball(arch,0x3c9942,.087*Math.cos(j),.56+j*.304,k*1.51,.211,.291,.242);
 }
 for(let j=-6;j<=6;j++){
  const h=3.05+Math.cos(j*.262)*.474;
  ball(arch,0x53ae41,0,h,j*.25,.254,.244,.286);
  flower(arch,.113,h+.013,j*.25,[cream,gold,red][j%3+1]||cream,1.22);
 }
 shadow(camp,0,0,4.1,3.57);
 for(const k of [-1,1]){
  box(camp,gold,k*.68,1.016,0,.095,2.47,2.85).rotation.z=k*.584;
  beam(camp,brown,[k*1.48,0,1.47],[-k*.147,2.306,1.47],.073);
  beam(camp,brown,[k*1.48,0,-1.47],[-k*.147,2.306,-1.47],.073);
 }
 box(camp,red,0,.061,0,2.7,.094,2.82);box(camp,cream,0,.177,-.86,1.6,.244,.685);
 tube(camp,brown,0,2.45,0,.039,.92);box(camp,red,.286,2.74,0,.584,.277,.021);
 lamp(camp,-1.9,1.03);
 shadow(planet,0,0,2.44,2.1);
 for(let i=0;i<3;i++)beam(planet,brown,[0,1.57,0],[Math.cos(i*2.094)*.88,0,Math.sin(i*2.094)*.88],.077);
 ball(planet,gold,0,1.57,0,.215);
 beam(planet,0x253960,[-.64,1.383,0],[.905,2.399,0],.228);
 beam(planet,gold,[.494,2.137,0],[1.1,2.534,0],.306);
 beam(planet,0x63cbda,[1.1,2.534,0],[1.139,2.56,0],.246);
 const party=group(scene,-7.54,0,-.86);
 for(const k of [-1,1])tube(party,brown,.18,.356,k*.69,.11,.75);
 box(party,red,.18,.731,0,.994,.103,1.79);
 for(let j=-1;j<=1;j++)tube(party,cream,.18,.82,j*.542,.236,.085);
 ball(party,gold,.18,1,0,.207);ball(party,red,.18,.998,.542,.159);tube(party,cream,.18,.953,-.53,.173,.233);
 for(const g of [bench,arch,camp,planet,party])batch(g);
 return {bench,arch,camp,planet,party};
}

export function lanterns(scene){
 const glow=texture(64,(c,n)=>{
  const fill=c.createRadialGradient(32,32,0,32,32,32);
  fill.addColorStop(0,'#fffacc');fill.addColorStop(.24,'#ffcc59aa');fill.addColorStop(1,'#ffa50000');
  c.fillStyle=fill;c.fillRect(0,0,n,n);
 });
 const mat=new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 for(const [x,z] of [[-1.31,4.43],[4.69,-2.28],[-6.4,-1.47],[10.78,-2.44],[19.4,5.2],[-1.7,-19.3],[6,-27.37],[12.08,-27.51],[28.9,-25.62]]){
  const bulb=new T.Sprite(mat);bulb.position.set(x,2.28,z+.13);bulb.scale.setScalar(2.36);scene.add(bulb);
 }
 const gloss=new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 const beamLight=new T.Sprite(gloss);beamLight.position.set(21,5.93,-29.44);beamLight.scale.setScalar(5);scene.add(beamLight);
 const windows=new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 for(const [x,z] of [[-4,-4.85],[2.2,-5],[-9,-6],[23,-6],[-6.8,-29],[26,-24]]){
  for(const k of [-1,1]){
   const light=new T.Sprite(windows);light.position.set(x+1.19*k,1.631,z+1.81);light.scale.setScalar(1.79);scene.add(light);
  }
 }
 return (dark,lit)=>{
  mat.opacity=dark;mat.visible=dark>0;gloss.visible=lit;windows.visible=dark>.1;windows.opacity=dark*.98;
 };
}
