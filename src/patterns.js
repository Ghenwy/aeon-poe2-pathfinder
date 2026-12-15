'use strict';
// Relative coordinates only. Every observation is provided by the player.
const Patterns=(()=>{
  const {bearing}=typeof module==='undefined'?Pathfinder:require('./engine');
  function transform(p,turn,mirror){
    let x=mirror?-p.x:p.x,y=p.y;
    for(let i=0;i<turn;i++)[x,y]=[-y,x];
    return {x:x||0,y:y||0};
  }
  function variants(patterns){
    return patterns.flatMap(pattern=>pattern.turns.flatMap(turn=>pattern.mirrors.map(mirror=>{
      const project=p=>transform(p,turn,mirror);
      const landmarks=Object.fromEntries(Object.entries(pattern.landmarks).map(([id,p])=>[id,project(p)]));
      const step=pattern.step?project(pattern.step):null;
      return {id:pattern.id,turn,mirror,landmarks,step,arrow:bearing({x:0,y:0},step)};
    })));
  }
  function infer(patterns,observations,tolerance=0.1){
    if(!observations.length)return {status:'INSUFFICIENT_DATA',arrow:null,matches:[]};
    const matches=variants(patterns).filter(v=>observations.every(({id,x,y})=>{
      const p=v.landmarks[id];
      return p && Math.hypot(x-p.x,y-p.y)<=tolerance;
    }));
    if(!matches.length)return {status:'UNKNOWN_LAYOUT',arrow:null,matches};
    const arrows=new Set(matches.map(m=>m.arrow));
    const arrow=arrows.size===1?matches[0].arrow:null;
    return {status:arrow?'CONSENSUS':'INSUFFICIENT_DATA',arrow,matches};
  }
  // A second, independent fictional exercise. The goal is beyond the river bend.
  const ford={id:'ford',turns:[0,1,2,3],mirrors:[false,true],
    landmarks:{bridge:{x:1,y:0},river:{x:0,y:1},exit:{x:-1,y:1}},step:{x:0,y:1}};
  const points={N:{x:0,y:-1},E:{x:1,y:0},S:{x:0,y:1},O:{x:-1,y:0}};
  function compare(bridge,river){
    const observations=[];
    for(const [id,side] of Object.entries({bridge,river})){
      if(Object.hasOwn(points,side))observations.push({id,...points[side]});
    }
    const result=infer([ford],observations);
    if(!observations.length)result.matches=variants([ford]);
    if(observations.length===2&&!result.matches.length)result.status='CONTRADICTORY_DATA';
    return result;
  }
  return {infer,transform,compare};
})();
if(typeof module!=='undefined')module.exports=Patterns;
