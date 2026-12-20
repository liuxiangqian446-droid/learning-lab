// 丹顶鹤 · A brush drawing in the bird's own frame, facing left.
// The white fingers are primaries. The dark fan sits on the trailing edge
// of the forearm, leaving the tail itself white.
;(() => {
  'use strict'
  const {sin,cos,hypot,max,min,PI}=Math
  const ink='#102e39',pearl='#fff9e6',pale='#f5f4e7',wash='#32556882'
  const marks=new Map()
  // Outer to inner primaries: longitudinal and span coordinates of each
  // quill's insertion and end, then the breadth of the vane.
  const flight=[
    [-22,72,-27,108,4.0],[-21,70,-21,115,4.2],[-20,68,-13,118,4.5],
    [-19,65,-4,118,4.7],[-17,63,5,115,5.1],[-16,60,12,109,5.4],
    [-15,58,17,102,5.8],[-14,55,21,95,6],[-13,53,23,87,6],
    [-11,51,24,79,6],[-10,48,26,72,6]
  ]
  window.craneInk=function craneInk(c,t=0,phase=0,glide=0){
    c.save()
    c.lineJoin=c.lineCap='round'
    const m=c.getTransform(),size=hypot(m.a,m.b),fine=size>.76,small=size<.49
    const beat=t*4.84+phase, power=1-min(1,max(0,glide))
    const rise=cos(beat)*power, effort=sin(beat)*power
    const bank=.46+.092*sin(1.22*t+phase)+.026*rise
    const yaw=.29+.058*sin(.8*t+phase)
    const idle=.047+.051*sin(1.87*t+phase)
    function gradient(x,y,X,Y,...colors){
      const g=c.createLinearGradient(x,y,X,Y)
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
      return g
    }
    function path(s,fill,stroke,w=.4){
      let p=marks.get(s)
      if(!p){p=new Path2D(s);marks.set(s,p)}
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
    }
    function finish(fill,stroke,w=.4){
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    }
    function dot(x,y,r,col){
      c.beginPath();c.arc(x,y,r,0,PI*2);finish(col)
    }
    c.translate(0,1.26*rise+.44*effort)
    c.rotate(.008*effort+.012*sin(.88*t+phase))
    // The shoulder leads, the wrist follows and the long primaries
    // unload last. Integrate the curvature along the span, then project
    // points of every feather through this same moving surface.
    function wing(side){
      const near=side>0
      const sx=[0],sy=[near?-.8:-4.5]
      const fold=max(0,-effort)
      const d=bank*side
      let angle
      for(let j=1;j<=25;j++){
        const s=(j-.5)*5, u=s/120
        const bend=min(1,max(0,(s-27)/58))
        const lag=.12+u*.38+.46*bend
        angle=idle+.093*(1-bend)-.082*bend+power*((.962+.113*u)*cos(beat-lag)+.082)
          -.298*fold*bend+.052*u*u*sin(beat-1.7)+.046*sin(3.9*t+phase+u*4)*u*u
        sx.push(sx[j-1]-side*5*yaw*(.34+.66*cos(angle))+fold*max(0,u-.28)*.89)
        sy.push(sy[j-1]+5*sin(d-angle))
      }
      const twist=.15*effort-.038*rise
      function point(x,s){
        const j=s/5|0,h=s/5-j
        return [x+sx[j]+(sx[j+1]-sx[j])*h,
          sy[j]+(sy[j+1]-sy[j])*h+(x+10)*twist*min(1,s/55)]
      }
      const start=(x,s)=>c.moveTo(...point(x,s))
      const curve=(x,s,a,b,u,v)=>c.bezierCurveTo(...point(x,s),...point(a,b),...point(u,v))
      const paleLine=near?'#32556393':'#22475280'
      const base=point(-14,12),tip=point(-10,104)
      const ivory=gradient(...base,...tip,...(near?['#a3bdba','#e7ebe2','#fffbed']:['#668993','#a8c4c2','#dce4d8']))
      const dark=gradient(...point(0,10),...point(15,64),...(near?['#0b2830','#1e404a','#112d37']:['#173240','#2e5059','#355861']))
      // In a distant flock use the same articulated surface with just
      // three washes. Keeping the primary notches prevents flickering
      // fine outlines as birds move through the haze.
      if(small){
        c.beginPath();start(-9,1)
        curve(8,1,28,1,36,7)
        curve(40,11,36,15,35,16)
        curve(41,18,39,25,36,26)
        curve(37,31,36,35,34,37)
        curve(36,42,32,45,32,46)
        curve(32,51,28,57,27,58)
        curve(28,61,27,67,22,71)
        curve(14,68,1,66,-15,47)
        curve(-9,25,-8,14,-9,1)
        finish(dark)
        c.beginPath();start(-18,53)
        curve(-23,63,-26,87,-26,108)
        curve(-24,110,-23,105,-22,101)
        curve(-22,116,-19,123,-15,109)
        curve(-14,119,-10,122,-6,112)
        curve(-4,123,2,117,3,108)
        curve(6,116,11,111,11,104)
        curve(14,110,17,104,17,97)
        curve(21,101,23,93,21,89)
        curve(25,89,24,82,23,79)
        curve(28,78,26,72,19,66)
        curve(15,62,0,53,-18,53)
        finish(ivory,paleLine,.88)
        c.beginPath();start(-13,1)
        curve(-19,10,-12,19,-16,31)
        curve(-19,40,-27,61,-20,81)
        curve(-3,71,10,58,12,42)
        curve(17,17,15,8,11,2)
        curve(2,1,-8,0,-13,1)
        finish(near?pale:'#b4cbc9',paleLine,.51)
        return
      }
      // Vane width narrows along the last third on the longest quills.
      function quill(x,s,X,S,w,f,primary=false){
        const dx=X-x,ds=S-s,ratio=w/hypot(dx,ds),nx=ds*ratio,ns=-dx*ratio
        const bend=primary ? 1.13 : .67
        const a=x+dx*.38,b=s+ds*.38,A=x+dx*.83,B=s+ds*.83
        const end=min(122,S)
        c.beginPath();start(x,s)
        const trim=primary ? .031 : .056
        curve(a-nx*bend,b-ns*bend,A-nx*.77,B-ns*.77,X-dx*trim-nx*.35,end-ds*trim-ns*.35)
        curve(X-dx*.02-nx*.08,end-ds*.02-ns*.08,X,end,X-dx*trim*.84+nx*.47,end-ds*trim*.84+ns*.47)
        curve(A+nx*1.15,B+ns*1.15,a+nx*1.62,b+ns*1.62,x,s)
        c.closePath();finish(f,primary?paleLine:'#0c263c82',.30)
        if(fine){
          c.beginPath();start(x,s)
          curve(a+nx*.17,b+ns*.17,A-nx*.09,B-ns*.09,X-dx*trim*.93,end-ds*trim*.93)
          finish(null,primary?'#fffdebdf':'#71949c86',.3)
          c.beginPath();start(A-nx*.23,B-ns*.23)
          curve(a+nx*.18,b+ns*.18,a+nx*.73,b+ns*.73,x,s)
          finish(primary?'#7397a136':'#678d994e')
          if(size>1.28){
            c.beginPath()
            for(let k=0;k<5;k++){
              const h=.43+.08*k,j=.31-.018*k
              start(x+dx*h,s+ds*h)
              curve(x+dx*h+nx*j,s+ds*h+ns*j,x+dx*(h+.1)+nx*.42,s+ds*(h+.1)+ns*.42,x+dx*(h+.14)+nx*.51,s+ds*(h+.14)+ns*.51)
            }
            finish(null,primary?'#768b993e':'#85b0ad52',.18)
          }
        }
      }
      // A continuous underlayer keeps feather roots closed during recovery.
      c.beginPath();start(-8,1)
      curve(9,1,29,4,33,9)
      curve(34,22,29,45,23,69)
      curve(13,68,-2,58,-13,46)
      curve(-7,30,-3,15,-8,1)
      finish(dark)
      for(let i=0;i<14;i++){
        const r=i/13,u=4+r*43
        quill(-4+6*sin(PI*r)-6*r,u,35+4*sin(r*PI*1.6)-5*r+1.12*cos(i*2.14),6+59*r+3*sin(PI*r)+.7*sin(i*1.139),5.5,i%3===0&&near?ink:dark)
      }
      c.beginPath();start(-16,47)
      curve(-23,59,-24,68,-21,90)
      curve(-7,104,10,105,20,87)
      curve(22,78,16,64,-16,47)
      finish(ivory)
      for(let i=flight.length-1;i>=0;i--){
        const [x,s,X,S,w]=flight[i]
        quill(x,s,X+max(0,5-i)*(.44*fold+.2*sin(t*7+phase+i)),S,w,ivory,true)
      }
      // Arm and wrist coverts; the trailing scallops sit over the black
      // secondaries without turning the tip of the wing dark.
      const edge=point(-20,47),rear=point(14,43)
      const mantle=gradient(...edge,...rear,...(near?['#fffdf0','#f1f1e4','#b4ccc9']:['#cfdfde','#b4cdcb','#75919b']))
      c.beginPath();start(-13,1)
      curve(-19,9,-13,20,-16,29)
      curve(-17,37,-24,45,-24,58)
      curve(-24,64,-23,79,-18,88)
      curve(-10,76,-1,65,5,60)
      curve(10,54,12,39,13,30)
      curve(16,16,17,4,8,1)
      curve(1,0,-7,0,-13,1)
      finish(mantle)
      for(let j=0;j<2;j++){
        for(let i=14;i>=0;i--){
          const r=i/14,s=1.5+4.2*i
          const x=-9-10*r*r, X=x+((j?14:24)-6*r*r)+1.6*sin(i*2.49), S=s+(j?1:2)+(j?8:15)*r*r
          const w=j?3.5:4.2
          c.beginPath();start(x,s)
          curve(x+6,s-w,X+4,S-w*1.18,X,S)
          curve(X-3,S+w,x+1,s+w,x,s)
          finish(j?(near?'#fff9e970':'#cfdfdf75'):mantle)
          c.beginPath();start(x+4,s)
          curve(X-4,S+w*.62,X-1,S+w*.58,X,S)
          finish(null,near?'#476f7c52':'#2e52674c',j ? .28 : .37)
        }
      }
      c.beginPath();start(-13,1)
      curve(-19,9,-13,20,-16,29)
      curve(-17,37,-24,45,-24,58)
      curve(-24,64,-23,79,-18,88)
      curve(-20,50,-12,43,-11,29)
      curve(-10,17,-12,8,-13,1)
      finish(near?'#fffceaa3':'#d0e1dc85')
      c.beginPath();start(-13,1)
      curve(-19,9,-13,20,-16,29)
      curve(-17,37,-24,45,-24,58)
      curve(-24,64,-23,79,-18,88)
      finish(null,paleLine,.35)
      {
        c.beginPath();start(-23,54)
        curve(-21,46,-17,40,-13,36)
        curve(-17,43,-18,52,-17,57)
        curve(-16,55,-15,54,-13,53)
        curve(-16,62,-19,69,-16,80)
        curve(-22,71,-23,64,-23,54)
        finish(near?'#fffbebb0':'#c1d6ce99')
        if(fine){
          for(let i=0;i<24;i++){
            const s=3+i*1.91,x=-11-7*(s/47)**2+1.22*sin(i*.5),L=6+2*sin(i*2.38)
            c.beginPath();start(x,s)
            curve(x+L*.5,s+.25,x+L,s+1,x+L+1,s+2)
            curve(x+L,s+1.5,x+L*.5,s+.55,x,s)
            finish(i%4===0?'#5e87912e':'#fff7cf80')
          }
        }
        c.beginPath();start(-21,53)
        curve(-21,64,-19,67,-16,73)
        curve(-15,65,-15,63,-14,58)
        finish(null,near?'#85a4a46c':'#688d9861',.38)
      }
    }
    wing(-1)
    // Straight, trailing tarsi and tapering toes, separated in perspective.
    for(const back of [true,false]){
      c.save()
      c.translate(10,back?1.65:4.7)
      c.rotate((back?-.042:-.027)+.016*rise+.012*sin(t*2.75+phase+(back?1:0)))
      c.scale(back ? .954 : 1,1)
      const shade=back?'#284656':ink
      path('M0 -2 Q13 -1.5 30 -.77 C32 -1.6 34 -1.4 35 -.62 L68 -.4 Q70 -1.2 73 -.2 Q80 0 91 -.5 Q88 .6 82 .62 L73 1.1 L88 1.8 Q80 2.3 72 1.77 L83 3 Q76 3 70 1.36 Q49 .32 35 1.12 Q33 2 30 1.12 Q14 2 0 2Z',shade)
      if(fine)path('M7 -.88 L31 -.25 M34 -.22 L67 .05 M72 .3 L83 .08',null,'#a1b4ae8a',.39)
      c.restore()
    }
    // Hackles and face are separate from the white breast. Counter-roll
    // the beak slightly so the gaze stays steady through the downstroke.
    c.save()
    c.translate(-21,0)
    c.rotate(.018*rise+.012*sin(1.46*t+phase))
    path('M6 -7 C-11 -9 -24 -2 -43 -10 C-50 -14 -57 -13 -61 -9 Q-63 -4 -54 -2 C-45 -3 -33 4 -12 3 Q-2 4 5 8Z',gradient(-29,-10,-30,4,'#294958',ink,'#0b202b'),ink,.33)
    path('M5 -7 C-12 -10 -28 -4 -43 -11 Q-53 -16 -60 -10 Q-52 -11 -48 -7 C-40 -7 -37 -4 -30 -4 L-32 -5 C-20 -2 -14 -3 0 -4Z',gradient(-25,-11,-26,-3,pearl,'#bfceca'))
    path('M-61 -9 Q-59 -14 -52 -13.6 Q-48 -13 -47 -11 Q-53 -11.8 -56 -10 Q-58 -9 -61 -9Z','#d53e22','#82211a',.32)
    path('M-59 -11 Q-55 -14 -50 -12 Q-55 -12.6 -59 -11','#ffab55')
    path('M-60 -9.3 Q-68 -9 -81 -6.2 L-59 -6.4Z',gradient(-70,-9,-70,-6,'#b5af7e','#967955','#544937'),ink,.35)
    path('M-81 -6.2 L-60 -7.6',null,'#1e3333',.32)
    dot(-56.65,-8,1.07,'#dcb976');dot(-56.46,-8,.79,'#051f25')
    if(fine){
      dot(-56.71,-8.33,.32,pearl)
      path('M-55 -5 C-47 -6 -42 .4 -30 -.4 M-47 -5 Q-43 -5 -39 -3 M-36 -.95 Q-29 .5 -19 .13',null,'#839fa675',.26)
    }
    c.restore()
    // White rectrices and the long, softly rounded breast.
    path('M10 -7 Q18 -10 41 -6 Q40 -4 33 -4 Q39 -4 42 -3 Q41 -2 35 -1 Q39 -1 39 .5 L32 1 L38 2 Q27 5 14 4Z',gradient(30,-7,30,4,pearl,'#bbcdcb','#829ca5'),wash)
    path('M-29 -5 Q-24 -5 -17 -8 C-1 -14 17 -8 30 -1 L26 -.4 L30 1 Q26 2 23 2 L27 3 C18 6 7 12 -9 10 C-20 9 -23 4 -30 2 Q-28 2 -25 2 L-27 .8 L-23 1 Q-26 0 -28 -2 Q-25 -.7 -21 -1 Q-25 -2 -29 -5Z',gradient(-3,-9,-3,11,pearl,pale,'#d8e4df','#88a4aa'),wash,.51)
    if(!small){
      path('M-13 3 Q-7 8 9 6 L3 7 Q11 7 22 3 Q7 10 -6 8 Q-11 7 -13 3','#61899543')
      path('M-21 2 Q-15 7 -11 6 M-19 1 Q-10 5 -6 4 M7 3 Q14 4 22 0 M18 -5 Q30 -3 36 -4 M21 -2 L33 -1',null,'#52717f77',.36)
    }
    wing(1)
    c.restore()
  }
})()
