import {readingArticles} from './vocabulary-data.mjs';
import {curatedArticles} from './reading-seed.mjs';

const storageKey='classroom.englishAtlas.settings.v1';
const articles=[...readingArticles,...curatedArticles.map(article=>({...article,paragraphs:article.paragraphs.map(({en,zh})=>[en,zh??''])}))];
export const defaultShortcuts={graph:'h',us:'u',uk:'k'};
const defaultSettings={theme:'light',language:'zh',groupSize:20,hotkeys:true,gloss:true,scores:true,morphology:true,video:true};

export function vocabularySettings() {
  try {
    const prefs={...defaultSettings,...JSON.parse(localStorage.getItem(storageKey)??'{}')};
    const groupSize=Number(prefs.groupSize);
    const custom=Object.fromEntries(Object.entries(defaultShortcuts).map(([name,key])=>{
      const candidate=String(prefs.shortcuts?.[name]??key).toLowerCase();
      return [name,/^[a-z]$/.test(candidate)?candidate:key];
    }));
    const shortcuts=new Set(Object.values(custom)).size===3?custom:{...defaultShortcuts};
    return {...prefs,shortcuts,groupSize:[10,20,30,50].includes(groupSize)?groupSize:20};
  }
  catch {return {...defaultSettings,shortcuts:{...defaultShortcuts}};}
}

export function renderVocabularySettings(ui,section,prefs,tr,change) {
  const {el,button}=ui;
  section.append(el('h3',tr('英语星图设置','English Atlas settings')));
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
  picker(tr('测验分组大小','Quiz group size'),'groupSize',[10,20,30,50].map(size=>[String(size),String(size)]));
  const switches=el('div',undefined,'vocab-switches');
  for(const [key,title] of [['hotkeys',tr('启用快捷键','Enable keyboard shortcuts')],
    ['gloss',tr('显示图谱中文释义','Show Chinese graph glosses')],['scores',tr('显示掌握度','Show mastery')],
    ['morphology',tr('显示词根词缀','Show word building')],['video',tr('显示语境视频入口','Show video examples')]]) {
    const label=el('label');
    const input=el('input');input.type='checkbox';input.checked=prefs[key];
    input.addEventListener('change',()=>save(key,input.checked));
    label.append(input,document.createTextNode(title));switches.append(label);
  }
  const bindings=el('div',undefined,'curriculum-controls');
  const inputs=new Map();
  for(const [name,label] of [['graph',tr('二级关联','Second-degree links')],
      ['us',tr('美式发音','US pronunciation')],['uk',tr('英式发音','UK pronunciation')]]) {
    const field=el('label',label);
    const input=el('input');input.type='text';input.maxLength=1;input.autocomplete='off';input.value=prefs.shortcuts[name].toUpperCase();
    inputs.set(name,input);
    field.append(input);bindings.append(field);
  }
  const actions=el('div',undefined,'actions');
  const apply=button(tr('保存快捷键','Save shortcuts'),()=>{
    const chosen=Object.fromEntries([...inputs].map(([name,input])=>[name,input.value.trim().toLowerCase()]));
    const keys=Object.values(chosen);
    if(keys.some(key=>!/^[a-z]$/.test(key))||new Set(keys).size!==keys.length) {
      status.textContent=tr('每个快捷键须用不同的英文字母。','Use a different English letter for each shortcut.');
      return;
    }
    save('shortcuts',chosen);
  },'primary');
  const reset=button(tr('重置快捷键','Reset shortcuts'),()=>save('shortcuts',defaultShortcuts));
  actions.append(apply,reset);
  section.append(controls,switches,el('h4',tr('快捷键','Keyboard shortcuts')),bindings,actions,status);
}

