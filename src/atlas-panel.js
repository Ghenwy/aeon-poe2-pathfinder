'use strict';
// Only the active visit can hold a heading. No campaign writes or position tracking.
function createGameCompass(){
  const panel=$('gameCompass'),pad=$('bearingPad'),arrow=$('gameArrow');
  const positions=[['NO','N','NE'],['O',null,'E'],['SO','S','SE']];
  let card,seen,firstSeen,timer;
  function age(){
    const elapsed=Math.max(0,Math.floor((Date.now()-firstSeen)/1000));
    $('bearingAge').textContent=elapsed<60?elapsed+' s':'Hace '+Math.floor(elapsed/60)+' min';
  }
  function draw(){
    clearInterval(timer);
    pad.replaceChildren();
    arrow.hidden=true;
    arrow.textContent='';
    arrow.removeAttribute('aria-label');
    $('bearingAge').textContent='';
    delete panel.dataset.at;
    // Ogham already has an entry selector in the campaign. Do not show two headings.
    const farms=card?.id==='farms';
    panel.hidden=!card||(farms&&!firstSeen);
    if(farms)$('landmarks').hidden=!panel.hidden;
    if(panel.hidden)return;
    const result=Navigation.evaluate(card,seen);
    const question=card.questions.find(([key])=>['entry','edge'].includes(key)&&!seen[key]);
    const ask=!!result.prompt&&!seen.open&&!question;
    $('passOpen').hidden=$('passClosed').hidden=!ask;
    $('bearingReset').hidden=!firstSeen;
    $('bearingGoal').textContent=farms?'Pueblo de Ogham':card.goal;
    pad.hidden=!question;
    let message;
    if(result.arrow){
      arrow.textContent=result.arrow;
      arrow.hidden=false;
      const side=Object.keys(Navigation.compass).find(k=>Navigation.compass[k]===result.arrow);
      arrow.setAttribute('aria-label','Rumbo de prueba '+side);
      message=side+' · Tramo de prueba';
      panel.dataset.at=String(firstSeen);
      age();
      timer=setInterval(age,1000);
    }else if(question){
      const [key,label,choices]=question;
      message=card.id==='mausoleum'?'¿Entrada vista desde la rueda?':label;
      for(const row of positions)for(const side of row){
        if(!side){pad.append(element('span','◎'));continue;}
        if(!Object.hasOwn(choices,side)){pad.append(element('div'));continue;}
        const pick=button(side,()=>{
          firstSeen??=Date.now();
          seen[key]=side;
          draw();
        });
        pick.dataset.side=side;
        pick.setAttribute('aria-label',label+' '+side);
        pad.append(pick);
      }
    }else message=ask?result.prompt:seen.open==='no'?'Paso cerrado · Sin rumbo':'Referencias incompatibles';
    $('bearingQuestion').textContent=message;
  }
  function reset(){seen={};firstSeen=null;draw();}
  $('passOpen').onclick=()=>{seen.open='yesOpen';draw();};
  $('passClosed').onclick=()=>{seen.open='no';draw();};
  $('bearingReset').onclick=reset;
  return {
    visit(next,newVisit){
      const active=next?.candidates?.length?next:null;
      if(newVisit||active!==card){card=active;reset();}
      else if(card?.id==='farms'&&firstSeen)$('landmarks').hidden=true;
    },
    accepts:selected=>!!card&&card===selected,
    project(observations,time){
      if(card.id==='farms'){
        $('evidence').value='-1';
        preview();
      }
      seen={...observations};
      firstSeen=time;
      draw();
    },
    reset
  };
}

