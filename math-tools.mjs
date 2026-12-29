import {getIndex} from './curriculum-model.mjs?v=9';
import {updateStudy} from './study-store.mjs?v=10';

const stages = {
  primary: ['小学','一至六年级','数与运算、分数、面积与周长'],
  junior: ['初中','七至九年级','代数、几何、函数与统计'],
  senior: ['高中','高一至高三','集合、向量、数列、函数与导数'],
};
const options = ['永远成立','有时成立','永不成立'];
// Each statement is linked to the local graph, including the two slider checks.
export const concepts = [
  ['p156','两个奇数相加，和是偶数。',0,'每个奇数除以 2 都余 1，两个余数正好凑成一对。'],
  ['p157','任取一个质数，这个数是奇数。',1,'3 是奇质数，2 却是偶质数。'],
  ['p153','一个正整数的因数比这个数大。',2,'正整数的正因数最大就是它自己。'],
  ['p119','两个正小数相比，小数位数更多的那个更大。',1,'0.75 大于 0.6，但 0.25 小于 0.6。要从高位逐位比较。'],
  ['p133','两个大于 0 且小于 1 的数相乘，积比两个因数都小。',0,'给任一因数乘上小于 1 的正数，它就会缩小。'],
  ['p169','两个分子相同的正分数中，分母大的分数更大。',2,'分子相同，相同的整体分得越细，每份就越小。'],
  ['p167','分数的分子和分母各加 1，分数的大小保持不变。',1,'1/1 和 2/2 相等，而 1/2 和 2/3 不相等。'],
  ['p077','正方形的四个角都是直角。',0,'正方形是四边相等的特殊长方形。'],
  ['p089','周长相同的两个长方形，面积也相同。',1,'两张相同的纸当然可以。长宽为 1 和 5、2 和 4 时，周长都是 12，面积分别为 5 和 8。'],
  ['p123','三角形最短的两条边之和等于最长边。',2,'两边之和必须大于第三边，否则三条边会落在一条直线上。'],
  ['p148','两个等底等高的三角形，面积相等。',0,'面积等于底乘高再除以 2，与顶点的横向位置无关。'],
  ['p129','一组数的平均数比其中最大的数还大。',2,'每一项都不超过最大值，平均后也不会超过。'],
  ['006','一个数和它的相反数相等。',1,'0 的相反数是 0，5 的相反数却是 −5。'],
  ['007','一个实数的绝对值小于 0。',2,'绝对值表示到原点的距离，最小为 0。'],
  ['074','一个正数有两个互为相反数的平方根。',0,'设正数为 a，平方根分别是 √a 与 −√a。'],
  ['077','两个无理数相加，结果是有理数。',1,'√2 和 −√2 的和是 0，两个 √2 的和仍是无理数。'],
  ['096','不等式两边同时乘同一个负数，不等号方向保持不变。',2,'乘负数会反向。例如 2 < 3，乘 −1 后 −2 > −3。'],
  ['147','对实数 x、y，(x+y)(x−y) = x²−y²。',0,'展开后两个交叉项正好相消。'],
  ['156','当 x = 1 时，分式 (x+1)/(x−1) 有意义。',2,'分母为 0，不能作除数。'],
  ['120','两个面积相等的三角形全等。',1,'全等三角形面积相等。直角边为 2、6 和 3、4 的两个直角三角形面积也相等，却不全等。'],
  ['174','直角三角形的斜边长于每一条直角边。',0,'斜边的平方是两个正数的平方和，大于其中任一个平方。'],
  ['183','平行四边形的两条对角线等长。',1,'矩形的对角线等长，非正方形的菱形则不等长。'],
  ['203','斜率为正的直线经过第二象限。',1,'y=x+2 在 x=−1 时取正值，y=x−2 在 x<0 时始终为负。'],
  ['231','固定 a ≠ 0 和 k，只改变 h，抛物线 y=a(x−h)²+k 与 x 轴的交点个数不变。',0,'改变 h 只会水平平移，不改变顶点高度和开口。'],
  ['234','二次函数的图像与 x 轴恰有三个不同的交点。',2,'交点对应一元二次方程的实根，最多有两个。'],
  ['238','反比例函数 y=k/x（k ≠ 0）的图像经过原点。',2,'x 为 0 时函数没有定义。'],
  ['213','一组数据的中位数恰好是其中一个数。',1,'1、2、3 的中位数是 2，而 1、2 的中位数是 1.5。'],
  ['215','给每个数据都加 5，方差不变。',0,'平均数也加 5，每一项与平均数的差保持不变。'],
  ['h008','两个非空集合的交集为空集。',1,'集合 {1} 与 {2} 没有公共元素，{1} 与 {1,2} 有公共元素。'],
  ['h013','对实数 x，x=2 是 x²=4 的充分条件。',0,'代入 2 一定得到 4。反过来还有 −2 这个解。'],
  ['h035','定义在实数集上的奇函数在 0 处取值为 1。',2,'由 f(0)=−f(0) 知 f(0)=0。'],
  ['h042','指数函数 y=aˣ（a>0 且 a≠1）在实数集上递增。',1,'a=2 时递增，a=1/2 时递减。'],
  ['h047','对数函数 y=logₐx（a>0 且 a≠1）经过点 (1,0)。',0,'a 的零次幂等于 1，所以 1 的对数是 0。'],
  ['h090','两个互相垂直的非零向量的数量积为正。',2,'夹角为 90°，余弦值为 0，数量积也为 0。'],
  ['h115','空间中两条不同且没有交点的直线平行。',1,'共面时平行，不共面时是异面直线。'],
  ['h183','椭圆上任一点到两个焦点的距离之和小于焦距。',2,'距离之和为 2a，焦距为 2c，且 a>c。'],
  ['h202','等差数列相邻两项的差（后一项减前一项）是常数。',0,'这个固定的差就是公差。'],
  ['h208','等比数列的每一项都大于 0。',1,'首项为 1、公比为 2 时成立，公比为 −2 时正负交替。'],
  ['h219','可导函数在某点的导数等于该点切线的斜率。',0,'割线斜率的极限就是切线斜率。'],
  ['h224','函数在某点的导数为 0，该点是极值点。',1,'x² 在 0 处取极小值，但 x³ 在 0 附近一直递增。'],
].map(([id,prompt,key,explanation])=>({
  id:'cnm_'+id,prompt,key,explanation,
  stage:id.startsWith('p')?'primary':id.startsWith('h')?'senior':'junior'
}));

