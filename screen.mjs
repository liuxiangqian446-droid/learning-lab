import { renderTools } from './learning-tools.mjs';
import { catalog } from './catalog.mjs';
import { classroom } from './classroom.mjs';
import { createAssessment, status, studyOrder } from './assessment.mjs';
import { guest, readStudy, updateStudy } from './study-store.mjs?v=10';
import { showStudyTool } from './study-tools.mjs?v=24';
import { practiceScope, scopeLabels } from './practice-scope.mjs';
import { createCurriculumUI, figureImage, printWithFigures } from './curriculum-ui.mjs?v=24';
import { assessValue, answerHint, answerInputError } from './curriculum-model.mjs?v=9';

const rail = document.querySelector('#subject-buttons');
const path = document.querySelector('#knowledge-path');
const panel = document.querySelector('#diagnostic-panel');
const workspace = document.querySelector('.workspace');
document.querySelector('.site-brand').addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  switchView('home');
});
const navigation = document.querySelector('#study-navigation');
const views = {
  home:'首页',diagnose:'诊断',asn:'概念快测',slider:'函数滑杆',graph:'知识图谱',tree:'技能树',
  index:'知识点索引',history:'诊断历史',wrong:'错题本',improve:'改进方案',finals:'期末补漏',
  english:'英语每日一句',vocabulary:'课堂词汇图谱',profiles:'孩子档案',search:'全站搜索',
};
const pageParams = new URLSearchParams(window.location.search);
const bankParam = pageParams.get('bank');
let fullCurriculum = !['sample','original'].includes(bankParam);
let classroomMode = bankParam !== 'original';
let subjectId = 'math';
let lessonIndex = 0;
let scopeMode = 'topic';
let upperOnly = false;
let questionLimit = 20;
let assessment = null;
let runId = null;
let sessionProfile = guest;
let recorded = false;
const requestedView = pageParams.get('view')==='plan'?'finals':pageParams.get('view');
let view = Object.hasOwn(views,requestedView) ? requestedView : bankParam ? 'diagnose' : 'home';
let demoOnEntry = false;
let englishDay;
let word;
function openTopic(topic,edition='',target='diagnose'){
  fullCurriculum=true;
  curriculum.retest({goal:topic.id,subjectId:topic.subject||'math',grade:topic.grade,edition,scopeMode:'topic'});
  switchView(target);
}


const makeId = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const activeProfile = () => {
  try { return readStudy().active; } catch { return guest; }
};
const currentSubject = () => classroomMode
  ? practiceScope(subjectId, lessonIndex, scopeMode, upperOnly && scopeMode !== 'topic')
  : catalog[subjectId];
function newAssessment(subject) {
  return createAssessment(subject,subject.goal,{
    targets:classroomMode ? subject.targets : undefined,
    limit:classroomMode ? questionLimit : Infinity,
  });
}

function el(tag, content, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function button(text, action, classes = 'secondary') {
  const item = el('button', text, classes);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function changeSubject(id) {
  if (id === subjectId) return;
  const change = () => {
    subjectId = id;
    lessonIndex = 0;
    scopeMode = 'topic';
    view = 'diagnose';
    assessment = null;
    render();
    rail.querySelector('[aria-pressed="true"]').focus();
  };
  confirmChange('切换学科', change);
}

function confirmChange(label, action) {
  if ((fullCurriculum && curriculum.hasPending()) || (assessment?.next() && assessment.report().records.length)) {
    const message=fullCurriculum?'未完成的诊断会留在本机，可以回到诊断页继续。':'切换后，本轮样例作答会清空。';
    confirmAction(label + '？', message, label, action);
  } else action();
}

function switchView(next) {
  if (next===view) return;
  confirmChange('切换页面',()=>{
    if (assessment?.next()) assessment=null;
    if (view==='diagnose' && fullCurriculum) curriculum.clearRun();
    if(next==='plan')next='finals';
    if(['home','index','asn','slider','tree','improve','finals','search'].includes(next))fullCurriculum=true;
    view=next;
    const route=new URL(location.href);
    if(view==='home')route.searchParams.delete('view');
    else route.searchParams.set('view',view);
    if(fullCurriculum)route.searchParams.delete('bank');
    if(view!=='vocabulary')route.searchParams.delete('word');
    if(location.protocol!=='file:')history.replaceState(null,'',route);
    window.scrollTo(0,0);
    render(true);
  });
}

function renderNav() {
  const items=Object.entries(views).flatMap(([id,title])=>{
    const control=button(title,()=>switchView(id),'nav-link');
    if(id===view)control.setAttribute('aria-current','page');
    if(id!=='vocabulary')return [control];
    const panels=[
      ['英语星图','./english-atlas/'],
      ['雅思星空','./ielts-sky/'],
      ['活页课本','./livebook/'],
    ].map(([label,url])=>{
      const link=el('a',label,'nav-link atlas-navigation');
      link.href=url;
      link.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        confirmChange(`打开${label}`,()=>window.location.assign(link.href));
      });
      return link;
    });
    return [control,...panels];
  });
  navigation.replaceChildren(...items,
    button(fullCurriculum?'精选专题体验':'完整课程版',toggleBank,'nav-link bank-link'));
}

