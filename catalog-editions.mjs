// Each catalogue maps existing knowledge-point IDs to the placement in one textbook.
const editions = {
  math: [
    ['hujiao-math','沪教版 · 小学'],
    ['hujiao-math-junior','沪教版 · 初中'],
    ['hujiao-math-senior','沪教版 · 高中'],
    ['zhejiao-math-junior','浙教版 · 初中'],
    ['beishida-math','北师大版 · 小学'],
    ['beishida-math-junior','北师大版 · 初中'],
    ['beishida-math-senior','北师大版 · 高中'],
    ['sujiao-math','苏教版 · 小学'],
    ['jijiao-math','冀教版 · 小学'],
    ['jijiao-math-junior','冀教版 · 初中'],
    ['lujiao-math-junior','鲁教版 · 初中（五四制）'],
    ['beijing-math','北京版 · 小学'],
    ['beijing-math-junior','北京版 · 初中'],
    ['suke-math-junior','苏科版 · 初中'],
    ['hukeji-math-junior','沪科技版 · 初中'],
    ['qingdao-math','青岛版 · 小学（六三制）'],
    ['qingdao-math-junior','青岛版 · 初中（六三制）'],
    ['xiangjiao-math-junior','湘教版 · 初中'],
    ['xiangjiao-math-senior','湘教版 · 高中'],
  ],
  english: [
    ['hujiao-english','沪教版 · 小学'],
    ['hujiao-english-junior','牛津上海版 · 初中'],
    ['hujiao-english-senior','沪教版 · 高中'],
    ['waiyan-english-junior','外研版新版 · 初中'],
    ['waiyan-old-english-junior','外研版旧版（Module） · 初中'],
    ['beishida-english-junior','北师大版 · 初中'],
    ['beishida-english-senior','北师大版 · 高中'],
    ['beishida-english','北师大版 · 小学'],
    ['yilin-english','译林版 · 小学'],
    ['yilin-english-junior','译林版 · 初中'],
    ['beijing-english','北京版 · 小学（三至六年级）'],
    ['lujiao-english-junior','鲁教版 · 初中（五四制）'],
  ],
  science: [
    ['jiaoke-science','教科版 · 小学'],
    ['qingdao-science','青岛版 · 小学（六三制）'],
  ],
  physics: [['hukeji-physics-junior','沪科技版 · 初中'],['hukeji-physics-senior','沪科技版 · 高中'],
    ['beishida-physics-junior','北师大版 · 初中（郭玉英主编）'],
    ['jiaoke-physics-junior','教科版 · 初中'],
    ['suke-physics-junior','苏科版 · 初中']],
  chemistry: [['hujiao-chemistry-junior','沪教版 · 初中'],['hukeji-chemistry-senior','沪科技版 · 高中'],
    ['beijing-chemistry-junior','北京版 · 初中']],
  biology: [['hujiao-biology-junior','沪教版 · 初中'],['hukeji-biology-senior','沪科技版 · 高中'],
    ['beishida-biology-junior','北师大版 · 初中'],
    ['beijing-biology-junior','北京版 · 初中'],
    ['sujiao-biology-junior','苏教版 · 初中'],
    ['suke-biology-junior','苏科版 · 初中']],
  geography: [['zhongtu-geography-junior','中华中图版 · 初中'],['zhongtu-geography-senior','中图中华地图版 · 高中'],
    ['xiangjiao-geography-junior','湘教版 · 初中'],
    ['xiangjiao-geography-senior','湘教版 · 高中']],
};
const labels = new Map(Object.values(editions).flat());
const requests = new Map();
const years = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const orderedCatalogues = new Set(['sujiao-math','jijiao-math','jijiao-math-junior','lujiao-math-junior',
  'beishida-english','yilin-english','lujiao-english-junior',
  'beijing-math','beijing-math-junior','suke-math-junior','hukeji-math-junior',
  'qingdao-math','qingdao-math-junior','xiangjiao-math-junior','xiangjiao-math-senior',
  'yilin-english-junior','beijing-english','jiaoke-science','qingdao-science',
  'jiaoke-physics-junior','suke-physics-junior','beijing-chemistry-junior',
  'beijing-biology-junior','sujiao-biology-junior','suke-biology-junior',
  'xiangjiao-geography-junior','xiangjiao-geography-senior']);

