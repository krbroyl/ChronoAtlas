// Pure graph model. Edges describe source-attributed claims, not routes.
export function buildScriptGraph(records){
 const nodes=records.filter(e=>e.scriptId).map(e=>({id:e.scriptId,label:e.title.replace(' — early attestation / development',''),year:e.year,endYear:e.endYear??null,family:e.family,source:e.source,eventId:e.id,event:e}));
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const edges=records.filter(e=>e.scriptId&&byId.has(e.parent)).map(e=>({id:e.parent+'->'+e.scriptId,from:e.parent,to:e.scriptId,kind:e.certainty==='stimulus'?'stimulus':'proposed descent',certainty:e.certainty||'unspecified',source:e.source,year:e.year}));
 return {nodes,edges,byId};
}
export function graphSubset(graph,{family='all',focus='',depth=2}={}){
 if(focus&&graph.byId.has(focus)){
  const ids=new Set([focus]);let frontier=new Set([focus]);
  for(let i=0;i<depth;i++){let next=new Set();for(const edge of graph.edges){if(frontier.has(edge.from)&&!ids.has(edge.to))next.add(edge.to);if(frontier.has(edge.to)&&!ids.has(edge.from))next.add(edge.from)}next.forEach(id=>ids.add(id));frontier=next;}
  return graph.nodes.filter(n=>ids.has(n.id));
 }
 if(family==='all')return graph.nodes;
 const ids=new Set(graph.nodes.filter(n=>n.family===family).map(n=>n.id));
 // Include ancestors across family boundaries; never invent links.
 for(const n of [...ids]){let current=n,seen=new Set();while(!seen.has(current)){seen.add(current);const edge=graph.edges.find(e=>e.to===current);if(!edge)break;ids.add(edge.from);current=edge.from}}
 return graph.nodes.filter(n=>ids.has(n.id));
}
export function nodeState(node,year){return year<node.year?'future':node.endYear!=null&&year>node.endYear?'ended':'attested'}
export function graphLayout(graph,nodes,mode='tree'){
 const set=new Set(nodes.map(n=>n.id)),edges=graph.edges.filter(e=>set.has(e.from)&&set.has(e.to)),parents=new Map(edges.map(e=>[e.to,e.from])),children=new Map();
 for(const e of edges){if(!children.has(e.from))children.set(e.from,[]);children.get(e.from).push(e.to)}
 const order=(a,b)=>graph.byId.get(a).year-graph.byId.get(b).year||a.localeCompare(b);
 for(const a of children.values())a.sort(order);
 const roots=nodes.map(n=>n.id).filter(id=>!parents.has(id)).sort(order),pos=new Map(),visited=new Set();let row=0,maxDepth=0;
 function walk(id,depth){if(visited.has(id))return;visited.add(id);maxDepth=Math.max(maxDepth,depth);
  const kids=(children.get(id)||[]).filter(x=>!visited.has(x));
  if(mode==='chronology'||!kids.length){pos.set(id,{depth,row:row++});for(const child of kids)walk(child,depth+1)}
  else{for(const child of kids)walk(child,depth+1);let ys=kids.map(c=>pos.get(c)?.row).filter(Number.isFinite);pos.set(id,{depth,row:ys.length?(ys[0]+ys.at(-1))/2:row++})}
 }
 for(const id of roots)walk(id,0);
 for(const n of nodes)if(!visited.has(n.id))walk(n.id,0); // cycle guard
 return {positions:pos,edges,rows:row,maxDepth};
}
