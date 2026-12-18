import './upstream/engine.js?v=3';
import { getEdition, projectTopic, inEdition } from './catalog-editions.mjs?v=4';

export const E=globalThis.DiagEngine;
export const subjects = {
  math:'数学',chinese:'语文',english:'英语',physics:'物理',chemistry:'化学',biology:'生物',
  history:'历史',geography:'地理',morality:'道德与法治',science:'科学',politics:'思想政治',
  ai_literacy:'人工智能素养',coding:'编程',
};
export const aiModes = {topic:'单知识点',chapter:'按维度',grade:'整学段'};
export const aiStages = {1:'小学',7:'初中',10:'高中'};
// Questions whose answer or grading semantics changed despite retaining their IDs.
const revisions=new Map([['cns_j006_q2','a653382'],
  ...['cnh_j061_q1','cnm_001_q1','cnm_115_q5','cnm_h087_q4'].map(id=>[id,'e8284bb'])]);
export const questionRevision = id => revisions.get(id);
export const stageModes = { topic:'单知识点',chapter:'整章',volume:'整册',grade:'整年级' };
export const gradeNames = ['','一年级','二年级','三年级','四年级','五年级','六年级','七年级','八年级','九年级'];
export const graphSubject = topic => topic.subject || 'math';
export const normalizeChapter = topic => {
  if(topic.catalog)return topic.catalog.volume+' '+topic.catalog.unit;
  const parts=E.parseChapter(topic.chapter ?? '');
  return [parts.volume,parts.chapterNo,parts.chapterName].filter(Boolean).join(' ') || topic.chapter || '未分章';
};
export const volumeOf = topic => topic.catalog?.volume || E.parseChapter(topic.chapter ?? '').volume || (topic.semester ?? '全');
export const gradeName = (grade,topic) => topic.catalog?.year ?? gradeNames[grade] ?? volumeOf(topic);
export const asText = value => Array.isArray(value) ? value.map(asText).join('、') :
  value && typeof value==='object' ? JSON.stringify(value) : String(value ?? '');

const requests=new Map();
async function read(name) {
  if(!requests.has(name)) requests.set(name,fetch(new URL('./source-data/'+name+'.json?v=e8284bb',import.meta.url))
    .then(response=>{if(!response.ok)throw Error('无法读取 '+name);return response.json();})
    .catch(error=>{requests.delete(name);throw error;}));
  return requests.get(name);
}
const index = new Map();
const graphs = new Map();
const termOrder = {上:0,全:1,下:2};
function bookOrder(topic) {
  const title=topic.catalog?.volume;
  const number=title?.match(/^(?:选择性)?必修第([一二三四])册$/)?.[1];
  return number ? '一二三四'.indexOf(number)+(title.startsWith('选择性')?4:0) : 0;
}

function displayTopic(topic) {
  if(topic.subject==='coding'){
    return {...topic,catalog:{year:gradeNames[topic.grade],volume:'编程闯关',
      unit:topic.chapter.split(' · ').at(-1)}};
  }
  if(topic.subject==='ai_literacy'){
    const year=aiStages[topic.grade];
    return {...topic,catalog:{year,volume:topic.chapter,unit:topic.domain}};
  }
  if(topic.subject==='science'&&topic.grade===9&&topic.semester==='下'){
    const volume='九年级下册（2013 审定旧版）';
    const unit=topic.chapter.replace(/^九年级下册\s*/,'');
    return {...topic,chapter:volume+' '+unit,catalog:{year:'九年级',volume,unit}};
  }
  return topic;
}

