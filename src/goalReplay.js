import * as T from 'three'
import {createFootballers} from './footballers.js'

export const replayDuration=10
const clamp=t=>Math.min(1,Math.max(0,t))
const smooth=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)}
const mix=(a,b,u)=>a+(b-a)*u
const turn=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u

// Time, x, z in seconds and metres. The two banks of defenders track back
// while the winger makes the byline and number nine arrives for the cutback.
const routes=[
  [[0,19,-22],[6,3,-19],[10,0,-15]],
  [[0,23,-7],[6,12,-6],[10,9,-5]],
  [[0,20,8],[6,8,9],[10,3,6]],
  [[0,9,24],[6,-14,25],[10,-22,22]],
  [[0,2,-6],[6,-18,-3],[10,-27,1]],
  [[0,-11,-21],[6,-36,-16],[10,-44,-14]],
  [[0,-10,6],[1.2,-17,9],[3,-23,12],[6,-29,9],[10,-41,10]],
  [[0,-15,25],[2.45,-31,21],[3.55,-38,19],[4.5,-44,14],[5.3,-46,12],[7,-47,12],[10,-49,19]],
  [[0,-11,-4],[2.6,-22,-3],[4.5,-31,1.4],[5.45,-36.1,3.5],[6.1,-37.9,3.1],[7,-40.8,3.7],[8.5,-46,9],[10,-49,17]],
  [[0,-14,-12],[4.5,-34,-8],[6.7,-43,-6],[10,-47,7]],
  [[0,45,0],[6,40,2],[10,39,2]],
  [[0,-24,18],[2.45,-32,16],[4.5,-42,11],[6.7,-42.5,9],[10,-43,8]],
  [[0,-22,5],[3,-32,6],[4.5,-38,5],[6.1,-41,6],[7.5,-41.5,5],[10,-43,4]],
  [[0,-23,-4],[4.5,-36,-3],[6.1,-39,-1],[7.8,-42,0],[10,-42,0]],
  [[0,-20,-20],[4.5,-31,-14],[7,-40,-11],[10,-42,-11]],
  [[0,-15,14],[2,-21,17],[5,-35,18],[7,-40,14],[10,-40,14]],
  [[0,-9,0],[4.5,-24,2],[6,-32,3],[10,-36,4]],
  [[0,-8,-16],[5,-21,-13],[8,-30,-11],[10,-30,-11]],
  [[0,6,15],[6,-9,17],[10,-12,15]],
  [[0,9,-10],[6,-4,-12],[10,-7,-10]],
  [[0,16,0],[6,12,3],[10,12,3]],
  [[0,-49,0],[2.5,-49.5,1.6],[4.5,-50.8,2.2],[5.8,-50.1,1.2],
    [6.24,-50.3,1.1],[6.6,-50.65,.37],[6.94,-51.1,-1.18],[7.38,-51.4,-1.6],[10,-51.4,-1.6]]
]

// Cubic Hermite splines preserve the exact foot contact points even after seeking.
function path(keys,t){
  let i=0, distance=0
  while(i<keys.length-2 && t>keys[i+1][0]){
    const a=keys[i],b=keys[++i]
    distance+=Math.hypot(b[1]-a[1],b[2]-a[2])
  }
  const a=keys[i],b=keys[i+1],p=keys[i-1]||a,q=keys[i+2]||b
  const dt=b[0]-a[0],u=clamp((t-a[0])/dt)
  function axis(k){
    const m=(b[k]-p[k])*dt/(b[0]-p[0]),n=(q[k]-a[k])*dt/(q[0]-a[0])
    const h=b[k]-a[k],c=3*h-2*m-n,d=m+n-2*h
    return [a[k]+u*(m+u*(c+u*d)),(m+u*(2*c+3*u*d))/dt]
  }
  const [x,vx]=axis(1),[z,vz]=axis(2)
  return {x,z,yaw:Math.atan2(vx,vz),speed:Math.hypot(vx,vz),phase:distance+Math.hypot(x-a[1],z-a[2])}
}

