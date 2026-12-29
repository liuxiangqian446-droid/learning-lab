import { validWordKey } from './vocabulary-model.mjs?v=2';
import { englishLessons } from './english-lessons.mjs?v=2';

const storageKey = 'classroom.study.v1';
export const guest = 'guest';
export const draftKey = id => 'classroom.diagnostic-draft.v1.'+id;
const empty = () => ({ version: 1, active: guest, profiles: [{ id: guest, name: '默认档案' }], runs: [], plans: [], reviews: [], english: [] });

function valid(row, fields) {
  return row && typeof row === 'object' && fields.every(key => typeof row[key] === 'string');
}

function validate(data) {
  if (!data || data.version !== 1 || ![data.profiles,data.runs,data.reviews,data.english].every(Array.isArray)) {
    throw new Error('文件不是本项目的课堂备份。');
  }
  const profiles = data.profiles.filter(row => valid(row, ['id','name']) && row.id.length <= 90 && row.name.length <= 32 &&
    ['grade','textbook'].every(key=>row[key]===undefined||(typeof row[key]==='string'&&row[key].length<=32)));
  if (profiles.length !== data.profiles.length || !profiles.some(row=>row.id===guest) ||
      profiles.length > 100 || new Set(profiles.map(row => row.id)).size !== profiles.length) {
    throw new Error('档案数据无效。');
  }
  const ids = new Set(profiles.map(row=>row.id));
  const belongs = row => ids.has(row.profile);
  const plans=data.plans??[];
  if(!Array.isArray(plans)||!plans.every(plan=>
    valid(plan,['profile','subject','edition','id','kind']) && belongs(plan) &&
    ['improve','finals'].includes(plan.kind) && Number.isSafeInteger(plan.grade) &&
    Number.isFinite(plan.start) && Number.isFinite(plan.updated) &&
    Array.isArray(plan.days) && plan.days.length>0 && plan.days.length<=7 &&
    plan.days.every(day=>Array.isArray(day)&&day.length<=12&&day.every(id=>typeof id==='string')) &&
    Array.isArray(plan.done) && plan.done.every(key=>typeof key==='string')
  ))throw new Error('复习计划格式无效。');
  const wordProgress=data.wordProgress??[];
  const customWords=data.customWords??[];
  const wordActivity=data.wordActivity??[];
  const dismissedWrong=data.dismissedWrong??[];
  const validWords=(rows,test)=>Array.isArray(rows)&&rows.every(row=>
    valid(row,['profile','word'])&&belongs(row)&&validWordKey(row.word)&&Number.isFinite(row.updatedAt)&&test(row));
  if(!validWords(wordProgress,row=>['UNFAMILIAR','FAMILIAR','LEARNED','MASTERED'].includes(row.stage)&&
       [row.memoryStrength,row.stability,row.repetitionCount,row.consecutiveRight,row.wrongCount,row.nextReviewAt]
         .every(value=>Number.isFinite(value)&&value>=0))||
     !validWords(customWords,row=>valid(row,['translation','example','exampleZh'])&&
       row.translation.length>0&&row.translation.length<=120&&row.example.length<=300&&row.exampleZh.length<=300)||
     !validWords(wordActivity,row=>typeof row.id==='string'&&row.id.length<=120&&
       (row.kind==='visit'||row.kind==='quiz'&&[0,1,2].includes(row.score)))) {
    throw new Error('词汇学习记录格式无效。');
  }
  if (!data.runs.every(row => valid(row, ['id','profile','subject','unit','subjectId','goal','bank','saved']) &&
       belongs(row) && Number.isFinite(Date.parse(row.saved)) && Array.isArray(row.results) &&
       row.results.every(item => valid(item,['id','name','status'])) &&
       Array.isArray(row.studyNext) && row.studyNext.every(item=>valid(item,['id','name','suggestion'])) &&
       Array.isArray(row.answers) &&
       row.answers.every(item => valid(item,['id','name','prompt']) && typeof item.index === 'number' &&
        (item.correct === null || typeof item.correct === 'boolean') &&
        (!item.choices || (Array.isArray(item.choices) && item.choices.every(choice=>valid(choice,['key','text'])))))) ||
      !data.reviews.every(row => valid(row,['profile','key']) && belongs(row) && Number.isFinite(row.at) &&
        Number.isFinite(row.due) && [0,1,2,3,4].includes(row.stage)) ||
      !Array.isArray(dismissedWrong) || !dismissedWrong.every(row=>valid(row,['profile','key']) && belongs(row) && Number.isFinite(row.at) && typeof row.dismissed==='boolean') ||
      !data.english.every(row => valid(row,['profile','on']) && belongs(row) && Number.isInteger(row.day) && row.day >= 1 && row.day <= englishLessons.length &&
        (row.reviewStage===undefined||(Number.isInteger(row.reviewStage)&&row.reviewStage>=0&&row.reviewStage<=4)))) {
    throw new Error('学习记录格式无效。');
  }
  return { version: 1, active: ids.has(data.active) ? data.active : guest, profiles, plans, runs: data.runs,
    reviews: data.reviews, english: data.english,
    ...(data.wordProgress?{wordProgress}:{}), ...(data.customWords?{customWords}:{}),
    ...(data.wordActivity?{wordActivity}:{}), ...(data.dismissedWrong?{dismissedWrong}:{}) };
}

export function readStudy() {
  const raw = localStorage.getItem(storageKey);
  return raw ? validate(JSON.parse(raw)) : empty();
}

