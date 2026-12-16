import {Beams, Panels, shade, texture} from './architecture.js'
import {xyz} from './venue.js'

// All three facades share a small sign atlas. The last quarter is the clock dial.
function lettering(){
  return texture(1024,1024,c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    function sign(i,text,font,background){
      c.fillStyle=background
      c.fillRect(0,i*128,1024,128)
      c.fillStyle='white'
      c.font=font
      c.fillText(text,512,i*128+68,960)
    }
    sign(0,'Emirates   FLY BETTER','bold 85px Georgia','#d80d2e')
    sign(1,'THE  POINT','bold 97px Arial','#c70c2b')
    sign(2,'PLAYERS & MEDIA CENTRE','bold 75px Arial','#17263e')
    sign(3,'LANCASHIRE  CRICKET','bold 80px Arial','#972436')
    sign(4,'JAMES ANDERSON END','bold 72px Arial','#142740')
    sign(5,'BRIAN STATHAM END','bold 72px Arial','#142740')
    c.translate(128,896)
    c.beginPath()
    c.arc(0,0,121,0,Math.PI*2)
    c.fillStyle='#fffce7'
    c.fill()
    c.strokeStyle='#2a373c'
    c.lineWidth=8
    c.stroke()
    c.fillStyle=c.strokeStyle
    for(let i=0;i<60;i++){
      c.fillRect(-3,-109,6,i%5===0?23:8)
      c.rotate(Math.PI/30)
    }
    c.rotate(-Math.PI/6)
    c.fillRect(-7,-65,14,78)
    c.rotate(Math.PI/6)
    c.fillRect(-4,-82,8,94)
  })
}

// Local x increases to the spectator's right. Depth increases away from play.
function facade(p,panels,signs,steel){
  function face(x,X,y,Y,d,color,top=color){
    panels.quad([p(x,y,d),p(X,y,d),p(X,Y,d),p(x,Y,d)],color,top)
  }
  function box(x,X,y,Y,d,D,color,roof=shade(color,1.16)){
    const a=p(x,y,d),b=p(X,y,d),c=p(X,y,D),e=p(x,y,D)
    const A=p(x,Y,d),B=p(X,Y,d),C=p(X,Y,D),E=p(x,Y,D)
    panels.quad([a,b,B,A],shade(color,.76),color)
    panels.quad([b,c,C,B],shade(color,.49),shade(color,.72))
    panels.quad([c,e,E,C],shade(color,.73),shade(color,.93))
    panels.quad([e,a,A,E],shade(color,.66),shade(color,.91))
    panels.quad([A,B,C,E],roof)
    panels.quad([a,b,c,e],shade(color,.38))
  }
  function sign(index,x,X,y,Y,d){
    signs.quad([p(x,y,d),p(X,y,d),p(X,Y,d),p(x,Y,d)],0xffffff)
    const u=index===6?.25:1,v=1-index/8,w=index===6?.25:1/8
    signs.uv.splice(-8,8, .002,v-w+.002, u-.002,v-w+.002, u-.002,v-.002, .002,v-.002)
  }
  function glass(x,X,y,Y,d,n){
    for(let i=0;i<n;i++){
      const left=x+(X-x)*i/n,right=left+(X-x)/n
      const light=.75+.25*Math.sin((left+17)*2.5)
      const split=y+.56*(Y-y)
      // Individual backing panes follow the curve of The Point.
      face(left,right,y,Y,d,0x121e2e)
      face(left+.05,right-.05,y+.07,split,d-.03,0x132431,shade(0x537485,light))
      face(left+.05,right-.05,split+.045,Y-.06,d-.03,shade(0x7098ac,light),0x203647)
      face(left,left+.055,y,Y,d-.04,0x718795)
    }
  }
  function railing(x,X,y,d,n){
    steel.add(p(x,y+1,d),p(X,y+1,d),.084,0xe5e6e6)
    steel.add(p(x,y+.38,d),p(X,y+.38,d),.045,0xa3b3be)
    for(let i=0;i<=n;i++){
      const t=x+(X-x)*i/n
      steel.add(p(t,y,d),p(t,y+1,d),.069,0xd3dadd)
    }
  }
  return {p,face,box,sign,glass,railing}
}

