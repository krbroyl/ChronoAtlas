import {buildScriptGraph,graphSubset,graphLayout,nodeState} from './graph-model.js';
import {historyDay} from './model.js';
const NS='http://www.w3.org/2000/svg';
const palette=['#f5c76d','#78c8c5','#bd9df5','#f09eaa','#8dd5a6','#a8bce0','#d7ad83','#91c9ef','#c0cc83','#d5a5dd','#8dd0af','#e5a28d','#a6a9b9'];
const $=id=>document.getElementById(id);
function svg(parent,tag,attrs={},txt){let n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!=null)n.textContent=txt;parent.append(n);return n}
const labelYear=y=>Math.abs(y)+(y<0?' BCE':' CE');
export function createGraphView({records,onSelect,onJump,onToggle,onMapChange,getYear}){
 const graph=buildScriptGraph(records),families=[...new Set(graph.nodes.map(n=>n.family))].sort(),colors=new Map(families.map((f,i)=>[f,palette[i%palette.length]]));
 const canvas=$('graphCanvas'),scroll=$('graphScroll'),panel=$('graphPanel');
 let enabled=false,selected=null,focus='',year=getYear()||1500,signature='',nodeElements=new Map(),edgeElements=[],cursor=null,layoutData=null;
 for(const f of families){let o=document.createElement('option');o.value=f;o.textContent=f.replace(/-/g,' ');$('graphFamily').append(o)}
 function rebuild(){
  if(!enabled)return;
  let mode=$('graphMode').value,nodes=graphSubset(graph,{family:$('graphFamily').value,focus,depth:+$('graphDepth').value}),future=$('graphFuture').checked;
  if(!future)nodes=nodes.filter(n=>n.year<=year||n.id===selected);
  let sig=JSON.stringify([mode,nodes.map(n=>n.id),focus,$('graphFamily').value]);
  if(signature===sig){paint();return}signature=sig;nodeElements.clear();edgeElements=[];canvas.replaceChildren();
  const {positions,edges,rows,maxDepth}=graphLayout(graph,nodes,mode),isTime=mode==='chronology',w=isTime?1550:Math.max(540,205*(maxDepth+1)+30),h=Math.max(110,rows*39+80),left=22,yearMin=Math.min(-3400,...nodes.map(n=>n.year)),yearMax=Math.max(2020,...nodes.map(n=>n.year));
  const yearX=y=>left+(historyDay(y)-historyDay(yearMin))/(historyDay(yearMax)-historyDay(yearMin))*(w-200);
  canvas.setAttribute('viewBox','0 0 '+w+' '+h);canvas.setAttribute('width',w);canvas.setAttribute('height',h);
  if(isTime){for(let y=-3000;y<=2000;y+=500){if(!y)continue;let x=yearX(y);svg(canvas,'line',{x1:x,y1:24,x2:x,y2:h,stroke:'#455a67','stroke-dasharray':'2 5'});svg(canvas,'text',{x,y:15,'font-size':11,fill:'#a7b9c4','text-anchor':'middle'},labelYear(y))}}
  const pts=new Map(nodes.map(n=>{let p=positions.get(n.id);return [n.id,{x:isTime?yearX(n.year):left+p.depth*205,y:45+p.row*39}]}));
  for(const e of edges){let a=pts.get(e.from),b=pts.get(e.to),dash=e.certainty==='attested'?'none':e.certainty==='probable'?'6 3':e.certainty==='disputed'?'2 5':'8 4 2 4',p=svg(canvas,'path',{d:'M'+(a.x+8)+' '+a.y+' C'+((a.x+b.x)/2)+' '+a.y+' '+((a.x+b.x)/2)+' '+b.y+' '+b.x+' '+b.y,fill:'none',stroke:'#92a8b5','stroke-width':1.4,'stroke-dasharray':dash});svg(p,'title',{},e.kind+' · '+e.certainty);edgeElements.push({p,e})}
  for(const n of nodes){let p=pts.get(n.id),c=colors.get(n.family)||'#a8bce0',g=svg(canvas,'g',{class:'graph-node',tabindex:0,role:'button','aria-label':n.label+' '+labelYear(n.year),'data-id':n.id,transform:'translate('+p.x+' '+p.y+')'});
    svg(g,'rect',{x:-9,y:-15,width:185,height:32,rx:5,fill:'#1b2c39',stroke:'#415563','stroke-width':1,class:'node-card'});
    svg(g,'circle',{cx:0,cy:0,r:4.5,fill:c,stroke:c,class:'node-dot'});
    let text=n.label.length>25?n.label.slice(0,24)+'…':n.label;
    svg(g,'text',{x:11,y:-2,'font-size':11.5,fill:'#e9f0f3','font-weight':600},text);
    svg(g,'text',{x:11,y:10,'font-size':9.5,fill:'#9fb2bf'},(n.event.approx?'c. ':'')+labelYear(n.year));
    svg(g,'title',{},n.label+' · '+n.event.place+' · '+labelYear(n.year));
    g.onclick=()=>select(n.id,true);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(n.id,true)}};
    nodeElements.set(n.id,{g,n});
  }
  cursor=isTime?svg(canvas,'line',{y1:24,y2:h,stroke:'#66e3d4','stroke-width':2,'pointer-events':'none'}):null;
  layoutData={yearX,yearMin,yearMax};paint();
 }
 function paint(){
  if(!enabled)return;
  for(const {g,n} of nodeElements.values()){let state=nodeState(n,year);g.dataset.state=state;g.classList.toggle('selected',n.id===selected);g.setAttribute('opacity',state==='future'?.28:state==='ended'?.58:1);if(n.id===selected)g.setAttribute('opacity',1)}
  for(const {p,e} of edgeElements){p.setAttribute('opacity',e.year<=year?.8:.15);p.setAttribute('stroke',e.from===selected||e.to===selected?'#6be3d5':'#92a8b5')}
  if(cursor){let inRange=year>=layoutData.yearMin&&year<=layoutData.yearMax;cursor.setAttribute('visibility',inRange?'visible':'hidden');if(inRange){let x=layoutData.yearX(year);cursor.setAttribute('x1',x);cursor.setAttribute('x2',x)}}
  const count=[...nodeElements.values()].filter(({n})=>n.year<=year).length;
  $('graphStatus').textContent=labelYear(year)+' · '+count+' of '+nodeElements.size+' scripts attested by this date';
  const n=graph.byId.get(selected);$('graphSelection').textContent=n?n.label+' · '+labelYear(n.year)+' · '+n.event.place:'Select a script to inspect its attestation.';
  $('graphJump').disabled=!n;$('graphNeighborhood').disabled=!n;
 }
 function select(id,notify=false){if(!graph.byId.has(id))return;selected=id;if(!nodeElements.has(id)&&enabled){focus=id;signature='';rebuild()}else paint();if(notify){onSelect(graph.byId.get(id).event);onMapChange()}}
 function setEnabled(v){enabled=!!v;panel.hidden=!enabled;document.body.classList.toggle('graph-open',enabled);$('graphToggle').setAttribute('aria-pressed',String(enabled));$('graphToggle').textContent=enabled?'Close genealogy':'Genealogy';if(enabled){year=getYear();signature='';rebuild()}onToggle(enabled)}
 function update(y){if(y===year)return;year=y;if(enabled){if($('graphFuture').checked)paint();else rebuild()}}
 $('graphToggle').onclick=()=>setEnabled(!enabled);$('graphClose').onclick=()=>setEnabled(false);
 for(const id of ['graphMode','graphFamily','graphFuture','graphDepth'])$(id).onchange=()=>{if(id==='graphFamily')focus='';signature='';rebuild();onMapChange()};
 $('graphNeighborhood').onclick=()=>{if(selected){focus=selected;signature='';rebuild();onMapChange()}};
 $('graphReset').onclick=()=>{focus='';$('graphFamily').value='all';signature='';rebuild();onMapChange()};
 $('graphJump').onclick=()=>{if(selected)onJump(graph.byId.get(selected).event)};
 $('graphFind').oninput=()=>{let q=$('graphFind').value.toLowerCase().trim();let n=graph.nodes.find(n=>n.label.toLowerCase().includes(q));if(q&&n){focus=n.id;selected=n.id;signature='';rebuild();onSelect(n.event);onMapChange();let g=nodeElements.get(n.id)?.g;if(g)g.scrollIntoView({block:'nearest',inline:'nearest'})}};
 $('graphOrigins').onchange=onMapChange;
 return {update,select,enabled:()=>enabled,selected:()=>graph.byId.get(selected)?.event||null,visibleOrigins:()=>enabled&&$('graphOrigins').checked?[...nodeElements.values()].map(x=>x.n).filter(n=>n.year<=year).map(n=>n.event):[],graph};
}
