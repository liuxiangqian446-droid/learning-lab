/* Timber and mineral pigment. All five silhouettes are drawn from joinery
 * in plan, as seen just above the eaves, on the viewer's right. */
window.timberInk=function timberInk(c,kind,seed){
  'use strict'
  kind=kind||'tower'
  const {sin,cos,abs,max,min,hypot,PI}=Math,hex=kind==='pagoda',hut=kind==='home'
  let state=(Math.imul(seed|0,0x9e3779b1)^0xd30533a7)>>>0
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const pick=a=>a[(rand()*a.length)|0],mix=(a,b,t)=>a+t*(b-a),steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
  const deep='#0b2530',ink='#102e39',blue='#23424b',rust='#904a35',red='#b65b37',gold='#f0c57a',milk='#ffe4a0',ash='#b3b597',mist='#88b5ac'
  const tr=c.getTransform(),coarse=hut&&hypot(tr.a,tr.b)<.802
  const angle=hut?.211+rand()*.412:.404,ca=cos(angle),sa=sin(angle),tilt=hex?.087:.121
  const square=(w,d,x=0,z=0)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]]
  const six=r=>Array.from({length:6},(_,i)=>{const t=(i*.3333333-.566)*PI;return [r*cos(t),r*sin(t)]})
  const along=(p,q,f)=>[mix(p[0],q[0],f),mix(p[1],q[1],f)]
  const off=([x,y],dx,dy)=>[x+dx,y+dy]
  const distance=([x,z])=>sa*x-ca*z
  const P=([x,z],h)=>[ca*x+sa*z,tilt*(sa*x-ca*z)-h]
  const length=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
  const slope=(a,b,...tones)=>{
    const g=c.createLinearGradient(...a,...b)
    tones.forEach((v,i)=>g.addColorStop(i/(tones.length-1),v))
    return g
  }
  function paint(pts,fill,stroke,w=.49,close=true){
    c.beginPath();c.moveTo(...pts[0])
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i])
    if(close)c.closePath()
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  const line=(p,col,w)=>paint(p,null,col,w,false)
  const dash=(p,q,col,w)=>line([p,q],col,w)
  function dot([x,y],r,col,sy=1){
    c.beginPath();c.ellipse(x,y,r,r*sy,0,0,PI*2);c.fillStyle=col;c.fill()
  }
  function edge(p,i){
    const a=p[i],b=p[(i+1)%p.length],len=length(a,b)||1
    const nx=(b[1]-a[1])/len,nz=(a[0]-b[0])/len
    const face=distance([nx,nz]),lit=nx<.55&&nz<-.36
    const f=(u,y,z=0)=>P([mix(a[0],b[0],u)+nx*z,mix(a[1],b[1],u)+nz*z],y)
    return {f,i,len,lit,face}
  }
  const sides=p=>p.map((_,i)=>edge(p,i)).sort((a,b)=>a.face-b.face)
  const front=p=>sides(p).filter(e=>e.face>.001)
  function strip(f,l,r,y,h,col,outline,w){
    paint([f(l,y),f(r,y),f(r,y+h),f(l,y+h)],col,outline,w)
  }
  // Compress the shadow above a paper window. Each bay is lit separately.
  function light(f,l,r,y,h,lit,bright,screen=false){
    const u=r-l,t=(l+r)*.5,ny=max(2,Math.round(h/4)),nx=max(3,Math.floor(length(f(l,0),f(r,0))/2.68))
    const a=f(l,y),b=f(l,y+h)
    const tint=bright?slope(b,a,'#763e2e','#df8b45','#ffd079','#e18343')
      :screen?slope(b,a,'#56403a','#a05c36','#e69d59','#915234')
      :lit?slope(b,a,deep,'#6c4836','#bc7841'):slope(b,a,'#091f2a','#473231','#855238')
    strip(f,l,r,y,h,tint,deep,.61)
    const lattice=bright?'#5e3527':'#2d2927'
    for(let j=1;j<nx;j++){
      const x=l+u*j/nx
      dash(f(x,y),f(x,y+h),lattice,j%3===0?.71:.35)
    }
    for(let k=1;k<ny;k++)dash(f(l,y+h*k/ny),f(r,y+h*k/ny),lattice,.4)
    if(nx>3){
      dash(f(t,y),f(t,y+h),deep,.8)
      dash(f(l,y+h*.7),f(r,y+h*.7),lattice,.57)
    }
    if(bright)dash(f(l,y-.12),f(r,y-.12),milk,.36)
  }
  function lamp([x,y],r){
    const fade=c.createRadialGradient(x,y,r*.4,x,y,r*3.36)
    fade.addColorStop(0,'#ffad40a8');fade.addColorStop(1,'#fb9b1300')
    dot([x,y],3.36*r,fade)
    dash([x,y-2.05*r],[x,y+2.47*r],gold,.42)
    dot([x,y+2.11*r],.206*r,red,2.46)
    dot([x,y],1.09*r,deep,1.38)
    dot([x,y],r,'#ec7535',1.31)
    dot([x-.056*r,y],.73*r,'#ffbe4a',1.27)
    dot([x-.12*r,y-.19*r],.442*r,'#ffe4a0',1.96)
    for(const s of [-1,1])dash([x-r*.6,y+s*1.22*r],[x+r*.6,y+s*1.22*r],rust,.57)
  }
  function level(p,y,h,n,mode='open'){
    const plaster=mode==='plaster',heavy=mode==='shrine',atDoor=mode==='door'
    const cap=y+h
    for(const {f,i,len,lit} of front(p)){
      const N=hex?3:i===0?n:max(2,Math.round(.54*n))
      const d=slope(f(0,cap),f(0,y),deep,lit?'#442f2a':'#1c262d',lit?'#ac5535':'#663b30')
      strip(f,0,1,y,h,d,ink,.64)
      if(plaster||heavy){
        const wall=slope(f(0,cap),f(0,y),lit?'#433932':'#182e34',lit?'#d0a975':'#83795c',lit?'#efc98d':'#a58c66')
        strip(f,.008,.992,y+.51,h*.85,wall)
      }
      for(let j=0;j<N;j++){
        const t=j/N,m=(j+1)/N,v=t+.5/N
        const center=N%2&&j===(N-1)/2&&lit
        const D=center&&atDoor
        const bright=(rand()<.43&&lit||center)
        if(D){
          strip(f,t+.03/N,m-.03/N,y,h*.84,slope(f(t,y),f(t,cap),deep,'#452e24','#784129'))
          for(const k of [.07,.93])dash(f(t+k/N,y),f(t+k/N,cap-1.9),rust,1.87)
          light(f,t+.08/N,m-.08/N,y+h*.66,h*.157,true,true)
        }else if(heavy&&j!==1){
          strip(f,t+.25/N,m-.25/N,y+h*.2,h*.531,lit?'#9c6546':'#645545',rust,.41)
          strip(f,t+.31/N,m-.31/N,y+h*.25,h*.43,lit?'#dbab70':'#937454')
        }else{
          const pad=(plaster?.19:heavy?.13:.078)/N
          light(f,t+pad,m-pad,y+h*(plaster?.234:.139),h*(plaster?.48:.61),lit,bright,plaster)
          dash(f(t+pad*.61,y+h*.13),f(m-pad*.61,y+h*.13),lit?rust:ink,1.45)
          if(heavy)dash(f(t+pad,y+h*.76),f(m-pad,y+h*.76),gold,.84)
        }
        if(!plaster&&len/N>9){
          const Y=cap-h*.181,L=t+.033/N,R=m-.033/N
          strip(f,L,R,Y,h*.138,lit?rust:'#53392b',deep,.57)
          for(let k=0;k<4;k++){
            const q=L+(R-L)*(k+.5)*.25
            line([f(q-.039/N,Y+.442),f(q,Y+1.15),f(q+.039/N,Y+.42)],lit?gold:'#ae6e41',.42)
          }
        }
      }
      // The extended arms support the cantilevered upper gallery.
      for(let j=0;j<=N;j++){
        const u=j/N,r=(heavy?1.34:plaster?.76:1.14)/len,Y=cap-.5
        if(!plaster)for(const s of [-1,1]){
          if(s===-1&&!j||s===1&&j===N)continue
          const arm=f(u+s*3.6*r,Y-1.26)
          line([f(u,Y-4.9),f(u+s*1.94*r,Y-2.01),arm],deep,1.07)
          dash(f(u,Y-4.6),arm,lit?red:'#7c4431',.57)
        }
        const tint=lit?pick([red,'#aa482c','#ad4c32']):'#733d32'
        const A=f(u,y),B=f(u,cap)
        strip(f,u-r,u+r,y,h,slope(B,A,deep,tint,lit?'#c6663c':'#6b3932'),ink,.48)
        dash(f(u-r*.71,y+.7),f(u-r*.71,Y-1.96),lit?'#efad69':'#995b3b',.387)
        strip(f,u-r*1.12,u+r*1.12,y,.99,lit?ash:blue,ink,.44)
        if(!plaster){
          strip(f,u-r*1.53,u+r*1.53,Y-2.15,1.17,lit?'#a25836':'#693d31',deep,.55)
          strip(f,u-r*2.68,u+r*2.68,Y-1.23,1.14,lit?blue:deep,ink,.48)
          dash(f(u-r*2.45,Y-.91),f(u+r*2.45,Y-.91),lit?gold:'#be8250',.4)
        }
      }
      if(!hex)strip(f,0,1,y,h,slope(f(.018,y),f(.99,cap),lit?'#ffbd4a1c':'#092a3a4c','#16354126','#081f2d62'))
      strip(f,-.023,1.023,cap-1.083,1.353,lit?rust:deep,deep,.59)
      if(lit)dash(f(-.023,cap-.923),f(1.023,cap-.923),gold,.442)
      if(lit&&(hut&&atDoor||hex&&mode==='festive'))for(const u of [.18,.82])lamp(f(u,cap-6.21),hut?1.62:1.88)
    }
  }
  // A separate arcade stands in front of the screens, with three projecting
  // bracket arms and a narrow highlight along the lacquered round posts.
  function gallery(p,y,h,bays,entry=false){
    for(const {f,len,lit,i} of front(p)){
      const N=i===0?bays:Math.ceil(bays*.56),Y=y+h-4.98,post=1.2/len
      const shade=slope(f(.5,y),f(.5,Y),'#1029380b','#081c2b38','#091c2a9b')
      strip(f,0,1,y,Y-y,shade)
      strip(f,0,1,Y-.446,2.15,lit?'#5d382c':deep,deep,.44)
      dash(f(0,Y-.343),f(1,Y-.343),lit?'#dd9b55':rust,.583)
      for(let j=0;j<=N;j++){
        const u=j/N,U=(j+.5)/N
        if(j<N){
          const glow=slope(f(u,Y),f(u,y),deep,'#c3733e29','#ffad6034')
          if(lit&&rand()>.554)paint([f(u,Y),f(u+.62/N,Y),f(u+1/N,y),f(u+.82/N,y)],glow)
          const L=u+post*2,R=u+1/N-post*2
          strip(f,L,R,Y+.176,.912,lit?'#233f42':'#193138')
          dash(f(L,Y+.416),f(R,Y+.416),lit?mist:blue,.387)
          if(entry&&lit&&j===(N-1)/2){
            strip(f,L,R,Y-1.88,3.99,ink,gold,.325)
            for(let k=-1;k<=1;k++){
              const a=(U+k*.192/N),b=.744/len
              line([f(a-b,Y+.196),f(a,Y+.988),f(a+b,Y+.08),f(a,Y-.74),f(a-b,Y+.196)],gold,.365)
              dot(f(a,Y+.1),.362,milk)
            }
          }
        }
        const tone=lit?slope(f(u-post,y),f(u+post,y),'#984328','#df7940','#893824','#462822')
          :slope(f(u-post,y),f(u+post,y),'#af4628','#622923','#1e252a')
        strip(f,u-post,u+post,y,Y-y-1.018,tone,deep,.419)
        dash(f(u-.579*post,y+.975),f(u-.579*post,Y-1.54),lit?gold:'#b57545',.38)
        strip(f,u-post*1.24,u+post*1.24,y,1.021,lit?'#799187':'#435255',deep,.405)
        for(let s of [-1,1]){
          const a=f(u+s*post*.64,Y-2.88),b=f(u+s*post*2.323,Y-1.03),d=f(u+s*post*3.83,Y-.772)
          line([a,b,d],deep,1.265)
          line([a,b,d],lit?red:rust,.658)
          dash(off(b,0,-.52),off(d,0,-.479),lit?gold:'#956245',.406)
        }
        for(let k=0;k<3;k++){
          const w=post*(1.39+.817*k),v=Y-2.155+.83*k
          strip(f,u-w,u+w,v,.89,k===0?red:k===1?blue:'#90452e',deep,.299)
          dash(f(u-w,v+.744),f(u+w,v+.744),k===1?mist:lit?gold:'#a26845',.312)
        }
        dot(f(u,Y-.684),.521,lit?milk:gold)
      }
      if(i===0){
        for(const s of [-1,1]){
          const u=s===-1?0:1
          const a=f(u,Y-.4),b=f(u+s*post*6.87,Y+3.412)
          paint([a,off(a,0,-3.37),b,off(b,-s*3.26,.073)],ink)
          dash(a,b,rust,1.233);dash(off(a,0,-.49),off(b,0,-.668),gold,.482)
        }
      }
      if(entry&&lit)for(const u of [.202,.798])lamp(f(u,Y-3.083),1.548)
    }
  }
  function rail(p,y,h,n=12,stone=false,opening=0){
    for(const {f,i,lit,len} of front(p)){
      const N=hex?6:i===0?n:Math.round(n*.65)
      const hi=stone?(lit?'#ded499':'#96a095'):(lit?'#d68a4e':'#974b34')
      const lo=stone?'#67655a':'#713929'
      const post=(u,k)=>{
        const a=f(u,y+.2),b=f(u,y+h+(k?.89:.246))
        dash(a,b,deep,k?1.72:1.11)
        dash(a,off(b,-.23,.153),hi,k?.897:.5)
        if(k)dot(b,.713,lit?milk:ash,1.17)
      }
      const railPart=(a,b)=>{
        for(const k of [.16,.81]){
          const l=f(a,y+h*k),r=f(b,y+h*k)
          dash(l,r,deep,1.493);dash(off(l,0,-.27),off(r,0,-.27),hi,.76)
          if(lit)dash(off(l,0,-.58),off(r,0,-.58),gold,.297)
        }
        const count=max(2,Math.round((b-a)*N))
        for(let j=0;j<=count;j++){
          const u=mix(a,b,j/count)
          post(u,j===count||j%3===0)
          if(!coarse&&!hex&&j<count){
            const v=mix(a,b,(j+1)/count),U=(u+v)*.5,base=y+h*.5
            const loop=[f(u,base),f(U,y+h*.16),f(v,base),f(U,y+h*.81),f(u,base)]
            line(loop,lo,1.2);line(loop,hi,.54);dash(f(U,base-.8),f(U,base+.88),lit?gold:rust,.45)
          }
        }
      }
      if(i===0&&opening>0){railPart(0,.5-opening*.5);railPart(.5+opening*.5,1)}
      else railPart(0,1)
    }
  }
  function plinth(p,y,h,stone=false){
    for(const {f,len,lit} of front(p)){
      const a=stone?(lit?'#b59773':'#67685a'):(lit?'#874632':'#412f2d')
      const b=stone?(lit?'#726551':'#39454a'):(lit?'#402f2d':deep)
      strip(f,0,1,y,h,slope(f(0,y),f(0,y+h),b,a,b),ink,.676)
      const n=Math.ceil(len/7.13)
      if(stone&&h>4){
        for(let j=0;j<3;j++){
          const Y=y+j*h/3
          for(let k=0;k<n;k++){
            const u=(k+.25+(j%2)*.49)/n
            dash(f(u,Y),f(u,Y+h/3),'#3835339b',.36)
          }
          dash(f(0,Y),f(1,Y),'#483d37ba',.516)
        }
      }
      strip(f,-.012,1.012,y+h-1.57,1.73,a,ink,.59)
      dash(f(-.012,y+h-.095),f(1.012,y+h-.095),lit?gold:ash,.46)
    }
    paint(p.map(q=>P(q,y+h)),stone?'#a28c6d':'#603b33',deep,.58)
  }
  function stairs(x,z,w,h,run){
    const n=Math.round(h/1.26)
    for(let i=n-1;i>=0;i--){
      const a=h*i/n,b=h*(i+1)/n,q=z-run*(1-i/n)
      const f=(x,y,d=0)=>P([x,q+d],y)
      paint([f(x-w,b),f(x+w,b),f(x+w,b,run/n),f(x-w,b,run/n)],'#c4ac7b',ink,.416)
      strip(f,x-w,x+w,a,b-a,'#605a49')
      dash(f(x-w,b),f(x+w,b),gold,.51)
    }
    for(const s of [-1,1]){
      const near=P([x+w*s,z-run],.7),far=P([x+w*s,z],h+.712)
      dash(near,far,deep,2.83);dash(near,far,'#908470',1.88);dash(off(near,0,-.77),off(far,0,-.77),milk,.62)
    }
  }
  // Curved sweeps are lofted from a ridge or a smaller, level ring. The
  // individual tile rolls follow the changing pitch all the way to the drip.
  function sweep(p,q,y,rise,curl,weight=1,detail=true){
    const S=sides(p),n=p.length,mid=p.reduce((a,b)=>off(a,b[0]/n,b[1]/n),[0,0])
    const pos=(i,u,v)=>{
      const j=(i+1)%n,a=along(q[i],q[j],u),b=along(p[i],p[j],u)
      const edge=abs(2*u-1),lift=edge**3.65
      const xy=along(a,along(mid,b,1+.027*lift),v)
      return P(xy,y+rise*(1-v)**1.77+curl*lift*(v**2.89))
    }
    for(const {i,len,face,lit} of S){
      const visible=face>0
      if(coarse&&!visible)continue
      const m=max(5,Math.round(len/(coarse?6.6:hex?2.39:hut?2.28:1.93)))
      const A=pos(i,.5,0),B=pos(i,.5,1)
      const rim=steps(m,u=>pos(i,u,1))
      const eaves=steps(m,u=>off(pos(i,u,1),0,3.722*weight))
      const border=steps(8,v=>pos(i,1,v))
      const shape=[pos(i,0,0),...border,...rim.slice().reverse(),...steps(8,v=>pos(i,0,1-v))]
      const wash=visible?lit?slope(A,B,'#153746','#2f6069','#42777a','#345d64','#102e39')
        :slope(A,B,'#122936','#244450','#204452','#0c252f')
        :slope(A,B,'#7c9c91','#2c515c','#1a3a43')
      if(visible){
        paint([...rim,...eaves.slice().reverse()],deep,deep,.8)
        const hem=eaves.map(a=>off(a,0,-1.103*weight))
        line(hem,lit?'#964e36':'#52342c',.94*weight)
        if(!coarse)for(let k=0;k<m;k++){
          const a=rim[k],b=eaves[k],t=k/m
          const u=off(b,.5*(1-t*2),-.7*weight)
          dash(off(a,0,.39),u,k%3===0?rust:'#664436',.68*weight)
          dot(off(u,0,-.14),.323*weight,k%4===0?gold:ash)
        }
        line(eaves,deep,.644*weight)
        line(eaves.map(a=>off(a,0,-.29*weight)),lit?'#cb8655':'#744437',.39*weight)
      }
      paint(shape,wash,ink,.5)
      if(detail&&!coarse){
        for(let j=0;j<=m;j++){
          const t=j/m
          const track=steps(6,v=>pos(i,t,v))
          const shade=pick(['#0a273576','#08273494','#1228327a','#09293654'])
          if(j<m&&rand()<.39){
            const delta=steps(6,v=>pos(i,(j+1)/m,1-v))
            paint([...track,...delta],rand()<.59?'#7ec7b31c':'#051f2936')
          }
          line(track,shade,.641*weight)
          const high=track.map(a=>off(a,lit?-.35:.35,-.092))
          line(high,lit?'#afdbbb88':'#699c9887',.386*weight)
          if(j%2===1&&visible){
            const k=1+Math.floor(4*rand()),a=track[k],b=track[k+1]
            dash(a,along(a,b,.449),lit?'#b7cba9ab':'#4c757982',.47*weight)
          }
        }
        const courses=max(2,Math.floor(rise/2.44))
        for(let j=1;j<courses;j++){
          const strip=steps(14,u=>pos(i,u,j/courses))
          line(strip,'#132b3a63',.467*weight)
          if(j%2===0)line(strip.map(r=>off(r,0,-.28)),'#97bcaa28',.33*weight)
        }
      }
      if(!hut&&lit){
        // Cool mineral glazes wash across individual tile ribs. Thin,
        // interrupted gold strokes catch the light along the ridge.
        const sum=slope(pos(i,0,.587),pos(i,1,.59),'#f2bd5b49','#b4d0b812','#83aeae1b','#0a182b59','#0f334038')
        paint(shape,sum)
        for(let k=0;k<56;k++){
          const u=rand(),v=rand()*.79+.126
          const a=pos(i,u,v),b=pos(i,min(1,u+.019*rand()),v+.019)
          dash(a,b,rand()<.43?'#c8d8b289':'#12343a8a',.17+.37*rand())
        }
      }
      line(rim,deep,1.466*weight)
      line(rim.map(a=>off(a,0,-.497*weight)),lit?'#99baaa':'#608783',.554*weight)
      if(visible&&!coarse)for(let k=0;k<m;k++){
        const v=off(rim[k],0,.307*weight)
        dot(v,.611*weight,deep)
        dot(off(v,-.1,-.137*weight),.321*weight,k%4===0&&lit?gold:mist)
      }
      for(const end of [0,1]){
        const ridge=steps(10,v=>pos(i,end,v)),peak=ridge[10]
        const s=Math.sign(peak[0]-A[0])||1
        line(ridge,deep,1.711*weight)
        line(ridge.map(a=>off(a,0,-.68*weight)),lit?mist:'#5f8685',.71*weight)
        if(visible)line(ridge.slice(7).map(a=>off(a,0,-1.051*weight)),gold,.428*weight)
        const tip=off(peak,s*2.14*weight,-2.31*weight)
        paint([ridge[9],off(peak,s*.375,-.48),tip,off(peak,s*.746,1.15),off(peak,-s,2.09)],ink,ink,.564)
        line([ridge[9],off(peak,0,-.466),tip],lit?milk:mist,.426*weight)
        if(visible&&!hut&&weight>.85){
          const bead=off(ridge[9],0,-1.489*weight)
          dash(bead,ridge[9],ink,.66);dot(bead,.731,deep,1.35);dot(off(bead,-.236,-.443),.331,gold)
        }
      }
    }
    return pos
  }
  function crest(a,b,size=1){
    const lineAt=(h,k)=>off(along(a,b,k),0,h*size)
    const band=h=>steps(18,t=>lineAt(h-1.04*abs(2*t-1)**4,t))
    paint([...band(-.22),...band(-3.11).reverse()],blue,deep,.84*size)
    line(band(-.8),mist,.44*size)
    line(band(-2.68),gold,.4*size)
    for(const s of [-1,1]){
      const p=(x,y)=>off(s===-1?a:b,s*x*size,y*size)
      const fish=[p(-4.6,-3),p(-2.54,-4.49),p(-1.5,-6.184),p(.651,-6.651),p(1.81,-5.813),p(3.786,-6.29),p(5.28,-8.86),p(4.49,-4.68),p(3.63,-2.012),p(.36,-.162),p(-2.87,-.091)]
      paint(fish,'#315559',deep,.81*size)
      line(fish.slice(0,7),milk,.46*size)
      line([p(2.61,-4.52),p(.36,-2.12),p(-.928,-2.58),p(-.42,-3.76),p(.384,-3.44)],mist,.56*size)
      dot(p(-.762,-5.34),.381*size,milk)
    }
  }
  function crown(w,d,y,h,x=0,z=0,gable=.36){
    const k=hut?.791:1.04,W=w*gable,D=d*.577,a=P([x-W,z],y+h),b=P([x+W,z],y+h)
    const ledge=y+h*.34
    const foot=square(w,d,x,z),join=square(W,D,x,z)
    sweep(foot,join,y,h*.34,h*(hut?.135:.24),k)
    function pediment(){
      const b0=off(b,0,1.15),L=P(join[1],ledge-.74),R=P(join[2],ledge-.74)
      paint([L,b0,R],slope(b0,L,ink,'#ac6034','#73452e'),deep,.9)
      for(let j=0;j<16;j++){
        const t=j/16
        dash(along(L,R,t),t<.5?along(L,b0,t*2):along(b0,R,t*2-1),j%4?rust:gold,.533)
      }
      for(let i=0;i<3;i++){
        const A=along(L,b0,.073*i),B=along(R,b0,.073*i),e=off(b0,0,(i+1)*1.23)
        line([A,e,B],i===1?gold:ink,.857)
      }
    }
    // Front and far slope stop at the gable ridge. A short return at the
    // gable end shows the lattice of the triangular pediment.

    const point=(u,v,s)=>P([x+(2*u-1)*(W+1.38),z+s*v*(D+1.14)],y+h*(.34+.66*(1-v)**1.54))
    for(const s of [1,-1]){
      if(s<0)pediment()
      const edge=steps(8,v=>point(1,v,s)),right=point(1,0,s)
      const form=[point(0,0,s),...edge,...steps(8,v=>point(0,1-v,s))]
      const wash=slope(right,point(1,1,s),'#153745','#355f69','#508988','#183741')
      paint(form,wash,ink,.77)
      const count=Math.round(W*(coarse?.34:1.07))
      for(let j=0;j<count;j++){
        const t=j/count,rib=steps(7,v=>point(t,v,s))
        line(rib,'#112f3b9f',.72)
        line(rib.map(a=>off(a,.472,-.124)),pick(['#a3dbbe8b','#7fbaa49f','#649d959d']),.457)
      }
      line(edge,deep,2.043*k);line(edge.map(a=>off(a,0,-.581*k)),mist,.874*k)
      line(edge.map(a=>off(a,0,-1.157*k)),gold,.351*k)
    }
    crest(a,b,k)
  }
  function spire(x,y,h,r,n){
    const L=(u,d)=>[x+u*r,y-d*h]
    dash(L(0,0),L(0,1),deep,max(1.1,r*.26))
    dash(L(-.06,0),L(-.06,.991),milk,.46)
    for(let j=0;j<n;j++){
      const v=j*.651/n+.064,w=1-j*.628/n
      const ring=[L(-w,v),L(0,v+.078),L(w,v),L(0,v-.058)]
      paint(ring,slope(ring[0],ring[2],gold,'#a8783e',deep),deep,.57)
      line(ring.slice(0,3),milk,.47)
    }
    dot(L(0,.819),r*.294,'#594030',1.21)
    dot(L(-.061,.854),r*.17,gold,1.11)
    line([L(-.125,.911),L(0,1),L(.112,.888)],rust,.511)
  }
  function tower(){
    const base=square(71,48)
    plinth(base,.01,8.9,true)
    plinth(square(69,46),8.9,1.6,true)
    rail(base,8.9,4.63,23,true,.262)
    stairs(0,-47,18.9,9.92,15.9)
    let y=10.48
    const span=[[79.8,53.6,22.15,7],[71.8,46.7,19.27,5],[65.3,42.4,18.92,5],[59.5,39.7,18.46,5],[56,36.5,19.41,5]]
    for(let i=0;i<span.length;i++){
      const [w,d,h,bays]=span[i],upper=i>0,wall=square(w*.708,d*.711)
      level(wall,y,h,bays,i===0?'door':i===4?'festive':'open')
      gallery(square(w*.783,d*.784),y,h,bays,i===0||i===4)
      if(upper)rail(square(w*.81,d*.819),y,4.225,Math.round(w/3.88))
      y+=h
      if(i===4){crown(w,d,y,27.51,0,0,.422);break}
      const [ww,dd]=span[i+1],veranda=square(ww*.841,dd*.851)
      const roof=square(w,d),delta=i===0?12.36:11.94
      sweep(roof,veranda,y,delta,i===0?9.77:8.21,.96)
      y+=delta
      plinth(veranda,y-.74,3.39)
      y+=2.65
    }
  }
  function pagoda(){
    plinth(six(92),0,10.64,true)
    plinth(six(88),10.64,7.11,true)
    rail(six(86),17.75,7.9)
    const wings=[95,87.7,80,73.7,67.5,61.5,56.4]
    let y=17.8
    for(let k=0;k<wings.length;k++){
      const r=wings[k],cap=k===wings.length-1,h=32.14-k*1.61
      level(six(r*.635),y,h,3,k%2===1?'open':'shrine')
      if(k)rail(six(r*.759),y,5.39)
      y+=h
      const rise=cap?37.3:19.05-k*.763
      const ring=six(cap?3.58:wings[k+1]*.768)
      const trim=sweep(six(r),ring,y,rise,10.9-k*.43,1.363)
      for(let i=0;i<6;i++){
        if(distance(six(r)[i])<-.03*r)continue
        const a=trim(i,0,1),b=off(a,0,k<3?8.39:6.79)
        dash(a,b,deep,.62)
        dot(b,1.24,'#95562c',1.56);dot(off(b,0,-.61),.832,gold,1.12)
        dash(b,off(b,.13,2.13),rust,.76)
      }
      y+=rise
      if(!cap){
        plinth(ring,y-.55,6.41,true)
        y+=5.86
      }else{
        const h=50.38
        for(const side of [-1,1]){
          const end=steps(5,(_,i)=>trim(i,0,1)).sort((a,b)=>side*(b[0]-a[0]))[0]
          const chain=steps(12,t=>[end[0]*t,mix(-y-h*.521,end[1],t)+7.98*sin(t*PI)])
          line(chain,'#4b4542',.647);line(chain.map(a=>off(a,.27,-.24)),gold,.271)
        }
        spire(0,-y,h,9.35,7)
      }
    }
  }
  function hall(){
    const foot=square(77.69,48.72)
    plinth(foot,0,8.24,true)
    plinth(square(74,46),8.24,2.036,true)
    level(square(62.34,34.83),10.276,23.79,7,'door')
    gallery(square(68.73,41.08),10.276,23.79,7,true)
    rail(foot,8.24,5.455,22,true,.288)
    stairs(0,-47,22.38,10.27,17.84)
    const sill=square(54.21,31)
    sweep(square(80.4,53.21),sill,34.06,14.41,8.641)
    plinth(sill,47.89,2.95)
    level(square(53.81,30.72),50.81,10.84,7,'open')
    crown(69.346,44.19,61.62,27.43,0,0,.51)
  }
  function home(){
    const tall=rand()<.44,seated=rand()<.49
    const aspect=.42+rand()*.292,w=95.09/(ca+sa*aspect),d=aspect*w
    const style=rand(),shop=style<.346,roofSpan=shop?.832:.581+rand()*.266
    const h=17.42+rand()*6.192,rise=tall?14.68+rand()*4.21:18.3+rand()*5.124
    if(rand()<.33)c.scale(-1,1)
    const depth=(.89*sa*w+.793*ca*d)*tilt
    c.translate(0,7.84-depth-.284)
    const body=square(.846*w,.706*d)
    const bays=rand()<.45?5:7
    let ground=5.36
    if(!seated){
      for(const {f,i} of front(body)){
        const n=i===0?7:4
        for(let j=0;j<=n;j++){
          const a=f(j/n,0),b=f(j/n,ground+2.4)
          dash(a,b,deep,2.814);dash(off(a,-.79,0),off(b,-.79,0),rust,.74)
          if(j<n)dash(f(j/n,.14),f((j+1)/n,ground),ink,1.1)
        }
      }
      plinth(square(.87*w,.801*d),ground-1.48,2.05)
    }else plinth(square(.897*w,.792*d),0,ground,true)

    level(body,ground,h,bays,shop||tall?'door':'plaster')
    if(shop){
      const f=edge(body,0).f
      const pigment=pick(['#52716c','#8e422d','#af6e37','#90362c'])
      const bottom=ground+h*.576
      const cloth=(u,t)=>f(u,bottom+5.77*t-1.524*sin(PI*t),8.46*(1-t))
      for(let j=0;j<bays;j++){
        const l=j/bays,r=(j+1)/bays
        const a=cloth(l,0),b=cloth(r,0)
        const shade=slope(a,cloth(l,1),pigment,'#613f32','#284751')
        paint([...steps(5,t=>cloth(l,t)),...steps(5,t=>cloth(r,1-t))],shade,deep,.535)
        paint([a,b,off(b,0,1.9),off(along(a,b,.5),0,2.816),off(a,0,1.9)],pigment,ink,.41)
        dash(off(a,0,1.37),off(b,0,1.37),gold,.452)
      }
      for(const u of [.021,.979]){
        const p=cloth(u,.031)
        dash(p,f(u,ground,7.81),deep,1.275)
        lamp(off(p,0,3.911),1.376)
      }
    }
    if(!seated)rail(square(.866*w,.794*d),ground,3.77,21,false,.204)
    if(seated)stairs(.016*w,-.78*d,11.8,ground,12.37)
    let y=ground+h
    if(tall){
      const terrace=square(.755*w,.661*d)
      const stem=state
      sweep(square(w,d),terrace,y,6.721,4.631,.789)
      state=stem
      y+=6.721
      plinth(terrace,y-.458,1.716)
      level(square(.702*w,.542*d),y+1.25,14.61,bays,'plaster')
      rail(terrace,y+1.25,3.47,16)
      y+=15.86
    }
    const span=tall?.875:1
    crown(w*span,d*span,y,rise,0,0,roofSpan)
  }
  function gate(){
    const wall=square(87,39),cap=square(81.9,34.61),h=42.65
    for(const {i,f,lit} of front(wall)){
      const g=edge(cap,i).f
      const F=(t,y)=>along(f(t,0),g(t,h),y/h)
      strip(F,0,1,0,h,slope(F(0,0),F(0,h),lit?'#735440':'#493d35',lit?'#af8863':'#75614f',lit?'#99704c':'#4b433d'),deep,.927)
      for(let j=0;j<14;j++){
        const y=h*j/14
        dash(F(0,y),F(1,y),'#462e2855',.58)
        const count=i===0?21:10
        for(let k=0;k<count;k++){
          const p=(k+.14+.41*(j%2))/count
          dash(F(p,y),F(p,y+h/14),'#472a2466',.442)
          if(rand()<.33)strip(F,p,min(1,p+.92/count),y+.18,2.67,rand()<.6?'#f4c88124':'#482e2230')
        }
      }
      if(i===0){
        strip(F,.374,.626,0,h*.72,'#604130',ink,1.07)
        strip(F,.401,.599,0,h*.637,deep,ink,.76)
        paint([F(.401,0),F(.443,4.58),F(.443,h*.591),F(.401,h*.637)],'#7a432e')
        paint([F(.449,2.4),F(.599,0),F(.599,h*.556),F(.489,h*.526)],'#19313a')
        strip(F,.366,.634,h*.646,1.74,rust,deep,.62)
        strip(F,.346,.654,h*.724,1.316,'#b18252',deep,.74)
        for(const s of [.388,.612]){
          dash(F(s,0),F(s,h*.641),deep,3.94)
          dash(F(s-.004,0),F(s-.004,h*.641),red,1.966)
          dash(F(s-.011,.21),F(s-.011,h*.641),gold,.391)
        }
      }
    }
    plinth(square(83.5,36.2),h-1.254,3.89,true)
    level(square(52.4,23.1),h+2.43,22.875,7,'festive')
    gallery(square(57,26.73),h+2.43,22.875,7,true)
    const top=square(48.38,20.58)
    sweep(square(70,33.94),top,h+25.1,9.26,4.79)
    plinth(top,h+34.2,2.18)
    level(square(46.45,19.58),h+36,11.5,7)
    crown(61.83,31.97,h+47.41,20.27,0,0,.683)
    for(const {f,i,lit} of front(cap)){
      const n=i===0?16:7
      for(let j=0;j<=n;j++){
        const u=j/n,a=u-.327/n,b=u+.327/n
        strip(f,a,b,h+2.49,5.047,lit?'#b08c61':'#625444',ink,.68)
        dash(f(a,h+7.44),f(b,h+7.44),lit?milk:ash,.48)
      }
    }
    for(const s of [-1,1]){
      const x=s*69.17,F=(u,v)=>P([x+u,-25],h+v)
      dash(F(0,4),F(0,57),ink,1.886);dash(F(-.55,4),F(-.55,57),gold,.475)
      dot(F(0,57),1.113,gold,1.5)
      const point=(t,a)=>F(-21.36*t,53.24-22.36*a+2.51*sin(6*t+.61*a)+1.57*t)
      const cloth=[...steps(14,t=>point(t,0)),...steps(14,t=>point(1-t,1))]
      paint(cloth,slope(F(-19,39),F(0,41),'#812c25','#b34d36','#813027','#b75a34'),deep,.621)
      for(const q of [.074,.912])line(steps(14,t=>point(t,q)),gold,.581)
      for(let i=0;i<3;i++){
        const p=point(1,.17+.323*i)
        line([p,off(p,-3.46,-.337),off(p,-6.6,1.25),off(p,-9.1,1.4)],red,1.573)
      }
    }
  }
  c.save()
  c.lineCap='round';c.lineJoin='round'
  c.translate(kind==='gate'?3.52:0,-(hex?7.54:hut?7.84:kind==='gate'?8.875:9.088))
  if(hex)c.scale(.99,.985)
  if(kind==='tower')c.scale(1,.981)
  if(kind==='tower')tower()
  else if(hex)pagoda()
  else if(kind==='hall')hall()
  else if(kind==='gate')gate()
  else home()
  c.restore()
}
