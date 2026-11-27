import {morphology} from './vocabulary-data.mjs';
import {nextWordMemory,nextReviewDelay,wordKey,validWordKey} from './vocabulary-model.mjs?v=3';
import {readAtlas,updateAtlas} from './atlas-store.mjs';
import {createAtlasPronunciation} from './pronunciation.mjs';
import {createStarMap,starColor} from './star-map.mjs?v=3';
import {advanceQuizRound,findQuizRound,replaceQuizRound,renderQuizMenu} from './atlas-quiz.mjs';
import {vocabularySettings,renderVocabularySettings,renderVocabularyGuide,renderVocabularyReading,renderVocabularyHistory,renderVocabularyReport} from './vocabulary-extras.mjs?v=6';

const relationLabels={
  synonym:['同义词','Synonyms'],
  near:['近义词','Near synonyms'],family:['同词族','Word family'],opposite:['反义词','Antonyms'],
  similar:['拼写相近','Look-alikes'],confusable:['容易混淆','Easily confused'],related:['语义相关','Related words'],
};
const stageLabels={
  UNFAMILIAR:['需复习','Needs review'],FAMILIAR:['开始熟悉','Familiar'],LEARNED:['已学会','Learned'],MASTERED:['已掌握','Mastered'],
};
// Adapted from WordLink RootMorphologyModule, MIT. Curated notes take precedence.
const prefixes=['counter','under','trans','inter','over','pre','dis','re','un','in','im'];
const suffixes=['ization','tion','ment','ness','able','ity','ive','ing','ly','ed','er'];
function splitAffixes(word) {
  if(!/^[a-z]+$/.test(word))return [];
  const prefix=prefixes.find(part=>word.startsWith(part)&&word.length>part.length+2);
  const suffix=suffixes.find(part=>word.endsWith(part)&&word.length>part.length+2);
  if(!prefix&&!suffix)return [];
  const root=word.slice(prefix?.length??0,word.length-(suffix?.length??0));
  if(root.length<2)return [];
  return [prefix?prefix+'-':'',root,suffix?'-'+suffix:''].filter(Boolean);
}

