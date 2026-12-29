import { quickCheck, sliders } from './math-tools.mjs';
import { globalSearch } from './site-search.mjs';
import { E, subjects, getGraph, graphSubject, gradeName, normalizeChapter, questionSpec, asText, questionRevision } from './curriculum-model.mjs?v=9';
import { preferredEdition, editionChoices, inEdition } from './catalog-editions.mjs?v=6';
import { activeStudyProfile, wrongEntries, reviewWrong, updateStudy, planKey } from './study-store.mjs?v=10';

const labels={lit:'已点亮',weak:'薄弱',shaky:'可能粗心',review:'待巩固',unknown:'未测'};
const statuses={'已掌握':'lit','薄弱':'weak','两题均错':'weak','表现不稳':'shaky','需巩固':'review','证据不足':'review'};

export function learningEvidence(state,profile){
  const rows=new Map();
  const runs=state.runs.filter(r=>r.profile===profile).sort((a,b)=>Date.parse(a.saved)-Date.parse(b.saved));
  for(const run of runs){
    for(const result of run.results){
      const status=statuses[result.status];
      if(status)rows.set(result.id,{status,reason:result.status,at:Date.parse(run.saved)});
      else if(result.status==='快测答对'||result.status==='练习答对'){
        if(!rows.has(result.id))rows.set(result.id,{status:'review',reason:result.status+'，可再做诊断确认'});
      }
    }
  }
  const groups=new Map();
  for(const item of wrongEntries(state,profile)){
    const id=item.item.id;
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(item);
  }
  for(const [id,errors] of groups){
    const reviewedAt=Math.max(...errors.map(e=>state.reviews.find(r=>r.profile===profile&&r.key===e.key)?.at??0));
    const graduated=errors.every(e=>e.stage===4)&&reviewedAt>=(rows.get(id)?.at??0);
    const row=graduated?{status:'lit',reason:'该点错题已全部完成复测'}:
      rows.get(id)??{status:'review',reason:'错题待巩固'};
    row.due=errors.filter(e=>e.dueNow);
    row.pending=errors.filter(e=>e.stage<4);
    rows.set(id,row);
  }
  return rows;
}

export function renderTools(view,ui,state){
  const renderers={asn:quickCheck,slider:sliders,search:globalSearch,tree:studyView,improve:studyView,finals:studyView};
  if(!Object.hasOwn(renderers,view))return false;
  // Each navigation gets its own mount. A slow course request cannot replace a later page.
  const panel=ui.el('section',undefined,'study-tool '+view);
  ui.panel.append(panel);
  const local={...ui,panel};
  renderers[view](local,state,view).catch(error=>{
    panel.replaceChildren(ui.el('p','加载失败，'+error.message,'error'),ui.button('重试',ui.refresh));
  });
  return true;
}

