// ChronoAtlas data boundary. Historical dates use signed astronomical ISO years.
export const DAY=86400000;
export const EVIDENCE=['Documented','Reconstructed','Textual','Later tradition','Tradition','Hypothesis','Unrated'];
export function toDay(s){
  if(typeof s!=='string'||!/^(?:\d{4}|[+-]\d{6})-\d{2}-\d{2}$/.test(s))return NaN;
  const d=new Date(s+'T00:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().split('T')[0]!==s)return NaN;
  return d.getTime()/DAY;
}
export function historyDay(y){
  if(!Number.isInteger(y)||!y||Math.abs(y)>10000)throw Error('Invalid historical year '+y);
  const d=new Date(0);d.setUTCFullYear(y<0?y+1:y,0,1);d.setUTCHours(0,0,0,0);
  return d.getTime()/DAY;
}
export function historicalYear(day){
  const y=new Date(day*DAY).getUTCFullYear();return y<=0?y-1:y;
}
const slug=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'record';
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function unique(base,used){let id=base,i=2;while(used.has(id))id=base+'-'+i++;used.add(id);return id}
function fail(msg){throw Error(msg)}
function coord(lat,lon,allowNull=false){
  return allowNull&&lat===null&&lon===null||Number.isFinite(lat)&&lat>=-75&&lat<=85&&Number.isFinite(lon)&&Math.abs(lon)<=180;
}
const url=s=>typeof s==='string'&&/^https?:\/\/[^\s]+$/i.test(s);
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(s);
function reserveId(id,used,description){if(!validId(id)||used.has(id))fail('Invalid or duplicate id: '+description+' ('+id+')');used.add(id);return id}
export function normalizeFigures(input,{requireSource=false}={}){
  if(!Array.isArray(input)||!input.length)fail('Dataset must contain figures');
  const seen=new Set(),eventIds=new Set();
  return input.map(f=>{
    if(!f||typeof f.name!=='string'||!f.name.trim()||!/^#[0-9a-f]{6}$/i.test(f.color)||!Array.isArray(f.events)||!f.events.length)fail('Invalid figure: '+f?.name);
    const id=f.id!=null?reserveId(f.id,seen,f.name):unique('person-'+slug(f.name),seen);
    const events=f.events.map(e=>{
      if(!e||typeof e.place!=='string'||!e.place.trim())fail('Invalid place on '+f.name);
      const end=e.end||e.start,a=toDay(e.start),b=toDay(end);
      if(!Number.isFinite(a)||!Number.isFinite(b)||a>b||!coord(e.lat,e.lon))fail('Invalid date or coordinates: '+f.name+' / '+e.place);
      if(e.evidence&&!EVIDENCE.includes(e.evidence))fail('Unknown evidence: '+e.evidence);
      if((requireSource||e.source)&&!url(e.source))fail('Invalid or missing source: '+f.name+' / '+e.place);
      if(e.sequence!=null&&!Number.isFinite(e.sequence))fail('Invalid narrative sequence: '+e.place);
      const key=JSON.stringify([id,e.account||'',e.start,end,e.place,e.lat,e.lon,e.sequence??null,e.sourceRef||'',e.note||'']);
      const eid=e.id!=null?reserveId(e.id,eventIds,e.place):unique('visit-'+id+'-'+hash(key),eventIds);
      return {...e,id:eid,end};
    });
    return {...f,id,events};
  });
}
export function validateHistory(input){
  if(!Array.isArray(input))fail('Historical context must be an array');
  const ids=new Set(),scriptIds=new Set();
  for(const e of input){
    if(!e||typeof e.title!=='string'||!e.title.trim()||typeof e.category!=='string'||typeof e.place!=='string')fail('Invalid historical event');
    reserveId(e.id,ids,e.title);historyDay(e.year);
    if(!coord(e.lat,e.lon,true)||!url(e.source))fail('Invalid coordinates/source: '+e.id);
    if(e.scriptId)reserveId(e.scriptId,scriptIds,e.title);
  }
  for(const e of input)if(e.scriptId&&e.parent&&e.parent!=='root'&&!scriptIds.has(e.parent))fail('Unknown script parent: '+e.scriptId+' → '+e.parent);
  return input;
}
export function validateReligions(input){
  if(!Array.isArray(input))fail('Religion data must be an array');
  for(const e of input){historyDay(e.year);if(!coord(e.lat,e.lon)||!url(e.source)||typeof e.religion!=='string'||typeof e.place!=='string')fail('Invalid religion record: '+e.place)}
  return input;
}
export function validateGeography(coast,borders){
  if(!Array.isArray(coast)||!coast.length||coast.some(p=>typeof p!=='string'||!/^M[-\d.,LZ]+$/i.test(p)))fail('Invalid coastline paths');
  if(borders?.type!=='FeatureCollection'||!Array.isArray(borders.features))fail('Invalid modern borders');
  return {coast,borders};
}
export function evidenceGrade(e){return e.evidence==='Tradition'?'Later tradition':e.evidence||'Unrated'}
export function isHistorical(e){return ['Documented','Reconstructed'].includes(evidenceGrade(e))}
export function eventYears(input){return input.flatMap(f=>f.events.flatMap(e=>[toDay(e.start),toDay(e.end)]))}
