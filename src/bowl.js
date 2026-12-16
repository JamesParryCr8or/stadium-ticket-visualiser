import * as T from 'three'
import {available, bays, step, xyz, seatPosition} from './venue.js'
import {Panels, Beams, texture, shade} from './architecture.js'

export function seatPattern() {
  return texture(512, 512, ctx=>{
    ctx.fillStyle='#232c37'
    ctx.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=64) for(let x=0;x<512;x+=64) {
      const light = ctx.createLinearGradient(0,y,0,y+64)
      light.addColorStop(0,'#717f87')
      light.addColorStop(.24,'#f5faff')
      light.addColorStop(.32,'#bacddd')
      light.addColorStop(.77,'#7596b3')
      light.addColorStop(.81,'#495e72')
      light.addColorStop(.86,'#b0cadb')
      light.addColorStop(.97,'#4f6879')
      ctx.fillStyle=light
      ctx.beginPath()
      ctx.roundRect(x+3,y+5,56,52,8)
      ctx.fill()
      ctx.fillStyle = 'rgba(4,22,39,'+ ((13*y/64+x/64*7)%9 / 38)+')'
      ctx.fillRect(x,y,64,64)
      ctx.fillStyle = '#a1acb5'
      ctx.fillRect(x,y+25,3,29)
    }
  })
}
function ribbon() {
  return texture(2048,96,(c,w,h)=>{
    c.fillStyle='#08398a'
    c.fillRect(0,0,w,h)
    c.fillStyle='#f4cc32'
    c.fillRect(1024,0,512,h)
    c.fillStyle='#00605b'
    c.fillRect(1536,0,512,h)
    c.font='italic 800 48px Arial'
    c.textAlign='center'
    for(const [i,text] of ['BOXING DAY TEST','MELBOURNE','AUSTRALIA','CRICKET'].entries()){
      c.fillStyle=i===2?'#104734':'#fff'
      c.fillText(text,256+512*i,65)
    }
    c.fillStyle='#44c8f0'
    for(let j=0;j<4;j++) c.fillRect(500+j*7,28,4,40)
  })
}

export function addBowl(scene) {
  const tiers = new Panels(), structure = new Panels(), boards = new Panels(), rails = new Beams()
  const steps = texture(64,128,ctx=>{
    for(let i=0;i<128;i+=16){
      ctx.fillStyle='#899198'
      ctx.fillRect(0,i,64,16)
      ctx.fillStyle='#d7dee3'
      ctx.fillRect(0,i,64,9)
      ctx.fillStyle='#f5f6f7'
      ctx.fillRect(0,i,64,2)
    }
  })
  const stairs = new Panels()
  const ids = []
  for (const bay of bays) {
    const {letter,angle,radius:r,height:y,rows,depth,rise,num} = bay
    const a=angle-step*.5, b=a+step
    const R=r+depth*rows, Y=y+rise*rows
    const ground = letter==='M'
    if(ground) {
      // Keep the white sightscreens on the boundary, clear of the preview seats.
      const screen = (num>=17 && num<=22) || (num>=45 && num<=49)
      for(let j=0;j<4;j++){
        const u=a+step*j/4, v=u+step/4
        structure.band(u,v,86,0,89,y,0x526352,0x6e7171)
        structure.band(u,v,86,-.05,86,1.1,0x2d3341,0xb7c5d0)
        if(screen) structure.band(u,v,85.94,.08,85.94,1,0xd9dfe4,0xf9fbf8)
        else boards.band(u,v,85.94,.08,85.94,1,0xfafaff,0xffffff,.125,1,(num+j/4)*.5)
        structure.band(u,v,86,1.1,87.2,1.12,0xf7f5ee,0x82898b)
      }
    } else {
      structure.band(a,b,r-.55,y-1.4,r-.55,y+.47,0x293a49,0xf3fafc)
      structure.band(a,b,r-.55,y+.47,r+.15,y+.47,0xeaf0f4,0x8994a2)
      // Follow the slope of the deck to preserve headroom in the rows below.
      structure.band(a,b,r-.55,y-1.4,R+2,Y-.6,0x6b7888,0x1b232f)
      boards.band(a,b,r-.62,y-1.18,r-.62,y+.08,0xbcc9dc,0xffffff,.25,1,.25*num)
      for(let k=0;k<8;k++){
        const t=a+k*step/8
        rails.add(xyz(r-.36,y+.44,t),xyz(r-.36,y+.95,t),.045,0x465666)
        rails.add(xyz(r-.36,y+.95,t),xyz(r-.36,y+.95,t+step/8),.053,0x9ba6ae)
      }
    }
    // Deep concourses, glass-fronted hospitality boxes and aisle stairs.
    const endY = letter==='Q' ? (num<=28?42.7:47.95) : (letter==='N' && num<=28 ? 19.35 : letter==='M' ? 13 : 25.5)
    structure.band(a,b,R,Y-.65,R+1.4,Y,0xadb6bf,0x4d5760)
    structure.band(a,b,R+1.4,Y-1,R+1.4,endY,0x394856,0x172434)
    for(let j=0;j<7;j++){
      const u=a+j*step/7
      structure.band(u,u+step*.125,R+1.25,Y+.4,R+1.25,endY-.32,
        (j+num)%3?0x475967:0x718591,0x202b37)
      rails.add(xyz(R+1,Y-.1,u),xyz(R+1,endY,u),.11,0x9fabb6)
    }
    const color = ground ? (num<=28?0x99c9ef:0xc1d1e4) : letter==='Q'?0x89a8c9:0x91badc
    const lit = ground ? 1.2-.22*Math.sin(angle+1.1) : letter==='Q'?.64:.9
    const back = letter==='Q'?.24:ground?.42:.43
    for(let j=0;j<3;j++){
      const u=a+step*(.07+j*.86/3),v=u+step*.86/3
      tiers.band(u,v,r,y+.48,R,Y+.55,shade(color,lit),shade(color,back),bay.count/24,rows/8,j*bay.count/24)
      ids.push(bay)
    }
    stairs.band(a-step*.07,a+step*.07,r,y+.05,R,Y+.1,0xffffff,0xa1adb7,1,rows/4)
    structure.band(a,b,r,y+.01,R,Y+.01,0x646e78,0x2d3744)
    structure.band(a,b,r,y,r,y+.5,0x707d8d,0x3d4856)
    if (rows>25) {
      const i = ground?20:11
      const rr = r+i*depth, yy=y+i*rise
      structure.band(a-.009,a+.009,rr,yy,rr+depth*5,yy+rise*5+.55,0x222e39,0x111d29)
      structure.band(a-.01,a+.01,rr+depth*5,yy+rise*5+.51,rr+depth*5,yy+rise*5+1.12,0xf0f3f3,0xa1afbd)
      for(const t of [a-.01,a+.01]){
        structure.quad([xyz(rr,yy,t),xyz(rr+depth*5,yy+rise*5,t),xyz(rr+depth*5,yy+rise*5+1.1,t),xyz(rr,yy+1,t)],0x77808c,0xdce2e6)
        rails.add(xyz(rr,yy+1,t),xyz(rr+depth*5,yy+rise*5+1.1,t),.12,0xe8eef5)
      }
    }
  }
  const seats=tiers.mesh({map:seatPattern()})
  scene.add(structure.mesh(),stairs.mesh({map:steps}),boards.mesh({map:ribbon()}),rails.mesh())
  return attachSeating(scene,seats,ids,bays)
}

