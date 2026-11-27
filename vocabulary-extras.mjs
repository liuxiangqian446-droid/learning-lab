import {readingArticles} from './vocabulary-data.mjs?v=2';

const storageKey='classroom.vocabulary.settings.v1';
const defaultSettings={theme:'light',language:'zh',hotkeys:true,gloss:true,scores:true,morphology:true,video:true};

export function vocabularySettings() {
  try {return {...defaultSettings,...JSON.parse(localStorage.getItem(storageKey)??'{}')};}
  catch {return {...defaultSettings};}
}

export function renderVocabularySettings(ui,section,prefs,tr,change) {
  const {el}=ui;
  section.append(el('h3',tr('词汇板块设置','Vocabulary settings')));
  const controls=el('div',undefined,'curriculum-controls');
  function picker(label,key,options) {
    const field=el('label',label),select=el('select');
    for(const [value,name] of options) {
      const option=el('option',name);option.value=value;select.append(option);
    }
    select.value=prefs[key];
    select.addEventListener('change',()=>save(key,select.value));
    field.append(select);controls.append(field);
  }
  const status=el('p','','hint');status.setAttribute('role','status');
  function save(key,value) {
    try {localStorage.setItem(storageKey,JSON.stringify({...prefs,[key]:value}));change();}
    catch {status.textContent=tr('设置未保存，请检查浏览器存储。','Could not save your settings.');}
  }
  picker(tr('界面语言','Interface language'),'language',[['zh','简体中文'],['en','English']]);
  picker(tr('颜色主题','Color theme'),'theme',[['light',tr('浅色','Light')],['dark',tr('深色','Dark')]]);
  const switches=el('div',undefined,'vocab-switches');
  for(const [key,title] of [['hotkeys',tr('启用快捷键 H、U 和 K','Enable H, U and K shortcuts')],
    ['gloss',tr('显示图谱中文释义','Show Chinese graph glosses')],['scores',tr('显示掌握度','Show mastery')],
    ['morphology',tr('显示词根词缀','Show word building')],['video',tr('显示语境视频入口','Show video examples')]]) {
    const label=el('label');
    const input=el('input');input.type='checkbox';input.checked=prefs[key];
    input.addEventListener('change',()=>save(key,input.checked));
    label.append(input,document.createTextNode(title));switches.append(label);
  }
  section.append(controls,switches,status);
}

export function renderVocabularyGuide(ui,section,tr,count) {
  const {el}=ui;
  section.append(el('h3',tr('怎么使用词汇图谱','How to use the word atlas')),
    el('p',tr('词库收录 '+count+' 个课堂词。先查词，再看关系，最后用测验安排复习。','Explore '+count+' classroom words, follow their links and schedule reviews through practice.'),'hint'));
  const list=el('ol');
  for(const line of [
    tr('从学习页搜 adapt 或「适应」。先看双语释义和音标，再比较同词族 adaptable 与形近词 adopt。','Search for adapt, then compare adaptable in its word family with the look-alike adopt.'),
    tr('用图谱的关系按钮缩小范围。按 H 展开二级关系，U 听美式发音，K 听英式发音。','Filter the graph by relation. Press H for second-degree links, U for US audio and K for UK audio.'),
    tr('小测可逐字拼写、批量拼写或主动回忆。错词会较早再出现，熟悉的词会隔更久复习。','Practise spelling individually or in batches, or grade your recall. Missed words return sooner.'),
    tr('分级阅读里可以点击有词条的词查义。词汇记录按孩子档案保存，可随本机备份转移。','Look up linked words in graded reading. Each child profile keeps its own records in the local backup.'),
  ])list.append(el('li',line));
  section.append(list);
}

