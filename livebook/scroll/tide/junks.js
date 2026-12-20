// 手卷舟楫。All marks are vector paths, in local units. Bow +X, waterline Y=0.
// The sail battens, planking and dry-brush strokes are drawn once per scale.
// Crew, lanterns, streamers and the sweep are articulated in that same frame.
;(()=>{
  'use strict'
  const {PI,sin,cos,min,max,abs,pow,hypot}=Math
  const mix=(a,b,t)=>a+(b-a)*t
  const deep='#071f2a',ink='#102e39',blue='#214655',green='#40615d'
  const umber='#613c2c',wood='#995a33',reed='#c88c47',trim='#e6b764'
  const glint='#ffe29b',paper='#f6deb0',red='#bb3923',hot='#ef532b'
  const measure={
    tall: {top:225,beam:23,sheer:12,mast:210,seed:1237},
    cabin:{top:79,beam:16,sheer:9,seed:5263},
    skiff:{top:64,beam:10,sheer:10,seed:1733},
    raft: {top:75,beam:6,sheer:1,seed:2111}
  }
  function pen(c,seed=1723){
    const rnd=()=> (seed=seed*48271%2147483647)/2147483647
    function draw(col,p,width=0,close=false){
      c.beginPath();c.moveTo(p[0],p[1])
      for(let i=2;i<p.length;){
        if(p[i]==='Q'){c.quadraticCurveTo(...p.slice(i+1,i+5));i+=5}
        else if(p[i]==='C'){c.bezierCurveTo(...p.slice(i+1,i+7));i+=7}
        else {c.lineTo(p[i],p[i+1]);i+=2}
      }
      if(close)c.closePath()
      if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
      else {c.fillStyle=col;c.fill()}
    }
    const fill=(col,...p)=>draw(col,p,0,true)
    const line=(col,w,...p)=>draw(col,p,w)
    function dot(col,x,y,r,h=r,tilt=0){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,tilt,0,2*PI);c.fill()
    }
    function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function grad(x,y,X,Y,stops){
      const g=c.createLinearGradient(x,y,X,Y)
      for(const [i,t] of stops.entries())g.addColorStop(i/(stops.length-1),t)
      return g
    }
    // The reed pen catches at the first contact and tapers at the release.
    function scratch(col,w,x,y,X,Y){
      const d=max(.1,hypot(X-x,Y-y)),a=(y-Y)/d*w,b=(X-x)/d*w
      fill(col,x,y,mix(x,X,.2)+a*.52,mix(y,Y,.2)+b*.52,X,Y,mix(x,X,.35)-a*.47,mix(y,Y,.35)-b*.47)
    }
    c.lineJoin=c.lineCap='round'
    return {c,draw,rnd,fill,line,dot,rect,grad,scratch}
  }
  function lamp(B,x,y,s,t){
    const {c,fill,line,dot,rect}=B
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(.062*sin(t*1.71+x))
    const g=c.createRadialGradient(0,6,0,0,6,12)
    g.addColorStop(0,'#ffb51ee6');g.addColorStop(.27,'#fc79195a');g.addColorStop(1,'#f35b1400')
    dot(g,0,6,12)
    line(ink,.58,0,0,0,8)
    dot('#c64115',0,5.7,3.05,3.89)
    dot('#f8831c',.2,5.58,2.54,3.53)
    dot('#ffd760',.21,5.45,1.97,3.26)
    dot('#fff4af',.34,5.18,.89,2.75)
    rect(umber,-1.79,1.77,3.58,.75);rect(umber,-1.64,8.69,3.28,.7)
    line(red,.82,0,9.28,.17,12.17);line(trim,.45,.5,9.66,.76,11.91)
    c.restore()
  }
  function flag(B,x,y,size,t,col=hot){
    const {c,line,fill}=B
    c.save();c.translate(x,y);c.scale(size,size)
    const path=[],edge=[]
    for(let j=0;j<=25;j++){
      const u=j/25,v=sin(t*3.19-7.7*u+x),w=sin(t*5.17-15*u+x)
      const X=-u*(28+.76*v),Y=u*(1.9*v+2.15+.6*w)+.51*(sin(t*2.7-6*u)-sin(t*2.7))
      const h=(1-u*.929)*(4.87+v*.53)
      path.push(X,Y);edge.unshift(X,Y+h)
    }
    fill(col,...path,...edge)
    line('#efaa46',.49,...path.slice(0,36))
    line(umber,.48,0,-.39,0,5.3)
    c.restore()
  }
  function mast(B,x,y,top,dx,w){
    const {fill,line,dot}=B,X=x+dx
    fill(deep,x-w,y,X-w*.5,top,X+w*.5,top,x+w,y)
    line(wood,w*.84,x,y,X,top)
    line(trim,w*.27,x+w*.66,y,X+w*.27,top)
    dot(ink,X,top,w*.84);dot(glint,X+.27,top-.3,w*.37)
    for(const q of [.043,.061,.119,.384,.753,.925,.95]){
      const a=mix(X,x,q),b=mix(top,y,q)
      line(umber,.98*w,a-w,b,a+w,b-.29)
      line(reed,.31*w,a-w,b-.5,a+w,b-.81)
    }
  }
  // Club-ended Chinese battens spread like a fan. A separate bowed membrane
  // between every pair catches amber light, with fine warp and weft visible.
  function sail(B,fore){
    const {c,draw,fill,line,dot,grad,rnd,scratch}=B
    const n=fore?7:10,w=fore?.77:1
    function rib(i){
      const v=i/n,a=sin(v*PI),b=v*v
      if(fore)return [47-9*a-4*v,-142+111*v,75+12*a+9*v,-122+74*v]
      return [-29-17*a-23*v,-199+166*v,16+18*a+17*v,-165+111*v]
    }
    function point(i,u){
      const [x,y,X,Y]=rib(i)
      return [mix(x,X,u)+2.52*w*sin(u*PI),mix(y,Y,u)+(4.3-i*.14)*w*sin(PI*u)]
    }
    function cloth(i,u,v){
      const a=point(i,u),b=point(i+1,u)
      return [mix(a[0],b[0],v)+1.29*w*sin(PI*v),mix(a[1],b[1],v)-.58*w*sin(u*PI)*sin(v*PI)]
    }
    for(let i=0;i<n;i++){
      const [x,y,X,Y]=rib(i),k=i/n
      const path=[]
      for(let j=0;j<=16;j++)path.push(...point(i,j/16))
      for(let j=1;j<=6;j++)path.push(...cloth(i,1,j/6))
      for(let j=15;j>=0;j--)path.push(...point(i+1,j/16))
      for(let j=5;j>=1;j--)path.push(...cloth(i,0,j/6))
      const colors=fore?
        ['#a74d2e','#d98241','#f0aa53','#ffc76a','#ffe49a']:
        k<.49?['#c76c37','#e7a559','#f7cb7b','#ffe1a2','#fff0bd']:
        k<.8?['#ae542e','#dc8744','#f4b762','#fdd582','#ffe9ac']:
          ['#984122','#c67136','#e89c4a','#f4bc66','#ffdf8d']
      draw(grad(x,y,X,Y,colors),path,0,true)
      c.save();c.clip()
      // A band of attached shadow below the upper batten.
      const m=point(i,.53),e=point(i+1,.53)
      draw(grad(...m,...e,['#73301666','#9d492014','#ffe1a312','#ffe1a32d','#72320e41']),path,0,true)
      const patches=fore?5:7
      for(let j=1;j<patches;j++){
        const u=j/patches
        line('#90441a4d',.39,...cloth(i,u,0),'Q',...cloth(i,u+.014,.43),...cloth(i,u,1))
        line('#fff8c644',.38,...cloth(i,u+.006,0),...cloth(i,u+.006,1))
        if((j*17+i*31)%9===1){
          const b=u+1/patches
          fill('#8b45241c',...point(i,u),...point(i,b),...point(i+1,b),...point(i+1,u))
        }
      }
      for(let j=0;j<123;j++){
        const u=rnd(),v=rnd(),size=.07+rnd()*.46
        const fiber=rnd()<.52?'#7b350622':'#fffcc344'
        scratch(fiber,.12+.34*rnd(),...cloth(i,u,v),...cloth(i,u+.004,min(1,v+size)))
      }
      for(let j=0;j<11;j++){
        const u=j/10
        scratch('#733b153b',.38,...point(i,u),...cloth(i,max(0,u-.036),.4+rnd()*.26))
        scratch('#fff8b65c',.36,...point(i+1,u),...cloth(i,max(0,u-.062),.56))
      }
      c.restore()
      for(const u of [0,1]){
        const a=point(i,u),b=point(i+1,u),m=cloth(i,u,.54)
        line(u?wood:umber,u?.69:1.26,...a,'Q',m[0]+1.32*w,m[1],...b)
        line(u?glint:reed,u?.61:.43,a[0]+.48,a[1],'Q',m[0]+1.89*w,m[1],b[0]+.48,b[1])
      }
    }
    for(let i=0;i<=n;i++){
      const [x,y,X,Y]=rib(i),edge=i===0||i===n
      const p=[x-1.3,y]
      for(let j=0;j<=20;j++)p.push(...point(i,j/20))
      p.push(X+1,Y)
      draw(edge?ink:'#5c311cec',p,w*(edge?1.71:.96))
      draw(edge?trim:'#e29e4a',p.map((u,j)=>j%2?u-.43:u),w*.35)
      dot(umber,x,y,.7*w);dot('#fcd080',X,Y,.69*w)
    }
    // Reefing lines and an eyelet at each station.
    for(const u of [.055,.812]){
      for(let i=0;i<n;i++){
        const a=point(i,u),b=point(i+1,u)
        line('#68331894',.42,...a,'Q',a[0]-2.18,mix(a[1],b[1],.56),...b)
        line(umber,.79,a[0]-.36,a[1]-1.11,a[0]+.5,a[1]+1.14)
      }
    }
  }
  // A robe is drawn around the actual elbow, so the sleeve stays attached
  // when the sweep turns. Feet stay planted while the hips shift in the pull.
  function figure(B,x,y,h,coat,opts={}){
    const {c,fill,line,dot,scratch}=B
    const {hat=false,face=1,sweep=false,time=0,braid=false,shawl=false}=opts
    const t=sweep?time*1.29+x:0,strain=sweep?sin(t):0
    let blade
    const hip=1.2*strain,neck=hip+strain*1.91
    c.save();c.translate(x,y);c.scale(face*h/24,h/24)
    dot('#0a201f82',-.24,.1,4.72,.82)
    fill(deep,-3.41,-7.5,-.12,-6.8,-2.71,-.92,-1.31,-.12,-4.18,-.07)
    fill(ink,2.84,-7.04,3.38,-1.62,5.14,-.73,4.83,-.06,1.84,-.14,-.93,-6.78)
    line(trim,.37,3.25,-2.31,3.61,-1.73,4.93,-.96)
    const yp=-16.2+abs(strain)*.79
    fill(umber,neck-1,yp-2,neck+.89,yp-2,neck+1.46,yp+2.34,neck-1.79,yp+1.66)
    const o=[neck-1.13,yp-.11,neck-3.3,yp+1.86,hip-2.63,-10.87,-5.39,-4.28,
      'Q',hip-1,-2.37,4.22,-3.79,hip+2.85,-10.85,neck+3.17,yp+2.08,neck+1.36,yp+.71]
    fill(deep,...o)
    fill(coat,neck-1.05,yp+.16,neck-2.91,yp+2.04,hip-2.33,-10.65,-4.99,-4.51,
      'Q',hip-1.96,-3.1,3.867,-4.03,hip+2.52,-11.07,neck+2.87,yp+2.18,neck+1.19,yp+.85)
    fill('#102e396b',hip-1.19,-10.14,-3.78,-4.01,-.51,-3.79,hip+.55,-9.96)
    scratch('#0b2c348a',.83,hip+1.55,-10.51,3.53,-4.31)
    if(braid){
      fill(coat,-2.17,-8.26,-6.14,-1.11,'Q',-.33,.41,4.56,-.53,2.11,-8.11)
      for(const a of [-4.5,-3.1,-1.15,1.7,2.95])scratch('#0824348b',.78,hip+a*.22,-9.48,a,-.82)
      line(trim,.39,-5.59,-1.47,'Q',-.41,-.46,4.06,-.92)
    }
    line(glint,.39,neck+1.19,yp+.85,neck+2.87,yp+2.18,hip+2.52,-11.07,3.86,-4.03)
    line(shawl?hot:paper,.69,neck-1.34,yp,neck+.99,yp+3.1,neck+1.65,yp+1.56)
    line(ink,1.06,hip-2.63,-10.44,hip+.14,-10.01,hip+2.59,-10.2)
    line(shawl?red:reed,.52,hip-2.68,-10.77,hip+2.73,-10.36)
    c.save();c.translate(neck,yp-2.89)
    if(sweep)c.rotate(.12*strain)
    fill('#be7646',-1.61,-.01,-1.16,-2.29,1.84,-2.06,2.03,-.73,2.44,-.22,1.95,.06,1.49,1.86,-.33,1.83)
    fill('#efb376',.41,-1.86,1.88,-1.58,2.03,-.57,2.38,-.19,1.83,.01,1.4,1.72,.95,1.38)
    dot(ink,1.52,-.46,.26,.17)
    fill(deep,-2.12,1.08,-2.44,-1.51,'Q',-1.67,-4.57,1.57,-2.79,2.3,-1.39,1.01,-1.77,.06,-1.02,-.39,.58,-1.14,.24,-1.4,1.82)
    if(!braid)fill(deep,.81,1.12,1.58,1.59,1.24,2.83,.23,1.42)
    if(hat){
      fill(deep,-5.25,-1.04,-.29,-4.57,5.13,-.46,'Q',-.33,.11,-5.25,-1.04)
      fill(reed,-5.14,-1.37,-.27,-4.71,5.2,-.78,.46,-1.06)
      fill(paper,-.29,-4.59,5.19,-.81,.58,-1.22)
      line(wood,.35,-5.17,-1.3,5.32,-.62)
      for(const j of [-3,-1,2])line('#7959349e',.27,-.25,-4.52,j,-1.24)
    }else{
      dot(deep,-.82,-3.77,1.23,1.42)
      line(braid?hot:trim,.53,-2.13,-2.88,.2,-3.2)
      if(braid){
        line(reed,.48,-2.72,-4.77,1.31,-4.1)
        dot(glint,1.32,-4.08,.58)
        fill(ink,-1.84,-1.44,-3.42,3.39,-2.3,4.22,-1.07,1.52)
      }
    }
    c.restore()
    const arm=(handX,handY,near)=>{
      const shoulderX=neck+(near?-1.37:1.09),sY=yp+2.11
      const m=.43*(handX-shoulderX)+shoulderX,l=max(handY+1.91,sY+3.89)
      line(deep,3.67,shoulderX,sY,m,l,handX-.46,handY+.44)
      line(near?coat:ink,3.13,shoulderX,sY,m,l,handX-.47,handY+.4)
      line(near?reed:wood,.43,shoulderX-.88,sY,m-1.26,l+.11,m,l+1.14)
      line(near?paper:reed,.68,handX-1.89,handY-.54,handX-.37,handY+1.75)
      dot('#e7ab6a',handX+.49,handY-.09,1.06,.76,-.43)
    }
    if(sweep){
      const low=1.24+strain*3.53
      const yw=-15.41+abs(strain)*1.26,v=-10.42
      const d=.71-.244*strain,high=low+d*(v-yw),top=high+d*3.01
      const a=low+.53,b=v-.1,end=a-d*(.8-b)
      arm(high,yw,false)
      line(deep,1.18,top,yw-3.01,end,.59)
      line(reed,.56,top+.2,yw-3.01,end+.18,.59)
      arm(low,v,true)
      // The sculling blade crosses the near gunwale. Keep the lower hand
      // and the oar on the same line as the ferrule dips and resurfaces.
      blade=()=>{
        const w=h/24,A=x+face*w*a,H=y+b*w
        const Y=-.08-pow(max(0,cos(t)),2)*h*.135,X=A-face*d*(Y-H)
        const x1=mix(A,X,.78),y1=mix(H,Y,.78)
        line(deep,1.18*w,mix(A,X,.064),mix(H,Y,.064),X,Y)
        line(reed,.56*w,mix(A,X,.064)+.18*w,mix(H,Y,.064),X+.18*w,Y)
        fill(ink,x1-.23*w,y1,X-1.18*w,Y,X+1.19*w,Y,x1+.6*w,y1)
        scratch(wood,.97*w,x1,y1,X+.31*w,Y)
      }
    }else{
      arm(shawl?4.31:3.42,shawl?-12.39:-9.54,true)
    }
    c.restore()
    return blade
  }
  function house(B,x,y,width,h,redRoof=false){
    const {c,fill,rect,line,scratch,dot,grad}=B
    c.save();c.translate(x,y);c.scale(width/43,h/20)
    const poles=redRoof?red:wood
    fill(ink,-21,0,-21,-14,16,-13,20,-10,20,1)
    fill(umber,-20,-11,15,-11,15,.02,-20,-.37)
    for(let j=0;j<5;j++){
      const u=-19+j*6.87
      rect(j===2?ink:grad(u,-10,u,-2,['#9d5027','#f7ab42','#f3c67d']),u,-10.21,5.84,7.32)
      for(let k=1;k<5;k++)line('#4c3218d4',.36,u+k*1.154,-10.21,u+k*1.154,-2.78)
      for(const v of [-9.08,-6.63,-4.15])line(umber,.39,u,v,u+5.87,v)
      line(poles,1.17,u-.5,-12,u-.5,-.32)
      line(reed,.36,u-.23,-10.76,u-.23,-.32)
    }
    fill(deep,15,-12,21,-11,21,.84,15,.42)
    line(wood,1.19,20,-11.37,20,.58)
    line(reed,.57,20.55,-11.01,20.55,.57)
    line(wood,1.04,-20,-2.36,15,-2.08)
    line(trim,.4,-20,-1.64,14.82,-1.58)
    fill(deep,-26,-14.92,'Q',-21,-14.08,-15,-19.02,11,-18.94,'Q',19,-14.71,24,-16.56,
      21,-12.13,13,-10.59,-20,-11.41)
    fill(redRoof?'#853f26':blue,-26,-14.92,'Q',-21,-14.58,-15,-19.02,11,-18.94,19.06,-13.63,
      'Q',-4.52,-12.27,-26,-14.92)
    for(let j=0;j<21;j++){
      const u=j/20
      scratch('#c9a062b0',.51,-14.93+26.13*u,-18.53,-23.53+42.3*u,-13.31-1.15*pow(2*u-1,2))
    }
    line(ink,1.36,-17.68,-20.43,-14.81,-19.04,11,-18.83,13.64,-20.35)
    line(trim,.48,-17.84,-20.63,-14.71,-19.56,11.07,-19.31,13.54,-20.88)
    line(trim,.56,-26,-14.9,'Q',-.06,-11.54,19.56,-13.91,24,-16.57)
    for(let i=0;i<24;i++){
      const u=i/23
      dot(i%4?wood:trim,mix(-22,18,u),-12.73+1.18*sin(PI*u),.43,.39)
    }
    line(ink,.79,11.43,-18.64,19.46,-13.91)
    line(reed,.46,11.73,-19.06,19.92,-14.49,24.82,-16.72)
    for(const x of [-19.58,14.85]){
      line(umber,.75,x,-11.49,x+2.39,-8.91)
      line(reed,.39,x-.21,-11.23,x+2.13,-8.64)
    }
    line(ink,.69,-26.7,-15.83,-25.28,-14.59)
    dot(trim,-26.68,-15.58,.47)
    dot(glint,24,-16.7,.72)
    c.restore()
  }
  function awning(B,x,y,w,h){
    const {c,line,fill,grad,scratch,rnd}=B
    c.save();c.translate(x,y);c.scale(w/58,h/20)
    fill(ink,-29,0,'Q',-30,-18,-21,-19.5,14,-20,'Q',29,-20,29,1)
    fill(grad(0,-20,0,-.8,[paper,reed,'#a06938','#825030','#53362a']),-29,0,'Q',-30,-18,-21,-19.5,14,-20,'Q',4,-18,6,.72)
    c.save();c.clip()
    for(let i=0;i<20;i++){
      const y=-i-.37
      line('#4c2a1c59',.24,-29.96,y,14,y-.59)
      line('#fff3ae63',.28,-29.96,y-.21,14,y-.81)
    }
    for(let i=0;i<122;i++){
      const a=rnd(),x=mix(-28,5,a),y=-rnd()*18
      scratch(i%2?'#392c2b5e':'#ffe69947',.27,x+min(-y*.24,4),y-.19,x+2.85+min(-y*.24,4),y)
    }
    c.restore()
    for(let i=0;i<=4;i++){
      const x=-29+i*8.61
      line(ink,1.31,x,.11,'Q',x-1.24,-17.4,x+8.2,-19.52)
      line(trim,.54,x+.48,.05,'Q',x-.74,-16.57,x+8.7,-19.42)
    }
    line(wood,1.38,5.56,.52,'Q',5.41,-20,15,-19.54,'Q',27.5,-20,29,.8)
    line(paper,.45,-21,-19.7,15,-20.07,'Q',27.5,-20,29.53,.89)
    fill(deep,6.31,.19,'Q',5.91,-17.94,14.82,-18.57,'Q',24.62,-19.1,27,.02)
    fill(green,6.39,-.01,'Q',5.91,-17.94,14.82,-18.57,17.3,-16.22,12.24,-6.92,17.15,.02)
    scratch(reed,.9,6.76,-.31,13.67,-17.61)
    line(trim,.45,6.4,-5.92,12.39,-6.53)
    fill(blue,21,-17,27,-10,28,-.2,23,-.16)
    c.restore()
  }
  function hull(B,kind,near){
    const {fill,draw,dot,line,grad,scratch,rnd}=B
    if(kind==='raft'){
      for(let j=near?6:0;j<(near?9:6);j++){
        const y=-9+j*.97,x=(j%3-1)*1.84
        line(deep,2.64,-96+x,y-3,'Q',17,y+1.12,94+x,y-2.35,99+x,y-3.57)
        line(j%2?reed:wood,1.76,-96+x,y-3,'Q',17,y+1.12,94+x,y-2.35,99+x,y-3.57)
        for(let l=0;l<8;l++){
          const X=-79+l*24+j*.46
          dot(ink,X,y-.89-.00021*X*X,.44,1.03)
        }
      }
      for(const X of [-82,-44,-6,34,79]){
        const Y=-1.73-.00014*X*X
        line(ink,2.41,X,Y,X-1.59,Y-4.3)
        line(reed,.56,X-.74,Y,X-2.33,Y-4.3)
      }
      return
    }
    const {beam:h,sheer:a}=measure[kind],tall=kind==='tall',low=kind==='skiff'
    function path(v,back=false){
      const q=back?4.81:0,r=tall?1:.74
      if(low)return [-100+46*v,-h-10-q+(h+10)*v,'Q',-85+34*v,-h-1.6-q+(h+2.9)*v,-40+18*v,-h-q+h*v,
        'Q',55-12*v,-h+4-q+(h-4)*v,87-36*v,-h-5-q+(h+5)*v,98-36*v,-h-14-q+(h+14)*v]
      return [-97+25*v,-h-a*.8-q+(h+a*.8)*v,-83+21*v,-h-.36*a-q+(h+.36*a)*v,
        'C',-68+3*v,-h-.06*a-q+(h+.06*a)*v,-23,.97*h*(v-1)-q,22,.96*h*(v-1)-q,
        'Q',72-8*v,-h-q+(h+.05)*v,88-19*v,-h-.65*r*a-q+(h+.65*r*a)*v,100-26*v,-h-a-q+(h+a)*v]
    }
    if(!near){
      fill(ink,...path(0,true),low?56:74,-1,low?-56:-74,-1)
      draw(ink,path(0,true),1.61)
      draw(reed,path(0,true),.86)
      if(low){
        fill(ink,-100,-24.81,-87,-18.14,-77,-11.89,-100,-19.85)
        fill(ink,98,-28.81,98,-24,86,-13.4,75,-13.6)
        line(trim,.52,-100,-24.81,-90,-20.13)
        line(trim,.52,98,-28.81,92,-24.01)
      }
      fill(wood,-89,-h-a*.38-4,-38,-h-4,52,-h-4,94,-h-a*.64-4,
        76,-h*.73,-76,-h*.77)
      for(let x=-86;x<84;x+=6.2)line(ink,.63,x,-h-4-.00057*x*x,x+2,-h+1-.00057*x*x)
      return
    }
    const edge=path(0)
    if(low){
      fill(grad(0,-23,0,0,[wood,ink,deep]),...edge,'Q',86,-2.7,58,0,-51,0,'Q',-81,-1,-100,-20)
      draw(ink,edge,1.96);draw(trim,edge,.66)
      draw(wood,path(.24),1.39)
      draw('#bc8749a6',path(.56),.51)
      for(let j=0;j<43;j++){
        const x=rnd()*137-70,y=-2.91-rnd()*3.42
        scratch('#b58b595b',.4,x,y,x+rnd()*12,y+.18)
      }
      for(const x of [-55,-29,10,34,69]){
        const y=-10.51-.00017*x*x
        line(umber,1.42,x,y,x*.943,y*.49)
        dot(trim,x,y,.48)
      }
      return
    }
    fill(grad(-10,-h-a,-10,.36,[wood,ink,deep,'#031c26']),...edge,92,-h*.53,81,-h*.17,69,.12,-70,.12,-84,-h*.23)
    draw(ink,edge,2.1);draw(tall?trim:reed,edge,.96)
    draw(wood,path(.138),1.41);draw(reed,path(.174),.42)
    draw('#94714d',path(.663),.57)
    if(tall){draw(umber,path(.38),2.85);draw('#ca813c',path(.32),.69)}
    const top=x=>-h-.0000021*pow(abs(x),3)
    for(let j=0;j<63;j++){
      const x=rnd()*144-72,y=mix(top(x)*.95,-1.5,rnd())
      scratch(j%3?'#e3a85554':'#668b8d5c',rnd()*.64+.12,x,y,x+rnd()*11,y-.38)
    }
    for(let x=-83;x<=84;x+=tall?9.54:15.3){
      const y=top(x),X=x*.914
      line('#081d23',1.58,x,y+.65,X,y*.23)
      line('#885d39',.51,x+.76,y+1.02,X+.71,y*.26)
      dot('#db9756',x*.99,y*.84,.65)
    }
    if(tall){
      for(let x=-68;x<70;x+=12.76){
        const y=top(x)-1.79
        line(ink,1.14,x,y+2.08,x,y-2.54)
        dot(trim,x,y-2.53,.68)
      }
      line(ink,.81,-70,-h-5.34,'Q',10,-h-2.49,74,-h-5.48)
      line(trim,.34,-68,-h-5.72,'Q',10,-h-2.87,74,-h-5.86)
    }else{
      for(const [x,y] of [[-63,-49],[24,69]]){
        line(ink,1.21,x,top(x)-4.41,y,top(y)-4.41)
        line(trim,.5,x,top(x)-4.93,y,top(y)-4.93)
        for(let j=0;j<=3;j++){
          const z=mix(x,y,j/3)
          line(ink,1.15,z,top(z)-5.49,z,top(z)+.56)
          dot(reed,z,top(z)-5.79,.77)
        }
      }
    }
    fill(red,71,-h-1,98,-h-a+.69,92,-h-a*.12,80,-h+.87)
    dot(ink,87,-h-.74,tall?4.43:2.63)
    dot(paper,87,-h-.74,tall?3.51:1.93)
    dot(deep,87.68,-h-.74,tall?2.37:1.5)
    dot(glint,88.19,-h-1.43,.63)
    for(const x of [-73,57]){
      line(deep,1.87,x-3,top(x)-.06,x,top(x)+5,x+3,top(x))
      line(reed,.68,x-3,top(x)-.06,x,top(x)+5,x+3,top(x))
    }
  }
  function rear(B,kind){
    const {line,fill,dot,rect,grad,scratch}=B
    hull(B,kind,false)
    if(kind==='tall'){
      for(const [x,y,X,Y] of [[-93,-29,-29,-199],[-49,-57,-1,-208],[18,-169,57,-151],[90,-30,57,-151],[-1,-208,56,-152],[86,-28,8,-161]]){
        line('#392c24c4',.56,x,y,'Q',mix(x,X,.52)-2.18,mix(y,Y,.5)+7.58,X,Y)
      }
      sail(B,false);sail(B,true)
      mast(B,7,-24,-210,-8,1.74);mast(B,59,-25,-152,-2,1.47)
      for(const [x,y,X,Y] of [[-1,-204,-68,-25],[1,-205,-28,-23],[57,-149,97,-34],[57,-146,40,-26]]){
        line('#35261bc7',.54,x,y,'Q',mix(x,X,.5)-1.47,mix(y,Y,.5)+2.08,X,Y)
      }
      for(let i=0;i<8;i++){
        const f=i/10,k=sin(f*PI),x=-29-17*k-23*f,y=-199+166*f
        line('#462512b5',.44,x-.46,y,'Q',x-.7,mix(y,-30,.5),-69,-32)
      }
      for(let j=0;j<19;j++){
        const v=j/20,y=mix(-192,-36,v)
        line('#5b371fcd',.5,mix(-1,-24,v),y,mix(-1,7,v),y-.21)
      }
      house(B,-68,-29,39,19,true)
      for(let j=0;j<4;j++){
        const x=j*6-32
        rect(umber,x,-32,5.81,9.26)
        line(reed,.53,x,-31,x+5.09,-31)
        line(ink,.79,x+3.41,-32,x+3.41,-24)
      }
      figure(B,18,-25,14,red,{hat:true})
      figure(B,34,-25,14,blue,{face:-1})
      figure(B,74,-28,14,ink,{hat:true})
      line(ink,1.52,95,-32,101,-43);line(trim,.53,96,-32,101.4,-43)
    }else if(kind==='cabin'){
      mast(B,-62,-18,-63,-2,1.01)
      house(B,-9,-18,78,30)
      line(ink,1.66,-60,-30,-43,-43);line(trim,.58,-60,-30.94,-43,-43.54)
      figure(B,34,-17,24,green,{braid:true,shawl:true})
      figure(B,50,-17,22,red,{face:-1,braid:true})
      line(ink,1.8,81,-21,79,-47,64,-44)
      line(trim,.54,81.61,-21.61,79.5,-47.46,64,-44.38)
      line(wood,.93,79,-36,70,-45)
      dot(ink,79,-47,1.5)
    }else if(kind==='skiff'){
      awning(B,-13,-11,76,26)
      figure(B,39,-12,26,red,{face:-1,braid:true,shawl:true})
      for(const x of [-45,24])line(ink,1.6,x,-11,x-3,-29)
      line(ink,1.69,65,-14,67,-37,57,-37.38)
      line(trim,.56,66,-14,67.6,-37,57,-37.75)
      line(wood,1.11,67,-32,60,-37)
    }else{
      // Wicker fish trap and two cormorants on the mooring cleat.
      fill(grad(5,-22,6,-7,[trim,wood,umber]),-11,-18,-4,-23,19,-22,26,-18,23,-7,-7,-7)
      for(let j=-8;j<24;j+=3.6)line(ink,.68,j,-19,j+.87,-7)
      for(let k=0;k<4;k++)line(reed,.75,-9,-18+k*3.3,25,-18+k*3.3)
      for(const x of [42,59]){
        line(deep,1.87,x,-8,x-1,-11)
        dot(ink,x,-13,6.79,3.39,-.21)
        line(deep,2.16,x+4,-13,x+6,-19,'Q',x+6,-22,x+8,-21.53)
        dot(deep,x+7.7,-21.78,1.71,1.42)
        scratch(reed,1.19,x+8.4,-21.86,x+12.04,-21.31)
        scratch(ink,2.54,x-4.27,-13,x-11.36,-9.62)
      }
      line(deep,1.64,-59,-6,-60,-29,-70,-30)
    }
  }
  function ribbon(B,x,y,s,t){
    const {c,fill,line}=B
    c.save();c.translate(x,y);c.scale(s,s)
    const h=1.33*sin(t*2.7),j=.72*cos(t*3.1)
    fill(hot,0,0,'C',-4,1.56,-8,-.73+h,-13.51,-.46+j,-9.36,1.42+j,-9.51,.68+j,
      'Q',-5,h+.13,0,1.24)
    line('#ffb465',.25,0,0,'C',-4,1.56,-8,-.73+h,-13.51,-.46+j)
    c.restore()
  }
  function movement(B,kind,t){
    if(kind==='tall'){
      flag(B,-1,-208,.96,t)
      flag(B,57,-151,.68,t+.12,red)
      lamp(B,-50,-42,.83,t)
      return figure(B,-42,-25,14,green,{sweep:true,hat:true,time:t})
    }else if(kind==='cabin'){
      flag(B,-64,-61,.76,t,hot)
      lamp(B,-51,-36,.89,t);lamp(B,66,-44,1.18,t+.6)
      ribbon(B,33.04,-32.41,.79,t)
      return figure(B,-72,-20,24,blue,{hat:true,sweep:true,time:t})
    }else if(kind==='skiff'){
      lamp(B,58,-37,1.23,t)
      ribbon(B,39.95,-28.67,1.07,t)
      return figure(B,-65,-14,32,ink,{hat:true,sweep:true,time:t})
    }else{
      lamp(B,-69,-29,1.11,t)
      return figure(B,-31,-7,39,green,{sweep:true,hat:true,time:t})
    }
  }
  const cache=new Map()
  function layer(kind,scale,front){
    const H=measure[kind].top,top=front?min(46,H):H,left=-108
    const w=-left*2*scale,h=(top+1)*scale
    const cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
    cv.width=w;cv.height=h
    const g=cv.getContext('2d')
    g.scale(scale,scale);g.translate(-left,top)
    const B=pen(g,measure[kind].seed)
    if(front)hull(B,kind,true)
    else rear(B,kind)
    return c=>c.drawImage(cv,left,-top,w/scale,h/scale)
  }
  window.sailInk=function sailInk(ctx,kind,t=0){
    const m=ctx.getTransform(),resolution=hypot(m.a,m.b)
    const scale=resolution>3.4?6:resolution>1.75?4:2
    if(!Object.hasOwn(measure,kind))kind='skiff'
    const key=kind+scale
    if(!cache.has(key))cache.set(key,[layer(kind,scale,false),layer(kind,scale,true)])
    const [base,rim]=cache.get(key)
    ctx.save()
    ctx.imageSmoothingEnabled=true
    ctx.imageSmoothingQuality='medium'
    base(ctx)
    const blade=movement(pen(ctx),kind,t)
    rim(ctx)
    blade()
    ctx.restore()
  }
})()