function choices(ui,question,onAnswer){
  const {el,button}=ui;
  const group=el('div',undefined,'concept-choices');
  const feedback=el('div');
  feedback.setAttribute('role','status');
  options.forEach((label,index)=>{
    const pick=button(label,()=>{
      const correct=index===question.key;
      for(const item of group.children)item.disabled=true;
      group.children[question.key].classList.add('right');
      if(!correct)pick.classList.add('miss');
      feedback.className='tool-feedback';
      feedback.append(el('strong',correct?'判断正确':'正确判断 · '+options[question.key]),el('p',question.explanation));
      onAnswer?.(index,feedback);
    });
    group.append(pick);
  });
  return [group,feedback];
}

export async function quickCheck(ui){
  const {el,button,panel,profile,openTopic}=ui;
  const {byId}=await getIndex();
  function start(){
    panel.replaceChildren(el('h2','概念快测'),el('p','选一个学段，判断 6 个数学命题。每题都有理由或反例，答完查看概念盲区。','support'));
    const grid=el('div',undefined,'stage-cards');
    for(const [id,[name,years,detail]] of Object.entries(stages)){
      const pool=concepts.filter(q=>q.stage===id);
      const card=button('',()=>run(pool.slice(),name),'learning-card stage-choice');
      const title=el('span');
      title.append(el('strong',name),el('small',years));
      card.append(title,el('span',detail),el('b','抽 6 题 · 共 '+pool.length+' 题'));
      grid.append(card);
    }
    panel.append(grid,el('p','判断“有时成立”时，试着各举一个成立和不成立的例子。','support'));
  }
  function run(pool,stage){
    const answers=[];
    const picked=[];
    while(picked.length<6)picked.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    function next(){
      window.scrollTo(0,0);
      if(answers.length===picked.length){finish();return;}
      const q=picked[answers.length],topic=byId.get(q.id);
      const card=el('section',undefined,'learning-card quiz-sheet');
      const progress=el('progress');progress.max=6;progress.value=answers.length;
      progress.setAttribute('aria-label','答题进度');
      card.append(el('h2',stage+' · 第 '+(answers.length+1)+' / 6 题'),progress,el('p',q.prompt,'math-statement'),
        ...choices(ui,q,(value,feedback)=>{
          progress.value=answers.length+1;
          answers.push({id:q.id,name:topic.name,index:1,questionId:'concept-'+q.id,prompt:q.prompt,
            choices:options.map((text,i)=>({text,key:'ABC'[i]})),value:'ABC'[value],answer:'ABC'[q.key],
            explanation:q.explanation,correct:value===q.key});
          feedback.append(button(answers.length===6?'查看概念盲区':'下一题',next,'primary'));
        }));
      panel.replaceChildren(card);
    }
    function finish(){
      const missed=answers.filter(a=>!a.correct);
      panel.replaceChildren(el('h2','概念盲区诊断卡'),el('p',stage+' · 答对 '+(6-missed.length)+' / 6 题 · '+(missed.length?'建议先复习 '+missed[0].name:'本轮全部答对'),'support'));
      const run={id:ui.makeId(),profile,bank:'concept',subjectId:'math',subject:'数学',unit:stage+'概念快测',
        goal:(missed[0]??answers[0]).id,saved:new Date().toISOString(),answers,
        results:answers.map(a=>({id:a.id,name:a.name,status:a.correct?'快测答对':'需巩固'})),
        studyNext:missed.map(a=>({id:a.id,name:a.name,suggestion:a.explanation}))};
      try{
        updateStudy(s=>{
          if(s.active!==profile)throw Error('档案已切换');
          s.runs.push(run);
        });
      }catch{panel.append(el('p','本机未能保存这次快测。','error'));}
      const list=el('div',undefined,'learning-card check-results');
      for(const row of [...missed,...answers.filter(a=>a.correct)]){
        const item=el('article');
        item.append(el('strong',(row.correct?'答对 · ':'待巩固 · ')+row.name),el('p',row.prompt),
          el('p','你的判断为“'+options['ABC'.indexOf(row.value)]+'”，正确判断为“'+options['ABC'.indexOf(row.answer)]+'”。'+row.explanation,'hint'),
          button('去诊断',()=>openTopic(byId.get(row.id))));
        list.append(item);
      }
      panel.append(list,button('再测一轮',start,'primary'));
    }
    next();
  }
  start();
}