const strikes=[[6,1.2,-31,21],[7,4.5,-36.1,3.5],[8,6.1,-54.65,-2.94]]
function runner(i,t){
  const p=path(routes[i],t)
  for(const [id,time,x,z] of strikes)if(i===id){
    const delta=t-time
    const aim=smooth(-.43,-.12,delta)*(1-smooth(.09,.56,delta))
    p.yaw=turn(p.yaw,Math.atan2(x-p.x,z-p.z),aim)
    p.kick= -smooth(-.32,-.15,delta)+2*smooth(-.15,0,delta)-smooth(0,.24,delta)
  }
  if(i<10)p.celebrate=smooth(6.89+(i%3)*.16,7.56+(i%3)*.16,t)
  if(i===21){
    p.yaw=Math.PI/2
    p.dive=smooth(6.17,6.88,t)
    p.lift=.72*Math.sin(Math.PI*clamp((t-6.21)/.82))
  }
  if(i===10)p.yaw=-Math.PI/2
  return p
}

function atBoot(i,t){
  const player=runner(i,t)
  const stride=.63+.42*Math.abs(Math.sin(t*6))*(1-Math.abs(player.kick||0))
  return [player.x+stride*Math.sin(player.yaw),.125,player.z+stride*Math.cos(player.yaw)]
}
function flight(a,b,t,duration,loft){
  return a.map((n,k)=>mix(n,b[k],t)+(k===1?4.905*duration**2*loft*t*(1-t):0))
}
export function ballAt(t){
  if(t<1.2)return atBoot(6,t)
  if(t<2.45)return flight(atBoot(6,1.2),atBoot(7,2.45),(t-1.2)/1.25,1.25,.038)
  if(t<4.5)return atBoot(7,t)
  if(t<5.45)return flight(atBoot(7,4.5),atBoot(8,5.45),(t-4.5)/.95,.95,.22)
  if(t<6.1)return atBoot(8,t)
  const net=[-54.65,1.43,-2.94],caught=[-55.13,1.25,-2.98]
  if(t<6.85)return flight(atBoot(8,6.1),net,(t-6.1)/.75,.75,1)
  if(t<6.95)return flight(net,caught,smooth(6.85,6.95,t),.1,0)
  const first=[-54,.11,-2.36],second=[-53.47,.11,-2]
  if(t<7.45)return flight(caught,first,(t-6.95)/.5,.5,1)
  if(t<7.83)return flight(first,second,(t-7.45)/.38,.38,1)
  return flight(second,[-53.1,.11,-1.8],1-(1-clamp((t-7.83)/1.04))**2,1,0)
}

export function createReplay(scene,updateNet){
  const pose=createFootballers(scene)
  const ball=new T.Mesh(new T.SphereGeometry(.112,20,14),new T.MeshBasicMaterial({color:0xffffff}))
  const patches=new T.InstancedMesh(new T.CircleGeometry(.04,5),new T.MeshBasicMaterial({color:0x1b2538}),12)
  const golden=(1+Math.sqrt(5))/2
  let n=0
  for(const a of [-1,1])for(const b of [-golden,golden])for(const axis of [[0,a,b],[b,0,a],[a,b,0]]){
    const dir=new T.Vector3(...axis).normalize()
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir)
    patches.setMatrixAt(n++,new T.Matrix4().makeRotationFromQuaternion(q).setPosition(dir.multiplyScalar(.1125)))
  }
  ball.add(patches)
  const shade=new T.Mesh(new T.CircleGeometry(.15,18),new T.MeshBasicMaterial({color:0x14221c,transparent:true,opacity:.66}))
  shade.rotation.x=-Math.PI/2
  scene.add(ball,shade)
  function frame(t){
    const [x,y,z]=ballAt(t)
    const players=routes.map((_,i)=>runner(i,t))
    for(const p of players.slice(11,21)){
      if(p.speed<2.5)p.yaw=turn(p.yaw,Math.atan2(x-p.x,z-p.z),1-p.speed/2.5)
    }
    pose(players,t)
    ball.position.set(x,y,z)
    ball.rotation.set(z*7,t*5,-x*7)
    shade.position.set(x+y*.28,.022,z+y*.17)
    shade.material.opacity=.7/(1+y)
    updateNet(t)
    // Lead the finish slightly so the goal and the diving keeper stay in frame.
    const lead=smooth(4.4,6.52,t),celebrate=smooth(7.1,8.4,t)
    const focus=ball.position.clone().lerp(new T.Vector3(-50,1,0),lead*.44)
    focus.y=1
    focus.lerp(new T.Vector3(players[8].x,1,players[8].z),celebrate*.86)
    return focus
  }
  return {frame,duration:replayDuration,ball}
}
