// Articulated figures for the river crossing. Local +Z is forward; positions
// are in metres. Each figure has a single, vertex-painted skinned surface.
;(()=>{
'use strict'
const {PI,sin,cos,sqrt,abs,min,max,floor}=Math,tau=2*PI
const limit=(n,a=0,b=1)=>max(a,min(n,b))
const mix=(a,b,k)=>a+(b-a)*k
const faces=[0xc68d68,0xd6a278,0xb47a53,0xcc9467,0xb37d5b,0xe0ae85]
const robes=[0x436a70,0x955339,0x354760,0x8a8463,0x4d6254,0x6b4b39,0x9b7152,0x655761,0xb29b77]
const black=0x252429,coal=0x191923,cream=0xe0cdab,leather=0x593b2d,hemp=0xa28358,bamboo=0x906133,gold=0xc89a4d
const random=initial=>{
  let s=(Math.abs((+initial||831) | 0)%2147483645)+1
  return ()=> (s=s*16807%2147483647)/2147483647
}
// Cloth grain stays with the garment when the bone turns. The fade
// suppresses fine threads before they can shimmer in the distance.
const robesNear=new WeakMap()
function woven(T){
  if(robesNear.has(T))return robesNear.get(T)
  const material=clay(T).clone()
  material.onBeforeCompile=shader=>{
    const field='varying vec3 thread;\n'
    shader.vertexShader=field+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nthread=position;')
    shader.fragmentShader=field+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 p=thread;
      float turn=dot(p,vec3(.92,-.37,.66));
      float sweep=sin(17.*turn+3.4*sin(9.*p.y))+sin(22.*p.y-1.6*turn);
      float pleat=turn*97.+sweep+3.1*sin(18.*p.z+2.6*p.y);
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float grain=791.*(p.y+.06*p.x+.025*sin(9.*turn))+.5*pleat;
      float fold=sin(pleat)+.68*sin(1.71*pleat+.31*sweep);
      float weave=(1.-smoothstep(.6,3.1,fwidth(grain)))*sin(grain);
      float dye=.99+.034*sweep+.064*fold+.047*weave;
      float light=clamp(.36+.58*normal.x+.49*normal.y,0.,1.);
      outgoingLight*=dye;
      outgoingLight+=diffuseColor.rgb*(.08+.33*light*light)*vec3(.83,.95,1.13);
      outgoingLight+=vec3(.032,.052,.076)*edge*edge*light;
      #include <opaque_fragment>`)
  }
  robesNear.set(T,material)
  return material
}
const materials=new WeakMap()
function clay(T){
  if(!materials.has(T))materials.set(T,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  return materials.get(T)
}
function cityActor(ctx,spec={}){
  const {T}=ctx
  const rnd=random(spec.seed||1937),choose=xs=>xs[floor(rnd()*xs.length)]
  const role=spec.role||'scholar',lady=role==='lady',porter=role==='porter',seated=!!spec.seated
  const work=['sailor','vendor','porter','hand'].includes(role)
  const detail=spec.detail??2,near=detail>=2,mid=detail>0
  const feature=near&&!!spec.sitter,folded=feature&&seated
  const hat=spec.hat||(lady?'bun':work?'scarf':'cap')
  const skin=spec.skin??(lady?0xe0ae8d:choose(faces))
  const coat=spec.color??(lady?0xad4438:work?0x857b5e:0x345967)
  const trim=spec.trim??(lady?0xe4b37a:work?0x504232:0x1c3140)
  const lower=spec.skirt??(lady?0xcd9962:work?0x46484a:coat)
  const belt=spec.sash??(lady?0x863b30:0x44322a)
  const hair=spec.grey?0x746558:0x241f20
  const beard=spec.beard??(!lady&&!work)
  const stout=spec.girth||1
  const root=new T.Group(),joints=[]
  root.name=spec.name||role
  function joint(parent,x,y,z){
    const obj=new T.Bone()
    obj.position.set(x-(parent?.x||0),y-(parent?.y||0),z-(parent?.z||0))
    if(parent)parent.obj.add(obj)
    const def={x,y,z,obj,id:joints.length}
    joints.push(obj)
    return def
  }
  const hips=joint(null,0,.91,0)
  const body=joint(hips,0,1.015,0),head=joint(body,0,1.443,.02)
  const sides=[-1,1].map(s=>{
    const x=s*.095
    const leg=joint(hips,x,.91,0),shin=joint(leg,x,.499,0),foot=joint(shin,x,.087,0)
    const arm=joint(body,s*.198*stout,1.343,0)
    const elbow=joint(arm,arm.x,1.058,0),wrist=joint(elbow,arm.x,.801,0)
    return {s,leg,shin,foot,arm,elbow,wrist}
  })
  const xyz=[],rgb=[],ids=[],weights=[],indices=[],colors=new Map()
  let bind
  function bone(a,b=a,m=0){bind=[a.id,b.id,1-m,m]}
  function v(x,y,z,c,shade=1){
    if(!colors.has(c))colors.set(c,new T.Color(c))
    const p=colors.get(c),i=xyz.length/3
    xyz.push(x,y,z);rgb.push(p.r*shade,p.g*shade,p.b*shade)
    ids.push(bind[0],bind[1],0,0);weights.push(bind[2],bind[3],0,0)
    return i
  }
  function stitch(o,n){
    for(let j=0;j<n;j++){
      const a=o+j,b=o+((j+1)%n)
      indices.push(a,a+n,b,b,a+n,b+n)
    }
  }
  // Sections [height, width radius, depth radius, centre x, centre z, tone].
  // The folds run through several sections rather than separate rigid rings.
  function cloth(lines,c,n,fold=0,skinFn=null){
    if(!mid){
      n=min(n,4)
      if(lines.length>4)lines=[lines[0],lines[1],lines[lines.length-2],lines[lines.length-1]]
    }
    const ridges=n>18?8:n>10?5:3
    for(let i=0;i<lines.length;i++){
      const [y,w,d=w,x=0,z=0,shade=1,tint=c]=lines[i],f=i/(lines.length-1),o=xyz.length/3
      for(let j=0;j<n;j++){
        const a=tau*j/n,C=cos(a),S=sin(a)
        const k=fold?sin(ridges*a+f*1.47+.38*sin(a*3-f*2))+.43*sin((ridges+3)*a-f*2.3):0
        const px=x+(w+fold*k)*C
        if(skinFn)skinFn(px,y,S,i)
        v(px,y+fold*.78*sin(3*a+f*1.14),z+(d+fold*k)*S,tint,shade*(.979+.168*k))
      }
      if(i)stitch(o-n,n)
    }
  }
  function oval(x,y,z,w,h,d,c,n=8){
    cloth([[y-h,0,0,x,z,.71],[y-h*.47,w*.89,d*.86,x,z,.91],[y+h*.18,w,d,x,z],
      [y+h*.79,w*.63,d*.61,x,z],[y+h,0,0,x,z]],c,n)
  }
  const P=(...a)=>new T.Vector3(...a)
  function tube(points,radius,c,n=5){
    const a=P(),u=P(),b=P()
    for(let i=0;i<points.length;i++){
      const p=points[i],o=xyz.length/3,r=typeof radius==='number'?radius:radius[i]
      a.fromArray(points[min(points.length-1,i+1)]).sub(b.fromArray(points[max(0,i-1)])).normalize()
      if(!i)abs(a.y)>.9?u.set(1,0,0):u.set(0,1,0)
      u.addScaledVector(a,-u.dot(a)).normalize();b.crossVectors(a,u)
      for(let j=0;j<n;j++){
        const A=r*cos(j*tau/n),B=r*sin(j*tau/n)
        v(p[0]+A*u.x+B*b.x,p[1]+A*u.y+B*b.y,p[2]+A*u.z+B*b.z,c)
      }
      if(i)stitch(o-n,n)
    }
  }
  function hem(y,w,d,c,x=0,z=0,h=.014,n=mid?12:7){
    cloth([[y,w,d,x,z],[y+h,w,d,x,z]],c,n)
  }
  function band(line,w,tint){
    let previous
    for(let i=0;i<line.length;i++){
      const [x,y,z]=line[i]
      const a=v(x-w,y,z,tint),b=v(x+w,y,z,tint)
      if(i)indices.push(previous,previous+1,a,a,previous+1,b)
      previous=a
    }
  }
  // Lower legs, cloth gaiters and slightly turned-up fabric shoes.
  for(const {s,leg,shin,foot} of sides){
    const x=.095*s
    bone(leg)
    if(!lady&&!folded)cloth([[.451,.064,.074,x,0,.61],[.571,.094,.091,x,.01],[.8,.099,.11,x,0],[.934,.092,.097,x,0,.6]],lower,near?9:5,.004)
    bone(shin)
    if(lady)cloth([[.095,.04,.048,x],[.23,.042,.051,x]],lower,6)
    else cloth([[.103,.041,.049,x],[.232,.051,.059,x],[.392,.068,.071,x],[.506,.079,.077,x]],work?0x6b6050:lower,near?9:5,.003)
    if(mid&&work)for(let j=0;j<(near?5:2);j++)hem(.145+j*.048,.053+j*.005,.059+j*.005,hemp,x,0,.008,7)
    bone(foot)
    const shoe=[[.012,.061,.131,x,.036,.69,0x928369],[.033,.066,.137,x,.039],
      [.073,.066,.132,x,.042],[.113,.055,.076,x,.012],[.149,.045,.052,x,0]]
    if(mid)shoe.splice(1,0,[.025,.065,.136,x,.039,1,0x928369],[.026,.065,.136,x,.039])
    cloth(shoe,lady?0x753332:coal,near?10:5)
  }
  // Long hems follow both legs at once. A wide shared fold softens the
  // boundary between the two legs when the planted foot changes.
  const skirtStart=work?.661:lady?.123:.231
  const skirtEnd=lady?1.188:1.019
  function drape(x,y){
    const f=limit(.5+x*3.1)
    if(y<.93){
      const limb=y<.5?'shin':'leg'
      bone(sides[0][limb],sides[1][limb],f)
    }else bone(hips,body,limit((y-.93)/.22))
  }
  const skirtW=(work?.219:lady?.306:.264)*stout
  const skirtD=work?.165:lady?.244:.19
  const levels=[[skirtStart,skirtW,skirtD,0,0,.76],[skirtStart+.052,skirtW*.99,skirtD*.98]]
  if(!work)levels.push([.482,.242*stout,.193],[.625,.224*stout,.179])
  levels.push([.843,.209*stout,.16],[.935,.2*stout,.152,0,0,.79],[skirtEnd,.171*stout,.14,0,0,.77])
  // Dye the border into the very same rings as the folds. A rigid second
  // surface at a different angular resolution cut into the robe in swing.
  if(mid){
    levels[0][6]=trim
    levels.splice(1,0,[skirtStart+.03,skirtW,skirtD,0,0,1,trim],[skirtStart+.035,skirtW,skirtD])
    if(near){
      levels[3]=[skirtStart+.05,skirtW*.99,skirtD*.98,0,0,1,lady?gold:0x887050]
      levels.splice(4,0,[skirtStart+.056,skirtW*.99,skirtD*.98])
    }
  }
  if(folded){
    // A slack robe hangs over both knees. Its upper seam follows the
    // seated pelvis, so the hem does not sweep sideways with a nod.
    bone(hips)
    const lap=[
      [.622,.255,.18,.419,.71,trim],[.646,.253,.177,.419,.98,trim],
      [.651,.252,.177,.419,.73],[.659,.251,.176,.417,.94],
      [.783,.248,.162,.412,.93],[.876,.238,.146,.407,.97],
      [.932,.232,.136,.393,1],[.976,.228,.12,.387,1.02],
      [1.003,.219,.108,.373,.95],[1.017,.217,.121,.335,.92],
      [1.02,.218,.153,.261,.87],[1.019,.214,.181,.182,.77],
      [1.002,.213,.198,.094,.73],[.987,.199,.17,-.002,.74],
      [.903,.191,.143,-.035,.71],[.84,.176,.124,-.026,.6]]
    const N=48
    for(let i=0;i<lap.length;i++){
      const [y,w,d,z,k,c=lower]=lap[i],o=xyz.length/3
      for(let j=0;j<N;j++){
        const a=tau*j/N,x=cos(a),front=sin(a),f=max(0,front)
        const fold=sin(9*a+.15*i)+.48*cos(15*a-.09*i)
        const valley=Math.exp(-23*x*x)*f*f
        const fall=limit((i-5)/3)*limit((14-i)/3)
        const r=.014*(fold-3*valley)
        v((w+r)*x*stout,y+.009*fold-fall*(.049*x*x+.028*valley),
          z+(d+r)*front,c,k*(.97+.155*fold-.18*valley))
      }
      if(i)stitch(o-N,N)
    }
  }else cloth(levels,work?coat:lower,near?26:mid?14:8,near?.008:.005,drape)
  bone(body)
  const chestWidth=(lady?.184:.203)*stout
  if(feature){
    // Carry the folds into a round collar. The front of the opening
    // dips below the throat. Its lining and piping share the same seam.
    const rows=[[.95,.166*stout,.134,0,.78],[1.031,.171*stout,.137,0,.8],
      [1.116,.18*stout,.147,0,.92],[1.168,.19*stout,.154,.003,.96],
      [1.269,chestWidth,.151,.008,1],[1.34,chestWidth+.013,.132,.001,1],
      [1.382,chestWidth-.026,.11,.002,1],[1.398,.13,.097,.012,1],
      [1.412,.101,.089,.016,.88],[1.417,.094,.086,.018,.73,trim],
      [1.424,.091,.083,.018,1.01,trim],[1.433,.08,.073,.018,.96,trim],
      [1.433,.076,.069,.018,.65,coat],[1.439,.072,.065,.018,.98,cream],
      [1.441,.061,.057,.018,.76,cream],[1.442,.054,.048,.018,.46,cream]]
    const N=32
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z,k,c=coat]=rows[i],o=xyz.length/3
      for(let j=0;j<N;j++){
        const a=tau*j/N,t=min(1,i/9),r=max(0,sin(a))
        const ridge=sin(9*a+t*2.7)+.59*sin(a*13-2.7*t)+.22*cos(7*a+4*t)
        const fold=(.009-.008*t)*ridge
        v((w+fold)*cos(a),y+.003*sin(4*a+2*t)-(.061-.024*limit((i-9)/5))*t*t*r*r,
          z+(d+fold)*sin(a),c,k*(.945+.153*ridge)*(1-.22*r*t))
      }
      if(i)stitch(o-N,N)
    }
  }else{
    cloth([[lady?1.17:.951,.166*stout,.134,0,0,.78],[lady?1.19:1.031,.171*stout,.137],[lady?1.2:1.116,.171*stout,.132],
      [1.269,chestWidth,.151,0,.008],[1.34,chestWidth+.013,.132],[1.39,chestWidth-.028,.109],
      [1.432,.087,.075,0,.017,.86]],coat,near?22:mid?12:7,near?.006:.003)
    cloth([[1.372,.061,.053,0,.022],[1.492,.057,.059,0,.019]],skin,near?10:6)
  }
  const waist=lady?1.176:1.013
  cloth([[waist-.036,.181*stout,.143],[waist-.024,.2*stout,.161],[waist+.032,.196*stout,.158],[waist+.046,.179*stout,.142]],belt,near?18:mid?10:6,.002)
  if(mid){
    if(!feature){
      const over=[[.058,1.428,.072],[.078,1.392,.113],[.043,1.331,.155],[-.019,1.267,.177],[-.107,1.182,.129]]
      if(!lady)over.push([-.137,1.081,.103],[-.145,1.037,.089])
      const under=[[-.052,1.428,.073],[-.06,1.391,.116],[-.025,1.333,.15],[.008,1.293,.158]]
      band(under,.034,cream);band(over,.031,trim)
      band(over.map(([x,y,z])=>[x-.026,y,z+.003]),.009,cream)
      cloth([[1.388,.115,.108,0,.015],[1.442,.078,.068,0,.022]],trim,near?15:8)
      hem(1.431,.084,.076,cream,0,.021,.016)
    }
    if(near){
      for(const dy of [-.018,.027])hem(waist+dy,.202*stout,.164,lady?gold:0x90734f,0,0,.006,17)
      const x=stout*.107
      oval(x,waist,.14,.024,.026,.015,lady?gold:0x97734d)
      if(!work)tube([[x,waist,.153],[.143,.937,.146],[.181,.858,.123],[.201,.799,.109]],[.005,.004,.004,.009],belt)
      if(!work)oval(.2,.785,.109,.013,.028,.016,0x90a68d,6)
    }
  }else band([[.067,1.435,.082],[.018,1.337,.166],[-.102,1.205,.16]],.024,cream)

  if(spec.react===1){
    // The backlit witness is first seen over his shoulder. His knotted
    // head-cloth, turned collar and a small pendant read from that angle.
    const yoke=[[1.292,.221,.164,0,.005,.64],[1.313,.228,.159],[1.359,.219,.145],[1.401,.171,.118],[1.43,.087,.087,0,.02]]
    cloth(yoke,0x284761,34,.004)
    hem(1.302,.229,.168,0x8999a3,0,.002,.006,36)
    hem(1.42,.116,.096,0x1d2e40,0,.017,.015,19)
    for(let j=0;j<8;j++){
      const a=PI*1.5+(j-3.5)*.16
      tube([[.202*cos(a),1.026,.158*sin(a)],[.186*cos(a+.024),1.086,.142*sin(a+.024)],[.206*cos(a),1.24,.15*sin(a)]],[.005,.004,.001],0x294861)
    }
    oval(-.085,1.016,-.15,.032,.035,.019,0x693728)
    for(const s of [-1,1]){
      tube([[-.082,1.015,-.166],[-.106,.956,-.156],[-.112+s*.018,.883,-.157],[-.12+s*.021,.827,-.155]],[.012,.012,.008,.003],belt)
    }
    oval(-.123,.812,-.161,.019,.029,.008,0x739889)
    bone(head)
    for(const s of [-1,1]){
      tube([[0,1.63,-.092],[s*.06,1.547,-.11],[s*.087,1.453,-.117],[s*.129,1.384,-.158]],[.022,.016,.013,.004],trim,6)
    }
  }
  // Portrait in the same frame as the costume. The eyes and brows follow
  // the curve of the face, visible in profile as well as head-on.
  const idio=random((spec.seed||8)*479+7)
  const narrow=spec.sitter==='bai'||spec.sitter==='wang'
  const jaw=(lady?.93:narrow?.9:spec.sitter==='yuan'?1.11:1)+.16*(idio()-.5)
  const arch=.004*(idio()-.5),smile=.002+.005*idio()
  // Append the lid after the armatures used by hand props. Y scale is
  // relative to the lash line. A blink leaves a very thin brush stroke.
  const lid=mid?joint(head,0,1.531,.122):null
  if(lid)lid.obj.name='眼睑'
  bone(head)
  const headStart=indices.length
  if(feature){
    // The detailed head already includes its neck down to the lining.
    bone(body)
    cloth([[1.368,.051,.048,0,.018,.56],[1.426,.05,.046,0,.018,.82],
      [1.497,.046,.044,0,.015,.67]],skin,20)
    bone(head)
  }
  // Never store two full sets of tiny features for the same person.
  const fineFace=near&&!(feature&&window.ShanPortrait)
  const chin=xyz.length
  const cheeks=[
    [1.431,.014,.023,0,.083,.68],[1.441,.039*jaw,.041,0,.074,.82],
    [1.457,.055*jaw,.056,0,.062,.95],[1.47,.061*jaw,.066,0,.055],
    [1.489,.071,.078,0,.046],[1.508,.079,.086,0,.039],
    [1.519,.082,.09,0,.037],[1.533,.083,.092,0,.033,.96],
    [1.548,.083,.096,0,.032],[1.57,.081,.094,0,.032,.95],
    [1.601,.077,.087,0,.027,.79],[1.641,.046,.05,0,.009,.68]]
  cloth(cheeks,skin,fineFace?28:mid?16:6)
  if(mid)for(let i=chin;i<xyz.length;i+=3){
    const u=abs(xyz[i]),y=xyz[i+1],z=xyz[i+2]
    if(z<.067)continue
    const patch=(x0,y0,w,h)=>Math.exp(-(((u-x0)/w)**2+((y-y0)/h)**2))
    const flush=patch(.048,1.508,.028,.017),eye=patch(.033,1.532,.022,.011)
    const labial=patch(0,1.474,.022,.009)
    xyz[i+2]+=.0034*flush-.0031*eye+.0018*labial
    rgb[i]*=1+.052*flush-.12*eye
    rgb[i+1]*=1-(lady?.29:.15)*flush-.21*eye-.12*labial
    rgb[i+2]*=1-.13*flush-.17*eye-.08*labial
  }
  cloth([[1.467,.056,.066,0,-.011],[1.515,.085,.086,0,.004],[1.577,.089,.092,0,.014],
    [1.625,.091,.102,0,.031],[1.664,.047,.054,0,.014],[1.68,.014,.02,0,.029]],hair,fineFace?15:mid?9:6)
  if(mid){
    cloth([[1.49,.007,.005,0,.124,.54],[1.494,.015,.009,0,.129,.86],
      [1.501,.011,.013,0,.131],[1.511,.009,.01,0,.129],[1.534,.007,.008,0,.122],
      [1.548,.009,.006,0,.121]],skin,fineFace?12:6)
    for(const s of [-1,1]){
      oval(.081*s,1.507,.038,.014,.027,.016,skin,fineFace?6:4)
      tube([[.073*s,1.596,.081],[.075*s,1.548,.077],[.072*s,1.481,.066]],[.011,.008,.001],hair,4)
      tube([[.011*s,1.551,.129],[.025*s,1.555,.126],[.042*s,1.556+arch,.118],[.059*s,1.549+arch,.101]],
        [.0009,lady?.002:.0032,.0021,.00035],hair,5)
      bone(lid)
      tube([[.015*s,1.53,.125],[.026*s,1.536,.123],[.036*s,1.536,.12],
        [.047*s,1.533,.112],[.053*s,1.534,.106]],[.00065,.0016,.00185,.00125,.00038],coal,5)
      if(fineFace)tube([[.017*s,1.53,.124],[.028*s,1.531,.121],[.038*s,1.532,.1175],[.049*s,1.532,.109]], [.0007,.0041,.0038,.0007],0xe2c4a6,5)
      oval(.031*s,1.531,.122,.00525,.0049,.00325,0x362526,fineFace?8:5)
      if(fineFace){
        oval(.031*s-.0017,1.533,.125,.0011,.00096,.001,cream,5)
        tube([[.017*s,1.53,.126],[.03*s,1.527,.123],[.045*s,1.53,.114]],.00067,0x965d48,4)
      }
      bone(head)
      if(fineFace){
        oval(.009*s,1.495,.136,.003,.0013,.0013,0x935d48,5)
        tube([[.016*s,1.537,.126],[.032*s,1.54,.121],[.052*s,1.537,.107]],.00066,0xb27855,4)
        if(lady){
          tube([[.083*s,1.488,.042],[.086*s,1.461,.042]],.002,gold,4)
          oval(.086*s,1.46,.042,.005,.009,.006,0xa1c0af,5)
        }
      }
      if(beard)tube([[.002*s,1.488,.128],[.021*s,1.484,.12],[.036*s,1.476,.11],[.046*s,1.455,.095]],[.003,.005,.004,.001],hair,4)
    }
    tube([[-.023,1.472+smile,.118],[-.008,1.474,.123],[0,1.473,.124],[.008,1.474,.123],[.023,1.472+smile,.118]],
      [.0006,.0026,.0022,.0026,.0006],lady?0x9d402e:0x834733,5)
    if(fineFace)tube([[-.017,1.471,.119],[0,1.468,.123],[.017,1.471,.119]],[.0008,.0026,.0008],lady?0xc05f4c:0xab6651,5)
  }
  if(beard&&spec.sitter!=='wang'){
    const h=spec.grey?.112:.063
    cloth([[1.444-h,.003,.005,.005,.105],[1.424,.026,.021,0,.101],
      [1.448,.042,.019,0,.097],[1.46,.024,.012,0,.108]],hair,fineFace?13:6,.002)
    if(fineFace)for(const s of [-1,1])tube([[s*.068,1.489,.077],[s*.051,1.455,.092],[s*.021,1.433,.104]],[.001,.006,.01],hair,5)
  }
  // Street figures keep their compact mesh. Vary the whole face including
  // the eyelids and whiskers once, so the silhouette stays stable in motion.
  if(mid&&!feature){
    const profile=random((spec.seed??8)*8317+31)
    const cheek=.155*(profile()-.5),length=.145*(profile()-.5)
    const nose=.015*(profile()-.5),chinDepth=.016*(profile()-.5)
    const eyes=.14*(profile()-.5),browLift=.005*(profile()-.5)
    for(let i=chin;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
      const face=limit((z-.018)/.068)*limit((1.582-y)/.031)
      const middle=limit(1-abs(y-1.531)/.026)
      const bridge=limit(1-abs(x)/.023)*limit(1-abs(y-1.505)/.04)
      const lower=limit((1.49-y)/.037)
      xyz[i]=x*(1+face*(cheek+eyes*middle))
      xyz[i+1]+=face*(length*(y-1.531)+browLift*limit(1-abs(y-1.554)/.014))
      xyz[i+2]+=face*(nose*bridge+chinDepth*lower)
    }
  }
  const headEnd=indices.length
  if(feature&&spec.sitter==='guest'){
    // The listener wears his hair up under a crossed band. Carry the
    // dark sweep down behind the ears so the knot reads in profile.
    const hairInk=0x24212a,clothInk=0x3a3538
    const rows=[
      [1.575,.087,.105,.011],[1.583,.093,.116,.013],
      [1.59,.094,.117,.013],[1.603,.094,.116,.009],
      [1.608,.094,.115,.008],[1.612,.093,.112,.006],
      [1.641,.086,.102,.001],[1.663,.066,.077,-.013],
      [1.679,.038,.044,-.026],[1.683,.022,.026,-.028]]
    const N=40
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z]=rows[i],o=xyz.length/3
      for(let j=0;j<N;j++){
        const a=tau*j/N,t=i/(rows.length-1),x=cos(a),front=sin(a)
        const line=sin(16*a+2*t)+.65*sin(9*a-4*t)
        const h=(.041*min(0,front)+.012*x-.009*abs(x))*(1-t)
        const c=i<5?clothInk:hairInk
        v(w*x,y+h,z+d*front,c,(i===2||i===4?.62:1.09)*(1+.16*line))
      }
      if(i)stitch(o-N,N)
    }
    cloth([[1.666,.032,.031,0,-.026],[1.678,.037,.039,0,-.031,.9,0x695045],
      [1.685,.033,.037,0,-.031,.86,0x8b6546],[1.697,.045,.041,0,-.034],
      [1.721,.044,.048,0,-.04],[1.739,.036,.04,0,-.042],[1.746,0,0,0,-.04]],hairInk,24,.001)
    tube([[-.079,1.687,-.034],[.002,1.697,-.036],[.067,1.706,-.036]],[.002,.004,.004],0x9b8661,7)
    oval(.068,1.706,-.036,.009,.006,.006,0xacb195,8)
    for(const s of [-1,1]){
      tube([[0,1.585,-.099],[.026*s,1.556,-.114],[.041*s,1.496,-.117],
        [.06*s,1.424+.029*s,-.13]],[.019,.016,.012,.004],clothInk,5)
    }
  }else if(feature){
    // Soft head wrap with an offset knot, a rolled band and folded tails.
    const c=spec.hatColor??(hat==='cap'?0x262330:0x283336)
    const tall=spec.sitter==='bai'
    const rise=hat==='cap'?.02:0,N=38
    const rows=tall?[
      // The tilted crown leans away from the brow. Its folded band sweeps
      // up to the knot, leaving the centre of the forehead in the light.
      [1.585,.082,.099,.009],[1.586,.092,.117,.014],
      [1.591,.096,.119,.015],[1.6,.097,.118,.014],[1.607,.097,.117,.014],
      [1.61,.098,.118,.014],[1.614,.097,.116,.014],[1.65,.094,.111,.006],
      [1.666,.092,.108,-.004],[1.679,.088,.104,-.017],[1.707,.086,.091,-.034],
      [1.719,.082,.087,-.039],[1.727,.064,.068,-.041],
      [1.73,.045,.051,-.042],[1.733,0,0,-.043]
    ]:[[1.589,.091,.11,.014],[1.592,.096,.114,.014],
      [1.598,.097,.116,.014],[1.612,.095,.116,.013],[1.62,.096,.115,.012],
      [1.636,.092,.111,.009],[1.662,.078,.096,-.002],
      [1.67+rise,.065,.076,-.019],[1.679+rise,.048,.057,-.026],[1.68+rise,.001,.001,-.027]]
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z]=rows[i],o=xyz.length/3
      for(let j=0;j<N;j++){
        const a=tau*j/N,t=i/(rows.length-1),k=sin(a*5+3*t)+.42*sin(a*11-5*t)
        const taper=min(1,w/.087)
        const seam=taper*(tall?.006*cos(a-t*3)+.003*sin(a*2+t*7)-.021*t*sin(a):
          .006*cos(a+t*3)+.003*sin(a*3+t*5))
        const fold=taper*k
        v((w+.0024*fold)*cos(a),y+seam,z+(d+.0023*fold)*sin(a),c,
          (i===1||i===4?.7:1.07)*(.93+.17*fold))
      }
      if(i)stitch(o-N,N)
    }
    oval(0,1.608,-.092,.038,.025,.03,c,12)
    for(const s of [-1,1]){
      const along=[[0,1.614,-.098],[.037,1.61,-.116],[.08,1.591,-.125],
        [.113,1.553,-.132],[.132,1.508+.019*s,-.143],[.14,1.494+.023*s,-.144]]
      for(let i=0;i<along.length;i++){
        const [x,y,z]=along[i],o=xyz.length/3
        for(let j=0;j<8;j++){
          const a=j*PI/4,fold=cos(a)*(tall?.023-i*.001:.015-i*.0014)
          v(s*(x+fold),y+fold*.55,z+.005*sin(a)+fold*.38,c,1+.21*sin(3*a))
        }
        if(i)stitch(o-8,8)
      }
    }
  }else if(hat==='straw'){
    cloth([[1.58,.093,.111,0,.02,.63],[1.603,.269,.276,0,.022,.68],
      [1.621,.267,.276,0,.022],[1.723,.078,.082,0,.026],[1.75,.016,.019,0,.026]],hemp,near?22:mid?13:7)
    if(mid){
      hem(1.607,.272,.279,leather,0,.022,.009,near?22:13)
      for(const s of [-1,1])tube([[s*.11,1.63,.077],[s*.076,1.493,.059],[0,1.426,.08]],.003,leather,4)
      if(near)for(let j=0;j<14;j++){
        const a=tau*j/14
        tube([[.27*cos(a),1.622,.02+.28*sin(a)],[.02*cos(a),1.752,.025+.02*sin(a)]],.0028,bamboo,3)
      }
    }
  }else if(hat==='bun'){
    oval(0,1.666,-.018,.082,.076,.079,hair,near?11:6)
    if(mid){
      oval(0,1.734,-.012,.053,.037,.052,hair,7)
      tube([[-.127,1.662,-.014],[.12,1.699,-.014]],.004,gold)
      oval(.108,1.696,-.013,.021,.018,.02,0xc67b51,6)
      hem(1.692,.076,.08,0x88452c,0,-.017,.013)
      for(const s of [-1,1]){
        tube([[0,1.632,.124],[.052*s,1.61,.117],[.079*s,1.565,.074]],[.014,.02,.01],hair)
        tube([[s*.021,1.639,-.066],[s*.029,1.505,-.083],[s*.06,1.384,-.122],[s*.069,1.31,-.16]],[.009,.009,.007,.001],trim,4)
      }
    }
  }else{
    const cap=hat==='cap'
    const color=spec.hatColor??(cap?black:choose([0x49392f,0x39454a,0x887753,0x463d39]))
    cloth([[1.56,.092,.108,0,.02],[1.588,.109,.117,0,.017],[1.631,.106,.118,0,.02],
      [cap?1.695:1.659,.083,.096,0,.008],[cap?1.719:1.675,.042,.055,0,.006],
      [cap?1.72:1.678,0,0,0,.006]],color,near?16:mid?10:6,.003)
    if(!cap)oval(0,1.674,-.009,.049,.041,.052,hair,near?9:5)
    if(mid){
      hem(1.592,.117,.125,cap?coal:trim,0,.017,.012)
      for(const s of [-1,1]){
        if(cap&&ctx.era!==3)tube([[.062*s,1.599,-.074],[.145*s,1.567,-.119],[.232*s,1.576,-.15]],[.019,.014,.008],black,5)
        else tube([[.021*s,1.611,-.093],[.072*s,1.555,-.11],[.11*s,1.51,-.141]],[.018,.013,.004],color,4)
      }
    }
  }

  // The seated pair rest their hands together inside the sleeves. Form
  // both bent arms around a shoulder, elbow and cuff; keep the deep fold
  // outside the thighs. Their weight follows the breathing chest.
  function nestedSleeves(){
    bone(body)
    const guest=spec.sitter==='guest',ink=guest?0x6b3621:0x1a4858
    const N=36
    for(const s of [-1,1]){
      const outer=guest?s===1:s===-1
      const r=s>0?.012:-.012
      const rings=[
        [.151,1.39,.018,.026,.031],[.175,1.35,.019,.059,.057],
        [.192,1.31,.027,.082,.083],[.215,1.281,.045,.093,.094],
        [.232,1.217,.067,.092,.103],[.241,1.156,.096,.09,.113],
        [.247,1.127,.145,.102,.118],[.236,1.113,.193,.105,.109],
        [.21,1.119,.226,.095,.1],[.169,1.131,.258,.09,.098],
        [.118,1.147+r,.286,.091,.102],[.072,1.157+r,.303,.093,.101],
        [.038,1.16+r,.311,.092,.104],[.031,1.16+r,.312,.093,.105],
        [.022,1.16+r,.315,.092,.105],[.02,1.16+r,.315,.084,.096],
        [.027,1.16+r,.314,.077,.09]]
      const path=rings.map(([x,y,z],j)=>{
        const bend=limit((j-5)/6),cuff=limit((j-8)/4)
        // Tuck the narrower cuff into its partner along a common axis.
        const reach=s*(x*stout-cuff*(outer?.033:.061))
        const seam=bend-cuff
        // The guest settles his sleeves across one knee, with one elbow
        // nearer the table. The poet holds his arms near his chest.
        if(guest)return P(reach-.071*bend,y-r*cuff+.027*bend-.023*s*seam,z+.061*bend-.027*s*seam)
        return P(reach+.014*bend,y-r*cuff-.015*limit((j-2)/3)*(1-bend),z-.012*s*seam)
      })
      const u=P(1,0,0),b=P(),tangent=P(),point=P(),inside=P()
      for(let j=0;j<path.length;j++){
        const o=xyz.length/3,k=j/(path.length-1)
        tangent.subVectors(path[min(j+1,14)],path[min(max(j-1,0),13)]).normalize()
        u.addScaledVector(tangent,-u.dot(tangent)).normalize()
        b.crossVectors(tangent,u)
        // Compress the inside of the elbow before successive rings meet.
        inside.set(-s,.86,1-j/8)
        inside.addScaledVector(tangent,-inside.dot(tangent)).normalize()
        for(let i=0;i<N;i++){
          const a=tau*i/N,f=sin(6*a+k*4+s)+.41*sin(11*a+sin(5*k)+.5)
          const fold=(.004+.006*sin(k*PI))*f
          const size=(guest?.84:1)*(1+(outer?.094:-.29)*limit((j-9)/3))
          point.copy(path[j]).addScaledVector(u,(rings[j][3]*size+fold)*cos(a))
            .addScaledVector(b,(rings[j][4]*size+fold)*sin(a))
          const tuck=limit(1-abs(j-6)/4)*max(0,inside.dot(point)-inside.dot(path[j]))
          point.addScaledVector(inside,-.48*tuck)
          const outside=limit((abs(point.x)-.125)/.136)
          point.y-=outside*.058*limit((1.266-point.y)/.188)+.024*limit((j-6)/6)
          const c=j>=15?ink:j===14?cream:j>=12?trim:coat
          v(point.x,point.y,point.z,c,(.93+.195*f)*(.93+.095*sin(a*3+.73*k))*(1-4*tuck))
        }
        if(j)stitch(o-N,N)
      }
    }
  }

  // Wide sleeves bend through a shared elbow ring. Hands are short tapered
  // palms with separately modelled fingers in the foreground.
  if(folded)nestedSleeves()
  else for(const {s,arm,elbow,wrist} of sides){
    const x=arm.x,r=work?.082:lady?.109:.116
    cloth([[.808,r,r*.92,x,0,.76],[.837,1.05*r,r,x,0,.9],[.976,r*1.07,r,x],
      [1.067,r,r,x],[1.135,r*.92,r*.86,x],[1.261,.094,.091,x],
      [1.342,.083,.079,x-s*.011],[1.384,.036,.051,x-s*.032]],coat,near?12:mid?8:5,.005,
      (_x,y)=>bone(arm,elbow,limit((1.132-y)/.134)))
    bone(elbow)
    hem(.798,r*1.086,r*1.05,trim,x,0,.042,near?12:7)
    if(mid){
      hem(.838,r*1.14,r*1.075,cream,x,0,.009)
      cloth([[.799,r*1.04,r,x,0,.52],[.813,r*.85,r*.8,x,0,.34],[.855,.034,.035,x,0,.18]],trim,near?12:7)
      hem(.785,.035,.041,cream,x,0,.052,7)
    }
    bone(wrist)
    const grip=spec.pole||(porter&&s===1)
    cloth([[near?.716:.691,.014,near?.032:.023,x,.014,.82],[.73,.02,.041,x,.011],
      [.766,.027,.044,x,.006],[.804,.025,.031,x],[.843,.029,.027,x]],skin,near?8:5)
    if(mid){
      tube([[x-.005*s,.773,.025],[x-.024*s,.751,.044],[x-.03*s,.735,.053],[x-.026*s,.718,.059]],
        [.015,.013,.010,.007],skin,near?7:4)
      if(near)for(let j=0;j<4;j++){
        const z=-.018+.019*j,length=[.052,.066,.071,.064][j]
        const curl=grip?1:.22+.084*(3-j)
        tube([[x,.734,z],[x-.007*s,.718,z],[x-.014*s,.72-.48*length,z],
          [x-s*(.012+.031*curl),.72-(.88-.39*curl)*length,z+.001*j],
          [x-s*(.009+.041*curl),.72-(1.14-.9*curl)*length,z+.002*j]],
          [.0106,.0096,.0086,.0077,.0057],skin,6)
      }
    }
  }

  // Bamboo shoulder pole with suspended woven panniers.
  if(porter){
    bone(body)
    const x=.17*stout
    tube([[x,1.315,-.76],[x,1.383,-.43],[x,1.426,0],[x,1.375,.43],[x,1.31,.76]],[.017,.025,.03,.024,.016],bamboo,near?7:4)
    for(const s of [-1,1]){
      const z=.711*s
      for(const j of [-1,1])tube([[x,1.319,z],[x+j*.194,.693,z]],.009,hemp,4)
      cloth([[.37,.13,.154,x,z,.6],[.398,.145,.162,x,z,.95],[.679,.199,.209,x,z],[.683,.188,.192,x,z],[.64,0,0,x,z,.43]],hemp,near?11:7)
      hem(.665,.207,.216,leather,x,z,.023,9)
      if(mid){
        for(let j=0;j<(near?5:2);j++)hem(.422+.04*j,.157+.008*j,.18+.006*j,bamboo,x,z,.009,10)
        for(let j=0;j<(near?10:4);j++){
          const a=j*2.39,w=sqrt(j)*.046
          oval(x+cos(a)*w,.69-.005*j,z+sin(a)*w,.053,.05,.052,s===1?0xc68735:0x61703b,near?5:4)
        }
      }
    }
  }
  if(role==='vendor'){
    bone(body)
    cloth([[.932,.214,.166,0,.27,.72],[.953,.226,.172,0,.27],[.957,0,0,0,.27]],bamboo,mid?14:8)
    hem(.933,.222,.169,leather,0,.27,.018,mid?14:8)
    for(let j=0;j<(mid?7:3);j++){
      const a=j*2.39,d=.054*sqrt(j)
      oval(d*cos(a)*1.04,.986,.275+d*sin(a)*.76,.044,.034,.045,
        spec.fruit?0xd5953f:cream,mid?5:4)
    }
  }
  const geometry=new T.BufferGeometry()
  for(const [key,a] of [['position',xyz],['color',rgb]])geometry.setAttribute(key,new T.Float32BufferAttribute(a,3))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  // Put the small head last. Close views keep the same body and hat and
  // exclude only these triangles, including in the shadow pass.
  let portrait
  if(feature&&window.ShanPortrait){
    const face=indices.splice(headStart,headEnd-headStart),end=indices.length
    indices.push(...face)
    const full=indices.length
    portrait=window.ShanPortrait(T,spec.sitter,head.obj,[0,.099,.081],
      active=>geometry.setDrawRange(0,active?end:full))
  }
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const mesh=new T.SkinnedMesh(geometry,feature?woven(T):clay(T))
  mesh.castShadow=mid;mesh.receiveShadow=true
  mesh.add(hips.obj);mesh.bind(new T.Skeleton(joints))
  mesh.boundingSphere=new T.Sphere(P(0,.915,0),1.44)
  root.add(mesh);root.scale.setScalar(spec.scale||1)
  mesh.addEventListener('removed',()=>mesh.skeleton.dispose())
  const phase=spec.phase??rnd()*tau,tempo=spec.pace||5.18
  // Two-link arm reaching in its own shoulder plane. Targets are expressed
  // in the chest's rest frame, so the hands travel with the torso.
  function reach(limb,x,y,z){
    const {arm,elbow,wrist}=limb,dx=x-arm.x,dy=arm.y-y,h=Math.hypot(dx,z)
    const len=.285,reach=.328
    const bend=Math.acos(limit((dy*dy+h*h-len*len-reach*reach)/(2*len*reach),-.99,.999))
    const raise=Math.atan2(h,dy)-Math.atan2(reach*sin(bend),len+reach*cos(bend))
    arm.obj.rotation.set(-raise,Math.atan2(dx,z),0,'YXZ')
    elbow.obj.rotation.set(-bend,0,0)
    wrist.obj.rotation.set(0,0,0)
  }
  let look=0,pitch=0,grade=0
  const blinkPeriod=3.43+idio()*2.65,delay=idio()*blinkPeriod
  const lookPhase=idio()*tau
  // One forward step is pace * .18 world units per second at scale 1.
  // Hold the foot against that velocity in stance. In swing, match the
  // velocity at both ends to avoid a backward kick at heel strike.
  const smooth=x=>(x=limit(x),x*x*(3-2*x))
  function footTarget(side,cycle,walk){
    const k=(cycle+(side.s===1?0:.5))%1
    const u=limit((k-.555)/.445)
    const lead=.18*tau*(.2775-k+smooth(u))
    const roll=.28*Math.exp(-(((k-.596)/.085)**2))-.113*Math.exp(-(((k-.953)/.057)**2))
    side.z=walk*lead
    side.roll=walk*roll
    side.height=(.068*sin(PI*u)**2*(1.27-.54*u)+max(.149*roll,-.079*roll))*walk
  }
  let blink=0
  function pose(t,walking=false,action=0){
    const walk=seated?0:limit(+walking||0),alarm=limit(+action||0)
    const w=t*tempo+phase,r=t*1.83+phase
    const cycle=((w/tau)%1+1)%1,motion=cos(w-.168),breath=sin(r)
    if(lid){
      const beat=((t+delay)%blinkPeriod+blinkPeriod)%blinkPeriod
      const closed=beat<.063?smooth(beat/.063):1-smooth((beat-.063)/.108)
      blink=closed
      lid.obj.scale.y=1-.925*closed
    }
    const tilt=spec.pole?.045*sin(t*1.67+phase):0
    const sway=.023*sin(w-.13)*walk,twist=-.056*motion*walk
    let drop=.012+.018*walk
    if(walk)for(const side of sides){
      footTarget(side,cycle,walk)
      // Targets are fixed in the path's frame. Compensate for both
      // displacement and yaw of the hip before computing knee flexion.
      side.x=.095*side.s*(1-cos(twist))-sway
      side.z+=.095*side.s*sin(twist)
      drop=max(drop,.91-.075-side.height-sqrt(.822**2-side.z**2-side.x**2))
    }
    hips.obj.position.set(sway,.91-(seated?.416:drop),0)
    hips.obj.rotation.y=twist
    body.obj.rotation.set(.03+.036*walk+.092*alarm+tilt+.009*breath+(porter?.043:0),
      .135*cos(w-.39)*walk+.023*sin(r*.73)+look*.35,-.022*sin(w-.22)*walk-(porter?.045:0),'YXZ')
    const glance=.106*Math.tanh(3*sin(t*.82+lookPhase))*(1-.54*alarm)
    head.obj.rotation.set(.036+.027*cos(r*.61)-tilt+.146*alarm+pitch,
      look*.66+glance+.023*sin(r)-.063*motion*walk,-.011*breath,'YXZ')
    for(const side of sides){
      const {s,leg,shin,foot,arm,elbow,wrist}=side
      const step=s*cos(w-.46)
      const z=walk?side.z:0
      const vertical=.91-drop-.075-(walk?side.height:0)
      const lean=walk?Math.atan2(side.x,vertical):0
      const down=walk?Math.hypot(vertical,side.x):vertical
      const flex=walk?Math.acos(limit((down*down+z*z-.411**2-.412**2)/(2*.411*.412),-.99,.99999)):0
      const a=-Math.atan2(z,down)-Math.atan2(.412*sin(flex),.411+.412*cos(flex))
      leg.obj.rotation.set(seated?-PI/2:a,-twist,lean,'YZX')
      shin.obj.rotation.x=seated?PI/2:flex
      const slopeX=grade*cos(root.rotation.y),slopeZ=grade*sin(root.rotation.y)
      const run=.036-.411*(sin(a)+sin(a+flex))
      leg.obj.position.y=grade ? slopeX*.095*s+slopeZ*run : 0
      foot.obj.rotation.set(seated?0:-a-flex,0,Math.atan(slopeX)-lean)
      if(walk||slopeZ)foot.obj.rotateX((walk?side.roll:0)-Math.atan(slopeZ))
      if(folded)continue
      if(spec.pole){
        const q=sin(t*1.67+phase)
        reach(side,s*.175,s===1?1.494:.894,.339+.046*q)
      }else if(role==='vendor'){
        reach(side,s*.156,.914,.258)
      }else if(porter&&s===1){
        reach(side,.173*stout,1.369,.416)
      }else if(lady&&seated){
        reach(side,s===1?.136:-.062,s===1?1.363:1.087,s===1?.284:.302)
      }else if(spec.react&&spec.bridge&&s===-1){
        reach(side,-.207,1.012,.435)
      }else if(!work&&!spec.roaming&&!spec.react&&s===-1){
        reach(side,-.049,1.093,.245)
      }else{
        const call=s===1?alarm:0
        const spread=work?.129:.235
        const relaxed=-.05+.242*step*walk+.031*sin(r+s)
        arm.obj.rotation.set(mix(relaxed,-2.128+.231*sin(4.3*t+phase),call)-.28*(alarm-call),
          mix(.046*s,.143,call),s*(spread+.22*call),'YXZ')
        elbow.obj.rotation.set(mix(-.215-(.119-.088*step)*walk,-.64-.127*sin(t*4.3+phase),call)-.4*(alarm-call),0,0)
        wrist.obj.rotation.set(-.042+.128*call*sin(7.8*t),.07*s,.016*s+call*.34*sin(t*6.7))
      }
    }
  }
  function hands(){
    root.updateWorldMatrix(true,true)
    return [sides[1],sides[0]].map(({wrist})=>P(0,-.071,.008).applyMatrix4(wrist.obj.matrixWorld))
  }
  function gaze(x,y=0,g=0){look=limit(x,-1.23,1.23);pitch=limit(y,-.47,.54);grade=g}
  pose(0)
  const attend=portrait&&((close,x,y,emotion)=>portrait(close,blink,x,y,emotion))
  return {root,pose,hands,gaze,mesh,attend,head:head.obj}
}
window.cityActor=cityActor

