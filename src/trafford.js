import {Beams, Panels, shade, texture} from './architecture.js'
import {attachSeating, seatPattern} from './bowl.js'
import {manchesterBays} from './manchester.js'
import {xyz} from './venue.js'
import {addLandmarks} from './traffordLandmarks.js'
import {addSurrounds} from './traffordSurrounds.js'

function advertising() {
  return texture(4096,128,(c,w,h)=>{
    const titles=['Emirates  FLY BETTER','LANCASHIRE CRICKET','Rothesay','MANCHESTER']
    c.textAlign='center'
    titles.forEach((title,i)=>{
      c.fillStyle=['#c70324','#12243c','#1a416d','#b21135'][i]
      c.fillRect(i*1024,0,1024,h)
      c.fillStyle='#fff'
      c.font=i===2?'bold 95px Georgia':'bold 74px Arial'
      c.fillText(title,i*1024+512,92,944)
    })
  })
}

function scorecard() {
  return texture(1024,512,(c,w,h)=>{
    c.fillStyle='#101c2c'
    c.fillRect(0,0,w,h)
    c.fillStyle='#cd0630'
    c.fillRect(0,0,w,90)
    c.fillStyle='#fff'
    c.font='bold 47px Arial'
    c.fillText('EMIRATES OLD TRAFFORD',32,64)
    c.fillText('DAY 1',842,64)
    c.fillStyle='#163f50'
    c.fillRect(24,132,w-48,210)
    c.font='bold 74px Arial'
    c.fillStyle='#cceeff'
    c.fillText('INDIA',58,260)
    c.font='bold 135px monospace'
    c.fillStyle='#fff'
    c.fillText('0 / 0',530,280)
    c.font='bold 52px Arial'
    c.fillText('ENGLAND',49,453)
    c.fillText('OVERS   0.0',658,453)
  })
}

function perimeter(scene,concrete,boards,steel) {
  // A low advertising fence along the outfield, with white panels behind the wickets.
  const ring = new Panels(), screens = new Panels()
  for(let j=0;j<192;j++){
    const u=j*Math.PI/96, v=(j+1)*Math.PI/96
    ring.band(u,v,85.9,-.25,113,-.25,0x6d7780,0x626e7c)
    ring.band(u,v,113,-.25,126,-.25,0x626e7c,0xb7bec5)
    ring.band(u,v,126,-.25,128,-.28,0xbac0c6,0x8b969c)
    ring.band(u,v,128,-.28,132,-.28,0x818c97,0x8e9aa6)
    ring.band(u,u+(v-u)*.54,129.88,-.25,130.12,-.25,0xe2e5e6)
    ring.band(u,v,132,-.28,148,-.32,0xc1c9cb,0xe0e6ef)
    concrete.band(u,v,86,0,86,1.05,0x465264,0xcedeec)
    concrete.band(u,v,86,1.05,89,1.1,0xd3d3cc,0x7c8790)
    const end=Math.abs(Math.cos((u+v)/2))<.13
    if(end)concrete.band(u,v,85.94,0,85.94,1.06,0xbec8cd,0xffffff)
    else boards.band(u,v,85.94,.04,85.94,1.04,0xced6da,0xffffff,1/16,1,j/16)
  }
  for(const deg of [21,205.5]){
    const a=deg*Math.PI/180
    const p=(x,y,depth=0)=>xyz(124+depth,y,a+x/120)
    for(const side of [-1,1]){
      steel.add(p(side*5,0),p(side*5,26),.46,0x526172)
      steel.add(p(side*5,0),p(-side*5,17),.27,0x778391)
    }
    for(let j=0;j<9;j++)steel.add(p(-9,17.5+j),p(9,17.5+j),1.06,0x253340)
    screens.quad([p(-8.7,17.28,-.7),p(8.7,17.28,-.7),p(8.7,25.72,-.7),p(-8.7,25.72,-.7)],0xffffff)
  }
  scene.add(ring.mesh(),screens.mesh({map:scorecard()}))
}

