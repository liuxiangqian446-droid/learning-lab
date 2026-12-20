// 河西行旅 · figures travel towards the left. The calling scroll moves
// the group by -9 units per second. Foot contact is in ground coordinates.
;(() => {
  'use strict'
  const {cos,sin,PI,max,min,hypot,atan2,floor}=Math
  const tau=2*PI, ink='#192a30', umber='#39241e', gold='#f0bf65', jade='#22505a', red='#b43b26'
  const pathCache=new Map()
  // X, scale, offset through the gait, carriage of the head, coat
  const train=[
    [-156,1,.32,.025, ['#efbd6a','#b16b36','#6b3d28','#372726']],
    [-67,.956,.11,-.19, ['#b16a3e','#83422a','#512d24','#30211e']],
    [18,1.028,.72,-.055, ['#eeb66d','#bc753c','#793b23','#41261c']],
    [153,.975,.94,.125, ['#f4d591','#dba56a','#955636','#523522']],
    [233,.807,.55,-.32, ['#de9650','#a36038','#633623','#412822']]
  ]
  window.caravanInk=function caravanInk(c,t=0){
    c.save()
    c.lineCap=c.lineJoin='round'
    const M=c.getTransform(),fine=hypot(M.a,M.b)>1.32
    function path(data,fill,stroke,width=.54){
      let p=pathCache.get(data)
      if(!p){p=new Path2D(data);pathCache.set(data,p)}
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
    }
    function line(points,col,width=.55,fill){
      c.beginPath();c.moveTo(points[0],points[1])
      for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1])
      if(fill){c.fillStyle=fill;c.fill()}
      if(col){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
    }
    function oval(x,y,w,h,col,r=0){
      c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fillStyle=col;c.fill()
    }
    function shade(x,y,u,v,...colors){
      const g=c.createLinearGradient(x,y,u,v)
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
      return g
    }
    function rope(x,y,X,Y,sag,color=umber,width=.66){
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)*.5,(y+Y)*.5+sag,X,Y)
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    function joint(x,y,u,v,a,b,col){
      const d=hypot(u-x,v-y),p=(v-y)/d,q=(x-u)/d
      line([x-p*a,y-q*a,u-p*b,v-q*b,u+p*b,v+q*b,x+p*a,y+q*a],null,0,col)
      oval(x,y,a,a,col);oval(u,v,b,b,col)
    }
    // From touchdown to push-off the foot moves exactly opposite to
    // the scroll. A cubic return starts and ends at contact velocity.
    function stride(cycle,period,scale,stance,lift){
      const u=cycle-floor(cycle),v=max(0,(u-stance)/(1-stance))
      const x=(u-stance*.5-v*v*(3-2*v))*9*period/scale
      return [x,-lift*sin(v*PI)**2,v]
    }
    function leg(front,far,wave,s,period,coat,bob){
      const [step,lift,k]=stride(wave+(front?-.09:0)+(far ? .5 : 0),period,s,.676,4.36)
      const base=(front?-15:15)+(far?1.7:-1.3)
      const fx=base+step,fy=lift-1.5,flex=sin(k*PI)
      const X=base+(front ? .4 : -1),Y=-36+bob
      const knee=base+.38*step+(front?-1.4-5*flex:3.3+4*flex),h=-18+lift*.46
      const ankle=fx+1.15+1.65*flex
      const dark=far?coat[3]:coat[2]
      if(lift>-.7)oval(fx-.9,-.18,4.43,.64,'#351c187a')
      joint(X,Y,knee,h,4.52,1.65,dark)
      joint(knee,h,ankle,fy-2.5,1.26,.89,far?coat[3]:'#562f21')
      joint(ankle,fy-2.5,fx,fy,.96,1.49,dark)
      oval(fx-1.13,fy+.13,3.14,1.29,coat[3],-.085+.22*flex)
      if(!far){
        joint(X-.9,Y-1,knee-.6,h,2.53,1.08,coat[1])
        line([X-2.4,Y-1,X-1.2,Y+5,(X+knee)*.5-1.28,Y+10,knee-.5,h-2],coat[0],.62)
        oval(knee+.1,h,1.82,1.67,coat[2])
        oval(knee-.4,h-.57,1.07,.86,coat[1])
        line([knee-.86,h+.9,ankle-.63,fy-3],coat[0],.58)
        line([fx-3.7,fy+.2,fx-2.4,fy-.47,fx+.1,fy-.72],coat[1],.55)
        if(fine)line([knee-1.28,h-.11,knee,h+.4,knee+.77,h],coat[3],.44)
      }
    }
    function neck(i,col,alpha,wave){
      const [light,mid,dark,shadow]=col
      c.save();c.translate(-19,-39);c.rotate(alpha)
      path('M6 -1 Q-5 13 -12 3 C-16 -1 -13 -12 -18 -15 Q-22 -17 -20 -21 L-15 -24 Q-9 -21 -9 -14 Q-8 -8 -3 -7 L3 -5Z',
        shade(-18,-17,-8,3,light,mid,mid,dark),shadow,.66)
      path('M-15 -22 Q-8 -23 -8 -15 L-6 -16 L-6 -13 Q-4 -13 -3 -9 L0 -10 L-2 -8 L2 -6 L-2 -4 Q-11 -8 -11 -13 Q-12 -18 -15 -22',
        shade(-12,-23,-4,-6,dark,shadow,dark))
      path('M-18 -16 Q-13 -14 -13 -6 C-13 -1 -10 4 -6 5 L-8 6 L-11 4 L-11 6 L-13 3 L-14 4 Q-13 -7 -18 -16',dark)
      path('M-17 -17 Q-12 -17 -11 -10 M-12 -8 Q-10 -2 -7 -2 M-10 -12 L-8 -9',null,light,.61)
      path('M-12 -21 Q-9 -13 -6 -12 L-7 -14 L-4 -10 L-4 -12 L0 -6 L-7 -9 Q-11 -12 -12 -21',shadow)
      path('M-16 -15 Q-12 -14 -10 -8 L-12 -11 Q-12 -7 -9 -4 L-12 -6 Q-10 -3 -8 -1 Q-14 -3 -16 -15',dark)
      if(fine)path('M-14 -15 Q-10 -8 -8 -8 M-11 -8 L-8 -6 M-13 -6 L-10 -2 M-15 -11 L-12 -7 M-8 -11 L-4 -7',null,light,.33)
      // A broad, cleft muzzle below the eye and short furry ears.
      c.translate(-15,-21);c.rotate(.07*sin(wave-.5)-alpha*.53)
      path('M-1 -1 Q0 -7 3 -6 L2 -2 Q8 -6 4 -1 L2 1',dark,shadow,.43)
      path('M-12 3 Q-10 0 -6 -1 Q-3.5 -4 .5 -3 Q5 -1 3 3 Q2 4 -2 5 Q-7 4 -10 7 Q-13 7 -12 3Z',
        shade(-5,-3,-4,7,light,mid,dark),shadow,.46)
      path('M-12 3 Q-10 1 -7 2 L-5 4 L-10 6 Q-13 7 -12 3','#e4b173')
      path('M-12 5 L-8 4.8 L-6 4 M-11 3.5 L-10 3 M-4 -.7 L-2 -1.1',null,ink,.62)
      oval(-2.86,.1,.83,.53,ink,-.28);oval(-3.1,-.1,.23,.21,'#fff1b5')
      path('M-8.6 .3 L-7 5 L1 3 L2 -2 M-6.8 5 Q-5.1 8 0 4',null,shadow,1.18)
      path('M-8.6 .3 L-7 5 L1 3 L2 -2',null,i%2?gold:'#d85e34',.59)
      oval(-7,5,.8,.8,gold)
      path('M-5 5 Q-5 8 -2 9 L-2 8 L0 9 L0 7 L1 8 L-1 5Z',dark)
      c.restore()
    }
    function bell(x,y,wave,size){
      c.save();c.translate(x,y);c.scale(size,size);c.rotate(.24*sin(wave-.14))
      path('M0 -1 V3 M-2 7 H2',null,umber,.88)
      path('M-1.4 5 Q-1.3 2.2 0 2 Q1.6 2 1.4 5 L2 6 L-1.9 6Z',gold,umber,.55)
      line([-.4,3,-.7,5],'#fff1ae',.5)
      c.restore()
    }
    function load(i,wave){
      const blue=i===0||i===3
      c.save();c.translate(.35*sin(wave),.54*cos(2*wave+.45));c.rotate(.028*sin(wave+.32))
      const main=blue?jade:red,deep=blue?'#102b38':'#67291f'
      path('M-16 -48 Q-6 -51 15 -49 L14 -29 L11 -27 L-14 -28Z',shade(0,-48,0,-28,deep,main,deep),ink,.66)
      path('M-14 -45 L-12 -30 L12 -29 L13 -45 M-13 -31 L12 -30',null,gold,.69)
      for(let j=-11;j<=11;j+=2.2){
        line([j,-28,j+.45*sin(wave+j),-25.6-.54*cos(j)],j<-5||j>5?main:gold,.88)
      }
      if(i===4){
        path('M-13 -43 L0 -32 L13 -44 M-13 -39 L0 -31 L13 -39 M-10 -45 L0 -35 L10 -45',null,gold,.75)
        path('M-4 -41 L0 -45 L4 -41 L0 -37Z',gold,ink,.49)
        c.restore();return
      }
      if(i===2){
        path('M-13 -45 Q0 -48 11 -49 L10 -39 Q-2 -37 -14 -42Z',umber,ink)
        c.restore();return
      }
      // Folded cloth and a bundle strapped to the near side of the rack.
      const size=i===1 ? .87 : 1
      c.scale(size,1)
      if(i!==3){
        path('M-13 -46 Q-14 -51 -9 -52 L11 -52 Q17 -50 14 -47 L10 -44 L-11 -43Z',
          shade(0,-53,0,-43,'#f0d49d','#c28d59','#7c4531'),umber)
        path('M-11 -49 Q-7 -48 -5 -49 M2 -50 L11 -49 M8 -50 Q11 -52 13 -50',null,'#edc783',.73)
      }
      if(i===1||i===3){
        path('M-13 -45 L-11 -33 L12 -34 L14 -45Z',shade(0,-45,0,-33,'#d9a05b','#975835','#6a3626'),ink,.86)
        for(let k=0;k<5;k++)line([-12.3+k*.24,-44+2*k,13-k*.28,-44.4+2*k],'#dca35d',.61)
        if(fine)for(let j=-10;j<13;j+=2.2)line([j,-44,j*.88,-34],'#492c1c98',.56)
        path('M-14 -46 L15 -46 L14 -43 L-13 -43Z','#a97641',umber)
        if(i===3){
          for(let j=0;j<2;j++){
            const y=-49-j*4.3
            joint(-9+j*3,y,8+j*2,y,2.6,2.72,j?red:jade)
            oval(9+j*2,y,2,2.54,gold);oval(9+j*2,y,.99,1.56,umber)
          }
        }
      }else{
        path('M-13 -44 L-11 -35 L-2 -33 L13 -37 L13 -45 L-5 -47Z',shade(0,-47,0,-33,'#ce5030','#913123','#5d2824'),umber,.79)
        path('M-11 -42 Q0 -38 12 -43 M-8 -39 L2 -37 L12 -40',null,gold,.71)
      }
      const start=i===3?-55:-52
      for(const x of [-8,7]){
        line([x,start,x+.3,-43,x*.78,-33],umber,2.29)
        line([x-.32,start,x-.08,-43,x*.78-.3,-34],gold,.7)
      }
      path('M-12 -44 L8 -34 M-10 -34 L12 -44',null,'#45271c',.89)
      oval(-.3,-39,1.43,1.21,gold)
      c.restore()
    }
    function camel(i){
      const [x,s,offset,tilt,col]=train[i]
      const [light,mid,dark,shadow]=col
      const period=2.42*s+.21
      const cycle=t/period+offset,wave=tau*cycle,bob=.59*cos(2*wave)+.18*sin(wave)
      const alpha=tilt+.08*sin(wave-.52)+.029*cos(2*wave)+.031*sin(t*.9+i)
      c.save();c.translate(x,0);c.scale(s,s)
      oval(-1,-.25,29,1.21,'#321c1a4d')
      for(const front of [false,true])leg(front,true,cycle,s,period,col,bob)
      c.save();c.translate(0,bob)
      c.save();c.translate(19,-43);c.rotate(-.23+.17*sin(wave-.6)+.085*sin(t*4+i))
      path('M-1 0 Q5 6 1 15 T3 25 M3 21 L4 24',null,dark,1.4)
      path('M1 17 Q1 22 6 25 L4 25 L6 27 Q-2 24 1 17',shadow)
      c.restore()
      path('M-22 -38 C-22 -47 -18 -48 -17 -55 Q-15 -63 -13 -62 L-13 -64 Q-10 -61 -7 -57 L-6 -58 Q-6 -54 -3 -52 Q0 -49 3 -53 C6 -56 6 -63 10 -63 L11 -65 L13 -63 L14 -64 Q17 -62 18 -54 L20 -51 C25 -45 25 -32 18 -30 L14 -31 Q5 -24 -11 -28 Q-24 -27 -22 -38Z',
        shade(-5,-64,4,-27,light,mid,mid,dark),shadow,.61)
      path('M-17 -54 Q-14 -62 -13 -62 L-13 -64 L-10 -61 L-7 -56 L-12 -60 L-13 -58 L-14 -60Z M4 -54 Q8 -65 10 -63 L11 -65 L13 -63 L14 -64 L17 -59 L13 -61 L14 -59 L10 -61Z',dark)
      path('M-17 -54 L-13 -60 L-11 -57 M4 -54 L9 -61 L10 -58 M17 -50 Q23 -46 21 -38',null,light,.89)
      for(const [u,v] of [[-13,-62],[11,-63]]){
        c.save();c.translate(u,v)
        path('M-5 12 Q-3 0 .6 .4 Q4 1 5 8 L2 5 L3 8 L.9 6 L3 10 L-.7 7 L-1 9 L-2 7 L-3 11 L-3 7Z',
          shade(-1,0,1,11,dark,mid,light+'30'))
        path('M-3 6 L-2 3 L-2 6 M0 3 L1 7 M2 4 L4 8 M-1 3 L0 4',null,light,.4)
        c.restore()
      }
      path('M-13 -31 Q-3 -27 8 -31 L15 -35 Q12 -27 9 -27 L9 -29 L5 -26 L6 -28 L-2 -25 L-1 -27 L-8 -26 L-7 -27 L-13 -28Z',shadow)
      c.restore()
      for(const front of [false,true])leg(front,false,cycle,s,period,col,bob)
      c.translate(0,bob)
      path('M10 -34 C10 -44 24 -50 22 -37 L18 -29 L16 -27 L16 -30 L13 -28 L14 -30Z M-22 -34 C-24 -43 -14 -45 -11 -37 L-14 -28 L-17 -30 L-16 -27 L-19 -28Z',
        shade(0,-42,0,-27,mid,mid,dark))
      path('M14 -42 Q20 -44 20 -39 M18 -34 L16 -30 M-17 -39 Q-20 -35 -18 -32',null,light,.62)
      if(fine)for(let k=0;k<16;k++){
        const u=16.5+3*cos(i+2.94*k),v=-39+.58*k
        line([u,v,u+.83,v+1.2,u+.4,v+2.36],k%2?dark+'7c':light+'92',.34)
      }
      neck(i,col,alpha,wave)
      path('M-26 -47 Q-29 -40 -26 -34 Q-17 -38 -14 -46 M-16 -45 Q-10 -29 2 -26 M1 -26 Q12 -27 17 -45',null,umber,1.32)
      path('M-26 -47 Q-29 -40 -26 -34 Q-17 -38 -14 -46',null,i%2?gold:'#eb7135',.77)
      bell(-25,-35,wave,.96);bell(-22,-37,wave,.61)
      load(i,wave)
      if(i===2)person(0,2,wave)
      c.restore()
      const beta=.07*sin(wave-.5)-alpha*.53
      const X=-15-7*cos(beta)-5*sin(beta),Y=-21-7*sin(beta)+5*cos(beta)
      return [x+s*(-19+X*cos(alpha)-Y*sin(alpha)),s*(-39+bob+X*sin(alpha)+Y*cos(alpha))]
    }
    function standard(wave){
      c.save();c.translate(-7,-26);c.rotate(-.047+.041*sin(wave))
      line([0,22,0,-57],ink,1.63)
      line([-.34,20,-.34,-57],gold,.56)
      oval(0,-57,1.57,1.89,gold)
      for(let j=0;j<3;j++){
        const y=-53+j*6.62
        const sway=1.1*sin(2.2*t-j*.54)
        line([0,y-1,-2+sway,y+5,-.1+sway,y+4.5,2+sway,y+6,.92,y],null,0,j===1?ink:'#842a24')
        line([-1.21,y,1.2,y],gold,.94)
      }
      const billow=x=>1.34*sin(3.1*t-x*.178)+x*.092+.68*sin(2.1*t-x*.28)
      const underside=x=>billow(x-2)+13+sin(3*t-.16*x)*.36
      const cloth=[],under=[]
      for(let j=0;j<=22;j++){
        cloth.push(j,billow(j)-54)
        under.unshift(j,underside(j)-54)
      }
      line([...cloth,...under],'#782f20',.62,shade(0,-48,22,-50,'#8d241e','#ce4322','#a62e1f','#c64c29'))
      for(const [edge,height] of [[billow,0],[underside,1]]){
        const points=[]
        for(let j=0;j<=22;j++){
          points.push(j,edge(j)-54)
        }
        // The two free ribbons ripple with a longer delay at the tips.
        const a=[],b=[]
        for(let j=20;j<=39;j++){
          const y=edge(j)-54+(height?1:-1)*.13*(j-22)
          a.push(j,y);b.unshift(j,y+(height?-1:1)*(40-j)*.098)
        }
        line([...a,...b],red,.38,red)
        line(points,gold,.71)
      }
      c.translate(10,-47.6+billow(10))
      path('M-5 1 Q-4 -2 -2 -2 L-3 -4 Q2 -2 3 0 L6 -2 Q4 3 0 3 L2 1 L-2 1 L-4 3 L-3 .2Z',gold)
      c.restore()
    }
    function person(x,role,rideWave=0){
      const rider=role===2,leader=role===0,s=[1.07,.995,1,.95][role]
      const period=1.74+.13*sin(role),cycle=t/period+.39*role
      const wave=rider?rideWave:cycle*tau,bob=.48*cos(2*wave-.9)
      const color=[red,jade,'#823121','#d4a068',jade][role]
      const light=['#eb9256','#72a29a','#e4763c','#ffda89','#609296'][role]
      const shadeInk=role===3?'#653522':ink
      c.save();c.translate(x,rider?-31:0);c.scale(s,s)
      if(!rider){
        oval(-.3,-.19,13,.92,'#43292175')
        for(let j=0;j<2;j++){
          const [X,Y,v]=stride(cycle+j*.5,period,s,.615,3.09)
          const k=X*.47-1.3-2*sin(v*PI)
          joint(.2,-17+bob,k,-9+Y*.36,3.4,2,j?shadeInk:'#47312a')
          joint(k,-9+Y*.36,X,Y-2,2,1.58,j?'#392a25':ink)
          oval(X-1,Y-1.05,3.26,1.08,ink,-.114)
          line([X-1,Y-4,X+1,Y-4.3],light,.64)
        }
      }else{
        joint(0,-19,-8,-13,3,2.7,ink)
        joint(-8,-13,-7,-4,2.44,1.64,umber)
        oval(-7.92,-4,3.12,1.27,ink)
        path('M-12 -3 L-5 -3 L-2 -17',null,gold,.62)
      }
      c.translate(0,bob)
      c.rotate(.039*sin(wave)+.064)
      const robe=shade(-5,-30,4,-12,light,color,color,shadeInk)
      if(leader)standard(wave)
      const lift=2.83*sin(wave)
      if(!leader&&!rider){
        path('M2 -33 L7 -31 Q11 -27 8 -20 L3 -20Z','#946134',ink,.6)
        path('M4 -32 L6 -22 M8 -29 L8 -23',null,gold,.74)
      }
      const hand=rider?-9:leader?-7:-3+lift
      joint(-2,-30,-5,-24,2.55,2.2,shadeInk)
      joint(-5,-24,hand,leader?-26:-21,2.18,1.68,color)
      oval(hand-.5,leader?-26:-21,1.47,1.62,'#db8d51')
      path(rider?'M-3 -32 Q2 -36 5 -30 L4 -23 L9 -14 L4 -11 L-5 -12 L-10 -15 L-4 -23Z':
         'M-3 -33 Q3 -35 5 -30 L4 -24 Q5 -19 10 -11 L5 -12 L6 -10 Q0 -11 -6 -10 L-4 -21 L-6 -27Z',robe,ink,.68)
      if(!rider){
        const H=leader?-7:-10
        line([-5,-19,-6+lift*.28,H,-1,H-.12,6,H-1,11+lift*.87,H,5,-22],null,0,robe)
        line([-4,-19,-6+lift*.28,H,-1,H-.12,6,H-1,11+lift*.87,H],shadeInk,1.11)
        line([0,-19,-3+lift*.28,H-1,1,H-2],null,0,shadeInk+'c1')
        line([.4,-19,3,H-1,5,H-1.5],null,0,shadeInk+'a8')
        line([2,-19,6,H-2,7,H-4],null,0,light+'aa')
        line([-5+lift*.28,H-1.5,5,H-2.6,9+lift*.78,H-1.6],light,.55)
      }
      path('M-4 -32 L.5 -24 L3 -31 M-4 -21 L4 -22 M-3 -16 L-4 -11 M3 -18 L5 -13',null,light,.74)
      path('M-4 -33 L0 -27 L1 -24 L-4 -28Z',shadeInk)
      path('M-5 -22 Q-2 -21 4 -23 L5 -20 L-5 -19Z',ink)
      oval(-3,-20.6,1.15,1.1,gold)
      if(leader||rider){
        line([3,-21,8,-20,13,-20+sin(wave),16,-22+2*cos(t*3)],'#8d2f22',1.63)
        line([3,-21,7,-19,12,-19+sin(wave)],'#e8a751',.63)
      }
      c.save();c.translate(-1.76,-35.6);c.rotate(.091*sin(wave))
      path('M-3 -3 L2 -3 L2 1 L1 4 L-2 3 L-3 1 L-4 1 L-3 -.4Z','#c47543',umber,.5)
      path('M-3 -.4 L-1.8 -.6 M-3 2 L-1.5 2 M1 0 L1.4 1',null,ink,.6)
      path('M-3 2 Q-.4 3 1 1 Q1.4 5 -2 6 L-1.6 4 L-3 5Z',ink)
      if(leader||rider){
        path('M-4 -2 L-3 -6 Q-2 -6 0 -6 L1 -8 L3 -7 L4 -4 L3 1 L1 .4 L0 -2Z',ink,ink)
        path('M-3 -4 L3 -4 M3 -3 L7 4',null,leader?gold:'#d97039',.91)
      }else{
        path('M-4 -2 Q-5 -5 -1 -6 L-1 -8 Q3 -8 4 -2 L3 2 L1 1 L0 -2Z',role===1?'#e8c889':ink,ink,.49)
        line([-3,-3,3,-4,5,2,9,3+sin(wave)],role===1?'#7b3a22':'#e0b56c',.89)
      }
      c.restore()
      const ex=rider?-6:leader?.1+lift:6.4,ey=rider?-25:-22
      joint(.3,-30,2,-24,2.77,2.48,color)
      line([-1,-30,3,-31,5,-25,ex+2,-20,1,-21],null,0,robe)
      joint(2,-24,ex,ey,2.54,1.64,color)
      line([-.7,-29,.44,-24,ex-.1,ey+.7],light,.68)
      oval(ex,ey,1.57,1.67,shadeInk)
      oval(ex+(ex<0?-1:1.34),ey+.2,1.26,1.21,'#e7aa67')
      if(!leader&&!rider){
        rope(ex+1,ey,ex+1,ey+7,3,umber,.92)
        oval(ex+1.7,ey+3.21,1.51,2.88,umber)
        oval(ex+1.7,ey+3.11,.83,1.9,gold)
      }
      c.restore()
      return [x+(ex+1)*s,(ey+bob+.62)*s]
    }
    // Slacken the leads as each muzzle dips. The line back to each
    // pack is tied high so it clears the legs on the forward swing.
    const anchors=[]
    person(-265,0)
    const handA=person(-221,1),handB=person(84,3)
    for(let i=0;i<train.length;i++)anchors.push(camel(i))
    const leads=[handA,[-141,-43],[-52,-41],handB,[167,-42]]
    for(let i=0;i<leads.length;i++){
      const [x,y]=leads[i],[u,v]=anchors[i]
      const sag=12+(i===0||i===3?7:0)+1.55*sin(t*2+i)
      rope(x,y,u,v,sag,ink,.89)
      if(fine)rope(x,y-.54,u,v-.54,sag,'#d3a052',.36)
    }
    const [x,y]=anchors[2]
    rope(12,-56,x,y,8,umber,.7)
    c.restore()
  }
})()
