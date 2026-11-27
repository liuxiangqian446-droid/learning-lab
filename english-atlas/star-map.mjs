import {wordFamiliarity} from './vocabulary-model.mjs?v=3';

const PI=Math.PI;
const themes={
  synonym:{angle:-.70,color:'#229463',light:'#16734e',dark:'#60d09c'},
  near:{angle:.55,color:'#3c8fc4',light:'#205f94',dark:'#79c7f0'},
  family:{angle:-PI/2,color:'#9872bb',light:'#6a4794',dark:'#c3a1e6'},
  similar:{angle:PI,color:'#c4893f',light:'#8a581b',dark:'#f0bc74'},
  opposite:{angle:-2.17,color:'#b55f69',light:'#a1404a',dark:'#eaa6ac'},
  confusable:{angle:1.16,color:'#ae784c',light:'#84512f',dark:'#e7ac83'},
  related:{angle:2.10,color:'#568d83',light:'#38685f',dark:'#8ccbc0'},
};
const order=['family','synonym','near','similar','opposite','confusable','related'];
const clamp=(number,min,max)=>Math.max(min,Math.min(max,number));

export function starColor(kind) {
  return themes[kind]?.color??themes.related.color;
}

const shortGloss=text=>text?.split('\n')[0].replace(/^(?:[a-z]+[./]\s*)+/i,'').trim().slice(0,27)??'';
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2))*
  Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y-9,b.y-9));

function place(ideal,box,occupied,width,height) {
  const xMin=box.w/2+5,xMax=width-xMin;
  const yMin=15,yMax=height-box.h-9;
  const steps=[0,18,-18,36,-36,55,-55,75,-75];
  let best;
  for(const shiftY of steps)for(const shiftX of steps) {
    const x=clamp(ideal.x+shiftX,xMin,xMax),y=clamp(ideal.y+shiftY,yMin,yMax);
    const point={...box,x,y};
    const area=occupied.reduce((sum,other)=>sum+overlap(point,other),0);
    const penalty=area*26+Math.hypot(x-ideal.x,y-ideal.y);
    if(!best||penalty<best.penalty)best={...point,penalty};
    if(penalty===0)break;
  }
  occupied.push(best);
  return best;
}

