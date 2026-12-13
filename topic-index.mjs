import { subjects, graphSubject, gradeName, normalizeChapter } from './curriculum-model.mjs?v=5';

const pageSize=24;

export function mountTopicIndex({panel,topics,el,button,filters,editionControl,changeSubject,openTopic,courseCategories}) {
  topics=topics.filter(topic=>!topic.external);
  const card=el('section',undefined,'learning-card');
  card.append(el('h2','知识点索引'),el('p','按学科和年级浏览，或搜索知识点名称、编号和章节。','support'));

  function field(id,label,control) {
    const wrap=el('div');
    const caption=el('label',label);caption.htmlFor=id;
    control.id=id;wrap.append(caption,control);
    return wrap;
  }
  function options(control,rows,value) {
    control.replaceChildren();
    for(const [key,name] of rows) {
      const option=el('option',name);option.value=key;control.add(option);
    }
    control.value=value;
  }

  const subject=el('select'),grade=el('select'),search=el('input');
  search.type='search';search.autocomplete='off';search.placeholder='例如：配方法、密度';search.value=filters.query;
  options(subject,[['','全部学科'],...Object.entries(subjects)],filters.subject);
  const controls=el('div',undefined,'index-filters');
  const ai=filters.subject==='ai_literacy';
  controls.append(field('index-subject','学科',subject),field('index-grade',ai?'学段':courseCategories?'课程类别':'年级或学段',grade),field('index-search','搜索知识点',search));
  if(editionControl)card.append(editionControl);
  const count=el('p',undefined,'hint');count.setAttribute('role','status');
  card.append(controls,count);
  const results=el('section',undefined,'learning-card index-results');results.setAttribute('aria-label','索引结果');
  const rows=el('ul',undefined,'tool-list');
  const empty=el('p','没有找到匹配的知识点，可以修改关键词或筛选条件。','hint');
  const pager=el('div',undefined,'actions index-pagination');
  const previous=button('上一页',()=>{filters.page--;renderResults();});
  const next=button('下一页',()=>{filters.page++;renderResults();});
  const current=el('span');
  current.setAttribute('aria-live','polite');
  pager.append(previous,current,next);results.append(rows,empty,pager);
  panel.append(card,results);

  function topicGrade(topic) {
    if(topic.subject==='ai_literacy')return 'ai-'+topic.grade;
    return !topic.catalog&&topic.grade>=10?'senior':String(topic.grade);
  }
  function subjectTopics() {
    return topics.filter(topic=>!filters.subject||graphSubject(topic)===filters.subject);
  }
  function renderGrades() {
    const grouped=new Map();
    for(const topic of subjectTopics()) {
      const key=topicGrade(topic);
      grouped.set(key,key==='senior'?'高中':gradeName(topic.grade,topic));
    }
    if(!grouped.has(filters.grade))filters.grade='';
    const order=key=>key.startsWith('ai-')?20+Number(key.slice(3)):key==='senior'?10:Number(key);
    const grades=[...grouped].sort(([a],[b])=>order(a)-order(b));
    if(!filters.subject)for(const pair of grades)if(pair[0].startsWith('ai-'))pair[1]+='（人工智能素养）';
    options(grade,[['',ai?'全部学段':courseCategories?'全部类别':'全部年级与学段'],...grades],filters.grade);
  }
  function renderResults() {
    const term=filters.query.trim().toLowerCase();
    const matches=subjectTopics().filter(topic=>(!filters.grade||topicGrade(topic)===filters.grade)&&
      (!term||[topic.name,topic.id,topic.chapter,topic.domain].some(text=>String(text??'').toLowerCase().includes(term))));
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));
    filters.page=Math.min(Math.max(1,filters.page),pages);
    count.textContent='共 '+matches.length.toLocaleString()+' 个知识点';
    const offset=(filters.page-1)*pageSize;
    rows.replaceChildren(...matches.slice(offset,offset+pageSize).map(topic=>{
      const item=el('li');
      const info=el('div');
      info.append(el('strong',topic.name),el('p',subjects[graphSubject(topic)]+' · '+normalizeChapter(topic)+' · '+topic.id,'hint'));
      const actions=el('div',undefined,'actions');
      actions.append(button('查看图谱',()=>openTopic(topic.id,'graph')),button('诊断',()=>openTopic(topic.id,'diagnose')));
      item.append(info,actions);return item;
    }));
    empty.hidden=Boolean(matches.length);
    pager.hidden=pages<=1;
    previous.disabled=filters.page<=1;
    next.disabled=filters.page>=pages;
    current.textContent=filters.page+' / '+pages+' 页';
  }

  subject.addEventListener('change',()=>{filters.subject=subject.value;filters.grade='';filters.page=1;changeSubject();});
  grade.addEventListener('change',()=>{filters.grade=grade.value;filters.page=1;renderResults();});
  search.addEventListener('input',()=>{filters.query=search.value;filters.page=1;renderResults();});
  renderGrades();renderResults();
}