// Deliberately separate from campaign saves and the log reader.
function setupAtlas(currentZone,gameCompass){
  const dialog=$('navigator'),act=$('atlasAct'),zone=$('atlasZone');
  const inputs=$('atlasInputs'),card=$('atlasCard');
  let selected,observations,firstSeen,ticker;
  const roman=['I','II','III','IV','V','VI'];
  roman.forEach((name,i)=>act.add(new Option('Acto '+name,i+1)));

  function age(){
    const seconds=Math.floor((Date.now()-firstSeen)/1000);
    $('atlasAge').textContent=firstSeen?'Pistas desde hace '+(seconds<60?seconds+' s':Math.floor(seconds/60)+' min'):'';
  }
  function show(){
    const result=Navigation.evaluate(selected,observations);
    $('atlasProject').hidden=!result.arrow||!gameCompass.accepts(selected);
    $('atlasArrow').hidden=!result.arrow;
    $('atlasArrow').textContent=result.arrow||'';
    $('atlasStatus').textContent={
      detour:'Comprueba el desvío',trial:'Primer tramo · hipótesis',manual:'Sin rumbo confirmado',rejected:'Descartada',
      conflict:'Pistas contradictorias',invalid:'Dato incompatible',unsupported:'Sin cobertura'
    }[result.state];
    $('atlasText').textContent=result.text;
    $('atlasResult').dataset.state=result.state;
    const opening=inputs.querySelector('[name=open]');
    if(opening){
      opening.disabled=!result.prompt;
      opening.parentNode.firstChild.textContent=result.prompt||
        'Identifica primero las referencias.';
    }
    age();
  }
  function reset(){
    observations={};
    firstSeen=null;
    inputs.replaceChildren();
    $('cemeteryExample').open=false;
    selected=PatternCatalog.find(item=>item.id===zone.value);
    card.hidden=!selected;
    if(!selected)return;
    const routes=Navigation.connections(PatternCatalog,selected.id);
    const destination=$('atlasDestination');
    $('atlasLinks').open=false;
    $('atlasLinks').hidden=!routes.length;
    destination.replaceChildren(new Option('Elige un destino…',''),...routes.map(r=>new Option(r.name,r.id)));
    destination.onchange=()=>{
      const route=routes.find(item=>item.id===destination.value);
      $('atlasSteps').textContent=route?['Desde aquí',...route.steps].join(' → ')+' '+route.warnings.join(' '):'';
    };
    destination.onchange();
    $('atlasGoal').textContent=selected.goal;
    $('atlasSource').textContent='En prueba · v'+selected.revision+' · '+selected.source;
    $('cemeteryExample').hidden=selected.id!=='cemetery';
    for(const [key,text,choices] of selected.questions){
      const label=element('label'),check=Object.hasOwn(choices,'yes');
      const control=element(check?'input':'select');
      control.name=key;
      if(check){
        control.type='checkbox';
        label.append(control,text);
      }else{
        control.add(new Option('Sin identificar',''));
        for(const [id,value] of Object.entries(choices)){
          control.add(new Option(value+(Navigation.compass[id]===value?' '+id:''),id));
        }
        label.append(text,control);
      }
      control.onchange=()=>{
        if(key==='entry'||key==='edge'||(selected.detour&&check)){
          delete observations.open;
          inputs.querySelector('[name=open]').value='';
          firstSeen=null;
        }
        const value=check?(control.checked?'yes':''):control.value;
        if(value)observations[key]=value;
        else delete observations[key];
        firstSeen=Object.keys(observations).length?(firstSeen||Date.now()):null;
        show();
      };
      inputs.append(label);
    }
    show();
  }
  function list(id){
    const choices=PatternCatalog.filter(item=>item.act===Number(act.value)&&!item.disabled);
    zone.replaceChildren(...choices.map(item=>new Option(item.name,item.id)));
    if(id!==undefined&&choices.some(item=>item.id===id))zone.value=id;
    else if(id!==undefined){
      zone.prepend(new Option('Elige una zona…',''));
      zone.value='';
    }
    reset();
  }
  act.onchange=()=>list();
  zone.onchange=$('atlasReset').onclick=reset;
  $('cemeteryExample').ontoggle=()=>{
    if($('cemeteryExample').open)$('cemeteryExample').scrollIntoView({block:'nearest'});
  };
  $('atlasProject').onclick=()=>{
    if($('atlasLinks').open||!gameCompass.accepts(selected))return;
    if(!Navigation.evaluate(selected,observations).arrow)return;
    const tab=$('tabCompass');
    if(!tab.hidden&&!$('tabManual').hidden&&!tab.dataset.manual)$('tabManual').click();
    gameCompass.project(observations,firstSeen);
    dialog.close();
    $('gameCompass').scrollIntoView({block:'nearest'});
  };
  $('openAtlas').onclick=()=>{
    gameCompass.reset();
    const id=currentZone();
    act.value=String(PatternCatalog.find(item=>!item.disabled&&item.id===id)?.act||1);
    list(id);
    dialog.showModal();
    dialog.scrollTop=0;
    clearInterval(ticker);
    ticker=setInterval(age,1000);
  };
  $('closeAtlas').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if(dialog.open)return;
    clearInterval(ticker);
    zone.replaceChildren();
    reset();
  };
}
