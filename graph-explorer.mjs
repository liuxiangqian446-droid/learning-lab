import { subjects, gradeName, graphSubject, normalizeChapter, volumeOf, asText } from './curriculum-model.mjs?v=9';
import { inEdition, topicStage } from './catalog-editions.mjs?v=6';

const stageLabels={all:'全部',primary:'小学',junior:'初中',senior:'高中'};
const topicTypes={conceptual:'概念知识',procedural:'程序性技能',factual:'事实知识',metacognitive:'元认知知识'};
const chineseGrades=['','一','二','三','四','五','六','七','八','九'];
const svgNamespace='http://www.w3.org/2000/svg';

function volumeLabel(topic) {
  if(topic.catalog)return topic.catalog.volume;
  return chineseGrades[topic.grade]
    ? chineseGrades[topic.grade]+'年级'+({上:'上册',下:'下册',全:'全一册'}[topic.semester]??'')
    : volumeOf(topic);
}
function shortChapter(topic) {
  const title=normalizeChapter(topic);
  return title.startsWith(volumeOf(topic)+' ')?title.slice(volumeOf(topic).length+1):title;
}
function svg(tag, attributes={}) {
  const item=document.createElementNS(svgNamespace,tag);
  for(const [key,value] of Object.entries(attributes)) item.setAttribute(key,String(value));
  return item;
}

export function graphLayout(graph, center, depth) {
  const seen=new Map([[center,0]]);
  const queue=[center];
  for(let i=0;i<queue.length;i++) {
    const id=queue[i], level=seen.get(id);
    if(depth!==Infinity && level>=depth)continue;
    for(const edge of graph.prereqs[id]??[]) {
      if(!seen.has(edge.id)) { seen.set(edge.id,level+1);queue.push(edge.id); }
    }
  }
  const previous=queue.slice(1,81), next=(graph.dependents[center]??[]).slice(0,18);
  const selected=new Set([center,...previous]);
  const columns=new Map([[center,0]]);
  function upperLevel(id) {
    if(columns.has(id))return columns.get(id);
    const children=(graph.dependents[id]??[]).filter(edge=>selected.has(edge.id));
    const minimum=children.length ? Math.min(...children.map(edge=>upperLevel(edge.id)))-1 : -seen.get(id);
    columns.set(id,minimum);
    return minimum;
  }
  for(const id of previous)upperLevel(id);
  for(const edge of next)if(!selected.has(edge.id))columns.set(edge.id,1);
  const rows=new Map();
  for(const [id,level] of columns) {
    if(!rows.has(level))rows.set(level,[]);
    rows.get(level).push(id);
  }
  const levels=[...rows.keys()].sort((a,b)=>a-b);
  const width=Math.max(640,...[...rows.values()].map(row=>row.length*155+36));
  const height=Math.max(480,levels.length*110+80);
  const nodes=new Map();
  for(const [index,level] of levels.entries()) {
    const row=rows.get(level);
    const y=height/2+(index-(levels.length-1)/2)*Math.min(106,(height-98)/Math.max(1,levels.length-1));
    const step=Math.min(180,(width-160)/Math.max(1,row.length-1));
    row.forEach((id,position)=>nodes.set(id,{x:width/2+(position-(row.length-1)/2)*step,y}));
  }
  const edges=[...selected].flatMap(child=>(graph.prereqs[child]??[]).filter(edge=>selected.has(edge.id))
    .map(edge=>({from:edge.id,to:child,strength:edge.strength})));
  edges.push(...next.filter(edge=>!selected.has(edge.id)).map(edge=>({from:center,to:edge.id,strength:edge.strength})));
  return {width,height,nodes,edges,trimmed:queue.length-1>previous.length||(graph.dependents[center]??[]).length>next.length};
}