function stand(bay,tiers,ids,concrete,boards,steel) {
  const {radius:r, height:y, angle, span, rows, depth, rise, count, letter, name}=bay
  const a=angle-span/2, b=angle+span/2, R=r+rows*depth, Y=y+rows*rise
  const raised=name==='2', temporary=letter==='D'
  const deck=raised && !temporary
  const lit=.94+.20*Math.cos(angle-.6)
  const silver=0xc9d2d7, navy=0x293441
  const paint=shade(temporary?0x95b0c0:0xd2d5dc,lit)
  const rearShade=raised?.82:letter==='B'||letter==='C'?.33:.62
  const stair=(u,v)=>{
    for(let n=0;n<rows;n++){
      const rr=r+depth*n, h=y+rise*n
      concrete.band(u,v,rr,h+.2,rr+depth,h+.2,0xd6dbdd,0xa5afb9)
      concrete.band(u,v,rr,h+.2-rise,rr,h+.2,0x566675,0x8495a1)
    }
  }
  stair(a,a+span*.07)
  stair(b-span*.07,b)
  // Aisle rails and open ends follow the slope of the stands.
  for(const side of [a,b]){
    const edge=side===a?a+.002:b-.002
    const p=(n,h=0)=>xyz(r+n*depth,y+n*rise+h,edge)
    steel.add(p(0,1),p(rows,1),.07,silver)
    for(let n=0;n<=rows;n+=3) steel.add(p(n),p(n,1),.056,navy)
    concrete.quad([p(0),p(rows),p(rows,-1.2),p(0,-1.2)],silver,navy)
  }
  for(let j=0;j<5;j++){
    const u=a+j*span/5, v=u+span/5
    const sa=a+span*(.07+j*.86/5)
    tiers.band(sa,sa+span*.86/5,r,y+.48,R,Y+.53,paint,shade(paint,rearShade),count/40,rows/8,j*count/40)
    ids.push(bay)
    concrete.band(u,v,r,y,R,Y,0x798692,0x384653)
    concrete.band(u,v,R,Y-1,R,Y+.78,0x27374a,0x768694)
    concrete.band(u,v,R,Y+.78,R+.22,Y+.78,0xffffff)
    if(raised){
      // The upper seating is carried by a raked slab. Keep the underside clear of the lower rows.
      concrete.band(u,v,r-.2,y-1.35,R,Y-1.25,0x79838d,0x1a2533)
      concrete.band(u,v,r-.2,y-1.35,r-.2,y+.4,0x252c3b,0xb1bdca)
      boards.band(u,v,r-.26,y-1.25,r-.26,y+.23,0xf2f6ff,0xffffff,.05,1,j*.05+bay.num*.25)
      steel.add(xyz(r,y+.33,u),xyz(r,y+.94,u),.06,navy)
      steel.add(xyz(r,y+.94,u),xyz(r,y+.94,v),.065,silver)
    } else {
      concrete.band(u,v,r,1.05,r,y+.5,0x4a5566,0xaebbc2)
    }
    if(!temporary){
      concrete.band(u,v,R,0,R,Y-.72,0x293445,0x647584)
      concrete.band(u,v,R+.05,.2,R+.05,Y-1.4,0x29313f,0x545962)
      steel.add(xyz(R+.1,0,u),xyz(R+.1,Y+.9,u),.24,silver)
      if(deck) {
        const glass=shade(0x7d9aa8,.4+(j%3)*.21)
        concrete.band(u,v,R+.15,Y-7,R+.15,Y-2.3,navy,glass)
        concrete.band(u,v,R+.2,Y-1.9,R+.2,Y-.7,0x970d29,0xe52036)
        steel.add(xyz(R+.24,Y-7,u),xyz(R+.24,Y-1.9,u),.12,0xeeeeef)
      }
    } else {
      // Exposed steel scaffold at the temporary Great Stone Road stand.
      for(const rr of [r+(R-r)/2,R]){
        const h=y+(rr-r)*rise/depth
        steel.add(xyz(rr,0,u),xyz(rr,h,u),.19,silver)
        for(let k=0;k<h-1;k+=4){
          const top=Math.min(k+4,h)
          steel.add(xyz(rr,k,u),xyz(rr,k,v),.12,0xa4aeb2)
          steel.add(xyz(rr,k,u),xyz(rr,top,v),.14,0x697888)
          steel.add(xyz(rr,k,v),xyz(rr,top,u),.11,silver)
        }
      }
      if(raised)concrete.band(u,v,102.2,7.24,104,7.24,0x9ca7ab)
    }
  }
}

export function addTrafford(scene) {
  const tiers=new Panels(), concrete=new Panels(), boards=new Panels(), steel=new Beams()
  const ids=[]
  perimeter(scene,concrete,boards,steel)
  for(const bay of manchesterBays) stand(bay,tiers,ids,concrete,boards,steel)
  scene.add(concrete.mesh(),boards.mesh({map:advertising()}),steel.mesh())
  addLandmarks(scene)
  addSurrounds(scene)
  return attachSeating(scene,tiers.mesh({map:seatPattern()}),ids,manchesterBays)
}
