// Adapted from WordLink src/lib/memory.ts, OrionSheep and WordLink contributors.
// MIT license: see LICENSE-wordlink.txt.
const day=86400000;
const round=value=>Math.round(value*10)/10;

export function nextWordMemory(previous, score, now=Date.now()) {
  const strength=previous?.memoryStrength??0;
  const stability=previous?.stability??1;
  const count=previous?.consecutiveRight??0;
  const record={
    updatedAt:now,
    repetitionCount:(previous?.repetitionCount??0)+1,
    wrongCount:previous?.wrongCount??0,
  };
  if(score>=2) {
    const streak=count+1;
    const nextStability=Math.min(180,stability*1.6+.4);
    return {...record,stage:streak>=6?'MASTERED':streak>=3?'LEARNED':'FAMILIAR',
      memoryStrength:round(Math.min(10,strength+(streak>=3?1.5:1))),
      stability:round(nextStability),consecutiveRight:streak,nextReviewAt:now+nextStability*day};
  }
  if(score===1) {
    const streak=count+1;
    return {...record,stage:streak>=3?'LEARNED':'FAMILIAR',memoryStrength:round(Math.min(10,strength+.4)),
      stability:round(Math.min(180,stability*1.2)),consecutiveRight:streak,nextReviewAt:now+day};
  }
  return {...record,stage:'UNFAMILIAR',memoryStrength:round(Math.max(0,strength-2)),
    stability:Math.max(1,round(stability*.5)),consecutiveRight:0,wrongCount:record.wrongCount+1,nextReviewAt:now+600000};
}

export const wordKey = value => value.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ');
export const validWordKey = value => typeof value==='string' && /^[a-z][a-z'-]*(?: [a-z][a-z'-]*)*$/.test(value) && value.length<=60;

export function wordFamiliarity(record,seen=false) {
  if(!record)return seen?'seen':undefined;
  if(record.stage==='MASTERED')return 'mastered';
  if(record.stage==='LEARNED')return 'learning';
  if(record.stage==='UNFAMILIAR'&&record.wrongCount>0)return 'weak';
  return 'seen';
}

export function nextReviewDelay(records,now=Date.now()) {
  let earliest=Infinity;
  for(const {nextReviewAt} of records)if(nextReviewAt>now)earliest=Math.min(earliest,nextReviewAt);
  return earliest===Infinity?null:Math.min(2147483647,Math.max(25,earliest-now+10));
}
