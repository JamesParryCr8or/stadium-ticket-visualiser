import * as T from 'three'
import {Panels, Beams, texture, shade} from './architecture.js'
import {xyz} from './venue.js'

const radians = T.MathUtils.degToRad

function hotelSign(ctx,w,h) {
  ctx.fillStyle='#f5f6f9'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#c8163c'
  ctx.fillRect(44,18,92,92)
  ctx.fillStyle='#fff'
  ctx.font='bold 76px Georgia'
  ctx.fillText('H',58,90)
  ctx.fillStyle='#143863'
  ctx.font='bold 82px Georgia'
  ctx.fillText('Hilton Garden Inn',172,92)
}

// Facets follow the bend of Stand A. Each room has sliding doors set
// behind a balcony, with a projecting red roof above the top floor.
function hotel(scene,steel) {
  const walls = new Panels(), signs = new Panels(), glass = new Panels()
  for(const [start,end,rooms,floors,base] of [[290,345,24,3,11.6],[345.6,378,15,2,13.4]]) {
    const arc = radians(end-start)/rooms
    const roof = base+3.5*floors
    for(let j=0;j<rooms;j++){
      const a = radians(start)+j*arc, b = a+arc
      const p = (u,y,r)=>xyz(r,y,a+arc*u)
      const wall = (r,y,Y,color,top=color)=>walls.band(a,b,r,y,r,Y,color,top)
      const slab = (r,R,y,color)=>walls.band(a,b,r,y,R,y,color)
      const side = (u,r,R,y,Y,color,top=color)=>walls.quad(
        [p(u,y,r),p(u,y,R),p(u,Y,R),p(u,Y,r)],color,top)
      const light = .94+.13*Math.sin(a*3)
      const red = shade(0xe21b34,light)
      wall(107.7,0,base,0x343c48,0x7a929f)
      wall(107.5,base-2,base,0x193141,0x83a5b9)
      wall(107.25,base-.54,base+.05,0x930c26,red)
      wall(124,0,roof+1,0x55262d,red)
      for(let y=2;y<roof-1;y+=3.5){
        walls.band(a+arc*.13,b-arc*.13,124.08,y,124.08,y+2,0x19222e,0x6a8194)
      }
      steel.add(p(0,0,107.4),p(0,base,107.4),.25,0xd6dce1)
      for(let f=0;f<floors;f++){
        const y = base+3.5*f
        const curtains=((j*37+f*23)%11)/11
        // Glazing, curtains and dark mullions in the recessed room fronts.
        wall(110,y,y+3.5,0x213649,shade(0x8aafc6,.45+curtains*.6))
        walls.band(a+arc*.04,a+arc*(.12+.32*curtains),109.94,y,109.94,y+3.25,0x555c63,0xb4b8bd)
        walls.band(b-arc*.12,b-arc*.04,109.94,y,109.94,y+3.25,0x535961,0xc0c7ca)
        for(const u of [0,.52,.95]){
          steel.add(p(u,y,109.86),p(u,y+3.5,109.86),.1,0x222a33)
        }
        slab(107,110,y,0x7b838d)
        wall(107,y-.34,y,0x2f3c47,0x7d8994)
        side(0,107,110,y,y+1.55,0x657683,0xa9b4b8)
        glass.band(a,b,107.05,y,107.05,y+1.12,0x4b788e,0xacdaed)
        steel.add(p(0,y+1.12,107),p(1,y+1.12,107),.078,0xe0e6ea)
        steel.add(p(0,y,107),p(0,y+1.12,107),.065,0xb4c0c8)
        // A small pair of outdoor seats behind the balustrade.
        for(const u of [.22,.8]){
          walls.band(a+arc*(u-.068),a+arc*(u+.068),108.48,y+.34,108.57,y+.93,0x181f28,0x313d47)
          steel.add(p(u,y+.4,108.04),p(u,y+.4,108.5),.35,0x2e3b46)
        }
      }
      // Deep louvred eaves, metal coping and a shallow setback plant room.
      slab(104.6,110,roof,0x87112b)
      for(let r=105;r<109.8;r+=.66)wall(r,roof-.22,roof,0xab0920,red)
      wall(104.6,roof-.2,roof+1.42,0xc50825,red)
      slab(104.6,124,roof+1,0xc4c6ca)
      slab(104.6,106,roof+1.43,0xf23a44)
      wall(106,roof+1,roof+1.43,0x9b0d20)
      if(j%5===2){
        wall(115,roof+1,roof+2.34,0x647180)
        wall(119,roof+1,roof+2.34,0x8c96a1)
        slab(115,119,roof+2.34,0xe3e6e8)
        for(const u of [0,1])side(u,115,119,roof+1,roof+2.34,0x9fa6aa)
      }
      if(j===0 || j===rooms-1) {
        const u=j===0?0:1
        side(u,108,124,0,base,0x373e4e,0x606871)
        side(u,107,124,base,roof+1,0xa30522,red)
        walls.quad([p(u,base,107),p(u,roof,107),p(u,roof+1,104.6),p(u,roof,104.6)],red)
        steel.add(p(u,base,107),p(u,roof+.6,104.6),.57,0xc51128)
      }
      if((j+2)%6===0) {
        // Keep the wordmark slightly forward of the lower curtain wall.
        signs.band(a-1.6*arc,a+2.5*arc,107.1,base-2,107.1,base-.54,0xffffff)
      }
    }
  }
  scene.add(walls.mesh(), signs.mesh({map:texture(1024,128,hotelSign)}),
    glass.mesh({transparent:true,opacity:.48,depthWrite:false}))
}

