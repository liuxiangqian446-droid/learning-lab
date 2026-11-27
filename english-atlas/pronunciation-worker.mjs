import {createEspeak,encodeWav} from './vendor/spellophone/dist/browser.js';

let engine;
function loadEngine() {
  if(!engine)engine=createEspeak({
    dataUrl:new URL('./vendor/spellophone/espeak-ng-data/',import.meta.url).href,
    languages:['en'],
    fallback:()=>import('./vendor/spellophone/dist/wasm2js.js'),
  }).catch(error=>{engine=null;throw error;});
  return engine;
}

self.addEventListener('message',async ({data})=>{
  const {id,word,accent}=data??{};
  try {
    if(typeof word!=='string'||word.length>80||!word.trim()||!['us','uk'].includes(accent))throw Error('Invalid pronunciation request');
    const espeak=await loadEngine();
    const {samples,sampleRate}=espeak.synthesize(word,{
      voice:accent==='uk'?'en-gb':'en-us',rate:145,endPause:false,
    });
    if(!samples.length)throw Error('No speech samples were produced');
    const pcm=new Int16Array(samples);
    const wav=encodeWav(pcm,sampleRate);
    self.postMessage({id,samples:pcm,sampleRate,wav},[pcm.buffer,wav.buffer]);
  } catch(error) {
    self.postMessage({id,error:error.message});
  }
});
