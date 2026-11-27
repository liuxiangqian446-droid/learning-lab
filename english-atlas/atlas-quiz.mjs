import {validWordKey} from './vocabulary-model.mjs';

const modes=new Set(['spelling','batch','recall']);
export function findQuizRound(state,profile) {
  const saved=Array.isArray(state.quizRounds)?state.quizRounds.find(row=>row?.profile===profile):undefined;
  if(!saved||!modes.has(saved.mode)||!Array.isArray(saved.words)||saved.words.length<1||saved.words.length>50||
      !saved.words.every(validWordKey)||!Number.isInteger(saved.cursor)||saved.cursor<0||saved.cursor>=saved.words.length||
      typeof saved.id!=='string'||new Set(saved.words).size!==saved.words.length||
      ![saved.correct,saved.unsure,saved.wrong,saved.skipped].every(count=>Number.isInteger(count)&&count>=0)||
      saved.correct+saved.unsure+saved.wrong+saved.skipped!==saved.cursor||
      (saved.mode==='batch'&&saved.cursor!==0))return undefined;
  return saved;
}
export function replaceQuizRound(state,profile,round) {
  state.quizRounds=(Array.isArray(state.quizRounds)?state.quizRounds:[]).filter(row=>row?.profile!==profile);
  if(round&&round.cursor<round.words.length)state.quizRounds.push(round);
}
export function advanceQuizRound(round,answers,skipped=false) {
  if(!round)return null;
  const expected=round.mode==='batch'?round.words:round.words.slice(round.cursor,round.cursor+1);
  if(!skipped&&(answers.length!==expected.length||answers.some(([word],index)=>word!==expected[index]))) {
    throw Error('本轮题目已变化，请从测验入口继续。');
  }
  const count=rating=>answers.filter(([,score])=>score===rating).length;
  return {...round,cursor:round.cursor+(skipped?1:answers.length),correct:round.correct+count(2),
    unsure:round.unsure+count(1),wrong:round.wrong+count(0),skipped:round.skipped+(skipped?1:0)};
}

export function renderQuizMenu({ui,section,tr,books,entries,records,selectedWords,groupSize,currentBook,resume,begin,discard}) {
  const {el,button}=ui;
  section.append(el('h3',tr('词汇测验','Vocabulary quiz')));
  if(resume) {
    section.append(el('p',tr('有一轮未完成。已作答 '+resume.cursor+' / '+resume.words.length+' 个词。',
      'You have an unfinished quiz. '+resume.cursor+' / '+resume.words.length+' words answered.'),'hint'));
    const actions=el('div',undefined,'actions');
    actions.append(button(tr('继续上次测验','Resume quiz'),()=>begin(resume),'primary'),
      button(tr('放弃未完成测验','Discard unfinished quiz'),discard));
    section.append(actions,el('p','','error'));
    return;
  }
  section.append(el('p',tr('先选出题范围，再选测验方式。','Choose the word source and quiz mode.'),'hint'));
  const fields=el('div',undefined,'curriculum-controls atlas-quiz-controls');
  section.append(fields);
  function selectField(name,items) {
    const label=el('label',name);
    const control=el('select');
    label.append(control);fields.append(label);
    fill(control,items);
    return {label,control};
  }
  function fill(control,items) {
    control.replaceChildren();
    for(const [value,label] of items) {
      const option=el('option',label);option.value=value;control.append(option);
    }
  }
  const source=selectField(tr('出题范围','Word source'),[
    ['library',tr('按词库分组','Word book group')],['unfamiliar',tr('不熟悉的单词','Unfamiliar words')],
    ['random',tr('随机抽词','Random words')],['selected',tr('已勾选单词','Selected words')],
  ]);
  const book=selectField(tr('选择词库','Choose a word book'),books.map(row=>[row.id,row.name]));
  book.control.value=books.some(row=>row.id===currentBook)?currentBook:books.find(row=>row.name==='CET4')?.id??books[0]?.id??'';
  const group=selectField(tr('选择分组','Choose a group'),[]);
  const amount=selectField(tr('题量','Word count'),[5,10,20,30,50].map(size=>[String(size),String(size)]));
  amount.control.value='20';
  const note=el('p','','hint');note.setAttribute('role','status');
  const actions=el('div',undefined,'actions');
  const modes=[['recall',tr('开始主动回忆','Start active recall')],['spelling',tr('开始逐题拼写','Start spelling')],
    ['batch',tr('开始批量拼写','Start batch spelling')]];
  const starts=modes.map(([mode,title])=>button(title,()=>{
    const words=collect(true);
    if(words.length)begin({mode,words});
  },mode==='recall'?'primary':'secondary'));
  actions.append(...starts);
  section.append(note,actions,el('p','','error'));

  function chooseGroups() {
    const selected=books.find(row=>row.id===book.control.value);
    const count=selected?.words.size??0;
    const groups=Array.from({length:Math.ceil(count/groupSize)},(_,index)=>[
      String(index),tr('第 '+(index+1)+' 组 · '+(index*groupSize+1)+'–'+Math.min(count,(index+1)*groupSize),
        'Group '+(index+1)+' · '+(index*groupSize+1)+'–'+Math.min(count,(index+1)*groupSize)),
    ]);
    fill(group.control,groups);
  }
  function collect(randomize=false) {
    const mode=source.control.value;
    const limit=Number(amount.control.value);
    if(mode==='library') {
      const selected=books.find(row=>row.id===book.control.value);
      const start=Number(group.control.value)*groupSize;
      return [...(selected?.words??[])].slice(start,start+groupSize);
    }
    if(mode==='selected')return [...selectedWords].slice(0,limit);
    const pool=new Set(books.flatMap(row=>[...row.words]));
    const seenAt=Date.now();
    const libraryWords=[...pool].filter(word=>entries.has(word));
    const candidates=mode==='unfamiliar'?
      [...new Set([...records.values()].filter(row=>row.nextReviewAt<=seenAt||row.stage==='UNFAMILIAR')
        .sort((a,b)=>a.nextReviewAt-b.nextReviewAt).map(row=>row.word)
        .concat(libraryWords.filter(word=>!records.has(word))))]:libraryWords;
    if(mode==='random'&&randomize) {
      for(let i=0;i<Math.min(limit,candidates.length);i++) {
        const j=i+Math.floor(Math.random()*(candidates.length-i));
        [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
      }
    }
    return candidates.slice(0,limit);
  }
  function refresh() {
    const library=source.control.value==='library';
    book.label.hidden=group.label.hidden=!library;
    amount.label.hidden=library;
    const words=collect();
    note.textContent=source.control.value==='selected'&&!words.length?
      tr('回到「词汇学习」，打开「勾选测验单词」后选词。','Go to Word study, enable selection and tick words.'):
      tr('本轮 '+words.length+' 个单词','This quiz has '+words.length+' words');
    for(const control of starts)control.disabled=!words.length;
  }
  source.control.addEventListener('change',refresh);
  book.control.addEventListener('change',()=>{chooseGroups();refresh();});
  group.control.addEventListener('change',refresh);
  amount.control.addEventListener('change',refresh);
  chooseGroups();refresh();
}