async function studyView(ui,state,kind){
  const {el,button,panel,profile}=ui;
  const child=activeStudyProfile(state);
  const evidence=learningEvidence(state,profile);
  const tree=kind==='tree', final=kind==='finals';
  const recent=state.plans.filter(p=>p.profile===profile&&p.kind===kind).sort((a,b)=>b.updated-a.updated)[0];
  const lastRun=state.runs.filter(r=>r.profile===profile&&Object.hasOwn(subjects,r.subjectId)).sort((a,b)=>Date.parse(b.saved)-Date.parse(a.saved))[0];
  const help=tree?'按最近的诊断点亮知识点，点开可查看先修和练习。':
    final?'前六天看讲解、做题、打卡，第七天集中复测。先安排薄弱点，再按先修顺序补齐。':
    '结合薄弱点、可能的粗心和到期错题，从先修知识开始安排。';
  const title=el('div',undefined,'tool-row');
  title.append(el('h2',tree?'技能树':final?'期末补漏':'学习改进方案'),el('span',child.name,'profile-mark'));
  panel.append(title,el('p',help,'support'));
  const bar=el('div',undefined,'curriculum-controls study-filter');
  function field(text,id){
    const box=el('div'),label=el('label',text),select=el('select');
    select.id=kind+'-'+id;label.htmlFor=select.id;
    box.append(label,select);bar.append(box);
    return select;
  }
  const subject=field('学科','subject'),edition=field('教材版本','edition'),grade=field('年级或学段','grade');
  const content=el('div');
  panel.append(bar,content);
  for(const [key,name] of Object.entries(subjects))subject.add(new Option(name,key));
  subject.value=Object.hasOwn(subjects,recent?.subject)?recent.subject:lastRun?.subjectId??'math';
  let graph,topics,request=0;
  function resetEdition(){
    const list=editionChoices(subject.value);
    edition.replaceChildren(...list.map(([id,name])=>new Option(name+(id?'（草稿）':''),id)));
    edition.parentElement.hidden=list.length===1;
    const saved=preferredEdition(child,subject.value);
    if(subject.value===recent?.subject&&list.some(([id])=>id===recent.edition))edition.value=recent.edition;
    else edition.value=saved;
  }
  async function load(){
    const token=++request;
    grade.disabled=true;
    content.replaceChildren(el('p','正在读取课程…','hint'));
    try{
      const selected=await getGraph(subject.value,edition.value);
      if(token!==request||!content.isConnected)return;
      graph=selected.graph;
      topics=graph.topics.filter(t=>graphSubject(t)===subject.value&&inEdition(t,graph.edition)&&E.isTestable(graph,t.id));
      const levels=new Map(topics.map(t=>[t.grade,gradeName(t.grade,t)]));
      grade.replaceChildren(...Array.from(levels).sort(([a],[b])=>a-b).map(([id,name])=>new Option(name,id)));
      if(kind==='improve')grade.prepend(new Option('全部年级','0'));
      grade.previousElementSibling.textContent=graph.edition?.courseCategories?'课程类别':'年级或学段';
      const hasRecent=recent?.subject===subject.value&&recent.edition===edition.value;
      const wanted=hasRecent?recent.grade:kind==='improve'?0:topics.find(t=>gradeName(t.grade,t)===child.grade)?.grade??graph.byId[lastRun?.goal]?.grade;
      if([...grade.options].some(o=>+o.value===wanted))grade.value=String(wanted);
      grade.disabled=false;
      draw();
    }catch(error){
      if(token===request)content.replaceChildren(el('p','课程暂时无法读取。'+error.message,'error'),button('重试',load));
    }
  }
  function draw(){
    const level=Number(grade.value);
    const visible=topics.filter(t=>!level||t.grade===level);
    const scope={profile,kind,subject:subject.value,edition:edition.value,grade:level};
    content.replaceChildren();
    if(tree)showTree(ui,content,graph,visible,evidence);
    else showSchedule(ui,content,graph,visible,evidence,scope,state.plans.find(p=>planKey(p)===planKey(scope)));
  }
  subject.onchange=()=>{resetEdition();load();};
  edition.onchange=load;
  grade.onchange=draw;
  resetEdition();
  await load();
}

function showTree(ui,host,graph,topics,evidence){
  const {el,button,openTopic}=ui;
  const status=t=>evidence.get(t.id)?.status??'unknown';
  const count=k=>topics.filter(t=>status(t)===k).length;
  const lit=count('lit');
  const head=el('section',undefined,'learning-card tree-summary');
  const progress=el('progress');progress.value=lit;progress.max=topics.length||1;
  progress.setAttribute('aria-label','点亮进度');
  head.append(el('h3','已点亮 '+lit+' / '+topics.length+' · '+Math.round(100*lit/(topics.length||1))+'%'),progress);
  const filters=el('div',undefined,'actions');
  const tree=el('div',undefined,'topic-tree');
  let current='all';
  function draw(){
    tree.replaceChildren();
    const chapters=new Map();
    for(const topic of topics){
      if(current!=='all'&&status(topic)!==current)continue;
      const key=normalizeChapter(topic);
      if(!chapters.has(key))chapters.set(key,[]);
      chapters.get(key).push(topic);
    }
    if(!chapters.size)tree.append(el('p','这个范围暂无符合条件的知识点。','hint'));
    for(const [chapter,rows] of chapters){
      const branch=el('section',undefined,'branch');
      const leaves=el('div',undefined,'leaves');
      branch.append(el('h3',chapter),leaves);
      for(const topic of rows){
        const leaf=button('',()=>inspect(topic),'leaf '+status(topic));
        leaf.append(el('span',topic.name),el('small',labels[status(topic)]));
        leaves.append(leaf);
      }
      tree.append(branch);
    }
    for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.status===current));
  }
  function inspect(topic){
    const dialog=el('dialog',undefined,'topic-dialog');
    const prereqs=graph.prereqs[topic.id].map(p=>graph.byId[p.id].name);
    dialog.append(el('h2',topic.name),el('p',evidence.get(topic.id)?.reason??'尚未测过','profile-mark'),
      el('p',topic.description),el('p','先修知识 · '+(prereqs.join('、')||'无直接先修'),'hint'));
    const actions=el('div',undefined,'actions');
    function go(target){dialog.close();openTopic(topic,graph.edition?.id,target);}
    actions.append(button('去诊断',()=>go('diagnose'),'primary'),button('查看图谱',()=>go('graph')),button('关闭',()=>dialog.close()));
    dialog.append(actions);host.append(dialog);
    dialog.onclose=()=>dialog.remove();dialog.showModal();
  }
  for(const [key,title] of Object.entries({all:'全部',...labels})){
    const b=button(title+(key==='all'?'':' '+count(key)),()=>{current=key;draw();},'filter-pill');
    b.dataset.status=key;filters.append(b);
  }
  head.append(filters,el('p','表现不稳的点标为“可能粗心”。同一知识点的错题全部完成复测也会点亮。','hint'));
  host.append(head,tree);draw();
}

