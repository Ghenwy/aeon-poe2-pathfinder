'use strict';
const Campaign=(()=>{
  const {zones,types,goals,atlas,entries,critical}=typeof module==='undefined'?Act1:require('./act1');
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
  const names=new Map(zones.flatMap(z=>[z.es,z.en].map(name=>[normalize(name),z.id])));
  function resolve(s){return typeof s==='string'?names.get(normalize(s))||null:null;}
  function parse(line){
    const m=/^(?:[^\[\]\r\n]*\[INFO Client \d+\] )?\[SCENE\] Set Source \[([^\[\]\r\n]{1,120})\]$/.exec(line.trim());
    if(!m||!m[1].trim()||m[1].startsWith('('))return undefined;
    return resolve(m[1]);
  }
  function replay(text){
    let zone;
    for(const line of text.split(/\r?\n/)){
      const found=parse(line);
      if(found!==undefined)zone=found;
    }
    return zone;
  }
  const statuses={unknown:'Sin confirmar',pending:'Pendiente',done:'Completado',skip:'Omitido',locked:'Bloqueado',na:'No aplicable'};
  const defaults=()=>({zone:'hunt',status:{},filter:Object.keys(types),scope:'zone',sort:'priority',mode:'explore',limit:3,target:'spirit'});
  const outstanding=(s,g)=>!['done','skip','na'].includes(s.status[g.id]);
  function unmet(s,g){return g.requires.filter(id=>!['done','na'].includes(s.status[id])).map(id=>entries[id]);}
  // Pairs are connections between zones, not a measured map layout.
  function path(start,end){
    const queue=[[start]],seen=new Set([start]);
    for(const route of queue){
      const here=route.at(-1);
      if(here===end)return route;
      const z=atlas[here];
      if(!z)return [];
      const neighbors=[z.next,...z.branches,...zones.filter(o=>o.next===here||o.branches.includes(here)).map(o=>o.id)];
      for(const id of neighbors)if(id&&!seen.has(id)){seen.add(id);queue.push([...route,id]);}
    }
    return [];
  }
  const gates={wood:['obelisks','tree'],cemetery:['asinia','draven','gate'],village:['executioner'],manor:['count']};
  function forward(s){
    const todo=(gates[s.zone]||[]).find(id=>!['done','na'].includes(s.status[id]));
    if(todo)return {to:entries[todo].zone,task:entries[todo]};
    if(s.zone==='wood')return {to:'tangle'};
    return {to:atlas[s.zone].next};
  }
  function warnings(s){
    return critical.filter(g=>(g.zone===s.zone||s.zone==='manor'||(s.zone==='hunt'&&g.zone==='frey')) && !['done','na'].includes(s.status[g.id]));
  }
  function suggest(s) {
    if(!atlas[s.zone]) return [];
    const local=goals.filter(g=>s.scope==='act' || g.zone===s.zone);
    const rank=g=>Object.keys(types).indexOf(g.type);
    const preferred=local.filter(g=>s.filter.includes(g.type)).sort((a,b)=>rank(a)-rank(b));
    if(s.scope!=='act' && s.zone==='hunt' && s.filter.includes('spirit'))preferred.unshift(entries.spirit);
    if(s.scope!=='act' && s.zone==='clear' && s.filter.includes('side'))preferred.push(entries.devourer);
    if(s.scope!=='act' && s.zone==='wood' && s.filter.includes('story'))preferred.push(entries.obelisks);
    // Only an explicit fragment confirmation unlocks the default trip back.
    const fragment=s.zone==='mausoleum'?'draven':s.zone==='tomb'?'asinia':null;
    if(s.scope!=='act'&&fragment&&s.status[fragment]==='done'&&s.filter.includes('story')){
      preferred.push(entries.gate);
    }
    const candidates=s.mode==='focus'?[entries[s.target]]:s.mode==='permanent'?critical:preferred;
    const unique=new Map();
    for(const g of candidates){
      if(!g || (!outstanding(s,g)&&!(s.mode==='focus'&&s.status[g.id]==='skip'))) continue;
      if(s.status[g.id]==='locked' && s.mode!=='focus') continue;
      const prerequisites=s.status[g.id]==='locked'?[]:unmet(s,g);
      for(const item of prerequisites.length?prerequisites:[g]){
        if(['locked','skip'].includes(s.status[item.id])&&s.mode!=='focus')continue;
        const route=path(s.zone,item.zone);
        if(!route.length)continue;
        let advice={task:item,route,goal:g};
        // Never advise crossing a story gate without warning.
        for(let i=0;i<route.length-1;i++){
          const key=route[i]+'-'+route[i+1];
          if(!['wood-tangle','cemetery-hunt','village-walls'].includes(key)) continue;
          const gate=forward({...s,zone:route[i]});
          if(gate.task){
            advice={task:gate.task,route:path(s.zone,gate.to),goal:g,gate:true};
            break;
          }
        }
        // In focus mode the user can explicitly review a blocked step.
        if(['locked','skip'].includes(s.status[advice.task.id]) && s.mode!=='focus')continue;
        if(!unique.has(advice.task.id))unique.set(advice.task.id,advice);
      }
    }
    const rows=[...unique.values()];
    // Stable ties retain editorial priority. Only measure the next actionable hop.
    if(s.sort==='near')rows.sort((a,b)=>a.route.length-b.route.length);
    return rows.slice(0,s.limit);
  }
  return {resolve,parse,replay,statuses,defaults,path,unmet,forward,warnings,suggest};
})();
if(typeof module!=='undefined')module.exports=Campaign;
