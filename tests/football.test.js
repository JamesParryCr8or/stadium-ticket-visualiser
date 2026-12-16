import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene, Raycaster, Vector3, DynamicDrawUsage} from 'three'
import {footballBays} from '../src/footballVenue.js'
import {addStands} from '../src/football.js'
import {addFootballRoof} from '../src/footballRoof.js'
import {addFootballPitch} from '../src/footballPitch.js'
import {ballAt,createReplay} from '../src/goalReplay.js'
import {groupAt,seatEye,seatPosition,moveSeat} from '../src/venue.js'

const find=id=>footballBays.find(b=>b.id===id)
test('football blocks are unique and point their numbered seats into the pitch',()=>{
  assert.equal(new Set(footballBays.map(b=>b.id)).size,footballBays.length)
  const start=find('STH122')
  assert.deepEqual(groupAt(start,14,2,8),[9,10])
  assert.equal(groupAt(find('E132'),14,1,8),undefined)
  for(const b of footballBays){
    const {xyz:[x,,z],theta}=seatPosition(b,1,6)
    assert.ok(x*Math.cos(theta)+z*Math.sin(theta)>0)
    const next=seatPosition(b,1,7).xyz
    assert.ok((next[0]-x)*Math.sin(theta)-(next[2]-z)*Math.cos(theta)>0)
    const dest=moveSeat({bay:b,row:0,number:4},'up',1)
    assert.equal(dest.row,b.rows-1)
  }
})

test('Old Trafford aerial picks, chair jumps and scoring sightlines use the same geometry',()=>{
  const scene=new Scene()
  const bowl=addStands(scene)
  scene.remove(bowl.marker)
  addFootballRoof(scene)
  scene.updateMatrixWorld()
  for(const b of footballBays){
    const [x,,z]=b.center
    const ray=new Raycaster(new Vector3(x,80,z),new Vector3(0,-1,0))
    assert.equal(bowl.hit(ray)?.id,b.id)
  }
  for(const [id,row,n] of [['STH122',12,18],['W104',14,8],['N4402',16,18],['NE3417',20,1],['N1410',12,1],['NW3427',20,1]]){
    const bay=find(id)
    const eye=new Vector3(...seatEye(bay,row,n))
    for(const x of [-52.5,0,52.5]){
      const delta=new Vector3(x,1,0).sub(eye)
      const ray=new Raycaster(eye,delta.clone().normalize(),.06,delta.length())
      assert.equal(ray.intersectObjects(scene.children).length,0,id+' towards '+x)
    }
  }
  for(const id of ['STH122','NW3427','W104','N4402']){
    const bay=find(id),row=8,number=7
    bowl.select(bay)
    scene.updateMatrixWorld()
    const {theta,xyz}=seatPosition(bay,row,number)
    const out=new Vector3(Math.cos(theta),0,Math.sin(theta))
    const camera=new Vector3(...xyz).addScaledVector(out,.45)
    camera.y+=1.4
    assert.deepEqual(bowl.chairAt(new Raycaster(camera,out.negate())),{bay,row,number})
  }
})

test('the shot crosses the goal line once between the posts and settles in the net',()=>{
  let crossings=0
  for(let i=1;i<=1000;i++){
    const previous=new Vector3(...ballAt((i-1)/100))
    const next=new Vector3(...ballAt(i/100))
    assert.ok(next.distanceTo(previous)<.33,'ball jumped at '+i/100)
    assert.ok(next.y>=.109)
    if(previous.x>=-52.61 && next.x< -52.61){
      crossings++
      assert.ok(Math.abs(next.z)<3.55 && next.y<2.33)
    }
  }
  assert.equal(crossings,1)
  assert.deepEqual(ballAt(10),[-53.1,.11,-1.8])
})

test('scrubbing reproduces the ball, net, camera target and footballers at the same instant',()=>{
  const scene=new Scene()
  const replay=createReplay(scene,addFootballPitch(scene))
  const sample=t=>{
    const focus=replay.frame(t)
    return [focus.toArray(),replay.ball.position.toArray(),...scene.children
      .filter(mesh=>mesh.isInstancedMesh || mesh.geometry.attributes.position.usage===DynamicDrawUsage)
      .map(mesh=>(mesh.instanceMatrix||mesh.geometry.attributes.position).array.slice())]
  }
  const start=sample(0), finish=sample(6.95)
  sample(10)
  assert.deepEqual(sample(6.95),finish)
  assert.deepEqual(sample(0),start)
})
