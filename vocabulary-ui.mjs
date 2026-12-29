import {starterEntries,wordRelations,classroomBooks,pronunciation,morphology,exampleSentences} from './vocabulary-data.mjs?v=2';
import {englishLessons} from './english-lessons.mjs';
import {nextWordMemory,wordKey} from './vocabulary-model.mjs?v=2';
import {updateStudy} from './study-store.mjs?v=10';
import {vocabularySettings,renderVocabularySettings,renderVocabularyGuide,renderVocabularyReading,renderVocabularyHistory,renderVocabularyReport} from './vocabulary-extras.mjs?v=2';

const lessonExamples=new Map();
for(const lesson of englishLessons)for(const {en} of lesson.words) {
  if(!lessonExamples.has(wordKey(en)))lessonExamples.set(wordKey(en),[lesson.sentence,lesson.translation]);
}
const entries=new Map(starterEntries.map(([word,translation,example,exampleZh])=>{
  const pair=example?[example,exampleZh]:exampleSentences[word.replaceAll(' ','_')]??lessonExamples.get(word)??[];
  return [word,{word,translation,example:pair[0],exampleZh:pair[1]}];
}));
const relationLabels={
  near:['近义词','Near synonyms'],family:['同词族','Word family'],opposite:['反义词','Antonyms'],
  similar:['拼写相近','Look-alikes'],confusable:['容易混淆','Easily confused'],related:['语义相关','Related words'],
};
const stageLabels={
  UNFAMILIAR:['需复习','Needs review'],FAMILIAR:['开始熟悉','Familiar'],LEARNED:['已学会','Learned'],MASTERED:['已掌握','Mastered'],
};
const bookNames=['Feelings and routines','Family and home','School and activities','Food and weather','Word distinctions'];
const byBook=classroomBooks.map(book=>({...book,words:new Set(book.words.split(' ').map(word=>word.replaceAll('_',' ')).filter(word=>entries.has(word)))}));

