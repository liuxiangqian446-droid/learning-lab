// The online audio order follows WordLink's WordDetail component. The worker
// supplies both English accents when those dictionary recordings are unavailable.
export function dictionaryAudioURLs(word,accent) {
  const text=encodeURIComponent(word.trim());
  const oxford=encodeURIComponent(word.trim().toLowerCase());
  const locale=accent==='uk'?'gb':'us';
  return [
    {source:'youdao',url:'https://dict.youdao.com/dictvoice?audio='+text+'&type='+(accent==='uk'?1:2)},
    {source:'oxford',url:'https://ssl.gstatic.com/dictionary/static/sounds/oxford/'+oxford+'--_'+locale+'_1.mp3'},
  ];
}

const pending=new Map();
const cache=new Map();
let worker,nextId=0;
function getWorker() {
  if(worker)return worker;
  const created=new Worker(new URL('./pronunciation-worker.mjs',import.meta.url),{type:'module'});
  created.addEventListener('message',({data})=>{
    const request=pending.get(data.id);
    if(!request)return;
    if(data.error)request.finish(null,Error(data.error));
    else request.finish(data);
  });
  created.addEventListener('error',()=>{
    for(const request of pending.values())request.finish(null,Error('Speech engine could not start'));
    created.terminate();
    if(worker===created)worker=undefined;
  });
  worker=created;
  return worker;
}

function synthesize(word,accent,signal) {
  const cacheKey=accent+' '+word;
  if(cache.has(cacheKey))return Promise.resolve(cache.get(cacheKey));
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException('Playback cancelled','AbortError'));return;}
    const id=++nextId;
    const onAbort=()=>finish(null,new DOMException('Playback cancelled','AbortError'));
    const timer=setTimeout(()=>finish(null,Error('Speech engine timed out')),9000);
    function finish(data,error) {
      clearTimeout(timer);
      signal.removeEventListener('abort',onAbort);
      pending.delete(id);
      if(error){reject(error);return;}
      cache.set(cacheKey,data);
      if(cache.size>24)cache.delete(cache.keys().next().value);
      resolve(data);
    }
    signal.addEventListener('abort',onAbort,{once:true});
    pending.set(id,{finish});
    try {getWorker().postMessage({id,word,accent});}
    catch(error) {finish(null,error);}
  });
}

export function createAtlasPronunciation(audio,report) {
  let request,context,activeBuffer,objectURL,activeVoice;
  function clearMedia() {
    audio.pause();
    if(audio.hasAttribute('src')){
      audio.removeAttribute('src');
      audio.load();
    }
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=undefined;}
  }
  function stop() {
    request?.abort();
    request=undefined;
    clearMedia();
    if(activeBuffer){try{activeBuffer.stop();}catch{}activeBuffer=undefined;}
    if(activeVoice){window.speechSynthesis?.cancel();activeVoice=undefined;}
    delete audio.dataset.pronunciationSource;
  }
  function dispose() {
    stop();
    context?.close().catch(()=>{});
    context=undefined;
  }
  audio.addEventListener('atlas:stop-pronunciation',dispose);
  audio.addEventListener('ended',()=>{
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=undefined;}
  });
  function tryMedia(url,signal,timeout) {
    return new Promise(resolve=>{
      if(signal.aborted||!audio.isConnected){resolve(false);return;}
      let settled=false;
      const onError=()=>finish(false);
      const onPlaying=()=>finish(true);
      const timer=setTimeout(onError,timeout);
      function finish(success) {
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        signal.removeEventListener('abort',onError);
        audio.removeEventListener('error',onError);
        audio.removeEventListener('playing',onPlaying);
        if(!success&&audio.src===url)clearMedia();
        resolve(success);
      }
      signal.addEventListener('abort',onError,{once:true});
      audio.addEventListener('error',onError,{once:true});
      audio.addEventListener('playing',onPlaying,{once:true});
      audio.src=url;
      try {Promise.resolve(audio.play()).then(onPlaying,onError);}
      catch {onError();}
    });
  }
  function unlockContext() {
    try {
      const Constructor=window.AudioContext??window.webkitAudioContext;
      if(!Constructor)return;
      context??=new Constructor();
      context.resume().catch(()=>{});
    } catch {}
  }
  function playPCM({samples,sampleRate}) {
    if(context?.state!=='running')return false;
    const buffer=context.createBuffer(1,samples.length,sampleRate);
    const channel=buffer.getChannelData(0);
    for(let index=0;index<samples.length;index++)channel[index]=samples[index]/32768;
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.connect(context.destination);
    source.onended=()=>{
      source.disconnect();
      if(activeBuffer===source)activeBuffer=undefined;
    };
    source.start();
    activeBuffer=source;
    return true;
  }
  function trySystemVoice(word,accent) {
    const synth=window.speechSynthesis;
    const locale=accent==='uk'?'en-GB':'en-US';
    const voice=synth?.getVoices().find(row=>row.localService&&row.lang.replace('_','-').toLowerCase()===locale.toLowerCase());
    if(!voice||typeof SpeechSynthesisUtterance!=='function')return false;
    const speech=new SpeechSynthesisUtterance(word);
    speech.voice=voice;speech.lang=locale;
    speech.onend=()=>{if(activeVoice===speech)activeVoice=undefined;};
    speech.onerror=()=>{
      if(activeVoice!==speech)return;
      activeVoice=undefined;
      report('error',word,accent);
    };
    activeVoice=speech;synth.speak(speech);
    return true;
  }
  async function play(word,accent,hasLocalRecording) {
    stop();
    if(!audio.isConnected)return;
    unlockContext();
    request=new AbortController();
    const signal=request.signal;
    const current=()=>!signal.aborted&&audio.isConnected;
    function complete(source) {
      if(!current())return;
      audio.dataset.pronunciationSource=source;
      report('success',word,accent);
    }
    report('loading',word,accent);
    if(hasLocalRecording) {
      const url=new URL('./audio/vocabulary/'+accent+'/'+encodeURIComponent(word.replaceAll(' ','-'))+'.mp3',import.meta.url).href;
      if(await tryMedia(url,signal,1200)){complete('recording');return;}
    }
    if(navigator.onLine) {
      for(const {source,url} of dictionaryAudioURLs(word,accent)) {
        if(!current())return;
        if(await tryMedia(url,signal,900)){complete(source);return;}
      }
    }
    if(!current())return;
    try {
      const pcm=await synthesize(word,accent,signal);
      if(!current())return;
      if(playPCM(pcm)){complete('atlas-synthesis');return;}
      objectURL=URL.createObjectURL(new Blob([pcm.wav],{type:'audio/wav'}));
      if(await tryMedia(objectURL,signal,1500)){complete('atlas-synthesis');return;}
    } catch(error) {
      if(error.name==='AbortError')return;
    }
    if(!current())return;
    if(trySystemVoice(word,accent))complete('system');
    else report('error',word,accent);
  }
  return {play,stop,dispose};
}
