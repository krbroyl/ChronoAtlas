import {normalizeFigures,validateHistory,validateReligions,validateGeography} from './model.js';
async function read(name){
  const url=new URL('../data/'+name,import.meta.url);
  const response=await fetch(url);
  if(!response.ok)throw Error(name+': HTTP '+response.status);
  return response.json();
}
export async function loadAtlas(){
  const [figures,history,religion,coast,borders]=await Promise.all(['figures.json','history-events.json','religion-milestones.json','coastlines.json','modern-borders.geojson'].map(read));
  validateGeography(coast,borders);
  return {figures:normalizeFigures(figures,{requireSource:true}),history:validateHistory(history),religion:validateReligions(religion),coast,borders};
}
