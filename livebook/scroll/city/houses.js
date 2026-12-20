/* River quarter. Local +z faces the river on either bank. All measurements are
 * metres. Geometry, lattice paper, shop lettering and tiled roofs are generated
 * here; there are no photographed or pre-rendered facades. */
window.buildHouses=function buildHouses(ctx){
  const steps=buildHouses.prepare(ctx)
  let state
  do{state=steps.next()}while(!state.done)
  return state.value
}
window.buildHouses.prepare=function* prepare(ctx){
  'use strict'
  const {T}=ctx,night=ctx.era===3,outer=!!ctx.land&&!!window.ShanPortscape
  const g=new T.Group()
  g.name=night?'浔阳灯市':'汴河市井'
  let seed=(ctx.seed|0)^49167
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const rand=(a,b)=>a+(b-a)*rng(),pick=a=>a[Math.floor(rng()*a.length)]
  const {sin,cos,abs,min,max,PI}=Math,TAU=PI*2
  const ink=0x201f24,tar=0x2a2223,wood=night?0x51312d:0x49302a,oak=night?0x773d2d:0x674231
  const red=night?0xa34029:0x85402e,russet=0x9e5835,honey=0xc59155,gold=0xc49961
  const teal=night?0x24535a:0x2c5351,tile=night?0x244150:0x344c4f,ridge=0x48605e
  const clay=0x806e5c,cream=0xefd4a1,shadow=0x443b37
  let side=1,front=14.7,zc=0,tier=0
  function place(x,y,z){return [side*(front-z),1.15+y,zc+side*x]}
  function solid(x,z,w,d){
    const a=place(x-w/2,0,z-d/2),b=place(x+w/2,0,z+d/2)
    ctx.addSolid(min(a[0],b[0]),max(a[0],b[0]),min(a[2],b[2]),max(a[2],b[2]))
  }
  function bucket(map=null,emissive=0,strength=0){
    return {p:[],uv:[],c:[],i:[],mat:new T.MeshLambertMaterial({
      vertexColors:true,side:T.DoubleSide,map,emissive,emissiveIntensity:strength
    })}
  }
  function texture(w,h,draw){
    const el=document.createElement('canvas');el.width=w;el.height=h
    draw(el.getContext('2d'),w,h)
    const tex=new T.CanvasTexture(el)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    return tex
  }
  const lattice=texture(512,512,(c,w,h)=>{
    for(let j=0;j<4;j++){
      const x=128*j
      const grad=c.createLinearGradient(x,0,x+16,h)
      grad.addColorStop(0,'#80644b');grad.addColorStop(.27,'#d5bd83')
      grad.addColorStop(.78,'#fff4bb');grad.addColorStop(1,'#d7b282')
      c.fillStyle=grad;c.fillRect(x,0,128,h)
      c.strokeStyle='#382721';c.lineWidth=7;c.strokeRect(x+3,3,122,506)
      c.strokeStyle='#553327';c.lineWidth=3
      for(let i=0;i<4;i++){
        const y=128*i
        c.strokeRect(x+8,y+8,112,112)
        c.beginPath()
        for(let k=0;k<8;k++){
          const a=k*PI/4
          c.lineTo(x+64+46*sin(a),y+64+46*cos(a))
        }
        c.closePath();c.stroke()
        c.strokeRect(x+45,y+45,38,38)
        c.beginPath()
        for(const a of [0,1,2,3]){
          const u=sin(PI*.5*a),v=cos(PI*.5*a)
          c.moveTo(x+64+u*19,y+64+v*19);c.lineTo(x+64+u*57,y+64+v*57)
        }
        c.stroke()
      }
    }
  })
  const shops=night?['春醪','茶','浔阳客舍','绸','酒','渡口','香','食','米市','青瓷']:['腳店','茶坊','正店','綢緞','酒','湯餅','香鋪','食','米行','瓷器']
  const letters=texture(1280,1024,(c,w,h)=>{
    for(let i=0;i<10;i++){
      const x=i%5*256,y=Math.floor(i/5)*512
      c.fillStyle=['#2d3331','#2c4142','#55251d','#36434b','#c89353'][i%5];c.fillRect(x,y,256,512)
      const line=i%5===4?'#573626':'#d1a266'
      c.strokeStyle=line
      for(const k of [10,19]){
        c.lineWidth=k===10?5:2;c.strokeRect(x+k,y+k,256-2*k,512-2*k)
      }
      const chars=[...shops[i]]
      c.textBaseline='middle';c.textAlign='center'
      c.fillStyle=i%5===4?'#321f1a':'#ffd493'
      c.font='600 '+min(188,432/chars.length)+'px "Kaiti SC","STKaiti","Songti SC",serif'
      chars.forEach((a,k)=>c.fillText(a,x+128,y+256+(k-(chars.length-1)*.5)*min(210,438/chars.length)))
    }
  })
  // A small repeating strip of hand-fired tiles beneath the raised tile rolls.
  const glaze=texture(512,512,(c,w,h)=>{
    let s=7
    for(let j=0;j<12;j++){
      const x=w*j/12
      for(let k=0;k<14;k++){
        const y=k*h/14
        const grad=c.createLinearGradient(x,y,x+42.7,y)
        const change=((s=s*16807%2147483647)%47)-23
        for(const [p,v] of [[0,148],[.11,184],[.46,220],[.77,231],[.88,168],[.95,239],[1,201]]){
          const t=min(255,v+change)
          grad.addColorStop(p,'rgb('+t+','+t+','+t+')')
        }
        c.fillStyle=grad;c.fillRect(x,y,w/12+1,h/14+1)
        c.fillStyle='#17283466';c.fillRect(x,y,w/12,3)
      }
    }
  })
  glaze.wrapS=glaze.wrapT=T.RepeatWrapping
  const main=bucket(),roofs=bucket(glaze),shop=bucket(letters,0xffb253,night?.051:.009)
  const paper=bucket(lattice,0xff8625,night?.36:.068),lamp=bucket(null,0xff6d18,night?1.21:.47)
  const roofDyes=[0x536c64,0x506167,0x684d35,0x3f5354,0x324547,0x547372]
  const colors=new Map()
  let b=main
  function vert([x,y,z],c,k=1,u=0,v=0){
    if(!colors.has(c))colors.set(c,new T.Color(c).toArray())
    const rgb=colors.get(c),id=b.p.length/3
    b.p.push(side*(front-z),y+1.15,zc+side*x)
    b.c.push(rgb[0]*k,rgb[1]*k,rgb[2]*k)
    if(b===main)b.uv.push(x*.753+z*.391,y*.448+z*.493)
    else b.uv.push(u,v)
    return id
  }
  function face(a,d,e,f){b.i.push(a,d,e,a,e,f)}
  function quad(a,d,e,f,c,v=1){face(vert(a,c,v,0,0),vert(d,c,v,1,0),vert(e,c,v,1,1),vert(f,c,v,0,1))}
  function panel(x,y,z,w,h,c,v=1){
    const l=x-w*.5,r=x+w*.5
    quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],c,v)
  }
  function box(x,y,z,w,h,d,c,v=1){
    const a=x-w/2,f=a+w,j=z-d/2,k=j+d,m=y+h
    const p=[a,y,j],q=[f,y,j],r=[f,y,k],s=[a,y,k],t=[a,m,j],u=[f,m,j],l=[f,m,k],o=[a,m,k]
    quad(s,r,l,o,c,v);quad(q,p,t,u,c,v*.91)
    quad(r,q,u,l,c,v);quad(p,s,o,t,c,v)
    quad(t,o,l,u,c,v);quad(p,q,r,s,c,v*.67)
  }
  // Rods and square timbers use a fixed profile with local orthogonal axes.
  function beam(p,q,w,h,c,v=1){
    let dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],l=Math.hypot(dx,dy,dz)||1
    dx/=l;dy/=l;dz/=l
    const r=Math.hypot(dx,dz),u=r?dz/r:1,m=r?-dx/r:0
    function section(a,s,t){
      return [a[0]+s*u*w*.5-dy*m*t*h*.5,a[1]+t*h*.5*r,a[2]+s*m*w*.5+dy*u*t*h*.5]
    }
    const a=section(p,-1,-1),d=section(p,1,-1),e=section(p,1,1),f=section(p,-1,1)
    const g=section(q,-1,-1),h1=section(q,1,-1),i=section(q,1,1),j=section(q,-1,1)
    quad(a,d,h1,g,c,v*.59);quad(d,e,i,h1,c,v);quad(e,f,j,i,c,v);quad(f,a,g,j,c,v)
    quad(a,d,e,f,c,v);quad(g,h1,i,j,c,v)
  }
  function turned(x,y,z,rows,c,n=8){
    let prev
    for(const [dy,r,v=1] of rows){
      const row=[]
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        row.push(vert([x+r*sin(a),y+dy,z+r*cos(a)],c,v))
      }
      if(prev)for(let j=0;j<n;j++){const k=(j+1)%n;face(prev[j],prev[k],row[k],row[j])}
      prev=row
    }
  }
  function lantern(x,y,z,r,hook,bright=true){
    const h=r*1.45
    box(x,y+h,z,.021,max(.094,hook-y-h),.021,oak)
    b=lamp
    turned(x,y,z,[[-h,.51*r,.28],[-h*.72,r*.88,.58],[0,r,1.12],[h*.72,r*.88,.6],[h,r*.51,.3]],0xffc354,tier===2?12:8)
    b=main
    for(const a of [-1,1])box(x,y+h*a-.043,z,1.19*r,.082,r*1.19,tar)
    if(tier){
      turned(x,y-h-.043,z,[[-.194,.036],[-.069,.013],[0,.024]],red,6)
      for(let i=0;i<6;i++){
        const a=TAU*i/6
        const pos=(v,k)=>[x+sin(a)*r*k,y+h*v,z+cos(a)*r*k]
        beam(pos(-.81,.85),pos(0,1.017),.009,.009,oak)
        beam(pos(0,1.017),pos(.81,.85),.009,.009,oak)
      }
    }
    if(bright)ctx.glow(...place(x,y,z),r*8.6,0xffa14c,night?.34:.185)
  }
  // A Song hip roof. Four independent sweeps meet at lifted corners. The
  // deeper eaves have exposed rafters and doubled, curved hip ridges.
  function roof(y,w,d,pitch,depth,cap=false){
    const dye=outer?roofDyes[Math.floor(abs(zc*1.31+side*3.62+front))%roofDyes.length]:tile
    const half=w*.5,back=-depth*.5,hip=min(half*.69,d*.42)
    const turns=tier===2?16:tier===1?10:6,rows=tier===2?6:4
    const slope=(u,t)=>y+pitch*(1-u)**1.73+min(.72,pitch*.397)*u*u*abs(t)**3.35
    function point(u,t,f){
      return [t*(half-hip*(1-u)),slope(u,t),back+f*d*u*.5]
    }
    const up=(a,j)=>[a[0],a[1]+j,a[2]]
    function sweep(fn,cols,size){
      b=roofs
      let past
      for(let j=0;j<=rows;j++){
        const row=[],u=j/rows
        for(let i=0;i<=cols;i++){
          const t=2*i/cols-1
          row.push(vert(fn(u,t),dye,.92+.25*u,i/cols*size/2.3,u*d/4.8))
        }
        if(past)for(let i=0;i<cols;i++)face(past[i],past[i+1],row[i+1],row[i])
        past=row
      }
      b=main
      for(let i=0;i<cols;i++){
        const a=fn(1,2*i/cols-1),z=fn(1,2*(i+1)/cols-1)
        quad(a,z,up(z,-.177),up(a,-.177),ink)
        if(tier){
          const l=up(a,-.16),r=up(z,-.16)
          beam(l,r,.131,.068,red)
          if(tier===2)beam(up(a,-.036),up(z,-.036),.074,.032,ridge)
        }
      }
    }
    for(const s of [-1,1]){
      sweep((u,t)=>point(u,t,s),turns,w)
      sweep((u,t)=>[s*(half-hip*(1-u)),slope(u,t),back+t*u*d/2],turns/2,d)
      for(const sign of [-1,1]){
        const at=u=>point(u,s,sign)
        for(let j=0;j<rows;j++){
          const a=at(j/rows),z=at((j+1)/rows)
          beam(up(a,.022),up(z,.022),.158,.136,ridge)
          if(tier===2)beam(up(a,.102),up(z,.102),.075,.034,teal)
        }
        const f=at(1),q=[f[0]+s*.176,f[1]+.24,f[2]+sign*.129]
        beam(f,q,.166,.126,ridge)
        if(tier){
          beam(q,[q[0]-.025*s,q[1]+.15,q[2]],.092,.081,ridge)
          beam(up(at(.757),-.25),up(f,-.215),.155,.14,oak)
        }
      }
    }
    box(0,y+pitch-.024,back,w-2*hip+.531,.175,.204,ridge)
    box(0,y+pitch+.123,back,w-2*hip+.68,.075,.239,teal)
    for(const s of [-1,1]){
      const p=(half-hip+.278)*s
      beam([p,y+pitch+.108,back],[p+s*.165,y+pitch+.377,back],.17,.128,ridge)
      if(tier)beam([p+s*.165,y+pitch+.377,back],[p+s*.127,y+pitch+.48,back],.097,.09,teal)
    }
    if(cap)turned(0,y+pitch,back,[[.06,.277],[.29,.237],[.41,.116],[.55,.142],[1.09,0]],gold)
    if(tier===2){
      const n=Math.floor(w/.228)
      for(let j=0;j<n;j++){
        const t=(2*j+1)/n-1
        const a=point(.602,t,1),f=point(1,t,1)
        beam(up(a,-.207),up(f,-.219),.071,.091,oak)
        const edge=[f[0],f[1]-.084,f[2]+.009]
        const poly=[]
        for(let k=0;k<7;k++)poly.push(vert([edge[0]+.068*sin(k*TAU/7),edge[1]+.068*cos(k*TAU/7),edge[2]],ridge))
        for(let k=1;k<6;k++)b.i.push(poly[0],poly[k],poly[k+1])
      }
    }
  }
  function sign(x,z,y,id){
    const w=.61,h=1.18
    box(x,y,z,w+.08,h+.078,.091,wood)
    b=shop
    const u=(id%5)*.2,v=1-Math.floor(id/5)*.5
    for(const dir of [-1,1]){
      const p=(a,t)=>vert([x+a*w*.5*dir,y+h*t,z+dir*.049],0xffffff,1,u+(a+1)*.098+.002,v-.496+t*.492)
      face(p(-1,0),p(1,0),p(1,1),p(-1,1))
    }
    b=main
  }
  function shopfront(y,w,h,d,bays,kind){
    const darkWall=pick([0x422c26,0x332421,0x322423,0x473730])
    const bay=w/bays
    box(0,y,-d*.5-.31,w-.07,h,d-.62,kind===0?darkWall:pick([0xac8764,0x997659,0xae946e]))
    box(0,y+h-.218,-d*.5+.07,w+.241,.242,d+.435,wood)
    box(0,y+h-.116,-d*.5+.104,w+.345,.067,d+.548,red)
    for(let i=0;i<bays;i++){
      const x=(i+.5)*bay-w/2
      const open=!kind&&(i===Math.floor(bays*.5)||tier===2&&i===0)
      if(open){
        panel(x,y+.042,-.609,bay-.04,h-.229,ink,.316)
        if(tier){
          for(let n=0;n<4;n++){
            box(x,y+.58+.482*n,-.391,bay-.22,.047,.335,oak)
            for(let j=0;j<5;j++){
              const u=x+(.5+j-2.5)*(bay-.44)/5
              const bottom=y+.601+.482*n,height=rand(.171,.334),tint=pick([teal,oak,red,clay,honey])
              if(tier===2&&(j+n)%3===0){
                turned(u,bottom,-.36,[[0,.086],[height*.5,.124],[height*.78,.103],[height*.89,.058],[height,.065],[height,0]],tint,6)
              }else{
                box(u,bottom,-.359,.235,height,.216,tint)
                if(tier===2){
                  panel(u,bottom,-.244,.019,height,cream)
                  panel(u,bottom+height*.59,-.243,.236,.015,gold)
                }
              }
            }
          }
        }
      }else{
        panel(x,y+.058,-.571,bay-.052,h-.265,wood)
        b=paper
        panel(x,y+.804,-.546,bay-.232,h-1.16,night?pick([0xffc989,0xf0b86d,0xffab69]):pick([0xdcba87,0xb78958,0x926846]),night?1.72:.82)
        b=main
        box(x,y+.68,-.514,bay-.115,.129,.165,oak)
        if(tier){
          for(let k=-1;k<=1;k++){
            const xx=x+bay*.286*k
            box(xx,y+.159,-.515,bay*.243,.447,.032,grainTone)
            box(xx,y+.793,-.492,.052,h-1.082,.085,oak)
          }
        }
      }
    }
    for(let i=0;i<=bays;i++){
      const x=i*bay-w/2
      if(tier){
        turned(x,y,0,[[0,.153],[.239,.153],[.278,.118],[h-.217,.116],[h-.19,.145]],kind===0?wood:red,8)
        box(x,y,-.026,.327,.194,.334,kind?wood:clay)
        box(x,y+h-.459,0,.348,.148,.341,red)
        box(x,y+h-.302,.108,.514,.148,.625,oak)
        if(tier===2){
          box(x,y+h-.217,.211,.697,.063,.702,teal)
          box(x,y+h-.183,.291,.48,.03,.517,gold)
          beam([x,y+h-.721,.066],[x,y+h-.206,.679],.118,.11,oak)
          for(const a of [-1,1])beam([x,y+h-.75,.02],[x+a*.441,y+h-.308,.045],.106,.091,oak)
        }
      }else box(x,y,0,.203,h,.214,wood)
    }
    if(kind){
      box(0,y-.137,.049,w+.396,.156,1.58,oak)
      box(0,y+.746,.756,w+.167,.085,.103,red)
      box(0,y+.126,.756,w+.166,.11,.093,wood)
      const count= Math.round(w/(tier?.358:.739))
      for(let j=0;j<=count;j++){
        const x=w*(j/count-.5)
        box(x,y+.14,.759,.057,.632,.056,oak)
        if(tier===2)box(x,y+.399,.75,.244,.058,.043,oak)
      }
    }
  }
  const grainTone=0x71482f
  // Frame a plaster wall with structural posts, projecting sills and recessed
  // screens. The internal return streets and cross-river views see these ends.
  function returnWall(x,z,len,y,h,dir,level,shade=1){
    const a=abs(dir)===1?dir:0,b=dir===0?1:dir===2?-1:0
    const at=(u,f)=>[x+a*f+b*u,z+b*f+a*u]
    function member(u,v,f,w,height,d,c,light=1){
      if(level===0||level===1&&w<.21){
        const [xl,zl]=at(u-w*.5,f+.008),[xr,zr]=at(u+w*.5,f+.008)
        quad([xl,y+v,zl],[xr,y+v,zr],[xr,y+v+height,zr],[xl,y+v+height,zl],c,light)
        return
      }
      const [px,pz]=at(u,f)
      box(px,y+v,pz,b?w:d,height,b?d:w,c,light)
    }
    const n=min(5,max(2,Math.round(len/2.15))),pitch=len/n
    member(0,.05,.027,len+.165,.185,.134,tar)
    member(0,h-.174,.041,len+.187,.159,.188,wood)
    member(0,h-.307,.065,len+.15,.133,.132,red)
    if(level)member(0,h-.331,.092,len,.031,.126,bronze)
    member(0,.698,.063,len+.058,.11,.18,oak)
    for(let j=0;j<=n;j++){
      const u=j*pitch-len*.5
      member(u,0,.041,.153,h,.158,wood)
      if(level){
        member(u,h-.451,.092,.293,.16,.254,red)
        member(u,h-.391,.178,.424,.11,.269,teal)
      }
      if(j===n)break
      const mid=u+pitch*.5,span=pitch-.368,bottom=.881,top=h-.596
      const sa=at(mid-span*.5,.021),sb=at(mid+span*.5,.021)
      const edge=(a,e)=>[a[0],y+e,a[1]]
      screen(edge(sa,bottom),edge(sb,bottom),edge(sb,top),edge(sa,top),
        (j%3===1?0xcd9860:0xb47f4c),shade*(night?1.36:.8))
      if(level){
        member(mid,h-.604,.055,span+.14,.092,.114,wood)
        member(mid,bottom,.047,.051,top-bottom,.092,wood)
        member(mid,.837,.072,span+.137,.087,.122,wood)
        if(level>1){
          member(mid,.263,.024,pitch-.221,.343,.062,oak)
          for(const q of [-1,1])member(mid+q*span*.5,.8,.071,.058,top-.726,.101,wood)
        }
      }
    }
    if(level>1){
      member(0,h-.53,.195,len+.298,.097,.52,teal)
      member(0,h-.589,.396,len+.292,.073,.152,red)
      member(0,h-.489,.209,len+.346,.036,.531,ridge)
      for(let j=0;j<2*n;j++)member((j-n+.5)*pitch*.5,h-.654,.221,.072,.098,.439,oak)
    }
  }
  function screen(a,d,e,f,c,k){
    b=paper;quad(a,d,e,f,c,k);b=main
  }
  const bronze=0xa17344
  yield 'tiles'
  const wear=texture(384,384,(c,w,h)=>{
    let n=149
    const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
    const raw=c.createImageData(w,h)
    for(let j=0;j<h;j++){
      const wave=.021*sin(j*.1)+.04*cos(j*.22)
      for(let i=0;i<w;i++){
        const k=(j*w+i)*4,t=i/w*TAU+wave
        const col=216+11*sin(t*21)+6*sin(t*39)+9*cos(t*5)+5*cos(t*17+j*.04)+(random()-.5)*49
        raw.data[k]=raw.data[k+1]=raw.data[k+2]=min(255,col)
        raw.data[k+3]=255
      }
    }
    c.putImageData(raw,0,0)
    for(let j=0;j<380;j++){
      c.fillStyle=random()>.58?'#fcf2d744':'#43291a38'
      c.fillRect(w*random(),h*random(),1.6*random(),random()*81)
    }
  })
  wear.wrapS=wear.wrapT=T.RepeatWrapping
  main.mat.map=wear;main.mat.color.setScalar(1.17)
  const occlusion=texture(96,96,(c,w,h)=>{
    const r=c.createRadialGradient(48,48,0,48,48,47)
    r.addColorStop(0,'#371c10f5');r.addColorStop(.52,'#28120bb9');r.addColorStop(1,'#28140f00')
    c.fillStyle=r;c.fillRect(0,0,w,h)
  })
  const contact=bucket(occlusion)
  contact.mat.transparent=true;contact.mat.opacity=.58;contact.mat.depthWrite=false
  function darken(x,y,z,w,d){
    b=contact
    quad([x-.5*w,y,z-.5*d],[x+.5*w,y,z-.5*d],[x+.5*w,y,z+.5*d],[x-.5*w,y,z+.5*d],0xffffff)
    b=main
  }
  function jar(x,y,z,r,c,covered=true){
    darken(x,y+.009,z,r*3.65,r*3.65)
    turned(x,y,z,[[0,.64*r,.57],[r*.38,r*.9,.85],[r*1.28,r],[r*1.59,r*.81],
      [r*1.73,r*.45],[r*1.91,r*.46],[2*r,r*.49],[2*r,0,.48]],c,9)
    if(covered){
      turned(x,y,z,[[1.857*r,.647*r],[2*r,.52*r],[2.023*r,0]],red,8)
      quad([x,y+.69*r,z+r],[x+.416*r,y+r,z+r],[x,y+1.418*r,z+r],[x-.416*r,y+r,z+r],0xae4530)
    }
  }
  function basket(x,y,z,r,id){
    darken(x,y+.005,z,2.57*r,2.57*r)
    turned(x,y,z,[[0,r*.84,.52],[r*.44,r],[r*.48,r,1.22],[r*.63,r*1.04,.91],[r*.72,r*1.082],[r*.742,0,.51]],honey,11)
    for(let j=0;j<11;j++){
      const a=j*2.4,f=r*Math.sqrt(j/14),t=r*(.813-.123*j/10),l=r*.242
      turned(x+f*sin(a),y+t,z+f*cos(a),[[-l*.7,l*.58,.55],[0,l],[l*.72,l*.66],[l,0]],id===0?0xe09237:id===1?0xd9cead:0x908f47,6)
    }
  }
  const shades=[0x9f5134,0x53656a,0x36575a,0xac7d48,0x8b5537,0x697366]
  // Overhead shop banners face the oncoming pedestrian, not the canal.
  // Fold the fabric in depth and give the free ends a slow, shared gust.
  yield 'plaster'
  const flagCloth=texture(512,1024,(c,w,h)=>{
    const marks=['酒','茶','綢','食']
    marks.forEach((letter,i)=>{
      const x=(i%2)*256,y=(i>>1)*512
      const light=i===1||i===3
      c.fillStyle=light?'#e6cc8f':i===2?'#2e5260':'#983d28';c.fillRect(x,y,256,512)
      c.strokeStyle=c.fillStyle=light?'#582d1c':'#f6dba1'
      c.lineWidth=4;c.strokeRect(x+13,y+15,230,482)
      c.beginPath();c.arc(x+128,y+249,105,0,TAU);c.stroke()
      c.textAlign='center';c.textBaseline='middle'
      c.font='700 152px "STKaiti","Kaiti SC","Songti SC",serif'
      c.fillText(letter,x+128,y+254)
      for(const s of [-1,1])for(let j=-2;j<=2;j++){
        const a=x+128+j*28,t=y+249+s*171
        c.beginPath();c.moveTo(a-9,t);c.lineTo(a,t-9);c.lineTo(a+9,t);c.lineTo(a,t+9);c.closePath();c.fill()
      }
    })
  })
  const flags=bucket(flagCloth)
  function banner(x,id){
    const z=front-12.87,k=[0,1,0,2,0,3,1,3,3,1][id]
    box(x,3.49,z*.5+.24,.083,.092,z+1.12,oak)
    beam([x,2.574,.212],[x,3.52,z-.13],.063,.055,wood)
    box(x,3.464,z+.75,.118,.151,.081,gold)
    b=flags
    // A single sheet of cloth, printed on both sides. The two windings
    // use opposite atlas directions; neither side reads as a mirror image.
    for(const dir of [-1,1]){
      let prev
      for(let j=0;j<=9;j++){
        const f=j/9,row=[]
        for(let i=0;i<=4;i++){
          const u=i*.25,ang=PI*(u*2+f*.62)
          row.push(vert([x+f*.16+.072*sin(ang),3.511-1.513*f+.04*sin(ang)*f,z+.612-u*.803],
            0xffffff,1+.19*sin(ang),.5*(k%2)+.009+.482*(dir<0?1-u:u),1-.5*(k>>1)-.009-.482*f))
        }
        if(prev)for(let i=0;i<4;i++){
          if(dir<0)face(prev[i],prev[i+1],row[i+1],row[i])
          else face(prev[i],row[i],row[i+1],prev[i+1])
        }
        prev=row
      }
    }
    b=main
  }
  function market(x,d,w,id){
    const f=d-.28,h=2.42+rand(-.07,.069),c=shades[id%shades.length]
    // Grounded stall and a scooped, tensioned canvas with irregular scallops.
    solid(x,f-.21,w,.91)
    darken(x,.019,f-.211,w*1.33,1.71)
    for(const s of [-1,1]){
      const a=x+s*(w/2-.067)
      box(a,.005,f,.063,h+.064,.072,wood)
      beam([a,h-.012,f],[a,h+.525,-.123],.058,.072,oak)
      beam([a,h-.431,f],[a,h-.024,f-.426],.058,.072,oak)
    }
    box(x,h-.063,f,w+.242,.071,.091,wood)
    const width=w+.22
    function pt(u,v){
      return [x+width*(u-.5),h+.571*(1-v)-.167*sin(v*PI)-.057*sin(u*PI)+.021*sin(u*PI*14),-.117+v*(f+.326)]
    }
    for(let j=0;j<14;j++){
      const u=j/14,a=(j+1)/14,k=.926+.064*(j%2)
      for(let l=0;l<4;l++)quad(pt(u,l/4),pt(a,l/4),pt(a,(l+1)/4),pt(u,(l+1)/4),c,k)
      const p=pt(u,1),q=pt(a,1)
      function shift(p,dy){return [p[0],p[1]-dy,p[2]+.011*dy]}
      const size=rand(.226,.294)
      quad(p,q,shift(q,size*.72),shift(p,size*.72),c,.854)
      quad(shift(p,size*.72),shift(q,size*.72),shift(q,size*.79),shift(p,size*.79),cream,.92)
      quad(shift(p,size*.79),shift(q,size*.79),shift(q,size),shift(p,size),c,.71)
    }
    box(x,.681,f-.211,w-.075,.109,.841,oak)
    box(x,.562,f-.206,w-.305,.098,.621,grainTone)
    for(const s of [-1,1]){
      for(const k of [-.485,.056])box(x+s*(w/2-.25),.021,f+k,.104,.64,.091,wood)
      box(x,.172,f-.192,w-.46,.039,.481,oak)
    }
    if([0,2,4,9].includes(id)){
      for(let j=0;j<4;j++)jar(x+(j-1.5)*.52,.79,f-.243,.213,pick([wood,tar,0x463b34,0x4a5752]))
      jar(x-.238,.214,f-.117,.165,tar)
      jar(x+.19,.214,f-.117,.165,tar)
    }else if([1,5,7,8].includes(id)){
      for(let j=0;j<3;j++)basket(x+(j-1)*.711,.79,f-.221,.31,j)
    }else{
      for(let j=0;j<4;j++){
        const xx=x-.87+j*.571,color=pick([teal,red,cream,0x4b526a])
        for(let k=0;k<3;k++)box(xx,.79+.067*k,f-.162,.5,.062,.58,pick(shades))
        const end=.497+.1*sin(j*24),z=f+.232
        quad([xx-.21,.992,z-.73],[xx+.21,.992,z-.73],[xx+.21,.992,z],[xx-.21,.992,z],color)
        panel(xx,end,z+.009,.426,.992-end,color)
        panel(xx,end+.038,z+.012,.427,.02,gold)
      }
    }
  }
  function block(z,w,d,stories,offset,id,level){
    front=offset;zc=z;tier=level
    solid(0,-d*.5+.24,w+.28,d+.61)
    box(0,0,-d*.5+.211,w+.186,.212,d+.409,shadow)
    box(0,.193,-d*.5+.29,w+.273,.084,d+.582,clay)
    let y=.269,bays=w>10?4:3
    for(let k=0;k<stories;k++){
      const h=k===0?3.49:3.094
      shopfront(y,w,h,d,bays,k)
      for(const s of [-1,1])returnWall(s*(w-.07)/2,-d*.5-.31,d-.62,y,h,s,tier,k?.93:.61)
      if(outer)returnWall(0,-d,w-.07,y,h,2,0,k?.48:.36)
      if(k===0&&tier)darken(0,.016,.365,w*1.323,1.832)
      if(k===0){
        if(tier>0){
          const d=front-13.148
          if(tier===2||id===1)banner(w*.481,id)
          market(-w*.226,d,min(w*.435,3.961),id)
          sign(.108*w,1.042,y+h-1.531,id)
          box(.108*w,y+h-.247,.597,.11,.133,1.313,oak)
          if(tier===2){
            const a=w*.353
            for(let j=0;j<3;j++)jar(a+(j-1)*.595,.277,.062,.267,pick([tar,wood,teal]))
          }
        }
        const arms=tier?[.26,.447]:[.29]
        for(const u of arms)lantern(w*u,2.621,.845,tier?.224:.21,3.506,level>0)
      }else if(tier&&k===1){
        for(const s of [-1,1])lantern(s*w*.329,y+h-.821,.899,.192,y+h,false)
      }
      y+=h
      if(k+1<stories){
        const n=tier?12:6
        for(let j=0;j<n;j++){
          const a=j/n,t=(j+1)/n
          const p=(a,u)=>[(a-.5)*(w+.476),y+.472*(1-u)**1.52-.127+.26*abs(2*a-1)**4*u,u*1.5-.13]
          b=roofs
          for(let l=0;l<3;l++)quad(p(a,l/3),p(t,l/3),p(t,(l+1)/3),p(a,(l+1)/3),tile)
          b=main
          beam(p(a,1),p(t,1),.098,.166,wood)
        }
        y+=.455
      }
    }
    roof(y+.065,w+.827,d+2.832,1.28+w*.064,d)
  }
  // A deliberately varied skyline beyond the first row, with a taller
  // open-sided belvedere where the two alleys meet the bridge.
  function tower(z,depth,levels,w){
    tier=1;zc=z;front=depth
    solid(0,-w*.5,w,w)
    let y=.02
    for(let k=0;k<levels;k++){
      const width=w-k*.642,h=k?2.75:4.341
      box(0,y,-w*.5,width-.408,h,width-.356,k?oak:wood)
      for(let j=-1;j<=1;j++){
        b=paper
        panel(j*width*.282,y+.45,-w*.5+width*.5-.151,width*.24,h-.882,0xffc07a,night?1.31:.74)
        b=main
      }
      for(const u of [-1,1])returnWall(u*(width-.408)*.5,-w*.5,width-.356,y,h,u,1,.96)
      if(outer)returnWall(0,-w*.5-width*.5+.178,width-.408,y,h,2,0,.61)
      for(const s of [-1,1])for(const f of [-1,1]){
        box(s*(width-.246)*.5,y,-w*.5+f*(width-.181)*.5,.238,h,.226,red)
      }
      box(0,y+h-.182,-w*.5,width+.939,.16,width+.938,red)
      y+=h
      roof(y,width+2.554,width+2.554,1.568,w,k===levels-1)
      y+=.281
    }
  }
  for(side of [-1,1]){
    for(const direction of [-1,1]){
      let edge=3.895,j=0
      const limit=outer?(direction>0?side>0?52:48:62):direction>0?76:88
      while(edge<limit){
        // The streets through the gate and the temple meet this quay.
        const passage=outer&&direction>0&&(side<0?j===2:j>0)
        const w=rand(8.35,11.28),z=direction*(edge+w*.5)+(passage?side<0?3.7:3.29:0)
        const level=abs(z)<24||side===1&&z>0&&z<34?2:abs(z)<47?1:0
        const id=side>0&&direction>0?[2,4,5,1][j%4]:(j*7+(side>0?2:5)+(direction>0?0:3))%10
        const floors=(j===0&&side<0&&direction<0)?3:(j===1||rng()<.356)?1:2
        yield 'block'
        block(z,w,rand(5.6,7.51),floors,rand(14.667,15.138),id,level)
        edge+=w+rand(1.143,1.67)+(outer&&j===2?side>0?2.91:5.17:0);j++
      }
    }
    for(let j=0;j<14;j++){
      const z=-83+12.1*j+(outer&&side>0&&j===5?1.41:0)
      if(outer&&(z< -66||z>57||side>0&&j===10||side<0&&j===4))continue
      if(abs(z)<5.88||side<0&&abs(z+9.3)<8||side>0&&abs(z+31)<7||side<0&&abs(z-37)<7)continue
      zc=z;front=rand(24,28);tier=0
      const h=outer?rand(3.69,8.26):rand(5.35,11.84)
      if(outer&&((side>0&&j===8)||(side<0&&(j===9||j===11))))continue
      if(outer)solid(0,-4,10.45,8)
      box(0,0,-4,10.45,h,8,0x846451)
      const r=Math.round(h/3.51)
      for(let k=0;k<r;k++){
        if(abs(z)<36||k===r-1){
          if(outer)returnWall(0,-8,10.45,k*h/r,h/r,2,0,.52)
          returnWall(0,0,10.45,k*h/r,h/r,0,0,.75)
          for(const u of [-1,1])returnWall(u*5.225,-4,8,k*h/r,h/r,u,0,.67)
        }
      }
      roof(h,11.641,9.674,2.39,8)
    }
  }
  yield 'roof'
  side=-1;tower(-9.3,23.46,5,7.708)
  side=1;tower(-31,23.84,outer?3:4,8.37)
  side=-1;tower(37,23.9,outer?2:4,7.674)
  // Frame the view down each cross street. A small open gateway stands in
  // front of the inn court, leaving the full axis of the bridge clear.
  function crossStreet(){
    zc=0;front=22.48;tier=1
    const h=side<0?4.72:4.38
    for(let j=0;j<32;j++){
      const t=6.01-j*.546
      let l=-3.89
      for(let k=0;k<5;k++){
        const r=k===4?3.89:(k-1.5)*1.556+rand(-.469,.469)
        const shade=rand(.7,1.06)
        const p=(x,z)=>vert([x,-.018,z],0xbba181,shade)
        const a=[p(l,t),p(r-.032,t),p(r-.032,t-.515),p(l,t-.515)]
        // The alley uses uneven stone paving. Sample the fine grain across
        // each block instead of the long vertical streaks on the posts.
        for(const i of a){
          main.uv[i*2]=main.p[i*3]*.021
          main.uv[i*2+1]=main.p[i*3+2]*.544
        }
        face(...a)
        l=r
      }
    }
    for(const s of [-1,1]){
      const x=s*3.17
      darken(x,.005,0,2.31,1.8)
      solid(x,0,.67,.94)
      turned(x,-.042,0,[[0,.394],[.24,.394],[.34,.296],[.58,.269]],clay)
      turned(x,.41,0,[[0,.249],[.162,.218],[h-.61,.179],[h-.4,.225]],red,10)
      for(const y of [.62,h-.91,h-.42])turned(x,y,0,[[0,.231],[.074,.231]],gold)
      box(x,h-.587,0,.661,.29,.729,teal)
      box(x,h-.394,0,.825,.263,1.246,red)
      for(const d of [-1,1]){
        beam([x,h-1.538,d*.06],[x-s*.956,h-.591,d*.06],.126,.16,oak)
        beam([x,h-.992,d*.083],[x,h-.208,d*.793],.173,.16,red)
      }
      lantern(x*.68,h-1.352,.414,.294,h-.533)
      box(x*.68,h-.621,.353,.087,.089,.764,oak)
    }
    box(0,h-.71,0,6.75,.239,.379,wood)
    box(0,h-.623,0,6.983,.06,.423,gold)
    box(0,h-.49,0,6.836,.263,.278,teal)
    box(0,h-.275,0,7.278,.131,.624,red)
    for(let j=-8;j<=8;j++){
      const x=j*.35
      panel(x,h-.415,.143,.188,.091,bronze)
      box(x,h-.169,0,.125,.164,1.371,oak)
    }
    roof(h,7.53,2.76,1.093,0)
    tier=0;front=33.14;zc=side*.422
    if(outer)solid(0,-3.08,9.42,6.16)
    box(0,-.045,-3.08,9.42,7.544,6.16,0x967351)
    for(let j=0;j<2;j++){
      if(outer)returnWall(0,-6.16,9.42,j*3.75,3.75,2,1,j?.51:.46)
      returnWall(0,0,9.42,j*3.75,3.75,0,0,j?.59:.823)
      for(const u of [-1,1])returnWall(u*4.71,-3.08,6.16,j*3.75,3.75,u,0,.67)
      box(0,j*3.75+3.57,.317,9.93,.212,1.02,wood)
    }
    for(const s of [-1,1])lantern(3.67*s,2.71,.497,.326,3.67,false)
    panel(0,.017,.157,2.016,3.112,ink)
    box(0,3.09,.291,2.536,.164,.416,red)
    for(const s of [-1,1]){
      box(s*1.016,.016,.232,.153,3.086,.199,wood)
      panel(s*.487,.184,.169,.894,2.836,red)
      for(let j=0;j<3;j++){
        panel(s*.487,.288+j*.946,.182,.787,.723,oak)
        panel(s*.487,.352+j*.946,.187,.689,.614,wood)
      }
      panel(s*.169,1.392,.194,.107,.163,gold)
      jar(s*1.897,.008,.624,.315,teal,false)
      jar(s*2.665,.008,.49,.253,oak)
    }
    box(0,.002,.5,2.87,.164,1.114,clay)
    roof(7.5,10.872,8.465,2.015,6.16)
  }
  for(side of [-1,1])crossStreet()
  for(const bin of [main,roofs,shop,paper,lamp,contact,flags]){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(bin.p,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(bin.c,3))
    if(bin.mat.map)geom.setAttribute('uv',new T.Float32BufferAttribute(bin.uv,2))
    geom.setIndex(bin.i)
    g.add(new T.Mesh(geom,bin.mat))
    bin.p=bin.c=bin.i=bin.uv=null
  }
  yield 'walls'
  if(ctx.progressive)yield* ctx.bake(g)
  else ctx.bake(g)
  yield 'quays'
  // The continuous world keeps the full quay in memory even when it is
  // a few strokes in the distance. Preserve lighting and pack unit normals.
  if(outer)for(const mesh of g.children){
    if(mesh.material.map===glaze)mesh.name='汴河街市 · 瓦顶'
    const geom=mesh.geometry,a=geom.attributes
    const normal=a.normal.array,packed=new Int8Array(normal.length)
    for(let i=0;i<normal.length;i++)packed[i]=Math.round(normal[i]*127)
    geom.setAttribute('normal',new T.BufferAttribute(packed,3,true))
    if(normal.length>90000)yield 'normals'
    const colour=a.color.array
    let count=0
    while(count<colour.length&&colour[count]>=0&&colour[count]<=1)count++
    if(count===colour.length){
      const dense=new Uint8Array(count)
      for(let i=0;i<count;i++)dense[i]=Math.round(colour[i]*255)
      geom.setAttribute('color',new T.BufferAttribute(dense,3,true))
    }
  }
  const cloth=g.children.find(mesh=>mesh.material.map===flagCloth)
  if(!cloth)return
  cloth.material.side=T.FrontSide
  cloth.material.shadowSide=T.DoubleSide
  const coords=cloth.geometry.attributes.position
  coords.setUsage(T.DynamicDrawUsage)
  const rest=coords.array.slice()
  return {update(t){
    const breeze=.143*sin(.753*t)+.102*sin(t*1.228)
    for(let i=0;i<coords.count;i++){
      const k=i*3,f=(4.66-rest[k+1])/1.55
      const ang=2.651*t+rest[k]*4.1+rest[k+2]*.26-f*3
      coords.array[k+2]=rest[k+2]+f*(breeze+.077*sin(ang))
      coords.array[k+1]=rest[k+1]+.041*f*cos(ang)
    }
    coords.needsUpdate=true
  }}
}