export async function getIndex() {
  if (!index.has('all')) index.set('all',Promise.all([read('topics'),read('dependencies'),read('cn-curriculum-standards'),read('id-aliases'),read('ai-literacy-cross-links'),read('coding-cross-links')])
    .then(([raw,dependencies,standards,aliases,aiLinks,codingLinks])=>{
      const topics=raw.map(displayTopic);
      const byId=new Map(topics.map(row=>[row.id,row]));
      const crossLinks=new Map();
      function connect(from,to){
        if(!crossLinks.has(from))crossLinks.set(from,[]);
        crossLinks.get(from).push(byId.get(to));
      }
      for(const {aiTopicId,codingTopicId,linkedTopicId} of [...aiLinks.links,...codingLinks.links]){
        const from=aiTopicId??codingTopicId;
        if(!byId.has(from)||!byId.has(linkedTopicId))continue;
        connect(from,linkedTopicId);
        connect(linkedTopicId,from);
      }
      return {topics,byId,crossLinks,dependencies,aliases:aliases.aliases??aliases,
        standards:new Map(standards.items.map(row=>[row.id,row]))};
    }).catch(e=>{index.delete('all');throw e;}));
  return index.get('all');
}
export async function getGraph(subject, editionId='') {
  const included=subject==='politics'?[subject,'morality']:[subject];
  if(!graphs.has(subject)) graphs.set(subject,Promise.all([getIndex(),...included.map(key=>read('questions/'+key))])
    .then(([db,...banks])=>{
      const topics=db.topics.filter(row=>included.includes(graphSubject(row)));
      return {db,graph:E.buildGraph(topics,db.dependencies,banks.flat())};
    }).catch(e=>{graphs.delete(subject);throw e;}));
  const [base,edition]=await Promise.all([graphs.get(subject),getEdition(subject,editionId)]);
  if(!edition)return {...base,edition};
  const order=id=>edition.order?.get(id)??Number.MAX_SAFE_INTEGER;
  const topics=base.graph.topics.map(topic=>projectTopic(topic,edition)).sort((a,b)=>
    a.grade-b.grade || (termOrder[a.semester]??3)-(termOrder[b.semester]??3) || bookOrder(a)-bookOrder(b) || order(a.id)-order(b.id));
  const byId=Object.fromEntries(topics.map(topic=>[topic.id,topic]));
  return {db:base.db,graph:{...base.graph,topics,byId,edition},edition};
}
export const getQuestionBank = subject => read('questions/'+subject);
export function sameScope(t,goal,mode) {
  if(mode==='topic') return t.id===goal.id;
  if(t.grade!==goal.grade) return false;
  if(mode==='chapter') return normalizeChapter(t)===normalizeChapter(goal);
  if(mode==='volume') return volumeOf(t)===volumeOf(goal);
  return true;
}
export function selectTargets(graph,goalId,mode,progress) {
  const goal=graph.byId[goalId];
  if(!goal) return [];
  return graph.topics.filter(row=>inEdition(row,graph.edition) && sameScope(row,goal,mode) && E.isTestable(graph,row.id) &&
    graphSubject(row)===graphSubject(goal) &&
    (mode==='topic' || progress!=='上' || graph.edition?.courseCategories || !graph.edition&&goal.grade>=10 || row.semester!=='下')).map(row=>row.id);
}

export function startSession(graph,targets,options) {
  return E.createSession(graph,targets,{
    limit:options.limit, confirm:options.confirm, seed:options.seed,
    mode:options.mode==='grade'||options.mode==='volume'?'screen':'target',
    avoid:options.avoid,
  });
}
export function assessValue(question,user) {
  if(user===null) return 'skip';
  return E.judgeQuestion(question,String(user)).verdict;
}
export function questionSpec({type,answer,accept,unordered,percent,choices,max_items,single_value}) {
  return {type,answer,accept,unordered,percent,choices,max_items,single_value};
}
export function answerHint(question) {
  if(question?.type!=='numeric'||!question.max_items)return '';
  if(question.max_items===1)return '填写 1 个数值。';
  return '填写 '+question.max_items+' 个数值，用逗号隔开。'+(question.unordered?'顺序不限。':'请按题目给出的顺序填写。');
}
export function answerInputError(question,value) {
  if(question?.type==='numeric'&&question.max_items&&E.answerItemCount(value)>question.max_items){
    return '这道题最多填写 '+question.max_items+' 个数值。';
  }
  return '';
}
export function applyResult(graph,session,item,result,value) {
  if(result==='skip') {
    // 跳过推进队列，仍占本轮题量；不据此断言知识点薄弱。
    return {...session,status:{...session.status,[item.topicId]:{s:'unknown',src:'direct'}},
      answers:session.answers.concat([{id:item.topicId,qid:item.question.id,result:'skip'}])};
  }
  return E.applyAnswer(graph,session,item.topicId,result,{text:value});
}
export function summarizeAsReport(graph,session,records) {
  const s=E.summarize(graph,session), pending=new Set(s.unconfirmed);
  const resultLabels={mastered:'已掌握',shaky:'表现不稳',weak:'薄弱',unknown:'未测'};
  const results=session.order.map(id=>{
    const outcome=E.statusOf(session,id), recorded=session.status[id];
    const status= pending.has(id) || (outcome==='unknown'&&session.answers.some(a=>a.id===id))
      ? '证据不足'
      : outcome==='mastered'&&recorded?.src==='inferred' ? '推断掌握（未直接测）' : resultLabels[outcome];
    return {id,name:graph.byId[id].name,status};
  });
  return {
    ...s,results,chapters:E.chapterSummary(graph,session),
    studyNext:s.path.filter(item=>!pending.has(item.id)).map(item=>({
      id:item.id,name:graph.byId[item.id].name,suggestion:item.isRoot?'先复核这组题与先修关系，再做变式题。':'按顺序巩固或复测。',
    })), answers:records,
  };
}
