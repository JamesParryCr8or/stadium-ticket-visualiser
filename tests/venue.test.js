import {test} from 'node:test'
import assert from 'node:assert/strict'
import {available, findBay, inventory, groupAt, rowName, seatPosition} from '../src/venue.js'

test('public bays exclude the members reserve and sightscreens',()=>{
  for(const id of ['M18','M46','Q39','N42'])assert.equal(findBay(id).price,undefined)
  assert.equal(rowName(26),'AA')
  assert.equal(rowName(findBay('M14').rows-1),'LL')
  assert.equal(rowName(findBay('Q32').rows-1),'MM')
})
test('the default pair is selectable and has distinct sightlines',()=>{
  const bay=findBay('M14')
  assert.deepEqual(groupAt(bay,9,2,7.5),[7,8])
  assert.notDeepEqual(seatPosition(bay,9,7),seatPosition(bay,9,8))
  assert.ok(seatPosition(bay,10,7).xyz[1]>seatPosition(bay,9,7).xyz[1])
})
test('every offered row can seat one to six together without using a taken seat',()=>{
  for(const b of inventory) for(let row=0;row<b.rows;row++)for(let n=1;n<=6;n++){
    const group=groupAt(b,row,n,b.count/2)
    assert.equal(group?.length,n)
    assert.ok(group.every((s,i)=>s===group[0]+i && available(b,row,s)))
    assert.ok(groupAt(b,row,n,group.at(-1),true).includes(group.at(-1)))
  }
})