export function createStarMap({frame,word,translation,entries,records,seen,knownMissing,gloss,scores,el,button,tr,onSelect,onExpand}) {
  const stage=el('div',undefined,'atlas-radial');
  stage.tabIndex=0;
  stage.setAttribute('aria-label',tr('词汇星图，使用方向键移动视图','Word atlas. Use arrow keys to pan.'));
  const plane=el('div',undefined,'atlas-star-plane');
  const canvas=el('canvas');canvas.setAttribute('aria-hidden','true');
  const labels=el('div',undefined,'atlas-star-labels');
  plane.append(canvas,labels);
  const controls=el('div',undefined,'atlas-map-controls');
  const zoomLabel=el('output','100%','atlas-map-zoom');
  zoomLabel.setAttribute('aria-label',tr('当前缩放','Current zoom'));
  const down=icon('−',tr('缩小图谱','Zoom out'),()=>adjust(-.2));
  const up=icon('+',tr('放大图谱','Zoom in'),()=>adjust(.2));
  const reset=icon('↺',tr('重置图谱','Reset view'),resetView);
  const fullscreen=icon('⛶',tr('全屏查看星图','Fullscreen atlas'),toggleFullscreen);
  controls.append(down,zoomLabel,up,reset,fullscreen);
  stage.append(plane,controls);frame.append(stage);

  let groups=[],indirect=[],zoom=1,offsetX=0,offsetY=0;
  let pointer,finishedDrag=false,raf,closed=false;
  function icon(text,label,action) {
    const control=button(text,action,'atlas-map-button');
    control.setAttribute('aria-label',label);control.title=label;
    return control;
  }
  function refreshTransform() {
    plane.style.transform='translate('+offsetX+'px,'+offsetY+'px) scale('+zoom+')';
    zoomLabel.textContent=Math.round(zoom*100)+'%';
    down.disabled=zoom<=.65;up.disabled=zoom>=2.5;
    stage.classList.toggle('is-zoomed',zoom>1.17);
  }
  function adjust(delta,x=stage.clientWidth/2,y=stage.clientHeight/2) {
    const next=clamp(Math.round((zoom+delta)*100)/100,.65,2.5);
    if(next===zoom)return;
    const cx=x-stage.clientWidth/2,cy=y-stage.clientHeight/2;
    offsetX=cx-(cx-offsetX)*next/zoom;offsetY=cy-(cy-offsetY)*next/zoom;
    zoom=next;refreshTransform();
  }
  function resetView() {zoom=1;offsetX=offsetY=0;refreshTransform();}
  async function toggleFullscreen() {
    if(document.fullscreenElement===frame) {
      await document.exitFullscreen();return;
    }
    if(frame.classList.toggle('atlas-map-expanded',!frame.classList.contains('atlas-map-expanded'))) {
      if(typeof frame.requestFullscreen==='function') {
        try {
          await frame.requestFullscreen();
          frame.classList.remove('atlas-map-expanded');
        } catch { /* The same panel can expand within the page. */ }
      }
      stage.focus({preventScroll:true});
    } else fullscreen.focus();
    queueDraw();
  }
  function focus() {
    stage.focus({preventScroll:true});
    stage.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function queueDraw() {
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(render);
  }
  const observer=new ResizeObserver(queueDraw);
  observer.observe(stage);
  frame.addEventListener('fullscreenchange',queueDraw);
  function dispose() {
    closed=true;observer.disconnect();cancelAnimationFrame(raf);
    frame.removeEventListener('fullscreenchange',queueDraw);
    if(document.fullscreenElement===frame)document.exitFullscreen?.().catch(()=>{});
    frame.classList.remove('atlas-map-expanded');
  }
  function update(data) {groups=data.groups;indirect=data.indirect??[];queueDraw();}

  stage.addEventListener('wheel',event=>{
    if(!event.ctrlKey&&!event.metaKey)return;
    event.preventDefault();
    const bounds=stage.getBoundingClientRect();
    adjust(event.deltaY<0?.12:-.12,event.clientX-bounds.left,event.clientY-bounds.top);
  },{passive:false});
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button'))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,offsetX,offsetY};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(!pointer||pointer.id!==event.pointerId)return;
    if(Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>3)finishedDrag=true;
    if(!finishedDrag)return;
    offsetX=pointer.offsetX+event.clientX-pointer.x;offsetY=pointer.offsetY+event.clientY-pointer.y;
    stage.classList.add('is-panning');refreshTransform();
  });
  stage.addEventListener('lostpointercapture',()=>{
    pointer=undefined;finishedDrag=false;stage.classList.remove('is-panning');
  });
  stage.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&frame.classList.contains('atlas-map-expanded')){
      event.preventDefault();frame.classList.remove('atlas-map-expanded');fullscreen.focus();return;
    }
    if(event.target!==stage)return;
    const shifts={ArrowLeft:[32,0],ArrowRight:[-32,0],ArrowUp:[0,32],ArrowDown:[0,-32]};
    if(shifts[event.key]){
      event.preventDefault();offsetX+=shifts[event.key][0];offsetY+=shifts[event.key][1];refreshTransform();
    } else if(event.key==='+'||event.key==='='){event.preventDefault();adjust(.2);}
    else if(event.key==='-'){event.preventDefault();adjust(-.2);}
    else if(event.key==='0'){event.preventDefault();resetView();}
  });

  function render() {
    if(closed)return;
    if(!stage.isConnected){dispose();return;}
    const width=stage.clientWidth,height=stage.clientHeight;
    if(!width||!height)return;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=width*ratio;canvas.height=height*ratio;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    ctx.scale(ratio,ratio);
    ctx.font=(width<440?'12':'13')+'px system-ui';
    const activeBadge=labels.contains(document.activeElement)?document.activeElement.dataset.starGroup:undefined;
    labels.replaceChildren();
    const narrow=width<470;
    const center={x:width/2,y:height*(narrow?.52:.56)};
    const radius={x:width*(narrow?.35:.37),y:height*(narrow?.30:.34)};
    const orbit={x:center.x,y:center.y-height*.15,rx:width*(narrow?.16:.15),ry:height*.13};
    const layout=new Map([[word,{...center,kind:'center'}]]);
    const used=[
      {x:center.x,y:center.y-9,w:Math.min(148,width*.42),h:78},
      {x:width-88,y:height-40,w:166,h:34},
    ];
    const showGroups=order.map(kind=>groups.find(group=>group.kind===kind)).filter(Boolean);
    const occupiedWords=new Set([word]);
    const badges=[];
    for(const group of showGroups) {
      const kind=group.kind;
      const theme=themes[kind]??themes.related;
      const count=Math.min(group.nodes.length,group.expanded?(narrow?4:8):kind==='family'?(narrow?3:5):narrow?2:4);
      const badgeText=group.label+' '+count+'/'+group.nodes.length;
      const ideal=kind==='family'?{x:orbit.x,y:orbit.y-orbit.ry-10}:{
        x:center.x+Math.cos(theme.angle)*radius.x*1.22,
        y:center.y+Math.sin(theme.angle)*radius.y*1.20-15,
      };
      const point=place(ideal,{w:Math.min(width*.38,ctx.measureText(badgeText).width+24),h:20},used,width,height);
      badges.push({...point,group,count,theme});
    }

    // Category colors tint the graph field lightly and remain visible in either theme.
    for(const {group,theme} of badges) {
      const kind=group.kind;
      if(kind==='family') {
        ctx.beginPath();ctx.ellipse(orbit.x,orbit.y,orbit.rx,orbit.ry,0,0,2*PI);
        ctx.fillStyle=theme.color+'13';ctx.fill();
        ctx.setLineDash([4,4]);ctx.lineWidth=1.1;ctx.strokeStyle=theme.color+'9c';ctx.stroke();ctx.setLineDash([]);
        continue;
      }
      const reachX=center.x+Math.cos(theme.angle)*radius.x*1.15;
      const reachY=center.y+Math.sin(theme.angle)*radius.y*1.10;
      const radiusShade=Math.max(50,Math.min(width*.24,height*.35));
      const wash=ctx.createRadialGradient(reachX,reachY,0,reachX,reachY,radiusShade);
      wash.addColorStop(0,theme.color+'17');wash.addColorStop(1,theme.color+'00');
      ctx.fillStyle=wash;ctx.fillRect(0,0,width,height);
    }

    for(const {group,count,theme} of badges) {
      const local=group.nodes.filter(target=>!occupiedWords.has(target)).slice(0,count);
      for(const [index,target] of local.entries()) {
        occupiedWords.add(target);
        let ideal;
        if(group.kind==='family') {
          const angle=local.length===1?-PI/2:-2.74+index*2.33/(local.length-1);
          ideal={x:orbit.x+Math.cos(angle)*orbit.rx*.67,y:orbit.y+Math.sin(angle)*orbit.ry*.55};
        } else {
          const span=local.length>1?Math.min(1.12,.30*(local.length-1)):0;
          const angle=theme.angle+(local.length===1?0:-span/2+index*span/(local.length-1));
          const spread=(index%2===0?1:.79);
          ideal={x:center.x+Math.cos(angle)*radius.x*spread,y:center.y+Math.sin(angle)*radius.y*spread};
        }
        const size=Math.min(width*(narrow?.30:.25),Math.max(42,ctx.measureText(target).width+12));
        const point=place(ideal,{w:size,h:25},used,width,height);
        layout.set(target,{...point,kind:group.kind,through:word});
      }
    }
    for(const [target,through] of indirect.slice(0,narrow?4:8)) {
      if(layout.has(target)||!layout.has(through))continue;
      const parent=layout.get(through),dx=parent.x-center.x,dy=parent.y-center.y;
      const magnitude=Math.max(1,Math.hypot(dx,dy));
      const point=place({x:parent.x+dx*43/magnitude,y:parent.y+dy*43/magnitude},
        {w:Math.min(width*.26,ctx.measureText(target).width+11),h:23},used,width,height);
      layout.set(target,{...point,kind:parent.kind,through,dashed:true});
    }

    for(const position of layout.values()) {
      if(!position.through)continue;
      const from=layout.get(position.through);
      const midX=(from.x+position.x)/2,midY=(from.y+position.y)/2;
      ctx.beginPath();
      ctx.moveTo(from.x,from.y);
      ctx.quadraticCurveTo(midX+(position.y-from.y)*.06,midY,position.x,position.y);
      ctx.strokeStyle=starColor(position.kind)+(position.dashed?'75':'96');
      ctx.lineWidth=position.dashed?1:1.25;
      ctx.setLineDash(position.dashed?[4,4]:[]);ctx.stroke();
    }

    function locate(element,position,tone) {
      element.style.left=position.x+'px';element.style.top=position.y+'px';
      if(tone) {
        element.style.setProperty('--atlas-star-tone',tone.color);
        element.style.setProperty('--atlas-star-ink',tone.light);
        element.style.setProperty('--atlas-star-dark-ink',tone.dark);
      }
    }
    for(const item of badges) {
      const visibleCount=[...layout.values()].filter(point=>!point.dashed&&point.kind===item.group.kind).length;
      const text=item.group.label+' '+visibleCount+'/'+item.group.nodes.length;
      const badge=button(text,()=>onExpand(item.group.kind),'atlas-sector-badge');
      badge.dataset.starGroup=item.group.kind;
      badge.setAttribute('aria-pressed',String(item.group.expanded));
      badge.title=tr('展开或收起此类词汇','Expand or collapse this relation');
      locate(badge,item,item.theme);labels.append(badge);
      if(activeBadge===item.group.kind)badge.focus({preventScroll:true});
    }
    for(const [target,position] of layout) {
      const main=target===word;
      const control=main?el('div',undefined,'atlas-star-center'):button('',()=>onSelect(target),'atlas-star-word');
      const tone=themes[position.kind];
      const record=records.get(target);
      const china=shortGloss(main?translation:entries.get(target)?.translation);
      const dot=el('i',undefined,'atlas-star-dot');dot.setAttribute('aria-hidden','true');
      const level=scores?wordFamiliarity(record,seen?.has(target)):undefined;
      if(level) {
        dot.dataset.familiarity=level;
        dot.style.setProperty('--atlas-star-mastery',{seen:'25%',learning:'66%',mastered:'100%',weak:'100%'}[level]);
      }
      const title=el('span',target,'atlas-star-name');title.lang='en';
      control.append(dot,title);
      if(gloss&&china)control.append(el('small',china,'atlas-star-gloss'));
      if(!main)control.title=target+(china?' · '+china:'');
      if(knownMissing?.has(target)&&!position.dashed)control.classList.add('is-unlisted');
      if(position.dashed)control.classList.add('is-indirect');
      locate(control,position,tone);labels.append(control);
    }
    if(!showGroups.length)labels.append(el('p',tr('这个范围没有关联词。','No linked words in this selection.'),'atlas-radial-empty'));
    refreshTransform();
  }
  return {update,focus,dispose};
}