export function renderVocabularyGuide(ui,section,tr,summary) {
  const {el}=ui;
  const count=summary.words.toLocaleString();
  const links=summary.relations.toLocaleString();
  section.append(el('h3',tr('认识英语星图','Explore the English Word Atlas')),
    el('p',tr('内置 '+count+' 条词典记录、'+links+' 条词汇关系和 '+summary.books+' 套原版词表。先查词，再看关系，用测验安排复习。',
      count+' dictionary entries, '+links+' links and '+summary.books+' original word books. Explore words and practise on schedule.'),'hint'));
  const features=el('ul');
  for(const item of [
    tr('词汇学习把释义、音标、例句、词根词缀、形近辨析和语境视频放在同一个词条里。','Word study connects definitions, IPA, examples, word building, look-alikes and video examples.'),
    tr('词链以颜色区分关系，同词族聚成气泡，掌握度用进度环表示。点击邻词可继续查。','Graph colors show relations, bubbles group word families, and rings show progress. Click a neighbor to explore it.'),
    tr('测验、到期复习与学习报告按当前档案记录。分级阅读可点词，在侧栏查看释义和词链。','Quizzes, due reviews and reports stay with the active learner. In graded reading, select a word for definitions and its graph.'),
  ])features.append(el('li',item));
  section.append(features,el('h3',tr('怎么使用英语星图','How to use the English Word Atlas')));
  const list=el('ol');
  for(const line of [
    tr('从学习页搜 adapt 或「适应」。先看双语释义和音标，再比较同词族 adaptable 与形近词 adopt。','Search for adapt, then compare adaptable in its word family with the look-alike adopt.'),
    tr('用图谱的关系按钮缩小范围。默认按 H 展开二级关系，U 听美式发音，K 听英式发音，可在设置里更改。','Filter the graph by relation. The default shortcuts are H for second-degree links, U for US audio and K for UK audio.'),
    tr('打开「测验」。先选按词库分组、不熟悉的词、随机抽词，或在词库中勾选的单词，再开始主动回忆、逐题拼写或批量拼写。',
      'Open Quiz. Choose a book group, unfamiliar words, random words or a selection from the word list. Then start active recall or spelling.'),
    tr('主动回忆先想意思，再看释义并自评。答错的词约 10 分钟后可复习，选「不太确定」的词隔一天再练，答对后的间隔会随掌握情况拉长。',
      'Recall the meaning before revealing it and rating yourself. Missed words return after about 10 minutes, unsure words after a day, and correctly recalled words take longer to return.'),
    tr('从「分级阅读」选择难度，点词看释义和星图。在「学习历史」查看查词、作答明细，在「学习报告」查看进度和近期练习。',
      'Choose a reading level and look up words in context. History shows lookups and attempts, and Report shows progress and recent practice.'),
  ])list.append(el('li',line));
  section.append(list,el('p',tr('点击「美式发音」或「英式发音」即可朗读。课堂常用词自带录音，其余词先尝试词典音频，未找到时由网页自带的语音引擎生成。',
    'Choose US or UK pronunciation. Classroom words have bundled recordings. Other words use dictionary audio or speech generated by the page.'),'hint'));

}

