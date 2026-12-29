import { englishLessons, sceneFor } from './english-lessons.mjs?v=2';
import { englishProgress, localDate } from './english-progress.mjs';
import { updateStudy } from './study-store.mjs?v=10';

const wordLocale='en-US';
const total=englishLessons.length;
const lessonByDay=new Map(englishLessons.map(lesson=>[lesson.day,lesson]));
const cleanEnglish=text=>text.toLowerCase().replaceAll('’',"'").replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();

function track(day,suffix='') {
  return new URL('./audio/english/day-'+String(day).padStart(2,'0')+suffix+'.mp3',import.meta.url).href;
}

function narration(day,text,suffix='',options={}) {
  return day<=30?{...options,src:track(day,suffix)}:{...options,text};
}

function mountPlayer(ui) {
  const {el,button}=ui;
  const audio=el('audio');
  audio.dataset.lessonAudio='';
  audio.preload='none';
  const feedback=el('p','','hint');
  feedback.setAttribute('role','status');
  const stopButton=button('停止朗读',stop);
  stopButton.hidden=true;
  audio.hidden=true;
  let sequence=0, queue=[], position=0, current, timer=0, utterance, highlight=()=>{};

  function stop() {
    sequence++;
    clearTimeout(timer);
    audio.pause();
    if(utterance)window.speechSynthesis.cancel();
    utterance=null;
    current=null;
    highlight(-1);
    feedback.textContent='';
    stopButton.hidden=true;
  }
  async function startPart(id) {
    if(id!==sequence||!audio.isConnected)return;
    current=queue[position];
    if(!current){stop();return;}
    highlight(current.index??-1);
    if(!current.src){
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
        stop();feedback.textContent='当前浏览器无法使用英语语音，可继续阅读和练习。';return;
      }
      const part=current;
      utterance=new SpeechSynthesisUtterance(part.text);
      utterance.lang=wordLocale;
      utterance.rate=part.rate??1;
      const voices=window.speechSynthesis.getVoices();
      const voice=voices.find(v=>v.lang===wordLocale)??voices.find(v=>v.lang.startsWith('en'));
      if(voice)utterance.voice=voice;
      utterance.onboundary=event=>{
        if(id===sequence&&part.weights)markProgress(part,event.charIndex/part.text.length);
      };
      utterance.onend=()=>{if(id===sequence){utterance=null;finishPart();}};
      utterance.onerror=()=>{
        if(id!==sequence)return;
        stop();feedback.textContent='设备的英语语音暂时无法播放，可继续阅读和练习。';
      };
      window.speechSynthesis.speak(utterance);
      return;
    }
    audio.src=current.src;
    audio.playbackRate=current.rate??1;
    try {await audio.play();}
    catch(error) {
      if(id!==sequence||!audio.isConnected||error.name==='AbortError')return;
      stop();
      feedback.textContent='音频暂时无法播放，请重试。';
    }
  }
  function finishPart(){
    if(!current)return;
    const id=sequence;
    const gap=current.gap??0;
    position++;
    if(position===queue.length){stop();return;}
    highlight(-1);
    timer=setTimeout(()=>startPart(id),gap);
  }
  audio.addEventListener('ended',finishPart);
  audio.addEventListener('stop-lesson',stop);
  function markProgress(part,fraction){
    const index=part.weights.findIndex(weight=>fraction<weight);
    highlight(index<0?part.weights.length-1:index);
  }
  audio.addEventListener('timeupdate',()=>{
    if(!current?.weights||!audio.duration)return;
    markProgress(current,audio.currentTime/audio.duration);
  });
  function play(parts,setHighlight=()=>{}) {
    stop();
    highlight=setHighlight;
    queue=parts;
    position=0;
    stopButton.hidden=false;
    feedback.textContent='正在朗读';
    startPart(sequence);
  }
  return {audio,feedback,stopButton,play,stop};
}