export function activeStudyProfile(state=readStudy()) {
  return state.profiles.find(row=>row.id===state.active);
}

export function setStudyEdition(subject, edition) {
  return updateStudy(state=>{
    const profile=activeStudyProfile(state);
    profile.editions={...profile.editions,[subject]:edition};
  });
}

export function mergeStudy(existing, imported) {
  const incoming = validate(imported);
  const unique = (before, after, key, time) => {
    const map = new Map(before.map(row => [key(row),row]));
    for (const row of after) {
      const k = key(row);
      if (!map.has(k) || (time && time(row) > time(map.get(k)))) map.set(k,row);
    }
    return [...map.values()];
  };
  const wordId=row=>JSON.stringify([row.profile,row.word]);
  return validate({ ...existing,
    profiles: unique(existing.profiles,incoming.profiles,r=>r.id),
    plans: unique(existing.plans??[],incoming.plans,planKey,p=>p.updated),
    runs: unique(existing.runs,incoming.runs,r=>r.id,r=>Date.parse(r.saved)),
    reviews: unique(existing.reviews,incoming.reviews,r=>JSON.stringify([r.profile,r.key]),r=>r.at),
    dismissedWrong: unique(existing.dismissedWrong??[],incoming.dismissedWrong??[],r=>JSON.stringify([r.profile,r.key]),r=>r.at),
    english: unique(existing.english,incoming.english,r=>JSON.stringify([r.profile,r.day]),r=>r.reviewStage??0),
    wordProgress: unique(existing.wordProgress??[],incoming.wordProgress??[],wordId,r=>r.updatedAt),
    customWords: unique(existing.customWords??[],incoming.customWords??[],wordId,r=>r.updatedAt),
    wordActivity: unique(existing.wordActivity??[],incoming.wordActivity??[],r=>JSON.stringify([r.profile,r.id]),r=>r.updatedAt),
  });
}

export function updateStudy(change) {
  const state = readStudy();
  change(state);
  localStorage.setItem(storageKey, JSON.stringify(validate(state)));
  return state;
}

export function removeStudyProfile(id) {
  if(id===guest)throw new Error('默认档案不可删除。');
  updateStudy(state=>{
    state.profiles=state.profiles.filter(row=>row.id!==id);
    state.plans=state.plans.filter(p=>p.profile!==id);
    state.runs=state.runs.filter(row=>row.profile!==id);
    state.reviews=state.reviews.filter(row=>row.profile!==id);
    state.english=state.english.filter(row=>row.profile!==id);
    if(state.dismissedWrong)state.dismissedWrong=state.dismissedWrong.filter(row=>row.profile!==id);
    if(state.wordProgress)state.wordProgress=state.wordProgress.filter(row=>row.profile!==id);
    if(state.customWords)state.customWords=state.customWords.filter(row=>row.profile!==id);
    if(state.wordActivity)state.wordActivity=state.wordActivity.filter(row=>row.profile!==id);
    if(state.active===id)state.active=guest;
  });
  localStorage.removeItem(draftKey(id));
}

export function questionKey(run, item) {
  if(item.questionId&&item.revision)return item.questionId+'@'+item.revision;
  return item.questionId || JSON.stringify([run.bank,run.subjectId,item.id,item.index,item.prompt]);
}

export function wrongEntries(state, profile, now = Date.now(), includeDismissed = false) {
  const entries = new Map();
  for (const run of state.runs.filter(r=>r.profile===profile).sort((a,b)=>Date.parse(a.saved)-Date.parse(b.saved))) {
    for (const item of run.answers.filter(a=>a.correct!==true)) {
      const key = questionKey(run,item);
      const prior=entries.get(key);
      entries.set(key,{ key, item, run, at:Date.parse(run.saved),
        misses:(prior?.misses??0)+Number(item.correct===false), skips:(prior?.skips??0)+Number(item.correct===null) });
    }
  }
  const dismissed = new Map((state.dismissedWrong??[]).filter(r=>r.profile===profile&&r.dismissed).map(r=>[r.key,r.at]));
  return [...entries.values()].map(entry => {
    const review = state.reviews.find(r => r.profile===profile && r.key===entry.key && r.at>=entry.at);
    const stage = review?.stage ?? 0;
    const due = review?.due ?? entry.at;
    return { ...entry, stage, due, dueNow:stage<4 && due<=now, dismissed:(dismissed.get(entry.key)??-Infinity)>=entry.at };
  }).filter(row=>includeDismissed||!row.dismissed).sort((a,b)=>a.due-b.due);
}

export function setWrongDismissed(state, profile, keys, dismissed, now=Date.now()) {
  const selected=new Set(keys);
  state.dismissedWrong=(state.dismissedWrong??[]).filter(row=>row.profile!==profile||!selected.has(row.key));
  state.dismissedWrong.push(...[...selected].map(key=>({profile,key,at:now,dismissed})));
}

export function reviewWrong(state, profile, key, correct, now = Date.now()) {
  const entry = wrongEntries(state,profile,now).find(row=>row.key===key);
  if (!entry || entry.stage===4) return;
  const stage = correct ? entry.stage+1 : 0;
  const days = [1,3,7,15];
  state.reviews = state.reviews.filter(r=>r.profile!==profile || r.key!==key);
  state.reviews.push({ profile,key,stage,at:now,due:now+(days[stage] ?? 0)*86400000 });
}

export function planKey(plan) {
  return JSON.stringify([plan.profile,plan.kind,plan.subject,plan.edition,plan.grade]);
}
