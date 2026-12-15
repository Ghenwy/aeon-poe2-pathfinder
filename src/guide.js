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
    // Upgrade alpha.2 preferences without resetting journal entries.
    profiles=data.profiles.map(p=>({...p,scope:p.scope==='act'?'act':'zone',sort:p.sort==='near'?'near':'priority'}));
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
const rejected=new Set();
const fieldPanel=createFieldPanel(preview);
function preview(){
  const s=current();
  const index=Number($('evidence').value);
  const route=s.mode==='explore'?null:(suggest(s)[0]?.route||[]);
  const item=Landmarks.guidance(cueZone,index,{discarded:rejected.has(index),route});
  fieldPanel.show(cueZone,item,index);
  $('advice').hidden=!item;
  $('rose').toggleAttribute('hidden',!item?.direction);
  $('pointer').removeAttribute('transform');
  $('needle').textContent='';
  $('adviceText').textContent='';
  $('landmarkGoal').textContent='';
  if(!item)return;
  const target=atlas[item.destination]?.es||Act1.entries[item.destination].title;
  $('landmarkGoal').textContent=(atlas[item.destination]?'Paso hacia ':'')+target;
  $('rejectCue').hidden=item.state==='different';
  $('rejectCue').textContent=item.state==='discarded'?'Recuperar pista':'No coincide';
  if(item.state==='discarded'){
    $('adviceText').textContent='Pista descartada para esta visita. Prueba otra referencia o reinicia al entrar en otra instancia.';
    return;
  }
  if(item.state==='different'){
    $('adviceText').textContent='Esta pista apunta a otra salida. No hay rumbo para el paso que has elegido.';
    return;
  }
  if(item.direction){
    const i=Landmarks.bearings.indexOf(item.direction);
    $('pointer').setAttribute('transform','rotate('+(45*i)+' 60 60)');
    $('needle').textContent=['↑','↗','→','↘','↓','↙','←','↖'][i]+' '+item.direction;
  }
  $('adviceText').textContent=item.detail;
}
function showClues(zone){
  const data=Landmarks.cues[zone];
  $('landmarks').hidden=!data;
  if(cueZone!==zone || !zone){
    cueZone=zone;
    rejected.clear();
    fieldPanel.reset();
    $('evidence').replaceChildren(new Option('Selecciona una pista…','-1'));
    if(data){
      $('question').textContent=data.question;
      data.choices.forEach(([title],i)=>$('evidence').add(new Option(title,String(i))));
    }
  }
  preview();
}
$('evidence').onchange=preview;
$('rejectCue').onclick=()=>{
  const index=Number($('evidence').value);
  if(rejected.has(index))rejected.delete(index);
  else rejected.add(index);
  preview();
};
$('resetCue').onclick=()=>{
  cueZone=null;
  showClues(current().zone);
  $('evidence').focus();
};
function manualSource(){
  if(follow)stop();
  else {
    epoch++;
    $('logState').textContent='Desconectado';
  }
  $('source').textContent='Selección manual';
}
function visit(id,keepRoute=false){
  cueZone=null;
  unavailable=false;
  manualSource();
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
  const scope=s.scope==='act'?'Todo el acto I':'Zona y desvíos';
  $('routeOrder').textContent=unavailable||s.mode==='focus'?'':(s.mode==='explore'?scope+' · ':'')+
    (s.sort==='near'?'Menos cambios de zona':'Espíritu primero');
  $('routes').replaceChildren();
  for(const [i,{task,route,goal,gate}] of rows.entries()){
    const row=element('div',null,'step');
    const body=element('div');
    const path=route.map(k=>atlas[k].es).join(' → ');
    const hops=route.length-1;
    const distance=hops===1?'1 cambio de zona':hops+' cambios de zona';
    body.append(element('b',task.title),element('small',hops?distance+' · '+path:'En esta zona · '+types[task.type]));
    if(task!==goal)body.append(element('small',(gate?'Comprueba el paso antes de ir a ':'Para obtener ')+(goal.reward||goal.title)));
    const detail=element('p',task.detail);
    detail.id='detail-'+task.id;
    body.append(detail);
    const actions=element('div',null,'row');
    if(route.length>1)actions.append(button('Ver '+atlas[route[1]].es,()=>visit(route[1],true)));
    else if(s.status[task.id]==='locked'||s.status[task.id]==='skip')actions.append(button('Revisar estado',openJournal));
    else actions.append(button(task.reward?'Confirmar mejora':'Marcar hecho',()=>setStatus(task.id,'done')));
    if(task.reward)actions.append(element('small',task.reward));
    const info=button('Pista',()=>{
      const open=detail.classList.toggle('visible');
      info.setAttribute('aria-expanded',String(open));
      info.textContent=open?'Cerrar pista':'Pista';
    });
    info.className='detailButton';
    info.setAttribute('aria-controls',detail.id);
    info.setAttribute('aria-expanded','false');
    actions.append(info);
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
  if(!rows.length){
    const text=unavailable?'Sin ruta hasta identificar la zona.':
      s.mode==='focus'?'Estado del destino · '+statuses[s.status[s.target]||'unknown']+'. Elige otro destino en Navegación.':
      'Sin recomendaciones activas. Revisa los filtros y los estados en el cuaderno.';
    $('routes').append(element('p',text));
  }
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
  if(document.body.classList.contains('compact')) setCompact(false);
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
  manualSource();
  cueZone=null;unavailable=false;active=Number(e.target.value);
  save();render();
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
  manualSource();
  cueZone=null;unavailable=false;profiles.push({name,...defaults(),zone:'bank'});active=profiles.length-1;
  $('create').close();$('alias').value='';save();render();
};
$('alias').oninput=()=>$('alias').setCustomValidity('');
let resizeQueue=Promise.resolve();
function setCompact(compact){
  document.body.classList.toggle('compact',compact);
  $('compact').textContent=compact?'Expandir':'Compactar';
  $('compact').setAttribute('aria-pressed',String(compact));
  if(!invoke)return;
  // Queue quick toggles so a late resize never overwrites the restored size.
  resizeQueue=resizeQueue.then(async()=>{
    try{
      const resized=await invoke('panel_size',{compact});
      if(!resized && compact)message('Ventana maximizada. Se ha compactado el contenido.');
      return resized;
    }catch{
      message('No se pudo ajustar la ventana. Puedes cambiar el tamaño a mano.');
      return false;
    }
  });
  return resizeQueue;
}
$('compact').onclick=()=>setCompact(!document.body.classList.contains('compact'));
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
  $('sort').disabled=$('limit').disabled=mode==='focus'||mode==='exit';
}
function options(){
  if(unavailable)return;
  if($('warning').open||$('create').open)return;
  if($('menu').open)return $('menu').close();
  $('context').textContent=current().name+' · '+atlas[current().zone].es+' · '+$('total').textContent+' mejoras';
  fillOptions(current());
  $('menu').showModal();
  $('menu').scrollTop=0;
}
function fillOptions(s){
  $('form').elements.mode.value=s.mode;
  for(const key of ['target','limit','sort','scope'])$(key).value=s[key];
  for(const el of controls)el.checked=s.filter.includes(el.value);
  sync();
}
$('resetFilters').onclick=()=>fillOptions(defaults());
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
  update({mode,limit:Number($('limit').value),target:$('target').value,sort:$('sort').value,scope:$('scope').value,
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
  const token=++epoch;
  if(f.name.toLowerCase()!=='client.txt'){$('logState').textContent='Elige Client.txt';return;}
  try{
    const start=Math.max(0,f.size-262144);
    const text=await f.slice(start).text();
    // If the sample starts inside a chat line, a suffix could look like a scene.
    const sample=start?text.slice(text.indexOf('\n')===-1?text.length:text.indexOf('\n')+1):text;
    if(token===epoch)scene(Campaign.replay(sample));
  }catch{if(token===epoch)$('logState').textContent='No se pudo leer el archivo.';}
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
// A development-only switch exercises the real WebView2 resize and restore path.
async function desktopCheck(){
  if(!await invoke('guide_ready'))return;
  const waitForSize=(width,height)=>new Promise(resolve=>{
    const start=performance.now();
    function check(){
      if(Math.abs(innerWidth-width)<=2 && Math.abs(innerHeight-height)<=2)resolve(true);
      else if(performance.now()-start>5000)resolve(false);
      else requestAnimationFrame(check);
    }
    check();
  });
  const original=[innerWidth,innerHeight];
  const small=await setCompact(true) && await waitForSize(400,580);
  const restored=await setCompact(false) && await waitForSize(...original);
  await invoke('smoke_complete',{success:small && restored});
}
if(invoke && $('title').textContent && $('routes').childElementCount && $('perks').childElementCount===5){
  desktopCheck().catch(()=>message('No se pudo comunicar con el contenedor de escritorio.'));
}