function sortedWordsUI(ui,lesson,onCorrect) {
  const {el,button}=ui;
  const words=lesson.words.map(word=>word.en);
  const order=words.map((_,index)=>index).reverse();
  if(order.every((index,slot)=>words[index]===words[slot])) {
    const different=order.findIndex(index=>words[index]!==words[order[0]]);
    if(different>0)[order[0],order[different]]=[order[different],order[0]];
  }
  const selected=[];
  let solved=false;
  const box=el('div',undefined,'english-sorter');
  const line=el('div',undefined,'english-word-row english-slots');
  line.setAttribute('aria-label','已选词卡');
  const pool=el('div',undefined,'english-word-row english-pool');
  pool.setAttribute('aria-label','待选词卡');
  const feedback=el('p','','hint');feedback.setAttribute('role','status');
  const reset=button('重新排列',()=>{selected.length=0;solved=false;feedback.textContent='';draw();});
  box.append(line,pool,feedback,reset);
  function draw() {
    line.replaceChildren();
    pool.replaceChildren();
    for(let index=0;index<words.length;index++) {
      const word=selected[index];
      if(word===undefined){line.append(el('span',String(index+1),'english-slot'));continue;}
      const chip=button(words[word],()=>{
        selected.splice(index,1);
        feedback.textContent='';
        draw();
        pool.querySelector('button')?.focus();
      },'secondary');
      chip.disabled=solved;
      chip.setAttribute('aria-label','取回 '+words[word]);
      line.append(chip);
    }
    for(const index of order.filter(index=>!selected.includes(index))) {
      const chip=button(words[index],()=>{
        selected.push(index);
        if(selected.length===words.length) {
          solved=selected.every((word,position)=>words[word]===words[position]);
          feedback.textContent=solved?'顺序正确。':'顺序还不对，点上面的词卡取回后再试。';
          if(solved)onCorrect();
        }
        draw();
        (pool.querySelector('button')??line.querySelector('button:not(:disabled)')??reset).focus();
      });
      pool.append(chip);
    }
  }
  draw();
  return box;
}