function terrace({box,face,sign,railing},end){
  box(-20.5,20.5,-.65,1.13,78,94,0x6d7884)
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const y=1.12+i*.31,d=79+i*.85
      const x=side===1?3:-20
      box(x,x+17,1,y+.28,d,d+.85,0xb3b8bc)
      for(let j=0;j<30;j++){
        if(j===14||j===15)continue
        const a=x+.57*j
        face(a,a+.46,y+.33,y+.94,d+.45,0x606b75,0xe0e4e6)
      }
    }
    railing(side===1?3:-20,side===1?20:-3,3.65,85.9,20)
  }
  box(-3,3,1,3.66,84,93,0x586575)
  face(-2.6,2.6,1.1,3.48,83.98,0x101826)
  sign(end,-8,8,.03,1.07,77.98)
}

function turret({p,box,face,glass},steel,panels,x){
  const stone=0xf3e1ba
  box(x-2.05,x+2.05,3.65,20.65,86.4,92,0xb75d45)
  for(const y of [4,9.2,14.4,19.7]){
    box(x-2.2,x+2.2,y,y+.3,86.16,92.2,stone)
    if(y>19)continue
    glass(x-1.48,x+1.48,y+.54,y+3.68,86.2,3)
    for(let i=-1;i<=1;i++){
      const u=x+i
      // Fanlights and sandstone voussoirs around the tall sash windows.
      const arch=(r,t)=>p(u+r*Math.cos(t),y+3.68+r*Math.sin(t),86.13)
      for(let k=0;k<8;k++){
        const t=k*Math.PI/8,T=t+Math.PI/8
        panels.quad([arch(.38,t),arch(.51,t),arch(.51,T),arch(.38,T)],stone)
        panels.quad([arch(0,0),arch(.38,t),arch(.38,T),arch(0,0)],0x344451)
      }
      face(u-.5,u-.39,y+.4,y+3.68,86.1,stone)
    }
    for(const side of [-1,1]) for(let i=0;i<6;i++){
      const u=x+side*1.87
      face(u-.2,u+.2,y+.38+.71*i,y+.71+.71*i,86.33,0xe4bc91)
    }
  }
  box(x-2.33,x+2.33,20.25,20.8,86,92.25,stone)
  const profile=[[2.35,20.8],[2.43,21.16],[2,21.38],[1.9,22.55],[1.56,23.16],[.85,23.98],[.42,24.4],[.08,25.1]]
  const ring=(i,a)=>p(x+profile[i][0]*Math.cos(a),profile[i][1],89+profile[i][0]*Math.sin(a))
  for(let j=0;j<16;j++)for(let i=1;i<profile.length;i++){
    const a=j*Math.PI/8,b=a+Math.PI/8
    const copper=shade(0x5a9284,.7+.24*Math.cos(a))
    panels.quad([ring(i-1,a),ring(i-1,b),ring(i,b),ring(i,a)],shade(copper,.71),copper)
    if(j%2===0)steel.add(ring(i-1,a),ring(i,a),.063,0x92b6a3)
  }
  steel.add(p(x,24.7,89),p(x,28.3,89),.09,0xf5f3e5)
  panels.quad([p(x,27,89),p(x+2.2,26.8,88.65),p(x+2.2,28,88.65),p(x,28.2,89)],0xb80f31,0xe92a46)
}

function pavilion(f,steel,panels){
  const {p,box,glass,railing,sign}=f
  terrace(f,4)
  box(-21,21,0,16.5,91,108,0x96503f,0x77838b)
  box(-20,20,16.5,16.95,90.5,107.2,0xdde0df)
  for(let i=0;i<4;i++)glass(-20,20,1.7+i*4,4.2+i*4,108.15,24)
  for(const x of [-16,-12,12,16]){
    box(x-.75,x+.75,16.95,19.8,99.5,101,0xa55035)
    box(x-.86,x+.86,19.8,20.12,99.4,101.1,0xc9ae8a)
  }
  for(let i=0;i<3;i++){
    const y=3.65+i*4.35,d=86+i*.85
    for(const [x,X] of [[-21,-15.35],[-11.3,11.3],[15.35,21]]){
      glass(x,X,y,y+4.12,90.8,Math.round((X-x)/1.18))
      box(x,X,y-.44,y,d,91,0xe1e4df)
      railing(x,X,y,d,Math.round((X-x)*1.6))
      for(let u=x+.6;u<X;u+=3.4)steel.add(p(u,y,d+1),p(u,y+4.3,d+1),.12,0xeff0e9)
    }
  }
  box(-11.4,11.4,15.99,17.72,86.4,93.8,0xe2d6bc)
  sign(3,-11.18,11.18,16.14,17.56,86.36)
  for(const side of [-1,1])turret(f,steel,panels,side*13.35)
  box(-9,9,16.95,19.12,91.5,104,0x75443c,0x46515a)
  panels.quad([p(-9,19.1,91.5),p(9,19.1,91.5),p(7,21,97.7),p(-7,21,97.7)],0x364755,0x697b88)
  panels.quad([p(-9,19.1,104),p(9,19.1,104),p(7,21,97.7),p(-7,21,97.7)],0x485660,0x657280)
  for(const s of [-1,1])panels.quad([p(9*s,19.1,91.5),p(9*s,19.1,104),p(7*s,21,97.7),p(7*s,21,97.7)],0x404c57)
  box(-2,2,17.6,21.2,88,93,0xb86247)
  box(-2.22,2.22,21.2,21.53,87.7,93,0xede3d1)
  sign(6,-1.66,1.66,17.78,21.1,87.95)
}

