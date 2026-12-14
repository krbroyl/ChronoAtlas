import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeFigures,validateHistory,validateReligions,validateGeography,toDay,historyDay,historicalYear,evidenceGrade} from '../src/model.js';
const read=async n=>JSON.parse(await readFile(new URL('../data/'+n,import.meta.url),'utf8'));
test('bundled data passes schema validation',async()=>{
  const f=normalizeFigures(await read('figures.json'),{requireSource:true});
  assert.equal(f.length,53);assert.equal(f.flatMap(x=>x.events).length,575);
  assert.equal(validateHistory(await read('history-events.json')).length,362);
  assert.equal(validateReligions(await read('religion-milestones.json')).length,33);
  validateGeography(await read('coastlines.json'),await read('modern-borders.geojson'));
  assert.deepEqual(normalizeFigures(f),f);
});
test('BCE and CE have no historical year zero',()=>{
  assert.equal(historicalYear(historyDay(-1)),-1);
  assert.equal(historicalYear(historyDay(1)),1);
  assert.equal(historyDay(1)-historyDay(-1),366);
  assert.ok(Number.isNaN(toDay('2023-02-29')));
  assert.throws(()=>historyDay(0));
});
test('legacy imports acquire stable IDs and reject malformed records',()=>{
  const x=[{name:'Example',color:'#123456',events:[{start:'0001-01-01',place:'Example',lat:1,lon:2}]}];
  const f=normalizeFigures(x);assert.deepEqual(f,normalizeFigures(f));
  assert.throws(()=>normalizeFigures([{...x[0],events:[{...x[0].events[0],lat:99}]}]));
  assert.throws(()=>normalizeFigures(x,{requireSource:true}));
  assert.equal(evidenceGrade({evidence:'Tradition'}),'Later tradition');
});
test('context rejects duplicate IDs and missing script parents',()=>{
  const e={id:'a',title:'A',category:'Writing systems',place:'A',year:-1,lat:null,lon:null,source:'https://example.com',scriptId:'a',parent:'root'};
  assert.throws(()=>validateHistory([e,e]));
  assert.throws(()=>validateHistory([{...e,parent:'absent'}]));
});
