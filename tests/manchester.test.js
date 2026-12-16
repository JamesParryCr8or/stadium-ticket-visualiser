import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster, Scene, Vector3} from 'three'
import {manchesterBays as blocks, manchesterStands} from '../src/manchester.js'
import {addTrafford} from '../src/trafford.js'
import {available, groupAt, moveSeat, seatEye, seatPosition} from '../src/venue.js'

const bay=id=>blocks.find(b=>b.id===id)
const scene=new Scene()
const bowl=addTrafford(scene)
scene.remove(bowl.marker)
scene.updateMatrixWorld()

test('Manchester has a distinct block plan and a bookable default pair',()=>{
  assert.deepEqual(manchesterStands.map(s=>blocks.filter(b=>b.stand===s).length),[8,11,9,10,6])
  assert.equal(new Set(blocks.map(b=>b.id)).size,44)
  assert.equal(bay('B1'),undefined)
  assert.deepEqual(groupAt(bay('C3'),9,2,8),[7,8])
  assert.equal(groupAt(bay('A5'),5,1,1),undefined)
  const place={bay:bay('A5'),row:0,number:1}
  assert.equal(moveSeat(place,'up',1).row,place.bay.rows-1)
  assert.equal(moveSeat(place,'right',1,true),null)
  for(const block of blocks.filter(b=>b.price)){
    for(let r=0;r<block.rows;r++){
      const group=groupAt(block,r,6,7)
      assert.equal(group?.length,6)
      assert.ok(group.every(n=>available(block,r,n)))
    }
  }
})

test('every Manchester section can be picked and has a clear line to the pitch',()=>{
  for(const block of blocks){
    const [x,,z]=seatEye(block,Math.floor(block.rows/2),block.count/2)
    const fromAbove=new Raycaster(new Vector3(x,80,z),new Vector3(0,-1,0))
    assert.equal(bowl.hit(fromAbove)?.id,block.id)
    for(const [row,number] of [[0,1],[block.rows-1,1],[block.rows-1,block.count]]){
      const eye=new Vector3(...seatEye(block,row,number))
      const ray=new Raycaster(eye,eye.clone().negate().normalize(),.06,eye.length())
      assert.equal(ray.intersectObjects(scene.children).length,0,block.id+' row '+row)
    }
  }
})

test('Manchester chair picking uses local stand widths and tiers',()=>{
  for(const [id,row,n] of [['A4',10,3],['C3',8,7],['D10',20,18],['B11',9,1]]){
    const block=bay(id)
    bowl.select(block)
    scene.updateMatrixWorld()
    const {theta,xyz}=seatPosition(block,row,n)
    const inward=new Vector3(-Math.cos(theta),0,-Math.sin(theta))
    const eye=new Vector3(...xyz).addScaledVector(inward,-.46)
    eye.y+=1.4
    assert.deepEqual(bowl.chairAt(new Raycaster(eye,inward)),{bay:block,row,number:n})
  }
})