// One id per quad on the seating surface, in triangle order for picking.
export function attachSeating(scene,seats,ids,venueBays) {
  const details = new T.Group()
  const labelMap=seatNumbers()
  const marker = new Panels().mesh({transparent:true,opacity:.84,depthTest:false,depthWrite:false})
  marker.renderOrder=3
  scene.add(seats,details,marker)
  let lastBay, pickChair
  function select(bay) {
    if (bay===lastBay) return
    lastBay=bay
    const {radius:r,height:y,depth,rise,rows,angle,span=step}=bay
    const stripe = new Panels()
    if(bay.point){
      const slices=bay.corner?12:1
      for(let i=0;i<slices;i++){
        const a=.06+.88*i/slices, b=a+.88/slices
        stripe.quad([bay.point(0,a,.74),bay.point(0,b,.74),bay.point(rows,b,.8),bay.point(rows,a,.8)],0x005dff,0x0034fa)
      }
    } else stripe.band(angle-span*.439,angle+span*.439,r,y+.74,r+rows*depth,y+rows*rise+.8,0x005dff,0x0034fa)
    marker.geometry.dispose()
    marker.geometry = stripe.mesh().geometry
    while(details.children.length){
      const item = details.children[0]
      item.geometry.dispose()
      item.material.dispose()
      item.dispose?.()
      details.remove(item)
    }
    pickChair=buildNearSeats(bay,details,labelMap,venueBays)
  }

  return {
    select, marker, details, seats,
    chairAt: ray => pickChair?.(ray),
    hit: ray => {
      const front = ray.intersectObject(seats,false)[0]
      if (front) return ids[Math.floor(front.faceIndex / 2)]
    }
  }
}

// A curved moulded shell shared by all the visible seat backs.
function shellGeometry() {
  const shape=new T.Shape()
  shape.moveTo(-.18,0)
  shape.lineTo(-.224,.36)
  shape.quadraticCurveTo(-.235,.448,-.158,.47)
  shape.quadraticCurveTo(0,.495,.158,.47)
  shape.quadraticCurveTo(.235,.448,.224,.36)
  shape.lineTo(.18,0)
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{
    depth:.035,curveSegments:3,bevelSegments:2,bevelThickness:.01,bevelSize:.009
  })
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    pos.setZ(i,pos.getZ(i)+pos.getY(i)*.16-pos.getX(i)**2*1.26)
  }
  geo.computeVertexNormals()
  return geo
}