export function renderVocabularyReading(ui,section,tr,{onLookup,onOpenStudy,onClose}) {
  const {el,button}=ui;
  const shelf=el('div',undefined,'actions');
  const level=el('select');level.setAttribute('aria-label',tr('阅读难度','Reading level'));
  const titles=el('select');titles.setAttribute('aria-label',tr('阅读文章','Article'));
  shelf.append(level,titles);
  const levels=[...new Set(articles.map(row=>row.level))];
  for(const [id,text] of [['',tr('全部难度','All levels')],...levels.map(item=>[item,item])]) {
    const option=el('option',text);option.value=id;level.append(option);
  }
  const article=el('article',undefined,'vocab-article');
  const drawer=el('dialog',undefined,'atlas-reading-drawer');
  drawer.setAttribute('aria-label',tr('阅读查词抽屉','Reading word drawer'));
  const top=el('div',undefined,'atlas-reading-drawer-head');
  const heading=el('h4',tr('阅读查词','Reading lookup'));
  const dismiss=button(tr('关闭查词','Close lookup'),()=>drawer.close());
  dismiss.autofocus=true;
  const body=el('div',undefined,'atlas-reading-drawer-body');
  top.append(heading,dismiss);drawer.append(top,body);
  section.append(el('h3',tr('分级阅读','Graded reading')),
    el('p',tr('选一篇短文，点文中的词查看释义和关系图。','Choose a short reading and click a word for its definition and graph.'),'hint'),shelf,article,drawer);
  const forms={reads:'read',sleeps:'sleep',runs:'run'};
  let selectedTicket=0,returnFocus;
  drawer.addEventListener('close',()=>{
    selectedTicket++;
    onClose();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  });

  async function open(word,trigger) {
    if(!drawer.open) {
      returnFocus=trigger;
      drawer.showModal();
    }
    const ticket=++selectedTicket;
    onClose();
    body.replaceChildren(el('p',tr('正在查词…','Looking up…'),'hint'));
    body.scrollTop=0;
    let data;
    try {data=await ui.atlas.detail(word);}
    catch {
      if(ticket===selectedTicket&&drawer.open)body.replaceChildren(el('p',tr('词条读取失败，请重试。','Could not load the word.'),'error'));
      return;
    }
    if(ticket!==selectedTicket||!drawer.open||!section.isConnected)return;
    heading.textContent=word;
    const {entry}=data;
    body.replaceChildren();
    if(entry?.ipa)body.append(el('p',entry.ipa.startsWith('/')?entry.ipa:'/'+entry.ipa+'/','vocab-ipa'));
    body.append(el('p',entry?.translation??tr('这里暂无释义。','No definition available.'),'vocab-translation'));
    if(entry?.example)body.append(el('p',entry.example),el('p',entry.exampleZh,'hint'));
    body.append(button(tr('在词汇学习中打开','Open in Word study'),()=>{
      drawer.close();onOpenStudy(word);
    }));
    onLookup({word,data,body,open});
  }
  function fill() {
    titles.replaceChildren();
    for(const [i,row] of articles.entries()) {
      if(level.value&&level.value!==row.level)continue;
      const option=el('option',row.title+' · '+row.level);option.value=String(i);titles.append(option);
    }
    draw(Number(titles.value));
  }
  function draw(index) {
    const data=articles[index];
    if(drawer.open)drawer.close();
    article.replaceChildren(el('h4',data.title+' · '+data.titleZh));
    for(const [sentence,translation] of data.paragraphs) {
      const paragraph=el('p');paragraph.lang='en';
      for(const part of sentence.split(/(give up|[a-z]+(?:['’-][a-z]+)*)/ig)) {
        if(!/^[a-z]+(?:['’ -][a-z]+)*$/i.test(part)) {
          paragraph.append(document.createTextNode(part));continue;
        }
        const key=part.toLowerCase().replaceAll('’',"'");
        const lookup=forms[key]||key;
        const control=button(part,()=>open(lookup,control),'vocab-inline-word');
        paragraph.append(control);
      }
      const translationBlock=el('details',undefined,'review');
      translationBlock.append(el('summary',tr('查看中文译文','Chinese translation')),el('p',translation));
      article.append(paragraph,translationBlock);
    }
  }
  level.addEventListener('change',fill);
  titles.addEventListener('change',()=>draw(Number(titles.value)));
  fill();
}

export function renderVocabularyHistory(ui,section,entries,books,activity,tr) {
  const {el,button}=ui;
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
  let page=0;
  const pageSize=25;
  const controls=el('div',undefined,'actions');
  const prev=button(tr('上一页','Previous'),()=>{page--;draw();});
  const next=button(tr('下一页','Next'),()=>{page++;draw();});
  controls.append(prev,next);
  section.append(filter,label,list,controls);
  function draw() {
    const filtered=activity.filter(row=>{
      const date=new Date(row.updatedAt).toLocaleDateString('sv-SE');
      const entry=entries.get(row.word);
      return (!type.value||row.kind===type.value)&&(!book.value||books.find(row=>row.id===book.value).words.has(row.word))&&
        (!from.value||from.value<=date)&&(!to.value||to.value>=date)&&
        [row.word,entry?.translation??''].some(text=>text.includes(query.value.trim().toLowerCase()));
    }).sort((a,b)=>b.updatedAt-a.updatedAt);
    const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
    page=Math.max(0,Math.min(page,pages-1));
    controls.hidden=pages===1;
    prev.disabled=page===0;next.disabled=page===pages-1;
    label.textContent=filtered.length?tr('共 '+filtered.length+' 条 · '+(page+1)+' / '+pages+' 页',
      filtered.length+' records · page '+(page+1)+' / '+pages):tr('没有符合条件的记录。','No matching records.');
    list.replaceChildren(...filtered.slice(page*pageSize,(page+1)*pageSize).map(row=>{
      const item=el('li');
      const result=row.kind==='visit'?tr('查词','Lookup'):[tr('答错','Missed'),tr('不太确定','Unsure'),tr('答对','Correct')][row.score];
      item.append(el('strong',row.word),el('p',result+' · '+new Date(row.updatedAt).toLocaleString(),'hint'));
      return item;
    }));
  }
  filter.addEventListener('input',()=>{page=0;draw();});draw();
}

export function renderVocabularyReport(ui,section,books,records,activity,tr,groupSize) {
  const {el}=ui;
  section.append(el('h3',tr('学习报告','Study report')));
  const controls=el('div',undefined,'curriculum-controls');
  function field(label,control) {const box=el('label',label);box.append(control);controls.append(box);return control;}
  function fill(control,rows) {
    control.replaceChildren();
    for(const [key,label] of rows){const option=el('option',label);option.value=key;control.append(option);}
  }
  const book=field(tr('词库范围','Word book'),el('select'));
  fill(book,[['',tr('全部词库','All books')],...books.map(row=>[row.id,row.name])]);
  const group=field(tr('词库分组','Book group'),el('select'));
  const from=field(tr('起始日期','From date'),el('input'));from.type='date';
  const to=field(tr('结束日期','To date'),el('input'));to.type='date';
  const stats=el('dl',undefined,'home-stats');
  const progress=el('ul',undefined,'tool-list');
  const trend=el('ul',undefined,'tool-list');
  const streakLabel=el('p','','hint');
  const timeLabel=el('p','','hint');
  section.append(controls,stats,streakLabel,el('h4',tr('掌握状态','Mastery')),progress,
    el('h4',tr('最近 7 天练习趋势','Recent 7-day practice trend')),timeLabel,trend);

  const dayKey=time=>new Date(time).toLocaleDateString('sv-SE');
  function updateGroups() {
    const bookEntry=books.find(row=>row.id===book.value);
    const size=bookEntry?.words.size??0;
    fill(group,[['',tr('全部分组','All groups')],...Array.from({length:Math.ceil(size/groupSize)},(_,index)=>[
      String(index),tr('第 '+(index+1)+' 组','Group '+(index+1)),
    ])]);
    group.disabled=!size;
  }
  function draw() {
    const bookEntry=books.find(row=>row.id===book.value);
    const start=group.value===''?0:Number(group.value)*groupSize;
    const scope=bookEntry?new Set([...bookEntry.words].slice(start,group.value===''?undefined:start+groupSize)):null;
    const within=word=>!scope||scope.has(word);
    const all=[...records.values()].filter(row=>within(row.word));
    const quiz=activity.filter(row=>row.kind==='quiz'&&within(row.word));
    const history=quiz.filter(row=>{
      const date=dayKey(row.updatedAt);
      return (!from.value||date>=from.value)&&(!to.value||date<=to.value);
    });
    const now=Date.now();
    stats.replaceChildren();
    for(const [label,value] of [[tr('已练词汇','Practised'),all.length],
      [tr('已掌握','Mastered'),all.filter(row=>row.stage==='MASTERED').length],
      [tr('当前到期','Due now'),all.filter(row=>row.nextReviewAt<=now).length],
      [tr('所选日期答对率','Correct answers in date range'),
        history.length?Math.round(history.filter(row=>row.score===2).length/history.length*100)+'%':'—']]) {
      const item=el('div');item.append(el('dt',label),el('dd',String(value)));stats.append(item);
    }
    progress.replaceChildren();
    for(const [state,label] of [['UNFAMILIAR',tr('需复习','Needs review')],['FAMILIAR',tr('开始熟悉','Familiar')],
      ['LEARNED',tr('已学会','Learned')],['MASTERED',tr('已掌握','Mastered')]]) {
      const count=all.filter(row=>row.stage===state).length;
      const item=el('li',label+' · '+count);
      const meter=el('progress');meter.max=Math.max(1,all.length);meter.value=count;meter.setAttribute('aria-label',label);
      item.append(meter);progress.append(item);
    }
    const practiced=new Set(quiz.map(row=>dayKey(row.updatedAt)));
    const cursor=new Date(now);
    if(!practiced.has(dayKey(cursor)))cursor.setDate(cursor.getDate()-1);
    let streak=0;
    while(practiced.has(dayKey(cursor))){streak++;cursor.setDate(cursor.getDate()-1);}
    streakLabel.textContent=tr('连续练习 '+streak+' 天',streak+' days in a row');
    const end=to.value?new Date(to.value+'T12:00:00'):new Date(now);
    trend.replaceChildren();
    for(let offset=6;offset>=0;offset--) {
      const date=new Date(end);date.setDate(date.getDate()-offset);
      if(from.value&&dayKey(date)<from.value)continue;
      const total=history.filter(row=>dayKey(row.updatedAt)===dayKey(date)).length;
      const item=el('li');
      item.append(el('strong',date.toLocaleDateString()),el('p',tr('完成 '+total+' 次作答',total+' attempts'),'hint'));
      trend.append(item);
    }
    timeLabel.textContent=from.value&&to.value&&from.value>to.value?
      tr('起始日期晚于结束日期。','The start date is after the end date.'):'';
  }
  book.addEventListener('change',()=>{updateGroups();draw();});
  for(const control of [group,from,to])control.addEventListener('change',draw);
  updateGroups();draw();
}