function buildLives(ctx){
  const steps=buildLives.prepare(ctx)
  let state
  do{state=steps.next()}while(!state.done)
  return state.value
}
buildLives.prepare=function* prepare(ctx){
  const {T,scene,deck}=ctx,night=ctx.era===3,rnd=random(ctx.seed||4123)
  const cast=[],stage=new T.Group();stage.name='两岸与桥头'
  scene.add(stage)
  function castAt(x,z,yaw,role,color,detail,opts={}){
    const scale=opts.scale??(.915+.115*rnd())
    const pace=opts.pace??(4.56+rnd()*1.28)
    const spec={seed:floor(rnd()*900000),color:color??robes[floor(rnd()*robes.length)],detail,role,pace,scale,...opts}
    const a=cityActor(ctx,spec)
    const y=opts.bridge?deck(x):opts.floor??1.15
    a.root.position.set(x,y,z);a.root.rotation.y=yaw
    stage.add(a.root)
    const item={a,x,y,z,yaw,spec,react:opts.react||0,delay:rnd()*.31,step:rnd()*tau,depth:detail,last:-99}
    cast.push(item)
    return item
  }
  function watcher(x,z,yaw,role,c,detail,opts={}){
    return castAt(x,z,yaw,role,c,detail,{...opts,bridge:true})
  }
  const hero=watcher(1.5,1.77,-.082,'scholar',0x325674,2,{
    scale:1.036,girth:1.067,hat:'scarf',hatColor:0x253744,sash:0x6d4631,trim:0x263c50,
    react:1,name:'桥上 · 蓝衣看客'
  })
  // Keep the centre of the bridge and the route at x=11.2 completely free.
  // Neighbours notice the obstruction in succession instead of waving as one.
  yield 'hero'
  const audience=[
    [-9.22,.26,'hand',0xa26247,.34],[-6.61,-.37,'lady',0x9a4b43,.22],
    [-5.72,.31,'scholar',0x58644d,.22],[-3.11,.28,'hand',0xb19568,.93],
    [-2.19,-.08,'scholar',0x574333,.44],[-.62,.34,'lady',0x98403a,.41],
    [2.59,-.5,'hand',0x957054,.91],[3.69,.27,'scholar',0x4d6867,.38],
    [6.87,-.51,'hand',0xbdb193,.68],[8.12,-.41,'lady',0x81443e,.23]
  ]
  for(const [x,angle,role,c,react] of audience){
    if(night&&abs(x)>4)continue
    watcher(x,1.73+rnd()*.14,angle,role,c,abs(x)<3.5?2:1,
      {react,grey:x===-2.19,hat:role==='lady'?'bun':role==='hand'?'scarf':'cap'})
  }
  yield 'audience'
  for(const [x,z,yaw,role,c] of [
    [-10.21,-1.55,2.25,'hand',0x53736e],[-7.35,-1.76,3.1,'lady',0xb59870],
    [-6.42,-1.59,-2.3,'scholar',0x754d38],[-3.76,-1.62,.11,'vendor',0x875741],
    [-2.69,-1.36,-1.64,'scholar',0x375651],[.56,-1.68,2.47,'hand',0xbda475],
    [3.14,-1.58,1.26,'hand',0x534638],[4.71,-1.046,2.6,'lady',0x506e68],
    [6.49,-1.36,-2.14,'hand',0x9d7145],[8.55,-1.036,2.86,'scholar',0x3e4c6d],
    [10.38,-1.32,-2.1,'hand',0x87704e]
  ]){
    if(night&&x<0)continue
    watcher(x,z,yaw,role,c,1,{fruit:x<0,grey:x===8.55})
  }

  // A track is traversed in both directions with a short pivot at either
  // end. The turn is outside camera lanes. Each walker owns a disjoint strip.
  function walk(axis,a,b,cross,role,detail,opts={}){
    const bridge=axis==='x',x=bridge?a:cross,z=bridge?cross:a
    const item=castAt(x,z,0,role,null,detail,{...opts,bridge,roaming:true})
    const period=2*(b-a)/(item.spec.pace*.18*item.spec.scale)
    item.track={a,b,cross,bridge,period,phase:opts.start??rnd()}
  }
  yield 'watchers'
  walk('x',-11.44,-4.72,.78,'porter',1,{hat:'straw',start:.73})
  walk('x',-3.22,2.41,-.682,'hand',1,{start:.18,hat:'scarf'})
  walk('x',4.3,10.52,.77,'scholar',1,{start:.62})
  // On the near bank two lanes pass between the landing and the awnings.
  // Bundles project fore and aft, so a separate lane is reserved for porters.
  walk('z',5.45,20.82,9.86,'porter',2,{hat:'straw',start:.255,pace:4.55})
  walk('z',22.97,43.05,9.91,'scholar',1,{start:.075})
  walk('z',4.45,14.18,10.63,'lady',2,{start:.777,pace:4.5})
  yield 'porters'
  walk('z',15.36,26.48,10.63,'hand',2,{start:.16})
  walk('z',28.1,48.88,10.63,'vendor',1,{fruit:true})
  walk('z',-26.61,-4.65,10.65,'porter',1,{hat:'straw'})
  walk('z',-46.91,-29.01,10.05,'hand',0)
  walk('z',-19.5,-4,9.84,'scholar',1)
  for(const dir of [-1,1]){
    yield 'walk'
    const range=(a,b)=>dir>0?[a,b]:[-b,-a]
    walk('z',...range(4.84,23.8),-10.21,'porter',1,{hat:'straw'})
    walk('z',...range(4.13,17.26),-11.25,'hand',1)
    walk('z',...range(25.79,48.84),-10.6,'scholar',0)
    for(const bank of [-1,1]){
      yield 'crowd'
      let k=0
      for(const value of [5.38,9.29,14.49,18.8,24.24,29.66,37.82,48.3,58.71]){
        let z=(value+rnd()*1.72)*dir;const role=['hand','vendor','scholar','lady','hand','vendor','hand','scholar','lady'][k]
        const close=bank===1&&dir===1&&value<25
        const detail=close&&value<17?2:value<15?1:0
        const edge=k%3===0&&!(close&&value<8)
        const x=bank*(edge?8.97:12.285+rnd()*.18)
        if(edge&&ctx.solids?.some(([lo,hi,f,b])=>x>=lo-.25&&x<=hi+.25&&z>=f-.4&&z<=b+.4))z+=1.4*dir
        const yaw=-bank*PI*.5+(rnd()-.5)*1.21
        k++
        if(night&&k%2)continue
        castAt(x,z,yaw,role,null,detail,{react:edge&&abs(z)<18?.21:0,fruit:k%2===0,
          hat:role==='lady'?'bun':role==='scholar'?'cap':k%3===1?'scarf':'straw'})
      }
    }
  }

  // Merchants of the outer city use the same figures as the crossing.
  // Their routes are measured along the quay or the road through a gate.
  for(const {from,to,heading,role,depth,dress} of ctx.portPeople||[]){
    if(cast.length%12===0)yield 'people'
    const [x,floor,z]=from
    const item=castAt(x,z,heading,role,null,depth,{...dress,floor,roaming:!!to})
    if(!to)continue
    const distance=Math.hypot(to[0]-x,to[2]-z)
    const period=2*distance/(item.spec.pace*.18*item.spec.scale)
    item.track={a:0,b:distance,period,phase:dress.start??rnd(),to}
  }

  // One instanced soft contact patch, tangent to the planks beneath each
  // figure. Real directional shadows are supplied by the city's renderer.
  const size=48,alpha=new Uint8Array(size*size*4)
  for(let j=0;j<size*size;j++){
    const r=((j%size+.5)/size*2-1)**2+((floor(j/size)+.5)/size*2-1)**2
    alpha.set([255,255,255,Math.round(162*max(0,1-r)**3)],4*j)
  }
  const map=new T.DataTexture(alpha,size,size);map.magFilter=T.LinearFilter;map.needsUpdate=true
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({color:0x352319,map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}),cast.length)
  shadow.name='足下暗影';shadow.frustumCulled=false
  shadow.instanceMatrix.setUsage(T.DynamicDrawUsage);stage.add(shadow)
  const mark=new T.Object3D()
  function update(t,delta,camera,story={}){
    const alarm=limit(story.alarm||0),mast=limit(story.mast??1)
    const danger=alarm*(.57+.43*mast)
    const boat=Number.isFinite(story.boatZ)?story.boatZ:16
    let count=0
    for(const it of cast){
      const {a,track,spec}=it,root=a.root
      let gait=0,gesture=0
      if(track){
        const {a:start,b:end,period,bridge,phase}=track
        const cycle=(t/period+phase)%1,rise=cycle<.5
        const u=rise?cycle*2:2-cycle*2,pos=mix(start,end,u)
        const edge=min(u,1-u)*(end-start)
        const turn=limit(edge/.88)
        const dir=(rise?1:-1)*turn*turn*(3-2*turn)
        const heading=(track.to?it.yaw:bridge?PI*.5:0)+(1-dir)*PI*.5
        gait=abs(dir)
        root.rotation.y=heading
        if(track.to){
          root.position.set(mix(it.x,track.to[0],u),mix(it.y,track.to[1],u),mix(it.z,track.to[2],u))
        }else if(bridge)root.position.set(pos,deck(pos),track.cross)
        else root.position.z=pos
      }
      const {x,y,z}=root.position
      const distance=camera?camera.position.distanceTo(root.position):0
      root.visible=distance<65&&distance>.35
      if(!root.visible)continue
      const slope=spec.bridge?Math.atan((deck(x+.01)-deck(x-.01))*50):0
      mark.position.set(x,y+.025,z)
      mark.rotation.set(-PI*.5,0,slope,'ZXY')
      mark.scale.set(.91,1.02,1);mark.updateMatrix()
      shadow.setMatrixAt(count++,mark.matrix)
      const interval=distance<13?0:distance<28?.055:.116
      if(t>=it.last&&t-it.last<interval)continue
      it.last=t
      let yaw=.22*sin(t*.63+it.step),tilt=.017
      if(it.react){
        const k=limit((danger-it.delay)/(1-it.delay))
        const lookAt=limit(Math.atan2(-x,Math.max(1,boat-z)),-1.3,1.3)
        const goal=spec.bridge?lookAt:it.yaw
        root.rotation.y=mix(it.yaw,goal,.48*k)
        yaw+=spec.bridge?limit(goal-root.rotation.y,-.59,.59):0
        tilt=(spec.bridge?.108:.021)+.17*k
        if(it.react>.6)gesture=k*it.react
      }
      a.gaze(yaw,tilt,spec.bridge?Math.tan(slope):0)
      a.pose(t,gait,gesture)
    }
    shadow.count=count;shadow.instanceMatrix.needsUpdate=true
  }
  update(0,0,null)
  return {update,hero:hero.a.root,root:stage}
}
window.buildLives=buildLives
})()
