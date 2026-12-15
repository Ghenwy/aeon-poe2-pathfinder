'use strict';
const $ = id=>document.getElementById(id);
const nodes = valley.nodes;
const ids = Object.keys(nodes);
const goals = ids.filter(id=>nodes[id].goal);
const rewards = goals.filter(id=>!nodes[id].exit && id!=='event');
const modes = {all:'Explorador',permanent:'Permanentes',single:'Destino concreto',exit:'Siguiente mapa'};
const defaults = ()=>({mode:'all',selected:[...goals],limit:3,sort:'route',target:'spirit'});
const fresh = ()=>({...defaults(),at:'start',done:[]});
const key = ()=>'aeon-lab-v1-'+$('player').value;
const profiles = new Map();
let state, staged;

function noStorage(){
  $('storage').textContent='Almacenamiento local no disponible. Progreso solo en esta sesión.';
}
function load(){
  if (profiles.has(key())) return profiles.get(key());
  try {
    const data = JSON.parse(localStorage.getItem(key()));
    if (data && ids.includes(data.at) && Object.keys(modes).includes(data.mode)
        && Array.isArray(data.done) && Array.isArray(data.selected)
        && goals.includes(data.target) && [1,2,3,5].includes(data.limit)
        && ['route','near','priority'].includes(data.sort)) return data;
  } catch {noStorage();}
  return fresh();
}
const options = list=>list.map(k=>'<option value="'+k+'">'+nodes[k].name+'</option>').join('');
$('position').innerHTML=options(ids.filter(id=>nodes[id].x!=null));
$('target').innerHTML=options(goals);
$('modes').innerHTML=Object.entries(modes).map(([id,name])=>
  '<label><input name="mode" type="radio" value="'+id+'">'+name+'</label>').join('');
$('checks').innerHTML=goals.map(id=>'<label><input type="checkbox" value="'+id+'">'+nodes[id].name+'</label>').join('');
const filters = [...$('checks').querySelectorAll('input')];
function sync(){
  const mode=$('config').elements.mode.value;
  $('target').hidden=mode!=='single';
  $('filters').disabled=mode!=='all';
}
function fill(data){
  $('config').elements.mode.value=data.mode;
  $('target').value=data.target;
  $('sort').value=data.sort;
  $('limit').value=data.limit;
  for (const el of filters) el.checked=data.selected.includes(el.value);
  sync();
}
function toggle(){
  if ($('leave').open || $('inspect').open) return;
  if ($('panel').open) return $('panel').close();
  fill(state);
  $('panel').showModal();
}
function change(next){
  const result=Pathfinder.plan(valley,next);
  if ((result.routes[0]?.id==='exit' || (next.at==='exit' && state.at!=='exit')) && result.critical.length) {
    staged=next;
    $('missing').textContent='Queda pendiente: '+result.critical.map(k=>nodes[k].name).join(', ')+'.';
    $('leave').showModal();
    return;
  }
  state=next;
  $('panel').close();
  render();
}
$('back').onclick=()=>$('leave').close();
$('leave').onclose=()=>{$('position').value=state.at;};
$('proceed').onclick=()=>{
  state=staged;
  $('leave').close();
  $('panel').close();
  render();
};
$('config').onsubmit=e=>{
  e.preventDefault();
  change({...state,mode:e.target.elements.mode.value,sort:$('sort').value,limit:Number($('limit').value),
    target:$('target').value,selected:filters.filter(el=>el.checked).map(el=>el.value)});
};
$('config').onchange=sync;
$('all').onclick=()=>filters.forEach(el=>el.checked=true);
$('none').onclick=()=>filters.forEach(el=>el.checked=false);
$('defaults').onclick=()=>fill(defaults());
$('open').onclick=toggle;
$('cancel').onclick=()=>$('panel').close();
document.addEventListener('keydown',e=>{
  if (e.key==='F8' && !e.repeat){e.preventDefault();toggle();}
});
$('player').onchange=()=>{state=load();render();};
$('position').onchange=e=>change({...state,at:e.target.value});
$('reset').onclick=()=>{if(confirm('¿Borrar el progreso de este personaje en la demo?')){state=fresh();render();}};
function mark(id){
  state.done=state.done.includes(id)?state.done.filter(k=>k!==id):[...state.done,id];
  render();
}

