import { E, subjects, stageModes, aiModes, questionRevision, gradeName, graphSubject, normalizeChapter, volumeOf, asText,
  getIndex, getGraph, selectTargets, startSession, assessValue, applyResult, summarizeAsReport,
  questionSpec, answerHint, answerInputError } from './curriculum-model.mjs?v=9';
import { readStudy, updateStudy, draftKey, activeStudyProfile, setStudyEdition } from './study-store.mjs?v=10';
import { getEdition, preferredEdition, projectTopic, inEdition, topicStage, editionPicker } from './catalog-editions.mjs?v=6';
import { mountTopicIndex } from './topic-index.mjs?v=8';
import { mountGraphExplorer } from './graph-explorer.mjs?v=16';
import { createLearningRoute } from './home-learning-route.mjs?v=2';

export function figureImage(figure, label) {
  if(typeof figure!=='string')return null;
  const svg=/^\s*<svg\b/i.test(figure);
  const raster=/^\/assets\/fig\/[A-Za-z0-9_-]+\.webp$/.test(figure);
  if(!svg&&!raster)return null;
  const image=document.createElement('img');
  image.alt=label;
  image.className='question-figure';
  if(svg){
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(figure);
  }else{
    const source='https://math.pansgo.com'+figure;
    image.referrerPolicy='no-referrer';
    image.addEventListener('error',()=>{
      const link=document.createElement('a');
      link.href=source;link.textContent='打开原站'+label;
      link.target='_blank';link.rel='noopener noreferrer';
      image.replaceWith(link);
    },{once:true});
    image.src=source;
  }
  return image;
}

export async function printWithFigures(container, control) {
  control.disabled=true;
  try {
    const images=container.querySelectorAll('img.question-figure');
    await Promise.allSettled(Array.from(images,image=>image.decode()));
    if(container.isConnected)window.print();
  } finally {
    control.disabled=false;
  }
}

function drawGraph(nodes, edges, onSelect) {
  const namespace='http://www.w3.org/2000/svg';
  const create=(tag,attributes)=>{
    const el=document.createElementNS(namespace,tag);
    for(const [key,value] of Object.entries(attributes)) el.setAttribute(key,String(value));
    return el;
  };
  const svg=create('svg',{viewBox:'0 0 900 364',role:'group','aria-label':'可点击的先修关系图'});
  svg.classList.add('curriculum-graph');
  const positions=new Map(nodes.map(item=>[item.id,item]));
  for(const edge of edges) {
    const from=positions.get(edge.from),to=positions.get(edge.to);
    if(!from||!to)continue;
    const path=create('path',{d:`M ${from.x+108} ${from.y} C ${from.x+156} ${from.y}, ${to.x-156} ${to.y}, ${to.x-108} ${to.y}`});
    path.setAttribute('class',edge.strength==='soft'?'graph-edge graph-soft':'graph-edge');
    svg.append(path);
  }
  for(const item of nodes) {
    const group=create('g',{role:'button',tabindex:0,'aria-label':item.label,transform:`translate(${item.x} ${item.y})`});
    const rect=create('rect',{x:-108,y:-20,width:216,height:40,rx:9,class:item.center?'graph-node graph-center':'graph-node'});
    const label=create('text',{y:5,'text-anchor':'middle',class:'graph-label'});
    label.textContent=item.label.length>13 ? item.label.slice(0,12)+'…' : item.label;
    const title=create('title',{});title.textContent=item.label;
    group.append(title,rect,label);
    group.addEventListener('click',()=>onSelect(item.id));
    group.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' ') {event.preventDefault();onSelect(item.id);}
    });
    svg.append(group);
  }
  return svg;
}

function localGraph(graph,topic,depth) {
  const before = new Map();
  let frontier = [topic.id];
  for(let level=0;level<depth;level++) {
    const next=[];
    for (const child of frontier) for(const edge of graph.prereqs[child]??[]) {
      if(!before.has(edge.id)){before.set(edge.id,edge);next.push(edge.id);}
    }
    frontier=next;
  }
  const previous=[...before.values()].slice(0,7);
  const later=(graph.dependents[topic.id]??[]).slice(0,7);
  const nodes=[{id:topic.id,x:450,y:182,center:true,label:topic.name}];
  const makeColumn=(items,x)=>items.forEach(({id},i)=>nodes.push({id,x,y:40+i*(284/Math.max(1,items.length-1)),label:graph.byId[id].name}));
  makeColumn(previous,130);makeColumn(later,770);
  const edges=previous.map(item=>({from:item.id,to:topic.id,strength:item.strength}));
  // 图中只画直接边；上溯显示的间接节点使用节点列表查看更细关系。
  const selected=new Set(previous.map(item=>item.id));
  edges.splice(0,edges.length,...[topic.id,...selected].flatMap(child=>(graph.prereqs[child]??[])
    .filter(edge=>selected.has(edge.id)).map(edge=>({from:edge.id,to:child,strength:edge.strength}))));
  edges.push(...later.map(item=>({from:topic.id,to:item.id,strength:item.strength})));
  return {nodes,edges,previous:before.size,later:(graph.dependents[topic.id]??[]).length};
}

