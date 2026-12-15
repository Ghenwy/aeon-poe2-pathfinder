'use strict';
function createFieldPanel(preview){
  const $=id=>document.getElementById(id);
  // A visit starts on manual zone/profile selection, scene change or explicit reset.
  // Results are stored only upon pressing the save button, separately from characters.
  const fieldKey='aeon-field-v1';
  let trials=[],savedTrial=null,readable=true,currentCue,stored;
  try{stored=localStorage.getItem(fieldKey);trials=Field.decode(stored);}
  catch{readable=false;}
  function fieldStats(){
    const patch=$('patch').value.trim();
    const ok=readable && Field.validPatch(patch);
    $('addTrial').disabled=!ok || !!savedTrial || !currentCue?.allowed;
    $('undoTrial').disabled=!savedTrial;
    $('newVisit').hidden=!savedTrial;
    $('reviewTrials').disabled=!trials.length;
    $('localReport').value=trials.length?JSON.stringify({schema:Field.schema,items:trials},null,2):'';
    if(!trials.length)$('localReport').hidden=true;
    $('reviewTrials').textContent=$('localReport').hidden?'Ver datos locales':'Ocultar datos locales';
    if(!readable){$('trialStats').textContent='No se pueden leer las pruebas locales. Se conserva la copia existente.';return;}
    if(!ok){$('trialStats').textContent='Indica el parche del juego para consultar las pruebas de esta zona.';return;}
    if(!currentCue)return;
    const stats=Field.stats(trials,currentCue.zone,patch);
    const parts=[Act1.atlas[currentCue.zone].es+' · '+patch,stats.total+(stats.total===1?' visita':' visitas')];
    if(stats.arrows)parts.push('Rumbos acertados '+stats.hits+' / '+stats.arrows);
    if(stats.clues)parts.push('Pistas útiles '+stats.useful+' / '+stats.clues);
    if(stats.absent)parts.push('Sin pista '+stats.absent);
    $('trialStats').textContent=parts.join(' · ');
  }
  function show(cueZone,item,index){
    $('field').hidden=!Landmarks.cues[cueZone];
    if($('field').hidden){currentCue=null;return;}
    const allowed=!item || !['discarded','different'].includes(item.state);
    if(!currentCue || currentCue.zone!==cueZone || currentCue.index!==index || currentCue.allowed!==allowed){
      currentCue={zone:cueZone,index,allowed};
      const titles={N:'Norte',NE:'Noreste',E:'Este',SE:'Sureste',S:'Sur',SO:'Suroeste',O:'Oeste',NO:'Noroeste',
        useful:'Me sirvió',miss:'No me sirvió',none:'No encontré la pista'};
      $('outcome').replaceChildren(new Option(item?.direction?'Salida observada…':'Selecciona…',''));
      for(const id of Field.choices(cueZone,index))$('outcome').add(new Option(titles[id],id));
    }
    $('trialClue').textContent=savedTrial?'Prueba guardada para esta visita. Puedes deshacerla o iniciar una nueva instancia.':
      !allowed?'Recupera la pista o selecciona una referencia válida antes de anotar.':
      item?item.cue+(item.direction?' · Rumbo propuesto '+item.direction:' · Referencia sin flecha'):
      'Sin referencia seleccionada. Si viste una, elígela arriba antes de anotar.';
    $('outcome').disabled=!!savedTrial || !allowed;
    $('patch').disabled=!!savedTrial;
    fieldStats();
  }
  function storeTrial(next,trial){
    try {
      if(localStorage.getItem(fieldKey)!==stored){
        $('trialStats').textContent='Las anotaciones han cambiado en otra ventana. Recarga para verlas antes de guardar.';
        return;
      }
      const encoded=JSON.stringify({schema:Field.schema,items:next});
      localStorage.setItem(fieldKey,encoded);
      stored=encoded;
      trials=next;savedTrial=trial;
      preview();
    }catch{$('trialStats').textContent='No se pudo guardar el cambio. Revisa el almacenamiento local.';}
  }
  $('fieldForm').onsubmit=e=>{
    e.preventDefault();
    if(!readable||!currentCue?.allowed||savedTrial)return;
    const trial=Field.record({...currentCue,patch:$('patch').value.trim(),result:$('outcome').value});
    if(trial)storeTrial([...trials,trial],trial);
  };
  $('undoTrial').onclick=()=>{
    if(savedTrial && trials.at(-1)===savedTrial)storeTrial(trials.slice(0,-1),null);
  };
  $('patch').oninput=fieldStats;
  $('reviewTrials').onclick=()=>{$('localReport').hidden=!$('localReport').hidden;fieldStats();};

  $('newVisit').onclick=()=>$('resetCue').click();
  function reset(){
    currentCue=null;savedTrial=null;
    $('field').open=false;
    $('localReport').hidden=true;
  }
  return {reset,show};
}
