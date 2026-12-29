const stations = [
  { x: 66, y: 218, title: '找到知识点', detail: '在知识点索引里按学科、年级或关键词查找，选一个最近学过、容易出错的知识点。', view: 'index', action: '打开知识点索引' },
  { x: 169, y: 123, title: '看清先修关系', detail: '点开知识图谱，看看当前知识点依赖哪些基础，以及它会在哪些后续内容中用到。', view: 'graph', action: '浏览知识图谱' },
  { x: 285, y: 181, title: '做一轮诊断', detail: '选单知识点或整章开始诊断。答错时，系统会根据题库和先修关系进一步确认。', view: 'diagnose', action: '开始诊断' },
  { x: 408, y: 79, title: '按报告顺序补学', detail: '回看报告里优先检查的薄弱点，从需要先补的基础开始，再回到原知识点。', view: 'history', action: '查看诊断历史' },
  { x: 527, y: 156, title: '重做错题', detail: '在错题本重做答错或跳过的题。也可以按学科筛选后打印练习，再做一遍。', view: 'wrong', action: '打开错题本' },
  { x: 651, y: 57, title: '期末补漏与复测', detail: '按近期错题和诊断结果安排七天练习，第七天回头复测，看看还有哪些地方需要巩固。', view: 'finals', action: '打开期末补漏' },
];

const svgNamespace = 'http://www.w3.org/2000/svg';
const width = 720;
const height = 278;
const displayNumber = index => String(index + 1).padStart(2, '0');

export function createLearningRoute({el, button, switchView}) {
  const section = el('section', undefined, 'home-route-section');
  const title = el('h2', '查漏补缺路线图');
  title.id = 'home-learning-route-title';
  section.setAttribute('aria-labelledby', title.id);

  const header = el('div', undefined, 'home-route-head');
  const intro = el('div');
  intro.append(title, el('p', '从查知识点到复测。滚动看路线，或点任一站查看做法。'));
  const counter = el('p', undefined, 'home-route-counter');
  header.append(intro, counter);

  const layout = el('div', undefined, 'home-route-layout');
  const map = el('div', undefined, 'home-route-map');
  map.setAttribute('role', 'group');
  map.setAttribute('aria-label', '学习路线各站');
  const lines = document.createElementNS(svgNamespace, 'svg');
  lines.setAttribute('viewBox', `0 0 ${width} ${height}`);
  lines.setAttribute('preserveAspectRatio', 'none');
  lines.setAttribute('aria-hidden', 'true');
  lines.setAttribute('focusable', 'false');
  map.append(lines);

  const trace = stations.map((stop, index) => {
    const from = stations[index - 1] ?? {x: 21, y: 258};
    const middle = (from.x + stop.x) / 2;
    const d = `M ${from.x} ${from.y} C ${middle} ${from.y}, ${middle} ${stop.y}, ${stop.x} ${stop.y}`;
    const base = document.createElementNS(svgNamespace, 'path');
    base.setAttribute('d', d);
    base.setAttribute('class', 'home-route-track');
    const fill = base.cloneNode(false);
    fill.setAttribute('class', 'home-route-trace');
    fill.setAttribute('pathLength', '1');
    lines.append(base, fill);
    return fill;
  });

  const preview = el('div', undefined, 'home-route-preview');
  preview.id = 'home-learning-route-preview';
  const previewNumber = el('span', undefined, 'home-route-number');
  const previewTitle = el('h3');
  const previewDetail = el('p', undefined, 'home-route-detail');
  const action = el('a', undefined, 'home-route-action');
  preview.append(previewNumber, previewTitle, previewDetail, action);

  let current = -1;
  let chosen = false;
  let frame = 0;
  const life = new AbortController();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');

  function show(index) {
    if (current === index) return;
    current = index;
    const step = stations[index];
    const number = displayNumber(index);
    counter.textContent = `第 ${number} / ${displayNumber(stations.length - 1)} 站`;
    previewNumber.textContent = `第 ${number} 站`;
    previewTitle.textContent = step.title;
    previewDetail.textContent = step.detail;
    action.textContent = step.action + ' →';
    action.href = './?view=' + step.view;
    map.style.setProperty('--route-reached', `${index / (stations.length - 1) * 100}%`);
    nodes.forEach((node, i) => {
      node.setAttribute('aria-pressed', String(i === index));
      node.classList.toggle('is-passed', i < index);
      trace[i].classList.toggle('is-traced', i <= index);
    });
    if (!reducedMotion.matches) {
      preview.getAnimations().forEach(animation => animation.cancel());
      preview.animate([{opacity: .64, transform: 'translateY(5px)'}, {opacity: 1, transform: 'translateY(0)'}], {
        duration: 230,
        easing: 'ease-out',
      });
    }
  }

  function choose(index) {
    chosen = true;
    show(index);
  }

  const nodes = stations.map((stop, index) => {
    const node = button('', () => {
      choose(index);
      if (narrow.matches) preview.scrollIntoView({block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }, 'home-route-node');
    node.style.setProperty('--stop-x', `${stop.x / width * 100}%`);
    node.style.setProperty('--stop-y', `${stop.y / height * 100}%`);
    node.append(el('span', displayNumber(index), 'home-route-node-number'), el('span', stop.title, 'home-route-node-label'));
    node.setAttribute('aria-controls', preview.id);
    node.addEventListener('focus', () => choose(index));
    map.append(node);
    return node;
  });

  action.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    switchView(stations[current].view);
  });

  layout.append(map, preview);
  section.append(header, layout);
  show(0);

  function updateFromScroll() {
    frame = 0;
    if (!section.isConnected || chosen || reducedMotion.matches) return;
    const {top} = section.getBoundingClientRect();
    const viewport = window.innerHeight;
    const progress = (viewport * .85 - top) / (viewport * .7);
    show(Math.max(0, Math.min(stations.length - 1, Math.floor(progress * stations.length))));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(updateFromScroll);
  }

  window.addEventListener('scroll', schedule, {passive: true, signal: life.signal});
  window.addEventListener('resize', schedule, {signal: life.signal});
  schedule();
  return {
    section,
    dispose() {
      life.abort();
      cancelAnimationFrame(frame);
    },
  };
}
