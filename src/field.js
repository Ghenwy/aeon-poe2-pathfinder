'use strict';
// Voluntary field notes. Never combine player profiles, log lines or file names with these records.
const Field=(()=>{
  const {cues,recommend,bearings}=typeof module==='undefined'?Landmarks:require('./landmarks');
  const schema=1;
  function validPatch(patch){
    return typeof patch==='string' && /^\d{1,2}\.\d{1,3}(?:\.\d{1,3})?[a-z]?$/.test(patch);
  }
  function choices(zone,index){
    const cue=recommend(zone,index);
    if(!cue)return ['none'];
    return cue.direction?bearings:['useful','miss'];
  }
  function record({zone,index,patch,result}){
    if(!Object.hasOwn(cues,zone)||!validPatch(patch))return null;
    const cue=recommend(zone,index);
    if(!cue && index!==-1)return null;
    if(!choices(zone,index).includes(result))return null;
    return {zone,index,patch,proposed:cue?.direction||null,result};
  }
  function decode(raw){
    if(!raw)return [];
    const data=JSON.parse(raw);
    if(data?.schema!==schema || !Array.isArray(data.items))throw Error('Formato incompatible');
    return data.items.map(item=>{
      const clean=record(item);
      if(!clean||clean.proposed!==item.proposed)throw Error('Observación incompatible');
      return clean;
    });
  }
  function stats(items,zone,patch){
    const sample=items.filter(x=>x.zone===zone&&x.patch===patch);
    const arrows=sample.filter(x=>x.proposed);
    const clues=sample.filter(x=>!x.proposed&&x.index!==-1);
    return {total:sample.length,arrows:arrows.length,hits:arrows.filter(x=>x.proposed===x.result).length,
      clues:clues.length,useful:clues.filter(x=>x.result==='useful').length,absent:sample.filter(x=>x.index===-1).length};
  }
  return {schema,validPatch,choices,record,decode,stats};
})();
if(typeof module!=='undefined')module.exports=Field;
