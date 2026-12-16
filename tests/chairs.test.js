import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group, Raycaster, Vector3} from 'three'
import {buildNearSeats} from '../src/bowl.js'
import {findBay, seatPosition} from '../src/venue.js'

test('chair backs and number badges resolve to the exact row, seat and neighbouring bay',()=>{
  const group=new Group()
  const pick=buildNearSeats(findBay('M1'),group,null)
  group.updateMatrixWorld()
  for(const [id,row,number] of [['M1',5,9],['M1',2,8],['M57',10,1],['M2',18,14]]){
    const bay=findBay(id)
    const {theta,xyz}=seatPosition(bay,row,number)
    const outward=new Vector3(Math.cos(theta),0,Math.sin(theta))
    const origin=new Vector3(...xyz).addScaledVector(outward,.45)
    for(const height of [1.4,1.528]){
      origin.y=xyz[1]+height
      const hit=pick(new Raycaster(origin,outward.clone().negate()))
      assert.deepEqual(hit,{bay,row,number})
    }
  }
  assert.equal(pick(new Raycaster(new Vector3(),new Vector3(0,1,0))),undefined)
})
