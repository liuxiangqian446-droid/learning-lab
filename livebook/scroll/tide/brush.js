'use strict'
// The rock ridges, dots of vegetation and trees are formed in sheet coordinates.
// A stable seed keeps a tree on the same ledge at every magnification.
window.JiangBrush=(()=>{
 const {sin,cos,PI,abs,max,min,exp,sqrt,floor,pow}=Math
 function random(s){
   let n=s|0
   return (a=0,b=1)=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return a+(b-a)*n/4294967296}
 }
 function line(c,x,y,x2,y2,ink,w){
   c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
 }
 function dot(c,x,y,w,h,ink,a=0){
   c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);c.fillStyle=ink;c.fill()
 }
 const blend=(a,b,t)=>a+(b-a)*t
 function poly(c,pts,ink){
   c.fillStyle=ink;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()
 }
 function gradient(c,y,h,...colors){
   const g=c.createLinearGradient(0,y,0,y+h)
   colors.forEach((cl,i)=>g.addColorStop(i/(colors.length-1),cl));return g
 }
 // Twisted pines with the branches growing out from alternating sides of
 // the trunk. The crowns are made of broken, flattened fans of needles.
 function pine(c,r,x,y,size,lean=0,flower=0,near=false){
   c.save();c.translate(x,y);c.scale(size/100,size/100)
   const trunk=near?'#0b2932':'#14383c',light=near?'#876854':'#958361'
   const soft=size<21,pads=[]
   function limb(x,y,h,a,w,n){
     const N=n?5:3
     for(let i=0;i<N;i++){
       const j=a+r(-.38,.38),u=x+sin(j)*h/N,v=y-cos(j)*h/N
       const thick=w*(1-.68*i/N)
       line(c,x,y,u,v,trunk,thick)
       if(thick>2.1&&!soft)line(c,x-thick*.29,y,u-thick*.23,v,light,thick*.12)
       if(n&&i>0){
         const sign=(i%2===0?-1:1)*(lean<0?1:-1)
         limb(u,v,h*r(.24,.46),j*.5+sign*r(.65,1.72),thick*.55,n-1)
       }
       if(!n&&i>0)pads.push([u,v,r(6,16)])
       x=u;y=v;a=a*.87+r(-.31,.31)
     }
   }
   c.lineCap='round'
   limb(0,0,88,lean,r(5,8),near?2:1)
   const colors=flower===1?['#813734','#c7482a','#e36836','#f59545','#ffd38a']:
     flower===2?['#805050','#ba5656','#e4877a','#fbb3a0','#ffe2ca']:
     flower===3?['#244353','#3c666d','#90b1ae','#d2dddd','#f4fcf3']:
     near?['#071e29','#0b3035','#13504d','#52816a','#beab68']:['#0e3038','#18474b','#2a6760','#6b9070','#d0b975']
   for(const [u,v,b] of pads){
     const f=flower?1.8:1
     dot(c,u,v,b,b*.26*f,colors[0])
     for(let k=0;k<(soft?5:near?45:17);k++){
       const m=r(-1,1),a=u+b*m,l=v+b*(abs(m)*.28-r(.1,.55))*f
       const color=colors[k%12===11?4:k%5===0?3:k%3===0?2:k%2]
       const d=b*r(.09,.38)
       dot(c,a,l,d,d*r(.28,.68)*f,color,m*r(.15,.85))
       if(near&&!flower)for(let j=0;j<5;j++)line(c,a,l,a+r(-d,d)*1.6,l-r(.3,d),color,.32)
     }
   }
   c.restore()
 }
 // Continuous fBm in one dimension with a coarse sharp change and small
 // broken tips, shared by both sides of each band of brushwork.
 function profile(r){
   const a=Array.from({length:1024},()=>r(-1,1))
   const wave=t=>{const i=floor(t);return blend(a[i&1023],a[i+1&1023],t-i)}
   return t=>wave(t)*.48+wave(t*2.32+37)*.26+wave(t*5.2)*.13+wave(t*12.6)*.073+wave(t*31)*.04+wave(t*74)*.017
 }
 const pigments=[
   ['#5d98a3','#acd0c2','#7fa5a9','#a2bdbc','#f4e2c5'],
   ['#447f89','#88b3ae','#4a8494','#79a19f','#c6c8ae'],
   ['#286b78','#6e9d8a','#246075','#54807c','#a8b88c'],
   ['#105768','#387966','#17495b','#2c5b5b','#9d996a'],
   ['#103942','#244f48','#102f3b','#193844','#8f7952'],
   ['#997456','#e5b475','#935d4c','#b98361','#ffe4a0'],
   ['#25505e','#639499','#244b55','#4d7576','#dae7db']
 ]
 function rock(c,r,x,y,w,h,p,slant=0,flora=0){
   const n=profile(r),m=profile(r),k=profile(r)
   const palette=pigments[p]
   const stride=max(100,floor(w*.83)),shape=[],peak=r(.36,.62),steep=r(2.1,5.2)
   for(let i=0;i<=stride;i++){
     const t=i/stride,a=(t-peak)/(t<peak?peak:1-peak)
     const u=max(0,1-abs(a)**1.15)**(1/steep)
     const z=max(0,(u+u*n(t*5.6)*.38+sin(PI*t)*m(t*2.7)*.135)*(1-.24*abs(a)))
     shape.push([x+(t-.5)*w+slant*z,y-h*z])
   }
   c.save()
   c.beginPath();c.moveTo(x-w*.5,y);for(const v of shape)c.lineTo(...v)
   c.lineTo(x+w*.5,y);c.closePath()
   c.fillStyle=gradient(c,y-h,h,palette[0],palette[1],palette[3],palette[2]);c.fill();c.clip()
   // Ax-cut facets follow a family of descending, twisting contours. They
   // stay in place when the foreground drifts past a more distant peak.
   const descent=r(-.19,.17)
   function strand(t,v,offs){
     const u=t+v*(descent+.32*k(t*2.2+v*1.1)+.17*m(t*5+v*2))+.062*v*n(v*4+t*5)+offs
     return [x+(u-.5)*w+slant*(1-v),y-h*(1-v)]
   }
   const bands=p<2?75:154
   for(let b=0;b<bands;b++){
     const t=r(-.25,1.26),start=r(-.2,.62),len=r(.25,1.09),width=r(.005,.115)*(b<bands*.29?2:.37)
     const alpha=r(.045,.28)
     const ink=n(t*4)>.09&&r()>.33?palette[4]:r()>.6?palette[2]:'#04263a'
     c.beginPath()
     const count=12
     for(let j=0;j<=count;j++)c.lineTo(...strand(t,start+len*j/count,r(-.005,.005)))
     for(let j=count;j>=0;j--)c.lineTo(...strand(t-width*sin(PI*j/count),start+len*j/count,r(-.005,.005)))
     c.fillStyle=ink;c.globalAlpha=alpha;c.fill()
     if(p>0){c.globalAlpha=alpha*.9;c.lineWidth=r(.17,.81);c.strokeStyle=ink;c.stroke()}
   }
   c.globalAlpha=1
   const shade=c.createLinearGradient(x-w*.45,y,x+w*.37,y-h*.17)
   shade.addColorStop(0,'#f5b66641');shade.addColorStop(.37,'#ebd28303');shade.addColorStop(1,'#0023386b')
   c.fillStyle=shade;c.fillRect(x-w*.85,y-h*1.4,w*1.7,h*1.4)
   for(let a=0;a<(p>1?240:38);a++){
     const t=r(),v=r(-.08,1),d=r(.16,1.66)
     const ink=r()>.35?'#012a38aa':'#a6c388a8'
     const u=strand(t,v,0)
     for(let j=0;j<7;j++)dot(c,u[0]+r(-9,9)*d,u[1]+r(-5,5)*d,d*r(.5,1.6),d*r(.28,.96),ink,r(-1,1))
   }
   c.restore()
   c.beginPath();for(const v of shape)c.lineTo(...v)
   c.strokeStyle=p>1?'#123c4277':'#2b616147';c.lineWidth=.69;c.stroke()
   if(p>=2&&p!==5){
     for(let j=0;j<shape.length;j+=floor(r(3,14))){
       const [u,v]=shape[j]
       if(r()>.31&&v<y-7){
         const l=r(2,6)
         for(let i=0;i<12;i++)dot(c,u+r(-5,5),v+r(-5,3),r(.44,l),r(.4,2.4),i>9?'#9caa6ba1':'#143f3cc0')
       }
       if(r()>.72)pine(c,r,u,v+2,r(5,15),r(-.5,.5),flora)
     }
   }
 }
 return {line,dot,poly,rock,pine,random,gradient,profile}
})()