export function arrange(graph,topics,evidence,final){
  const rank=t=>{
    const r=evidence.get(t.id);
    if(r?.due?.length)return 0;
    if(r?.status==='weak')return 1;
    if(r?.status==='shaky')return 2;
    if(r?.pending?.length||r?.reason==='需巩固'||r?.reason==='证据不足')return 3;
    return r?.status==='lit'?5:4;
  };
  const pool=topics.filter(t=>final||rank(t)<4).sort((a,b)=>rank(a)-rank(b)||
    graph.dependents[b.id].length-graph.dependents[a.id].length);
  const selected=pool.slice(0,final?12:21);
  if(!selected.length)return [];
  const ordered=E.topoSort(graph,selected.map(t=>t.id));
  if(!final){
    const days=[];
    for(let i=0;i<ordered.length;i+=3)days.push(ordered.slice(i,i+3));
    return days;
  }
  const days=Array.from({length:6},(_,i)=>{
    const start=Math.floor(i*ordered.length/6),end=Math.floor((i+1)*ordered.length/6);
    return ordered.slice(start,Math.max(start+1,end));
  });
  days.push(selected.slice(0,6).map(t=>t.id));
  return days;
}

function showSchedule(ui,host,graph,topics,evidence,scope,plan){
  const {el,button,openTopic,confirmAction}=ui;
  const final=scope.kind==='finals';
  const days=arrange(graph,topics,evidence,final);
  const valid=new Set(topics.map(t=>t.id));
  const originalId=plan?.id;
  if(plan&&!plan.days.flat().every(id=>valid.has(id)))plan=null;
  const header=el('div',undefined,'tool-row');
  const output=el('section');
  host.append(header,output);
  const message=el('p','','error');host.append(message);
  function save(change){
    try{
      const next=updateStudy(s=>{
        if(s.active!==scope.profile)throw Error('档案已切换，请刷新页面。');
        const previous=s.plans.find(p=>planKey(p)===planKey(scope));
        if(previous?.id!==(plan?.id??originalId))throw Error('计划已在其他页面更新，请刷新。');
        change(s,previous);
      });
      plan=next.plans.find(p=>planKey(p)===planKey(scope));
      message.textContent='';
      return true;
    }catch(error){message.textContent='保存失败。'+error.message;return false;}
  }
  function generate(){
    const now=Date.now();
    const fresh={...scope,id:ui.makeId(),start:now,updated:now,days,done:[]};
    if(save(s=>{
      s.plans=s.plans.filter(p=>planKey(p)!==planKey(scope));
      s.plans.push(fresh);
    }))draw(0);
  }
  function draw(index){
    const count=plan?.days.length??days.length;
    header.replaceChildren(el('h3',plan?'学习日程':count?'可安排 '+count+' 天练习':'暂无待巩固知识点'));
    if(days.length)header.append(button(plan?'重新生成':final?'生成七天计划':'生成改进方案',()=>{
      if(!plan||!plan.done.length)generate();
      else confirmAction('重新安排学习计划？','本范围的打卡进度将重置，已完成的练习仍可在诊断历史中查看。','重新生成',generate,'取消');
    },plan?'secondary':'primary'));
    output.replaceChildren();
    if(!plan){
      if(!count){
        output.append(el('p','先做一次诊断或概念快测，有薄弱点后就能安排复习。','support'),
          button('去诊断',()=>topics.length?openTopic(topics[0],scope.edition):ui.switchView('diagnose'),'primary'),button('概念快测',()=>ui.switchView('asn')));
      }else{
        output.append(el('p','优先学习 · '+days.slice(0,2).flat().map(id=>graph.byId[id].name).join('、'),'tool-tip'));
      }
      return;
    }
    const tabs=el('div',undefined,'day-tabs');
    const completed=(day,i)=>day.every(id=>plan.done.includes(i+':'+id));
    plan.days.forEach((day,i)=>{
      const date=new Date(plan.start);date.setDate(date.getDate()+i);
      const b=button('',()=>draw(i),'day-tab');
      b.setAttribute('aria-pressed',String(i===index));
      b.append(el('strong',i===6&&final?'第 7 天 · 复测':'第 '+(i+1)+' 天'),
        el('small',(date.getMonth()+1)+' 月 '+date.getDate()+' 日'+(completed(day,i)?' ✓':'')));
      tabs.append(b);
    });
    output.append(tabs,el('p','已完成 '+plan.days.filter(completed).length+' / '+count+' 天。答题后打卡，进度保存在当前档案。','hint'));
    plan.days[index].forEach(id=>{
      const topic=graph.byId[id],stamp=index+':'+id;
      const row=evidence.get(id);
      const task=el('article',undefined,'learning-card study-task');
      const head=el('div',undefined,'tool-row');
      const done=plan.done.includes(stamp);
      head.append(el('h3',topic.name),el('span',done?'已打卡':index===6&&final?'综合复测':row?.due?.length?'到期复测':row?.reason??'基础练习','profile-mark'));
      const details=el('details');
      details.append(el('summary','看讲解'),el('p',topic.description));
      for(const line of topic.mastery_criteria??[])details.append(el('p',line,'hint'));
      const actions=el('div',undefined,'actions');
      const work=el('section');
      const due=row?.due?.find(e=>graph.bank[id].some(q=>q.id===e.item.questionId&&questionRevision(q.id)===e.item.revision));
      const bank=graph.bank[id];
      const question=bank.find(q=>q.id===due?.item.questionId)??bank[index===6&&final?bank.length-1:index%bank.length];
      if(!done)actions.append(button(index===6&&final?'开始复测':'做题',()=>{
        actions.hidden=true;
        practice(ui,work,topic,question,(answer)=>{
          if(!save((s,saved)=>{
            if(saved.done.includes(stamp))return;
            const status=answer.correct?'练习答对':'需巩固';
            if(due)reviewWrong(s,scope.profile,due.key,answer.correct);
            s.runs.push({id:ui.makeId(),profile:scope.profile,bank:'practice',subjectId:scope.subject,
              subject:subjects[scope.subject],grade:topic.grade,edition:scope.edition,goal:id,
              saved:new Date().toISOString(),unit:(final?'期末补漏':'改进方案')+' · '+topic.name,
              results:[{id,name:topic.name,status}],answers:[answer],studyNext:answer.correct?[]:[{id,name:topic.name,suggestion:topic.description||topic.name}]});
            if(final&&index<6&&!answer.correct&&!saved.done.some(key=>key.startsWith('6:'))){
              saved.days[6]=[...new Set([id,...saved.days[6]])].slice(0,6);
            }
            saved.done.push(stamp);
            saved.updated=Date.now();
          }))return;
          draw(index);
        });
      },'primary'));
      actions.append(button('知识点诊断',()=>openTopic(topic,scope.edition)));
      task.append(head,details,actions,work);output.append(task);
    });
    if(index<count-1)output.append(button('下一天',()=>draw(index+1)));
  }
  const pending=plan?.days.findIndex((day,i)=>day.some(id=>!plan.done.includes(i+':'+id)));
  draw(pending>=0?pending:0);
}

