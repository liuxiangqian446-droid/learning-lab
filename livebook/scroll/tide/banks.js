'use strict'
window.JiangBanks=()=>{
 const {line,dot,poly,rock,pine,random,gradient,profile}=JiangBrush
 const {floor,abs,max,min,exp}=Math
 const parts=[],sites=[],near=[],origin=[5280,3530,1820,0,-1820,-3550,-5260]
 const r=random(372),base=614
 function part(x,y,w,h,z,seed,paint,fore=false){
    const rect={x,y,w,h,z,seed,paint}
    ;(fore?near:parts).push(rect)
 }
 function marker(x,y,w,h,id,z=1){sites.push({x,y,w,h,z,id})}
 
 const band=(x,m,d)=>exp(-(((x-m)/d)**2))
 const ecology=x=>x>2780&&x<4230?5:x<-4600?6:0
 // Mountains remain independent of the plane of the towns. The gaps
 // between ranges are designed around the opening at each river bend.
 for(let k=0;k<3;k++){
   for(let x=-7300;x<7370;x+=r(154,314)){
     const w=r(370,760)*(k===2?.78:1)
     const cut=1-.6*band(x,-147,385)-.5*band(x,-1790,620)-.56*band(x,-5380,740)-.37*band(x,1790,540)
     const gap=1-.85*band(x,-5310,455)-.74*band(x,1220,306)-.81*band(x,-3640,333)-.76*band(x,4330,433)
     const h=r(206,565)*cut*gap*[.83,.76,.56][k]+band(x,770,330)*180
     const p=ecology(x)||k,s=r(-w*.14,w*.14)
     part(x,base,w*1.46,h*1.64,[.54,.72,.88][k],r(35,1e6),(c,g)=>{
       rock(c,g,0,0,w,h,p,s)
     })
   }
 }
 for(const [x,w,h,s] of [[729,595,625,-56],[537,300,460,38],[-960,670,410,128],[-2680,640,607,146],[-3050,585,407,-106],[-4164,617,368,82],[2602,678,473,-54],[4824,639,463,104],[5705,516,364,48]]){
   part(x,base,w*1.6,h*1.65,.89,x+7349,(c,g)=>rock(c,g,0,0,w,h,2,s))
 }
 function building(c,g,x,y,w,type){
   c.save();c.translate(x,y);c.scale(w/200,w/200)
   window.timberInk?.(c,type,g(0,1e6)|0)
   c.restore()
 }
 function ground(c,g,w,h,p=4,bend=0,flora=0){
   const n=profile(g),mount=(x)=>h*max(0,1-(x/(w*.5))**2)**1.35*(1+.29*n(7*x/w)+x/w*bend)
   for(let j=0;j<10;j++){
     const x=(j/9-.5)*w*.82
     if(h>48&&j%2)rock(c,g,x,0,w*g(.17,.34),mount(x)*1.04,p,0,flora)
   }
   c.beginPath();c.moveTo(-w/2,0)
   for(let x=-w/2;x<=w/2;x++)c.lineTo(x,-mount(x))
   c.lineTo(w/2,0);c.fillStyle=gradient(c,-h,h,p===6?'#e6eee4':'#50654b',p===5?'#aa805d':'#193d3e',p===5?'#775241':'#102b35');c.fill()
   for(let i=0;i<w*.31;i++){
     const x=g(-w/2,w/2),b=mount(x),y=-g(0,b)
     dot(c,x,y,g(.6,7),g(.4,2.4),g()>.7?'#ead49154':'#001f286e',g(-1,1))
   }
   for(let i=0;i<w/8;i++){
     const x=g(-.46,.46)*w,y=-mount(x)*g(.4,1)
     pine(c,g,x,y+4,g(6,28),g(-.8,.8),g()>.67?flora:0)
   }
   for(let j=0;j<w*.17;j++){
     const x=g(-w*.50,w*.49),d=g(.5,10)
     dot(c,x,-g(1,5),d,d*.45,j%4?'#0d2831':'#716147',g(-.42,.42))
   }
   for(let i=0;i<130;i++){
     let x=g(-.5,.5)*w,y=g(-3,0)
     line(c,x,y,x+g(2,36),y,'#f3cf8573',g(.1,.95))
   }
 }
 function hamlet(x,w,h,type,scale,flora,seed,id,tilt=0){
   const height={tower:1.05,hall:.54,pagoda:2.2,gate:.65,home:.4}[type]
   const top=h+scale*height
   part(x,base,w*1.29,top*1.35+75,1,seed,(c,g)=>{
     const p=ecology(x)||4
     const mound=-h*.88
     ground(c,g,w,h,p,tilt,flora)
     for(let k=0;k<10;k++){
       const u=g(.11,.37)*w*(k%2?1:-1),v=mound*(1-(u/w*2)**2)**1.4
       pine(c,g,u,v+7,g(.17,.49)*scale,g(-.5,.5),g()>.31?flora:0)
     }
     for(let k=0;k<(type==='home'?11:7);k++){
       const u=g(.09,.355)*w*(k%2?1:-1)
       const v=mound*(1-(u/w*2)**2)**1.4+5
       building(c,g,u,min(v,-2),scale*g(.21,.55),'home')
     }
     if(type==='tower'){
       building(c,g,scale*.61,mound+17,scale*.66,'hall')
       building(c,g,-scale*.57,mound+22,scale*.36,'hall')
     }
     building(c,g,0,mound-4,scale,type)
     if(type!=='home'){
       poly(c,[-scale*.47,mound-6,scale*.43,mound-6,scale*.37,mound+9,-scale*.42,mound+12],'#493b30')
       for(let j=0;j<6;j++)line(c,-.46*scale,mound+j*2-6,.4*scale,mound+j*2-6,j%2?'#c39658':'#1f2924',1.6)
     }
     for(let k=0;k<17;k++){
       const u=g(-.36,.36)*w,v=mound*g(.2,.8)*(1-(u/w*2)**2)+1
       pine(c,g,u,v,g(.18,.39)*scale,g(-.62,.62),g()>.6?flora:0)
     }
   })
   if(id)marker(x,base-h*.88-height*scale*.48-5,scale*1.09,height*scale+32,id)
 }
 // Ages are arranged from right to left as the scroll is unrolled.
 hamlet(5512,793,89,'hall',214,0,35,null)
 hamlet(4900,441,55,'home',99,0,43,'boya')
 hamlet(3760,866,63,'gate',233,1,129,null)
 hamlet(2970,466,87,'hall',91,0,135,'sea')
 hamlet(2185,528,41,'home',112,2,702,'farm')
 hamlet(1575,679,68,'home',160,2,426,'tao')
 hamlet(400,626,183,'tower',221,1,3375,'tower',.43)
 hamlet(918,590,72,'pagoda',87,1,28,'bamboo')
 hamlet(-894,866,106,'pagoda',76,0,48,'canal')
 hamlet(-1146,426,32,'home',126,0,97,'banquet')
 hamlet(-2222,550,93,'tower',149,1,427,'tingqin')
 hamlet(-2614,530,44,'hall',154,0,227,'qianli')
 hamlet(-3125,467,55,'home',106,0,528,'fall')
 hamlet(-3990,670,89,'home',95,0,128,'fuchun')
 hamlet(-4720,653,34,'home',122,3,307,'xunyang')
 hamlet(-5470,241,15,'hall',98,3,340,'lake')
 hamlet(-6223,647,185,'pagoda',99,3,804,null)
 // A dense double bank and a timber arch link the northern Song city.
 part(-1770,base,1320,290,1,775,(c,g)=>{
    for(let i=0;i<3;i++)for(let j=-7;j<=7;j++){
      let x=86*j+g(-20,20)
      if(abs(x)<125+(2-i)*14)continue
      building(c,g,x,-(2-i)*29-1,g(76,124),i===0&&j%5===2?'hall':'home')
    }
    const deck=x=>-25-75*(1-(x/244)**2)
    for(let j=0;j<3;j++){
      c.beginPath()
      for(let x=-272;x<=272;x++)c.lineTo(x,deck(x)-j*11)
      c.strokeStyle=['#311f1b','#8c4727','#d69b52'][j];c.lineWidth=j===2?3:19;c.stroke()
    }
    for(let i=-260;i<261;i+=12){
      const y=deck(i)
      line(c,i,y-40,i,y-18,'#3f2f21',1.6)
      line(c,i,y-33,i+12,deck(i+12)-33,'#da904f',1.2)
      line(c,i,y-14,i+16,deck(i+16)+9,'#402922',4)
      line(c,i,y+8,i+16,deck(i+16)-13,'#cf8e46',2)
    }
    for(let i=0;i<22;i++){
      const x=g(266,550)*(i%2?1:-1)
      building(c,g,x,0,g(80,148),'home')
    }
 })
 marker(-1770,505,490,145,'qingming')
 marker(5340,591,380,132,'bells')
 marker(3520,564,675,152,'silk')
 // At the near bank the eye travels behind the trees, making openings in
 // the mountain line feel like actual distances.
 for(const [i,x] of [-5980,-4420,-2690,-1010,1090,2750,4530,6045].entries()){
   const w=i===3?1190:1080,sign=i%2?1:-1
   part(x,1050,w*1.55,807,1.22,1891+i,(c,g)=>{
     const f=[3,0,1,0,1,2,0,0][i]
     rock(c,g,0,0,w,230,4,0)
     for(let j=0;j<24;j++)pine(c,g,g(-313,313),-g(47,146),g(53,153),g(-.91,.91),g()>.55?f:0)
     pine(c,g,sign*185,-130,294,sign*.48,0,true)
     for(let j=0;j<11;j++)pine(c,g,g(-414,414),-g(6,80),g(74,170),g(-.7,.7),g()>.45?f:0,true)
   },true)
 }
 return {parts,sites,near,base,origin}
}
