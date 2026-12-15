'use strict';
// Browser adapter for the independent, synthetic pattern exercise.
(()=>{
  const byId=id=>document.getElementById(id);
  const bridge=byId('bridge'),river=byId('river'),cards=byId('cards');
  const dialog=byId('inspect'),diagram=byId('diagram');
  const directions={'↑':'norte','→':'este','↓':'sur','←':'oeste'};
  const name=v=>v.turn*90+'° · '+(v.mirror?'Reflejo':'Original');
  const all=Patterns.compare('','').matches;
  let view,compatible;
  function draw(v){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 268 228');
    svg.setAttribute('role','img');
    const point=({x,y})=>[134+x*78,107+y*78];
    const start=[134,107],{bridge,river,exit}=v.landmarks;
    const label=({x,y})=>x>0?'este':x<0?'oeste':y>0?'sur':'norte';
    svg.setAttribute('aria-label','Puente al '+label(bridge)+', río al '+label(river)+', salida al '+label(exit)+' desde el río');
    function shape(type,attrs,text){
      const node=document.createElementNS(svg.namespaceURI,type);
      for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
      if(text)node.textContent=text;
      svg.append(node);
    }
    for(const r of [30,54,78,103])shape('circle',{cx:134,cy:107,r,fill:'none',stroke:'#264045','stroke-dasharray':'3 5'});
    const [rx,ry]=point(river);
    const bank=river.x?'M'+rx+' 4 q-14 33 0 76 t0 76 t0 67':'M0 '+ry+' q41 -14 86 0 t90 0 t100 0';
    shape('path',{d:bank,stroke:'#366779','stroke-width':10,fill:'none'});
    shape('path',{d:bank,stroke:'#75b2c4','stroke-width':1,fill:'none'});
    shape('polyline',{points:[start,point(bridge)].join(' '),stroke:'#73918f','stroke-width':3,'stroke-dasharray':'4 4'});
    shape('polyline',{points:[start,point(river),point(exit)].join(' '),stroke:'#eacc8e','stroke-width':4,fill:'none'});
    for(const [p,title,fill] of [[start,'Entrada','#8bceba'],[point(bridge),'Puente','#a4b7ae'],[point(river),'Río','#81c9e9'],[point(exit),'Salida','#f5cd82']]){
      const [x,y]=p;
      shape('circle',{cx:x,cy:y,r:8,fill,stroke:'#102124','stroke-width':3});
      shape('text',{x,y:y+25,'text-anchor':'middle'},title);
    }
    return svg;
  }
  function inspect(){
    byId('inspectTitle').textContent=name(view);
    diagram.replaceChildren(draw(view));
    byId('inspectHint').textContent=(compatible.includes(name(view))?'Compatible con las pistas.':'No encaja con las pistas.')+' Girar el dibujo no cambia la recomendación.';
  }
  function enlarge(v){
    view=v;
    diagram.classList.remove('zoom');
    byId('zoomMap').textContent='Ampliar';
    inspect();
    dialog.showModal();
  }
  function render(){
    const {matches,arrow}=Patterns.compare(bridge.value,river.value);
    compatible=matches.map(name);
    byId('verdict').textContent=(arrow?arrow+' Primer paso al '+directions[arrow]:'Sin rumbo')+' · '+
      matches.length+(matches.length===1?' variante':' variantes');
    byId('explain').textContent=!matches.length?'Las pistas se contradicen. En este ejercicio el puente y el río están en lados perpendiculares. Corrige una pista.':
      arrow?(matches.length>1?'El primer paso coincide en ambos planos. La salida final aún puede cambiar.':'Sigue el tramo dorado hasta el río. Desde allí cambia de dirección para llegar a la salida.'):
      bridge.value?'Los dos planos llevan a lados opuestos. Comprueba dónde está el río.':'Falta una referencia. Sitúa el río para averiguar el primer tramo.';
    cards.replaceChildren();
    for(const v of matches){
      const button=document.createElement('button');
      button.setAttribute('aria-label','Ver plano '+name(v));
      button.append(draw(v),name(v));
      button.onclick=()=>enlarge(v);
      cards.append(button);
    }
  }
  byId('turnMap').onclick=()=>{
    view=all.find(v=>v.turn===(view.turn+1)%4&&v.mirror===view.mirror);
    inspect();
  };
  byId('mirrorMap').onclick=()=>{
    view=all.find(v=>v.turn===(4-view.turn)%4&&v.mirror!==view.mirror);
    inspect();
  };
  byId('zoomMap').onclick=()=>{
    const zoom=diagram.classList.toggle('zoom');
    byId('zoomMap').textContent=zoom?'Reducir':'Ampliar';
    diagram.scrollLeft=(diagram.scrollWidth-diagram.clientWidth)/2;
    diagram.scrollTop=(diagram.scrollHeight-diagram.clientHeight)/2;
  };
  byId('closeMap').onclick=()=>dialog.close();
  for(const select of [bridge,river]){
    for(const [id,title] of Object.entries({'':'Sin observar',N:'Norte',E:'Este',S:'Sur',O:'Oeste'})){
      select.add(new Option(title,id));
    }
    select.onchange=render;
  }
  byId('clearClues').onclick=()=>{bridge.value=river.value='';render();};
  render();
})();
