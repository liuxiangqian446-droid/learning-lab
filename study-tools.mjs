import { renderVocabulary } from './vocabulary-ui.mjs?v=4';
import { renderEnglishPractice } from './english-practice.mjs?v=3';
import { wrongEntries, reviewWrong, setWrongDismissed, updateStudy, mergeStudy, guest, removeStudyProfile, activeStudyProfile } from './study-store.mjs?v=8';
import { E, subjects, getGraph, getQuestionBank, graphSubject, gradeName, asText, questionRevision } from './curriculum-model.mjs?v=5';
import { preferredEdition, editionChoices, editionLabel, editionPicker, inEdition } from './catalog-editions.mjs?v=3';

const childGrades=['一年级','二年级','三年级','四年级','五年级','六年级','七年级','八年级','九年级','高一','高二','高三'];
const textbooks=['人教版','统编版','教科版','北师大版','苏教版','沪教版','外研版','译林版','其他'];

const dayMs = 86400000;
const dateLabel = value => new Date(value).toLocaleDateString('zh-CN');

export function showStudyTool(view, ui, state) {
  const { el, button, panel, refresh, profile, retest, preview, answerForm, answerText, download, startProfile } = ui;
  const runs = state.runs.filter(r=>r.profile===profile).sort((a,b)=>Date.parse(b.saved)-Date.parse(a.saved));
  const wrong = wrongEntries(state,profile);
  const profileName=state.profiles.find(row=>row.id===profile)?.name;

  function heading(title, help) {
    panel.append(el('h2', title), el('p',help,'support'));
  }

  function list(title, rows, renderRow) {
    const group = el('section',undefined,'learning-card tool-section');
    group.append(el('h3',title));
    const rowsEl = el('ul',undefined,'tool-list');
    for(const row of rows) rowsEl.append(renderRow(row));
    group.append(rows.length ? rowsEl : el('p','暂无记录。','hint'));
    return group;
  }
  function line(title, detail, ...controls) {
    const item = el('li');
    item.append(el('strong',title),el('p',detail,'hint'));
    if (controls.length) {
      const actions = el('div',undefined,'actions');
      actions.append(...controls);
      item.append(actions);
    }
    return item;
  }

  function filterSelect(id,label,options) {
    const field=el('div');
    const caption=el('label',label);caption.htmlFor=id;
    const select=el('select');select.id=id;
    for(const [value,name] of options) {
      const option=el('option',name);option.value=value;select.append(option);
    }
    field.append(caption,select);
    return {field,select};
  }
  function subjectFilter(entries,getRun) {
    const options=new Map(entries.map(row=>{const run=getRun(row);return [run.subjectId,run.subject];}));
    return filterSelect('record-subject','学科',[['','全部学科'],...options]);
  }

  function mutate(change) {
    try { updateStudy(change); refresh(); }
    catch (error) { panel.append(el('p','保存失败。' + error.message,'error')); }
  }

  if (view === 'history') {
    heading('诊断历史',profileName?'当前档案 · '+profileName:'查看这个浏览器里完成的练习。');
    const latest = new Map();
    for (const run of runs) for (const result of run.results) {
      if (result.status === '未测' || latest.has(JSON.stringify([run.bank,run.subjectId,result.id]))) continue;
      latest.set(JSON.stringify([run.bank,run.subjectId,result.id]),{ result, run });
    }
    const weak = [...latest.values()].filter(({result})=>['两题均错','表现不稳','薄弱'].includes(result.status));
    const controls=el('div',undefined,'tool-filters');
    const filter=subjectFilter(runs,run=>run);
    const body=el('div',undefined,'record-groups');
    function renderRecords() {
      const matches=run=>!filter.select.value||run.subjectId===filter.select.value;
      body.replaceChildren(
        list('近期薄弱点',weak.filter(({run})=>matches(run)),({ result,run })=>
          line(result.name,result.status,button('再测所在专题',()=>retest(run)))),
        list('已完成诊断',runs.filter(matches),run=>line(run.subject+' · '+run.unit,
          [dateLabel(run.saved),editionLabel(run.edition),'实际作答 '+run.answers.filter(a=>a.value!==null).length+' 题'].filter(Boolean).join(' · '),
          button('查看报告',()=>preview(run)),button('再测',()=>retest(run)))));
    }
    filter.select.addEventListener('change',renderRecords);
    controls.append(filter.field);
    panel.append(controls,body);renderRecords();
    return;
  }

  if (view === 'wrong') {
    heading('错题本',profileName?'当前档案 · '+profileName:'重做错题，查看到期复测。');
    const records=wrongEntries(state,profile,Date.now(),true);
    const banks=new Set(records.filter(({run,item})=>run.bank==='curriculum'&&item.questionId&&
      Object.hasOwn(subjects,run.subjectId)).map(({run})=>run.subjectId));
    if(banks.has('politics'))banks.add('morality');
    const currentQuestions=new Map();
    let loadingQuestions=Boolean(banks.size);
    function updatedItem(entry) {
      const {item,run}=entry;
      const q=run.bank==='curriculum'&&currentQuestions.get(item.questionId);
      if(!q||item.revision!==questionRevision(q.id))return item;
      return {...item,prompt:q.prompt,answer:asText(q.answer),choices:q.choices,figure:q.figure,
        hideChoiceText:q.hideChoiceText,explanation:q.explanation,
        questionSpec:{type:q.type,answer:q.answer,accept:q.accept,unordered:q.unordered,percent:q.percent,choices:q.choices}};
    }
    const page=el('section',undefined,'wrong-print-sheet');
    const print=button('打印练习页',()=>{
      page.replaceChildren(el('h2','错题重做练习'+(profileName?' · '+profileName:'')));
      const questions=el('ol');
      for(const entry of matches) {
        const {run}=entry;
        const item=updatedItem(entry);
        const question=el('li');
        question.append(el('p',run.subject+' · '+item.name,'hint'),el('p',item.prompt));
        const figure=ui.figureImage(item.figure,'题目附图');
        if(figure)question.append(figure);
        for(const choice of item.choices??[]) {
          const image=ui.figureImage(choice.figure,'选项 '+choice.key+' 附图');
          question.append(el('p',choice.key+'．'+(image&&item.hideChoiceText?'':choice.text)));
          if(image)question.append(image);
        }
        question.append(el('p','作答 ____________________'));
        if(withAnswers.checked) {
          question.append(el('p','参考答案 '+answerText(item,item.answer)));
          if(item.explanation)question.append(el('p','解析 '+item.explanation));
        }
        questions.append(question);
      }
      page.append(questions);
      panel.append(page);
      return ui.printWithFigures(page,print);
    });
    const withAnswers=el('input');withAnswers.type='checkbox';
    const answerOption=el('label');answerOption.append(withAnswers,document.createTextNode(' 打印时附答案和解析'));
    const filters=el('div',undefined,'tool-filters');
    const subject=subjectFilter(records,row=>row.run);
    const status=filterSelect('wrong-status','复测状态',[['','全部状态'],['due','待复测'],['progress','复测中'],['done','已完成复测'],['dismissed','已移出']]);
    const body=el('div');
    const notices=el('p',loadingQuestions?'正在读取新版题目…':'','hint');
    notices.setAttribute('role','status');notices.hidden=!loadingQuestions;
    const bulk=button('移出本次筛选结果',()=>{
      const keys=matches.map(row=>row.key);
      ui.confirmAction('移出筛选到的错题？',
        `共 ${keys.length} 道题。可在「已移出」找回，诊断报告继续保留。`,
        '确认移出',()=>mutate(next=>setWrongDismissed(next,profile,keys,true)),'取消');
    });
    filters.append(subject.field,status.field,print,answerOption,bulk);
    panel.append(filters,notices,body);
    const statusOf=row=>row.dismissed?'dismissed':row.stage===4?'done':row.dueNow?'due':'progress';
    let matches=[];
    function renderRecords() {
      page.remove();
      matches=records.filter(row=>(!subject.select.value||row.run.subjectId===subject.select.value)&&
        (status.select.value?statusOf(row)===status.select.value:!row.dismissed));
      bulk.disabled=matches.length===0||status.select.value==='dismissed';
      print.disabled=bulk.disabled||loadingQuestions;
      body.replaceChildren(list('错题记录',matches,renderEntry));
    }
    filters.addEventListener('change',renderRecords);
    renderRecords();
    if(loadingQuestions)Promise.allSettled([...banks].map(getQuestionBank)).then(results=>{
      if(!body.isConnected)return;
      for(const result of results)if(result.status==='fulfilled')for(const q of result.value)currentQuestions.set(q.id,q);
      loadingQuestions=false;
      notices.hidden=results.every(result=>result.status==='fulfilled');
      notices.textContent=notices.hidden?'':'部分新版题目暂时无法读取，相关条目使用原题快照。';
      renderRecords();
    });
    function renderEntry(entry) {
      const {run,stage,dueNow,due,misses,skips,dismissed} = entry;
      const item=updatedItem(entry);
      const info = [run.subject,item.name,misses?`答错 ${misses} 次`:'',skips?`跳过 ${skips} 次`:'',
        dismissed?'已移出':stage===4?'已完成复测':dueNow?'待复测':'下次 '+dateLabel(due)].filter(Boolean).join(' · ');
      const toggle=button(dismissed?'恢复到错题本':'移出错题本',()=>mutate(next=>setWrongDismissed(next,profile,[entry.key],!dismissed)));
      return line(item.prompt,info,toggle,...(dismissed||stage===4||loadingQuestions?[]:[button('重做',()=>{
        panel.replaceChildren();
        heading('重做错题',item.prompt);
        const figure=ui.figureImage(item.figure,'题目附图');
        if(figure)panel.append(figure);
        function conclude(correct) {
          let saved = true;
          try { updateStudy(next=>reviewWrong(next,profile,entry.key,correct)); }
          catch { saved=false; }
          panel.replaceChildren();
          heading(correct?'答对了':'这题还没做对',
            '参考答案 '+answerText(item,item.answer)+(saved?'':'。复测状态保存失败。'));
          if(item.explanation) panel.append(el('p',item.explanation,'support'));
          panel.append(button('返回错题本',refresh));
        }
        panel.append(answerForm(item,value=>{
          const verdict = item.questionSpec ? ui.assessValue(item.questionSpec,value) : (value===item.answer?'correct':'wrong');
          if(verdict==='manual'){
            panel.replaceChildren();
            heading('对照答案自评',item.answer);
            panel.append(button('我答对了',()=>conclude(true),'primary'),button('还没掌握',()=>conclude(false)));
          }else conclude(verdict==='correct');
        }));
        panel.append(button('返回错题本',refresh));
      })]));
    }
    return;
  }

  if (view === 'plan') {
    heading('七天补漏','用当前档案的错题和近期诊断排练习。第七天回头复测。');
    const priorities=new Map();
    for(const entry of wrong.filter(row=>row.stage<4)) {
      const key=JSON.stringify([entry.run.bank,entry.run.subjectId,entry.run.goal]);
      if(!priorities.has(key)) priorities.set(key,entry.run);
    }
    const seen=new Set();
    for(const run of runs) {
      const key=JSON.stringify([run.bank,run.subjectId,run.goal]);
      if(!seen.has(key) && !priorities.has(key) && run.results.some(x=>['两题均错','表现不稳','薄弱'].includes(x.status))) {
        priorities.set(key,run);
      }
      seen.add(key);
    }
    const units=[...priorities.values()].slice(0,6);
    if(!units.length) {
      panel.append(el('p','当前档案还没有薄弱点。可以按学科和年级生成基础复习计划。','hint'));
    }
    const controls=el('div',undefined,'curriculum-controls learning-card');
    const picker=el('select'); picker.id='plan-subject';
    for(const [key,name] of Object.entries(subjects)) {
      const option=el('option',name);option.value=key;picker.add(option);
    }
    const grade=el('select'); grade.id='plan-grade';
    const subjectLabel=el('label','计划学科');subjectLabel.htmlFor=picker.id;
    const gradeLabel=el('label','计划年级');gradeLabel.htmlFor=grade.id;
    const notices=el('p','','hint');notices.setAttribute('role','status');
    const stage=el('div',undefined,'plan-stage');
    let selectedGraph, gradeRequest=0;
    async function changeSubject() {
      const stamp=++gradeRequest, subject=picker.value;
      gradeLabel.textContent=subject==='ai_literacy'?'计划学段':'计划年级';
      grade.disabled=generate.disabled=true;
      try {
        const {graph}=await getGraph(subject,preferredEdition(activeStudyProfile(state),subject));
        if(stamp!==gradeRequest||!controls.isConnected) return;
        selectedGraph=graph;
        if(graph.edition?.courseCategories)gradeLabel.textContent='课程类别';
        grade.replaceChildren();
        const topics=graph.topics.filter(t=>graphSubject(t)===subject&&!t.external&&inEdition(t,graph.edition));
        const levels=[...new Set(topics.map(t=>t.grade))].sort((a,b)=>a-b);
        for(const level of levels) {
          const option=el('option',gradeName(level,topics.find(t=>t.grade===level)));option.value=String(level);grade.add(option);
        }
        grade.disabled=generate.disabled=!levels.length;
        notices.textContent=graph.edition?'按当前档案的 '+graph.edition.label+' 已映射范围安排章节。':'';
      }catch {if(stamp===gradeRequest)notices.textContent='学科数据暂时无法读取。';}
    }
    const generate=button('生成七天计划',()=>{
      if(!selectedGraph)return;
      const subject=picker.value, level=Number(grade.value);
      const existing=units.filter(run=>{
        if(run.subjectId!==subject)return false;
        if(!selectedGraph.edition)return run.grade==null||run.grade===level;
        const topic=selectedGraph.byId[run.goal];
        return topic?.catalog&&topic.grade===level;
      }).map(run=>selectedGraph.edition?{...run,edition:selectedGraph.edition.id,grade:level,scopeMode:'topic'}:run);
      const candidates=selectedGraph.topics.filter(t=>graphSubject(t)===subject && t.grade===level &&
        inEdition(t,selectedGraph.edition) && E.isTestable(selectedGraph,t.id));
      const highValue=candidates.slice().sort((a,b)=>selectedGraph.dependents[b.id].length-selectedGraph.dependents[a.id].length);
      const selected=new Set(existing.map(run=>run.goal));
      const fill=highValue.filter(t=>!selected.has(t.id)).slice(0,Math.max(0,6-existing.length));
      const order=E.topoSort(selectedGraph,fill.map(t=>t.id));
      const generated=order.map(id=>({bank:'curriculum',subjectId:subject,goal:id,grade:level,subject:subjects[subject],
        scopeMode:'topic',edition:selectedGraph.edition?.id??'',unit:selectedGraph.byId[id].name}));
      showPlan([...existing,...generated]);
    },'primary');
    picker.addEventListener('change',changeSubject);
    const subjectControl=el('div');subjectControl.append(subjectLabel,picker);
    const gradeControl=el('div');gradeControl.append(gradeLabel,grade);
    const runControl=el('div');runControl.append(generate);
    controls.append(subjectControl,gradeControl,runControl);panel.append(controls,notices,stage);
    function showPlan(entries) {
      stage.replaceChildren();
      if(!entries.length){stage.append(el('p','这个范围没有可安排的题目。','hint'));return;}
      const start=new Date();
      const planned=Array.from({length:7},(_,i)=>({i,run:i===6?null:entries[i%entries.length],date:start.getTime()+i*dayMs}));
      const list=el('ol',undefined,'tool-list');
      for(const day of planned) {
        list.append(line('第 '+(day.i+1)+' 天 · '+dateLabel(day.date),
          day.run ? day.run.subject+' · '+day.run.unit : '复测前六天的薄弱点',
          button(day.run?'打开专题':wrong.length?'去错题本':'从第一项复测',
            ()=>day.run?retest(day.run):wrong.length?ui.switchView('wrong'):retest(entries[0]))));
      }
      stage.append(el('h3','从今天开始'),list);
    }
    if(units.length)showPlan(units);
    changeSubject();
    return;
  }

  if (view === 'profiles') {
    heading('孩子档案','为每个孩子单独保存诊断记录和错题。档案存放在当前浏览器。');
    const grid=el('div',undefined,'profile-grid');
    const form=el('form',undefined,'tool-section learning-card profile-form');
    const formTitle=el('h3','添加孩子');
    const fields=el('div',undefined,'curriculum-controls');
    const label=el('label','昵称');label.htmlFor='profile-name';
    const name=el('input');name.id='profile-name';name.maxLength=32;name.required=true;name.autocomplete='off';
    const nickname=el('div');nickname.append(label,name);
    const grade=filterSelect('profile-grade','年级',[['','请选择年级'],...childGrades.map(value=>[value,value])]);
    const book=filterSelect('profile-textbook','教材版本',[['','未设置'],...textbooks.map(value=>[value,value])]);
    grade.select.required=true;
    fields.append(nickname,grade.field,book.field);
    const help=el('p','通用教材版本用于档案备注。按学科设置教材后，诊断、图谱和索引会跟随该孩子的教材目录。','hint');
    const editionDetails=el('details',undefined,'chapter-browser');
    editionDetails.append(el('summary','按学科设置教材'));
    const editionFields=el('div',undefined,'curriculum-controls');
    editionDetails.append(editionFields);
    let editions;
    function fillEditions(row) {
      editions={};
      editionFields.replaceChildren();
      for(const [subject,label] of Object.entries(subjects)) {
        if(editionChoices(subject).length===1)continue;
        editions[subject]=preferredEdition(row,subject);
        editionFields.append(editionPicker({el,id:'profile-edition-'+subject,subject,labelText:label,
          value:editions[subject],change:id=>{editions[subject]=id;}}));
      }
    }
    fillEditions();
    const submit=el('button','添加孩子','primary');submit.type='submit';
    const cancel=button('取消编辑',()=>editProfile());
    cancel.hidden=true;
    const formActions=el('div',undefined,'actions');formActions.append(submit,cancel);
    form.append(formTitle,fields,help,editionDetails,formActions);
    let editingId;
    function editProfile(row) {
      editingId=row?.id;
      formTitle.textContent=row?'编辑孩子档案':'添加孩子';
      submit.textContent=row?'保存档案':'添加孩子';
      cancel.hidden=!row;
      name.value=row?.name??'';grade.select.value=row?.grade??'';book.select.value=row?.textbook??'';
      fillEditions(row);
      name.focus();
    }

    for(const row of state.profiles) {
      const active=row.id===profile;
      const card=el('section',undefined,'learning-card profile-card');card.dataset.active=String(active);
      card.append(el('h3',row.name));
      const info=[row.grade,row.textbook].filter(Boolean);
      if(info.length)card.append(el('p',info.join(' · '),'hint'));
      const custom=Object.entries(subjects).map(([subject,label])=>{
        const edition=editionLabel(preferredEdition(row,subject));
        return edition?label+'：'+edition:'';
      }).filter(Boolean);
      if(custom.length)card.append(el('p',custom.join(' / '),'hint'));
      const count=state.runs.filter(run=>run.profile===row.id).length;
      card.append(el('p',(active?'当前档案 · ':'')+count+' 次诊断','hint'));
      const actions=el('div',undefined,'actions');
      if(active)actions.append(button('查看诊断历史',()=>ui.switchView('history')));
      else actions.append(button('设为当前档案',()=>startProfile(row.id),'primary'));
      actions.append(button('编辑',()=>editProfile(row)));
      if(row.id!==guest)actions.append(button('删除',()=>ui.confirmAction('删除孩子档案？',
        '「'+row.name+'」的诊断、错题和英语练习记录将从当前浏览器移除。','删除档案',()=>{
          try {removeStudyProfile(row.id);refresh();}
          catch(error) {panel.append(el('p','删除未完成。'+error.message,'error'));}
        },'取消')));
      card.append(actions);grid.append(card);
    }
    panel.append(grid,form);
    name.addEventListener('input',()=>name.setCustomValidity(''));
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const nickname=name.value.trim();
      if(!nickname){name.setCustomValidity('请输入昵称。');name.reportValidity();return;}
      const fields={name:nickname,grade:grade.select.value,textbook:book.select.value,editions};
      mutate(next=>{
        if(editingId) {
          const existing=next.profiles.find(row=>row.id===editingId);
          if(!existing)throw new Error('没有找到这个档案。');
          Object.assign(existing,fields);
        } else {
          const id=ui.makeId();
          next.profiles.push({id,...fields});next.active=id;
        }
      });
    });
    const io=el('div',undefined,'tool-section learning-card');
    const file=el('input'); file.type='file'; file.id='study-import'; file.accept='.json,application/json';
    const importLabel=el('label','选择备份文件以合并'); importLabel.htmlFor=file.id;
    file.addEventListener('change',async()=>{
      try {
        const selected=file.files[0];
        if(!selected) return;
        if(selected.size>5*1024*1024) throw new Error('备份文件超过 5 MB。');
        const imported=JSON.parse(await selected.text());
        mergeStudy(state,imported);
        ui.confirmAction('合并备份？','现有档案会保留，同编号记录保留较新的版本。','合并备份',
          ()=>mutate(next=>Object.assign(next,mergeStudy(next,imported))));
      } catch (e) { io.append(el('p',e.message,'error')); }
    });
    io.append(el('h3','备份与恢复'),button('导出本机备份',()=>download(state,'课堂练习-本机备份.json')),importLabel,file);
    panel.append(io);
    return;
  }

  if(view==='english')renderEnglishPractice(ui,state);
  if(view==='vocabulary')renderVocabulary(ui,state);
}
