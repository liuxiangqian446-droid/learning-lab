import { classroom } from './classroom.mjs';

const range = {
  topic: unit=>unit.goal,
  chapter: unit=>unit.reference.replace(/\s+\d+(?:\.\d+)*\s*$/u,''),
  volume: unit=>unit.reference.slice(0,2),
  grade: unit=>unit.reference.slice(0,1),
};
export const scopeLabels={topic:'单专题',chapter:'整章筛查',volume:'整册筛查',grade:'整年级筛查'};

export function practiceScope(subjectId, index, mode, upperOnly) {
  const options=classroom[subjectId];
  const origin=options[index];
  const matches=range[mode];
  const units=options.filter(unit=>matches(unit)===matches(origin) && (!upperOnly || unit.reference[1]!=='下'));
  const combined={...origin, skills:{...origin.skills}, targets:units.map(unit=>unit.goal)};
  if(mode!=='topic') {
    const label=matches(origin)+(mode==='grade'?'年级':'');
    combined.unit=scopeLabels[mode]+' · '+label;
    combined.skills=Object.create(null);
    for(const unit of units) for(const [id,skill] of Object.entries(unit.skills)) {
      const prev=combined.skills[id];
      if(!prev || skill.requires.length>prev.requires.length) combined.skills[id]=skill;
    }
  }
  return combined;
}
