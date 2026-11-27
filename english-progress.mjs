const reviewOffsets = [2,4,7,15];
const dayMillis = 86400000;

export const localDate = (date=new Date()) => date.toLocaleDateString('sv-SE');

export function englishProgress(state, profile, total, today=localDate()) {
  const sorted=state.english.filter(row=>row.profile===profile)
    .slice().sort((a,b)=>a.on.localeCompare(b.on)||a.day-b.day);
  const learned=new Map(sorted.map(row=>[row.day,row]));
  const completedToday=sorted.find(row=>row.on===today);
  const nextDay=Array.from({length:total},(_,index)=>index+1).find(day=>!learned.has(day));
  const finished=!nextDay;
  const elapsed=finished?Math.max(0,(Date.parse(today)-Date.parse(sorted.at(-1)?.on))/dayMillis):0;
  const ordinal=learned.size+(finished?elapsed:completedToday?0:1);
  const reviews=[...learned.values()].flatMap((row,index)=>{
    const round=row.reviewStage??0;
    const dueOrdinal=index+1+reviewOffsets[round];
    return dueOrdinal<=ordinal?[{day:row.day,round,dueOrdinal}]:[];
  }).sort((a,b)=>a.dueOrdinal-b.dueOrdinal||a.day-b.day);
  const practicedDates=new Set(sorted.map(row=>row.on));
  let cursor=Date.parse(today)-(completedToday?0:dayMillis);
  let streak=0;
  while(practicedDates.has(new Date(cursor).toISOString().slice(0,10))) {
    streak++;cursor-=dayMillis;
  }
  return {learned,completedToday,nextDay,finished,reviews,streak};
}
