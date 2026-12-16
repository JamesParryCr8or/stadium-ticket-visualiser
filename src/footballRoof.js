import {Beams, Panels, shade, texture} from './architecture.js'

// Clockwise from the north-west touchline. Depth is measured out from the
// first row. Each section has its own rear wall, roof pitch and truss span.
const stands = [
  {point:(x,y,d)=>[x,y,-42-d], half:52, n:24, depth:49, height:42, lip:35, title:'SIR ALEX FERGUSON STAND'},
  {point:(x,y,d)=>[61+d,y,x], half:33, n:16, depth:39, height:28, lip:29, title:'EAST STAND'},
  {point:(x,y,d)=>[-x,y,42+d], half:52, n:24, depth:26, height:13.5, lip:23, title:'SIR BOBBY CHARLTON STAND'},
  {point:(x,y,d)=>[-61-d,y,-x], half:33, n:16, depth:39, height:28, lip:29, title:'STRETFORD END'}
]

function stations(){
  const list=[]
  for(const [side,s] of stands.entries()){
    const next=stands[(side+1)%4]
    const origin=s.point(s.half,0,-9)
    for(let j=0;j<s.n+12;j++){
      const x=s.half*(2*j/s.n-1)
      const t=Math.max(0,(j-s.n)/12)
      const f=t*t*(3-2*t)
      const blend=key=>s[key]+(next[key]-s[key])*f
      const a=(side-1+t)*Math.PI/2
      const p=j<s.n ? (y,d)=>s.point(x,y,d) :
        (y,d)=>[origin[0]+Math.cos(a)*(9+d),y,origin[2]+Math.sin(a)*(9+d)]
      const depth=blend('depth'),height=blend('height'),lip=blend('lip')
      // The roof falls towards the pitch on the three tall stands.
      const roof=(u,offset=0)=>p(lip+(height+7.7-lip)*u+offset,-2.1+(depth+6.8)*u)
      const wall=(h,offset=0)=>p(h,depth+4.5+offset)
      const apron=[9.5,24,10,13]
      const edge=wall(-.52,apron[side]+(apron[(side+1)%4]-apron[side])*t)
      list.push({side,j,p,roof,wall,edge,height,lip,corner:j>=s.n,
        light:.8+.17*Math.sin(a-.4)})
    }
  }
  return list
}

function roofing(c,w,h){
  c.fillStyle='#eef2f5'
  c.fillRect(0,0,w,h)
  for(let i=0;i<w;i+=12){
    c.fillStyle='#a8b6c2'
    c.fillRect(i,0,2,h)
    c.fillStyle='#ffffff'
    c.fillRect(i+2,0,3,h)
  }
  c.fillStyle='#6c7f8b'
  c.fillRect(0,0,w,3)
  c.fillRect(0,0,5,h)
}

function windows(c,w,h){
  const sky=c.createLinearGradient(0,0,0,h)
  for(const [p,color] of [[0,'#112137'],[.28,'#687f90'],[.56,'#b5cedc'],[.62,'#4e6979'],[1,'#192f43']]){
    sky.addColorStop(p,color)
  }
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  for(let i=0;i<4;i++){
    const x=i*w/4
    c.fillStyle='rgba(0,11,25,'+[.16,.02,.23,.08][i]+')'
    c.fillRect(x,0,w/4,h)
    c.fillStyle='#122132'
    c.fillRect(x,0,5,h)
    c.fillStyle='#b4c5cf'
    c.fillRect(x+5,0,2,h)
  }
  for(const y of [0,h*.56]){
    c.fillStyle='#192537'
    c.fillRect(0,y,w,5)
    c.fillStyle='#9eaeb5'
    c.fillRect(0,y+5,w,2)
  }
}

function signs(c,w,h) {
  const line=h/8
  c.textBaseline='middle'
  c.textAlign='center'
  for(let i=0;i<4;i++){
    c.fillStyle='#110f14'
    c.fillRect(0,i*line,w,line)
    c.fillStyle='#fff'
    c.font='900 98px Arial'
    c.fillText(stands[i].title,w/2,(i+.53)*line,w-40)
  }
  c.font='900 125px Arial'
  for(const [j,color] of ['#52121d','#ef0824'].entries()){
    c.fillStyle=color
    c.fillText('MANCHESTER UNITED',w/2,(4.57+j)*line,w-32)
  }
  c.fillStyle='#bc0a1a'
  c.fillRect(0,line*6,w,line)
  c.fillStyle='#fff'
  c.font='bold 91px Arial'
  c.fillText('O L D    T R A F F O R D',w/2,6.52*line,w-70)
  c.fillStyle='#30393f'
  c.fillRect(0,line*7,w,line)
  for(let i=0;i<36;i++){
    for(let j=0;j<2;j++){
      const x=(i+.5)*w/36,y=(7.25+.5*j)*line
      const g=c.createRadialGradient(x,y,0,x,y,28)
      g.addColorStop(0,'#ffffff')
      g.addColorStop(.7,'#fffef3')
      g.addColorStop(1,'#8c9498')
      c.fillStyle=g
      c.fillRect(x-28,y-28,56,56)
    }
  }
}