function draw(route){
  const point=k=>nodes[k].x+','+nodes[k].y;
  let svg='<defs><pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#365153"/></pattern></defs><rect width="100%" height="100%" fill="url(#dots)"/>';
  for (let i=0;i<9;i++) svg+='<path d="M-5 '+(95+i*14)+' Q 100 260 260 '+(120+i*12)+' T 580 '+(160+i*19)+' T 750 390" fill="none" stroke="#294043" opacity=".55"/>';
  for (const edge of valley.edges) svg+='<polyline points="'+edge.map(point).join(' ')+'" stroke="#577773" stroke-width="3" stroke-dasharray="6 5"/>';
  if (route) svg+='<polyline points="'+route.steps.map(point).join(' ')+'" stroke="#edcf90" stroke-width="5" fill="none" stroke-linejoin="round"/>';
  for (const id of ids){
    const n=nodes[id];
    if (n.x==null) continue;
    svg+='<g role="button" tabindex="0" aria-label="'+n.name+'" data-id="'+id+'" transform="translate('+point(id)+')">'+
      (id===state.at?'<circle r="21" fill="none" stroke="#ffe6ab" stroke-width="3"/><text y="-31" text-anchor="middle">Aquí</text>':'')+
      '<circle r="11" fill="'+(n.color||'#91aaa7')+'" stroke="#132329" stroke-width="3"/>'+
      '<text y="38" text-anchor="middle">'+(state.done.includes(id)?'✓ ':'')+n.name+'</text></g>';
  }
  $('map').innerHTML=svg;
  for (const item of $('map').querySelectorAll('[data-id]')){
    item.onclick=()=>change({...state,at:item.dataset.id});
    item.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();item.onclick();}};
  }
}
function render(){
  profiles.set(key(),state);
  $('sort').value=state.sort;
  try {localStorage.setItem(key(),JSON.stringify(state));} catch {noStorage();}
  const {routes,critical,unknown}=Pathfinder.plan(valley,state);
  $('position').value=state.at;
  $('badge').textContent=$('player').value+' · '+$('sort').selectedOptions[0].textContent;
  $('modeName').textContent=modes[state.mode];
  $('routes').replaceChildren();
  for (const {id,arrow,steps,cost} of routes){
    const row=document.createElement('div');
    row.className='route';
    const hint=steps.length===1?'Aquí':(cost<200?'Cerca':cost<400?'Media':'Lejos')+' · vía '+nodes[steps[1]].name;
    row.innerHTML='<span class="arrow" style="color:'+nodes[id].color+'">'+(arrow||'◎')+'</span><div><b>'+nodes[id].name+'</b><small>'+hint+'</small></div>';
    if (!nodes[id].exit){
      const button=document.createElement('button');
      button.textContent='Hecho';button.onclick=()=>mark(id);row.append(button);
    }
    $('routes').append(row);
  }
  if (!routes.length) $('routes').textContent='Sin destinos localizados para esta selección.';
  $('unknown').textContent=unknown.length?'Sin rumbo confirmado · '+unknown.map(id=>nodes[id].name).join(', '):'';
  $('notice').textContent=critical.length?'Permanentes pendientes · '+critical.map(k=>nodes[k].name).join(', '):'Permanentes completados';
  $('progress').textContent='Objetivos fijos · '+rewards.filter(k=>state.done.includes(k)).length+' / '+rewards.length;
  $('done').innerHTML=rewards.map(k=>'<label><input type="checkbox" value="'+k+'" '+(state.done.includes(k)?'checked':'')+'>'+nodes[k].name+'</label>').join('');
  for(const el of $('done').querySelectorAll('input')) el.onchange=()=>mark(el.value);
  draw(routes[0]);
}
state=load();fill(state);render();