function mediaCentre(f,steel){
  const {p,box,glass,railing,sign}=f
  terrace(f,5)
  box(-18.6,18.6,0,19,91,107,0x546170)
  for(let i=0;i<4;i++){
    const y=3.67+4.8*i
    box(-21,21,y-.52,y,86,108,0xbfc5c8)
    glass(-19.8,19.8,y,y+4.34,89,28)
    railing(-20,20,y,86.1,38)
  }
  sign(2,-15,15,11.92,13.24,85.94)
  for(const s of [-1,1]){
    box(s*20-.9,s*20+.9,7.65,25,85,109,0xd60e2a)
    for(let i=0;i<2;i++)steel.add(p(s*(10+7*i),3.7,91),p(s*(12+7*i),8.2,86),.55,0xdce0dd)
  }
  box(-21,21,7.42,8.45,85,109,0xc2112e)
  box(-21,21,22.35,25.1,85,109,0xe10b2a,0xcd2235)
  sign(0,-15.5,15.5,22.5,24.95,84.95)
  for(let i=0;i<3;i++)box(-12+i*9,-5+i*9,25.1,26.1,96,104,0x9fa9ad)
  for(let i=0;i<4;i++)glass(-18.5,18.5,4.2+4.8*i,7.5+4.8*i,108.2,22)
}

function thePoint(f,steel){
  const {p,box,face,glass,railing,sign}=f
  // Faceted glazed wall recessed behind the red cantilever and balcony.
  for(let i=0;i<9;i++){
    const x=-36+i*8,X=x+8
    box(x,X,-.5,13.5,107,123,0x364454)
    box(x,X,12.9,14.45,99,124,0xce0e29)
    box(x,X,14.45,25.9,104,124,0xb91229)
    box(x,X,24.65,27.7,99,124,0xeb102b,0xd8243c)
    glass(x,X,14.46,24.6,103.7,5)
    face(x,X,20.3,20.68,103.58,0x172637)
    box(x,X,27.7,27.92,100,123,0x9a1228,0xb51830)
    if(i%2===1)box(x+.75,X-.75,27.92,28.68,113,119,0xc4c5c7)
    for(let j=0;j<4;j++)steel.add(p(x+2*j,27.95,100),p(x+2*j,27.95,123),.06,0xf43b50)
    railing(x,X,14.46,99,8)
    steel.add(p(x,10.8,107),p(x,12.9,101),.34,0xced4d9)
    steel.add(p(x,14.46,101.4),p(x,24.68,101.4),.17,0x8c989e)
    if(i===0||i===8)box(i===0?-36:34.25,i===0?-34.25:36,14.45,24.65,99,105,0xd00e28)
  }
  sign(1,-8,8,24.85,27.54,98.92)
}

export function addLandmarks(scene){
  const panels=new Panels(),signs=new Panels(),steel=new Beams()
  const surface=p=>facade(p,panels,signs,steel)
  pavilion(surface((x,y,d)=>[x,y,-d]),steel,panels)
  mediaCentre(surface((x,y,d)=>[-x,y,d]),steel)
  thePoint(surface((x,y,d)=>xyz(d,y,230*Math.PI/180+x/100)),steel)
  scene.add(panels.mesh(),signs.mesh({map:lettering(),alphaTest:.5}),steel.mesh())
}
