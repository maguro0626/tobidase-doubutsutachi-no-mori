import test from 'node:test';
import assert from 'node:assert/strict';
import {objects,bridges,area,route,onLand,inRange,canStand,spot} from '../wind/world.js';
import {story,seeds,recipes,fresh,restore,items,stamps,missing,collect,craft,deliver,give,order,plant,rest,harvest,spend,reward,count,placesFor,advance} from '../wind/game.js';

test('Every usable object has an approach, and locked islands stay closed',()=>{
 const start=fresh();
 assert.ok(inRange(spot('fennec'),start));
 assert.equal(new Set(objects.map(o=>o.key)).size,objects.length);
 for(const level of [0,3,7,10]){
  for(const b of bridges)assert.equal(onLand(b.x,b.z,level),b.level<=level);
  for(const o of objects){
   if(level<[0,0,3,7][area(o.x,o.z)])continue;
   const path=route(start,o,level,true);
   assert.ok(path?.length,o.key);
   for(const p of path)assert.ok(canStand(p.x,p.z,level),o.key);
   assert.ok(inRange(o,path.at(-1)));
  }
  if(level<7)assert.equal(route(start,spot('koala'),level,true),null);
 }
});

test('18 deliveries with real recipes, yields and routes, reloading after each chapter',()=>{
 let s=fresh(),time=Date.now();
 function visit(o){
  const path=route(s,o,s.level,true);
  assert.ok(path,o?.key+' at '+s.level);
  Object.assign(s,path.at(-1));
  assert.ok(inRange(o,s));
 }
 function obtain(k,n){
  let tries=0;
  while(count(s,k)<n){
   assert.ok(tries++<10,'cannot obtain '+k);
   if(recipes[k]){
    assert.ok(s.level>=recipes[k][1]);
    for(const [part,num] of Object.entries(recipes[k][3]))obtain(part,num);
    assert.ok(craft(s,k),k);
   }else{
    const o=placesFor(s,k)[0];
    assert.ok(o,k);visit(o);
    time+=80000;
    if(seeds[k]){
     assert.ok(plant(s,o,k,time));
     assert.ok(!harvest(s,o,time));
     time+=80000;assert.equal(harvest(s,o,time),k);
    }else if(k.startsWith('#'))reward(s,o,false,.01);
    else assert.ok(collect(s,o,time));
   }
  }
 }
 for(const [i,[id,,,need]] of story.entries()){
  assert.equal(s.level,i);
  assert.ok(!deliver(s,'unknown'));
  for(const [k,n] of Object.entries(need))obtain(k,n);
  visit(spot(id));assert.ok(deliver(s,id),id);
  s=restore(JSON.stringify(s));
 }
 assert.equal(s.level,18);assert.equal(s.style,4);
 assert.ok(!deliver(s,'fennec'));
 for(const k of Object.keys(recipes))obtain(k,1);
 for(let i=0;i<80;i++){
  const {who,need}=order(s);
  for(const [k,n] of Object.entries(need))obtain(k,n);
  visit(spot(who));assert.ok(spend(s,need));s.orderIndex++;
 }
});
test('Economy is atomic, cheapest match first, no repeated payouts',()=>{
 const s=fresh();give(s,'fish03');give(s,'fish20');
 assert.equal(spend(s,{'#fish':3}),false);
 assert.equal(spend(s,{fish03:1,wood:1}),false);
 assert.ok(spend(s,{'#fish':1}));assert.equal(s.bag.fish03,1);
 assert.ok(!craft(s,'lens'));assert.equal(s.stats.crafted,0);
 const tree=spot('wood');assert.equal(collect(s,tree,500),3);assert.equal(collect(s,tree,501),0);
 assert.ok(craft(s,'plank'));assert.ok(!craft(s,'plank'));
 const field=spot('plot');plant(s,field,'wheat',500);rest(s);
 assert.equal(harvest(s,field,550),'wheat');assert.equal(harvest(s,field,551),false);
 advance(s,800);assert.equal(s.day,3);
});
test('All catches can be recorded by island, time and rarity',()=>{
 const s=fresh();s.level=18;
 for(const k of ['#bug','#fish','#dig'])for(const o of placesFor(s,k)){
  for(const r of [.05,.54,.85,.99])reward(s,o,false,r);
 }
 assert.equal(Object.keys(s.seen).length,48);
 for(const id of Object.keys(items))give(s,id);
 assert.equal(Object.keys(s.seen).length,80);
 assert.ok(stamps.at(-1)[2](s));
 assert.throws(()=>restore('{"version":2}'));
 assert.equal(restore(JSON.stringify({...s,x:70})).x,0);
});