function practice(ui,work,topic,q,complete){
  const {el,button}=ui;
  const item={id:topic.id,index:1,name:topic.name,questionId:q.id,revision:questionRevision(q.id),prompt:q.prompt,
    answer:asText(q.answer),explanation:q.explanation,questionSpec:questionSpec(q),choices:q.choices,hideChoiceText:q.hideChoiceText,figure:q.figure};
  work.append(el('p',q.prompt,'question-prompt'));
  const image=ui.figureImage(q.figure,'题目附图');
  if(image)work.append(image);
  function feedback(value,correct){
    const box=el('div',undefined,'tool-feedback');
    box.append(el('strong',correct?'答对了':'继续巩固'),el('p','参考答案 · '+item.answer));
    if(item.explanation)box.append(el('p',item.explanation));
    box.append(button('完成打卡',()=>complete({...item,value,correct}),'primary'));
    work.append(box);
  }
  const form=ui.answerForm(item,value=>{
    form.remove();
    const result=ui.assessValue(q,value);
    if(result==='manual'){
      const self=el('div',undefined,'actions');
      for(const correct of [true,false])self.append(button(correct?'我答对了':'还需巩固',()=>{self.remove();feedback(value,correct);}));
      work.append(el('p','对照答案自评 · '+item.answer),self);
    }else feedback(value,result==='correct');
  });
  // Several practice cards can be open at once.
  for(const field of form.querySelectorAll('[id]')){
    const key=field.id;
    field.id=key+'-'+topic.id;
    for(const label of form.querySelectorAll('label[for]'))if(label.htmlFor===key)label.htmlFor=field.id;
    for(const control of form.querySelectorAll('[aria-describedby]')){
      const refs=control.getAttribute('aria-describedby').split(' ');
      control.setAttribute('aria-describedby',refs.map(id=>id===key?field.id:id).join(' '));
    }
  }
  work.append(form);
}