const num=n=>String(Number(n.toFixed(2))).replace('-','−');
const term=(n,unit='')=>n===0?'':(n<0?' − ':' + ')+(unit&&Math.abs(n)===1?'':num(Math.abs(n)))+unit;
const leading=(n,unit)=>n===0?'':(n<0?'−':'')+(Math.abs(n)===1?'':num(Math.abs(n)))+unit;

// Quadratic Bézier control point is the intersection of the two endpoint tangents.
function drawPlot(canvas,linear,a,h,k,roots){
  const ns='http://www.w3.org/2000/svg';
  const scale=linear&&roots.length&&Math.abs(roots[0])>11?18:21;
  const X=x=>240+x*scale,Y=y=>168-y*scale;
  function shape(name,attrs,label){
    const node=document.createElementNS(ns,name);
    for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
    if(label!==undefined)node.textContent=label;
    canvas.append(node);
  }
  canvas.replaceChildren();
  const bound=Math.floor(240/scale);
  for(let i=-bound;i<=bound;i++){
    const style={stroke:i?'#dbe8e3':'#547869','stroke-width':i?1:1.6};
    shape('line',{x1:X(i),x2:X(i),y1:0,y2:336,...style});
    if(Math.abs(i)<=168/scale)shape('line',{x1:0,x2:480,y1:Y(i),y2:Y(i),...style});
    if(i%2===0&&i){
      shape('text',{x:X(i),y:185,'text-anchor':'middle'},num(i));
      if(Math.abs(i)<168/scale)shape('text',{x:231,y:Y(i)+4,'text-anchor':'end'},num(i));
    }
  }
  shape('text',{x:464,y:159},'x');shape('text',{x:248,y:15},'y');shape('text',{x:228,y:184},'0');
  const f=x=>linear?a*x+k:a*(x-h)**2+k;
  const path=linear?'M0 '+Y(f(-240/scale))+' L480 '+Y(f(240/scale)):
    'M'+X(h-18)+' '+Y(f(h-18))+' Q'+X(h)+' '+Y(k-324*a)+' '+X(h+18)+' '+Y(f(h+18));
  if(!linear&&a)shape('line',{x1:X(h),x2:X(h),y1:0,y2:336,stroke:'#b07136','stroke-dasharray':'5 4'});
  shape('path',{d:path,stroke:'#086750','stroke-width':3,fill:'none'});
  for(const x of roots)shape('circle',{cx:X(x),cy:Y(0),r:4.5,fill:'#bb5728'});
  shape('circle',{cx:X(h),cy:Y(k),r:5,fill:'#07634d',stroke:'white','stroke-width':2});
}

