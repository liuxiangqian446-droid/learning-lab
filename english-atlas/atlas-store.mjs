const stateKey='classroom.englishAtlas.v1';
const legacyKey='classroom.study.v1';
const defaultProfile={id:'guest',name:'默认档案'};

function readJSON(key) {
  try {return JSON.parse(localStorage.getItem(key)??'null');}
  catch {return null;}
}
const legacy=readJSON(legacyKey);
const profiles=legacy?.profiles?.filter?.(row=>typeof row?.id==='string'&&typeof row.name==='string')??[];
if(!profiles.some(row=>row.id===defaultProfile.id))profiles.unshift(defaultProfile);

function initial() {
  return {profiles,active:profiles.some(row=>row.id===legacy?.active)?legacy.active:defaultProfile.id,
    wordProgress:Array.isArray(legacy?.wordProgress)?legacy.wordProgress:[],
    wordActivity:Array.isArray(legacy?.wordActivity)?legacy.wordActivity:[]};
}

export function readAtlas() {
  const saved=readJSON(stateKey);
  if(!saved||!Array.isArray(saved.wordProgress)||!Array.isArray(saved.wordActivity))return initial();
  const known=new Map(profiles.map(row=>[row.id,row]));
  if(saved.profiles instanceof Array)for(const row of saved.profiles) {
    if(typeof row?.id==='string'&&typeof row.name==='string'&&!known.has(row.id))known.set(row.id,row);
  }
  return {...saved,profiles:[...known.values()],active:known.has(saved.active)?saved.active:defaultProfile.id};
}
export function updateAtlas(change) {
  const state=readAtlas();
  change(state);
  localStorage.setItem(stateKey,JSON.stringify(state));
  return state;
}
