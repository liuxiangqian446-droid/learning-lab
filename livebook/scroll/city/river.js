// 汴水虹桥 · Dimensions in metres, hull faces -Z. An original model based
// on the painted subject; joinery, mast pivot and dimensions are interpretive.
window.buildRiver=function buildRiver(ctx){
  const steps=buildRiver.prepare(ctx)
  let state
  do{state=steps.next()}while(!state.done)
  return state.value
}
window.buildRiver.prepare=function* prepare(ctx){
  'use strict'
  const {T,scene,deck}=ctx
  const {PI,sin,cos,abs,max,min,sqrt,pow,atan2}=Math,TAU=2*PI
  const vec=(a,b,c)=>new T.Vector3(a,b,c),pair=[-1,1],mix=(a,b,k)=>a+k*(b-a)
  let seed=4217
  const rand=()=> (seed=seed*48271%2147483647)/2147483647
  const copper=0xb88347,iron=0x392c25,elm=0x93532b,soot=0x493226,cord=0xc69b61,gold=0xd5a24a,
    bark=0x603824,chestnut=0x754027,linen=0xecd8af,scarlet=0xb23a21,indigo=0x254951,
    pale=0xe6c79a,toffee=0xb87438,reed=0xbb884d,pitch=0x291f1d,silk=0xe5ac55
  // Saw marks, knots, sap streaks, and longitudinal grain. Calculate once
  // in timber space. UVs follow each spar and are locked to its moving frame.
  function* timber(){
    const n=512,d=new Uint8Array(n*n*4)
    let k=97319
    const r=()=> (k=k*48271%2147483647)/2147483647
    const fibres=Array.from({length:n},()=>r())
    const knots=[[119,121],[362,281],[89,411]]
    for(let x=0;x<n;x++){
      if(x&&x%48===0)yield 'timber'
      const u=TAU*x/n,sway=1.5*sin(u)+.65*cos(3*u)+.43*sin(7*u)
      const pulls=knots.map(([p,y])=>[y,1/(1+(x-p)**2/1608)])
      for(let y=0;y<n;y++){
        let v=y+sway+.81*sin(u+.082*y)+.21*sin(u*9+y*.028),ink=0
        for(const [a,b] of pulls){
          const dv=v-a,h=b/(1+dv*dv*.005)
          v+=dv*h*1.19
          if(h>.45)ink+=28*sin(h*26)+63*max(0,h-.67)*3
        }
        const t=v+16,f=t|0
        const rings=sin(v*1.65+sin(v*.37)+cos(.056*v))
        const pore=mix(fibres[f%512],fibres[(f+1)%512],t-f)
        const g=min(255,max(28,181+68*pore+17*rings+13*cos(v*.19)+31*(r()-.5)+6*sin(u*8)-ink))
        const j=4*(x+y*n)
        d[j]=g;d[j+1]=g*.985;d[j+2]=g*.953;d[j+3]=255
      }
    }
    const tex=new T.DataTexture(d,n,n)
    tex.wrapT=tex.wrapS=T.RepeatWrapping
    tex.generateMipmaps=true;tex.anisotropy=4;tex.magFilter=T.LinearFilter
    tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
    return tex
  }
  const material=new T.MeshLambertMaterial({map:yield* timber(),vertexColors:true,side:T.DoubleSide})
  const colours=new Map()
  // Keep a single indexed surface per moving part. Pigmentation, marginal
  // shadows, chamfers and rubbed edges are part of the meshes.
  function form(){
    const pos=[],colors=[],idx=[],uv=[]
    let grain=0,offset=0
    function pt(p,c,gain=1){
      let a=colours.get(c)
      if(!a){a=new T.Color(c);colours.set(c,a)}
      const [x,y,z]=p
      if(grain===1)uv.push(x*.34+offset,(y+z)*.845)
      else if(grain===2)uv.push(y*.41+offset,(x-z*.8)*1.24)
      else uv.push(z*.32+offset,(x+y)*.834)
      gain*=1.13
      pos.push(...p);colors.push(a.r*gain,a.g*gain,a.b*gain)
    }
    function panel(a,b,c,d,h,s=1){
      const o=pos.length/3
      if(Array.isArray(s)){pt(a,h,s[0]);pt(b,h,s[1]);pt(c,h,s[2]);pt(d,h,s[3])}
      else {pt(a,h,s);pt(b,h,s);pt(c,h,s);pt(d,h,s)}
      idx.push(o,o+1,o+2,o+2,o+3,o)
    }
    function surface(n,m,f){
      let i=pos.length/3
      for(let j=0;j<=n;j++)for(let k=0;k<=m;k++,i++){
        f(j/n,k/m,j,k)
        if(j<n&&k<m)idx.push(i,i+m+1,i+1,i+1,i+m+1,i+m+2)
      }
    }
    // A squared tapered beam, or a rounded spar when facets >= 5.
    function beam(a,b,w,d,c,facet=4,wEnd=w,dEnd=d,gain=1){
      const old=grain
      const dx=max(w,abs(b[0]-a[0])),dy=abs(b[1]-a[1]),dz=max(d,abs(b[2]-a[2]))
      grain=dy>max(dx,dz)?2:dx>dz?1:0
      offset=((pos.length*137)%971)/971
      const N=vec(...b).sub(vec(...a)).normalize()
      const U=(abs(N.y)>.995?vec(0,0,1):vec(0,1,0)).cross(N).normalize()
      const V=N.clone().cross(U)
      const points=(base,x,y)=>Array.from({length:facet},(_,i)=>{
         const q=TAU*(i+(facet===4?.5:0))/facet,k=facet===4?.70710678:.5
         return vec(...base).addScaledVector(U,x*k*cos(q)).addScaledVector(V,y*k*sin(q)).toArray()
      })
      const p=points(a,w,d),q=points(b,wEnd,dEnd)
      for(let j=0;j<facet;j++){
        const k=(j+1)%facet
        panel(p[j],p[k],q[k],q[j],c,gain*(j===0?1.075:j===facet/2?.65:.93))
      }
      const off=pos.length/3
      for(const v of p)pt(v,c,.73*gain)
      for(const v of q)pt(v,c,.85*gain)
      for(let j=1;j<facet-1;j++)idx.push(off,off+j+1,off+j, off+facet,off+facet+j,off+facet+j+1)
      grain=old
    }
    const board=(x,y,z,w,h,d,c,s=1)=>beam([x,y-h/2,z],[x,y+h/2,z],w,d,c,4,w,d,s)
    const rod=(a,b,r,c,r2=r,n=7)=>beam(a,b,2*r,2*r,c,n,2*r2,2*r2)
    function lathe(x,y,z,rows,c,n=12){
      surface(rows.length-1,n,(_,t,i)=>{
        const [h,r,g=1,w=r]=rows[i]
        pt([x+r*cos(TAU*t),y+h,z+w*sin(TAU*t)],c,g)
      })
    }
    function thread(points,r,c,n=5){
      let u,v
      surface(points.length-1,n,(s,t,j,k)=>{
        if(!k){
          const A=vec(...points[min(j+1,points.length-1)]).sub(vec(...points[max(j-1,0)])).normalize()
          if(!u)u=(abs(A.y)>.94?vec(0,0,1):vec(0,1,0)).cross(A)
          u.addScaledVector(A,-u.dot(A)).normalize()
          v=A.clone().cross(u)
        }
        pt(vec(...points[j]).addScaledVector(u,r*cos(TAU*t)).addScaledVector(v,-r*sin(TAU*t)).toArray(),c)
      })
    }
    function build(root,name){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(idx);geo.computeVertexNormals()
      const m=new T.Mesh(geo,material)
      m.castShadow=m.receiveShadow=true
      m.name=name;root.add(m);return m
    }
    return {pt,panel,surface,beam,board,rod,lathe,thread,build,grain:k=>grain=k}
  }
  function range(n,f){return Array.from({length:n},(_,i)=>f(i/(n-1),i))}
  function ropeCrown(B,x,y,z,r,count,gap){
    const p=range(12*count,t=>[x+r*cos(t*TAU*count),y+t*count*gap,z+r*sin(t*TAU*count)])
    B.thread(p,gap*.49,cord,5)
  }
  function load(B,x,y,z,w,h,d,c=reed){
    B.board(x,y+h/2,z,w,h,d,c)
    for(const sign of pair){
      B.board(x+w*sign*.28,y+h*.5,z,.033,h+.022,d+.022,soot)
      B.board(x,y+h*(.5+.38*sign),z,w+.016,.042,d+.017,copper)
      B.board(x,y+h/2,z+sign*d*.5,w-.04,.019,.024,bark)
      for(const k of pair){
        const a=x+w*.28*k,b=z+d*.512*sign
        B.board(a,y+h*.82,b,.077,.085,.022,iron)
        B.rod([a,y+h*.82,b],[a,y+h*.82,b+.021*sign],.019,copper,.017)
        B.board(x+.5*w*k,y+h*.67,z+sign*.26*d,.015,.091,.09,bark)
      }
      B.rod([x+.519*w*sign,y+h*.67,z-.24*d],[x+.519*w*sign,y+h*.67,z+.24*d],.026,bark)
    }
  }
  const winds=[]
  function pennant(parent,x,y,z,l,h,c,wave,tail=1){
    const B=form(),base=[]
    B.surface(12,4,(s,t)=>{
      base.push([s,t])
      B.pt([s,t,0],t===0||t===1||s<.15?gold:c,.95+.06*rand())
    })
    const m=B.build(parent,'风信')
    m.position.set(x,y,z);m.frustumCulled=false
    const a=m.geometry.getAttribute('position')
    function bend(t){
      for(let i=0;i<base.length;i++){
        const [u,v]=base[i],q=wave+7*u-4*t+v*.76,r=u*(1-tail*.58*abs(v-.5))
        a.setXYZ(i,-r*l*(.82+sin(q)*.055),-v*h-(1.08+.6*cos(q))*.11*u,r*l*.45+u*.107*sin(q))
      }
      a.needsUpdate=true
    }
    bend(0);m.geometry.computeVertexNormals()
    winds.push(bend)
  }
  function* crossing(){
    const B=form(),{pt,surface,beam,panel,rod,board,lathe,thread}=B
    // The transverse planks follow the crown. Each grain line follows a
    // split in a particular plank, with dark edges between the planks.
    const count=115, step=25/count
    for(let j=0;j<count;j++){
       const x=-12.5+j*step,X=x+step
       const gap=rand()*.004+.001,lo=x+gap,hi=X-gap
       const y=deck(lo)+.001,Y=deck(hi)+.001,d=2.424+rand()*.042
       const c=[0xa5774c,0x96653c,0xac784b,0x95613b,0xa77244,0xb5845a][Math.floor(rand()*6)],g=.8+.15*rand()
       surface(4,6,(u,v,i,k)=>{
          const shade=(i===0?.74:i===4?.67:1)*(k===0||k===6?.58:k===1||k===5?.89:1.04)
          pt([mix(lo,hi,u),mix(y,Y,u),d*(1-2*v)],c,shade*g)
       })
       panel([lo,y,-d],[lo,y,d],[lo,y-.13,d],[lo,y-.13,-d],bark)
       panel([hi,Y,d],[hi,Y,-d],[hi,Y-.13,-d],[hi,Y-.13,d],bark)
       panel([lo,y-.13,-d],[hi,Y-.13,-d],[hi,Y-.13,d],[lo,y-.13,d],bark)
       for(const s of pair){
         panel([lo,y,d*s],[hi,Y,d*s],[hi,Y-.13,d*s],[lo,y-.13,d*s],c,[.83,.84,.57,.59])
         if(j%2===0)rod([x+step*.43,deck(x+step*.43)-.006,1.86*s],[x+step*.43,deck(x+step*.43)+.006,1.86*s],.018,iron,.016,6)
       }
       for(let line=0;line<14;line++){
          const a=.06+.87*rand(),b=a+rand()*.03,z=rand()*4.5-2.25,k=min(2.3-z,rand()**2*1.38+.06)
          const h=mix(y,Y,a)+.003,H=mix(y,Y,b)+.003,px=mix(lo,hi,a),qx=mix(lo,hi,b)
          panel([px,h,z],[px-.002-rand()*.004,h,z+k*.25],[qx,H,z+k],[px+.002,h,z+k*.35],rand()<.42?0xb89062:0x6e422b,[.75,.8,.85,.89])
       }
    }
    yield 'planks'
    // Interlocking lengths from each bank support the shorter transverse
    // logs. Stagger joints so that the thrust line is legible from the boat.
    for(let k=-4;k<=4;k++){
      const z=k*.516,outer=abs(k)===4
      const knots=k%2===0?[-12.45,-8.8,-5.35,-1.78,1.78,5.35,8.8,12.45]:[-12.45,-10.65,-7.1,-3.56,0,3.56,7.1,10.65,12.45]
      for(let j=1;j<knots.length;j++){
        const x=knots[j-1],X=knots[j],u=deck(x)-.382,v=deck(X)-.382,m=(v-u)/(X-x)
        const st=(a)=>[x+a,u+a*m,z]
        beam(st(-.18),st(X-x+.18),.29,.34,k%3===0?bark:chestnut)
        if(outer)beam([x,u+.062,z*1.073],[X,v+.062,z*1.073],.019,.036,elm)
        const dy=a=>.34+.32*min(1,abs(a)/8)
        const p=[x-.22,u-dy(x)-.22*m,z+.1],q=[X+.22,v-dy(X)+.22*m,z-.1]
        rod(p,q,.145,k%3?elm:chestnut,.137,8)
      }
    }
    for(let i=-6;i<=6;i++){
      const x=i*1.78,y=deck(x)
      rod([x,y-.568,-2.67],[x,y-.568,2.67],.133,chestnut,.13,10)
      for(const s of pair){
        const z=s*2.655
        rod([x,y-.568,z],[x,y-.568,z+.03*s],.095,toffee,.095,10)
        rod([x,y-.568,z],[x,y-.568,z+.033*s],.044,chestnut)
        for(let k=0;k<3;k++)rod([x,y-.568,s*(2.3+k*.06)],[x,y-.568,s*(2.34+k*.06)],.153,reed,.153,10)
        // Angular pegs & keys at every other joint.
        if(i%2===0)beam([x-.14,y-.78,s*2.05],[x+.14,y-.18,s*2.41],.115,.132,toffee)
        if(abs(i)>=2)beam([x-.72,y-.75-.72*(-.0512*x),s*2.13],[x+.72,y-.22+.72*(-.0512*x),s*2.19],.16,.185,elm)
      }
    }
    yield 'logs'
    const light=form()
    for(const sign of pair){
      // Abutment, dry stone facing and descending shores.
      for(let j=0;j<4;j++)for(let k=-2;k<=2;k++){
        const x=(8.55+.055*j)*sign,y=.13+j*.283,z=k*1.08
        board(x,y,z,.56,.26,1.05,0x83735e,.75+rand()*.19)
      }
      for(const k of [-2,-1,0,1,2]){
        const st=[8.83*sign,.85,k*1.034],en=[6*sign,deck(6)-.72,k*1.034]
        rod(st,en,.21,soot,.164,8)
        rod([7.6*sign,1.22,k*1.034],[8.5*sign,deck(8.5)-.42,k*1.034],.133,bark,.12,7)
      }
      yield 'abutment'
      const z=2.275*sign
      // Raised railing, through-pegged posts, forged corner plates,
      // warm worn chamfer on the uppermost rail and staggered bindings.
      for(let j=-8;j<=8;j++){
        const x=j*1.528,y=deck(x),r=j%4===0?.099:.078
        beam([x,y-.29,z],[x,y+.884,z],2*r,2*r,chestnut)
        board(x,y+.085,z,r*2.44,.156,r*2.42,bark)
        board(x,y+.843,z,.22,.055,.22,copper)
        lathe(x,y+.875,z,[[0,.097],[.035,.098],[.082,.061],[.098,.06],[.139,.083],[.175,.062],[.216,.006]],j%4?elm:toffee,8)
        // Upswept bracket, carved lamp hanger and a pierced lower skirt.
        if(abs(j)===2||abs(j)===6){
          const q=z+sign*.643,l=y+.108
          beam([x,y+.712,z],[x,y+.763,q+.129*sign],.085,.11,chestnut)
          beam([x,y+.245,z],[x,y+.701,q-.088*sign],.079,.083,elm)
          rod([x,y+.748,q],[x,l+.336,q],.011,iron)
          lathe(x,l,q,[[-.238,.093],[-.203,.102],[-.174,.075],[.278,.074],[.284,.106],[.346,.104],[.355,.01]],bark)
          light.lathe(x,l,q,[[-.178,.075,.34],[-.143,.129,.59],[-.068,.165],[.079,.182,1.28],[.161,.168],[.244,.133,.72],[.286,.078,.48]],0xffad45,14)
          for(const u of [-.161,-.068,.068,.14,.247]){
            const r=u<-.14?.109:u<.001?.168:u>.18?.137:u>.136?.172:.185
            lathe(x,l,q,[[u-.007,r],[u+.007,r]],scarlet)
          }
          rod([x,l-.232,q],[x,l-.412,q],.023,scarlet,.041)
          ctx.glow?.(x,l+.067,q,1.53,0xff873c,.48)
        }
        for(let k=0;k<4;k++){
          const a=k*PI*.5
          rod([x+.072*cos(a),y+.568,z+.072*sin(a)],[x+.104*cos(a),y+.568,z+.104*sin(a)],.024,copper,.028)
        }
        for(let k=0;k<2;k++)board(x,y+.642+k*.045,z,r*2.14,.027,r*2.15,cord)
        if(j===8)continue
        const X=(j+1)*1.528,Y=deck(X)
        const beamAt=(h,w,d,c)=>beam([x,y+h,z],[X,Y+h,z],w,d,c)
        beamAt(.123,.122,.128,soot)
        beamAt(.349,.071,.066,chestnut)
        beamAt(.749,.132,.113,elm)
        beamAt(.807,.11,.015,0xb78151)
        for(const s of pair)beam([x,y+.752,z+.068*s],[X,Y+.752,z+.068*s],.009,.009,copper)
        for(let k=1;k<=4;k++){
          const xp=mix(x,X,k/5),yp=mix(y,Y,k/5)
          board(xp,yp+.259,z,.05,.19,.071,chestnut)
        }
        for(const k of [.16,.84]){
          const u=mix(x,X,k),v=mix(y,Y,k)
          board(u,v+.546,z,.055,.396,.055,elm)
          board(u,v+.658,z,.074,.051,.074,toffee)
          board(u,v+.451,z,.073,.048,.073,elm)
        }
        if(j%3===1||j===-3){
          // Looped mooring cable hung outside the bridge.
          for(let n=0;n<3;n++)thread(range(14,t=>[mix(x,X,t),mix(y,Y,t)+.71-sin(PI*t)*(.61+n*.056),z+sign*(.117+.025*n)]),.017,cord)
        }
      }
    }
    function parasol(x,z,h,r,c){
      const y=deck(x)
      rod([x,y,z],[x,y+h+.17,z],.038,soot,.021,9)
      lathe(x,y+h,z,[[.01,.11],[.06,.093],[.09,.045],[.174,.02]],copper,12)
      const p=(u,q,i)=>[x+u*r*cos(q),y+h-.41*pow(u,.68)-.044*(i%2)*u*u,z+u*r*sin(q)]
      for(let j=0;j<36;j++){
        const q=TAU*j/36,a=p(1,q,j),b=p(1,q+TAU/36,j+1)
        panel(a,b,[b[0],b[1]-.15,b[2]],[a[0],a[1]-.15,a[2]],j%6===0?gold:c,.86)
        surface(4,1,(u,v,i,k)=>pt(p(u,q+TAU*v/36,j+k),c,(1-.4*u)*1.25+(j%2?.08:0)))
        if(j%2===0){
          rod([x,y+h-.45,z],p(.69,q,j),.013,reed)
          thread(range(5,t=>p(t,q,j)),.011,cord)
          rod([a[0],a[1]-.13,a[2]],[a[0],a[1]-.26,a[2]],.023,gold,.009)
        }
      }
      board(x,y+.8,z,1.6,.081,.69,elm)
      for(const s of pair)for(const v of pair)board(x+s*.65,y+.37,z+v*.23,.08,1.15,.08,bark)
      for(let j=0;j<6;j++){
        const px=x-.61+j*.244,pz=z+.126,n=j%2
        lathe(px,y+.84,pz,[[0,.055,.5],[.052,.091],[.14+n*.05,.088],[.178+n*.07,.036],[.203+n*.075,.045],[.218+n*.075,.042],[.218+n*.075,.03,.47],[.17+n*.07,.028,.35]],n?0x92af94:linen)
        lathe(px,y+.84,pz,[[.116,.09],[.123,.09]],n?indigo:0x577969)
        lathe(px,y+.84,pz,[[.087,.091],[.093,.091]],n?indigo:0x577969)
        if(j===2||j===4)continue
        const px2=px+.05,pz2=pz-.327
        for(let k=0;k<3;k++){
          lathe(px2,y+.844+.048*k,pz2,[[0,.051,.35],[.066,.095],[.082,.105],[.082,.091],[.071,.087,.43],[.023,.002,.73]],0x86a69d)
        }
      }
      load(B,x-.29,y+.27,z,.65,.44,.54)
    }
    parasol(5.35,-1.87,2.59,1.04,scarlet)
    parasol(9.1,-1.93,2.66,1.1,0xb48644)
    for(const [x,z] of [[-8.97,-2.27],[11.31,2.27],[-4.03,2.27]]){
      const y=deck(x)
      rod([x,y,z],[x,y+2.71,z],.042,bark,.023)
      ropeCrown(B,x,y+.83,z,.05,4,.017)
      pennant(scene,x,y+2.61,z,1.15,.39,x===11.31?indigo:scarlet,x)
    }
    yield 'rail'
    B.build(scene,'虹桥 · 迭梁与横贯木')
    const lamps=light.build(scene,'桥檐灯')
    lamps.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    lamps.castShadow=lamps.receiveShadow=false
  }
  // A flared, rockered shell, built from overlapping strakes, a raised
  // foredeck, darkwater caulking, and the broad cheeks of a Song barge.
  function hull(B,hero=false,c=chestnut){
    const {panel,pt,surface,board,thread,rod,beam,lathe}=B
    const W=t=>1.692-.29*t*t-.97*pow(abs(t),3.7)+.05*t
    const E=t=>.79+.41*pow(abs(t),3.4)-.094*t
    const H=(t,v,s)=>[s*(W(t)*(.67+.33*pow(v,.6))),mix(-.52,E(t)+.26,v),t*(4.46+1.105*v)]
    const n=hero?32:13
    for(const s of pair){
      for(let k=0;k<7;k++){
        const base=k/7,peak=(k+1)/7
        const tint=k===0?pitch:k===1?soot:k===2?bark:k===3?chestnut:k===4?c:k===5?elm:c
        for(let j=0;j<n;j++){
          const t=s*(1-2*j/n),u=s*(1-2*(j+1)/n)
          const p=H(t,base,s),q=H(t,peak,s),r=H(u,peak,s),w=H(u,base,s)
          panel(p,q,r,w,tint,[.58,.98,.98,.53])
          if(hero){
            const a=H(t,base+.016,s),b=H(u,base+.016,s)
            panel(p,a,b,w,bark,.54)
            const i=rand()*.083+.023
            const p1=H(t,base+i,s),p2=H((t+u)/2,base+i+.004,s),p3=H(u,base+i+.003,s)
            for(const v of [p1,p2,p3])v[0]+=.016*s
            panel(p1,p2,p3,[p2[0],p2[1]-.011,p2[2]],k>2?reed:chestnut,.83)
          }
        }
      }
      // Rail line, waterline, painted sheer strake and lashings.
      thread(range(n+1,t=>H(t*2-1,1,s)),.078,soot,7)
      thread(range(n+1,t=>H(t*2-1,.936,s)),.025,pale)
      thread(range(n+1,t=>H(t*2-1,.53,s)),.092,c)
      thread(range(n+1,t=>H(t*2-1,.35,s)),.045,iron)
      for(let j=0;j<n;j++){
        const t=s*(1-2*j/n),u=s*(1-2*(j+1)/n)
        const a=H(t,1,s),b=H(u,1,s)
        panel(a,b,[b[0]*.948,E(u),b[2]],[a[0]*.948,E(t),a[2]],bark,[1,1,.65,.65])
        if(hero&&j%2===0){
          const p=H(t,1,s),q=H(t,.432,s)
          p[1]+=.036
          beam(q,p,.08,.055,bark)
          rod(p,[p[0],p[1]+.036,p[2]],.031,iron)
        }
      }
      const F=v=>H(s,v,1),G=v=>H(s,v,-1)
      panel(F(0),G(0),G(1),F(1),elm)
      const a=F(1),b=G(1)
      beam(a,b,.153,.18,soot)
      beam([a[0]-.013,a[1]+.087,a[2]],[b[0]+.013,b[1]+.087,b[2]],.128,.019,copper)
      if(hero)for(let i=1;i<=4;i++){
        const p=G(i/5),q=F(i/5)
        beam(p,q,.058,.051,bark)
      }
      if(hero)for(const t of [-.72,-.33,.42,.78]){
        const [x,y,z]=H(t,1,s)
        const p=x-.112*s
        rod([p,y-.32,z],[p,y+.319,z],.089,bark,.078)
        rod([p,y+.31,z],[p,y+.38,z],.081,toffee,.087)
        ropeCrown(B,p,y+.106,z,.092,4,.033)
      }
    }
    const planks=hero?54:16
    B.grain(1)
    for(let j=0;j<planks;j++){
      const t=2*j/planks-1,u=t+2/planks,d=W(t)*.981,D=W(u)*.981
      const y=E(t),Y=E(u),z=5.565*t,Z=5.565*u
      const col=j%3===0?0xab7648:0x9e6b42
      surface(1,hero?12:4,(v,k)=>{
        const x=mix(d,D,v)*(k*2-1),a=mix(z,Z,v)
        const nearSupport=max(0,1-abs(a+1.65))*max(0,1-abs(x)*1.58)
        const gain=.47+.58*sin(PI*k)-.38*nearSupport
        pt([x,mix(y,Y,v),a],col,gain)
      })
      if(hero){
        panel([-d,y+.002,z],[-d,y+.002,z+.014],[d,y+.002,z+.014],[d,y+.002,z],soot,.81)
        for(const s of pair){
          const px=s*d*.81
          rod([px,y-.014,z+.09],[px,mix(y,Y,.46)+.002,z+.09],.02,iron,.019,6)
        }
      }
    }
    B.grain(0)
    // A pair of yellow-eyed wave motifs on the bow.
    if(hero)for(const s of pair){
      const cheek=H(-.82,.756,s)
      const point=(u,v,h=.02)=>[cheek[0]+s*(h+.38*u+.16*v),cheek[1]+v,cheek[2]+u]
      for(const [i,r,k] of [[0,.218,scarlet],[1,.184,linen],[2,.117,pitch],[3,.055,copper]]){
        surface(1,14,(p,t)=>pt(point(p*r*1.19*cos(t*TAU)+.036*i,p*r*sin(t*TAU),.105+.004*i),k))
      }
    }
    // Iron shod steering sweep, trailing along the wake.
    beam([-.38,1.86,4.26],[-.18,-.41,6.04],.114,.142,bark)
    beam([-.241,.401,5.39],[-.18,-.41,6.04],.141,.414,elm)
    rod([-.55,1.3,5.1],[.51,1.3,5.1],.068,soot)
  }
  // Glass-jade jars and round-lipped wicker baskets.
  function basket(B,x,y,z,w,h,food){
    B.lathe(x,y,z,[[0,w*.82,.56],[h*.19,w*.92],[h*.83,w],[h,w],[h,w*.83],[h*.74,w*.81,.32],[h*.72,.004,.27]],toffee,11)
    for(let j=0;j<6;j++){
      const u=j*.16+.175,r=(.892+u*.11)*w,t=u*h
      B.lathe(x,y,z,[[t-.016,r],[t,r+.017],[t+.012,r]],cord,11)
    }
    for(let k=0;k<24;k++){
      const q=TAU*k/24,wx=w*cos(q),wz=w*sin(q)
      B.rod([x+wx*.876,y+.128*h,z+wz*.876],[x+wx,y+h,z+wz],.009,k%2?toffee:elm,.011,5)
    }
    for(const k of pair)B.thread(range(13,t=>[x-.101*cos(t*PI),y+h-.049+.106*sin(t*PI),z+k*w*.935]),.014,reed)
    if(food){
      B.lathe(x,y,z,[[.86*h,.83*w],[h*1.06,.64*w],[1.11*h,.002]],pale,9)
      for(let j=0;j<8;j++){
        const u=TAU*j/8,v=y+h*(.99+rand()*.059)
        B.lathe(x+.47*w*cos(u),v,z+.47*w*sin(u),[[0,.043],[.06,.079],[.118,.048],[.14,.003]],j%2?0xda873f:0xc66e2d,6)
      }
    }
  }
  function cargo(B,light){
    // Bolt bales in two loose stacks with twisted cord bundling.
    for(const s of pair){
      for(let j=0;j<3;j++){
        const z=.55+j*.876,x=s*(.88+.03*j),h=.79+.024*j
        load(B,x,h,z,.915,.56,.774,j===0?elm:toffee)
        if(s===1||j===1){
          for(let k=0;k<2;k++){
            const px=x+(k-.5)*.377
            B.lathe(px,h+.565,z,[[0,.158,.59,.28],[.101,.193,1,.363],[.283,.174,.92,.32],[.316,.008,.8,.029]],j===1?0xad975f:0xd2b47a,8)
            for(const v of pair)B.thread(range(9,t=>[px+.199*cos(t*PI),h+.657+.235*sin(t*PI),z+v*.162]),.013,soot)
          }
        }else basket(B,x,h+.568,z,.318,.416,j===0)
      }
      for(let j=0;j<3;j++){
        const p=[s*(1.435+j*.066),.968+j*.048,-.394],q=[s*(1.188+j*.066),1.067+j*.048,3.47]
        B.rod(p,q,.049,reed,.045,9)
        const point=t=>p.map((x,i)=>mix(x,q[i],t))
        for(const v of [.146,.458,.758,.918])B.rod(point(v),point(v+.006),.053,bark,.052,9)
        B.rod(point(-.003),p,.027,soot,.029)
      }
      if(s===-1)continue
      for(let j=0;j<2;j++)basket(B,.73,1.012,3.04+j*.55,.241,.427,true)
    }
    for(const z of [4.06,-4.43]){
      const y=z>0?1.026:1.22
      const coil=range(88,(t,i)=>[.125+(.18+t*.28)*cos(t*TAU*6),y+.021*sin(i*.2),z+(.17+t*.19)*sin(t*TAU*6)])
      B.thread(coil,.026,cord)
      B.thread([coil[87],[-.86,y+.04,z+.12],[-1.13,y+.246,z],[z<0?-1.23:-1.44,.815,z]],.019,cord)
    }
    // Mast cheeks are above the deck so the spar clears the cargo.
    for(const s of pair){
      B.board(s*.195,1.354,-1.65,.148,1.133,.294,bark)
      B.board(s*.195,1.661,-1.65,.167,.071,.326,iron)
      B.beam([s*.41,.835,-2.089],[s*.206,1.452,-1.65],.129,.15,elm)
      B.board(s*.199,1.904,-1.65,.154,.051,.305,iron)
      B.board(s*.199,1.934,-1.65,.145,.011,.299,copper)
      for(const y of [1.271,1.626,1.821]){
        B.board(s*.195,y,-1.799,.108,.091,.018,iron)
        B.rod([s*.195,y,-1.809],[s*.195,y,-1.824],.029,copper,.023,8)
      }
      B.rod([s*.268,1.83,-1.65],[s*.294,1.83,-1.65],.099,iron,.083,11)
      B.rod([s*.292,1.83,-1.65],[s*.309,1.83,-1.65],.071,gold,.061,11)
      B.board(s*.295,.862,-1.717,.413,.116,.706,bark)
      for(const z of [-1.944,-1.541])B.rod([s*.419,.914,z],[s*.419,.935,z],.043,iron,.031,6)
    }
    B.rod([-.318,1.83,-1.65],[.318,1.83,-1.65],.069,copper,.069,10)
    B.rod([-.366,1.83,-1.65],[.366,1.83,-1.65],.046,iron)
    // Bronze cage lanterns guard the forward corners of the cargo.
    for(const s of pair){
      const x=s*1.456
      B.rod([x,1.064,-.023],[x,1.586,-.023],.047,bark)
      B.lathe(x,1.403,-.023,[[-.16,.09],[-.13,.117],[.076,.095],[.131,.12],[.187,.081],[.193,.007]],bark)
      light.lathe(x,1.403,-.023,[[-.119,.106,.4],[-.086,.148,1.08],[.052,.146,1.31],[.102,.104,.59]],0xffb545)
      for(let k=0;k<7;k++){
        const a=k*TAU/7
        B.rod([x+.151*cos(a),1.324,-.023+.151*sin(a)],[x+.149*cos(a),1.455,-.023+.149*sin(a)],.009,chestnut)
      }
    }
    B.board(-.419,.828,-.596,.776,.069,1.02,elm)
    for(const s of pair){
      const x=-.419+s*.361
      B.board(x,.863,-.596,.055,.047,1.03,bark)
      for(const z of [-.198,-.98])B.rod([x,.861,z],[x,.895,z],.023,iron)
    }
    for(let j=0;j<10;j++)B.board(-.419,.867,-.158-.095*j,.661,.027,.083,j%2?chestnut:elm)
  }
  function cabinLights(hull,glass){
    const lights=glass.build(boat,'舷灯')
    lights.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    lights.castShadow=lights.receiveShadow=false
    const level={value:0}
    // Lighting stays in hull coordinates under all pitch, yaw and heave.
    // Vertex falloff limits the extra work to the deck and just two sources.
    hull.material=material.clone()
    hull.material.onBeforeCompile=s=>{
      s.uniforms.candleStrength=level
      s.vertexShader='varying float vCandle;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 toLamp=vec3(abs(position.x),position.y,position.z)-vec3(1.456,1.407,-.023);
        vCandle=1./(1.+dot(toLamp,toLamp)*2.6);`)
      s.fragmentShader='varying float vCandle;uniform float candleStrength;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=candleStrength*vCandle*diffuseColor.rgb*vec3(1.,.41,.085);
        #include <opaque_fragment>`)
    }
    const n=48,a=new Uint8Array(n*n*4)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const r=sqrt((i-23.5)**2+(j-23.5)**2)/23.5,q=4*(j*n+i)
      a[q]=255;a[q+1]=112;a[q+2]=28;a[q+3]=255*pow(max(1-r,0),3.7)
    }
    const texture=new T.DataTexture(a,n,n)
    texture.magFilter=T.LinearFilter;texture.needsUpdate=true
    const halo=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    for(const s of pair){
      const o=new T.Sprite(halo)
      o.position.set(1.456*s,1.403,-.023)
      o.scale.set(1.85,1.85,1);boat.add(o)
    }
    return t=>{
      const night=ctx.uniforms?.twilight.value??0
      const intensity=.94+.04*sin(t*9.4)+.02*sin(t*19)
      halo.opacity=(.11+.51*night)*intensity
      level.value=(.18+night*2.38)*intensity
      lights.material.color.setScalar((.82+.48*night)*intensity)
    }
  }
  function rigging(parent){
    const B=form()
    B.rod([0,-.09,0],[0,6.71,0],.129,elm,.067,16)
    B.lathe(0,0,0,[[-.094,.127],[-.064,.134],[-.035,.134],[-.027,.126]],iron,17)
    B.rod([0,-.098,0],[0,-.094,0],.087,chestnut,.087,15)
    B.rod([0,-.102,0],[0,-.098,0],.066,copper,.066,15)
    B.rod([0,-.107,0],[0,-.101,0],.041,bark,.041,8)
    B.rod([0,-.11,0],[0,-.108,0],.026,iron,.026,8)
    for(let j=0;j<11;j++){
      const a=TAU*j/11
      B.rod([.107*cos(a),-.107,.107*sin(a)],[.107*cos(a),-.092,.107*sin(a)],.008,copper,.013,6)
    }
    B.rod([0,6.68,0],[0,6.77,0],.097,copper,.071,10)
    // Reefed canvas held to the yard, with bands of weathered wicker.
    for(const y of [.36,.72,2.46,4.83,5.39,6.18,6.51]){
      const r=.147-y*.009
      B.rod([0,y-.057,0],[0,y+.064,0],r,bark,r,10)
      ropeCrown(B,0,y-.05,0,r+.008,4,.025)
      for(const s of pair)B.rod([0,y+.078*s,0],[0,y+.092*s,0],r-.004,gold,r-.004,13)
    }
    for(let j=0;j<19;j++){
      const q=TAU*j/19,y=.934+(j*.712)%1.12
      const points=range(6,t=>{
        const z=t*.32+y,r=.1285-.009*z
        return [r*cos(q+.036*t),z,r*sin(q+.036*t)]
      })
      B.thread(points,.0023,j%3?toffee:bark,4)
    }
    for(const s of pair){
      B.rod([s*.051,.68,.115],[s*.043,6.45,.079],.021,cord)
      B.thread([[s*.034,6.31,0],[s*.156,5.57,.059],[s*.199,4.39,-.05],[s*.195,2.45,.044],[s*.099,.758,0]],.014,cord)
    }
    B.rod([-.805,5.571,0],[.805,5.571,0],.054,chestnut)
    B.rod([-.74,5.5,.02],[.74,5.5,.02],.096,pale,.086,10)
    for(let j=-3;j<=3;j++)B.rod([j*.21,5.5,.02],[j*.21+.038,5.5,.02],.112,soot,.111,10)
    B.build(parent,'桅木 · 收帆')
    pennant(parent,0,6.404,0,1.186,.401,scarlet,.571,.3)
  }
  function riverTraffic(x,z,size,heading,sails,index){
    const B=form(),{pt,surface,beam,rod,thread}=B
    // Downriver lighters have a folded reed mat shelter. Distant junks
    // carry tall, battened sails, with slack, curved sheets.
    hull(B,false,index%2?elm:bark)
    if(!sails){
      const arch=(t,w=1.38)=>[w*cos(t*PI),1.05+w*sin(t*PI)]
      for(let j=0;j<4;j++){
        const z1=-.83+j*1.11,z2=z1+1.07
        surface(12,1,(u,t,i)=>{
          const [x,y]=arch(u)
          pt([x,y,mix(z1,z2,t)],j%2?reed:toffee,(.61+.47*sin(u*PI))*(i%2?.83:1))
        })
        for(const k of [z1,z2])thread(range(11,t=>[...arch(t,1.399),k]),.04,bark)
      }
      for(const z of [-3.62,-2.5])load(B,-.39,.961,z,1.078,.65,.93)
      rod([1.23,1.635,-1.069],[2.986,-.22,.317],.081,bark)
      rod([-1.19,1.815,-1.717],[-2.246,-.06,-.33],.079,elm)
    }else{
      for(const [o,h,w] of [[1.399,8.58,4.323],[-2.86,5.758,2.92]]){
        const p=(u,v)=>[(v-.38)*w*(1-.29*u)+.358*sin(u*PI),1.63+u*(h-2.17)+.85*v*u,o+v*.50-.619*sin(PI*v)]
        rod([0,.802,o],[0,h+.423,o],.126,copper,.054,8)
        surface(9,7,(u,v,i)=>pt(p(u,v),index%3===0?0xbc6042:pale,.94+.049*(i%2)+.141*u))
        for(let j=0;j<10;j++){
          const q=range(7,v=>p(j/9,v))
          thread(q,.029,elm,4)
        }
        thread([[0,h+.335,o],[.68,4.112,o+.191],[1.26,1,o+.63]],.019,toffee)
      }
      load(B,.056,1,3.61,1.53,.854,1.61)
    }
    const ship=B.build(scene,sails?'过往帆影':'篷舟')
    ship.scale.setScalar(size);ship.position.set(x,0,z);ship.rotation.y=heading
    return t=>{
      ship.position.z=z+sin(.049*t+index*2.16)*(sails?3.1:1.57)
      ship.position.y=.031*sin(t*1.64+index)
      ship.position.x=x+.17*sin(t*.59+index)
      ship.rotation.z=.019*sin(t*.829+index)
      ship.rotation.y=heading+.042*sin(t*.522+index)
    }
  }
  // Mast tackle follows the pivot. The release line pays out from the
  // forward cleat, with a slight sag and a second side fall.
  function tackle(parent){
    const B=form()
    const run=16,sides=5
    for(const s of pair)B.thread(range(run+1,t=>[s,t,-1]),.022,cord,sides)
    const m=B.build(parent,'桅索')
    m.frustumCulled=false
    const a=m.geometry.getAttribute('position')
    return (angle,t,hand)=>{
      let i=0
      for(const s of pair){
        const p=s>0&&hand?hand:vec(.829*s,1.264,-3.882)
        const q=vec(.106*s,1.83+5.35*cos(angle),-1.65+5.35*sin(angle))
        const f=q.clone().sub(p),u=vec(1,0,0).cross(f).normalize(),v=u.clone().cross(f).normalize()
        for(let j=0;j<=run;j++){
          const k=j/run,w=sin(PI*k)
          const x=mix(p.x,q.x,k)+w*(s*.206+.026*cos(t+6*k)),y=mix(p.y,q.y,k)-w*(.147+.084*cos(angle)),z=mix(p.z,q.z,k)
          for(let l=0;l<=sides;l++){
            const g=.019*cos(TAU*l/sides),h=.019*sin(TAU*l/sides)
            a.setXYZ(i++,x+g*u.x+h*v.x,y+g*u.y+h*v.y,z+g*u.z+h*v.z)
          }
        }
      }
      a.needsUpdate=true
      m.geometry.computeVertexNormals()
    }
  }
  function crewmate(boat,x,y,z,heading,spec){
    if(!window.cityActor)return ()=>{}
    const actor=window.cityActor(ctx,{role:'sailor',...spec})
    actor.root.position.set(x,y,z);actor.root.rotation.y=heading
    boat.add(actor.root)
    let pole
    if(spec.pole){
      const B=form()
      B.rod([0,-3.018,0],[0,1.211,0],.037,reed,.028,9)
      for(let j=-6;j<3;j++)B.rod([0,j*.475,0],[0,j*.475+.049,0],.041,bark,.04,7)
      B.rod([0,-3.027,0],[0,-2.759,0],.045,iron,.041,7)
      pole=B.build(boat,'篙')
    }
    const up=vec(0,1,0)
    return (t,alarm)=>{
      if(!pole){
        const approach=boat.position.z+z
        const call=alarm*(spec.halyard?.88+.115*cos(t*2.1):.71+.28*sin(t*1.45))
        actor.gaze?.(spec.halyard?-.31:.27,-.032-.375*call-.085*max(0,1-abs(approach)/15))
        actor.pose(t,false,call)
        if(spec.halyard&&actor.hands)return boat.worldToLocal(actor.hands()[1])
        return null
      }
      actor.pose(t,false,0)
      if(actor.hands){
        const [left,right]=actor.hands()
        boat.worldToLocal(left);boat.worldToLocal(right)
        pole.position.copy(right)
        pole.quaternion.setFromUnitVectors(up,left.sub(right).normalize())
      }else{
        pole.position.set(x-.167,y+.93,z+.348)
        pole.rotation.z=-.61
      }
    }
  }
  yield* crossing()
  yield 'bridge'
  const boat=new T.Group(),mast=new T.Group(),tip=new T.Object3D(),foot=new T.Object3D()
  boat.name='汴河漕船';mast.name='桅木枢轴'
  scene.add(boat);boat.add(mast);mast.add(tip,foot)
  mast.position.set(0,1.83,-1.65);tip.position.y=6.77
  const barge=form(),lamps=form()
  hull(barge,true,0x9a603b);cargo(barge,lamps)
  const flame=cabinLights(barge.build(boat,'舱板与货担'),lamps)
  yield 'hull'
  rigging(mast)
  const sheets=tackle(boat)
  const deckhands=[
    crewmate(boat,-1.131,.839,-1.12,.032,{hat:'straw',pole:true,color:0x8a5a3f,seed:73}),
    crewmate(boat,1.063,.857,-2.593,-.734,{hat:'bun',halyard:true,color:0x9c5a38,seed:43}),
    crewmate(boat,-.764,.887,3.095,2.89,{hat:'scarf',color:0x325059,seed:81})
  ]
  yield 'crew'
  const fleet=[]
  for(const spec of [
    [-5.99,-14.2,.642,PI+.15,false],[5.3,17.5,.49,.091,false],[-5.59,9.17,.531,.1,false],
    [5.42,-24.7,.743,.21,true],[-4.84,27.4,.887,PI+.13,true],[-3.3,-34.7,1.06,.326,true],
    [-5.07,47.4,.872,2.97,true],[2.89,38.3,1.07,3.32,true],[4.65,-51.7,.81,2.93,true],
    [-.77,-69,.86,.27,true],[.041,68.5,1.012,2.87,true]
  ]){
    fleet.push(riverTraffic(...spec,fleet.length))
    if(fleet.length%3===0)yield 'fleet'
  }
  function update(t,delta,camera,story){
    const k=story?.mast??1
    boat.position.set(0,.026*sin(1.671*t),story?.boatZ??22)
    boat.rotation.set(.006*sin(t*1.13+.24),.005*sin(.53*t),.012*sin(1.177*t))
    mast.rotation.x=(1-k)*PI*.5
    let hand
    for(const move of deckhands)hand=move(t,story?.alarm??0)||hand
    sheets(mast.rotation.x,t,hand)
    flame(t)
    for(const action of winds)action(t)
    for(const sail of fleet)sail(t)
  }
  update(0,0,null,null)
  return {boat,mast,tip,foot,update}
}
