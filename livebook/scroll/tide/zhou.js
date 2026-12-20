// 金石既奏。A brush-painted, imagined waterside ensemble, not a scale
// reconstruction of a particular archaeological find. Axis Y=0 meets water.
;(()=>{
  'use strict'
  const {PI,abs,sin,cos,min,max,exp,hypot}=Math,T=2*PI
  const ink='#102e39',deep='#081f29',blue='#1d4854',jade='#427667',sea='#659585'
  const clay='#9e4325',red='#c73e26',wine='#762c21',gold='#d99848',honey='#f2c675'
  const silk='#f6e3b8',paul='#ffebad',umber='#663924',bark='#4b2b22'
  const pair=[-1,1],lerp=(a,b,u)=>a+(b-a)*u
  function tools(c){
    let seed=7914
    const r=()=> (seed=seed*48271%2147483647)/2147483647
    c.lineCap=c.lineJoin='round'
    function stroke(col,width,p){
      c.beginPath();c.moveTo(p[0],p[1])
      for(let i=2;i<p.length;){
        if(p[i]==='q'){c.quadraticCurveTo(p[i+1],p[i+2],p[i+3],p[i+4]);i+=5}
        else if(p[i]==='c'){c.bezierCurveTo(p[i+1],p[i+2],p[i+3],p[i+4],p[i+5],p[i+6]);i+=7}
        else{c.lineTo(p[i],p[i+1]);i+=2}
      }
      if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
      else{c.fillStyle=col;c.closePath();c.fill()}
    }
    const F=(col,...p)=>stroke(col,0,p),L=(col,w,...p)=>stroke(col,w,p)
    function E(col,x,y,w,h=w,a=0){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,T);c.fill()
    }
    function R(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function G(x,y,X,Y,...colors){
      const g=c.createLinearGradient(x,y,X,Y)
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
    }
    function sliver(col,x,y,u,v,w){
      const d=hypot(u-x,v-y)||1,a=(v-y)*w/d,b=(x-u)*w/d
      F(col,x,y,lerp(x,u,.17)+a*.43,lerp(y,v,.17)+b*.43,u,v,lerp(x,u,.51)-a*.57,lerp(y,v,.51)-b*.57)
    }
    return {c,r,F,L,E,R,G,sliver}
  }

  function landing(b){
    const {F,L,E,R,G,r,sliver}=b
    // Timber sill on pairs of dark piles. The sides recede to the right.
    F(deep,-183,-18,162,-18,190,-41,190,-30,162,-4,-183,-4)
    F('#162a29',164,-18,187,-37,187,-27,164,-5)
    for(let i=0;i<10;i++){
      const x=-176+i*36.74
      R(deep,x,-13,6.67,13);R(umber,x+4.4,-11,1.4,11)
      L('#0f2a2a',3,x+3,-4,x+12,-12)
      L(gold,.73,x+.51,-3.55,x+5.74,-3.55)
    }
    F(G(0,-41,0,-18,'#91653c','#d7a360','#af7545'),-186,-18,-155,-43,189,-43,161,-18)
    for(let i=0;i<=9;i++){
      const x=i*3.23,y=-18-i*2.72
      L('#56312295',.46,-185+x,y,161+x,y)
      L('#ffdc855e',.33,-185+x,y-.59,161+x,y-.59)
      for(let j=0;j<24;j++){
        const a=x-179+r()*312
        sliver(j%3?'#f7b96f8c':'#56251354',a,y-1.12-r(),a+r()*17,y-1.72,.43)
      }
    }
    for(let j=0;j<10;j++){
      const x=-176+35.2*j
      L('#563122a1',.48,x,-18,x+31,-42.8)
    }
    // Carved steps ascending from the shore at the right.
    for(let i=0;i<6;i++){
      const x=109+i*2.72,y=-52+i*1.65
      F(umber,x,y,x+40,y,x+38,y+2.46,x-2,y+2.46)
      L(i%2?'#c59c65':gold,.74,x,y,x+40,y)
    }
    // Distant rail, interrupted behind the musicians to leave the silk open.
    for(const [a,d] of [[-154,-94],[52,114],[162,188]]){
      R(ink,a,-54,d-a,2);R(gold,a,-54,d-a,.61)
      R(umber,a,-48,d-a,.91)
      for(let j=a;j<=d;j+=12){
        R(deep,j,-56,1.86,13.14);R(gold,j,-56,1.86,1.11);E(honey,j+.925,-56.58,.75,.83)
      }
    }
    E('#431f20a4',-28,-36.32,86.65,4.03)
    E('#431f208c',91,-33.76,33.76,4.37)
    // A dark cinnabar runner, worn to gold at the stitched edges.
    F('#702f22',-119,-20,-100,-35,148,-35,131,-20)
    F(G(-104,-36,136,-18,'#9f3a22','#732a1e','#ab4324'),-116,-21,-102,-33.52,144,-33.52,129,-21)
    for(let j=0;j<28;j++){
      const x=-104+j*8.23
      L('#ecaa5339',.53,x,-27.7,x+4.03,-29.8,x+8.2,-27.7,x+3.7,-25.2,x,-27.7)
      E('#fbbe574a',x+4.19,-27.53,.86,.56)
    }
    for(let i=0;i<195;i++){
      const x=-105+r()*230,y=-23-9.3*r()
      sliver(i%2?'#472e2471':'#d674375c',x,y,x+1.57+r()*7.82,y-.16,.32)
    }
    for(const y of [-33.73,-21.93])L('#ecba65c2',.58,y===-33.73?-102:-115,y,y===-33.73?144:129,y)
    for(let i=0;i<53;i++){
      const x=-110+i*4.53
      L('#f6b7508a',.39,x,-22.42,x+2.22,-23.75,x+4.38,-22.42)
    }
    R('#613723',-185,-17.64,347,3.27)
    L(honey,.96,-185,-17.61,162,-17.61,189,-42.72)
    L('#6b3925',1.15,-182,-8.18,162,-8.18)
    L('#b3844d',.47,-182,-6.41,161,-6.41)
    for(let x=-181;x<156;x+=15){
      F('#1c4341',x,-13.23,x+5.2,-9.04,x+8.06,-8.87,x+12.63,-13.23)
      L('#bd8849',.67,x,-13.57,x+6.57,-9.67,x+13.34,-13.57)
      E(gold,x+6.58,-12.73,.69)
    }
    for(let i=0;i<11;i++){
      const x=-182+i*33.9
      R('#2c2823',x,-17.12,5.63,12.34)
      R('#965535',x+.22,-16.38,3.71,11.41)
      L(gold,.63,x,-15.71,x+5.37,-15.71)
      L(gold,.62,x,-7.72,x+5.37,-7.72)
      E('#faac55',x+2.52,-11.88,.84)
    }
  }
  // Curling, bird-ended crossbars with a pair of gold inlay registers.
  function frame(b){
    const {c,F,L,E,R,G,sliver}=b
    for(const x of [-99,-18,56]){
      const y=-111
      R(deep,x-3.32,y,7.42,73.87)
      R(G(x-2.72,0,x+2.91,0,bark,red,wine),x-2.72,y,5.63,72.13)
      R(honey,x+2.18,y,.53,72.71)
      for(const v of [-102,-86,-80,-51,-44]){
        R(ink,x-3.81,v,7.72,3.92)
        R(gold,x-3.89,v,7.81,.99)
        R('#b57431',x-3.42,v+2.26,7.01,.73)
      }
      F(ink,x-4,-48,x+4,-48,x+6,-40,x+11,-37.76,x+8,-35.8,x-9,-35.8,x-10,-38,x-4.86,-40)
      L(gold,.68,x-9,-37.83,x-5,-39.37,x-3,-44.21)
      L(honey,.83,x+10,-37.83,x+5,-39.86,x+3.13,-43.28)
      for(const sign of pair)L(umber,1.67,x,-68,x+sign*10,-78)
      L(ink,.95,x-1.76,-113,x,-119.21,x+1.71,-113)
      E(gold,x,-118.35,1.2,2.53)
    }
    for(const [a,v,h] of [[-109,-113,7.66],[-109,-80,6.57]]){
      R(ink,a,v,173,h)
      R(G(a,v,a,v+h,wine,red,umber),a,v+.63,173,h-1.55)
      L(honey,.76,a,v+.34,a+173,v+.34)
      L(gold,.54,a,v+h-.54,a+173,v+h-.54)
      for(let i=0;i<19;i++){
        const x=a+1.41+9.08*i,y=v+h*.48
        F(ink,x,y,x+4.18,y-2.04,x+8.33,y,x+4.18,y+2.07)
        L(gold,.46,x+.59,y,x+4.18,y-1.56,x+7.62,y,x+4.18,y+1.54,x+.59,y)
        E(honey,x+4.18,y,.71)
      }
      for(const s of pair){
        c.save();c.translate(s<0?a+2.57:a+170,v);c.scale(s,1)
        F(ink,-2.31,h,3.72,h,4.41,5.3,'q',12.73,.22,10.27,-5.31,'q',-2.32,-9.19,3.21,-1.25,7,-2.32,4.93,.56,-.42,.02)
        L(gold,.76,.82,5.98,'q',12.64,.74,9.54,-4.65,5.34,-5.94,2.28,-4.21,3.48,-2.06,5.51,-2.93)
        E(paul,7.1,-3.58,.83)
        F(gold,9.94,-5.02,14.43,-2.53,9.79,-2.83)
        sliver(gold,8.55,-5.76,3.61,-10.49,1.75)
        L(ink,.56,4.51,4.28,4.51,11.42);E(honey,4.5,10.07,.97,1.06)
        F(red,3.8,10.85,5.31,10.85,6.25,17.63,3.21,16.57)
        c.restore()
      }
    }
  }
  function bell(b,x,y,w,h){
    const {c,R,E,F,L,G}=b
    c.save();c.translate(x,y);c.scale(w/20,h/30)
    L(ink,1.62,0,0,0,6);L(gold,.77,.42,0,.42,5.71)
    L(ink,2.64,-3.79,6.86,-2.82,3.29,2.26,3.29,3.52,6.86)
    L(honey,.6,-3.9,6.54,-2.81,2.61,2.92,2.61,3.58,5.37)
    const contour=[-6.46,6.63,'q',4.25,3.6,6.32,6.8,7.24,12.98,'q',8.4,24.21,10,29,'q',-.67,32.72,-10,28.44,'q',-8.4,24.34,-7.49,9.24]
    F(deep,...contour)
    F(G(-10,0,9.86,0,ink,'#20483d','#849056','#c88d42','#eabc5d','#705133','#26483b'),-6.29,6.93,'q',4.22,3.67,6.1,6.8,7.09,13.38,'q',8.44,24.44,9.68,28.2,'q',1.1,25.38,-9.28,28.08,'q',-8.17,24.09,-7.07,9.26)
    E('#061b22',0,28.56,9.61,1.85)
    for(const a of [-6.34,-.53,5.95])L('#4e4426',.56,a,7.21,1.21*a,26.62)
    for(const k of [8.08,9.65,18.93,20.44,24.78]){
      const d=6.71+(k-8)*.121
      L(umber,.74,-d,k,'q',1.31,k-1.21,d,k+.14)
      L(honey,.57,-d,k-.46,'q',1.51,k-1.67,d,k-.27)
    }
    for(let i=0;i<3;i++)for(const u of [-4.81,-2.32,1.63,4.17]){
      E('#393723',u,11.28+3.04*i,1.07,1.06)
      E('#bb8a49',u+.11,11.13+3.04*i,.79,.74)
      E(paul,u+.31,10.81+3.04*i,.44)
    }
    L('#f3cb73',.96,-9.72,28.59,'q',1.02,25.15,9.71,28.65)
    L('#204637',.58,-6.48,23.47,-4.67,21.48,-1.53,23.11,.77,21.22,3.85,23.01,6.39,21.63)
    c.restore()
  }
  function drum(b){
    const {F,L,E,R,G,c}=b
    c.save();c.translate(95,-59)
    E('#341b15a1',-1,27.29,25.51,3.42)
    for(const s of pair){
      L(ink,3.9,15*s,26,-16*s,1)
      L(gold,.82,15*s,25,-16*s,0)
      R(umber,s*14-5,23.91,10,2.66)
      E(honey,s*12,23,1.01)
    }
    L(wine,2.35,-12,14,17,14)
    // Barrel visible on the far side behind the oval hide.
    F(G(0,-22,0,22,ink,clay,red,'#8f291c',deep),-9,-21,6,-20,'q',22,-16,17,14,8,21,-9,20,'c',-26,18,-26,-20,-9,-21)
    for(let x=-9;x<=2;x+=5){
      L(ink,1.3,x,-20.8,'c',x-16,-17,x-16,16,x,20.55)
      L(gold,.51,x-.61,-20.8,'c',x-17,-17,x-17,16,x-.61,20.55)
    }
    E(deep,6,0,14.77,21.42)
    E(red,6.09,0,14.01,20.98)
    E(G(-6,15,19,-12,'#a86838','#dc9f58','#f4ca79','#ffedb6'),6.3,0,12.22,18.42)
    for(let i=0;i<31;i++)E(paul,6+13.08*cos(i*T/31),19.55*sin(i*T/31),.54,.66)
    E('#914927',6,0,4.54,6.32)
    E('#b04123',6.38,0,3.57,5.64)
    E('#e9ae5f',6.75,.17,1.65,2.05)
    for(let i=0;i<7;i++){
      const a=T*i/7
      L('#9f542fa5',.73,6+5.82*cos(a),8.36*sin(a),'q',6+8.6*cos(a+.49),12.52*sin(a+.49),6+10*cos(a+.36),15.5*sin(a+.36))
    }
    c.restore()
  }
  function banner(b,x,y,z,t){
    const {c,L,F,E,G}=b
    c.save();c.translate(x,y);c.scale(z,z)
    L(ink,2.8,0,0,0,-82);L(gold,.62,.58,-0.56,.58,-81)
    for(const dir of pair){
      F(ink,0,-84,dir*8.7,-91,dir*9.1,-85,dir*4,-81,0,-79)
      L(honey,.52,0,-83,dir*8.33,-90,dir*6.41,-84,dir*4.6,-82)
    }
    E(honey,0,-84,1.59,3.24)
    L(ink,1.94,-19.44,-78,4.33,-78)
    L(honey,.58,-19.44,-78.5,4.21,-78.45)
    const f=a=>-2.9*sin(a*6+t*2.01+x)*a
    function strip(x,w,y,h,col){
      const body=[],tail=[]
      for(let j=0;j<=10;j++){
        const u=j*.1,X=x+f(u),Y=y+h*u
        body.push(X,Y);tail.unshift(X+w,Y-(j===10?2.04:0))
      }
      F(col,...body,...tail)
      L(gold,.52,...body)
    }
    const end=f(1)
    strip(-17.1,14.94,-77.33,28.48,G(-17,-76,-2,-53,wine,red,clay,wine))
    for(const x of [-15.78,-3.36]){
      L(honey,.43,x,-76.45,x+f(.33),-68.74,x+f(.65),-59.21,x+end,-51.26)
    }
    for(let i=0;i<5;i++)strip(-16.94+i*3.12+end,2.19,-50.52,14.66+3.2*sin(PI*i*.25),i%2?gold:red)
    const a=-9.8+f(.45)
    L(honey,.91,a,-73.84,a-5.51,-65.41,a-.22,-56.29,a+5.46,-65.56,a,-73.84)
    L(gold,1.22,a+.46,-62.07,a-2.02,-65.57,a,-68.52,a+2.28,-66.37,a,-64.31)
    L(honey,.78,a-5.96,-54.44,a+6.16,-54.44)
    c.restore()
  }
  // Controls the contact and recovery of a pair of mallets. The four
  // downbeats of the loop are left chime, drum, right chime, drum.
  function pulse(t,beat,period){
    const s=((t-beat)%period+period)%period
    const k=s>period/2?s-period:s
    return {phase:s,hit:exp(-abs(k)*(k<0?9.51:5.22)),ring:exp(-s*3.9),anticipate:exp(-(((k+.43)/.45)**2))}
  }
  function musician(b,s,t,op){
    const {c,F,L,E,R,sliver,G}=b
    const {x,y,size,sign=1,cloth,hem=gold,rank='listen',lady=false}=s
    const play=!!op,drummer=rank==='drum',hit=op?.hit||0
    const angle=sin(t*1.39+x),shift=angle*.33+hit*2.79-(op?.anticipate||0)*.63
    const mx=shift+1.05,my=-37.7+hit*.86+.24*cos(t*1.36)
    c.save();c.translate(x,y);c.scale(sign*size,size)
    E('#2f181798',-1.58,-.1,9.92,1.51)
    // Shoes and the lap of the turning robe.
    F(deep,-6,-7,-2,-6,-1.26,-1.62,1.11,-1.26,.74,-.21,-6.18,-.08)
    F(deep,1.72,-6.28,5.87,-5.91,7.59,-1.74,10.8,-1.88,10.05,-.29,4.03,-.14)
    const h=play?-4.25:-1.8
    const robe=G(-8,-26,9,-19,deep,cloth,cloth,'#c4743e')
    F(ink,mx-2.38,my-1,mx-5.08,my+2.69,-5.2,-23.77,-6.21,-17.36,-11.14,h-1.42,'q',.61,h+2.56,8.27,h+.15,3.57,-23.25,mx+4.11,my+4.14,mx+1.56,my-.86)
    F(robe,mx-2.32,my-.45,mx-4.41,my+2.98,-4.65,-23.66,-5.64,-17.58,-10.25,h-1.9,'q',.98,h+1.21,7.86,h-.28,3.19,-23.24,mx+3.73,my+4.17,mx+1.41,my-.55)
    for(let i=0;i<5;i++){
      const a=i/4
      sliver(i%2?'#e7ad616a':'#1f292993',lerp(-4.21,2.4,a),-22.43,lerp(-8.74,7.29,a),h-1.97,i%2?.84:1.99)
    }
    L(hem,.75,-10.27,h-2.4,'q',-.67,h+.42,7.78,h-1.16)
    L('#fce6ae99',.4,-9.91,h-3.52,'q',-.37,h-.47,7.54,h-2.38)
    L(ink,2.42,-4.95,-23.84,.81,-22.96,3.96,-23.84)
    L(hem,.76,-4.94,-24.11,-.14,-23.42,3.87,-24.07)
    E(gold,2.69,-23.36,1.36,1.6)
    // Long folded collar, narrow sash. The ends flutter in the breeze.
    F(hem,1.31,-23.22,3.14,-22.91,1.76+angle,-15.13,-1.56+angle,-8.7,.46+angle,-14.73)
    if(play){
      const flutter=1.54*sin(3.32*t+x)+2.51*hit
      F(hem,-4.93,-23,-4.84,-21.55,'q',-8.88,-17.61,-13.56-flutter,-19.66,-11.13-flutter,-18.66,
        'q',-7.03,-15.38,-4.03,-21.23)
    }
    L(silk,1.32,mx-2.46,my-.71,mx+1.03,my+6.41,mx+2.73,my+3.31)
    L(hem,.7,mx-3.21,my-.52,mx+.56,my+6.7)
    // A profile defined by cheek, bridge of nose, coiled hair, and clasp.
    c.save();c.translate(mx,my);c.rotate(play?-.016+.096*hit:.062+.036*angle)
    F('#b5653f',-1.51,-2.58,-.77,-6.22,2.73,-5.82,3.09,-4,3.81,-3.32,3.14,-2.92,2.64,-1.28,1.59,-1.24,.89,.93,-1.33,.51)
    F('#edac6c',.46,-4.76,2.72,-5.06,3.06,-3.92,3.65,-3.28,3.07,-2.93,2.46,-1.62,.85,-2.27)
    F(deep,-2.48,-1.89,-3.44,-5.42,'q',-2.36,-9.49,1.71,-7.36,3.51,-5.34,1.48,-5.87,.12,-4.22,-.53,-3.05,-1.17,-3.84,-1.63,-1.06)
    E(ink,2.11,-3.98,.47,.24)
    E(deep,-1.29,-8.11,1.98,2.06)
    if(lady){
      E(deep,-2.89,-6.5,1.92,2.42)
      L(gold,.76,-4.84,-9.43,1.21,-8)
      E(honey,-4.3,-9.15,1.29)
      L(gold,.39,-4.18,-8.62,-4.3,-3.81)
      E(silk,-4.38,-3.22,.64,1.11)
      F(ink,-2.51,-5.14,-5.29,5.19,-3.34,6.86,-.84,-3.74)
    }else if(play){
      E(deep,-1.98,-7.82,2.16,2.19)
      L(hem,1.02,-3.16,-7.22,2.1,-6.33)
      L(gold,.56,-4.77,-9.02,1.12,-8.31)
      E(silk,-4.09,-8.72,.69)
      F(ink,-3.08,-6.61,-4.62,1.87,-3.18,1.53,-2.18,-3.11)
    }else{
      F(ink,-3.31,-6.59,-3.76,-10.84,.77,-10.92,1.88,-6.54)
      L(hem,.64,-3.41,-9.41,1.22,-9.65)
      L(hem,.82,-3.32,-6.94,2.42,-6.8)
      if(rank==='listen')F(ink,-.51,-2.89,2.78,-1.87,3.84,4.41,1.04,1.43)
    }
    c.restore()
    function sleeve(handX,handY,far){
      const x0=mx+(far?1:-2.69),y0=my+3.46
      const px=lerp(x0,handX,.48),py=lerp(y0,handY,.49)+4.04
      const k=far?deep:cloth
      F(deep,x0-1.94,y0-1.92,px,py-3.5,handX-1.26,handY-2.12,handX+.66,handY+2.05,px+.36,py+7.09,px-4.79,py+6.12,x0-3.04,y0+3.91)
      F(k,x0-1.84,y0-1.65,px,py-3.22,handX-1.27,handY-1.9,handX+.34,handY+1.64,px+.19,py+6.66,px-4.42,py+5.83,x0-2.83,y0+2.81)
      L(hem,.78,px-4.27,py+5.71,px+.05,py+6.44,handX-.14,handY+1.87,handX-1.76,handY-1.78)
      L('#ffe1a777',.43,px-4.17,py+4.91,px-.63,py+5.42,handX-.72,handY+1.14)
      sliver('#0d253085',px-1.67,py+3.47,handX-2.37,handY+.62,1.23)
      E('#f2b66d',handX+.41,handY-.08,1.91,1.14,-.32)
    }
    if(play){
      const dx=(s.to[0]-x)/(size*sign),dy=(s.to[1]-y)/size
      const lift=1-hit,phase=t*2.77+x
      const U=dx-((drummer?12:9)+2*op.anticipate)*lift+lift*1.06*cos(phase)
      const V=dy-((drummer?13.8:14.81)+5.34*op.anticipate)*lift+1.51*lift*sin(phase)
      const l=Math.atan2(V+33,U-7.1),D=drummer?10.89:13.21
      const u=U-D*cos(l),v=V-D*sin(l)
      if(drummer){
        const d=-.85+hit*.41,a=7.34+hit*.86,h=-27.48+2.22*sin(phase)
        L(umber,1.18,a-1,h,a+9.25*cos(d),h+9.25*sin(d))
        E(gold,a+9.25*cos(d),h+9.25*sin(d),1.29)
        sleeve(a,h,true)
      }else sleeve(6,-27+.54*sin(phase),true)
      L(deep,1.38,u-3*cos(l),v-3*sin(l),U,V)
      L(gold,.62,u-2.93*cos(l),v-3*sin(l)-.42,U,V-.42)
      E(umber,U,V,2.11,1.65,l);E(honey,U+.42,V-.51,1.28,.7,l)
      sleeve(u,v,false)
    }else{
      sleeve(6.9,-29.19+.42*angle,true)
      sleeve(5.61,-28.52+.51*angle,false)
    }
    c.restore()
  }
  const bass=[[-82,-74,24,32],[-60,-74,20,29],[-37,-74,18,29],[-3,-74,19,27],[18,-74,17,25],[38,-74,15,23]]
  const solo=[
    {x:-65,y:-25,size:1.04,cloth:red,to:[-37,-52]},
    {x:22,y:-26,size:1.01,cloth:jade,hem:honey,sign:-1,to:[-3,-53]},
    {x:132,y:-26,size:1.08,cloth:red,sign:-1,to:[106,-58],rank:'drum'}
  ]
  function still(b){
    landing(b);frame(b)
    for(let i=0;i<12;i++){
      const x=(i<6?-89:-8)+(i%6)*11.19
      bell(b,x,-105,10.87-i*.262,22.64-i*.574)
    }
    for(const [j,args] of bass.entries())if(j!==2&&j!==3)bell(b,...args)
    drum(b)
    for(const [x,y,size,cloth,sign,lady] of [
      [-128,-38,.9,wine,1,false],[-144,-37,.87,sea,1,true],
      [169,-38,.86,jade,-1,true]
    ])musician(b,{x,y,size,cloth,sign,lady},0)
  }
  const cache=new Map()
  function background(c){
    const m=c.getTransform(),scale=min(5,max(2,Math.ceil(hypot(m.a,m.b)*.95)))
    if(!cache.has(scale)){
      const w=392*scale,h=136*scale
      const cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
      cv.width=w;cv.height=h
      const g=cv.getContext('2d')
      g.scale(scale,scale);g.translate(196,135)
      still(tools(g));cache.set(scale,cv)
    }
    c.drawImage(cache.get(scale),-196,-135,392,136)
  }
  window.chimeInk=function chimeInk(ctx,t=0){
    ctx.save()
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium'
    const b=tools(ctx)
    background(ctx)
    banner(b,-157,-41,.953,t)
    banner(b,157,-41,.944,t)
    const strokes=[pulse(t,0,4),pulse(t,2,4),pulse(t,1,2)]
    for(let i=0;i<2;i++){
      const [x,y,w,h]=bass[i+2],{phase,ring}=strokes[i]
      ctx.save();ctx.translate(x,y)
      ctx.rotate(.071*sin(phase*26)*ring*(i?-1:1))
      bell(b,0,0,w,h)
      if(ring>.02){
        const glow=ctx.createRadialGradient(0,h*.69,.12,0,h*.69,h*.69)
        glow.addColorStop(0,'#ffefaab3');glow.addColorStop(.34,'#ffcc5567');glow.addColorStop(1,'#fad06300')
        ctx.globalAlpha*=ring
        b.E(glow,0,h*.69,h*.69)
      }
      ctx.restore()
    }
    for(const [i,spec] of solo.entries())musician(b,spec,t,strokes[i])
    musician(b,{x:-154,y:-23,size:.99,cloth:blue,hem:gold},t)
    musician(b,{x:-129,y:-24,size:.94,cloth:'#cfaa67',lady:true,hem:clay},t)
    musician(b,{x:156,y:-26,size:.91,cloth:'#b48b53',sign:-1,hem:red},t)
    ctx.restore()
  }
})()