export function createCurriculumUI(ui) {
  const {el,button,panel,download,focus,switchView,confirmAction,makeId}=ui;
  const config={subject:Object.hasOwn(subjects,ui.initialSubject)?ui.initialSubject:'math',grade:7,goal:'',volume:'',chapter:'',mode:'topic',progress:'全',limit:40,confirm:3};
  let graph, db, session, records=[], saved=false, runId, profile, seed, avoid, demonstration, manualValue;
  const indexFilters={subject:Object.hasOwn(subjects,ui.initialSubject)?ui.initialSubject:'',grade:'',query:'',page:1};
  let request=0, searchText='', searchStage='all', browserOpen=false, settingsOpen=false;
  let homeRoute;
  let editionOverride;
  function savedEdition(subject) {
    try{return preferredEdition(activeStudyProfile(),subject);}catch{return '';}
  }
  function changeEdition(subject,edition,redraw) {
    try {
      setStudyEdition(subject,edition);
      Object.assign(config,{goal:'',grade:0,volume:'',chapter:''});
      searchText='';searchStage='all';browserOpen=false;
      clearRun();redraw();
    } catch(error) {
      panel.append(el('p','教材版本未保存。'+error.message,'error'));
    }
  }
  function clearHomeRoute() {
    homeRoute?.dispose();
    homeRoute=undefined;
  }
  function getActive() {
    try{return readStudy().active;}catch{return 'guest';}
  }
  function readDraft() {
    try {
      const value=JSON.parse(localStorage.getItem(draftKey(getActive()))??'null');
      return value?.version===1 && value.records?.length && subjects[value.config?.subject] ? value : null;
    } catch {return null;}
  }
  function persistDraft() {
    if(demonstration) return;
    try {
      if(!records.length || !E.nextItem(graph,session)){
        localStorage.removeItem(draftKey(profile));
      }else{
        localStorage.setItem(draftKey(profile),JSON.stringify({
          version:1,config:{...config},profile,runId,seed,avoid,targets:session.targets,
          records:records.map(({questionId,revision,value,correct})=>({questionId,revision,value,correct})),
        }));
      }
    } catch { /* 本轮可以继续，诊断报告仍可手动导出。 */ }
  }
  async function resumeDraft(draft) {
    const ticket=++request;
    panel.replaceChildren(el('p','正在恢复上一轮…','hint'));
    try {
      const selected=await getGraph(draft.config.subject,draft.config.edition);
      if(ticket!==request)return;
      clearRun();
      ({graph,db}=selected);Object.assign(config,draft.config,{edition:selected.edition?.id??''});
      ({seed,avoid,profile,runId}=draft);demonstration=false;
      session=startSession(graph,draft.targets,options());
      for (const entry of draft.records) {
        const item=E.nextItem(graph,session);
        if(!item||item.question.id!==entry.questionId||entry.revision!==questionRevision(entry.questionId))break;
        record(item,entry.correct===null?'skip':entry.correct?'correct':'wrong',entry.value);
      }
      if(records.length!==draft.records.length) {
        clearRun();
        panel.replaceChildren(el('h2','这一轮题序已更新'),
          el('p','已保留原未完成记录。你可以回到诊断设置，再决定是否开始新一轮。','support'),
          button('回到诊断设置',()=>render('diagnose')));
        return;
      }
      renderRun();
    }catch(error) {
      if(ticket!==request)return;
      panel.replaceChildren(el('h2','无法恢复上一轮'),el('p',error.message,'error'),
        button('回到诊断设置',()=>render('diagnose')));
    }
  }
  const nodeName=id=>graph.byId[id]?.name ?? id;

  function clearRun() {
    session=null;
    records=[];
    saved=false;
    manualValue=undefined;
  }
  function linkTopic(id) {
    const found=db.byId.get(id);
    if(!found) return;
    Object.assign(config,{subject:graphSubject(found),grade:found.grade,goal:id,volume:'',chapter:''});
    clearRun();
  }
  function retest(run) {
    editionOverride=run.edition??'';
    searchText='';searchStage='all';browserOpen=false;
    Object.assign(config,{subject:run.subjectId,goal:run.goal,grade:run.grade??7,volume:'',chapter:'',
      mode:stageModes[run.scopeMode]?run.scopeMode:'topic',progress:run.progress??'全', limit:run.questionLimit??40, confirm:run.confirm??3});
    clearRun();
  }
  function titled(text,help,container=panel) {
    const title=el('h2',text);
    container.append(title);
    if(help) container.append(el('p',help,'support'));
  }
  function dropdown(id,label,choices,current,change) {
    const wrap=el('div');
    const caption=el('label',label); caption.htmlFor=id;
    const control=el('select');control.id=id;
    for(const [value,name] of choices) {
      const option=el('option',name); option.value=String(value); control.add(option);
    }
    control.value=String(current);
    control.addEventListener('change',()=>change(control.value));
    wrap.append(caption,control);
    return wrap;
  }
  function setSubject(subject) {
    Object.assign(config,{subject,grade:0,goal:'',volume:'',chapter:''});
    searchText=''; searchStage='all'; browserOpen=false;
    clearRun();
    ui.refresh();
  }
  function setGoal(topic) {
    Object.assign(config,{grade:topic.grade,goal:topic.id,volume:volumeOf(topic),chapter:normalizeChapter(topic)});
  }
  function groupBy(items,key) {
    const groups=new Map();
    for(const item of items) {
      const value=key(item);
      if(!groups.has(value)) groups.set(value,[]);
      groups.get(value).push(item);
    }
    return groups;
  }

  function renderHome() {
    const hero=el('section',undefined,'home-hero');
    const title=el('h1');
    title.id='home-title';
    title.append(el('span','学得明白，'),el('span','练得扎实。','home-hero-accent'));
    hero.setAttribute('aria-labelledby',title.id);
    const heroBody=el('div',undefined,'home-hero-copy');
    heroBody.append(el('p','按学科找出薄弱知识点，或选一个词汇板块开始练习。'));
    const actions=el('div',undefined,'actions home-actions');
    actions.append(button('开始诊断',()=>switchView('diagnose'),'primary'),
      button('浏览知识图谱',()=>switchView('graph'),'home-graph-link'));
    const demo=button('先看一次演示',()=>{
      Object.assign(config,{subject:'math',grade:9,goal:'cnm_221',limit:12,confirm:2,mode:'topic'});
      clearRun();ui.switchDemo();
    },'home-demo-link');
    actions.append(demo);
    heroBody.append(actions);
    hero.append(title,heroBody);
    panel.append(hero);

    function appendHomeTemplate(id) {
      const content=document.querySelector(id).content.cloneNode(true);
      content.firstElementChild.addEventListener('click',event=>{
        const link=event.target.closest('a[data-guide-view]');
        if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        switchView(link.dataset.guideView);
      });
      panel.append(content);
    }
    appendHomeTemplate('#home-programs-template');

    const catalog=el('section',undefined,'home-catalog');
    const catalogTitle=el('h2','按学科和年级进入');
    catalogTitle.id='home-catalog-title';
    catalog.setAttribute('aria-labelledby',catalogTitle.id);
    const subjectLinks=el('div',undefined,'actions home-subjects');
    subjectLinks.setAttribute('role','group');subjectLinks.setAttribute('aria-label','选择学科');
    for(const [subject,name] of Object.entries(subjects)) {
      const control=button(name,()=>setSubject(subject),'filter-pill');
      control.setAttribute('aria-pressed',String(subject===config.subject));subjectLinks.append(control);
    }
    const catalogHead=el('div',undefined,'home-catalog-head');
    catalogHead.append(catalogTitle,subjectLinks);
    if(graph.edition)catalogHead.append(el('p',graph.edition.label+' · 教材映射草稿','hint'));
    catalog.append(catalogHead);
    const rows=graph.topics.filter(topic=>!topic.external&&graphSubject(topic)===config.subject&&inEdition(topic,graph.edition));
    const stats=el('dl',undefined,'home-stats');
    stats.setAttribute('aria-label',subjects[config.subject]+'课程统计');
    const edges=rows.reduce((sum,row)=>sum+graph.prereqs[row.id].length,0);
    const questions=rows.reduce((sum,row)=>sum+graph.bank[row.id].length,0);
    const standards=new Set(rows.flatMap(row=>(row.standards??[]).map(item=>item.id)));
    for(const [label,value] of [['知识点',rows.length],['先修关系',edges],['练习题',questions],['课标条目',standards.size]]) {
      const block=el('div');block.append(el('dt',label),el('dd',value.toLocaleString()));stats.append(block);
    }
    catalog.append(stats);
    const grades=el('section',undefined,'home-grades');
    const cards=el('div',undefined,'grade-cards');
    for(const [grade,topics] of [...groupBy(rows,row=>row.grade)].sort(([a],[b])=>a-b)) {
      const card=button('',()=>{
        setGoal(topics[0]);config.mode='grade';clearRun();switchView('diagnose');
      },'grade-card grade-'+topicStage(topics[0]));
      card.append(el('strong',gradeName(grade,topics[0])),el('span',topics.length+' 个知识点'));
      cards.append(card);
    }
    grades.append(el('h3',subjects[config.subject]+(config.subject==='ai_literacy'?' · 选择学段':'年级与模块')),cards);
    if(config.subject==='science'&&!graph.edition)grades.append(el('p','初中科学采用浙教版，九年级下册按 2013 审定旧版补充。','hint'));
    if(config.subject==='ai_literacy')grades.append(el('p','按价值观、知识、技能和思维四个维度练习。题目由 AI 生成，尚未经教师审核。','hint'));
    catalog.append(grades);
    panel.append(catalog);
    homeRoute=createLearningRoute({el,button,switchView});
    panel.append(homeRoute.section);
    appendHomeTemplate('#home-guide-template');
  }
  function renderGraph() {
    mountGraphExplorer({panel,graph,db,subject:config.subject,goal:config.goal,el,button,
      changeSubject:setSubject,
      editionControl:editionPicker({el,id:'graph-edition',subject:config.subject,value:config.edition,
        change:value=>changeEdition(config.subject,value,()=>ui.refresh())}),
      onSelect:setGoal,
      openRelated:topic=>{
        linkTopic(topic.id);
        editionOverride='';
        searchText='';searchStage='all';
        render('graph');
      },
      diagnose:topic=>{
        if(!graph.edition||!inEdition(topic,graph.edition))editionOverride='';
        Object.assign(config,{subject:graphSubject(topic),goal:topic.id,grade:topic.grade,
          volume:volumeOf(topic),chapter:normalizeChapter(topic),mode:'topic'});
        clearRun();switchView('diagnose');
      },
    });
  }

  function selection() {
    const all=graph.topics.filter(t=>!t.external && graphSubject(t)===config.subject && inEdition(t,graph.edition) && E.isTestable(graph,t.id));
    const grades=[...new Set(all.map(t=>t.grade))].sort((a,b)=>a-b);
    // 从索引或历史进入时，优先采用当前教材映射的年级。
    const selectedGoal=all.find(t=>t.id===config.goal);
    if(selectedGoal)config.grade=selectedGoal.grade;
    if(!grades.includes(config.grade))config.grade=grades[0];
    const inGrade=all.filter(t=>t.grade===config.grade);
    const volumes=[...new Set(inGrade.map(volumeOf))];
    let goal=inGrade.find(t=>t.id===config.goal)??inGrade[0];
    if(!goal)return {all};
    if(!volumes.includes(config.volume))config.volume=volumeOf(goal);
    const inVolume=inGrade.filter(t=>volumeOf(t)===config.volume);
    const chapters=[...new Set(inVolume.map(normalizeChapter))];
    if(!chapters.includes(config.chapter))config.chapter=normalizeChapter(inVolume.find(t=>t.id===goal.id)??inVolume[0]);
    const inChapter=inVolume.filter(t=>normalizeChapter(t)===config.chapter);
    goal=inChapter.find(t=>t.id===goal.id)??inChapter[0];
    config.goal=goal.id;
    return {goal,grades,all,volumes,chapters,inChapter};
  }
  function changeControl(id,change) {
    change();
    renderStart(false);
    panel.querySelector('#'+id)?.focus();
  }
  function topicFinder(all) {
    const finder=el('section',undefined,'learning-card diagnostic-finder');
    const ai=config.subject==='ai_literacy';
    titled('选择诊断目标',ai?'选择学段和素养维度，或搜索知识点。题目由 AI 生成，尚未经教师审核。':'搜索一个知识点，或在下方按课本和章节选择。',finder);
    const controls=el('div',undefined,'finder-controls');
    const stages=el('div',undefined,'actions');
    stages.setAttribute('role','group');stages.setAttribute('aria-label','学段');
    const available=new Set(all.map(topicStage));
    const stageControls=[];
    for(const [key,name] of [['all','全部'],['primary','小学'],['junior','初中'],['senior','高中']]) {
      if(key!=='all'&&!available.has(key))continue;
      const control=button(name,()=>{searchStage=key;drawMatches();},'filter-pill');
      stageControls.push([key,control]);stages.append(control);
    }
    controls.append(dropdown('full-subject','学科',Object.entries(subjects),config.subject,setSubject),stages);
    const edition=editionPicker({el,id:'full-edition',subject:config.subject,value:config.edition,
      change:value=>changeEdition(config.subject,value,()=>ui.refresh())});
    if(edition)controls.append(edition);
    finder.append(controls);
    if(graph.edition)finder.append(el('p','按已映射的知识点选题，先修回溯仍使用完整图谱。','hint'));
    const search=el('input');search.type='search';search.id='full-search';search.autocomplete='off';
    search.placeholder='搜索知识点名称、章节或编号';search.setAttribute('aria-label','搜索知识点');
    search.value=searchText;
    const count=el('p',undefined,'hint');count.setAttribute('role','status');
    const matches=el('div',undefined,'topic-matches');
    const browser=el('details',undefined,'chapter-browser');browser.open=browserOpen;
    browser.addEventListener('toggle',()=>{if(browser.isConnected)browserOpen=browser.open;});
    const books=el('div',undefined,'chapter-books');
    browser.append(el('summary',ai?'按学段和维度浏览':'按册、章浏览'),books);

    function topicButton(topic) {
      const control=button(topic.name,()=>{
        setGoal(topic);config.mode='topic';renderStart(false);
        panel.querySelector('#start-diagnosis').focus();
      },'topic-match');
      if(topic.id===config.goal&&config.mode==='topic')control.setAttribute('aria-current','true');
      return control;
    }
    function drawBooks(visible) {
      books.replaceChildren();
      for(const [grade,gradeTopics] of [...groupBy(visible,row=>row.grade)].sort(([a],[b])=>a-b)) {
        for(const [volume,rows] of groupBy(gradeTopics,volumeOf)) {
          const book=el('details',undefined,'chapter-book');
          const caption=grade<=9&&!ai&&!volume.includes('年级')?gradeName(grade,rows[0])+' · '+volume:volume;
          book.append(el('summary',caption+' · '+rows.length+' 个知识点'));
          book.addEventListener('toggle',()=>{
            if(!book.open||book.children.length>1)return;
            for(const [chapter,entries] of groupBy(rows,normalizeChapter)) {
              const branch=el('details',undefined,'chapter-branch');
              branch.append(el('summary',chapter),...entries.map(topicButton));book.append(branch);
            }
          });
          books.append(book);
        }
      }
    }
    function drawMatches() {
      const visible=all.filter(topic=>searchStage==='all'||topicStage(topic)===searchStage);
      const query=searchText.trim().toLowerCase();
      for(const [key,control] of stageControls)control.setAttribute('aria-pressed',String(key===searchStage));
      matches.replaceChildren();
      if(query) {
        const found=visible.filter(topic=>[topic.name,topic.chapter,topic.id].some(value=>asText(value).toLowerCase().includes(query)));
        count.textContent=found.length?'找到 '+found.length+' 个知识点':'没有找到知识点。试试更短的关键词或切换学段。';
        matches.append(...found.map(topicButton));
      } else count.textContent=visible.length+' 个可诊断的知识点';
      drawBooks(visible);
    }
    search.addEventListener('input',()=>{searchText=search.value;drawMatches();});
    finder.append(search,count,matches,browser);drawMatches();return finder;
  }

  function renderStart(focusHeading=true) {
    panel.classList.remove('question-card');
    panel.replaceChildren();
    const draft=readDraft();
    if(draft) {
      const notice=el('div',undefined,'resume-card');
      notice.append(el('p','有一轮未完成的诊断'),button('继续上次诊断',()=>resumeDraft(draft)));
      panel.append(notice);
    }
    const {goal,all,grades,volumes,chapters,inChapter}=selection();
    panel.append(topicFinder(all));
    if(!goal){
      panel.append(el('p','当前教材没有可诊断的知识点。可切换教材或学科继续。','hint'));
      if(focusHeading)focus();
      return;
    }
    const card=el('section',undefined,'learning-card diagnostic-scope');
    const ai=config.subject==='ai_literacy';
    const courseCategories=graph.edition?.courseCategories;
    const modes=ai?aiModes:courseCategories?{...stageModes,grade:'按课程类别'}:stageModes;
    if(!Object.hasOwn(modes,config.mode))config.mode='grade';
    titled('按范围筛查',ai?'单知识点和按维度诊断可回溯先修知识，整学段筛查覆盖 12 个知识点。':courseCategories?'可按实际册名或课程类别筛查，单点和整章可沿先修知识追查。':'整册和整年级按范围出题，单点和整章可沿先修知识追查。',card);
    if(config.subject==='science'&&config.grade===9)card.append(el('p','九年级下册采用 2013 审定旧版，仅收录与前五册不重复的内容。','hint'));
    const scope=el('div',undefined,'actions');
    scope.setAttribute('role','group');scope.setAttribute('aria-label','诊断方式');
    for(const [key,label] of Object.entries(modes)) {
      const control=button(label,()=>changeControl('scope-'+key,()=>{config.mode=key;}),'filter-pill');
      control.id='scope-'+key;control.setAttribute('aria-pressed',String(config.mode===key));scope.append(control);
    }
    card.append(scope);
    const strip=el('div',undefined,'curriculum-controls');
    const drop=(wrapper,id,label,choices,value,change)=>wrapper.append(dropdown(id,label,choices,value,v=>changeControl(id,()=>change(v))));
    drop(strip,'full-grade',ai?'学段':courseCategories?'课程类别':'年级或模块',grades.map(v=>[v,gradeName(v,all.find(t=>t.grade===v))]),config.grade,
      v=>Object.assign(config,{grade:Number(v),volume:'',chapter:'',goal:''}));
    if(!ai&&config.mode!=='grade')drop(strip,'full-volume','册次',volumes.map(v=>[v,v]),config.volume,
      volume=>Object.assign(config,{volume,chapter:'',goal:''}));
    if(config.mode==='topic'||config.mode==='chapter')drop(strip,'full-chapter',ai?'素养维度':'章或单元',chapters.map(v=>[v,ai?v.slice(config.volume.length+1):v]),config.chapter,
      chapter=>Object.assign(config,{chapter,goal:''}));
    if(config.mode==='topic')drop(strip,'full-goal','目标知识点',inChapter.map(t=>[t.id,t.name]),config.goal,v=>{config.goal=v;});
    card.append(strip);
    const settings=el('details',undefined,'diagnostic-settings');settings.open=settingsOpen;
    settings.append(el('summary','高级设置'));
    settings.addEventListener('toggle',()=>{if(settings.isConnected)settingsOpen=settings.open;});
    const options=el('div',undefined,'curriculum-controls');
    if(!ai&&!courseCategories)drop(options,'full-progress','学习进度',[['上','只测上册或全一册'],['全','已学完整范围']],config.progress,v=>{config.progress=v;});
    drop(options,'full-confirm','确认题数',[2,3,5].map(v=>[v,v+' 道']),config.confirm,v=>{config.confirm=Number(v);});
    const capWrap=el('div'),label=el('label','题量上限'),cap=el('input');
    label.htmlFor='full-limit';cap.id='full-limit';cap.type='number';cap.min='2';cap.max='150';cap.value=String(config.limit);
    function saveLimit() {config.limit=Math.max(2,Math.min(150,Math.trunc(Number(cap.value))||40));}
    cap.addEventListener('change',()=>{saveLimit();cap.value=String(config.limit);});
    capWrap.append(label,cap);options.append(capWrap);settings.append(options);card.append(settings);
    const targets=selectTargets(graph,goal.id,config.mode,config.progress);
    card.append(el('p','本轮范围 · '+targets.length+' 个目标知识点','hint'));
    const actions=el('div',undefined,'actions');
    function begin(demo) {saveLimit();start(targets,demo);}
    const primary=button('开始诊断',()=>draft
      ? confirmAction('开始新的一轮？','新一轮会覆盖这个档案的未完成诊断。','开始新一轮',()=>begin(false))
      : begin(false),'primary');
    primary.id='start-diagnosis';
    const demo=button('模拟诊断',()=>begin(true));
    primary.disabled=demo.disabled=!targets.length;
    actions.append(primary,demo);card.append(actions);panel.append(card);
    if(focusHeading)focus();
  }
  function options() {
    return {limit:config.limit,confirm:config.confirm,mode:config.mode,seed,avoid};
  }
  function start(targets,demo) {
    clearRun();
    seed=makeId();
    runId=makeId();
    profile=getActive();
    try {
      avoid=readStudy().runs.filter(r=>r.profile===profile&&r.subjectId===config.subject)
        .slice(-6).flatMap(r=>r.answers.map(a=>a.questionId).filter(Boolean));
    } catch {avoid=[];}
    demonstration=demo;
    session=startSession(graph,targets,options());
    if(demo) {
      let item, i=0;
      while((item=E.nextItem(graph,session))) {
        const result=i++<2?'wrong':'correct';
        record(item,result,result==='correct'?asText(item.question.answer):'模拟错误');
      }
    }
    renderRun();
  }
  function record(item,verdict,value) {
    const question=item.question;
    session=applyResult(graph,session,item,verdict,value);
    records.push({
      id:item.topicId,index:item.attempt,questionId:question.id,revision:questionRevision(question.id),name:nodeName(item.topicId),prompt:question.prompt,
      answer:asText(question.answer),choices:question.choices,figure:question.figure,hideChoiceText:question.hideChoiceText,questionType:question.type,
      questionSpec:questionSpec(question),explanation:question.explanation,value,
      correct:verdict==='skip'?null:verdict==='correct',
    });
  }
  function replay(entries) {
    const targets=session.targets;
    const next=startSession(graph,targets,options());
    session=next;
    records=[];
    manualValue=undefined;
    for(const entry of entries) {
      const item=E.nextItem(graph,session);
      if(!item||item.question.id!==entry.questionId)break;
      record(item,entry.correct===null?'skip':entry.correct?'correct':'wrong',entry.value);
    }
    if(saved) {
      try {updateStudy(state=>{state.runs=state.runs.filter(r=>r.id!==runId);});}
      catch {panel.append(el('p','无法更新本机记录，请导出当前报告。','error'));}
      saved=false;
    }
    renderRun();
  }
  function resultPayload(report) {
    const goal=graph.byId[config.goal];
    const ai=config.subject==='ai_literacy';
    const modes=ai?aiModes:stageModes;
    let unit=modes[config.mode]+' · '+goal.name;
    if(ai)unit=goal.chapter+' · '+(config.mode==='topic'?goal.name:config.mode==='chapter'?goal.domain:modes.grade);
    if(graph.edition?.courseCategories&&config.mode==='grade')unit='按课程类别 · '+gradeName(goal.grade,goal);
    if(config.subject==='science'&&goal.grade===9&&goal.semester==='下')unit=volumeOf(goal)+' · '+unit;
    return {
      version:2,id:runId,subject:subjects[config.subject],subjectId:config.subject,profile,bank:'curriculum',
      goal:config.goal,grade:config.grade,unit,
      scopeMode:config.mode,progress:config.progress,confirm:config.confirm,questionLimit:config.limit,edition:config.edition,
      saved:new Date().toISOString(),results:report.results,studyNext:report.studyNext,answers:report.answers,chapters:report.chapters,
      source:'xiaoyang111222/cn-math-taxonomy',license:'CC BY-NC 4.0',
    };
  }
  function renderResult() {
    const report=summarizeAsReport(graph,session,records), payload=resultPayload(report);
    const overview=el('section',undefined,'learning-card report-overview');
    const answered=records.filter(row=>row.value!==null).length;
    titled('诊断结果 · '+(config.subject==='ai_literacy'?payload.unit:nodeName(config.goal)),demonstration?'模拟作答，结果仅供演示。':'本轮处理 '+records.length+' 道题。',overview);
    if(graph.edition)overview.append(el('p',graph.edition.label+' · 教材映射草稿','hint'));
    if(report.limitReached)overview.append(el('p','已到题量上限，未完成确认的知识点标为证据不足。','report-note'));
    panel.append(overview);
    if(!saved&&!demonstration) {
      try {
        updateStudy(state=>{
          state.runs=state.runs.filter(r=>r.id!==runId);state.runs.push(payload);
        });saved=true;
      }catch {panel.append(el('p','无法保存本机记录。可以导出报告。','error'));}
    }
    const summary=el('dl',undefined,'results');
    const counts=new Map();
    for(const row of report.results) counts.set(row.status,(counts.get(row.status)??0)+1);
    const metrics=[['已答题数',answered,'answered'],['薄弱',counts.get('薄弱')??0,'weak'],
      ['不稳',counts.get('表现不稳')??0,'shaky'],['已掌握',counts.get('已掌握')??0,'mastered'],
      ['未测',counts.get('未测')??0,'unknown']];
    if(counts.has('证据不足'))metrics.push(['证据不足',counts.get('证据不足'),'unknown']);
    for(const [status,count,tone] of metrics) {
      const item=el('div',undefined,'metric-'+tone);
      item.append(el('dt',status),el('dd',String(count)));summary.append(item);
    }
    overview.append(summary);
    function appendTopicGroup(title,ids) {
      if(!ids.length)return;
      const group=el('section',undefined,'learning-card report-topics');
      group.append(el('h3',title));
      for(const id of ids) {
        const topic=graph.byId[id];
        const details=el('details');
        details.append(el('summary',topic.name));
        if(topic.description)details.append(el('p',topic.description));
        if(topic.root_reason)details.append(el('p','起点依据 · '+topic.root_reason));
        if(topic.mastery_criteria?.length)details.append(el('p','掌握标准 · '+asText(topic.mastery_criteria)));
        details.append(button('在图谱中查看',()=>{linkTopic(id);switchView('graph');}));
        group.append(details);
      }
      panel.append(group);
    }
    const weakIds=new Set(report.results.filter(row=>row.status==='薄弱').map(row=>row.id));
    appendTopicGroup('优先检查的薄弱根因',report.roots.map(root=>root.id).filter(id=>weakIds.has(id)));
    appendTopicGroup('表现不稳的知识点',report.results.filter(row=>row.status==='表现不稳').map(row=>row.id));
    const pathCard=el('section',undefined,'learning-card report-path');
    pathCard.append(el('h3','建议补学顺序'));
    const route=el('ol');
    for(const item of report.studyNext.slice(0,60)) route.append(el('li',item.name+' · '+item.suggestion));
    pathCard.append(route.children.length?route:el('p','本轮没有定位到需要优先补学的已确认知识点。','hint'));
    if(report.studyNext.length>60)pathCard.append(el('p','其余学习路径可在 JSON 报告里查看。','hint'));
    panel.append(pathCard);
    const chapters=el('details',undefined,'review');
    chapters.append(el('summary','按章节查看结果'),...report.chapters.map(c=>
      el('p',(c.label||'未分章')+' · 薄弱 '+c.weakIds.filter(id=>report.results.find(r=>r.id===id)?.status==='薄弱').length+
        ' · 不稳 '+c.shaky+' · 范围内 '+c.total)));
    const topics=el('details',undefined,'review');
    topics.append(el('summary','查看知识点状态'),...report.results.map(row=>el('p',row.name+' · '+row.status)));
    panel.append(chapters,topics);
    if(session.targets.length===1){
      const target=graph.byId[session.targets[0]];
      const diagram=localGraph(graph,target,1);
      const figure=el('details',undefined,'review graph-diagram-wrap');
      figure.append(el('summary','展开补学关系图'),drawGraph(diagram.nodes,diagram.edges,id=>{
        linkTopic(id);switchView('graph');
      }));
      panel.append(figure);
    }
    const corrections=el('details',undefined,'review'), list=el('ol');
    corrections.append(el('summary','答题记录与更正'));
    for(const [index,item] of records.entries()){
      const entry=el('li',item.prompt);
      const figure=figureImage(item.figure,'题目附图');
      if(figure)entry.append(figure);
      for(const option of item.choices??[]){
        const visual=figureImage(option.figure,'选项 '+option.key+' 附图');
        if(visual)entry.append(el('span',option.key),visual);
      }
      entry.append(el('span','作答 '+asText(item.value??'跳过')+' · 参考 '+asText(item.answer)),
        el('span',item.correct===null?'证据不足':item.correct?'正确':'错误'));
      if(item.explanation)entry.append(el('span',item.explanation));
      if(!demonstration && item.correct!==null)entry.append(button(item.correct?'改判为错':'改判为对',()=>
        confirmAction('更正判定？','系统会重算出题路径。路径变化后需补做后续题目。','更正',()=>
          replay(records.map((r,i)=>i===index?{...r,correct:!r.correct}:r)))));
      list.append(entry);
    }
    corrections.append(list);panel.append(corrections);
    const controls=el('div',undefined,'actions');
    const print=button('打印报告',()=>printWithFigures(panel,print));
    controls.append(button('重新诊断',()=>{clearRun();renderStart();},'primary'),
      button('导出 JSON',()=>download(payload,'课堂诊断报告.json')),print);
    overview.append(controls);
  }
  function renderQuestion(item) {
    const question=item.question;
    const count=E.needConfirm(graph,session,item.topicId);
    titled(nodeName(item.topicId),(session.targets.includes(item.topicId)?'目标知识点':'先修知识点')+
      ' · 本点第 '+item.attempt+' 题 · 掌握确认 '+count+' 题 · 已处理 '+records.length+' / '+config.limit);
    panel.append(el('p',question.prompt,'question-prompt'));
    const figure=figureImage(question.figure,'题目附图');
    if(figure)panel.append(figure);
    function advance(verdict,value) {
      record(item,verdict,value);
      manualValue=undefined;
      renderRun();
    }
    if(manualValue!==undefined) {
      panel.append(el('p','参考答案 · '+asText(question.answer),'support'));
      if(question.explanation)panel.append(el('p',question.explanation));
      const controls=el('div',undefined,'actions');
      controls.append(button('我的答案正确',()=>advance('correct',manualValue),'primary'),
        button('还没掌握',()=>advance('wrong',manualValue)),button('暂时跳过',()=>advance('skip',null)));
      panel.append(controls);return;
    }
    const form=el('form',undefined,'quiz-form');
    const error=el('p','', 'error');error.setAttribute('role','alert');
    let userInput;
    if(question.choices?.length) {
      const choices=el('fieldset',undefined,'choices');choices.append(el('legend','选择答案'));
      for(const option of question.choices) {
        const radio=el('input');radio.type='radio';radio.name='opt';radio.value=option.key;
        const label=el('label',undefined,'choice');
        const visual=figureImage(option.figure,'选项 '+option.key+' 附图');
        label.append(radio,el('span',option.key+' '+asText(question.hideChoiceText&&visual?'':option.text)));
        if(visual)label.append(visual);
        choices.append(label);
      }
      form.append(choices);userInput=()=>form.querySelector('input:checked')?.value??'';
    } else {
      const label=el('label','你的答案');label.htmlFor='curriculum-answer';
      const input=el('input');input.id=label.htmlFor;input.autocomplete='off';
      form.append(label,input);userInput=()=>input.value.trim();
      const hint=answerHint(question);
      if(hint){
        const guidance=el('p',hint,'hint');
        guidance.id='curriculum-answer-help';input.setAttribute('aria-describedby',guidance.id);
        form.append(guidance);
      }
    }
    const controls=el('div',undefined,'actions');
    const submit=el('button','提交答案','primary');submit.type='submit';
    controls.append(submit,button('暂时跳过',()=>advance('skip',null)));
    if(records.length)controls.append(button('撤销上一题',()=>replay(records.slice(0,-1))));
    form.append(error,controls);
    form.addEventListener('submit',event=>{
      event.preventDefault();const value=userInput();
      if(!value){error.textContent='请填写或选择答案。';return;}
      const inputError=answerInputError(question,value);
      if(inputError){error.textContent=inputError;return;}
      const verdict=assessValue(question,value);
      if(verdict==='manual') {manualValue=value;renderRun();}
      else advance(verdict,value);
    });
    if(question.type==='self')controls.append(button('先看参考答案',()=>{manualValue='';renderRun();}));
    panel.append(form);
  }
  function renderRun() {
    persistDraft();
    panel.replaceChildren();
    const item=E.nextItem(graph,session);
    panel.classList.toggle('question-card',Boolean(item));
    if(item)renderQuestion(item);else renderResult();
    focus();
  }

  async function render(view, demoOnEntry=false) {
    clearHomeRoute();
    const ticket=++request;
    panel.replaceChildren(el('p','正在读取本地课程数据…','hint'));
    try {
      if(view==='index') {
        const subject=indexFilters.subject;
        const id=savedEdition(subject);
        const [index,edition]=await Promise.all([getIndex(),getEdition(subject,id)]);
        if(ticket!==request)return;
        db=index;
        panel.replaceChildren();
        const topics=edition?db.topics.filter(topic=>Object.hasOwn(edition.entries,topic.id)).map(topic=>projectTopic(topic,edition)):db.topics;
        mountTopicIndex({panel,topics,el,button,filters:indexFilters,courseCategories:edition?.courseCategories,
          editionControl:editionPicker({el,id:'index-edition',subject,value:id,
            change:value=>changeEdition(subject,value,()=>{indexFilters.page=1;indexFilters.grade='';render('index');})}),
          changeSubject:()=>render('index'),openTopic:(id,next)=>{
          linkTopic(id);
          config.mode='topic';
          ui.switchCourseView(next);
        }});
        focus();
        return;
      }
      if(session&&profile!==getActive())clearRun();
      const id=demoOnEntry?'':editionOverride??(view==='diagnose'&&session?config.edition:savedEdition(config.subject));
      editionOverride=undefined;
      const selected = await getGraph(config.subject,id);
      if(ticket!==request)return;
      ({graph,db}=selected);
      config.edition=selected.edition?.id??'';
      if(view==='home'){panel.replaceChildren();renderHome();focus();return;}
      if (view==='graph') { panel.replaceChildren();renderGraph();focus();return; }
      if(demoOnEntry) {
        const goal=graph.byId[config.goal]??graph.topics[0];
        config.goal=goal.id;config.mode='topic';
        start([goal.id],true);
      } else if(session) renderRun();
      else renderStart();
    } catch(error) {
      if(ticket!==request)return;
      panel.replaceChildren(el('h2','暂时无法打开课程数据'),el('p',error.message,'error'),
        button('重新加载',()=>render(view)));
    }
  }
  return {render,retest,clearRun,hasPending:()=>Boolean(session&&graph&&records.length&&!demonstration&&E.nextItem(graph,session)),
    cancelRender:()=>{clearHomeRoute();request++;}};
}