function floodlights(scene,steel) {
  const masts = [[23,125],[74,126],[148,130],[204,129]]
  const lamps = new T.InstancedMesh(new T.CylinderGeometry(.44,.3,.52,10),
    new T.MeshLambertMaterial({color:0xb7c2ca}),masts.length*16*7)
  const lenses = new T.InstancedMesh(new T.CircleGeometry(.37,10),
    new T.MeshBasicMaterial({color:0xfffdec}),lamps.count)
  const tilt = radians(20)
  let index = 0
  for(const [deg,r] of masts) {
    const a = radians(deg)
    const [x,,z]=xyz(r,0,a)
    const point=(u,y,d)=>[x-Math.sin(a)*u-Math.cos(a)*d,y,z+Math.cos(a)*u-Math.sin(a)*d]
    // The tapered steel lattice has four longitudinal chords and a catwalk.
    for(let i=0;i<12;i++){
      const y=i*4, bottom=2.06-i*.102, top=bottom-.102
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          steel.add(point(s*bottom,y,t*bottom),point(s*top,y+4,t*top),.25,0x9faeb9)
        }
        const k=i%2?-1:1
        steel.add(point(s*bottom,y,-bottom),point(s*bottom,y,bottom),.14,0x8798a7)
        steel.add(point(-bottom,y,s*bottom),point(bottom,y,s*bottom),.14,0x8798a7)
        steel.add(point(s*bottom,y,k*bottom),point(s*top,y+4,-k*top),.13,0xa9b9c3)
        steel.add(point(k*bottom,y,s*bottom),point(-k*top,y+4,s*top),.13,0x98a9bb)
      }
    }
    const grid=(u,v,d=0)=>point(u,48+v*Math.cos(tilt)-d*Math.sin(tilt),v*Math.sin(tilt)+d*Math.cos(tilt))
    for(const s of [-1,1]){
      steel.add(point(s*.95,42,.4),grid(s*6,0),.32,0xb5c3ca)
      steel.add(point(s*.95,45,-.7),grid(s*5,7.9,-1),.23,0x9aadb8)
    }
    for(let u=-9;u<=9;u+=2.25){
      steel.add(grid(u,0),grid(u,8),.19,0x8598a7)
      steel.add(grid(u,0,-1),grid(u,8,-1),.14,0x8496a5)
      for(const v of [0,4,8])steel.add(grid(u,v,-1),grid(u,v),.15,0x94a8b5)
    }
    for(const v of [0,4,8]){
      steel.add(grid(-9,v,-1),grid(9,v,-1),.17,0x7d8f9e)
      steel.add(grid(-9,v),grid(9,v),.23,0xa1abb2)
    }
    const face=new T.Matrix4().makeRotationY(-a-Math.PI/2).multiply(new T.Matrix4().makeRotationX(tilt))
    const can=face.clone().multiply(new T.Matrix4().makeRotationX(Math.PI/2))
    for(let j=0;j<7;j++){
      const v=(j+.5)*8/7
      steel.add(grid(-9,v),grid(9,v),.2,0x8c9ca8)
      for(let k=0;k<16;k++){
        const u=(k-7.5)*1.125
        lamps.setMatrixAt(index,can.setPosition(...grid(u,v,.29)))
        lenses.setMatrixAt(index++,face.setPosition(...grid(u,v,.56)))
      }
    }
  }
  scene.add(lamps,lenses)
}

function trees(scene,steel) {
  const shadePatches = new Panels()
  const clusters = [6,33,47,60,82,101,117,133,169,183,216,241,266,282,320,350]
  const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshLambertMaterial({flatShading:true}),clusters.length*5*6)
  let seed=1890, index=0
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(const degrees of clusters)for(let j=-2;j<=2;j++){
    const [x,,z]=xyz(132+rand()*10,0,radians(degrees+j*2.55))
    shadePatches.quad([[x-6,-.12,z-6],[x+8,-.12,z-6],[x+8,-.12,z+7],[x-6,-.12,z+7]],0x1a2c35)
    const y=5+rand()*6
    steel.add([x,0,z],[x,y,z],.52,0x60493a)
    for(let i=0;i<6;i++){
      const size=2+rand()*1.7
      const matrix=new T.Matrix4().makeScale(size,size*1.1,size)
      matrix.setPosition(x+2*Math.cos(i),y+i*.5,z+2*Math.sin(i))
      leaves.setMatrixAt(index,matrix)
      leaves.setColorAt(index++,shade(i<3?0x366036:0x608542,.62+rand()*.46))
    }
  }
  const shadow=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'rgba(255,255,255,.58)')
    g.addColorStop(.6,'rgba(255,255,255,.32)')
    g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  scene.add(leaves,shadePatches.mesh({map:shadow,transparent:true,depthWrite:false}))
}

export function addSurrounds(scene) {
  const steel=new Beams()
  hotel(scene,steel)
  floodlights(scene,steel)
  trees(scene,steel)
  scene.add(steel.mesh())
}