function sign(batch,index,quad,color=0xffffff) {
  batch.quad(quad,color)
  const v=1-index/8
  batch.uv.splice(-8,8,.001,v-.124,.999,v-.124,.999,v-.001,.001,v-.001)
}

// The east glass frontage, turnstile banks and covered plaza entrances.
function exterior(section,next,{base,wall,glass,frame}) {
  const {wall:p,height:h,side,j,corner,light}=section, {wall:q,height:H}=next
  const east=side===1&&!corner
  const bay=(target,y,Y,d,bottom,top=bottom)=>target.quad([
    p(y,d),q(y,d),q(Y,d),p(Y,d)
  ],shade(bottom,light),shade(top,light))
  base.quad([[0,-.52,0],p(-.52),q(-.52),[0,-.52,0]],0x37404a)
  base.quad([p(-.52),q(-.52),next.edge,section.edge],0x768089,0xd6dee5)
  base.quad([p(-.48,4.2),q(-.48,4.2),q(-.48,4.43),p(-.48,4.43)],0xe1e4e6)
  // The inner skin is set back from the glazing where the corner profile twists.
  wall.quad([p(-.55,-1),q(-.55,-1),q(H+1.1,-1),p(h+1.1,-1)],0x293847,0x62727d)
  if(corner){
    const y=side===1||side===2?16.4:31
    wall.quad([p(y,-1.14),q(y,-1.14),q(H+1,-1.14),p(h+1,-1.14)],0x1c2532,0x48596d)
    frame.add(p(y,-1.2),p(h+1,-1.2),.2,0xa4afbd)
  }
  bay(wall,-.5,5,.06,0x6a302a,0x9f5443)
  if(!corner && j%4!==0){
    bay(glass,0,3.68,.15,0xc6d7e2)
    bay(wall,3.68,4.36,.23,0x920819,0xd61628)
    for(const y of [0,3.68])frame.add(p(y,.19),q(y,.19),.15,0xd9dfe2)
  }
  const floors=side===2?2:side===0&&!corner?8:5
  for(let k=0;k<floors;k++){
    const f=(y,k)=>5+(y-4)*k/floors
    const strip=(target,d,lo,hi,color,top=color)=>target.quad([
      p(f(h,k)+lo,d),q(f(H,k)+lo,d),q(f(H,k+1)-hi,d),p(f(h,k+1)-hi,d)
    ],shade(color,light),shade(top,light))
    if(east||(!corner && j%6!==0) || k%2){
      strip(glass,.17,0,.23,0x89aabb,0xeaf0fb)
    }else{
      strip(wall,.17,0,.23,0x732b24,0xab6155)
    }
    frame.add(p(f(h,k),.18),q(f(H,k),.18),.27,0xb7c7ce)
  }
  frame.add(p(0,.38),p(h+1.3,.38),j%4===0?.61:.23,0xc4cfd4)
  frame.add(p(h+1.15),q(H+1.15),.57,0xdee2e3)
  if(!corner && j%4===0)frame.add(p(.05,3.6),p(h,.24),.68,0xe4e8e8)
  if(east){
    wall.quad([p(4.6,.2),q(4.6,.2),q(4.4,4),p(4.4,4)],0x66798c,0xd6e3ea)
    frame.add(p(4.35,4),q(4.35,4),.39,0xb10822)
    frame.add(p(-.5,11),p(.6,11),.24,0xb01422)
    frame.add(p(.5,11),p(.67,11),.26,0xeeeeef)
    base.quad([p(-.46,8),q(-.46,8),q(-.46,9),p(-.46,9)],0xb73336)
    base.quad([p(-.46,18),q(-.46,18),q(-.46,18.15),p(-.46,18.15)],0xffffff)
  }
}

