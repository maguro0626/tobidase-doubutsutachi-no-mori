import {stops,crops,recipes,chapters,prizes,favorites,effects,progress,canCook,menu} from './harvest.js';
import {iconSvg as icon,itemIconSvg} from './gfx.js';

const action=(cmd,label,disabled=false,style='')=>
  `<button type="button" class="jAct ${style}" data-j="${cmd}" ${disabled?'disabled':''}>${label}</button>`;
const tabs={story:'お祭り',farm:'畑',kitchen:'料理',trail:'星めぐり',friends:'住民'};
const heading=t=>`<h3 class="jHeading">${t}</h3>`;
const note=t=>`<p class="jNote">${t}</p>`;
const row=(ic,name,sub,control)=>`<div class="jRow">${ic}<div><b>${name}</b><small>${sub}</small></div>${control}</div>`;
const badge=(ic,color='#518e72')=>`<span class="jIcon" style="background:${color}">${icon(ic)}</span>`;
export const timeLeft=s=>s>=60?Math.floor(s/60)+'分'+(s%60?s%60+'秒':''):s+'秒';
const guide=id=>action('go:'+id,icon('pin')+' 案内',false,'light');

export function journal({S,tab,items,day,season,rain,near,people,quests,now,filter,order}){
  const h=S.harvest, c=chapters[h.chapter];
  const iconFor=id=>itemIconSvg(id,items[id].kind);
  const nav=Object.entries(tabs).map(([key,name])=>action('tab:'+key,name,false,key===tab?'active':'')).join('');
  const dishNeed=id=>Object.entries(recipes[id].need).map(([k,n])=>
    `<span class="${S.bag[k]>=n?'enough':''}">${items[k].name} ${S.bag[k]||0}/${n}</span>`).join(' ・ ');
  const ready=h.plots.filter(p=>p&&p.end<=now).length;
  let body='';
  if(tab==='story'){
    const value=c?Math.min(progress(S,c.key),c.goal):0;
    const target=c?.link;
    const next=target in tabs&&target!=='farm'?action('tab:'+target,tabs[target]+'を開く'):
      target==='farm'&&near?action('tab:farm','畑をひらく'):guide(target);
    body=`<section class="jHero"><small>星あかり祭　／　${c?'第 '+(h.chapter+1)+' 話　全８話':'お祭りのあと'}</small>
      <strong>${c?c.name:'灯りのともる村'}</strong>
      <div>${chapters.map((_,i)=>`<i class="${i<h.chapter?'lit':''}">${icon('star')}</i>`).join('')}</div></section>`+
      (c?`<section class="jLetter"><b>${c.who} より</b><p>${c.line}</p>
        <div class="jGoal">${c.task}<b>${value} / ${c.goal}</b></div>
        <progress max="${c.goal}" value="${value}"></progress>
        <div class="jGoal"><small>${c.coins} コイン${c.prize?'<br>＋ '+prizes[c.prize].name:''}</small>
        ${value===c.goal?action('report','お礼をもらう',false,'gold'):next}</div></section>`:
        note('村の噴水に飾った灯りは、これからも毎晩ともります。広場で何度でも花火を楽しめます。')+action('fire','広場で花火をあげる'))+
      heading('広場のあそび')+row(badge('star','#435e83'),'星の絵合わせ','全３コース ・ 毎日賞金あり',action('pairs','遊ぶ'))+
      heading('今日の注文　・　各１回')+note('料理を届けると売値の２倍と200コイン。毎日０時に入れ替わるよ。')+
      menu(day).map((id,slot)=>{
        const done=h.orders[slot]===day;
        return row(iconFor(id),recipes[id].name,done?'お届け済み':(recipes[id].price*2+200)+' コイン',
          done?badge('medal','#e3ad45'):S.bag[id]?action('deliver:'+id,'届ける'):action('order:'+id,'作り方',false,'light'));
      }).join('');
    if(h.chapter) body+='<details><summary>これまでのお話</summary>'+chapters.slice(0,h.chapter).map(a=>heading(a.name)+note(a.who+'　'+a.line)).join('')+'</details>';
  }else if(tab==='farm'){
    const wettable=h.plots.some(p=>p&&!p.wet&&p.end>now);
    const full=!h.plots.includes(null);
    body=heading('みんなの畑　・　全６区画')+
      (near?note('種を選ぶと空いている畝に植えるよ。旬なら育つ時間は25%短くなるよ。'):
        row(badge('map'),'噴水の西側','種まきと収穫は畑の近くで。',guide('farm')))+
      '<div class="jPlots">'+h.plots.map(p=>{
        if(!p) return '<div>'+icon('seed')+'<small>空き</small></div>';
        const left=Math.ceil((p.end-now)/1000);
        return `<div class="${left>0?'growing':'ripe'}">${iconFor(p.id)}<b>${crops[p.id].name}</b>
          <small>${left>0?(p.wet?'水済 ':'')+timeLeft(left):'収穫 ×'+(p.wet?3:2)}</small></div>`;
      }).join('')+'</div>'+
      '<div class="jActions">'+action('water','水やり',!near||!wettable||!S.tools.watering,'light')+
      action('gather','まとめて収穫 '+ready,!near||!ready,'gold')+'</div>'+
      note('通常は２個。雨かジョウロで水をあげると３個になり、残り時間も35%短縮。枯れないので留守でも安心。')+
      heading('種をまく　・　所持 '+S.money.toLocaleString()+' コイン')+
      Object.entries(crops).map(([id,c])=>{
        const inSeason=season===c.season;
        const sec=Math.ceil(c.seconds*(inSeason?0.75:1)*(rain?0.65:1));
        return row(iconFor(id),c.name+(inSeason?' <em>旬</em>':''),timeLeft(sec)+' ・ '+(c.cost?c.cost+' コイン':'無料'),
          action('sow:'+id,full?'満杯':'まく',!near||full||S.money<c.cost));
      }).join('');
  }else if(tab==='kitchen'){
    const list=Object.keys(recipes).filter(id=>filter==='ready'?canCook(S,id):filter==='new'?!h.made[id]:true);
    if(order&&list.includes(order)) list.unshift(...list.splice(list.indexOf(order),1));
    body=heading('旅の台所　・　'+Object.keys(h.made).length+' / '+Object.keys(recipes).length+' 品')+
      note('どこでも調理できるよ。ポケットから食べると３分間、最後に食べた料理の効果が続くよ。')+
      '<div class="jActions">'+[['all','全部'],['ready','作れる'],['new','未発見']].map(([k,l])=>action('filter:'+k,l,false,filter===k?'':'light')).join('')+'</div>'+
      (list.map(id=>{
        const d=recipes[id];
        return row(iconFor(id),d.name+(h.made[id]?' <em>★ '+h.made[id]+'</em>':''),dishNeed(id)+'<br>'+effects[d.effect],action('cook:'+id,'作る',!canCook(S,id)));
      }).join('')||note('該当する料理はないよ。'))+
      note('野菜は畑、きのこは森、ふなは川、あじ・さばは海。南国の果物は桟橋から船で島へ。');
  }else if(tab==='trail'){
    body=heading('星の標　・　'+progress(S,'stamps')+' / '+stops.length)+
      note('金色の星を探して近くで「ともす」を押そう。案内の矢印は目的地の方角。木や池は回り込んでね。')+
      stops.map((s,i)=>row(badge(s.icon,h.stamps[s.id]?'#df9433':'#829f98'),(i+1)+'　'+s.name,
        h.stamps[s.id]?s.note:'まだ灯りがない',guide(s.id))).join('');
  }else{
    body=heading('おつかい')+(quests.length?quests.map(q=>row(iconFor(q.item),q.text,q.sub,guide(q.dest))).join(''):note('住民とおしゃべりしてみよう。頼みごとがあるかも。'))+
      heading('好きな料理')+note('近くでポケットを開き「あげる」を押すと、好物なら仲良し度がさらに上がるよ。')+
      people.map(v=>{ const id=favorites[v.guestId||v.id];
        return row(iconFor(id),v.name+'　♥ '+(S.friendship[v.id]||0),recipes[id].name,guide(v.id));
      }).join('');
  }
  return `<div class="journal"><nav>${nav}</nav>${body}</div>`;
}