export const editionChoices = subject => [['','主目录'],...(Object.hasOwn(editions,subject)?editions[subject]:[])];
export const editionLabel = id => labels.get(id) ?? '';
export function preferredEdition(profile, subject) {
  const id=profile?.editions?.[subject];
  return editionChoices(subject).some(([key])=>key===id)?id:'';
}

export function getEdition(subject, id) {
  if(!id || !editionChoices(subject).some(([key])=>key===id))return Promise.resolve(null);
  if(!requests.has(id))requests.set(id,fetch(new URL('./source-data/mappings/'+id+'.json?v=3154688',import.meta.url))
    .then(response=>{
      if(!response.ok)throw new Error('教材映射暂时无法读取');
      return response.json();
    })
    .then(data=>{
      const edition={id,subject,stage:data.stage,label:editionLabel(id),entries:data.entries,
        courseCategories:['beishida-math-senior','xiangjiao-math-senior','xiangjiao-geography-senior'].includes(id)};
      if(orderedCatalogues.has(id)){
        const rows=Object.entries(data.entries);
        edition.order=new Map(rows.map(([key],index)=>[key,index]));
        edition.provisionalBooks=new Set(rows.filter(([,row])=>row.note?.startsWith('provisional'))
          .map(([,row])=>row.grade+'/'+row.term));
      }
      return edition;
    })
    .catch(error=>{requests.delete(id);throw error;}));
  return requests.get(id);
}

export function projectTopic(topic, edition) {
  if(!edition||!Object.hasOwn(edition.entries,topic.id))return topic;
  const placement=edition.entries[topic.id];
  // 湘教地理将选必第三册编码为 12/1，按实际册名和课程类别展示。
  const thirdElective=edition.id==='xiangjiao-geography-senior'&&placement.grade===12;
  const grade=thirdElective?11:placement.grade;
  const fullYear=edition.id==='beishida-physics-junior'&&grade===9;
  const semester=fullYear?'全':placement.term===1?'上':placement.term===2?'下':'全';
  let year=grade>=10?'高'+years[grade-9]:years[grade]+'年级';
  let volume=placement.volume||year+({上:'上册',下:'下册',全:'全册'}[semester]);
  if(edition.courseCategories){
    year=grade===10?'必修':'选择性必修';
    volume=year+'第'+years[thirdElective?3:placement.term]+'册';
  }else if(fullYear){
    volume=year+'全一册';
  }else if(semester==='下'&&edition.id==='beishida-math-junior'&&grade===9){
    volume+='（2013 旧版）';
  }else if(semester==='下'&&edition.id==='beishida-math'&&grade>=4){
    volume+='（旧版）';
  }else if(edition.provisionalBooks?.has(grade+'/'+placement.term)){
    volume+='（待复核）';
  }
  const unit=placement.unit||placement.chapter||'未分单元';
  const chapter=[volume,unit,placement.chapter===unit?'':placement.chapter].filter(Boolean).join(' · ');
  return {...topic,grade,semester,chapter,catalog:{stage:edition.stage,year,volume,unit,note:placement.note}};
}

export const inEdition = (topic, edition) => !edition || Object.hasOwn(edition.entries,topic.id);
export const topicStage = topic => topic.catalog?.stage ?? (topic.grade<=6?'primary':topic.grade<=9?'junior':'senior');

export function editionPicker({el,id,subject,value,change,labelText='教材版本'}) {
  const choices=editionChoices(subject);
  if(choices.length===1)return null;
  const wrap=el('div',undefined,'edition-control');
  const label=el('label',labelText);label.htmlFor=id;
  const select=el('select');select.id=id;
  for(const [key,name] of choices){
    const option=el('option',key?name+'（映射草稿）':name);
    option.value=key;select.add(option);
  }
  select.value=value;
  select.addEventListener('change',()=>change(select.value));
  wrap.append(label,select);
  return wrap;
}
