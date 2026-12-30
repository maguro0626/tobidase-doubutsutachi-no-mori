import test from 'node:test';
import assert from 'node:assert/strict';
import {freshHarvest,crops,recipes,chapters,prizes,stops,menu,sow,gather,water,
  deliver,cook,canCook,report,dayNumber} from '../js/harvest.js';

const fresh=()=>({harvest:freshHarvest(),stats:{},bag:{},money:0,museum:{},furniture:{}});

test('Empty wallet, full plots, rain, offline growth and repeated harvest',()=>{
  const s=fresh();
  assert.equal(sow(s,'wheat',0,'summer',false),false);
  for(let i=0;i<6;i++) assert.ok(sow(s,'carrot',0,'summer',false));
  assert.equal(sow(s,'carrot',0,'summer',false),false);
  assert.equal(water(s,5000),6);
  assert.equal(water(s,5000),0);
  assert.deepEqual(gather(s,30999),{});
  const loaded=JSON.parse(JSON.stringify(s));
  assert.deepEqual(gather(loaded,31000),{carrot:18});
  assert.deepEqual(gather(loaded,100000),{});
  for(const [id,c] of Object.entries(crops)){
    loaded.money=c.cost;
    assert.ok(sow(loaded,id,0,c.season,true));
    assert.equal(loaded.money,0);
    assert.equal(loaded.harvest.plots[0].end,c.seconds*750*0.65);
    assert.equal(water(loaded,1),0);
    assert.deepEqual(gather(loaded,999999),{[id]:3});
  }
});

test('Every recipe consumes the exact ingredients, never on failure',()=>{
  const s=fresh();
  for(const [id,dish] of Object.entries(recipes)){
    s.bag={...dish.need};
    const missing=Object.keys(s.bag).at(-1);
    s.bag[missing]--;
    const before=structuredClone(s);
    assert.equal(cook(s,id),false);
    assert.deepEqual(s,before);
    s.bag[missing]++;
    assert.ok(canCook(s,id));
    assert.ok(cook(s,id));
    assert.deepEqual(s.bag,{[id]:1});
    assert.equal(s.harvest.made[id],1);
  }
});

test('All 18 dishes rotate through daily orders, one payout per slot',()=>{
  const s=fresh(),seen=new Set();
  assert.equal(dayNumber('2027-1-1')-dayNumber('2026-12-31'),1);
  for(let n=1;n<=30;n++){
    const day='2026-9-'+n;
    assert.equal(new Set(menu(day)).size,3);
    for(const id of menu(day)){
      seen.add(id);s.bag[id]=2;
      assert.equal(deliver(s,id,day),recipes[id].price*2+200);
      assert.equal(deliver(s,id,day),0);
      assert.equal(s.bag[id],1);
    }
  }
  assert.equal(seen.size,18);
});

test('Story rewards are cumulative and cannot be claimed twice',()=>{
  const s=fresh();
  assert.equal(report(s),undefined);
  s.stats={sown:1,cooked:8,gifts:2};
  s.harvest.stamps=Object.fromEntries(stops.map(p=>[p.id,true]));
  s.harvest.made=Object.fromEntries(Object.keys(recipes).slice(0,8).map(k=>[k,1]));
  s.museum={fish_tai:true,bug_tento:true,fossil:true};
  for(const c of chapters) assert.equal(report(s),c);
  assert.equal(report(s),undefined);
  assert.equal(s.money,chapters.reduce((a,c)=>a+c.coins,0));
  assert.deepEqual(s.furniture,Object.fromEntries(Object.keys(prizes).map(k=>[k,1])));
});

import {deal,flip,reward} from '../js/pairs.js';
import {birthdayKey} from '../js/harvest.js';

test('Matching game handles repeat taps, misses and one reward per level per day',()=>{
  const h=freshHarvest();
  for(const size of [4,6,8]){
    const g=deal(size);
    assert.equal(new Set(g.deck).size,size);
    assert.equal(flip(g,0),'first');
    assert.equal(flip(g,0),undefined);
    assert.equal(flip(g,g.deck.findIndex(k=>k!==g.deck[0])),'miss');
    assert.equal(flip(g,1),undefined);
    assert.equal(reward(h,g,'2026-1-1'),0);
    g.open=[];
    for(const id of new Set(g.deck)){
      assert.equal(flip(g,g.deck.indexOf(id)),'first');
      assert.ok(['pair','clear'].includes(flip(g,g.deck.lastIndexOf(id))));
    }
    assert.equal(g.turns,size+1);
    assert.ok(reward(h,g,'2026-1-1')>0);
    assert.equal(reward(h,g,'2026-1-1'),0);
    assert.ok(reward(h,g,'2026-1-2')>0);
  }
});

test('Birthday input and legacy save formats',()=>{
  for(const day of ['０２月２９日','2がつ29にち','02/29','2-29']) assert.equal(birthdayKey(day),'2-29');
  for(const day of ['02/30','0/1','12/32','12-0','3/4/5']) assert.equal(birthdayKey(day),'');
});
