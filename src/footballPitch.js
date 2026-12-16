import * as T from 'three'
import {texture,Panels} from './architecture.js'

const halfLength=52.5, halfWidth=34, width=117, depth=79
const goal=3.72, bar=2.5, netDepth=2.15

function grass(c,w,h) {
  const pixels=c.createImageData(w,h), data=pixels.data
  let seed=1878
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const columns=[]
  for(let i=0;i<w;i++){
    const x=(i/w-.5)*width
    const grain=3*Math.sin(1.06*x)+2*Math.sin(x*3.1)+6*(rand()-.5)
    const band=Math.floor((x+halfLength)/(105/18))
    columns.push({tone:grain+(band&1?11:-10),end:Math.abs(x)-halfLength})
  }
  for(let j=0,k=0;j<h;j++){
    const z=(j/h-.5)*depth
    const row=(Math.floor(z/5.65)&1?3:-3)+2*Math.sin(.54*z)+4*(rand()-.5)
    for(const {tone,end} of columns){
      const noise=(rand()-.5)*35
      const f=tone+row+noise
      const wear=Math.max(0,1-.088*(end+1.3)**2-.044*z*z)*(.68+noise*.014)
      const edge=Math.min(1,Math.max(0,end-.7,Math.abs(z)-35)*.33)
      data[k++]=68+f+wear*75-16*edge
      data[k++]=147+f*.97-wear*9-edge*26
      data[k++]=56+f*.63+wear*12-5*edge
      data[k++]=255
    }
  }
  c.putImageData(pixels,0,0)
  c.translate(w/2,h/2)
  c.scale(w/width,h/depth)
  c.strokeStyle=c.fillStyle='#f9fff1'
  c.lineWidth=.12
  function arc(x,z,r,start=0,end=2*Math.PI){
    c.beginPath()
    c.arc(x,z,r,start,end)
    if(r<.3)c.fill()
    else c.stroke()
  }
  c.strokeRect(-halfLength,-halfWidth,105,68)
  c.fillRect(-.06,-halfWidth,.12,68)
  arc(0,0,9.15)
  arc(0,0,.16)
  for(const side of [-1,1]){
    const x=side*halfLength, spot=x-side*11
    c.strokeRect(x,-20.16,-side*16.5,40.32)
    c.strokeRect(x,-9.16,-side*5.5,18.32)
    arc(spot,0,.14)
    const toward=side>0?Math.PI:0, a=Math.acos(5.5/9.15)
    arc(spot,0,9.15,toward-a,toward+a)
    for(const end of [-1,1]){
      const angle=Math.atan2(-end,-side)
      arc(x,end*halfWidth,1,angle-Math.PI/4,angle+Math.PI/4)
    }
  }
}

function goalFrames(scene) {
  const tubes=[], flags=new Panels()
  const rod=(p,q,r,color=0xffffff)=>{
    const a=new T.Vector3(...p), b=new T.Vector3(...q)
    const d=b.clone().sub(a), size=new T.Vector3(r,d.length(),r)
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
    tubes.push([new T.Matrix4().compose(a.lerp(b,.5),rotation,size),new T.Color(color)])
  }
  for(const side of [-1,1]){
    const x=side*halfLength, rear=x+side*netDepth
    rod([x,bar,-goal-.06],[x,bar,goal+.06],.06)
    rod([rear,.037,-goal],[rear,.037,goal],.037)
    rod([rear,bar,-goal],[rear,bar,goal],.019)
    for(const end of [-1,1]){
      const z=end*goal
      rod([x,0,z],[x,bar,z],.06)
      rod([x,.037,z],[rear,.037,z],.037)
      rod([x,bar,z],[rear,bar,z],.019)
      rod([rear,0,z],[rear,bar,z],.018)
      const support=rear+side*.9
      rod([support,0,z],[support,3.1,z],.036,0x34424a)
      rod([support,3.1,z],[rear,bar,z],.011,0xb5bdc4)
      const corner=end*halfWidth
      rod([x,0,corner],[x,1.67,corner],.029)
      for(let j=0;j<4;j++){
        const flag=(n,y)=>[x+n*.123,y-n*.026,corner+.08*Math.sin(n*1.6)]
        flags.quad([flag(j,1.29),flag(j+1,1.29),flag(j+1,1.64),flag(j,1.64)],
          j%2?0xd70e24:0xa80d28,0xff3341)
      }
    }
  }
  const frame=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),new T.MeshLambertMaterial(),tubes.length)
  tubes.forEach(([matrix,color],i)=>{frame.setMatrixAt(i,matrix);frame.setColorAt(i,color)})
  scene.add(frame,flags.mesh())
}

function nets(scene) {
  // A filtered alpha grid keeps the far goal light and the view through the near goal clear.
  const twine=texture(128,128,(c,w,h)=>{
    c.fillStyle='white'
    c.fillRect(0,0,6,h)
    c.fillRect(0,0,w,6)
  })
  const panels=new Panels()
  const cols=40, rows=14
  for(const side of [-1,1]){
    const x=halfLength*side, rear=x+side*netDepth
    panels.quad([[x,bar,-goal],[rear,bar,-goal],[rear,bar,goal],[x,bar,goal]],0xffffff,0xffffff,12,cols)
    for(const end of [-1,1]){
      const z=goal*end
      panels.quad([[x,0,z],[rear,0,z],[rear,bar,z],[x,bar,z]],0xffffff,0xffffff,12,rows)
    }
    if(side===1)panels.quad([[rear,0,-goal],[rear,0,goal],[rear,bar,goal],[rear,bar,-goal]],0xffffff,0xffffff,cols,rows)
  }
  const sides=panels.mesh({map:twine,transparent:true,opacity:.84,depthWrite:false})
  const back=new T.PlaneGeometry(goal*2,bar,cols,rows)
  back.rotateY(-Math.PI/2).translate(-halfLength-netDepth,bar/2,0)
  const uv=back.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*cols,uv.getY(i)*rows)
  const mat=new T.MeshBasicMaterial({map:twine,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false})
  scene.add(sides,new T.Mesh(back,mat))
  const points=back.attributes.position
  points.setUsage(T.DynamicDrawUsage)
  const restingX=-halfLength-netDepth
  const waves=[]
  for(let i=0;i<points.count;i++){
    const y=points.getY(i), z=points.getZ(i)
    const distance=Math.hypot(y-1.32,z+2.96)
    const edge=Math.max(0,Math.min(1,y*2,(bar-y)*2,(goal-Math.abs(z))*1.6))
    waves.push({distance,edge})
  }
  let atRest=true
  return function updateNet(time){
    const dt=time-6.85
    const still=dt<=0 || dt>1.45
    if(still&&atRest)return
    for(let i=0;i<points.count;i++){
      const {distance,edge}=waves[i]
      const t=Math.max(0,dt-distance*.025)
      // Initial stretch around the impact, then a rapidly damped travelling ripple.
      const stretch=.62*Math.sin(Math.min(Math.PI/2,t*17))*Math.exp(-distance*distance*1.45-13*Math.max(0,t-.1))
      const ripple=.17*Math.sin(distance*6-t*29)*Math.exp(-3*t-Math.abs(distance-5*t)*2)*Math.min(1,t*8)
      points.setX(i,still?restingX:restingX-edge*(stretch+ripple))
    }
    points.needsUpdate=true
    atRest=still
  }
}

export function addFootballPitch(scene) {
  const map=texture(3072,2048,grass)
  const turf=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map}))
  turf.rotation.x=-Math.PI/2
  scene.add(turf)
  goalFrames(scene)
  return nets(scene)
}