export function renderVocabularyReading(ui,section,entries,tr,showWord,savedIndex=0) {
  const {el,button}=ui;
  const shelf=el('div',undefined,'actions');
  const article=el('article',undefined,'vocab-article');
  const note=el('aside',undefined,'vocab-example');note.setAttribute('aria-live','polite');note.hidden=true;
  const choiceButtons=readingArticles.map(({title,level},index)=>button(title+' · '+level,()=>draw(index),'filter-pill'));
  shelf.append(...choiceButtons);
  section.append(el('h3',tr('分级阅读','Graded reading')),
    el('p',tr('点击文中带下划线的单词查看中文释义。','Click an underlined word to look it up.'),'hint'),shelf,article,note);
  const forms={reads:'read',sleeps:'sleep',runs:'run'};
  function draw(index) {
    const data=readingArticles[index];
    choiceButtons.forEach((control,i)=>control.setAttribute('aria-pressed',String(i===index)));
    article.replaceChildren(el('h4',data.title+' · '+data.titleZh));
    note.hidden=true;
    for(const [sentence,translation] of data.paragraphs) {
      const paragraph=el('p');paragraph.lang='en';
      for(const part of sentence.split(/(give up|[a-z]+(?:'[a-z]+)?)/ig)) {
        const key=part.toLowerCase();
        const entry=entries.get(forms[key]||key);
        if(!entry){paragraph.append(document.createTextNode(part));continue;}
        const control=button(part,()=>{
          note.hidden=false;
          note.replaceChildren(el('p',entry.word+' · '+entry.translation),
            button(tr('打开词汇图谱','Open its word graph'),()=>showWord(entry.word)));
          note.querySelector('button')?.focus();
        },'vocab-inline-word');
        paragraph.append(control);
      }
      const translationBlock=el('details',undefined,'review');
      translationBlock.append(el('summary',tr('查看中文译文','Chinese translation')),el('p',translation));
      article.append(paragraph,translationBlock);
    }
  }
  draw(savedIndex);
}

export function renderVocabularyHistory(ui,section,entries,books,activity,tr) {
  const {el}=ui;
  section.append(el('h3',tr('学习历史','Activity history')));
  const filter=el('div',undefined,'curriculum-controls');
  function field(name,control) {const label=el('label',name);label.append(control);filter.append(label);return control;}
  const query=field(tr('单词','Word'),el('input'));query.type='search';
  const from=field(tr('起始日期','From'),el('input'));from.type='date';
  const to=field(tr('结束日期','To'),el('input'));to.type='date';
  const type=field(tr('记录类型','Record type'),el('select'));
  const book=field(tr('词库范围','Word book'),el('select'));
  for(const [select,items] of [[type,[['',tr('全部记录','All records')],['visit',tr('查词','Lookup')],['quiz',tr('测验','Quiz')]]],
    [book,[['',tr('全部词库','All books')],...books.map(row=>[row.id,row.name])]]]) {
    for(const [value,label] of items){const option=el('option',label);option.value=value;select.append(option);}
  }
  const list=el('ul',undefined,'tool-list');
  const label=el('p','','hint');label.setAttribute('role','status');
  section.append(filter,label,list);
  function draw() {
    const filtered=activity.filter(row=>{
      const date=new Date(row.updatedAt).toLocaleDateString('sv-SE');
      const entry=entries.get(row.word);
      return (!type.value||row.kind===type.value)&&(!book.value||books.find(row=>row.id===book.value).words.has(row.word))&&
        (!from.value||from.value<=date)&&(!to.value||to.value>=date)&&
        [row.word,entry?.translation??''].some(text=>text.includes(query.value.trim().toLowerCase()));
    }).sort((a,b)=>b.updatedAt-a.updatedAt);
    label.textContent=filtered.length?tr('共 '+filtered.length+' 条，最多展示最近 60 条。',filtered.length+' records. Showing up to 60.'):tr('没有符合条件的记录。','No matching records.');
    list.replaceChildren(...filtered.slice(0,60).map(row=>{
      const item=el('li');
      const result=row.kind==='visit'?tr('查词','Lookup'):[tr('答错','Missed'),tr('不太确定','Unsure'),tr('答对','Correct')][row.score];
      item.append(el('strong',row.word),el('p',result+' · '+new Date(row.updatedAt).toLocaleString(),'hint'));
      return item;
    }));
  }
  filter.addEventListener('input',draw);draw();
}

export function renderVocabularyReport(ui,section,records,activity,tr) {
  const {el}=ui;
  section.append(el('h3',tr('学习报告','Study report')));
  const all=[...records.values()];
  const stats=el('dl',undefined,'home-stats');
  const quiz=activity.filter(row=>row.kind==='quiz');
  for(const [label,value] of [[tr('已练词汇','Practised'),all.length],
    [tr('已掌握','Mastered'),all.filter(row=>row.stage==='MASTERED').length],
    [tr('到期复习','Due'),all.filter(row=>row.nextReviewAt<=Date.now()).length],
    [tr('答对率（含不确定）','Correct answers'),quiz.length?Math.round(quiz.filter(row=>row.score===2).length/quiz.length*100)+'%':'—']]) {
    const item=el('div');item.append(el('dt',label),el('dd',String(value)));stats.append(item);
  }
  section.append(stats);
  const list=el('ul',undefined,'tool-list');
  const today=Date.now();
  const dayKey=time=>new Date(time).toLocaleDateString('sv-SE');
  const practiced=new Set(quiz.map(row=>dayKey(row.updatedAt)));
  const cursor=new Date(today);
  if(!practiced.has(dayKey(cursor)))cursor.setDate(cursor.getDate()-1);
  let streak=0;
  while(practiced.has(dayKey(cursor))){streak++;cursor.setDate(cursor.getDate()-1);}
  section.append(el('p',tr('连续练习 '+streak+' 天',streak+' days in a row'),'hint'));
  for(let offset=6;offset>=0;offset--) {
    const date=new Date(today);date.setDate(date.getDate()-offset);
    const total=quiz.filter(row=>dayKey(row.updatedAt)===dayKey(date)).length;
    const item=el('li');
    item.append(el('strong',date.toLocaleDateString()),el('p',tr('完成 '+total+' 次作答',total+' attempts'),'hint'));
    list.append(item);
  }
  section.append(el('h4',tr('最近 7 天','Last 7 days')),list);
}
