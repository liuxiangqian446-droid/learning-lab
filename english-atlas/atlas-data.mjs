import {starterEntries,pronunciation,exampleSentences,classroomBooks,wordRelations} from './vocabulary-data.mjs';
import {wordKey,validWordKey} from './vocabulary-model.mjs';

function encodeGroup(word) {
  return word.replace(/[^a-z]/g,'').slice(0,2).padEnd(2,'_');
}
const fetchJSON=async path=>{
  const response=await fetch(new URL(path,import.meta.url));
  if(!response.ok)throw Error('词库文件读取失败。');
  return response.json();
};

export async function loadAtlasData() {
  const [catalog,unlisted]=await Promise.all([
    fetchJSON('./data/catalogue.json'),
    fetchJSON('./data/relation-coverage.json').catch(()=>[]),
  ]);
  const knownMissing=new Set(unlisted);
  const entries=new Map();
  for(const [word,[translation,ipa]] of Object.entries(catalog.words))entries.set(word,{word,translation,ipa});
  const classroomWordIds=new Set(starterEntries.map(entry=>entry[0]));
  for(const [word,translation,sentence,translationZh] of starterEntries) {
    const pair=sentence?[sentence,translationZh]:exampleSentences[word.replaceAll(' ','_')]??[];
    entries.set(word,{word,translation,ipa:pronunciation[word],example:pair[0],exampleZh:pair[1],localAudio:true});
  }
  const books=[
    ...classroomBooks.map(book=>({...book,words:book.words.split(' ').map(id=>id.replaceAll('_',' '))})),
    ...catalog.books,
  ].map(book=>({...book,words:new Set(book.words)}));

  const parts=new Map();
  const known=Object.fromEntries(Object.entries(catalog.summary.buckets).map(([kind,groups])=>[kind,new Set(groups)]));
  function part(kind,bucket) {
    if(!known[kind].has(bucket))return Promise.resolve({});
    const cacheKey=kind+'/'+bucket;
    if(!parts.has(cacheKey)) {
      parts.set(cacheKey,fetchJSON('./data/'+cacheKey+'.json').catch(error=>{parts.delete(cacheKey);throw error;}));
    }
    return parts.get(cacheKey);
  }
  function addEntry(word,data) {
    const previous=entries.get(word);
    if(!data)return previous;
    const entry={word,translation:previous?.localAudio?previous.translation:data[0],ipa:data[1]||previous?.ipa,
      exchange:data[2],example:previous?.example,exampleZh:previous?.exampleZh,localAudio:previous?.localAudio};
    entries.set(word,entry);
    return entry;
  }
  async function lookup(word) {
    if(!validWordKey(word))return undefined;
    const rows=await part('dictionary',encodeGroup(word));
    return addEntry(word,Object.hasOwn(rows,word)?rows[word]:undefined);
  }
  async function relationsFor(word) {
    const relations=await part('relations',encodeGroup(word));
    const manual=wordRelations.flatMap(([type,left,right,note])=>
      left===word?[[type,right,note]]:right===word?[[type,left,note]]:[]);
    const source=(Object.hasOwn(relations,word)?relations[word]:[]).map(([type,target])=>[type,target]);
    return [...new Map([...source,...manual].map(link=>[link[0]+' '+link[1],link])).values()];
  }
  async function detail(word) {
    const bucket=encodeGroup(word);
    const [entry,extra,edges]=await Promise.all([lookup(word),part('details',bucket),relationsFor(word)]);
    const [definitions=[],comparisons=[],forms=[]]=Object.hasOwn(extra,word)?extra[word]:[];
    return {entry,edges,definitions,comparisons,forms};
  }
  async function search(query) {
    const term=wordKey(query);
    if(!/^[a-z][a-z '-]+$/.test(term))return;
    const rows=await part('dictionary',encodeGroup(term));
    for(const [word,data] of Object.entries(rows))if(word.startsWith(term))addEntry(word,data);
  }
  return {entries,books,lookup,detail,relationsFor,search,summary:catalog.summary,classroomWordIds,knownMissing};
}