function draw(container, graph, topic, depth, select, zoomValue, count) {
  const layout=graphLayout(graph,topic.id,depth);
  const drawing=svg('svg',{class:'explore-drawing',role:'group','aria-label':'可点击的先修关系图'});
  const definitions=svg('defs');
  for(const style of ['hard','soft']) {
    const marker=svg('marker',{id:'explore-arrow-'+style,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'});
    marker.append(svg('path',{d:'M 0 0 L 10 5 L 0 10 Z',class:'arrow-'+style}));
    definitions.append(marker);
  }
  drawing.append(definitions);
  for(const edge of layout.edges) {
    const from=layout.nodes.get(edge.from),to=layout.nodes.get(edge.to);
    const top=from.y+18, bottom=to.y-20, mid=top+(bottom-top)*.45;
    const style=edge.strength==='soft'?'soft':'hard';
    drawing.append(svg('path',{d:`M ${from.x} ${top} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${bottom}`,
      class:'explore-edge explore-edge-'+style,'marker-end':'url(#explore-arrow-'+style+')'}));
  }
  for(const [id,{x,y}] of layout.nodes) {
    const row=graph.byId[id], active=id===topic.id;
    const group=svg('g',{role:'button',tabindex:0,'aria-label':row.name,'aria-pressed':active,transform:`translate(${x} ${y})`,
      class:'explore-node node-'+(active?'current':topicStage(row))});
    const title=svg('title');title.textContent=row.name;
    const text=svg('text',{y:5,'text-anchor':'middle'});
    text.textContent=row.name.length>8?row.name.slice(0,7)+'…':row.name;
    group.append(title,svg('rect',{x:-67,y:-18,width:134,height:36,rx:7}),text);
    group.addEventListener('click',()=>select(id,'node'));
    group.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' ') {event.preventDefault();select(id,'node',true);}
    });
    drawing.append(group);
  }
  let factor=1, x=0, y=0, drag=null;
  function update() {
    drawing.setAttribute('viewBox',[x,y,layout.width/factor,layout.height/factor].join(' '));
    zoomValue.textContent=Math.round(factor*100)+'%';
  }
  function zoom(delta, rx=.5, ry=.5) {
    const old=factor;
    factor=Math.max(.5,Math.min(3,factor+delta));
    x+=rx*(layout.width/old-layout.width/factor);
    y+=ry*(layout.height/old-layout.height/factor);
    update();
  }
  drawing.addEventListener('wheel',event=>{
    event.preventDefault();
    const rect=drawing.getBoundingClientRect();
    zoom(event.deltaY<0?.15:-.15,(event.clientX-rect.x)/rect.width,(event.clientY-rect.y)/rect.height);
  },{passive:false});
  drawing.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('[role="button"]'))return;
    drawing.setPointerCapture(event.pointerId);
    drag={cx:event.clientX,cy:event.clientY,x,y};
    drawing.classList.add('is-panning');
  });
  drawing.addEventListener('pointermove',event=>{
    if(!drag)return;
    const scale=Math.min(drawing.clientWidth/layout.width,drawing.clientHeight/layout.height)*factor;
    if(!scale)return;
    x=drag.x-(event.clientX-drag.cx)/scale;y=drag.y-(event.clientY-drag.cy)/scale;update();
  });
  drawing.addEventListener('lostpointercapture',()=>{drag=null;drawing.classList.remove('is-panning');});
  container.replaceChildren(drawing);
  count.textContent=layout.nodes.size+' 个知识点 · '+layout.edges.length+' 条先修'+(layout.trimmed?' · 已限制画布节点数量':'');
  update();
  return {zoom,fit:()=>{factor=1;x=0;y=0;update();}};
}

