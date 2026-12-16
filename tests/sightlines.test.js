import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene, Raycaster, Vector3} from 'three'
import {addArchitecture} from '../src/architecture.js'
import {addBowl} from '../src/bowl.js'
import {addTowers} from '../src/towers.js'
import {findBay, rowName, seatEye} from '../src/venue.js'

const scene = new Scene()
addArchitecture(scene)
const bowl = addBowl(scene)
scene.remove(bowl.marker) // Only visible in the overhead map.
addTowers(scene)
scene.updateMatrixWorld()

function checkPitch(bay, row, number, target = new Vector3()) {
  const eye = new Vector3(...seatEye(bay,row,number))
  const towardPitch = target.clone().sub(eye).normalize()
  const ray = new Raycaster(eye,towardPitch,.06,eye.distanceTo(target))
  const [hit] = ray.intersectObjects(scene.children)
  assert.ok(!hit, `${bay.id} ${rowName(row)}${number} obstructed ${hit?.distance.toFixed(2)} m ahead`)
}

test('preview seats at both sightscreens face the pitch',()=>{
  for(const num of [17,18,19,20,21,22,45,46,47,48,49]){
    const bay = findBay('M'+num)
    for(const row of [0,6,7,8]) checkPitch(bay,row,7)
  }
})

test('back rows have a clear view under the decks, roof and scoreboards',()=>{
  for(const id of ['M17','M31','M47','N43','P12','Q14','Q27','Q29','Q30','Q45','Q55','Q56']){
    const bay = findBay(id)
    for(const seat of [1,bay.count/2,bay.count]) checkPitch(bay,bay.rows-1,seat)
  }
})

test('the scoreboards leave the far outfield visible from the top row',()=>{
  for(const id of ['Q26','Q27','Q28','Q55','Q56','Q57']){
    const bay = findBay(id)
    const farSide = new Vector3(-70*Math.cos(bay.angle),0,-70*Math.sin(bay.angle))
    checkPitch(bay,bay.rows-1,9,farSide)
  }
})