function cover(s,t,{skin,lining,steel,rim,frame,lamps}) {
  const {roof:p,wall:w,height:h,j,corner}=s, {roof:q,wall:v,height:H}=t
  // The corrugated rear strip and exposed triangular steel crown remain in the cutaway.
  const crest=(station,lift,offset=0)=>station.wall(station.height+1.6+lift,offset)
  const a=(y,d)=>crest(s,y,d), b=(y,d)=>crest(t,y,d)
  rim.quad([a(0,-4),b(0,-4),b(-.4,1.65),a(-.4,1.65)],0xeeeeee,0xc5ced3)
  frame.add(a(-.38,1.7),b(-.38,1.7),.43,0xf4f7f8)
  frame.add(a(3,.52),b(3,.52),.34,0xe9eff0)
  frame.add(a(0,-2.45),b(0,-2.45),.29,0xe2e7e8)
  frame.add(a(3,.52),a(0,-2.45),.23,0xdce6eb)
  frame.add(a(-.38,1.7),a(3,.52),.23,0xcbd8dd)
  frame.add(a(j%2?3:-.38,j%2?.52:1.7),b(j%2?-.38:3,j%2?1.7:.52),.26,0xffffff)
  lining.quad([w(h+1.14),v(H+1.14),v(H+7.7),w(h+7.7)],0x17202c,0x6c7d89)
  steel.add(w(h+1.15),w(h+7.7),.31,0x8c9da9)
  // Tinted daylight panels at the leading edge, opaque grey decking at the rear.
  for(let k=0;k<6;k++){
    const u=k/6,U=(k+1)/6
    const light=(j%3===0?.95:1)*s.light
    const color=shade(k===0?0xb6d3ea:0xffffff,light)
    skin.quad([p(u),q(u),q(U),p(U)],color)
    const tint=k===0?0xc5d7df:k===1?0x899ca9:0x576777
    lining.quad([p(u,-.31),q(u,-.31),q(U,-.31),p(U,-.31)],
      shade(tint,light),shade(tint,light*.65))
    steel.add(p(u,-.43),q(u,-.43),.19,0xa3adb8)
  }
  lining.quad([p(0),q(0),q(0,-.97),p(0,-.97)],0xf9fafb,0x475460)
  steel.add(p(0,-.56),p(1,-.56),.23,0x94a4b0)
  steel.add(p(0,-2.92),q(0,-2.92),.31,0xd0dce3)
  steel.add(p(0,-.84),q(0,-.84),.31,0xe9f1f4)
  steel.add(p(0,-.84),p(0,-2.92),.2,0xc7d1d9)
  steel.add(p(0,j%2?-.84:-2.92),q(0,j%2?-2.92:-.84),.19,0xe7edf0)
  if(j%2===0){
    // Cantilevers above the roof and a matching Warren truss beneath it.
    const beam=(u,upper)=>p(u,upper?.28+6.1*u:-.58-2.37*u)
    steel.add(beam(0,true),beam(1,true),.45,0xf5f7f8)
    steel.add(beam(0,false),beam(1,false),.33,0xc6d0db)
    for(let k=0;k<10;k++){
      const u=k/10,U=(k+1)/10
      for(const top of [true,false]){
        const start=top?.03:-.55
        steel.add(k%2?beam(u,top):p(u,start),k%2?p(U,start):beam(U,top),top?.24:.17,0xcbd5df)
      }
      steel.add(beam(u,true),beam(u,false),.17,0xa7b6c5)
    }
    steel.add(beam(1,true),s.wall(h-5,2.4),.55,0xf2f6f8)
  }
  if(!corner){
    const front=(station,y,d)=>station.p(station.lip+y,-2.1+d)
    sign(lamps,7,[front(s,-3.24,.03),front(t,-3.24,.03),front(t,-2.35,-.52),front(s,-2.35,-.52)])
    if(j%6===2){
      steel.add(front(s,-3,0),front(s,-3.8,0),.18,0x536270)
      steel.add(front(s,-3.72,0),front(s,-4.52,.25),.73,0x222832)
    }
  }
}

export function addFootballRoof(scene){
  const parts={base:new Panels(),glass:new Panels(),wall:new Panels(),frame:new Beams(),
    rim:new Panels(),skin:new Panels(),lining:new Panels(),steel:new Beams(),lamps:new Panels()}
  const sections=stations()
  for(let i=0;i<sections.length;i++){
    const s=sections[i],t=sections[(i+1)%sections.length]
    exterior(s,t,parts)
    cover(s,t,parts)
  }
  const labels=new Panels()
  for(const [i,s] of stands.entries()){
    const p=s.point,d=s.depth-[.33,.19,.28,.19][i],y=s.height,w=s.half*.64
    sign(labels,i,[p(-w,y+.17,d),p(w,y+.17,d),p(w,y+2.96,d),p(-w,y+2.96,d)])
  }
  const east=stands[1].point
  // The letter faces project beyond the diagonal columns and their backing.
  for(const [index,y,h,d,w] of [[4,19.68,6.5,46.17,32],[5,20,6.5,46.42,32],[6,5.3,2,47.54,15]]){
    sign(labels,index,[east(w,y,d),east(-w,y,d),east(-w,y+h,d),east(w,y+h,d)])
  }
  const lettering=texture(2048,1024,signs),ribs=texture(384,256,roofing)
  const canopy=[parts.skin.mesh({map:ribs}),parts.lining.mesh(),parts.steel.mesh(),parts.lamps.mesh({map:lettering})]
  scene.add(...canopy,parts.base.mesh(),parts.wall.mesh(),parts.frame.mesh(),
    parts.glass.mesh({map:texture(512,256,windows)}),parts.rim.mesh({map:ribs}),
    labels.mesh({map:lettering,alphaTest:.4}))
  return {setOverview(overview){
    for(const mesh of canopy) mesh.visible=!overview
  }}
}