function confirmAction(title, description, label, action, cancelLabel = '继续本轮') {
  const dialog = el('dialog');
  const heading = el('h2', title);
  heading.id = 'confirmation-heading';
  dialog.setAttribute('aria-labelledby', heading.id);
  const actions = el('div', undefined, 'actions');
  actions.append(button(cancelLabel, () => dialog.close()), button(label, () => {
    dialog.close();
    action();
  }, 'primary'));
  dialog.append(heading, el('p', description), actions);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

function renderSidebar(subject, report) {
  rail.replaceChildren(...Object.entries(catalog).map(([id, item]) => {
    const control = button('', () => changeSubject(id), 'subject-button');
    const description = classroomMode ? classroom[id].length + ' 个专题' : item.unit;
    control.append(el('strong', item.name), el('span', description));
    control.setAttribute('aria-pressed', String(id === subjectId));
    return control;
  }));

  const ids = [...new Set((subject.targets ?? [subject.goal]).flatMap(id=>studyOrder(subject,id)))];
  path.replaceChildren(...ids.map((id) => {
    const node = el('li', subject.skills[id].name);
    if (report) node.append(el('small', report.results.get(id) ?? status.untested));
    return node;
  }));
}

function row(term, definition, className) {
  const pair = el('div');
  const value = el('dd', definition, className);
  pair.append(el('dt', term), value);
  return pair;
}

function renderStart(subject) {
  panel.append(el('h2', scopeMode==='topic' || !classroomMode ? subject.skills[subject.goal].name : subject.unit));
  panel.append(el('p', '从目标题开始，必要时再检查先修知识。', 'support'));
  if (classroomMode) {
    const label = el('label', '练习专题');
    label.htmlFor = 'lesson';
    const select = el('select');
    select.id = 'lesson';
    for (const [index, lesson] of classroom[subjectId].entries()) {
      const option = el('option', lesson.unit);
      option.value = String(index);
      select.add(option);
    }
    select.value = String(lessonIndex);
    select.addEventListener('change', () => {
      lessonIndex = Number(select.value);
      render();
      document.querySelector('#lesson').focus();
    });
    const picker = el('div', undefined, 'lesson-picker');
    picker.append(label, select, el('p', subject.reference, 'hint'));
    const mode = el('select');
    mode.id='diagnostic-scope';
    for (const [key,name] of Object.entries(scopeLabels)) {
      const option=el('option',name);
      option.value=key;
      mode.add(option);
    }
    mode.value=scopeMode;
    mode.addEventListener('change',()=>{scopeMode=mode.value;render();document.querySelector('#diagnostic-scope').focus();});
    const modeLabel=el('label','诊断范围'); modeLabel.htmlFor=mode.id;
    const progress=el('label',undefined,'scope-toggle');
    const only=el('input'); only.type='checkbox'; only.checked=upperOnly; only.disabled=scopeMode==='topic';
    only.addEventListener('change',()=>{upperOnly=only.checked;render();document.querySelector('.scope-toggle input').focus();});
    progress.append(only,document.createTextNode(' 只测上册或全一册'));
    const cap=el('input'); cap.id='question-limit'; cap.type='number'; cap.min='2'; cap.max='80'; cap.value=String(questionLimit);
    cap.addEventListener('change',()=>{
      questionLimit=Math.max(2,Math.min(80,Math.trunc(Number(cap.value)) || 20)); cap.value=String(questionLimit);
    });
    const capLabel=el('label','题量上限'); capLabel.htmlFor=cap.id;
    picker.append(modeLabel,mode,progress,capLabel,cap);
    if(scopeMode!=='topic') picker.append(el('p','筛查只覆盖本版已收录的专题。','hint'));
    panel.append(picker);
  }
  const targets=subject.targets ?? [subject.goal];
  const scope = el('dl', undefined, 'scope');
  scope.append(row('目标题', targets.reduce((count,id)=>count+subject.skills[id].items.length,0) + ' 道'), row('先修题', '按作答结果出现'));
  const start=button('开始诊断', () => {
    const cap=document.querySelector('#question-limit');
    if(cap) questionLimit=Math.max(2,Math.min(80,Math.trunc(Number(cap.value)) || 20));
    assessment = newAssessment(subject);
    runId = makeId();
    sessionProfile = activeProfile();
    recorded = false;
    render(true);
  }, 'primary start');
  start.disabled=targets.length===0;
  panel.append(scope,start);
  if(!targets.length) panel.append(el('p','当前范围没有收录题目。可换一个专题或调整已学范围。','hint'));
}

function renderQuiz(item, report) {
  const stage = item.isGoal ? '目标题' : '先修题';
  panel.append(el('h2', item.name));
  const answered = report.records.filter((record) => record.value !== null).length;
  panel.append(el('p', stage + ' 第 ' + item.index + ' / ' + item.count + ' 题 · 已答 ' + answered + ' 题', 'hint'));
  panel.append(el('p', item.prompt, 'support'));
  panel.append(answerForm(item,value=>{
    assessment.submit(value);
    render(true);
  },true));
  if (report.records.length) panel.append(button('撤销上一题',()=>replay(report.records.slice(0,-1))));
}

function answerForm(item, advance, allowSkip = false) {
  const form = el('form', undefined, 'quiz-form');
  form.noValidate = true;
  const label = el('label', '你的答案');
  label.htmlFor = 'answer';
  const input = el('input');
  input.id = 'answer';
  if (!item.questionSpec) input.inputMode = 'decimal';
  input.autocomplete = 'off';
  input.setAttribute('aria-describedby', 'answer-help answer-error');
  const hint = el('p', item.choices ? '请选择一项。' : item.questionSpec ?
    answerHint(item.questionSpec)||'请输入你的答案。' : '填数字即可，单位已在题目中。', 'hint');
  hint.id = 'answer-help';
  const error = el('p', '', 'error');
  error.id = 'answer-error';
  error.setAttribute('role', 'alert');
  error.hidden = true;

  const actions = el('div', undefined, 'actions');
  const submit = el('button', '提交答案', 'primary');
  submit.type = 'submit';
  actions.append(submit);
  if (allowSkip) actions.append(button('暂时跳过', () => advance(null)));
  if (item.choices) {
    const options = el('fieldset', undefined, 'choices');
    options.setAttribute('aria-describedby', 'answer-help answer-error');
    options.append(el('legend', '你的答案'));
    for (const choice of item.choices) {
      const radio = el('input');
      radio.type = 'radio';
      radio.name = 'choice';
      radio.value = choice.key;
      const option = el('label', undefined, 'choice');
      const image=figureImage(choice.figure,'选项 '+choice.key+' 的附图');
      option.append(radio,el('span',choice.key+'  '+(image&&item.hideChoiceText?'':choice.text??'')));
      if(image)option.append(image);
      options.append(option);
    }
    form.append(options);
  } else form.append(label, input);
  form.append(hint, error, actions);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (item.choices) {
      const selection = form.querySelector('input[name="choice"]:checked');
      if (selection) advance(selection.value);
      else {
        error.textContent = allowSkip ? '请选择一项，或选择暂时跳过。' : '请选择一项。';
        error.hidden = false;
        form.querySelector('input[name="choice"]').focus();
      }
      return;
    }
    const value = input.value.trim().normalize('NFKC').replace('−', '-');
    if (item.questionSpec && value) {
      const inputError=answerInputError(item.questionSpec,value);
      if(inputError){error.textContent=inputError;error.hidden=false;input.focus();return;}
      advance(value);
      return;
    }
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) || !Number.isFinite(Number(value))) {
      error.textContent = allowSkip ? '请输入数字，或选择暂时跳过。' : '请输入数字。';
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    advance(Number(value));
  });
  return form;
}