function seatNumbers(){
  return texture(2304,128,(ctx,w,h)=>{
    ctx.fillStyle='#f3f6fa'
    ctx.font='bold 70px Arial'
    ctx.textAlign='center'
    for(let i=0;i<18;i++){
      const x=i*128+64
      ctx.fillStyle='#d9e7f4'
      ctx.beginPath()
      ctx.arc(x,64,58,0,Math.PI*2)
      ctx.fill()
      ctx.fillStyle='#243654'
      ctx.fillText(i+1,x,89)
    }
  })
}

export function buildNearSeats(bay, group, numbers, venueBays=bays) {
  // Full chairs close to the camera. The textured distant tiers share this spacing.
  const steps=new Panels(), chairs=new Beams(), labels=new Panels(), shells=[]
  const locations=[], frameSeats=[]
  for (const b of venueBays) {
    if(b.point){
      if(b.side!==bay.side || Math.abs(b.height-bay.height)>7 || Math.cos(b.angle-bay.angle)<.91)continue
    } else if(b.letter!==bay.letter || Math.cos(b.angle-bay.angle)<.957) continue
    const span=b.span ?? step
    const a=b.angle-span*.432, c=b.angle+span*.432
    const slices=Math.max(1,Math.ceil(span/step))
    for(let i=0;i<b.rows;i++){
      const r=b.radius+i*b.depth, y=b.height+i*b.rise
      const dark = .87 - .44*i/b.rows
      // Plinth above the low-detail seats. Each chair sits at the eye point's row and bearing.
      for(let j=0;j<slices;j++){
        if(b.point){
          const u=.063+.874*j/slices, v=u+.874/slices
          const floor=(r,t,h)=>b.point(r,t,h+(i-r)*b.rise)
          steps.quad([floor(i,u,.72),floor(i,v,.72),floor(i+1,v,.72),floor(i+1,u,.72)],shade(0x808b95,dark),shade(0x44515c,dark))
          steps.quad([floor(i,u,.7-b.rise),floor(i,v,.7-b.rise),floor(i,v,.72),floor(i,u,.72)],0x333d49,0x737f8c)
          continue
        }
        const u=a+(c-a)*j/slices, v=a+(c-a)*(j+1)/slices
        steps.band(u,v,r,y+.72,r+b.depth,y+.72,shade(0x808b95,dark),shade(0x44515c,dark))
        steps.band(u,v,r,y+.7-b.rise,r,y+.72,0x333d49,0x737f8c)
      }
      for(let n=1;n<=b.count;n++){
        const {theta,xyz:[x,_,z]}=seatPosition(b,i,n)
        const p=(d,h,t=0)=>[x+d*Math.cos(theta)-t*Math.sin(theta),y+.72+h,z+d*Math.sin(theta)+t*Math.cos(theta)]
        const paint=available(b,i,n)?[0x518ee1,0x4887d9,0x5996e0,0x4483cc][(n+i*3)%4]:0xa4abb3
        const color=shade(paint,dark)
        const w = b.point ? (b.width || (r+9)*span)*.39/b.count : (r-6)*span*.39/b.count
        const seat={bay:b,row:i,number:n}
        locations.push(seat)
        const firstPart=chairs.parts.length
        chairs.add(p(0,.02),p(0,.44),.09,0x44515c)
        chairs.add(p(.02,.42,-w),p(.02,.42,w),.16,color)
        chairs.add(p(.14,.4,-w),p(.14,.4,w),.14,color)
        for(let k=firstPart;k<chairs.parts.length;k++)frameSeats[k]=seat
        const back=new T.Matrix4().makeRotationY(Math.PI/2-theta)
        if(b.span || b.point) back.scale(new T.Vector3(Math.min(1.65,w/.24),1,1))
        back.setPosition(...p(.185,.438))
        shells.push([back,color])
        const stamp=(s,h)=>p(.236+h*.16,.438+h,s)
        labels.quad([stamp(.037,.333),stamp(-.037,.333),stamp(-.037,.407),stamp(.037,.407)],
          0xffffff,0xffffff,1/18,1,(n-1)/18)
      }
    }
  }
  const backs=new T.InstancedMesh(shellGeometry(),new T.MeshPhongMaterial({shininess:23,specular:0x333b46}),shells.length)
  shells.forEach(([m,c],i)=>{backs.setMatrixAt(i,m);backs.setColorAt(i,c)})
  const floor=steps.mesh(), frames=chairs.mesh()
  const badges=labels.mesh({map:numbers,alphaTest:.55})
  group.add(floor,frames,backs,badges)

  // Resolve the frontmost visible surface before checking ticket availability.
  // The numbered badges are two triangles per seat, in the same order as the backs.
  const surfaces=[backs,badges,frames,floor]
  return ray=>{
    const hit=ray.intersectObjects(surfaces,false)[0]
    if(!hit || hit.object===floor)return
    if(hit.object===frames)return frameSeats[hit.instanceId]
    return locations[hit.object===badges ? Math.floor(hit.faceIndex/2) : hit.instanceId]
  }
}
