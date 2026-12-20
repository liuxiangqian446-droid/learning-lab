/* The audience on the arch. Origin sits on the water below the centre of
 * the bridge. One unit of elapsed time is a second, independent of zoom. */
;(()=>{
  'use strict'
  const {PI,sin,cos,abs,min,max,hypot,atan2,floor}=Math,turn=PI*2
  const deck=x=>-25-75*(1-(x/244)**2)-23
  const grade=x=>x*150/(244**2)
  const dark='#102530',ink='#192e34',reed='#c48c48',gold='#f3c770',paper='#ffe5ac',umber='#63362a'
  const copper='#9e4931',rose='#bb3928',skin='#c0804f',face='#f4bc78',light='#fbdf9d'
  // Three separated tones per robe, so a procession still has a silhouette
  // when the whole bridge occupies the length of a hand.
  const robes=[
    ['#281f27','#9e3223','#ed6234'],['#172b32','#24616b','#84b9a5'],
    ['#45362c','#bf9a6d','#f6e4ab'],['#322224','#784837','#b67546'],
    ['#15202f','#293c52','#5e8385'],['#402426','#ae6940','#ebaa64'],
    ['#28312e','#5c7563','#a3ac78'],['#49332e','#965140','#db9073']
  ]
  const blend=(a,b,t)=>a+(b-a)*t
  const keep=q=>min(1,max(0,q))
  function mark(c,p,col,w,edge,width){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let k=2;k<p.length;){
      if(p[k]===null){c.quadraticCurveTo(p[k+1],p[k+2],p[k+3],p[k+4]);k+=5}
      else{c.lineTo(p[k],p[k+1]);k+=2}
    }
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
    else{
      c.closePath();c.fillStyle=col;c.fill()
      if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
    }
  }
  window.marketInk=function marketInk(c,t=0){
    if(!Number.isFinite(t))t=0
    const ln=(col,w,...p)=>mark(c,p,col,w)
    const fill=(col,...p)=>mark(c,p,col)
    const draw=(col,...p)=>mark(c,p,col,0,dark,.41)
    const dot=(col,x,y,a,b=a,r=0)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,turn);c.fill()
    }
    const matrix=c.getTransform(),small=matrix.d<0||hypot(matrix.a,matrix.b)<1.1
    const approach=x=>keep((254-abs(x))/34)
    function wicker(x,y,w,s,child=false){
      c.save();c.translate(x,y);c.scale(s*w,s*w)
      draw('#bd713d',-4,-3.64,4.2,-3.64,3.1,-.38,null,.61,.52,-2.9,-.16)
      fill('#74492e',.83,-3.37,4,-3.55,2.91,-.46,.11,-.22)
      if(!small){
        for(let i=-3;i<=3;i++)ln(i>0?reed:gold,.194,i,-3.54,i*.72,-.27)
        ln(umber,.287,-3.43,-1.96,null,0,-1.04,3.7,-1.88)
      }
      dot(umber,0,-3.61,4.1,.85)
      for(let i=0;i<6;i++){
        const u=i<4?(i-1.5)*1.61:(i-4.5)*1.53,v=i<4?-3.94:-4.91
        dot(child?(i%2?'#8a9850':'#cfa749'):(i%2?'#ee9736':'#d35222'),u,v,.86,.71)
        if(!small)dot(paper,u-.16,v-.32,.24,.144)
      }
      ln(gold,.37,-3.98,-3.37,null,.02,-2.62,3.99,-3.31)
      c.restore()
    }
    function pot(x,y,s,k){
      c.save();c.translate(x,y);c.scale(s,s)
      draw(k?'#3d7579':'#995239',-1.33,-4.58,-1.44,-3.84,null,-3.68,-3.03,-1.56,-.09,1.55,-.09,null,3.48,-3.48,1.38,-3.78,1.33,-4.64)
      dot('#1f3136',0,-4.52,1.54,.37)
      ln(k?'#acd5b8':gold,.392,-1.73,-3.35,null,-2.27,-2.39,-1.19,-1.466)
      ln(k?'#d6d5a2':'#bf4630',.623,-1.41,-4.33,1.47,-4.37)
      c.restore()
    }
    function head(kind,lean,bearded,turning){
      c.save();c.rotate(lean)
      if(turning)c.scale(-1,1)
      draw(skin,-1.1,-2.21,.55,-2.62,1.48,-1.48,1.45,-.94,1.91,-.341,1.46,-.253,1.247,.627,.334,.82,-.19,1.473,-1.56,.77)
      fill(face,-.072,-1.795,1.364,-1.325,1.452,-.95,1.713,-.38,1.37,-.248,1.14,.454,.28,.61,.28,-.078)
      if(bearded)fill('#342b26',.235,.113,1.48,.302,1.22,.663,1.85,1.97,.468,1.138,-.37,.085)
      fill(dark,-1.892,.24,null,-2.575,-1.502,-1.045,-2.496,null,.192,-3.299,1.436,-1.482,.224,-1.068,-.535,.043,-.595,.837)
      dot(skin,-.344,-.255,.353,.49)
      if(!small){
        ln(dark,.277,.666,-.734,1.085,-.647)
        ln(light,.206,1.455,-.966,1.763,-.403)
      }
      switch(kind){
        case 0:
          dot(dark,-.958,-2.774,.867,.931)
          ln(reed,.374,-1.714,-2.548,-.14,-2.799)
          break
        case 1:
          draw('#21383e',-1.887,-1.178,-1.942,-2.799,-.81,-3.872,.882,-3.561,1.583,-1.54)
          ln('#638384',.288,-1.867,-2.682,-.71,-3.736,.43,-3.539)
          ln(dark,.57,-1.39,-1.964,-2.628,-1.831,-3.714,-1.034)
          break
        case 2:
          draw(reed,-4.239,-1.013,null,-1.116,-2.86,-.313,-3.803,null,1.082,-2.696,4.064,-1.712,4.554,-1.329,null,1.323,-.36,-4.239,-1.013)
          fill('#865035',-.284,-3.54,.192,-1.508,3.946,-1.315)
          ln(paper,.296,-4.163,-1.163,-.304,-3.63)
          ln(gold,.359,-4.225,-.95,null,-.115,-.708,4.353,-1.32)
          break
        case 3:
          draw('#e5c492',-1.907,-1.2,-2.18,-2.594,-1.51,-3.14,.851,-2.99,1.807,-1.651,-.778,-1.961)
          ln(paper,.343,-1.991,-2.051,.418,-2.818)
          fill('#b0885f',-1.779,-2.05,-2.78,-2.199,-2.131,-1.239,-3.746,.186,-1.665,-.951)
          break
        case 4:
          dot(ink,-1.801,-1.36,1.307,1.856,-.41)
          dot(dark,-.179,-2.579,1.815,1.21)
          dot(dark,-.971,-3.717,1.213,1.034)
          ln(gold,.307,-2.53,-3.248,.501,-2.65)
          dot(rose,-2.011,-2.76,.692,.55);dot(paper,-2.114,-2.819,.218)
          break
        case 5:
          draw(dark,-2.104,-1.377,-2.457,-2.692,-1.22,-4.277,.708,-4.164,1.371,-3.163,1.785,-1.664)
          ln('#62524a',.393,-2.284,-2.718,.938,-3.257)
          ln(dark,.482,-1.569,-2.293,-5.68,-2.471)
          break
      }
      c.restore()
    }
    // Contact lasts 57 percent of a step. During contact the shoe stays
    // fixed in the world, on the actual parabola beneath the walking figure.
    function person(x,s,dir,shirt,hat,pose,phase,lane=0,wear=0,walking=false){
      const coat=robes[shirt],short=pose==='yoke'||pose==='pull'||pose==='vendor'||wear===1
      const h=deck(x)+lane,cycle=turn*phase,A=sin(cycle),B=cos(cycle)
      const crest=walking?.377*cos(2*cycle):.147*sin(t*1.4+x)
      const bob=9.854+crest,lean=pose==='peer'?.599:pose==='pull'?.311:pose==='point'?.252:pose==='yoke'?.177:walking?.078-.213*grade(x)*dir:.029
      const angle=lean+.021*sin(t*1.59+x),lift=pose==='point'?.62+.168*sin(1.81*t+x):0
      c.save();c.translate(x,h);c.scale(dir*s,s)
      c.save();c.rotate(atan2(grade(x)*dir,1));dot('#1e141d94',-.381,.067,walking?5.12:4.17,.787);c.restore()
      const foot=(p,k)=>{
        p-=floor(p)
        const on=p<=.57,u=(p-.57)/.43
        const d=walking?(on?.285-p:-.285*cos(PI*u))*15.6:k*1.38
        const y=(deck(x+d*s*dir)-deck(x))/s-(!on&&walking?2.091*sin(PI*u):0)
        const kneeX=d*.46+(walking?.664:0)+(!on&&walking?1.711:0)
        const kneeY=(y-bob)*.54
        const pants=k<0?dark:shirt===2?'#7a5037':'#334349'
        ln(dark,2.187,k*.75,-bob,kneeX,kneeY,d,y-.807)
        ln(pants,1.547,k*.75,-bob,kneeX,kneeY,d,y-.807)
        if(short)ln(k>0?'#b89463':'#946f4c',.889,kneeX,kneeY+1.25,d,y-1.19)
        ln(dark,1.217,d-.47,y-.718,d+1.795,y-.451)
        if(!small)ln('#e1b977',.274,d-.522,y-.28,d+1.844,y-.069)
        return [d,y]
      }
      const a=foot(phase+.5,-1),b=foot(phase,1)
      const trail=min(a[0],b[0]),lead=max(a[0],b[0])
      const shortness=short?6.17:hat===4?2.276:2.98
      const L=min(-3.73,trail-.764)-(walking?.788:0),R=max(2.75,lead+.65)
      const Y=(d)=>-shortness+grade(x)*dir*d+(walking?.421*sin(d+cycle):0)
      draw(coat[1],-2.31,-bob-1.76,null,-3.03,-bob+.071,L,Y(L)-.288,null,-.55,Y(.1)+.695,R,Y(R),2.39,-bob-1.077)
      fill(coat[0],-2.216,-bob-.5,L,Y(L)-.317,-1.886,Y(-1.786),-.473,-bob+.31)
      fill(coat[2],1.244,-bob+.105,2.242,-bob+1.272,R-.667,Y(R)-.281,.812,Y(.531)-.345)
      if(!small){
        ln(coat[0],.362,.738,-bob+.836,-.41,Y(.1)-.428)
        ln(coat[2],.37,-2.25,-bob-.23,L+.372,Y(L)-.597)
      }
      c.translate(0,-bob)
      c.rotate(angle)
      const arm=(near,elbow,hy,hx,ey)=>{
        const [,mid,glint]=near?coat:[dark,coat[0],coat[1]],w=short?2.22:2.91
        const X=near?-1.14:1.42,Y=-6.117
        const sleeveX=blend(elbow,hx,.839),sleeveY=blend(ey,hy,.839)
        ln(dark,w+.666,X,Y,elbow,ey,sleeveX,sleeveY)
        ln(mid,w,X,Y,elbow,ey,sleeveX,sleeveY)
        if(!short){
          const flap=hat===4||hat===5?3.211:2.406
          fill(mid,elbow-1.255,ey,sleeveX+.212,sleeveY+.886,null,elbow+1.003,ey+flap+.111,elbow-.722,ey+flap*.734)
          ln(coat[0],.379,elbow-1.131,ey+.652,null,elbow+.411,ey+flap+.172,sleeveX+.239,sleeveY+.784)
          if(!small)ln(glint,.285,elbow+.72,ey+.914,sleeveX+.341,sleeveY+.343)
        }
        ln(glint,.496,X-.46,Y-.37,elbow-.773,ey+.11,sleeveX-.36,sleeveY+.355)
        ln(near?face:skin,.985,sleeveX,sleeveY,hx,hy)
        dot(near?face:skin,hx,hy,.601,.582)
      }
      if(pose==='point')arm(false,4.362,-1.601,5.627,-3.63)
      else if(pose==='peer')arm(false,3.134,.359,3.751,-3.74)
      else if(pose==='pull')arm(false,-.377,-.581,-3.239,-2.94)
      else arm(false,2.329,A*.911-.676,walking?1.141-A*2.38:3.76,-3.147)
      draw(coat[1],-2.334,.506,null,-3.5,-4.36,-2.556,-6.602,-1.017,-7.679,1.208,-7.686,null,2.443,-6.522,2.727,-4.14,2.248,.198)
      fill(coat[2],-.635,-7.447,1.332,-7.279,2.223,-5.819,1.157,-3.327,-.644,-5.092)
      fill(coat[0],-.544,-.372,2.598,-4.608,2.222,.067,-1.913,.418)
      ln(hat===4?paper:'#dbc499',.627,-1.156,-7.446,.923,-4.746,2.159,-6.361)
      ln(coat[0],.547,-.719,-7.257,1.974,-3.311)
      ln(dark,1.411,-2.541,-.476,2.383,-.74)
      ln(hat===4?rose:'#b38650',.46,-2.309,-.877,2.212,-1.049)
      c.save();c.translate(.459,-8.887)
      const bent=pose==='call'||pose==='point'||pose==='peer'
      head(hat,bent?.235*sin(x+t*2.9)+.124:walking?A*.063:.073*cos(x+t*1.22),hat===1||hat===5,pose==='back')
      c.restore()
      if(pose==='fold'&&(hat===5||hat===4&&shirt===7)){
        // A small round silk fan turns in the wrist of the listener.
        c.save();c.translate(2.903,-4.284);c.rotate(.554+.226*sin(x*.716+2.411*t))
        ln(reed,.474,0,.849,0,-3.921)
        dot(umber,0,-4.269,2.045,2.279)
        dot(paper,0,-4.269,1.861,2.083)
        if(!small){
          ln('#bf884e',.26,0,-2.242,.36,-3.742,-.306,-5.114)
          dot(rose,-.306,-5.114,.382);dot('#467563',.292,-3.617,.636,.237,-.6)
        }
        c.restore()
      }
      if(pose==='point'){
        arm(true,2.72,-7.585+lift*4,8.212,-5.88+lift)
        ln(light,.445,8.208,-7.565+lift*4,9.46,-7.682+lift*4.4)
      }else if(pose==='call')arm(true,2.396,-8.746+.383*sin(t*3.77),2.727,-5.08)
      else if(pose==='peer')arm(true,1.314,1.552,2.175,-3.28)
      else if(pose==='fold'||hat===4)arm(true,-.134,-4.355,3.022,-2.318)
      else if(pose==='yoke')arm(true,-.012,-7.177,3.115,-3.99)
      else if(pose==='vendor')arm(true,2.324,-2.524-1.552*sin(t*1.643+x),5.964,-3.612)
      else if(pose==='pull')arm(true,-1.824,-.682,-4.324,-3.212)
      else if(pose==='lead')arm(true,.878,-3.648,4.971,-3.314)
      else arm(true,-2.119+(walking?1.321*A:0),-.233-abs(A)*.693,walking?A*3.069-.922:-1.271,-3.147)
      c.restore()
      if(pose==='yoke'){
        const peak=h-s*(bob+6.516)
        c.save();c.translate(x,peak);c.scale(s*dir,s);c.rotate(.077*A+.116*grade(x)*dir)
        ln(umber,1.041,-10.44,.766+crest,null,-.612,-.893,10.588,.665+crest)
        ln(gold,.363,-10.29,.519+crest,null,-.61,-1.164,10.488,.425+crest)
        for(let k of [-1,1]){
          const d=9.207*k,y=11.69+crest+grade(x)*dir*d*.399
          const off=1.025*sin(cycle-.59)
          ln('#6a482b',.382,d-2.55+off,y-3.316,d,.672,d+2.522+off,y-3.238)
          wicker(d+off,y,.825,1,k>0)
        }
        c.restore()
      }
    }
    function canopy(x,y,w,col){
      c.save();c.translate(x,y)
      c.rotate(.018*sin(t*1.649+x)-.062)
      ln(umber,1.433,0,-4,0,28)
      ln(gold,.486,-.322,-4,-.322,28)
      const top=-w*.46
      dot('#442b28',0,0,w,.156*w)
      for(let j=0;j<12;j++){
        const r=PI*j/12,s=PI*(j+1)/12
        const a=-cos(r)*w,b=-cos(s)*w,u=sin(r)*w*.167,v=sin(s)*w*.167
        fill(col[j<3?0:j<7?1:j<10?2:3],0,top,null,a*.52,top*.396,a,u,null,(a+b)*.51,(u+v)*.5+.511,b,v,null,b*.52,top*.396,0,top)
        ln('#60321d96',.344,0,top,null,a*.521,top*.397,a,u)
        ln(gold,.424,a,u,null,(a+b)*.511,(u+v)*.5+.51,b,v)
      }
      ln(ink,.511,-w,0,null,-.51*w,top*.394,0,top,null,.522*w,top*.398,w,0)
      dot(umber,0,top-.36,1.039,.948);dot(paper,-.238,top-.812,.551,.253)
      c.restore()
    }
    function stall(x,kind){
      const y=deck(x)-4.67
      const left=deck(x-12)-y,right=deck(x+12)-y,H=min(left,right)-10.121
      person(x+4.116,1.037,-1,kind===0?1:5,kind===0?3:0,'vendor',0,-5.614)
      c.save();c.translate(x,y)
      for(let s of [-1,1]){
        ln(ink,2.03,10.713*s,s===-1?left:right,10.713*s,H)
        ln(reed,.73,10.356*s,(s===-1?left:right)-.18,10.356*s,H-.18)
      }
      fill(umber,-11,H,11,H,11,H+3.616,-11,H+3.616)
      ln('#b0743f',1.713,-12.815,H,12.815,H)
      ln(gold,.561,-12.815,H-.695,12.815,H-.695)
      if(kind===1){
        pot(-9,H-.58,.913,false);pot(-4.36,H-.601,1.143,true)
        pot(1,H-.478,.825,false);pot(7.35,H-.567,1.051,true)
      }else{
        wicker(-7.719,H-.937,.945,1)
        wicker(.328,H-.898,.834,1,true)
        wicker(8.14,H-.896,.886,1)
      }
      c.restore()
      canopy(x-.77,y-26.738,kind===0?17.53:15.71,kind===0?['#ffd57e','#d98f3e','#a9582b','#863d25']:kind===1?['#ffac56','#d74725','#a42b22','#773524']:['#f3dd9d','#d9aa62','#a97442','#72402d'])
    }
    function burro(x,dir,p,lane){
      const y=deck(x)+lane,a=turn*p,m=.653*sin(a*2),s=dir*grade(x)
      c.save();c.translate(x,y);c.scale(dir,1);c.rotate(atan2(s,1)*.77)
      dot('#1819227c',0,0,12.48,.717)
      for(const r of [-1,1])for(const h of [-1,1]){
        const k=r*h,u=cos(a)*k,up=max(0,k*sin(a))*2.278
        const X=h*6.483+r*.83-3.154*u,Y=h*s*1.35-up
        const col=r<0?'#32272a':'#5b493c'
        ln(col,2.38,h*6,-10.82+m,h*6.76-1.78*u,-5.86-up*.5)
        ln(col,1.244,h*6.76-1.78*u,-5.86-up*.5,X,Y-.695)
        ln(dark,1.349,X-.319,Y-.566,X+1.165,Y-.512)
      }
      c.translate(0,m)
      const tail=-11.144-.706*sin(a)
      ln('#2d2930',1.44,-7.51,-13.626,null,-11.518,-11.84,tail,-5.672)
      ln(dark,2.339,tail,-5.672,tail-.942,-3.918)
      draw('#6f5740',-7.281,-7.699,null,-11.467,-12.664,-6.938,-15.15,5.819,-15.516,10.447,-20.266,12.587,-18.556,9.472,-10.884,null,7.279,-7.313,.632,-7.513)
      fill('#9d805a',-8.211,-13.219,-6.941,-14.89,1.42,-14.71,-1.522,-12.36,-6.092,-11.729)
      ln(dark,1.399,5.14,-15.383,9.842,-20.263)
      c.save();c.translate(10.914,-18.884);c.rotate(.195*sin(a)+.372)
      draw('#775b44',-1.071,-1.11,1.94,-1.575,5.361,.558,6.348,1.811,null,5.516,3.83,2.47,2.019,-1.81,2.028)
      for(let i of [-1,1])draw('#695541',-.589,0,-2.547+1.868*i,-4.764+i*.61,-.783+1.364*i,-4.196,.314,-1.874)
      dot('#d1a876',5.387,1.67,.83,.96)
      dot(ink,1.627,-.138,.47)
      ln('#c96737',.596,.645,-1.735,1.343,2.132,4.332,2.144,4.968,.575)
      c.restore()
      draw('#af4730',-6.194,-16.753,4.533,-16.688,5.458,-8.437,-6.049,-8.195)
      wicker(-.42,-10.388,1.35,1,true)
      fill('#d5bc8b',-6.828,-15.784,-4.776,-18.086,.17,-17.662,3.466,-18.061,5.664,-15.886,4.481,-14.488,-5.661,-14.714)
      ln(umber,.63,-3.49,-17.838,-3.114,-9.721)
      ln(umber,.67,1.884,-17.632,2.336,-10.11)
      ln('#8a4c2b',.448,14.448,-15.488,null,15.906,-10.619,19.817,-11.37)
      c.restore()
      person(x+24.32*dir,.93,dir,3,3,'pull',p+.11,lane,1,true)
    }
    c.save()
    c.lineJoin=c.lineCap='round'
    // Worn planks between the rear and front rails. Both rows of feet and
    // all four hooves share the same slope, including on the steep approaches.
    const tread=[]
    for(let x=-266;x<=266;x+=7)tread.push(x,deck(x)-5.478)
    for(let x=266;x>=-266;x-=7)tread.push(x,deck(x)+2.442)
    const planks=c.createLinearGradient(-254,0,254,0)
    planks.addColorStop(0,'#a5663e00');planks.addColorStop(.066,'#a5663e')
    planks.addColorStop(.934,'#a5663e');planks.addColorStop(1,'#a5663e00')
    mark(c,tread,planks)
    const opacity=c.globalAlpha
    for(let x=-266;x<266;x+=5.57){
      c.globalAlpha=opacity*approach(x)
      const y=deck(x)
      ln('#602f28',.334,x,y-5.287,x+1.111,y+2.11)
      if(!small)ln('#e6b165',.332,x+.466,y-5.287,x+1.545,y+2.11)
    }
    for(let i=-266;i<=258;i+=24){
      c.globalAlpha=opacity*approach(i+12)
      const y=deck(i),u=min(i+24,268)
      ln('#522421',.976,i,y-5.11,u,deck(u)-5.11)
      ln('#bf914f',.385,i,y+.09,u,deck(u)+.09)
    }
    c.globalAlpha=opacity
    for(const [x,s,d,r,h,mode] of [
      [-222,.94,1,4,3,'fold'],[-199,1.06,-1,5,1,'call'],[-187,.966,-1,3,0,'back'],
      [-136,.95,1,0,4,'fold'],[-94,1.09,1,2,1,'back'],[-84,.98,-1,0,3,'call'],
      [-69,1.1,-1,6,1,'fold'],[-31,1.08,1,2,5,'fold'],[-23,.93,-1,7,4,'fold'],
      [13,1.103,-1,1,1,'call'],[24,.943,-1,5,3,'back'],[46,1.126,-1,6,0,'peer'],
      [53,1.053,-1,2,2,'point'],[83,1.04,1,0,5,'fold'],[102,.94,-1,7,4,'fold'],
      [122,.996,1,1,3,'back'],[174,.88,1,6,3,'fold'],[206,1.015,-1,3,1,'peer'],[232,.986,1,1,2,'call']
    ])person(x,s,d,r,h,mode,.31,-4.146)
    stall(-162.4,0)
    stall(77.3,2)
    stall(156.7,1)
    // Separate lanes for both directions of traffic. Fade where the arches
    // meet the shore buildings so nobody pops into view at the same point.
    const march=(start,speed,s,robe,hat,pose,lane=0)=>{
      const dir=speed<0?-1:1
      const x=((start+speed*t+306)%612+612)%612-306
      const edge=pose==='burro'?224:pose==='yoke'?235:240
      if(abs(x)>edge+12)return
      c.save();c.globalAlpha*=keep((edge+12-abs(x))/21)
      const p=abs(speed)*t/(15.6*s)+start*.019
      if(pose==='burro')burro(x,dir,p,lane)
      else person(x,s,dir,robe,hat,pose,p,lane,0,true)
      c.restore()
    }
    march(-240,12.61,.88,2,1,'fold',-3.1)
    march(-189,12.61,.932,5,3,'walk',-3.1)
    march(-91,12.61,.89,1,4,'fold',-3.1)
    march(-74,12.61,.912,7,4,'fold',-3.1)
    march(-15,12.61,1.01,6,2,'yoke',-3.1)
    march(42,12.61,.96,3,3,'walk',-3.1)
    march(102,12.61,.96,4,1,'walk',-3.1)
    march(164,12.61,.911,0,1,'fold',-3.1)
    march(185,12.61,.98,6,2,'walk',-3.1)
    march(248,12.61,.973,2,1,'walk',-3.1)
    march(-228,-10.27,1.02,1,1,'walk',.718)
    march(-120,-10.27,1.011,5,2,'yoke',.718)
    march(-73,-10.27,.926,7,4,'fold',.718)
    march(-56,-10.27,.977,6,3,'walk',.718)
    march(6,-10.27,.981,0,0,'walk',.718)
    march(99,-10.27,1,2,2,'burro',.718)
    march(183,-10.27,1.01,2,5,'fold',.718)
    march(253,-10.27,.932,1,2,'yoke',.718)
    for(const [x,s,d,r,h,mode] of [
      [-229,.979,1,1,3,'walk'],[-173,.965,1,2,4,'fold'],[-127,1.038,-1,6,0,'vendor'],
      [-51,.965,1,5,2,'peer'],[-39,1.07,1,1,3,'call'],[-8,1.072,1,0,1,'point'],
      [1.871,.954,1,2,3,'peer'],[25.67,1.031,-1,3,1,'peer'],[67,.93,1,0,4,'fold'],
      [141.32,1,-1,2,0,'call'],[209.64,.983,-1,6,5,'fold']
    ])person(x,s,d,r,h,mode,.01,1.231)
    // Front handrail, glimpsed through the market. The rear rail is part of
    // the bridge painting, under the moving layer.
    for(let i=-266;i<=258;i+=24){
      c.globalAlpha=opacity*approach(i+12)
      const y=deck(i),u=min(i+24,268),Y=deck(u)
      ln('#442723',1.331,i,y-4.27,u,Y-4.27)
      ln('#ae6b3c',.615,i,y-4.626,u,Y-4.626)
      ln(umber,1.538,i,y+4.412,i,y-8.204)
      ln('#c77b3f',.449,i-.23,y+3.741,i-.23,y-8.411)
      ln('#59281e',1.472,i,y-6.99,u,Y-6.99)
      ln('#eda957',.593,i,y-7.466,u,Y-7.466)
      dot(paper,i-.157,y-8.129,.467,.249)
    }
    c.restore()
  }
})()
