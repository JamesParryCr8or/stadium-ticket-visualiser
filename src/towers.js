import * as THREE from 'three'
import {Beams, Panels, texture} from './architecture.js'
import {xyz} from './venue.js'

// Local x is tangent to the oval, local z points towards the wicket.
function frame(a, radius, height, tilt=0) {
  const [x,y,z] = xyz(radius,height,a)
  const ct=Math.cos(tilt), st=Math.sin(tilt), ca=Math.cos(a), sa=Math.sin(a)
  return (u,v,d=0) => {
    const inward=st*v + ct*d
    return [x-sa*u-ca*inward,y+ct*v-st*d,z+ca*u-sa*inward]
  }
}

function scoreboard(ctx,w,h) {
  ctx.fillStyle='#081832'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#234279'
  ctx.fillRect(0,0,w,105)
  ctx.fillStyle='#ffffff'
  ctx.font='bold 54px Arial'
  ctx.textAlign='center'
  ctx.fillText('BOXING DAY TEST     •     DAY 1',w/2,73)
  ctx.fillStyle='#0c715d'
  ctx.fillRect(30,135,964,183)
  ctx.textAlign='left'
  ctx.font='900 123px Arial'
  ctx.fillStyle='#ffda45'
  ctx.fillText('AUS',70,269)
  ctx.textAlign='right'
  ctx.fillStyle='#ffffff'
  ctx.fillText('0 / 0',950,269)
  ctx.font='bold 76px Arial'
  ctx.textAlign='left'
  ctx.fillText('NZ',70,440)
  ctx.textAlign='right'
  ctx.fillStyle='#b5c9ec'
  ctx.font='bold 57px Arial'
  ctx.fillText('OVERS   0.0',950,430)
}

export function addTowers(scene) {
  const steel=new Beams(), screens=new Panels()
  const poles=new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1.75,3,75,24),
    new THREE.MeshLambertMaterial({color:0xf4f1e6}),6)
  const lamps = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.39,.25,.52,10),
    new THREE.MeshLambertMaterial({color:0xf5f6f0}), 6*144)
  const bulbs = new THREE.InstancedMesh(
    new THREE.CircleGeometry(.32,10),
    new THREE.MeshBasicMaterial({color:0xfffdeb}), 6*144)
  let count=0
  const tilt=Math.PI/12
  const angles=[-87,-20,26,97,159,214]
  for (const [i,deg] of angles.entries()) {
    const a=THREE.MathUtils.degToRad(deg)
    const p=frame(a,154,75,tilt), base=frame(a,154,75)
    poles.setMatrixAt(i,new THREE.Matrix4().makeTranslation(...base(0,-37.5)))
    const rail=0xbdc9d3, post=0x8494a6
    for(const side of [-1,1]){
      steel.add(base(side*1.1,-5),p(side*5,0),.48,post)
      steel.add(p(side*6.6,0),p(side*9,10),.32,rail)
      steel.add(p(side*6.6,0,-1),p(side*9,10,-1),.26,rail)
    }
    // Tapered rear truss and two projecting service walkways.
    for(let col=-4;col<=4;col++){
      steel.add(p(col*1.65,0,-1),p(col*2.25,10,-1),.24,post)
      if(col===4)continue
      for(let row=0;row<2;row++){
        const k=1.65+row*.3
        const dir=(col+row+4)%2
        steel.add(p((col+dir)*k,row*5,-1),p((col+1-dir)*(k+.3),row*5+5,-1),.14,rail)
      }
    }
    for(const v of [0,5,10]){
      const w=6.6+v*.24
      steel.add(p(-w,v,-1),p(w,v,-1),.32,rail)
      for(let u=-.9;u<=.1;u+=.45)steel.add(p(-w,v,u),p(w,v,u),.39,rail)
    }
    const orientation = new THREE.Matrix4().makeRotationY(-a-Math.PI/2).multiply(new THREE.Matrix4().makeRotationX(tilt))
    const housing=orientation.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI/2))
    for(let row=0;row<8;row++){
      const v=.68+row*1.25, w=6.6+v*.24
      steel.add(p(-w,v),p(w,v),.29,post)
      const n=2*Math.floor(w)
      for(let j=0;j<n;j++){
        const u=(2*j+1-n)*w/n
        lamps.setMatrixAt(count,housing.setPosition(...p(u,v,.27)))
        bulbs.setMatrixAt(count++,orientation.setPosition(...p(u,v,.54)))
      }
    }
  }
  lamps.count=bulbs.count=count
  // Hang the displays from the canopy above the upper rows' view of the pitch.
  for (const deg of [-32,148]){
    const p=frame(THREE.MathUtils.degToRad(deg),106,42)
    const roof = deg<0 ? 6 : 2
    for(let y=.5;y<10;y++)steel.add(p(-10,y,-.7),p(10,y,-.7),1.02,0x1d2d3b)
    for(const side of [-1,1]){
      steel.add(p(side*10,0),p(side*10,10),.36,0x364658)
      for(const y of [3,9]) steel.add(p(side*7,y,-1),p(side*7,roof,-16),.4,0x556579)
    }
    screens.quad([p(-10,0),p(10,0),p(10,10),p(-10,10)],0xffffff)
  }
  scene.add(poles,steel.mesh(),lamps,bulbs,screens.mesh({map:texture(1024,512,scoreboard)}))
}
