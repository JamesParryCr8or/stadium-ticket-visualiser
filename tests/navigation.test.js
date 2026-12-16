import {test} from 'node:test'
import assert from 'node:assert/strict'
import {available, findBay, groupAt, moveSeat} from '../src/venue.js'

const bay = findBay('P1')
const at = (row,number) => ({bay,row,number})

test('moving one seat wraps in both directions on each axis within the same bay',()=>{
  const start = Object.freeze(at(0,1))
  assert.deepEqual(moveSeat(start,'up',2),at(bay.rows-1,1))
  assert.deepEqual(moveSeat(at(bay.rows-1,1),'down',2),start)
  assert.deepEqual(moveSeat(start,'left',2),at(0,bay.count))
  assert.deepEqual(moveSeat(at(0,bay.count),'right',2),start)
})

test('all seats includes sold chairs and available only skips them',()=>{
  assert.equal(available(bay,0,3),false)
  assert.deepEqual(moveSeat(at(0,2),'right',2),at(0,3))
  assert.deepEqual(moveSeat(at(0,2),'right',2,true),at(0,4))
  assert.deepEqual(moveSeat(at(0,4),'left',2,true),at(0,2))
})

test('availability depends on the group size and must include the destination',()=>{
  assert.equal(available(bay,4,1),true)
  assert.equal(groupAt(bay,4,2,1,true),undefined)
  assert.deepEqual(moveSeat(at(5,1),'up',1,true),at(4,1))
  assert.deepEqual(moveSeat(at(5,1),'up',2,true),at(1,1))
  assert.deepEqual(moveSeat(at(1,1),'down',2,true),at(5,1))
  assert.deepEqual(moveSeat(at(4,15),'right',2,true),at(4,3))
})

test('available only stops when the starting seat is the only match or no seat fits',()=>{
  assert.ok(groupAt(bay,5,6,1,true))
  assert.equal(moveSeat(at(5,1),'down',6,true),null)
  const reserved = {bay:findBay('M46'),row:0,number:1}
  assert.equal(moveSeat(reserved,'left',1,true),null)
  assert.deepEqual(moveSeat(reserved,'right',1),{...reserved,number:2})
})