function focusHeading() {
  const heading = panel.querySelector('h2');
  if(heading) {heading.tabIndex=-1;heading.focus({preventScroll:true});}
}

const curriculum=createCurriculumUI({
  el,button,panel,download,focus:focusHeading,switchView,confirmAction,makeId,refresh:()=>render(),
  switchCourseView:next=>{fullCurriculum=true;switchView(next);},initialSubject:pageParams.get('subject'),
  switchDemo:()=>{demoOnEntry=true;switchView('diagnose');},
});

function reportPayload(subject, report) {
  return {
    version: 1,
    subject: subject.name,
    unit: subject.unit,
    ...(classroomMode ? { source: 'xiaoyang111222/cn-math-taxonomy', license: 'CC BY-NC 4.0' } : {}),
    results: report.order.map((id) => ({
      id, name: subject.skills[id].name, status: report.results.get(id) ?? status.untested,
      ...(subject.skills[id].outside?.length ? { outsidePrerequisites: subject.skills[id].outside } : {}),
    })),
    studyNext: report.earliestGaps.map((id) => ({
      id, name: subject.skills[id].name, suggestion: reviewSuggestion(subject, id),
    })),
    answers: report.records,
  };
}

function download(payload, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const link = el('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveReport(subject,report) {
  if(recorded || !report.records.length) return;
  try {
    const payload=reportPayload(subject,report);
    updateStudy(state=>{
      const row={...payload,id:runId,profile:sessionProfile,subjectId,goal:subject.goal,
        bank:classroomMode?'classroom':'original',saved:new Date().toISOString(),scopeMode,upperOnly,questionLimit};
      state.runs=state.runs.filter(run=>run.id!==runId);
      state.runs.push(row);
    });
    recorded=true;
  } catch {
    panel.append(el('p','浏览器无法保存本机记录。可以导出本轮报告。','error'));
  }
}

function replay(records) {
  const next=newAssessment(currentSubject());
  for (const record of records) {
    const question=next.next();
    if(!question || question.id!==record.id || question.index!==record.index || question.questionId!==record.questionId) break;
    next.submit(record.value,record.manual);
  }
  if(recorded && !next.report().finished){
    try { updateStudy(state=>{state.runs=state.runs.filter(run=>run.id!==runId);}); }
    catch { panel.append(el('p','浏览器无法更新已保存的记录。请保留当前报告。','error')); return; }
  }
  assessment=next;
  recorded=false;
  render(true);
}

function reviewSuggestion(subject, id) {
  return subject.skills[id].review ?? '先复盘这两道题的解析，再用同一知识点的变式题复测。';
}

function answerText(item, answer) {
  const choice = item.choices?.find((entry) => entry.key === answer);
  return choice ? choice.key + ' ' + choice.text : String(answer);
}

function renderReport(subject, report) {
  saveReport(subject,report);
  panel.append(el('h2', '诊断小结'));
  const summary = el('div', undefined, 'summary');
  if (report.earliestGaps.length) {
    for (const id of report.earliestGaps) {
      summary.append(el('strong', '建议先补 ' + subject.skills[id].name),
        el('p', reviewSuggestion(subject, id), 'support'));
    }
  } else if (report.limitReached || [...report.results.values()].some((value) => value !== status.correct)) {
    summary.append(el('p', '当前证据不足以定位优先补学点。建议先完成跳过的题，或换一道变式题复测。', 'support'));
  } else {
    summary.append(el('p', '本轮目标题通过。先修点如未直接作答，仍显示为未测。', 'support'));
  }

  const results = el('dl', undefined, 'results');
  for (const id of report.order) {
    const outcome = report.results.get(id) ?? status.untested;
    const line = row(subject.skills[id].name, outcome);
    line.querySelector('dd').dataset.outcome = outcome;
    results.append(line);
  }
  panel.append(summary, results);
  if(report.limitReached) panel.append(el('p','已达到题量上限，未确认的知识点保留为未测。','hint'));
  const outside = new Set(report.order.filter((id) => report.results.get(id) === status.weak)
    .flatMap((id) => subject.skills[id].outside ?? []));
  if (outside.size) {
    panel.append(el('p', '本轮范围外先修 · ' + [...outside].join('、') + '。目前还不能判断这些知识点。', 'hint'));
  }
  const corrections=el('details',undefined,'review');
  corrections.append(el('summary','查看和更正判定'));
  const all=el('ol');
  for(const [index,item] of report.records.entries()) {
    const entry=el('li',item.prompt);
    entry.append(el('span','本次判定 '+(item.correct===null?'跳过':item.correct?'正确':'错误')+
      ' · 参考答案 '+answerText(item,item.answer)));
    if(item.correct!==null) entry.append(button(item.correct?'改判为错':'改判为对',()=>{
      confirmAction('更正判定？','系统会重算诊断路径。路径改变时，后续不再匹配的答案需要重做。','更正',()=>{
        replay(report.records.map((r,i)=>i===index?{...r,manual:!item.correct}:r));
      });
    }));
    all.append(entry);
  }
  corrections.append(all);
  panel.append(corrections);

  const misses = report.records.filter((record) => record.correct === false);
  if (misses.length) {
    const review = el('details', undefined, 'review');
    const list = el('ol');
    for (const item of misses) {
      const line = el('li', item.prompt);
      line.append(el('span', '你的答案 ' + answerText(item, item.value) + ' · 参考答案 ' + answerText(item, item.answer)));
      if (item.explanation) line.append(el('span', item.explanation));
      list.append(line);
    }
    review.append(el('summary', '本轮错题（' + misses.length + '）'), list);
    panel.append(review);
  }

  const actions = el('div', undefined, 'actions');
  actions.append(button('重新诊断', () => {
    assessment = null;
    render(true);
  }, 'primary'), button('导出报告', () => download(reportPayload(subject,report), subject.name + '-诊断报告.json')),
  button('打印报告', () => window.print()));
  panel.append(actions);
}

function retest(run) {
  if(run.subjectId==='coding')return;
  if(run.bank==='concept'||run.bank==='practice'){
    openTopic({id:run.goal,subject:run.subjectId,grade:run.grade},run.edition);
    return;
  }
  if(run.bank==='curriculum'){
    fullCurriculum=true;view='diagnose';curriculum.retest(run);render(true);return;
  }
  if(!Object.hasOwn(catalog,run.subjectId)) { panel.append(el('p','这门学科已不在本版题库中。','hint')); return; }
  const index=classroom[run.subjectId].findIndex(unit=>unit.goal===run.goal);
  if(run.bank==='classroom' && index<0) { panel.append(el('p','这个专题已不在本版题库中。','hint')); return; }
  classroomMode=run.bank==='classroom';
  fullCurriculum=false;
  subjectId=run.subjectId;
  lessonIndex=Math.max(0,index);
  scopeMode=Object.hasOwn(scopeLabels,run.scopeMode)?run.scopeMode:'topic';
  upperOnly=run.upperOnly===true;
  questionLimit=Number.isInteger(run.questionLimit) && run.questionLimit>=2 && run.questionLimit<=80 ? run.questionLimit : 20;
  assessment=null;
  view='diagnose';
  render(true);
}

function preview(run) {
  panel.replaceChildren(el('h2',run.subject+' · '+run.unit));
  const results=el('dl',undefined,'results');
  for(const item of run.results) results.append(row(item.name,item.status));
  const note=run.studyNext?.map(item=>item.name).join('、');
  if(note) panel.append(el('p','建议先补 '+note,'support'));
  if(run.bank==='concept'||run.bank==='practice'){
    const details=el('div',undefined,'learning-card check-results');
    for(const item of run.answers){
      const entry=el('article');
      entry.append(el('strong',item.name),el('p',item.prompt),el('p','你的答案 · '+answerText(item,item.value)+'　参考答案 · '+answerText(item,item.answer),'hint'));
      if(item.explanation)entry.append(el('p',item.explanation));
      details.append(entry);
    }
    panel.append(details);
  }
  panel.append(results,button('导出这份报告',()=>download(run,'诊断历史.json')),button('返回诊断历史',()=>render(true)));
}

function renderGraph() {
  panel.append(el('h2','知识点索引'),el('p','搜索本版收录的知识点和先修关系。','support'));
  const search=el('input'); search.type='search'; search.id='graph-search';
  search.placeholder='例如：密度、方程';
  const label=el('label','搜索知识点'); label.htmlFor=search.id;
  const list=el('ul',undefined,'tool-list');
  const entries=new Map();
  for(const [key,units] of Object.entries(classroom)) for(const unit of units) {
    for(const [id,skill] of Object.entries(unit.skills)) {
      if(!entries.has(id) || id===unit.goal || entries.get(id).skill.requires.length<skill.requires.length)
        entries.set(id,{key,unit,skill});
    }
  }
  function searchGraph() {
    const term=search.value.trim().toLowerCase();
    list.replaceChildren();
    for(const { key,unit,skill } of entries.values()) {
      if(term && !(skill.name+' '+unit.name+' '+unit.reference).toLowerCase().includes(term)) continue;
      const item=el('li');
      const pres=[...skill.requires.map(id=>unit.skills[id].name),...(skill.outside??[])];
      item.append(el('strong',skill.name),el('p',unit.name+' · '+(pres.length?'先修 '+pres.join('、'):'当前索引未列先修'),'hint'),
        button('打开所在专题',()=>retest({bank:'classroom',subjectId:key,goal:unit.goal})));
      list.append(item);
    }
    if(!list.children.length) list.append(el('li','没有找到对应的知识点。'));
  }
  const picker=el('div',undefined,'tool-section'); picker.append(label,search);
  panel.append(picker,list);
  search.addEventListener('input',searchGraph);
  searchGraph();
}

function render(focus = false) {
  panel.querySelector('audio[data-lesson-audio]')?.dispatchEvent(new Event('stop-lesson'));
  panel.querySelector('audio[data-vocabulary-audio]')?.pause();
  const subject = currentSubject();
  renderNav();
  document.body.dataset.view=view;
  panel.classList.remove('question-card');
  document.body.classList.toggle('graph-mode',fullCurriculum&&view==='graph');
  document.body.classList.toggle('sample-mode',!fullCurriculum);
  const report = assessment?.report();
  renderSidebar(subject, report);
  const fullView=view==='index'||fullCurriculum&&['home','diagnose','graph'].includes(view);
  workspace.classList.toggle('tools-view', fullView || view!=='diagnose');
  document.querySelector('.intro').hidden=fullView||view!=='diagnose';
  if(fullView){
    const demo = demoOnEntry;
    demoOnEntry=false;
    curriculum.render(view,demo);
    return;
  }
  curriculum.cancelRender();
  const context = el('p', undefined, 'context');
  context.append(el('strong', subject.name), document.createTextNode(' / ' + subject.unit));
  if(view==='diagnose') {
    panel.replaceChildren(context);
    if (!assessment) renderStart(subject);
    else if (report.finished) renderReport(subject, report);
    else renderQuiz(assessment.next(), report);
  } else {
    panel.replaceChildren();
    if(view==='graph') renderGraph();
    else {
      try {
        const state=readStudy();
        const ui={el,button,panel,word,views,openTopic,
          openEnglish:day=>{englishDay=day;switchView('english');},
          openWord:value=>{word=value;switchView('vocabulary');},
          refresh:()=>render(true),profile:state.active,retest,preview,
          answerForm,answerText,download,switchView,englishDay,makeId,confirmAction,assessValue,figureImage,printWithFigures,svgImage:figureImage,
          startProfile:id=>{updateStudy(next=>{next.active=id;});assessment=null;englishDay=undefined;word=undefined;render(true);},
          chooseEnglish:day=>{englishDay=day;window.scrollTo(0,0);render(true);}};
        if(!renderTools(view,ui,state))showStudyTool(view,ui,state);
      } catch { panel.append(el('h2',views[view]),el('p','无法读取浏览器本机记录。请检查存储权限或备份文件。','error')); }
    }
  }
  if (focus) focusHeading();
}

function toggleBank() {
  confirmChange('切换题库',()=>{
    fullCurriculum=!fullCurriculum;
    classroomMode=true;
    curriculum.clearRun();
    assessment=null;
    lessonIndex=0;
    scopeMode='topic';
    view='diagnose';
    window.scrollTo(0,0);
    render();
  });
}

render();
