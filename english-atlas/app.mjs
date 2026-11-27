import {loadAtlasData} from './atlas-data.mjs?v=2';
import {readAtlas,updateAtlas} from './atlas-store.mjs';
import {renderVocabulary} from './vocabulary-ui.mjs?v=8';

const panel=document.querySelector('#atlas');
const makeId=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36);
function el(tag,text,className) {
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(className)node.className=className;
  return node;
}
function button(text,callback,className='secondary') {
  const control=el('button',text,className);
  control.type='button';
  control.addEventListener('click',callback);
  return control;
}

try {
  const atlas=await loadAtlasData();
  function draw() {
    panel.querySelector('.vocab-module')?.dispatchEvent(new Event('atlas:dispose-ui'));
    panel.replaceChildren();
    const state=readAtlas();
    renderVocabulary({el,button,panel,makeId,atlas,profile:state.active,startProfile(id){
      updateAtlas(next=>{next.active=id;});draw();
    }},state);
  }
  draw();
} catch(error) {
  panel.replaceChildren(el('p','英语星图未能加载。'+error.message,'error'));
}
