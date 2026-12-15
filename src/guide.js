'use strict';
const $=id=>document.getElementById(id);
const {zones,atlas,goals,types,critical}=Act1;
const {statuses,defaults,forward,warnings,suggest}=Campaign;
const invoke=window.__TAURI__?.core?.invoke;
const storageKey='aeon-campaign-act1-v1';
let profiles=[{name:'Bruja',...defaults()},{name:'Duelista',...defaults()}];
let active=0, unavailable=false;
let follow=false, epoch=0, timer, globalKey=false;
const current=()=>profiles[active];
const message=text=>{$('alert').textContent=text;$('alert').hidden=!text;};
function element(tag,text,css){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(css)node.className=css;
  return node;
}
function button(label,action){
  const node=element('button',label);
  node.type='button';node.onclick=action;
  return node;
}
function load(){
  try{
    const data=JSON.parse(localStorage.getItem(storageKey));
    if(!data)return;
    const valid=p=>p && typeof p.name==='string' && zones.some(z=>z.id===p.zone)
      && Array.isArray(p.filter) && p.filter.every(k=>Object.hasOwn(types,k))
      && [1,2,3,5].includes(p.limit) && ['explore','permanent','focus'].includes(p.mode)
      && goals.some(g=>g.id===p.target) && p.status && typeof p.status==='object'
      && !Array.isArray(p.status) && Object.values(p.status).every(k=>Object.hasOwn(statuses,k));
    if(!Array.isArray(data.profiles)||!data.profiles.length||!data.profiles.every(valid))throw Error();
    profiles=data.profiles;
    if(Number.isInteger(data.active)&&profiles[data.active])active=data.active;
  }catch{message('No se pudo recuperar el progreso local. Comprueba el almacenamiento del navegador.');}
}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify({profiles,active}));}
  catch{message('Sin almacenamiento local. El progreso solo durará esta sesión.');}
}
function update(fields){
  Object.assign(current(),fields);
  save(); render();
}
function setStatus(id,value){
  current().status[id]=value;
  if(current().mode==='focus' && current().target===id && ['done','na','skip'].includes(value)){
    current().mode='explore';
  }
  save();render();
}
// A visible cue belongs to a visit, never to a character or saved profile.
let cueZone=null;
function preview(){
  const item=Landmarks.recommend(cueZone,Number($('evidence').value));
  $('advice').hidden=!item;
  $('needle').textContent=({N:'↑ N',S:'↓ S',NO:'↖ NO',NE:'↗ NE',SO:'↙ SO'})[item?.direction]||'◇';
  $('adviceText').textContent=item?.detail||'';
}
function showClues(zone){
  const data=Landmarks.cues[zone];
  $('landmarks').hidden=!data;
  if(cueZone===zone)return;
  cueZone=zone;
  $('evidence').replaceChildren(new Option('Selecciona una pista…','-1'));
  if(data){
    $('question').textContent=data.question;
    data.choices.forEach(([title],i)=>$('evidence').add(new Option(title,String(i))));
  }
  preview();
}
$('evidence').onchange=preview;
function visit(id,keepRoute=false){
  cueZone=null;
  unavailable=false;
  if(follow)stop();
  $('source').textContent='Selección manual';
  $('journal').open=false;
  update({zone:id,mode:keepRoute?current().mode:'explore'});
}
function showStatus(g){
  const menu=element('select');
  menu.setAttribute('aria-label',g.title);
  for(const [key,label] of Object.entries(statuses))menu.add(new Option(label,key));
  menu.value=current().status[g.id]||'unknown';
  menu.onchange=()=>setStatus(g.id,menu.value);
  return menu;
}
function render(){
  const s=current(),zone=atlas[s.zone];
  $('profile').replaceChildren(...profiles.map((p,i)=>new Option(p.name,String(i))));
  $('profile').value=String(active);
  $('zone').value=s.zone;
  showClues(unavailable?null:s.zone);
  $('zoneInfo').textContent='Acto I  /  '+zone.en;
  $('title').textContent=zone.es;
  $('clue').textContent=zone.clue;
  const tasks=goals.filter(g=>g.zone===s.zone);
  $('tasks').replaceChildren(...tasks.map(g=>{
    const row=element('div',null,'row');
    row.append(element('span',g.title),showStatus(g));
    return row;
  }));
  $('count').textContent=tasks.filter(g=>s.status[g.id]==='done').length+' / '+tasks.length+' en esta zona';
  $('heading').textContent={explore:'Ruta recomendada',permanent:'Permanentes pendientes',focus:'Destino elegido'}[s.mode];
  if(s.mode==='focus') $('heading').textContent='Destino · '+Act1.entries[s.target].title;
  const rows=unavailable?[]:suggest(s);
  $('routes').replaceChildren();
  for(const [i,{task,route,goal,gate}] of rows.entries()){
    const row=element('div',null,'step');
    const body=element('div');
    const path=route.map(k=>atlas[k].es).join(' → ');
    body.append(element('b',task.title),element('small',route.length===1?'En esta zona · '+types[task.type]:path));
    if(task!==goal)body.append(element('small',(gate?'Comprueba el paso antes de ir a ':'Para obtener ')+(goal.reward||goal.title)));
    body.append(element('p',task.detail));
    const actions=element('div',null,'row');
    if(route.length>1)actions.append(button('Ver '+atlas[route[1]].es,()=>visit(route[1],true)));
    else if(s.status[task.id]==='locked'||s.status[task.id]==='skip')actions.append(button('Revisar estado',openJournal));
    else actions.append(button(task.reward?'Confirmar mejora':'Marcar hecho',()=>setStatus(task.id,'done')));
    if(task.reward)actions.append(element('small',task.reward));
    body.append(actions);
    row.append(element('div',String(i+1),'num'),body);
    $('routes').append(row);
  }
  if(unavailable){
    $('title').textContent='Zona sin identificar';
    $('zoneInfo').textContent='Sin datos de campaña';
    $('clue').textContent='Selecciona tu zona o espera al siguiente cambio de escena.';
    $('zone').selectedIndex=-1;
    $('count').textContent='';
    $('tasks').replaceChildren();
  }
  $('forward').disabled=unavailable;
  $('apply').disabled=unavailable;
  $('options').disabled=unavailable;
  $('allTasks').disabled=unavailable;
  if(!rows.length)$('routes').append(element('p','Sin recomendaciones activas. Revisa los filtros y los estados en el cuaderno.'));
  const done=critical.filter(g=>s.status[g.id]==='done').length;
  $('total').textContent=done+' / '+critical.length;
  $('meter').value=done;
  $('perks').replaceChildren(...critical.map(g=>{
    const state=s.status[g.id]||'unknown';
    const b=button('',()=>{if(unavailable)return visit(g.zone);if(state==='done'||state==='na'||state==='locked'){visit(g.zone);openJournal();}
      else update({mode:'focus',target:g.id});});
    b.className='perk'+(state==='done'?' complete':'');
    const text=element('span');
    text.append(element('b',g.reward),element('small',atlas[g.zone].es+' · '+statuses[state]));
    b.append(element('i',state==='done'?'✓':'◇'),text);
    return b;
  }));
  const step=forward(s);
  $('forward').textContent=unavailable?'Sin ruta':step.task?'Revisar paso · '+step.task.title:step.to?'Siguiente mapa → '+atlas[step.to].es:'Revisar fin del acto';
}
function openJournal(){
  document.body.classList.remove('compact');
  $('compact').textContent='Compactar';
  $('journal').open=true;
  $('journal').scrollIntoView({block:'nearest'});
}
function proceed(){
  const step=forward(current());
  if(step.task){
    if(current().status[step.task.id]==='locked'||current().status[step.task.id]==='skip'){
      visit(step.to);openJournal();
    }else update({mode:'focus',target:step.task.id});
  }else if(step.to)visit(step.to);
  else update({mode:'permanent'});
}
function leave(){
  const pending=warnings(current());
  if(!pending.length)return proceed();
  $('unclaimed').textContent='Sin confirmar: '+pending.map(g=>g.reward+' ('+atlas[g.zone].es+')').join(' · ')+'.';
  $('warning').showModal();
}
$('back').onclick=()=>$('warning').close();
$('prioritize').onclick=()=>{
  $('warning').close();update({mode:'focus',target:warnings(current())[0].id});
};
$('leave').onclick=()=>{$('warning').close();proceed();};
$('forward').onclick=leave;
$('allTasks').onclick=openJournal;
$('zone').onchange=e=>visit(e.target.value);
$('profile').onchange=e=>{
  if(follow)stop();
  cueZone=null;unavailable=false;active=Number(e.target.value);
  $('source').textContent='Selección manual'; save();render();
};
$('new').onclick=()=>$('create').showModal();
$('abort').onclick=()=>$('create').close();
$('profileForm').onsubmit=e=>{
  e.preventDefault();
  const name=$('alias').value.trim();
  if(!name||profiles.some(p=>p.name.toLowerCase()===name.toLowerCase())){
    $('alias').setCustomValidity('Elige un alias nuevo para el personaje y la liga.');
    $('alias').reportValidity();return;
  }
  if(follow)stop();
  unavailable=false;profiles.push({name,...defaults(),zone:'bank'});active=profiles.length-1;
  $('source').textContent='Selección manual';
  $('create').close();$('alias').value='';save();render();
};
$('alias').oninput=()=>$('alias').setCustomValidity('');
$('compact').onclick=()=>{
  const compact=document.body.classList.toggle('compact');
  $('compact').textContent=compact?'Expandir':'Compactar';
};
const controls=Object.entries(types).map(([id,text])=>{
  const label=element('label'),input=element('input');
  input.type='checkbox';input.value=id;
  label.append(input,' '+text);$('types').append(label);
  return input;
});
function sync(){
  const mode=$('form').elements.mode.value;
  $('target').hidden=mode!=='focus';
  $('filters').disabled=mode!=='explore';
}
function options(){
  if(unavailable)return;
  if($('warning').open||$('create').open)return;
  if($('menu').open)return $('menu').close();
  const s=current();
  $('form').elements.mode.value=s.mode;
  $('target').value=s.target;$('limit').value=s.limit;
  for(const el of controls)el.checked=s.filter.includes(el.value);
  sync();$('menu').showModal();
}
$('options').onclick=options;
$('close').onclick=()=>$('menu').close();
$('all').onclick=()=>controls.forEach(el=>el.checked=true);
$('none').onclick=()=>controls.forEach(el=>el.checked=false);
$('form').onchange=sync;
$('form').onsubmit=e=>{
  e.preventDefault();
  const mode=e.target.elements.mode.value;
  $('menu').close();
  if(mode==='exit')return leave();
  update({mode,limit:Number($('limit').value),target:$('target').value,
    filter:controls.filter(el=>el.checked).map(el=>el.value)});
};
document.addEventListener('keydown',e=>{
  if(e.key==='F8'&&!e.repeat&&!globalKey){e.preventDefault();options();}
});
function scene(id){
  cueZone=null;
  unavailable=!id;
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  if(!id){
    $('source').textContent='Sin coincidencia · última zona manual o conocida';
    $('logState').textContent='Sin zona compatible. Selecciona una manualmente.';
    render();
    return;
  }

  $('source').textContent='Escena del registro';
  $('logState').textContent=atlas[id].es+(follow?' · Siguiendo cambios':' · Consulta puntual');
  update({zone:id});
}
$('file').onchange=async e=>{
  const f=e.target.files[0];
  if(!f)return;
  e.target.value='';
  if(f.name.toLowerCase()!=='client.txt'){$('logState').textContent='Elige Client.txt';return;}
  try{
    const text=await f.slice(Math.max(0,f.size-262144)).text();
    scene(Campaign.replay(text));
  }catch{$('logState').textContent='No se pudo leer el archivo.';}
};
async function stop(){
  follow=false;epoch++;clearTimeout(timer);
  $('stop').disabled=true;
  $('start').disabled=false;
  $('logState').textContent='Desconectado';
  $('source').textContent='Selección manual';
  try{await invoke('stop_log');}catch{ $('logState').textContent='No se pudo liberar el registro. Cierra la aplicación.'; }
}
async function poll(token){
  if(!follow||token!==epoch)return;
  try{
    const [reset,name]=await invoke('poll_log');
    if(token!==epoch)return;
    if(name)scene(Campaign.resolve(name));
    else if(reset)scene(null);
  }catch{
    if(token===epoch){
      scene(null);
      $('logState').textContent='Registro no disponible. Reintentando…';
    }
  }
  if(token===epoch)timer=setTimeout(()=>poll(token),600);
}
if(invoke){
  $('native').hidden=false;
  // Navigation away from this document ends polling. Do not leave a global shortcut registered.
  document.querySelector('a[href="lab.html"]').hidden=true;
  document.querySelector('.brand').removeAttribute('href');
  window.addEventListener('pagehide',()=>{
    if(follow)stop();
    if(globalKey)invoke('hotkey',{enabled:false}).catch(()=>{});
  });
  document.querySelectorAll('.web').forEach(el=>el.hidden=true);
  window.addEventListener('aeon-menu',options);
  $('start').onclick=async()=>{
    $('start').disabled=true;
    try{
      if(await invoke('choose_log')){
        follow=true;$('stop').disabled=false;
        $('logState').textContent='Esperando el próximo cambio de zona…';
        poll(++epoch);
      }
    }catch{$('logState').textContent='No se pudo abrir Client.txt.';}
    $('start').disabled=follow;
  };
  $('stop').onclick=stop;
  for(const id of ['pin','hotkey'])$(id).onchange=async e=>{
    const enabled=e.target.checked;
    try{
      await invoke(id,{enabled});
      if(id==='hotkey')globalKey=enabled;
    }catch{
      $(id).checked=!enabled;
      $('logState').textContent='No disponible. Utiliza el botón de navegación.';
    }
  };
}
for(const z of zones)$('zone').add(new Option(z.es,z.id));
for(const g of goals)$('target').add(new Option(g.title,g.id));
load();$('source').textContent='Selección manual';render();
if(invoke && $('title').textContent && $('routes').childElementCount && $('perks').childElementCount===5){
  invoke('guide_ready').catch(()=>message('No se pudo comunicar con el contenedor de escritorio.'));
}