export function renderVocabulary(ui,snapshot,initial={}) {
  const {el,button,panel,profile,makeId}=ui;
  const prefs=vocabularySettings();
  const tr=(zh,en)=>prefs.language==='en'?en:zh;
  const books=byBook.map((book,index)=>({...book,name:tr(book.name,bookNames[index])}));
  const requested=new URLSearchParams(window.location.search).get('word')??'';
  let selected=initial.word??(entries.has(wordKey(requested))?wordKey(requested):'happy');
  let activePane=initial.pane??'study';
  let chosenLibrary='';
  let quizMode='spelling';
  let records,activity;
  function setSnapshot(state) {
    snapshot=state;
    records=new Map((state.wordProgress??[]).filter(row=>row.profile===profile&&entries.has(row.word)).map(row=>[row.word,row]));
    activity=(state.wordActivity??[]).filter(row=>row.profile===profile&&entries.has(row.word));
  }
  setSnapshot(snapshot);

  const module=el('section',undefined,'vocab-module');
  module.dataset.theme=prefs.theme;
  module.lang=prefs.language==='en'?'en':'zh-CN';
  module.append(el('h2',tr('课堂词汇图谱','Classroom vocabulary')),el('p',tr(
    '查词、看词汇关系、做测验，再按计划复习。','Look up words, explore their connections and review them on schedule.'),'support'));
  const tabs=el('div',undefined,'actions vocab-tabs');tabs.setAttribute('aria-label',tr('词汇板块','Vocabulary sections'));
  const pages=[
    ['study','词汇学习','Word study'],['read','分级阅读','Graded reading'],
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
    if(word){selected=word;quizMode='recall';drawQuiz();}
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
    select.addEventListener('change',()=>ui.startProfile(select.value));
    learner.append(label,select);
  } else learner.append(el('p',tr('当前档案','Profile')+' · '+(snapshot.profiles[0]?.name??''),'hint'));
  overview.append(learner,stats,review);
  const workspace=el('div',undefined,'vocab-workspace');
  const rail=el('aside',undefined,'learning-card vocab-list');rail.setAttribute('aria-label',tr('词库','Word books'));
  rail.append(el('h3',tr('词库','Word books')));
  const search=el('input');search.type='search';search.id='word-search';search.placeholder=tr('英语或中文释义','English or Chinese meaning');
  search.setAttribute('aria-label',tr('查词','Search words'));
  const filter=el('select');filter.setAttribute('aria-label',tr('词库范围','Word book'));
  for(const [id,name] of [['',tr('全部词汇','All words')],['due',tr('到期复习','Due review')],...books.map(row=>[row.id,row.name])]) {
    const option=el('option',name);option.value=id;filter.append(option);
  }
  const list=el('div',undefined,'vocab-list-words');
  rail.append(search,filter,list);
  const detail=el('section',undefined,'learning-card vocab-detail');
  detail.setAttribute('aria-label',tr('词汇详情和测验','Word detail and quiz'));
  workspace.append(rail,detail);
  const playback=el('p','','hint');playback.setAttribute('role','status');
  let secondButton, currentMode='word';

  function switchPane(pane) {
    audio.pause();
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
    if(pane==='settings')renderVocabularySettings(ui,section,prefs,tr,()=>{
      module.remove();renderVocabulary(ui,snapshot,{pane:'settings',word:selected});
    });
    if(pane==='guide')renderVocabularyGuide(ui,section,tr,entries.size);
    if(pane==='read')renderVocabularyReading(ui,section,entries,tr,word=>{
      selectWord(word);
      titleFocus();
    });
    if(pane==='history')renderVocabularyHistory(ui,section,entries,books,activity,tr);
    if(pane==='report')renderVocabularyReport(ui,section,records,activity,tr);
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
    stats.textContent=tr(entries.size+' 个词 · 已练 '+records.size+' 个 · 到期 '+due+' 个',
      entries.size+' words · '+records.size+' practised · '+due+' due');
    review.disabled=due===0;
  }
  function matchList() {
    const query=wordKey(search.value);
    const due=new Set(dueWords());
    const book=books.find(row=>row.id===filter.value);
    return [...entries.values()].filter(row=>(filter.value!=='due'||due.has(row.word))&&
      (!book||book.words.has(row.word))&&(row.word.includes(query)||row.translation.includes(query)));
  }
  function renderList() {
    const matches=matchList();
    const due=new Set(dueWords());
    list.replaceChildren();
    if(!matches.length)list.append(el('p',tr('没有匹配的词。','No matching words.'),'hint'));
    for(const row of matches) {
      const control=button(row.word,()=>selectWord(row.word),'vocab-word-link');
      control.lang='en';
      if(row.word===selected)control.setAttribute('aria-current','true');
      if(due.has(row.word))control.append(el('span',tr('待复习','Due'),'vocab-tag'));
      list.append(control);
    }
  }
  function refreshList() {updateSummary();renderList();}
  function selectWord(word) {
    audio.pause();
    selected=word;
    try {
      setSnapshot(updateStudy(next=>recordActivity(next,word,'visit',Date.now())));
    } catch { /* Lookups continue when storage is unavailable. */ }
    if(activePane!=='study')switchPane('study');
    else {renderList();drawWord();}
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
  function playAccent(accent) {
    audio.src=new URL('./audio/vocabulary/'+accent+'/'+encodeURIComponent(selected.replaceAll(' ','-'))+'.mp3',import.meta.url).href;
    playback.textContent='';
    audio.play().catch(error=>{
      if(error.name!=='AbortError')playback.textContent=tr('音频暂时无法播放。','Audio is temporarily unavailable.');
    });
  }
  function drawWord() {
    currentMode='word';
    workspace.classList.remove('is-quiz');
    const entry=entries.get(selected);
    const title=el('h3',entry.word);title.lang='en';
    detail.replaceChildren(title,el('p','/'+pronunciation[entry.word]+'/','vocab-ipa'),el('p',entry.translation,'vocab-translation'));
    const audioActions=el('div',undefined,'actions');
    const clipBase='https://youglish.com/pronounce/'+encodeURIComponent(entry.word)+'/english';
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
    if(entry.example) {
      const example=el('div',undefined,'vocab-example');
      const english=el('p',entry.example);english.lang='en';
      example.append(english,el('p',entry.exampleZh,'hint'));detail.append(example);
    }
    if(prefs.morphology&&morphology[selected]) {
      const blocks=el('div',undefined,'vocab-morphology');
      const heading=el('strong',tr('词根词缀','Word building'));
      blocks.append(heading);
      for(const [part,meaning] of morphology[selected])blocks.append(el('span',part+' · '+meaning));
      detail.append(blocks);
    }
    const actions=el('div',undefined,'actions');
    for(const [id,zh,en] of [['meaning','词义选择','Meaning quiz'],['spelling','拼写练习','Spelling'],
      ['batch','批量拼写','Batch spelling'],['recall','主动回忆','Active recall']]) {
      actions.append(button(tr(zh,en),()=>{quizMode=id;drawQuiz();},id==='spelling'?'primary':'secondary'));
    }
    detail.append(actions,el('h4',tr('关联词汇','Related words')));
    drawGraph();
  }

  function drawGraph() {
    const neighbors=wordRelations.filter(([,left,right])=>left===selected||right===selected);
    const active=new Set(neighbors.map(([type])=>type));
    const expanded=new Set();
    let extended=false,zoom=1;
    const toolbar=el('div',undefined,'actions vocab-graph-toolbar');
    const graph=el('div',undefined,'vocab-graph');
    const center=el('strong',selected,'vocab-center');center.lang='en';
    const groups=el('div',undefined,'vocab-neighbor-groups');
    const degree=el('div',undefined,'vocab-second');
    const zoomLabel=el('span','100%','hint');
    const filters=[];
    graph.append(center,groups,degree);
    for(const type of active) {
      const control=button(tr(...relationLabels[type]),()=>{
        if(active.has(type))active.delete(type);else active.add(type);
        draw();
      },'filter-pill');
      filters.push([control,type]);toolbar.append(control);
    }
    secondButton=button(tr('二级关联','Second degree'),()=>{extended=!extended;draw();});
    function adjust(amount) {
      zoom=Math.max(.8,Math.min(1.6,zoom+amount));
      graph.style.setProperty('--word-zoom',String(zoom));
      zoomLabel.textContent=Math.round(zoom*100)+'%';
    }
    toolbar.append(secondButton,button('−',()=>adjust(-.2)),zoomLabel,button('+',()=>adjust(.2)));
    toolbar.children[toolbar.children.length-3].setAttribute('aria-label',tr('缩小图谱','Zoom out'));
    toolbar.lastElementChild.setAttribute('aria-label',tr('放大图谱','Zoom in'));
    detail.append(toolbar,graph);
    function node(word) {
      const neighbor=entries.get(word);
      const control=button(word,()=>{selectWord(word);titleFocus();},'vocab-neighbor');
      control.lang='en';
      if(prefs.gloss)control.append(el('span',neighbor.translation,'vocab-gloss'));
      const state=records.get(word);
      if(prefs.scores&&state) {
        const meter=el('progress');meter.max=10;meter.value=state.memoryStrength;
        meter.setAttribute('aria-label',tr('掌握度','Mastery')+' '+state.memoryStrength+'/10');control.append(meter);
      }
      return control;
    }
    function other(left,right,word=selected) {return left===word?right:left;}
    function draw() {
      for(const [control,type] of filters)control.setAttribute('aria-pressed',String(active.has(type)));
      secondButton.setAttribute('aria-pressed',String(extended));
      groups.replaceChildren();degree.replaceChildren();
      const visible=neighbors.filter(([type])=>active.has(type));
      for(const [type,label] of Object.entries(relationLabels)) {
        const rows=visible.filter(row=>row[0]===type);
        if(!rows.length)continue;
        const section=el('section',undefined,'vocab-neighbors');section.dataset.relation=type;
        section.append(el('h5',tr(...label)));
        for(const [,left,right,note] of rows.slice(0,expanded.has(type)?undefined:3)) {
          section.append(node(other(left,right)));
          if(note)section.append(el('p',note,'hint'));
        }
        if(rows.length>3)section.append(button(expanded.has(type)?tr('收起','Show less'):tr('展开全部 '+rows.length+' 项','Show all '+rows.length),()=>{
          if(expanded.has(type))expanded.delete(type);else expanded.add(type);
          draw();
        },'text-button'));
        groups.append(section);
      }
      if(!groups.childElementCount)groups.append(el('p',tr('这个范围没有关联词。','No linked words in this selection.'),'hint'));
      if(extended) {
        const direct=new Set(neighbors.map(([,left,right])=>other(left,right)));
        const second=new Map();
        for(const [,left,right] of visible) {
          const through=other(left,right);
          for(const [,a,b] of wordRelations.filter(([,x,y])=>x===through||y===through)) {
            const destination=other(a,b,through);
            if(destination!==selected&&!direct.has(destination)&&!second.has(destination))second.set(destination,through);
          }
        }
        degree.append(el('h5',tr('二级关联','Second degree')));
        if(!second.size)degree.append(el('p',tr('当前没有二级关联。','No second-degree links.'),'hint'));
        for(const [word,through] of [...second].slice(0,18)) {
          const row=el('div',undefined,'vocab-second-row');
          row.append(node(word),el('small',tr('经由 ','via ')+through));degree.append(row);
        }
      }
    }
    draw();
  }

  function saveAnswers(answers) {
    const now=Date.now();
    setSnapshot(updateStudy(next=>{
      const results=new Map((next.wordProgress??[]).filter(row=>row.profile===profile).map(row=>[row.word,row]));
      for(const [word,score] of answers) {
        results.set(word,{profile,word,...nextWordMemory(results.get(word),score,now)});
        recordActivity(next,word,'quiz',now,score);
      }
      next.wordProgress=[...(next.wordProgress??[]).filter(row=>row.profile!==profile),...results.values()];
    }));
    refreshList();
  }
  function drawQuiz() {
    audio.pause();
    currentMode='quiz';
    workspace.classList.add('is-quiz');
    const entry=entries.get(selected);
    const label={meaning:tr('词义选择','Meaning quiz'),spelling:tr('拼写练习','Spelling'),
      batch:tr('批量拼写','Batch spelling'),recall:tr('主动回忆','Active recall')}[quizMode];
    detail.replaceChildren(el('h3',label),button(tr('返回单词详情','Back to word detail'),()=>{drawWord();titleFocus();}));
    const question=el('p',quizMode==='spelling'?entry.translation:entry.word,'vocab-question');
    if(quizMode!=='spelling')question.lang='en';
    if(quizMode!=='batch')detail.append(question);
    const responses=el('div',undefined,'vocab-responses');
    const feedback=el('div',undefined,'vocab-feedback');feedback.setAttribute('role','status');
    detail.append(responses,feedback);
    let answered=false;
    function record(answers) {
      if(answered)return;
      try {
        saveAnswers(answers);
        answered=true;
        responses.querySelectorAll('button,input').forEach(control=>{control.disabled=true;});
        const results=el('ul',undefined,'tool-list');
        for(const [word,score] of answers) {
          const prefix=[tr('已加入复习','Scheduled for review'),tr('已记为不太确定','Marked as unsure'),tr('答对了','Correct')][score];
          results.append(el('li',prefix+' · '+word+' · '+entries.get(word).translation));
        }
        feedback.replaceChildren(results);
        const next=dueWords().find(word=>!answers.some(([attempt])=>attempt===word));
        if(next)feedback.append(button(tr('练下一个到期词','Practise the next due word'),()=>{selected=next;quizMode='recall';drawQuiz();},'primary'));
      } catch(error) {feedback.textContent=tr('记录未保存。','Record not saved. ')+error.message;}
    }
    if(quizMode==='meaning') {
      const choices=[...new Set([...entries.values()].map(row=>row.translation))].filter(text=>text!==entry.translation);
      for(let i=choices.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [choices[i],choices[j]]=[choices[j],choices[i]];
      }
      const answers=choices.slice(0,3);
      answers.splice(Math.floor(Math.random()*(answers.length+1)),0,entry.translation);
      for(const text of answers)responses.append(button(text,()=>record([[selected,text===entry.translation?2:0]])));
    } else if(quizMode==='spelling'||quizMode==='batch') {
      const form=el('form',undefined,'vocab-spelling-form');
      const words=quizMode==='spelling'?[selected]:[selected,...matchList().map(row=>row.word).filter(word=>word!==selected)].slice(0,6);
      const inputs=words.map(word=>{
        const field=el('label',entries.get(word).translation);
        const input=el('input');input.required=true;input.lang='en';input.autocomplete='off';input.spellcheck=false;input.autocapitalize='none';
        if(quizMode==='spelling')input.setAttribute('aria-label',tr('拼写答案','Spelling answer'));
        field.append(input);form.append(field);return input;
      });
      const submit=el('button',tr('检查拼写','Check spelling'),'primary');submit.type='submit';form.append(submit);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(inputs.some(input=>!input.value.trim())){feedback.textContent=tr('请填写每个单词。','Enter all spellings.');return;}
        record(words.map((word,index)=>[word,wordKey(inputs[index].value)===word?2:0]));
      });
      responses.append(form);
    } else {
      responses.append(button(tr('查看释义','Reveal meaning'),()=>{
        responses.replaceChildren(el('p',entry.translation,'vocab-translation'),
          button(tr('想起来了','I remembered'),()=>record([[selected,2]]),'primary'),
          button(tr('不太确定','Unsure'),()=>record([[selected,1]])),
          button(tr('忘了','Forgot'),()=>record([[selected,0]])));
        responses.querySelector('button')?.focus();
      }));
    }
    titleFocus();
  }

  search.addEventListener('input',refreshList);
  filter.addEventListener('change',()=>{chosenLibrary=filter.value;refreshList();});
  module.addEventListener('keydown',event=>{
    if(!prefs.hotkeys||activePane!=='study'||currentMode!=='word'||event.ctrlKey||event.metaKey||event.altKey||
      event.target.closest('input,textarea,select,[contenteditable]'))return;
    const key=event.key.toLowerCase();
    if(!['h','u','k'].includes(key))return;
    event.preventDefault();
    if(key==='h')secondButton?.click();
    if(key==='u')playAccent('us');
    if(key==='k')playAccent('uk');
  });
  switchPane(activePane);
}