export function renderEnglishPractice(ui,state) {
  const {el,button,panel,profile,refresh,chooseEnglish}=ui;
  const today=localDate();
  const progress=englishProgress(state,profile,total,today);
  const currentDay=progress.completedToday?.day??progress.nextDay??total;
  const chosenDay=lessonByDay.has(ui.englishDay)?ui.englishDay:currentDay;
  panel.append(el('h2','英语每日一句'),el('p','听原句、看中英文对照，再排词卡和换词造句。','support'));
  const select=el('select');select.id='english-day';
  for(const lesson of englishLessons) {
    const day=lesson.day;
    const name='第 '+day+' 课'+(progress.learned.has(day)?' · 已学':day===progress.nextDay&&!progress.completedToday?' · 今日新句':'');
    const option=el('option',name);option.value=String(day);select.append(option);
  }
  select.value=String(chosenDay);
  select.addEventListener('change',()=>chooseEnglish(Number(select.value)));
  const label=el('label','选择英语课程');label.htmlFor=select.id;
  const header=el('div',undefined,'tool-section english-course-control');
  header.append(label,select);
  const profileLabel=el('label','当前档案');profileLabel.htmlFor='english-profile';
  if(state.profiles.length>1) {
    const profileSelect=el('select');profileSelect.id=profileLabel.htmlFor;
    for(const row of state.profiles) {
      const option=el('option',row.name);option.value=row.id;profileSelect.append(option);
    }
    profileSelect.value=profile;
    profileSelect.addEventListener('change',()=>ui.startProfile(profileSelect.value));
    const picker=el('div',undefined,'english-profile-picker');picker.append(profileLabel,profileSelect);header.append(picker);
  } else {
    header.append(el('p','当前档案 · '+(state.profiles[0]?.name??'默认档案'),'hint'));
  }
  if(chosenDay!==currentDay)header.append(button('回到今日学习',()=>chooseEnglish(currentDay)));
  panel.append(header);
  const player=mountPlayer(ui);
  const playerBar=el('div',undefined,'actions');playerBar.append(player.stopButton,player.feedback);
  panel.append(player.audio,playerBar);
  const host=el('div',undefined,'english-practice');
  panel.append(host);

  function group(title,subtext) {
    const section=el('section',undefined,'learning-card english-block');
    section.append(el('h3',title));
    if(subtext)section.append(el('p',subtext,'hint'));
    return section;
  }
  function imageFor(lesson) {
    return ui.svgImage?.(sceneFor(lesson),'句意场景');
  }
  function playSentence(lesson,rate=1,highlight) {
    const count=lesson.words.reduce((sum,w)=>sum+Math.max(2,w.en.length),0);
    let position=0;
    const weights=highlight?lesson.words.map(w=>(position+=Math.max(2,w.en.length))/count):undefined;
    player.play([narration(lesson.day,lesson.sentence,'',{rate,weights})],highlight);
  }
  function drawLesson(day) {
    player.stop();
    host.replaceChildren();
    const lesson=lessonByDay.get(day);
    const canCheckIn=day===progress.nextDay&&!progress.completedToday;
    const checks={meaning:false,order:false,variant:false};
    const marks=el('ul',undefined,'english-checks');
    const finish=button('完成今日一句',()=>{
      try {
        updateStudy(next=>{
          const latest=englishProgress(next,profile,total);
          if(latest.nextDay!==day||latest.completedToday)throw Error('今日进度已变化，请刷新后再试。');
          next.english.push({profile,day,on:localDate()});
        });
        refresh();
      } catch(error) {checkFeedback.textContent=error.message;}
    },'primary');
    finish.disabled=true;
    const checkFeedback=el('p','','hint');checkFeedback.setAttribute('role','status');
    function updateChecks() {
      marks.replaceChildren(...[['meaning','查看翻译'],['order','词卡排对'],['variant','完成造句']].map(([key,name])=>
        el('li',(checks[key]?'已完成 · ':'待完成 · ')+name,checks[key]?'english-done':'')));
      finish.disabled=!Object.values(checks).every(Boolean);
    }
    function mark(key) {checks[key]=true;updateChecks();}

    const learned=progress.learned.has(day);
    const intro=group('第 '+day+' 句',learned?'已学过，可以随时回看。':canCheckIn?'听一遍，看看动画，猜猜这句话的意思。':'这句可以预习。新句按顺序打卡，每天可完成一句。');
    const picture=imageFor(lesson);if(picture)intro.append(picture);
    const wordGroups=lesson.words.map(()=>[]);
    function highlight(index) {
      wordGroups.forEach((group,position)=>{
        for(const word of group)word.classList.toggle('is-spoken',position===index);
      });
    }
    let lastTap=-1,tapTime=0;
    function tapWord(index) {
      const now=Date.now();
      const slow=lastTap===index&&now-tapTime<3000;
      lastTap=slow?-1:index;tapTime=now;
      player.play([narration(day,lesson.words[index].en,'-word-'+(index+1),{rate:slow?.6:1,index})],highlight);
    }
    const sentence=el('div',undefined,'english-sentence english-word-row');
    sentence.setAttribute('lang',wordLocale);
    lesson.words.forEach((word,index)=>{
      const control=button(word.en,()=>tapWord(index),'english-sentence-word');
      control.title='点击听发音，再点一次慢读';
      wordGroups[index].push(control);sentence.append(control);
    });
    sentence.append(el('span',lesson.sentence.match(/[.!?]$/u)?.[0]??''));
    intro.append(sentence);
    const listen=el('div',undefined,'actions english-listen');
    const read=()=>playSentence(lesson,1,highlight);
    const slow=()=>playSentence(lesson,.6,highlight);
    const words=()=>player.play(lesson.words.map((word,index)=>
      narration(day,word.en,'-word-'+(index+1),{index,rate:.75,gap:420})),highlight);
    listen.append(button('朗读原句',read,'primary'),button('慢速朗读',slow),button('逐词慢读',words));
    if(day>30)listen.append(el('p','朗读使用设备的英语语音。','hint'));
    intro.append(listen);

    const translation=group('中英文对照');
    function layer(text,content) {
      const detail=el('details',undefined,'review');
      detail.append(el('summary',text),content);
      detail.addEventListener('toggle',()=>{if(detail.open)mark('meaning');});
      translation.append(detail);
    }
    const pairs=el('div',undefined,'english-word-row');
    const literal=el('div',undefined,'english-word-row');
    const chips=el('div',undefined,'english-word-row');
    for(const [index,word] of lesson.words.entries()) {
      const pair=el('div',undefined,'english-pair');
      const en=el('strong',word.en);en.lang=wordLocale;
      pair.append(en,el('span',word.zh));pairs.append(pair);
      const text=el('span',word.zh,'english-literal');literal.append(text);
      const chip=button('',()=>tapWord(index),'secondary english-pair');
      const sound=el('strong',word.en);sound.lang=wordLocale;
      chip.append(sound,el('span',word.zh));chips.append(chip);
      wordGroups[index].push(pair,text,chip);
    }
    layer('第 1 层 · 逐词对照',pairs);
    layer('第 2 层 · 按英文顺序看字面意思',literal);
    layer('第 3 层 · 整句的中文意思',el('p',lesson.translation));
    const pronunciation=group('拆词发音','点词卡听单词，三秒内再点同一个词就慢读。');
    pronunciation.append(chips,el('p',lesson.tip,'english-tip'));
    const follow=group('跟读','跟着音频和高亮的词读一遍。');
    const followActions=el('div',undefined,'actions');
    followActions.append(button('慢速跟读',slow),button('常速跟读',read));follow.append(followActions);

    const sort=group('词卡排序','点下方词卡排成原句。点已放入的词可取回。');
    sort.append(sortedWordsUI(ui,lesson,()=>{mark('order');read();}));
    const build=group('换词造句','点一个词，看看它放进句子后的英语和中文。');
    const english=el('p',undefined,'english-built');english.lang=wordLocale;
    const chinese=el('p','','english-built-translation');chinese.setAttribute('aria-live','polite');
    const base=lesson.sentence.replace(/[.!?]$/u,'').split(' ');
    const variants=lesson.variants.map(variant=>variant.en.replace(/[.!?]$/u,'').split(' '));
    const slot=base.findIndex((word,index)=>variants.some(words=>words[index]!==word));
    english.textContent=base.map((word,index)=>index===slot?'____':word).join(' ')+(lesson.sentence.match(/[.!?]$/u)?.[0]??'');
    const choices=el('div',undefined,'english-word-row');choices.setAttribute('aria-label','替换词');
    const choiceButtons=lesson.variants.map((variant,index)=>{
      const control=button(variants[index][slot]??variant.en,()=>{
        english.textContent=variant.en;chinese.textContent=variant.zh;
        for(const item of choiceButtons)item.setAttribute('aria-pressed',String(item===control));
        player.play([narration(day,variant.en,'-variant-'+(index+1),{rate:.9})]);
        mark('variant');
      },'filter-pill');
      control.lang=wordLocale;
      control.setAttribute('aria-pressed','false');
      return control;
    });
    choices.append(...choiceButtons);
    const draftLabel=el('label','自己造一句');draftLabel.htmlFor='sentence-draft';
    const draft=el('input');draft.id=draftLabel.htmlFor;draft.placeholder='照这个句型写一句英语';draft.lang=wordLocale;
    build.append(english,chinese,choices,draftLabel,draft);
    host.append(intro,translation,pronunciation,follow,sort,build);

    if(canCheckIn) {
      const check=group('今日三项打卡');
      check.append(marks,finish,checkFeedback);updateChecks();host.append(check);
    } else if(progress.completedToday&&day===progress.completedToday.day) {
      const next=progress.nextDay?lessonByDay.get(progress.nextDay):null;
      const complete=group(next?'今日已打卡':total+' 句已全部学完');
      if(next) {
        complete.append(el('h4','明日预告'));
        const line=el('p',next.sentence);line.lang=wordLocale;
        complete.append(line,el('p',next.translation,'hint'));
      }
      host.append(complete);
    }
  }

  function drawReview(review) {
    player.stop();
    host.replaceChildren();
    const lesson=lessonByDay.get(review.day);
    const card=group('复习第 '+review.day+' 句 · 第 '+(review.round+1)+' 轮','先排对词卡，再完成听写。复习不占今日新句名额。');
    card.append(button('返回今日学习',()=>drawLesson(chosenDay)));
    const picture=imageFor(lesson);if(picture)card.append(picture);
    let ordered=false,dictated=false;
    const update=()=>{finish.disabled=!(ordered&&dictated);};
    card.append(el('h4','词卡排序'),sortedWordsUI(ui,lesson,()=>{ordered=true;update();}));
    card.append(el('h4','听写'));
    const actions=el('div',undefined,'actions');
    actions.append(button('播放听写',()=>playSentence(lesson)),button('慢速播放',()=>playSentence(lesson,.6)));
    const form=el('form',undefined,'english-dictation');
    const label=el('label','听写答案');label.htmlFor='english-dictation';
    const input=el('input');input.id=label.htmlFor;input.required=true;input.autocomplete='off';
    input.autocapitalize='off';input.spellcheck=false;input.lang=wordLocale;
    const submit=el('button','检查听写','secondary');submit.type='submit';
    const message=el('p','','hint');message.setAttribute('role','status');
    form.append(label,input,submit,message);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      dictated=cleanEnglish(input.value)===cleanEnglish(lesson.sentence);
      message.textContent=dictated?'写对了：'+lesson.sentence:'再听一遍，检查单词拼写和顺序。';
      if(dictated)input.disabled=submit.disabled=true;
      update();
    });
    const finish=button('完成这次复习',()=>{
      try {
        updateStudy(next=>{
          const current=englishProgress(next,profile,total).reviews.find(row=>row.day===review.day);
          if(current?.round!==review.round)throw Error('本轮复习状态已变化，请刷新后再试。');
          next.english.find(row=>row.profile===profile&&row.day===review.day).reviewStage=review.round+1;
        });
        refresh();
      } catch(error) {message.textContent=error.message;}
    },'primary');
    finish.disabled=true;
    card.append(actions,form,finish);host.append(card);
  }

  const schedule=group('今日复习',progress.reviews.length?'到期 '+progress.reviews.length+' 句，按到期顺序复习。':'今天没有到期的复习。');
  const reviewButtons=el('div',undefined,'actions');
  for(const review of progress.reviews.slice(0,5)) {
    reviewButtons.append(button('复习第 '+review.day+' 句',()=>{
      drawReview(review);
      const heading=host.querySelector('h3');heading.tabIndex=-1;heading.focus();
    }));
  }
  schedule.append(reviewButtons);
  panel.insertBefore(schedule,player.audio);

  const streak=progress.streak?' · 连续学习 '+progress.streak+' 天':'';
  const progressCard=group(total+' 课学习进度','已学 '+progress.learned.size+' / '+total+' 句'+streak+'。点课次可以回看或预习。');
  const meter=el('progress');meter.max=total;meter.value=progress.learned.size;
  meter.setAttribute('aria-label','课程完成进度');
  const days=el('div',undefined,'english-calendar');
  const rangeLabel=el('label','课次范围');rangeLabel.htmlFor='english-lesson-range';
  const range=el('select');range.id=rangeLabel.htmlFor;
  for(let start=1;start<=total;start+=30){
    const option=el('option','第 '+start+'–'+Math.min(start+29,total)+' 课');
    option.value=String(start);range.add(option);
  }
  range.value=String(Math.floor((chosenDay-1)/30)*30+1);
  function drawCalendar(){
    days.replaceChildren();
    const first=Number(range.value);
    for(const lesson of englishLessons.slice(first-1,first+29)) {
    const day=lesson.day;
    const control=button(String(day),()=>chooseEnglish(day),'filter-pill');
    control.setAttribute('aria-label','第 '+day+' 课'+(progress.learned.has(day)?'，已学':''));
    control.setAttribute('aria-pressed',String(day===chosenDay));
    if(progress.learned.has(day))control.classList.add('english-learned');
    days.append(control);
    }
  }
  range.addEventListener('change',drawCalendar);
  drawCalendar();
  progressCard.append(meter,rangeLabel,range,days);panel.append(progressCard);
  drawLesson(chosenDay);
}
