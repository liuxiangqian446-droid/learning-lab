import { getIndex, getQuestionBank, graphSubject, subjects, normalizeChapter } from './curriculum-model.mjs?v=9';
import { englishLessons } from './english-lessons.mjs?v=2';
import { starterEntries } from './vocabulary-data.mjs?v=2';
import { concepts } from './math-tools.mjs';
import { preferredEdition, getEdition, inEdition, projectTopic } from './catalog-editions.mjs?v=6';
import { activeStudyProfile } from './study-store.mjs?v=10';

const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const panels=[
  ['英语星图','单词 词链 英语词典','./english-atlas/'],
  ['雅思星空','图鉴 听写 IELTS','./ielts-sky/'],
  ['活页课本','实验 互动教材','./livebook/'],
  ['山河人间','历史长卷 古诗词 艺术','./livebook/scroll/'],
  ['四科教材目录','语文 历史 音乐 美术','./livebook/scroll/progress.html?directory=1'],
];
const read=async url=>{
  const response=await fetch(new URL(url,import.meta.url));
  if(!response.ok)throw Error(url);
  return response.json();
};

export async function globalSearch(ui,state){
  const {el,button,panel,views,openTopic,switchView}=ui;
  const box=el('input');
  box.type='search';box.placeholder='搜知识点、题目、英语单词、课件或功能';
  box.setAttribute('aria-label','搜索全站');
  const filters=el('div',undefined,'actions');
  const summary=el('p','','hint');summary.setAttribute('role','status');
  const results=el('div',undefined,'search-hits');
  const more=button('显示更多',()=>{limit+=24;draw();});
  more.hidden=true;
  panel.append(el('h2','全站搜索'),box,filters,summary,results,more);
  const groups=['全部','功能','知识点','题目','英语每日一句','词汇','活页课本'];
  const rows=[];
  let filter='全部',limit=24,loading=false,loaded=false,timer;
  let dictionary;
  const checkedWords=new Set();
  async function findWord(word){
    if(!dictionary||!/^[a-z][a-z '-]+$/.test(word)||checkedWords.has(word))return;
    checkedWords.add(word);
    try{
      const entry=await dictionary.lookup(word);
      if(entry){
        add('词汇',word,'英语星图 · '+entry.translation,'./english-atlas/?word='+encodeURIComponent(word));
        if(panel.isConnected&&box.value.trim().toLowerCase()===word)draw();
      }
    }catch{checkedWords.delete(word);}
  }
  const failed=[];
  function add(group,title,detail,action){
    rows.push({group,title,detail,action,name:normalize(title),info:normalize(detail)});
  }
  for(const [key,name] of Object.entries(views)){
    if(key!=='search')add('功能',name,key==='slider'?'一次函数 二次函数 参数 图像':key==='finals'?'七天补漏 期末复习':key==='asn'?'数学概念判断 快测':'',()=>switchView(key));
  }
  for(const row of panels)add('功能',...row);
  for(const group of groups){
    filters.append(button(group,()=>{filter=group;limit=24;draw();},'filter-pill'));
  }
  const db=await getIndex();
  const child=activeStudyProfile(state);
  const editions=new Map();
  await Promise.all(Object.keys(subjects).map(async subject=>{
    const id=preferredEdition(child,subject);
    if(id)editions.set(subject,await getEdition(subject,id));
  }));
  function topicLink(topic,target){
    const edition=editions.get(graphSubject(topic));
    return ()=>openTopic(topic,inEdition(topic,edition)?edition?.id:'',target);
  }
  for(const t of db.topics){
    if(t.external)continue;
    const subject=graphSubject(t),projected=projectTopic(t,editions.get(subject));
    add('知识点',t.name,subjects[subject]+' · '+normalizeChapter(projected)+' · '+t.id,topicLink(projected,'graph'));
  }
  for(const q of concepts)add('题目',q.prompt,'概念快测 · '+db.byId.get(q.id).name,topicLink(db.byId.get(q.id),'diagnose'));
  for(const lesson of englishLessons)add('英语每日一句',lesson.sentence,'第 '+lesson.day+' 课 · '+lesson.translation,()=>ui.openEnglish(lesson.day));
  for(const [word,zh] of starterEntries)add('词汇',word,'课堂词汇图谱 · '+zh,()=>ui.openWord(word));
  async function loadMore(){
    if(loading||loaded)return;
    loading=true;
    const sources=[
      ['活页课本',async()=>{
        for(const [book,title,section,id,lesson] of await read('./lesson-search.json')){
          add('活页课本',title,book+' · '+section,'./livebook/?book='+encodeURIComponent(id)+'#live='+encodeURIComponent(lesson));
        }
      }],
      ['英语星图',async()=>{
        const {loadAtlasData}=await import('./english-atlas/atlas-data.mjs?v=2');
        dictionary=await loadAtlasData();
        for(const [word,entry] of dictionary.entries){
          checkedWords.add(word);
          add('词汇',word,'英语星图 · '+entry.translation,'./english-atlas/?word='+encodeURIComponent(word));
        }
      }],
      ['雅思星空',async()=>{
        const data=await read('./ielts-sky/atlas/index.json');
        for(const [id,word,meaning] of data.words)add('词汇',word,'雅思星空 · '+meaning,'./ielts-sky/#/w/'+encodeURIComponent(id));
      }],
      ...Object.entries(subjects).map(([subject,name])=>[name,async()=>{
        for(const q of await getQuestionBank(subject)){
          const t=db.byId.get(q.topicId);
          if(t&&!t.external)add('题目',q.prompt,name+' · '+t.name+' · '+q.id,()=>showQuestion(q,t));
        }
      }]),
    ];
    await Promise.all(sources.map(async ([name,load])=>{try{await load();}catch{failed.push(name);}}));
    loading=false;loaded=true;
    if(panel.isConnected)draw();
  }
  function showQuestion(q,t){
    const dialog=el('dialog',undefined,'topic-dialog');
    dialog.append(el('h2',t.name),el('p',q.prompt,'question-prompt'));
    const image=ui.figureImage(q.figure,'题目附图');
    if(image)dialog.append(image);
    for(const option of q.choices??[]){
      const img=ui.figureImage(option.figure,'选项图');
      dialog.append(el('p',option.key+' '+(q.hideChoiceText&&img?'':option.text)));
      if(img)dialog.append(img);
    }
    const detail=el('details');detail.append(el('summary','查看答案和解析'),el('p',String(q.answer)),el('p',q.explanation));
    dialog.append(detail,button('诊断这个知识点',()=>{dialog.close();topicLink(t,'diagnose')();},'primary'),button('关闭',()=>dialog.close()));
    dialog.onclose=()=>dialog.remove();panel.append(dialog);dialog.showModal();
  }
  function draw(){
    const value=normalize(box.value);
    if(value||!['全部','功能'].includes(filter))loadMore();
    if(filter==='全部'||filter==='词汇')findWord(box.value.trim().toLowerCase());
    for(const item of filters.children)item.setAttribute('aria-pressed',String(item.textContent===filter));
    const matches=rows.filter(r=>(filter==='全部'||r.group===filter)&&
      (value?r.name.includes(value)||r.info.includes(value):filter!=='全部'||r.group==='功能'));
    if(value){
      // Give lessons and key concepts precedence over incidental mentions in question prompts.
      const score=r=>{
        if(r.name===value)return 0;
        if(r.group==='题目')return r.name.includes(value)?4:5;
        if(r.name.startsWith(value))return 1;
        return r.name.includes(value)?2:3;
      };
      matches.sort((a,b)=>score(a)-score(b)||groups.indexOf(a.group)-groups.indexOf(b.group));
    }
    summary.textContent=(loading?'正在检索本地课程…':matches.length?'找到 '+matches.length+' 项':'没有匹配结果，试试更短的词。')+
      (failed.length?' 以下内容暂时不可用：'+failed.join('、'):'');
    results.replaceChildren();
    for(const r of matches.slice(0,limit)){
      const item=typeof r.action==='string'?el('a',undefined,'search-row'):button('',r.action,'search-row');
      if(item.tagName==='A')item.href=r.action;
      item.append(el('small',r.group),el('strong',r.title),el('span',r.detail));
      results.append(item);
    }
    more.hidden=matches.length<=limit;
  }
  box.oninput=()=>{clearTimeout(timer);limit=24;timer=setTimeout(draw,120);};
  box.onkeydown=e=>{if(e.key==='Enter'){clearTimeout(timer);draw();results.firstElementChild?.focus();}};
  draw();
  if(panel.isConnected)box.focus({preventScroll:true});
}