export function renderVocabulary(ui,snapshot,initial={}) {
  const {el,button,panel,profile,makeId,atlas}=ui;
  const {entries}=atlas;
  const prefs=vocabularySettings();
  const tr=(zh,en)=>prefs.language==='en'?en:zh;
  const books=atlas.books;
  const requested=wordKey(new URLSearchParams(window.location.search).get('word')??'');
  let selected=initial.word??(validWordKey(requested)?requested:'adapt');
  let activePane=initial.pane??'study';
  let chosenLibrary=initial.book??'';
  let quizMode='spelling';
  let selectionEnabled=false;
  const selectedWords=new Set(initial.selection);
  const life=new AbortController();
  let detailTicket=0, listPage=0, searchTicket=0;
  let records,activity;
  function setSnapshot(state) {
    snapshot=state;
    records=new Map((state.wordProgress??[]).filter(row=>row.profile===profile).map(row=>[row.word,row]));
    activity=(state.wordActivity??[]).filter(row=>row.profile===profile);
  }
  setSnapshot(snapshot);

  const module=el('section',undefined,'vocab-module');
  module.dataset.theme=prefs.theme;
  module.lang=prefs.language==='en'?'en':'zh-CN';
  module.append(el('h2',tr('英语星图','English Word Atlas')),el('p',tr(
    '查词、看词汇关系、做测验，再按计划复习。','Look up words, explore their connections and review them on schedule.'),'support'));
  const tabs=el('div',undefined,'actions vocab-tabs');tabs.setAttribute('aria-label',tr('词汇板块','Vocabulary sections'));
  const pages=[
    ['study','词汇学习','Word study'],['quiz','测验','Quiz'],['read','分级阅读','Graded reading'],
    ['history','学习历史','History'],['report','学习报告','Report'],
    ['settings','设置','Settings'],['guide','使用说明','Guide'],
  ];
  const tabButtons=new Map(pages.map(([id,zh,en])=>[id,button(tr(zh,en),()=>switchPane(id),'filter-pill')]));
  tabs.append(...tabButtons.values());module.append(tabs);
  const host=el('div');
  const audio=el('audio');audio.hidden=true;audio.preload='none';audio.dataset.vocabularyAudio='';
  module.append(host,audio);
  panel.append(module);

  const overview=el('section',undefined,'learning-card vocab-overview');
  const stats=el('p',undefined,'hint');stats.setAttribute('role','status');
  const review=button(tr('开始到期复习','Start due review'),()=>{
    const word=dueWords()[0];
    if(word)beginQuiz(word,'recall');
    else updateSummary();
  },'primary');
  const learner=el('div',undefined,'actions');
  if(snapshot.profiles.length>1) {
    const label=el('label',tr('学习档案','Learner'));label.htmlFor='vocab-profile';
    const select=el('select');select.id=label.htmlFor;
    for(const row of snapshot.profiles) {
      const option=el('option',row.name);option.value=row.id;select.append(option);
    }
    select.value=profile;
    select.addEventListener('change',()=>{closeStarMap();ui.startProfile(select.value);});
    learner.append(label,select);
  } else learner.append(el('p',tr('当前档案','Profile')+' · '+(snapshot.profiles[0]?.name??''),'hint'));
  overview.append(learner,stats,review);
  const workspace=el('div',undefined,'vocab-workspace');
  const rail=el('aside',undefined,'learning-card vocab-list');rail.setAttribute('aria-label',tr('词库','Word books'));
  rail.append(el('h3',tr('词库','Word books')));
  const search=el('input');search.type='search';search.id='word-search';search.placeholder=tr('英文前缀或词表中文释义','English prefix or Chinese in word books');
  search.setAttribute('aria-label',tr('查词','Search words'));
  const filter=el('select');filter.setAttribute('aria-label',tr('词库范围','Word book'));
  for(const [id,name] of [['',tr('全部词汇','All words')],['due',tr('到期复习','Due review')],...books.map(row=>[row.id,row.name])]) {
    const option=el('option',name);option.value=id;filter.append(option);
  }
  const list=el('div',undefined,'vocab-list-words');
  const pageControls=el('div',undefined,'actions vocab-page-controls');
  const previous=button(tr('上一页','Previous'),()=>{listPage--;renderList();});
  const nextPage=button(tr('下一页','Next'),()=>{listPage++;renderList();});
  const listCount=el('p','','hint');listCount.setAttribute('role','status');
  pageControls.append(previous,nextPage);
  const selectionActions=el('div',undefined,'actions atlas-word-selection');
  const selectMode=button(tr('勾选测验单词','Select quiz words'),()=>{
    selectionEnabled=!selectionEnabled;
    selectMode.setAttribute('aria-pressed',String(selectionEnabled));
    renderList();
  });
  selectMode.setAttribute('aria-pressed','false');
  const selectionCount=el('p','','hint');
  selectionCount.setAttribute('role','status');
  selectionActions.append(selectMode,selectionCount);
  rail.append(search,filter,selectionActions,listCount,list,pageControls);
  const detail=el('section',undefined,'learning-card vocab-detail');
  detail.setAttribute('aria-label',tr('词汇详情和测验','Word detail and quiz'));
  workspace.append(rail,detail);
  const playback=el('p','','hint');playback.setAttribute('role','status');
  const pronunciation=createAtlasPronunciation(audio,(status,word)=>{
    if(status==='loading')playback.textContent=tr('正在加载发音…','Loading pronunciation…');
    if(status==='success')playback.textContent='';
    if(status==='error')playback.replaceChildren(
      document.createTextNode(tr('发音暂时无法播放。','Pronunciation is temporarily unavailable. ')),
      externalLink(tr('打开词典听发音 ↗','Listen in the dictionary ↗'),
        'https://dictionary.cambridge.org/dictionary/english/'+encodeURIComponent(word.replaceAll(' ','-'))));
  });
  let secondButton,mapView,currentMode='word',reviewTimer;
  function closeStarMap() {mapView?.dispose();mapView=undefined;}
  function disposeModule() {
    life.abort();
    clearTimeout(reviewTimer);
    closeStarMap();
    pronunciation.dispose();
  }
  module.addEventListener('atlas:dispose-ui',disposeModule,{once:true});

  function switchPane(pane) {
    closeStarMap();
    pronunciation.stop();
    detailTicket++;
    activePane=pane;
    tabButtons.forEach((control,id)=>control.setAttribute('aria-pressed',String(id===pane)));
    if(pane==='study') {
      host.replaceChildren(overview,workspace);
      filter.value=chosenLibrary;
      refreshList();drawWord();
      return;
    }
    const section=el('section',undefined,'learning-card vocab-extra');
    host.replaceChildren(section);
    if(pane==='quiz') {
      setSnapshot(readAtlas());
      renderQuizMenu({ui,section,tr,books,entries,records,selectedWords,
      groupSize:prefs.groupSize,currentBook:chosenLibrary,resume:findQuizRound(snapshot,profile),
      begin(input){startRound(section,input);},
      discard(){
        try {
          setSnapshot(updateAtlas(state=>replaceQuizRound(state,profile,null)));
          switchPane('quiz');
        } catch {section.querySelector('.error').textContent=tr('未能放弃测验。','Could not discard the quiz.');}
      }});
    }
    if(pane==='settings')renderVocabularySettings(ui,section,prefs,tr,()=>{
      disposeModule();
      module.remove();renderVocabulary(ui,snapshot,{pane:'settings',word:selected,book:chosenLibrary,selection:selectedWords});
    });
    if(pane==='guide')renderVocabularyGuide(ui,section,tr,atlas.summary);
    if(pane==='read')renderVocabularyReading(ui,section,tr,{
      onLookup({word,data,body,open}) {
        rememberVisit(word);
        const sounds=el('div',undefined,'actions');
        sounds.append(button(tr('美式发音','US pronunciation'),()=>playAccent('us',word)),
          button(tr('英式发音','UK pronunciation'),()=>playAccent('uk',word)));
        playback.textContent='';
        body.append(sounds,playback);
        drawGraph(data.edges,word,detailTicket,data.entry?.translation,body,open);
      },
      onOpenStudy:word=>selectWord(word,true),
      onClose(){closeStarMap();pronunciation.stop();},
    });
    if(pane==='history')renderVocabularyHistory(ui,section,entries,books,activity,tr);
    if(pane==='report')renderVocabularyReport(ui,section,books,records,activity,tr,prefs.groupSize);
  }
  function dueWords(now=Date.now()) {
    return [...records.values()].filter(row=>row.nextReviewAt<=now)
      .sort((a,b)=>a.nextReviewAt-b.nextReviewAt).map(row=>row.word);
  }
  function recordActivity(next,word,kind,now,score) {
    const previous=next.wordActivity??[];
    const sameProfile=previous.filter(row=>row.profile===profile);
    const other=previous.filter(row=>row.profile!==profile);
    const record={id:makeId(),profile,word,kind,updatedAt:now,...(kind==='quiz'?{score}:{})};
    next.wordActivity=[...other,...sameProfile.slice(-1199),record];
  }
  function updateSummary() {
    const due=dueWords().length;
    const count=atlas.summary.words.toLocaleString(prefs.language==='en'?'en-US':'zh-CN');
    stats.textContent=tr(count+' 个词 · '+atlas.summary.books+' 套原版词库 · 待复习 '+due+' 个',
      count+' entries · '+atlas.summary.books+' original word books · '+due+' reviews due');
    review.disabled=due===0;
    clearTimeout(reviewTimer);
    const delay=nextReviewDelay(records.values());
    if(delay!==null&&module.isConnected)reviewTimer=setTimeout(syncReviewStatus,delay);
  }
  function syncReviewStatus() {
    if(!module.isConnected)return;
    setSnapshot(readAtlas());
    updateSummary();
    if(activePane==='study'&&currentMode==='word'&&filter.value==='due')renderList();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')syncReviewStatus();
  },{signal:life.signal});
  window.addEventListener('focus',syncReviewStatus,{signal:life.signal});

  function matchList() {
    const query=wordKey(search.value);
    const due=new Set(dueWords());
    const book=books.find(row=>row.id===filter.value);
    const rows=filter.value==='due'?[...due].map(word=>entries.get(word)??{word}):
      book?[...book.words].map(word=>entries.get(word)).filter(Boolean):[...entries.values()];
    return rows.filter(row=>(filter.value!=='due'||due.has(row.word))&&
      (!query||row.word.startsWith(query)||row.translation?.includes(query)));
  }
  function renderList() {
    const matches=matchList();
    const due=new Set(dueWords());
    const pageSize=65;
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));
    listPage=Math.max(0,Math.min(listPage,pages-1));
    list.replaceChildren();
    list.scrollTop=0;
    listCount.textContent=tr('当前 '+matches.length.toLocaleString()+' 个 · '+(listPage+1)+' / '+pages+' 页',
      matches.length.toLocaleString()+' results · page '+(listPage+1)+' / '+pages);
    previous.disabled=listPage===0;
    nextPage.disabled=listPage>=pages-1;
    pageControls.hidden=pages===1;
    if(!matches.length)list.append(el('p',tr('没有匹配的词。','No matching words.'),'hint'));
    for(const row of matches.slice(listPage*pageSize,(listPage+1)*pageSize)) {
      const control=button(row.word,()=>selectWord(row.word),'vocab-word-link');
      control.lang='en';
      if(row.word===selected)control.setAttribute('aria-current','true');
      if(due.has(row.word))control.append(el('span',tr('待复习','Due'),'vocab-tag'));
      if(!selectionEnabled){list.append(control);continue;}
      const line=el('div',undefined,'atlas-word-row');
      const check=el('input');check.type='checkbox';check.checked=selectedWords.has(row.word);
      check.setAttribute('aria-label',tr('选入 '+row.word,'Select '+row.word));
      check.addEventListener('change',()=>{
        if(check.checked&&selectedWords.size>=50){check.checked=false;return;}
        if(check.checked)selectedWords.add(row.word);else selectedWords.delete(row.word);
        writeSelectionCount();
      });
      line.append(check,control);
      list.append(line);
    }
    writeSelectionCount();
  }
  function writeSelectionCount() {
    const size=selectedWords.size;
    selectionCount.textContent=size||selectionEnabled?tr('已选 '+size+' / 50',size+' / 50 selected'):'';
  }
  function refreshList() {updateSummary();renderList();}
  function selectWord(word,focus=false) {
    pronunciation.stop();
    selected=word;
    rememberVisit(word);
    if(activePane!=='study')switchPane('study');
    else {renderList();drawWord(focus);}
  }
  function rememberVisit(word) {
    try {setSnapshot(updateAtlas(next=>recordActivity(next,word,'visit',Date.now())));}
    catch { /* Lookups continue when storage is unavailable. */ }
  }
  async function beginQuiz(word,mode) {
    const ticket=++detailTicket;
    try {
      const entry=entries.get(word)??await atlas.lookup(word);
      if(ticket!==detailTicket||activePane!=='study'||!module.isConnected)return;
      if(entry){selected=word;quizMode=mode;drawQuiz();}
    } catch {detail.append(el('p',tr('词条读取失败，请重试。','Could not load the word. Please try again.'),'error'));}
  }
  function titleFocus() {
    const title=detail.querySelector('h3');
    if(title){title.tabIndex=-1;title.focus();}
  }

  function externalLink(label,url) {
    const control=el('a',label,'secondary');
    control.href=url;control.target='_blank';control.rel='noopener noreferrer';
    return control;
  }
  function playAccent(accent,word=selected) {
    pronunciation.play(word,accent,Boolean(entries.get(word)?.localAudio));
  }
  async function drawWord(focus=false) {
    closeStarMap();
    const word=selected;
    const ticket=++detailTicket;
    currentMode='word';
    workspace.classList.remove('is-quiz');
    const title=el('h3',word);title.lang='en';
    detail.replaceChildren(title,el('p',tr('正在加载词条和关联…','Loading word and relations…'),'hint'));
    if(focus===true)titleFocus();
    let content;
    try {content=await atlas.detail(word);}
    catch {
      if(ticket===detailTicket)detail.replaceChildren(title,el('p',tr('词条加载失败，可以重试。','Word loading failed. Try again.'),'error'),button(tr('重试','Retry'),()=>drawWord()));
      return;
    }
    if(ticket!==detailTicket||activePane!=='study'||!module.isConnected)return;
    const {entry,definitions,comparisons,forms,edges}=content;
    detail.replaceChildren(title);
    if(entry?.ipa)detail.append(el('p',entry.ipa.startsWith('/')?entry.ipa:'/'+entry.ipa+'/','vocab-ipa'));
    detail.append(el('p',entry?.translation??tr('当前词暂无释义。','No definition is available.'),'vocab-translation'));
    const audioActions=el('div',undefined,'actions');
    const clipBase='https://youglish.com/pronounce/'+encodeURIComponent(word)+'/english';
    audioActions.append(button(tr('美式发音','US pronunciation'),()=>playAccent('us')),
      button(tr('英式发音','UK pronunciation'),()=>playAccent('uk')));
    if(prefs.video)audioActions.append(externalLink(tr('看语境视频 ↗','Video examples ↗'),clipBase));
    playback.textContent='';
    detail.append(audioActions,playback);
    if(prefs.scores) {
      const memory=records.get(selected);
      const date=memory?new Date(memory.nextReviewAt).toLocaleString(undefined,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
      detail.append(el('p',memory?tr(...stageLabels[memory.stage])+' · '+(memory.nextReviewAt<=Date.now()
        ?tr('可以复习了','Review due'):tr('下次复习 ','Next review ')+date):tr('尚未练习','Not practised yet'),'hint'));
    }
    if(entry?.example) {
      const example=el('div',undefined,'vocab-example');
      const english=el('p',entry.example);english.lang='en';
      example.append(english,el('p',entry.exampleZh,'hint'));detail.append(example);
    }
    if(forms.length||entry?.exchange) {
      const facts=el('details',undefined,'review');facts.append(el('summary',tr('词形变化','Word forms')));
      const translations={third_person_singular:'第三人称单数',past_tense:'过去式',past_participle:'过去分词',present_participle:'现在分词',plural:'复数',comparative:'比较级',superlative:'最高级'};
      const codeNames={p:'过去式',d:'过去分词',i:'现在分词',3:'第三人称单数',s:'复数',r:'比较级',t:'最高级'};
      const values=forms.length?forms:entry.exchange.split('/').map(value=>value.split(':',2)).filter(([kind,value])=>kind in codeNames&&value);
      for(const [kind,value] of values)facts.append(el('p',(prefs.language==='en'?kind.replaceAll('_',' '):translations[kind]??codeNames[kind]??kind)+' · '+value));
      if(values.length)detail.append(facts);
    }
    if(definitions.length) {
      const meanings=el('details',undefined,'review');
      meanings.append(el('summary',tr('详细释义与双语例句','Definitions and bilingual examples')));
      for(const [part,en,zh,example,exampleZh] of definitions) {
        const group=el('div',undefined,'atlas-definition');
        if(part)group.append(el('strong',part));
        if(en){const english=el('p',en);english.lang='en';group.append(english);}
        if(zh)group.append(el('p',zh));
        if(example){const quote=el('p',example);quote.lang='en';group.append(quote);}
        if(exampleZh)group.append(el('p',exampleZh,'hint'));
        meanings.append(group);
      }
      detail.append(meanings);
    }
    if(comparisons.some(([,note])=>note)) {
      const compare=el('details',undefined,'review');
      compare.append(el('summary',tr('易混词辨析','Confusable words')));
      for(const [target,note] of comparisons)if(note) {
        const section=el('div',undefined,'atlas-definition');
        if(validWordKey(target))section.append(button(target,()=>selectWord(target,true),'text-button'));
        section.append(el('p',note));compare.append(section);
      }
      detail.append(compare);
    }
    if(prefs.morphology) {
      const curated=Object.hasOwn(morphology,word)?morphology[word]:null;
      const guessed=curated?[]:splitAffixes(word);
      if(curated||guessed.length) {
        const blocks=el('div',undefined,'vocab-morphology');
        blocks.append(el('strong',tr('词根词缀','Word building')));
        for(const text of curated?curated.map(([part,meaning])=>part+' · '+meaning):guessed)blocks.append(el('span',text));
        if(!curated)blocks.append(el('small',tr('按拼写推测，供参考','Spelling-based estimate')));
        detail.append(blocks);
      }
    }
    const actions=el('div',undefined,'actions');
    for(const [id,zh,en] of [['meaning','词义选择','Meaning quiz'],['spelling','拼写练习','Spelling'],
      ['batch','批量拼写','Batch spelling'],['recall','主动回忆','Active recall']]) {
      if(entry)actions.append(button(tr(zh,en),()=>beginQuiz(word,id),id==='spelling'?'primary':'secondary'));
    }
    detail.append(actions,el('h4',tr('关联词汇','Related words')));
    drawGraph(edges,word,ticket,entry?.translation);
    if(focus===true)titleFocus();
    if(focus==='graph'||(!focus&&window.location.hash==='#star-map'&&word===requested)) {
      requestAnimationFrame(()=>{if(ticket===detailTicket)mapView?.focus();});
    }
  }

  function drawGraph(neighbors,word,ticket,translation,container=detail,activateWord=target=>selectWord(target,'graph')) {
    const active=new Set(neighbors.map(([type])=>type));
    const expanded=new Set();
    let extended=false;
    const toolbar=el('div',undefined,'actions vocab-graph-toolbar');
    toolbar.setAttribute('aria-label',tr('关系筛选','Relationship filters'));
    const graph=el('div',undefined,'vocab-graph');
    if(container===detail)graph.id='star-map';
    const groups=el('div',undefined,'vocab-neighbor-groups');
    const degree=el('div',undefined,'vocab-second');
    graph.append(toolbar);
    container.append(graph,groups,degree);
    function toggleGroup(kind) {
      if(expanded.has(kind))expanded.delete(kind);else expanded.add(kind);
      draw();
    }
    const seen=new Set(activity.filter(row=>row.kind==='visit').map(row=>row.word));
    mapView=createStarMap({frame:graph,word,translation,entries,records,seen,knownMissing:atlas.knownMissing,
      gloss:prefs.gloss,scores:prefs.scores,el,button,tr,onSelect:activateWord,onExpand:toggleGroup});
    const canvasView=mapView;
    const filters=[];
    for(const [type,label] of Object.entries(relationLabels)) {
      if(!active.has(type))continue;
      const control=button(tr(...label),()=>{
        if(active.has(type))active.delete(type);else active.add(type);
        draw();
      },'atlas-map-filter');
      control.style.setProperty('--atlas-filter-tone',starColor(type));
      filters.push([control,type]);toolbar.append(control);
    }
    secondButton=button(tr('二级关联','Second degree'),()=>{extended=!extended;draw();},'atlas-map-filter');
    toolbar.append(secondButton);
    function node(target) {
      const neighbor=entries.get(target);
      const control=button(target,()=>activateWord(target),'vocab-neighbor');
      control.lang='en';
      if(prefs.gloss&&neighbor?.translation)control.append(el('span',neighbor.translation.split('\n')[0].slice(0,48),'vocab-gloss'));
      const state=records.get(target);
      if(prefs.scores&&state) {
        const meter=el('progress');meter.max=10;meter.value=state.memoryStrength;
        meter.setAttribute('aria-label',tr('掌握度','Mastery')+' '+state.memoryStrength+'/10');control.append(meter);
      }
      return control;
    }
    let graphBuild=0;
    function draw() {
      const build=++graphBuild;
      for(const [control,type] of filters)control.setAttribute('aria-pressed',String(active.has(type)));
      secondButton.setAttribute('aria-pressed',String(extended));
      groups.replaceChildren();degree.replaceChildren();
      const chartGroups=[];
      for(const [type,label] of Object.entries(relationLabels)) {
        if(!active.has(type))continue;
        const rows=neighbors.filter(row=>row[0]===type).sort((a,b)=>Number(Boolean(b[2]))-Number(Boolean(a[2])));
        if(!rows.length)continue;
        chartGroups.push({kind:type,label:tr(...label),nodes:rows.map(([,target])=>target),expanded:expanded.has(type)});
        const section=el('section',undefined,'vocab-neighbors');section.dataset.relation=type;
        section.append(el('h5',tr(...label)+' · '+rows.length));
        for(const [,target,note] of rows.slice(0,expanded.has(type)?undefined:4)) {
          section.append(node(target));
          if(note)section.append(el('p',note,'hint'));
        }
        if(rows.length>4)section.append(button(expanded.has(type)?tr('收起','Show less'):tr('展开全部 '+rows.length+' 项','Show all '+rows.length),
          ()=>toggleGroup(type),'text-button'));
        groups.append(section);
      }
      canvasView.update({groups:chartGroups});
      if(extended)loadSecond(chartGroups,build);
    }
    async function loadSecond(chartGroups,build) {
      degree.append(el('h5',tr('二级关联','Second degree')),el('p',tr('正在读取邻词…','Loading links…'),'hint'));
      const paths=[...new Set(chartGroups.flatMap(group=>group.nodes.slice(0,3)))].slice(0,18);
      const direct=new Set(neighbors.map(([,target])=>target));
      const gathered=await Promise.allSettled(paths.map(path=>atlas.relationsFor(path)));
      if(ticket!==detailTicket||build!==graphBuild||!container.isConnected||!graph.isConnected)return;
      const choices=gathered.map(result=>result.status==='fulfilled'?result.value:[]);
      const second=new Map();
      for(let step=0;step<choices.length*4&&second.size<24;step++) {
        const row=choices[step%choices.length];
        const through=paths[step%choices.length];
        let candidate=row.find(([,target])=>target!==word&&!direct.has(target)&&!second.has(target));
        if(candidate)second.set(candidate[1],through);
      }
      degree.replaceChildren(el('h5',tr('二级关联','Second degree')));
      if(!second.size)degree.append(el('p',tr('当前没有二级关联。','No second-degree links.'),'hint'));
      for(const [target,through] of second) {
        const row=el('div',undefined,'vocab-second-row');
        row.append(node(target),el('small',tr('经由 ','via ')+through));degree.append(row);
      }
      canvasView.update({groups:chartGroups,indirect:[...second]});
    }
    draw();
  }

  async function startRound(target,input) {
    const error=target.querySelector('.error');
    try {
      let round=input;
      if(!input.id) {
        round={...input,id:makeId(),profile,cursor:0,correct:0,unsure:0,wrong:0,skipped:0};
        setSnapshot(updateAtlas(next=>{
          if(findQuizRound(next,profile))throw Error(tr('已有进行中的测验，请先继续。','Resume your existing quiz first.'));
          replaceQuizRound(next,profile,round);
        }));
      } else {
        const latest=findQuizRound(readAtlas(),profile);
        if(latest?.id!==input.id){switchPane('quiz');return;}
        round=latest;
      }
      await renderRound(target,round);
    } catch(err) {
      if(error?.isConnected)error.textContent=err.message;
    }
  }
  async function renderRound(target,round) {
    if(!target.isConnected||activePane!=='quiz')return;
    const title=el('h3',tr('词汇测验','Vocabulary quiz'));
    if(round.cursor>=round.words.length) {
      target.replaceChildren(title,el('p',tr('本轮测验完成','Quiz completed'),'vocab-question'),
        el('p',tr('答对 '+round.correct+' · 不确定 '+round.unsure+' · 答错 '+round.wrong+' · 跳过 '+round.skipped,
          round.correct+' correct · '+round.unsure+' unsure · '+round.wrong+' missed · '+round.skipped+' skipped')),
        button(tr('返回测验设置','Back to quiz setup'),()=>switchPane('quiz'),'primary'));
      return;
    }
    const ticket=++detailTicket;
    target.replaceChildren(title,el('p',tr('正在准备题目…','Loading the question…'),'hint'));
    const words=round.mode==='batch'?round.words:round.words.slice(round.cursor,round.cursor+1);
    try {
      const loaded=await Promise.all(words.map(word=>entries.get(word)??atlas.lookup(word)));
      if(ticket!==detailTicket||!target.isConnected||activePane!=='quiz')return;
      if(loaded.some(entry=>!entry?.translation))throw Error(tr('有词条没有可用释义。','Some words have no usable definition.'));
      drawQuiz(target,round);
    } catch(err) {
      if(ticket!==detailTicket||!target.isConnected)return;
      target.replaceChildren(title,el('p',err.message,'error'),
        button(tr('返回测验设置','Back to quiz setup'),()=>switchPane('quiz')));
    }
  }
  function saveAnswers(answers,round,skipped=false) {
    const now=Date.now();
    const nextRound=advanceQuizRound(round,answers,skipped);
    setSnapshot(updateAtlas(next=>{
      if(round) {
        const stored=findQuizRound(next,profile);
        if(stored?.id!==round.id||stored.cursor!==round.cursor) {
          throw Error(tr('这轮测验已在另一个页面更新，请回测验入口继续。','This quiz has changed in another tab. Open Quiz to resume.'));
        }
        replaceQuizRound(next,profile,nextRound);
      }
      const results=new Map((next.wordProgress??[]).filter(row=>row.profile===profile).map(row=>[row.word,row]));
      for(const [word,score] of answers) {
        results.set(word,{profile,word,...nextWordMemory(results.get(word),score,now)});
        recordActivity(next,word,'quiz',now,score);
      }
      next.wordProgress=[...(next.wordProgress??[]).filter(row=>row.profile!==profile),...results.values()];
    }));
    refreshList();
    return nextRound;
  }
  function drawQuiz(target=detail,round=null) {
    closeStarMap();
    pronunciation.stop();
    currentMode='quiz';
    if(!round)workspace.classList.add('is-quiz');
    const word=round?round.words[round.cursor]:selected;
    const entry=entries.get(word);
    const mode=round?.mode??quizMode;
    const label={meaning:tr('词义选择','Meaning quiz'),spelling:tr('拼写练习','Spelling'),
      batch:tr('批量拼写','Batch spelling'),recall:tr('主动回忆','Active recall')}[mode];
    const heading=el('h3',label);
    const back=round?button(tr('暂离测验','Leave quiz for now'),()=>switchPane('quiz')):
      button(tr('返回单词详情','Back to word detail'),()=>drawWord(true));
    target.replaceChildren(heading,back);
    if(round)target.append(el('p',tr('已完成 '+round.cursor+' / '+round.words.length+' 个单词',
      round.cursor+' / '+round.words.length+' words completed'),'hint'));
    const question=el('p',mode==='spelling'?entry.translation:entry.word,'vocab-question');
    if(mode!=='spelling')question.lang='en';
    if(mode!=='batch')target.append(question);
    const responses=el('div',undefined,'vocab-responses');
    const feedback=el('div',undefined,'vocab-feedback');feedback.setAttribute('role','status');
    target.append(responses,feedback);
    let answered=false;
    function record(answers) {
      if(answered)return;
      try {
        const nextRound=saveAnswers(answers,round);
        answered=true;
        responses.querySelectorAll('button,input').forEach(control=>{control.disabled=true;});
        const results=el('ul',undefined,'tool-list');
        for(const [word,score] of answers) {
          const prefix=[tr('已加入复习','Scheduled for review'),tr('已记为不太确定','Marked as unsure'),tr('答对了','Correct')][score];
          results.append(el('li',prefix+' · '+word+' · '+entries.get(word).translation));
        }
        feedback.replaceChildren(results);
        if(nextRound) {
          const done=nextRound.cursor>=nextRound.words.length;
          const advance=button(done?tr('查看本轮结果','See quiz results'):tr('下一个单词','Next word'),
            ()=>renderRound(target,nextRound),'primary');
          feedback.append(advance);advance.focus();
        } else {
          const next=dueWords().find(word=>!answers.some(([attempt])=>attempt===word));
          if(next)feedback.append(button(tr('练下一个到期词','Practise the next due word'),()=>beginQuiz(next,'recall'),'primary'));
        }
      } catch(error) {feedback.textContent=tr('记录未保存。','Record not saved. ')+error.message;}
    }
    if(mode==='meaning') {
      const choices=[...new Set([...entries.values()].map(row=>row.translation))].filter(text=>text!==entry.translation);
      for(let i=choices.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [choices[i],choices[j]]=[choices[j],choices[i]];
      }
      const answers=choices.slice(0,3);
      answers.splice(Math.floor(Math.random()*(answers.length+1)),0,entry.translation);
      for(const text of answers)responses.append(button(text,()=>record([[word,text===entry.translation?2:0]])));
    } else if(mode==='spelling'||mode==='batch') {
      const form=el('form',undefined,'vocab-spelling-form');
      const words=mode==='spelling'?[word]:round?.words??[word,...matchList().filter(row=>row.translation).map(row=>row.word).filter(other=>other!==word)].slice(0,6);
      const inputs=words.map(item=>{
        const field=el('label',entries.get(item).translation);
        const input=el('input');input.required=true;input.lang='en';input.autocomplete='off';input.spellcheck=false;input.autocapitalize='none';
        if(mode==='spelling')input.setAttribute('aria-label',tr('拼写答案','Spelling answer'));
        field.append(input);form.append(field);return input;
      });
      const submit=el('button',tr('检查拼写','Check spelling'),'primary');submit.type='submit';form.append(submit);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(inputs.some(input=>!input.value.trim())){feedback.textContent=tr('请填写每个单词。','Enter all spellings.');return;}
        record(words.map((item,index)=>[item,wordKey(inputs[index].value)===item?2:0]));
      });
      responses.append(form);
    } else {
      responses.append(button(tr('查看释义','Reveal meaning'),()=>{
        responses.replaceChildren(el('p',entry.translation,'vocab-translation'),
          button(tr('想起来了','I remembered'),()=>record([[word,2]]),'primary'),
          button(tr('不太确定','Unsure'),()=>record([[word,1]])),
          button(tr('忘了','Forgot'),()=>record([[word,0]])));
        responses.querySelector('button')?.focus();
      }));
    }
    if(round&&mode!=='batch')responses.append(button(tr('跳过这个词','Skip this word'),()=>{
      if(answered)return;
      try {renderRound(target,saveAnswers([],round,true));}
      catch(error) {feedback.textContent=error.message;}
    }));
    heading.tabIndex=-1;heading.focus();
  }

  let searchTimer;
  search.addEventListener('input',()=>{
    clearTimeout(searchTimer);
    const ticket=++searchTicket;
    const query=search.value;
    listPage=0;refreshList();
    searchTimer=setTimeout(async ()=>{
      if(ticket!==searchTicket||activePane!=='study'||!module.isConnected||filter.value)return;
      try {await atlas.search(query);if(ticket===searchTicket&&module.isConnected)refreshList();}
      catch {if(ticket===searchTicket)listCount.textContent=tr('词典搜索暂时不可用。','Dictionary search is temporarily unavailable.');}
    },120);
  });
  filter.addEventListener('change',async()=>{
    chosenLibrary=filter.value;listPage=0;refreshList();
    if(!chosenLibrary) {
      await atlas.search(search.value).catch(()=>{});
      if(module.isConnected&&activePane==='study')refreshList();
    }
  });
  module.addEventListener('keydown',event=>{
    if(!prefs.hotkeys||activePane!=='study'||currentMode!=='word'||event.ctrlKey||event.metaKey||event.altKey||
      event.target.closest('input,textarea,select,[contenteditable]'))return;
    const key=event.key.toLowerCase();
    const {graph,us,uk}=prefs.shortcuts;
    if(key!==graph&&key!==us&&key!==uk)return;
    event.preventDefault();
    if(key===graph)secondButton?.click();
    if(key===us)playAccent('us');
    if(key===uk)playAccent('uk');
  });
  switchPane(activePane);
}