export async function sliders(ui){
  const {el,button,panel,openTopic,switchView}=ui;
  const {byId}=await getIndex();
  panel.append(el('h2','函数滑杆'),el('p','拖动参数，观察图像、交点与增减性。用下方的判断题验证你的发现。','support'));
  const jump=el('div',undefined,'actions');
  panel.append(jump);
  for(const linear of [true,false]){
    const card=el('section',undefined,'learning-card function-card');
    const title=linear?'一次函数':'二次函数';
    jump.append(button(title,()=>card.scrollIntoView({block:'start'})));
    const header=el('div',undefined,'tool-row');
    const form=el('div',undefined,'sl-controls');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 480 336');svg.setAttribute('role','img');
    const formula=el('strong','','formula');
    const expanded=el('p','','hint');
    const chart=el('div',undefined,'plot');
    chart.append(formula,expanded,svg);
    const fields=linear?[['斜率 k',1,4],['纵截距 b',2,6]]:[['开口系数 a',1,3],['顶点横坐标 h',1,6],['顶点纵坐标 k',-1,6]];
    const inputs=fields.map(([label,value,max])=>{
      const field=el('label',label),out=el('output');
      const input=el('input');input.type='range';input.min=-max;input.max=max;input.step=0.5;
      input.value=value;input.setAttribute('aria-label',label);
      field.append(out,input);form.append(field);
      input.oninput=refresh;
      return {input,out,value};
    });
    const facts=el('dl',undefined,'results');
    form.append(facts);
    function refresh(){
      const values=inputs.map(({input,out})=>{out.value=num(+input.value);return +input.value;});
      const a=values[0],h=linear?0:values[1],k=values.at(-1);
      facts.replaceChildren();
      function fact(label,value){
        const row=el('div');row.append(el('dt',label),el('dd',value));facts.append(row);
      }
      let roots=[];
      if(a===0){
        formula.textContent='y = '+num(k);
        expanded.textContent='常函数 · 水平直线';
        fact('增减性','函数值保持不变');
        fact('与 x 轴',k?'无交点':'完全重合');
      }else if(linear){
        formula.textContent='y = '+leading(a,'x')+term(k);
        expanded.textContent='y = kx + b';
        roots=[-k/a];
        fact('增减性',a>0?'递增':'递减');
        fact('纵轴交点','(0, '+num(k)+')');
        fact('横轴交点','('+num(roots[0])+', 0)');
        fact('经过象限',a>0?(k>0?'一、二、三':k<0?'一、三、四':'一、三'):(k>0?'一、二、四':k<0?'二、三、四':'二、四'));
      }else{
        formula.textContent='y = '+leading(a,h?'(x'+term(-h)+')²':'x²')+term(k);
        expanded.textContent='展开式　y = '+leading(a,'x²')+term(-2*a*h,'x')+term(a*h*h+k);
        const delta=-4*a*k;
        roots=delta<0?[]:delta===0?[h]:[h-Math.sqrt(-k/a),h+Math.sqrt(-k/a)];
        fact('开口',(a>0?'向上':'向下')+' · '+(Math.abs(a)>1?'较窄':Math.abs(a)<1?'较宽':'标准宽度'));
        fact('顶点','('+num(h)+', '+num(k)+')');
        fact('对称轴','x = '+num(h));
        fact(a>0?'最小值':'最大值',num(k));
        fact('横轴交点',roots.length+' 个，Δ = '+num(delta)+(roots.length?' · x ≈ '+roots.map(num).join('、'):''));
      }
      drawPlot(svg,linear,a,h,k,roots);
      svg.setAttribute('aria-label',formula.textContent+' 图像，'+facts.innerText);
    }
    header.append(el('h3',title),button('重置参数',()=>{for(const f of inputs)f.input.value=f.value;refresh();}));
    const layout=el('div',undefined,'plot-layout');layout.append(chart,form);
    const ids=linear?['cnm_203']:['cnm_231','cnm_234'];
    const question=concepts.find(q=>q.id===ids[0]);
    const actions=el('div',undefined,'actions');
    for(const id of ids)actions.append(button('诊断 · '+byId.get(id).name,()=>openTopic(byId.get(id))));
    actions.append(button('概念快测',()=>switchView('asn')));
    card.append(header,layout,el('p',linear?'固定斜率，上调 b，直线整体上移。':'固定顶点，增大 |a|，开口变窄。','tool-tip'),
      el('p',question.prompt,'math-statement'),...choices(ui,question),actions);
    panel.append(card);
    refresh();
  }
}