export function mountGraphExplorer({panel, graph, db, subject, goal, el, button, changeSubject, editionControl, onSelect, diagnose, openRelated}) {
  const ai=subject==='ai_literacy';
  const nodes=graph.topics.filter(row=>!row.external&&graphSubject(row)===subject&&inEdition(row,graph.edition));
  const preferred=graph.byId[goal] ?? (subject==='math'&&!graph.edition?graph.byId.cnm_221:null) ?? nodes[0];
  if(!preferred){panel.append(el('h2','这个学科暂无图谱'));return;}
  let selected=preferred, depth=2, stage='all', degree='', domain='', canvas;
  const openVolumes=new Set(),openChapters=new Set();
  function keys(topic) {
    const key=topic.grade+'|'+volumeOf(topic);
    return [key,key+'|'+normalizeChapter(topic)];
  }
  function openPath(topic) {const [volume,chapter]=keys(topic);openVolumes.add(volume);openChapters.add(chapter);}
  openPath(selected);

  const explorer=el('section',undefined,'graph-explorer');
  const title=el('div',undefined,'explore-title');
  const heading=el('h2','知识图谱');
  const subjectSelect=el('select');subjectSelect.setAttribute('aria-label','学科');
  function fillSelect(control, choices, value) {
    control.replaceChildren();
    for(const [key,name] of choices) {
      const option=el('option',name);option.value=String(key);control.add(option);
    }
    control.value=String(value);
  }
  fillSelect(subjectSelect,Object.entries(subjects),subject);
  subjectSelect.addEventListener('change',()=>changeSubject(subjectSelect.value));
  title.append(heading,subjectSelect);
  if(editionControl)title.append(editionControl);
  const mobile=el('div',undefined,'explore-mobile-tabs');
  const layout=el('div',undefined,'explore-layout');
  const rail=el('aside',undefined,'explore-directory');rail.setAttribute('aria-label','知识点目录');
  const controls=el('div',undefined,'directory-controls');
  controls.append(el('h3','知识点目录'));
  const search=el('input');search.type='search';search.setAttribute('aria-label','搜索知识点');search.placeholder='搜索名称、章节或编号';
  search.autocomplete='off';controls.append(search);
  const stages=el('div',undefined,'explore-stage-tabs');
  const stageButtons=Object.entries(stageLabels).filter(([key])=>key==='all'||nodes.some(row=>topicStage(row)===key)).map(([key,name])=>{
    const control=button(name,()=>{
      stage=key;degree='';updateFilters();renderDirectory();
    },'explore-chip stage-'+key);
    control.dataset.stage=key;return control;
  });
  stages.append(...stageButtons);
  const filters=el('div',undefined,'directory-filters');
  const courseCategories=graph.edition?.courseCategories;
  const year=el('select'),area=el('select');year.setAttribute('aria-label',courseCategories?'课程类别':'年级');area.setAttribute('aria-label','领域');
  if(!ai)filters.append(year);
  if(ai)area.setAttribute('aria-label','素养维度');
  filters.append(area);controls.append(stages,filters);
  const found=el('p',undefined,'directory-count');found.setAttribute('aria-live','polite');controls.append(found);
  const list=el('div',undefined,'directory-list');rail.append(controls,list);

  const middle=el('section',undefined,'explore-center');middle.setAttribute('aria-label','图谱画布');
  const toolbar=el('div',undefined,'explore-toolbar');
  const layers=el('div',undefined,'explore-tools');
  layers.append(el('span','上溯','explore-tool-label'));
  for(const [value,name] of [[1,'1 层'],[2,'2 层'],[3,'3 层'],[Infinity,'全部']]) {
    const tool=button(name,()=>{depth=value;renderCanvas();},'explore-chip');
    tool.dataset.depth=String(value);layers.append(tool);
  }
  const zooms=el('div',undefined,'explore-tools');
  const zoomValue=el('span','100%','explore-zoom-value');zoomValue.setAttribute('aria-label','当前缩放');
  const minus=button('−',()=>canvas.zoom(-.25),'explore-icon'), plus=button('+',()=>canvas.zoom(.25),'explore-icon');
  minus.setAttribute('aria-label','缩小');plus.setAttribute('aria-label','放大');
  const fit=button('适配',()=>canvas.fit(),'explore-icon');
  fit.setAttribute('aria-label','适配画面');
  zooms.append(minus,zoomValue,plus,fit);toolbar.append(layers,zooms);
  const view=el('div',undefined,'explore-canvas');
  const legend=el('div',undefined,'explore-legend');
  for(const [key,name] of [['primary','小学'],['junior','初中'],['senior','高中'],['current','当前'],['hard','硬先修'],['soft','软先修']]) {
    const item=el('span',undefined,'legend-item');
    item.append(el('i',undefined,'legend-'+key),document.createTextNode(name));
    legend.append(item);
  }
  const count=el('p',undefined,'explore-node-count');
  middle.append(toolbar,view,legend,count);
  const detail=el('aside',undefined,'explore-detail');detail.setAttribute('aria-label','知识点详情');

  function setMobile(next) {
    explorer.dataset.mobile=next;
    if(next==='directory')requestAnimationFrame(revealSelectedTopic);
    for(const control of mobile.children) control.setAttribute('aria-pressed',String(control.dataset.pane===next));
  }
  for(const [key,name] of [['directory','目录'],['canvas','图谱'],['detail','详情']]) {
    const control=button(name,()=>setMobile(key),'explore-chip');control.dataset.pane=key;mobile.append(control);
  }
  layout.append(rail,middle,detail);explorer.append(title,mobile,layout);panel.append(explorer);
  setMobile('canvas');

  function revealSelectedTopic() {
    const active=list.querySelector('[aria-current="true"]');
    if(!active||!list.clientHeight)return;
    const bounds=list.getBoundingClientRect();
    const item=active.getBoundingClientRect();
    if(item.top<bounds.top||item.bottom>bounds.bottom) {
      list.scrollTop+=item.top-bounds.top-(list.clientHeight-item.height)/2;
    }
  }
  function updateFilters() {
    const visible=nodes.filter(row=>stage==='all'||topicStage(row)===stage);
    const grades=[...new Set(visible.map(row=>row.grade))].sort((a,b)=>a-b);
    const domains=[...new Set(visible.map(row=>row.domain).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
    if(!domains.includes(domain))domain='';
    fillSelect(year,[['',courseCategories?'全部类别':'全部年级'],...grades.map(value=>[value,gradeName(value,visible.find(row=>row.grade===value))])],degree);
    fillSelect(area,[['',ai?'全部维度':'全部领域'],...domains.map(value=>[value,value])],domain);
    for(const control of stageButtons)control.setAttribute('aria-pressed',String(control.dataset.stage===stage));
  }
  function renderDirectory() {
    const term=search.value.trim().toLowerCase();
    const matches=nodes.filter(row=>(stage==='all'||topicStage(row)===stage)&&(!degree||row.grade===Number(degree))&&
      (!domain||row.domain===domain)&&(!term||[row.name,row.id,row.chapter].some(value=>asText(value).toLowerCase().includes(term))));
    found.textContent='显示 '+matches.length.toLocaleString()+' / '+nodes.length.toLocaleString();
    const groups=new Map();
    for(const row of matches.slice().sort((a,b)=>a.grade-b.grade)) {
      const [volume,chapter]=keys(row);
      if(!groups.has(volume))groups.set(volume,{name:volumeLabel(row),chapters:new Map(),count:0});
      const group=groups.get(volume);group.count++;
      if(!group.chapters.has(chapter))group.chapters.set(chapter,{name:shortChapter(row),nodes:[]});
      group.chapters.get(chapter).nodes.push(row);
    }
    const scroll=list.scrollTop;
    list.replaceChildren();
    for(const [key,group] of groups) {
      const book=el('details',undefined,'directory-book');
      const summary=el('summary');
      summary.append(el('strong',group.name),el('span',String(group.count),'node-tally'));
      book.append(summary);book.open=Boolean(term)||openVolumes.has(key);
      book.addEventListener('toggle',()=>{
        if(!term&&book.isConnected)book.open?openVolumes.add(key):openVolumes.delete(key);
      });
      for(const [chapterKey,chapter] of group.chapters) {
        const group=el('details',undefined,'directory-chapter');
        group.append(el('summary',chapter.name));
        group.open=Boolean(term)||openChapters.has(chapterKey);
        group.addEventListener('toggle',()=>{
          if(!term&&group.isConnected)group.open?openChapters.add(chapterKey):openChapters.delete(chapterKey);
        });
        for(const row of chapter.nodes) {
          const control=button(row.name,()=>choose(row.id,'directory',true),'directory-topic');
          control.dataset.topic=row.id;
          control.title=row.name;
          if(row.id===selected.id)control.setAttribute('aria-current','true');
          group.append(control);
        }
        book.append(group);
      }
      list.append(book);
    }
    if(!matches.length)list.append(el('p','没有找到匹配项。可尝试清空筛选。','explore-empty'));
    list.scrollTop=scroll;
  }
  function renderCanvas() {
    for(const item of layers.querySelectorAll('button'))item.setAttribute('aria-pressed',String(Number(item.dataset.depth)===depth));
    canvas=draw(view,graph,selected,depth,choose,zoomValue,count);
  }
  function renderDetails() {
    detail.replaceChildren();
    const title=el('h3',selected.name);title.id='explore-topic-title';
    const meta=el('p',undefined,'explore-topic-meta');
    meta.append(el('span',stageLabels[topicStage(selected)],'topic-stage stage-'+topicStage(selected)),el('code',selected.id));
    detail.append(title,meta,button('诊断这个知识点',()=>diagnose(selected),'explore-diagnose'));
    if(!inEdition(selected,graph.edition))detail.append(el('p','此先修点尚无本教材的映射，诊断时使用主目录。','hint'));
    const data=el('dl',undefined,'explore-topic-facts');
    for(const [label,value] of [[ai?'学段':courseCategories?'册次':'年级／册次',volumeLabel(selected)],[ai?'素养维度':'领域',selected.domain],
      ['类型',topicTypes[selected.type]],['章节',ai?null:selected.chapter]]) {
      if(!value)continue;
      const row=el('div');row.append(el('dt',label),el('dd',value));data.append(row);
    }
    detail.append(data);
    const related=db.crossLinks.get(selected.id);
    if(related?.length){
      const links=el('section',undefined,'explore-reference');
      links.append(el('h4','跨学科关联'),el('p','用于拓展阅读，不参与先修回溯。','relation-reason'));
      for(const topic of related){
        const name=subjects[graphSubject(topic)]+' · '+gradeName(topic.grade,topic)+' · '+topic.name;
        links.append(button(name,()=>openRelated(topic),'explore-plain'));
      }
      detail.append(links);
    }
    if(selected.catalog?.note)detail.append(el('p',selected.catalog.note,'hint'));
    if(selected.description)detail.append(el('p',selected.description,'topic-description'));
    if(selected.root_reason)detail.append(el('h4','起点依据'),el('p',selected.root_reason,'relation-reason'));
    if(selected.mastery_criteria?.length) {
      const list=el('ul',undefined,'topic-mastery');
      for(const criterion of selected.mastery_criteria)list.append(el('li',asText(criterion)));
      detail.append(el('h4','掌握标准'),list);
    }
    const standards=el('details',undefined,'explore-reference');
    if(selected.standards?.length) {
      standards.open=true;standards.append(el('summary',ai?'人工智能素养框架':'课程标准'));
      for(const mapping of selected.standards) {
        const entry=db.standards.get(mapping.id);
        const item=el('div',undefined,'reference-entry');
        item.append(el('code',mapping.id),el('p',asText(entry?.text??entry?.content??entry?.description??'')));
        const note=[entry?.page_or_ref,entry?.verbatim===false?'课标转述':''].filter(Boolean).join(' · ');
        if(note)item.append(el('small',note));standards.append(item);
      }
      detail.append(standards);
    }
    const relations=el('details',undefined,'explore-reference');
    relations.append(el('summary','全部直接关系'));
    const addRelations=(title,edges)=>{
      relations.append(el('h4',title));
      if(!edges.length)relations.append(el('p','暂无记录。'));
      for(const edge of edges) {
        const row=db.byId.get(edge.id);
        if(row)relations.append(button(row.name,()=>choose(row.id,'detail'),'explore-plain'));
        if(edge.reason)relations.append(el('p',edge.reason,'relation-reason'));
      }
    };
    addRelations('先修知识',graph.prereqs[selected.id]??[]);
    addRelations('后继知识',graph.dependents[selected.id]??[]);
    detail.append(relations);
    if(selected.mathLinks?.length) {
      const maths=el('details',undefined,'explore-reference');maths.append(el('summary','相关数学知识'));
      for(const link of selected.mathLinks)maths.append(el('p',db.byId.get(link.topicId??link.id)?.name??link.name??link.reason??asText(link)));
      detail.append(maths);
    }
    if(selected.diagnostic_question?.question) {
      const sample=el('details',undefined,'explore-reference');
      sample.append(el('summary','查看样题'),el('p',selected.diagnostic_question.question),
        el('p','参考答案 '+asText(selected.diagnostic_question.answer)));
      detail.append(sample);
    }
  }
  function choose(id, origin, focus=false) {
    if(!graph.byId[id])return;
    selected=graph.byId[id];
    openPath(selected);onSelect(selected);renderDirectory();renderCanvas();renderDetails();
    detail.scrollTop=0;
    revealSelectedTopic();
    const smallScreen=window.matchMedia('(max-width: 760px)').matches;
    if(origin==='directory'&&smallScreen)setMobile('canvas');
    if(focus) {
      if(origin==='directory'&&!smallScreen)list.querySelector('[aria-current="true"]')?.focus();
      else view.querySelector('[aria-pressed="true"]')?.focus();
    }
  }
  search.addEventListener('input',renderDirectory);
  year.addEventListener('change',()=>{degree=year.value;renderDirectory();});
  area.addEventListener('change',()=>{domain=area.value;renderDirectory();});
  updateFilters();renderDirectory();renderCanvas();renderDetails();
  requestAnimationFrame(()=>requestAnimationFrame(revealSelectedTopic));
}
