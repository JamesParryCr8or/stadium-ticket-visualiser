import * as T from 'three'
import {texture} from './architecture.js'

const mix=T.MathUtils.lerp
const clamp=T.MathUtils.clamp
const numbers=[2,4,5,3,6,8,7,11,9,10,1]
const kits=[
  {shirt:0xea1026, shorts:0xfcfbff, socks:0x131622, trim:0xffffff},
  {shirt:0x13bbff, shorts:0x0c2242, socks:0x158add, trim:0xf6fbff},
  {shirt:0xffd51d, shorts:0xf5ad12, socks:0xffd51d, trim:0x2a3145},
  {shirt:0x40ff91, shorts:0x0bc772, socks:0x37f795, trim:0x143746}
]
const skin=[0x734533,0xd69c79,0x9d6745,0xf1bf98,0x4f3026,0xba7c55]
const hair=[0x2b1e17,0x151519,0x502d20,0x1c1514,0x352820,0x966a46]
const boots=[0xff5f25,0x121824,0xe7fa41,0xfafafa,0x142035]

// Ankle path (forward, up) at eighths of a running stride. The distance
// travelled drives the cycle so pausing and scrubbing reproduce the pose.
const stride=[[0,.09],[-.43,.14],[-.59,.42],[-.33,.58],[.07,.46],[.44,.35],[.56,.25],[.43,.14]]
function footPath(t,axis) {
  const n=Math.floor(t), u=t-n
  const a=stride[(n+7)%8][axis], b=stride[n%8][axis]
  const c=stride[(n+1)%8][axis], d=stride[(n+2)%8][axis]
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
}

function numberMesh(){
  const map=texture(1024,128,c=>{
    c.font='bold 108px Arial'
    c.textAlign='center'
    for(let j=0;j<11;j++){
      c.fillStyle=j===10?'#142035':'#fff'
      c.fillText(String(numbers[j]),(j+.5)*1024/11,103,84)
    }
  })
  const uv=[], indices=[]
  for(let i=0;i<22;i++){
    const u=(i%11)/11, v=u+1/11, k=i*4
    uv.push(u,0,v,0,v,1,u,1)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(22*12),3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.35}))
  mesh.frustumCulled=false
  return mesh
}

export function createFootballers(scene){
  const material=new T.MeshLambertMaterial()
  const shadow=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'rgba(6,22,26,.65)')
    g.addColorStop(.55,'rgba(6,22,26,.4)')
    g.addColorStop(1,'rgba(6,22,26,0)')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  // Batch corresponding parts of all 22 players, including the animated limbs.
  const batches=[]
  function batch(geometry,count,mat=material){
    const mesh=new T.InstancedMesh(geometry,mat,22*count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    batches.push(mesh)
    scene.add(mesh)
    return mesh
  }
  const limbs=batch(new T.CylinderGeometry(.83,1,1,8),24)
  const round=batch(new T.SphereGeometry(1,10,7),24)
  const profile=[[0,0],[.177,0],[.164,.19],[.218,.408],[.207,.478],[.102,.53],[0,.53]]
  const shirts=batch(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16).scale(1,1,.65),1)
  const shades=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),3,
    new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}))
  const backs=numberMesh()
  scene.add(backs)
  const labels=backs.geometry.attributes.position
  const up=new T.Vector3(0,1,0), dir=new T.Vector3(), centre=new T.Vector3(), scale=new T.Vector3()
  const q=new T.Quaternion(), m=new T.Matrix4(), body=new T.Matrix4(), roll=new T.Matrix4()
  const color=new T.Color()
  const points=Array.from({length:80},()=>new T.Vector3())
  let next=0, first=true
  const p=(x,y,z)=>points[next++].set(x,y,z)
  const between=(a,b,t)=>points[next++].lerpVectors(a,b,t)
  function add(mesh,paint){
    if(first)mesh.setColorAt(mesh.count,color.setHex(paint))
    mesh.setMatrixAt(mesh.count++,m.premultiply(body))
  }
  function segment(a,b,r,paint){
    dir.subVectors(b,a)
    scale.set(r,dir.length()+.025,r)
    q.setFromUnitVectors(up,dir.normalize())
    m.compose(centre.lerpVectors(a,b,.5),q,scale)
    add(limbs,paint)
  }
  function oval(pos,rx,ry,rz,paint,angle=0){
    m.makeRotationX(angle).scale(scale.set(rx,ry,rz)).setPosition(pos)
    add(round,paint)
  }
  function contact(x,z,w,l,yaw){
    m.makeRotationY(yaw).scale(scale.set(w,1,l)).setPosition(x,.014,z)
    shades.setMatrixAt(shades.count++,m)
  }

  return function posePlayers(poses,time=0){
    for(const mesh of batches)mesh.count=0
    for(let i=0;i<22;i++){
      next=0
      const {x,z,yaw=0,speed=0,phase=0,kick=0,dive=0,lift=0,celebrate=0}=poses[i]
      const keeper=i%11===10
      const kit=kits[(i>=11?1:0)+(keeper?2:0)]
      const tone=skin[(i*5+1)%skin.length]
      const height=keeper?1.045:.955+(i*7%11)*.008
      const reach=Math.abs(dive), strike=Math.abs(kick)
      const run=Math.min(1,speed/6)*(1-strike)*(1-reach)
      const stridePhase=((phase/3.85+i*.293)%1+1)%1
      const still=Math.sin(time*3.6+i*5)
      const hip=.94+still*.007-run*(.072+.038*Math.cos(stridePhase*Math.PI*4))-.09*strike
      const angle=dive*Math.PI/2
      const h=(hip*Math.cos(angle)+.273*Math.abs(Math.sin(angle)))*height+lift
      body.makeRotationY(yaw).multiply(roll.makeRotationZ(-angle)).scale(scale.setScalar(height)).setPosition(x,h,z)
      contact(x+h*.23,z+h*.13,.78,1.8+reach*.65,mix(1.06,yaw+Math.PI/2,reach))

      const lean=(.056+.24*run+.06*kick-.19*celebrate)*(1-reach)
      const cs=Math.cos(lean), sn=Math.sin(lean)
      const torso=(x,y,z)=>p(x,y*cs-z*sn,y*sn+z*cs)
      m.makeRotationX(lean)
      add(shirts,kit.shirt)
      for(let j=0;j<4;j++){
        const v=torso(j===0||j===3?.103:-.103,j<2?.165:.441,j<2?-.111:-.149).applyMatrix4(body)
        labels.setXYZ(i*4+j,v.x,v.y,v.z)
      }
      oval(p(0,-.018,0),.183,.116,.129,kit.shorts)
      oval(torso(0,.519,0),.102,.027,.09,kit.trim,lean)
      segment(torso(0,.505,0),torso(0,.616,0),.078,tone)
      oval(torso(0,.702,.025),.105,.143,.115,tone)
      oval(torso(0,.774,.008),.111,.091+(i%4)*.006,.119,hair[i%hair.length])
      oval(torso(0,.69,.128),.022,.026,.024,tone)

      for(let side=-1;side<=1;side+=2){
        const t=(stridePhase+(side>0?.5:0))%1
        const swinging=side<0
        const start=p(side*.096,0,0)
        const footX=mix(side*(.146-.028*run),swinging?-.043:.157,strike)
        const footZ=footPath(t*8,0)*run+.026*side*(1-run)*(1-reach)+
          strike*(swinging?(kick>0?.375:-.65):.046)
        const footY=.09+(footPath(t*8,1)-.09)*run+(swinging?strike*(kick>0?.084:.47):0)
        const ankle=p(footX,footY-hip,footZ)
        // Two-link knee solution with a forward bend, even on the planted leg.
        const length=Math.hypot(ankle.y,ankle.z)
        const reachLimit=Math.min(1,.884/length)
        ankle.y*=reachLimit
        ankle.z*=reachLimit
        const bend=Math.sqrt(Math.max(.0004,.445**2-(length*reachLimit*.5)**2))
        const knee=between(start,ankle,.5)
        knee.y+=footZ*bend/length
        knee.z+=-ankle.y*bend/(length*reachLimit)
        knee.x+=side*.018
        const hem=between(start,knee,.64)
        segment(start,hem,.115,kit.shorts)
        segment(hem,knee,.083,tone)
        oval(knee,.068,.075,.072,tone)
        const sock=between(knee,ankle,.16)
        segment(knee,sock,.062,tone)
        segment(sock,ankle,.069,kit.socks)
        segment(sock,between(knee,ankle,.21),.071,kit.trim)
        const bootAngle=(footY-.09)*1.15
        const shoe=p(ankle.x,ankle.y-.031,ankle.z+.056)
        oval(shoe,.064,.057,.143,boots[(i+2)%boots.length],bootAngle)
        oval(p(shoe.x,shoe.y-.036,shoe.z),.063,.019,.14,0x171820,bootAngle)
        centre.copy(ankle).applyMatrix4(body)
        contact(centre.x,centre.z,.34,.49,yaw)

        const swing=run*Math.sin(t*2*Math.PI)
        const pump=.13+run*.13+swing*.93
        const away=.24+.11*run+.54*strike+(keeper?.22:0)
        const shoulder=torso(side*.195,.442,0)
        const arm=mix(away,2.38+still*.14,celebrate)
        const upper=mix(arm,Math.PI+side*dive*.045,reach)
        const lower=mix(arm+.08,Math.PI+side*dive*.15,Math.max(reach,celebrate))
        function joint(from,length,out,fwd){
          return p(from.x+length*side*Math.sin(out),
            from.y-length*Math.cos(out)*Math.cos(fwd),
            from.z+length*Math.cos(out)*Math.sin(fwd))
        }
        const relaxed=(1-reach)*(1-celebrate)
        const elbow=joint(shoulder,.30,upper,(pump-.44)*relaxed)
        const hand=joint(elbow,.32,lower,(pump+.29+.75*run)*relaxed)
        const cuff=between(shoulder,elbow,.67)
        oval(shoulder,.086,.086,.088,kit.shirt)
        segment(shoulder,cuff,.087,kit.shirt)
        segment(cuff,between(shoulder,elbow,.73),.074,kit.trim)
        segment(between(shoulder,elbow,.73),elbow,.056,keeper?kit.shirt:tone)
        segment(elbow,hand,.055,keeper?kit.shirt:tone)
        const size=keeper?.087:.054
        oval(hand,size,size*1.27,size,keeper?0xf5f6fa:tone)
      }
    }
    labels.needsUpdate=true
    for(const mesh of batches)mesh.instanceMatrix.needsUpdate=true
    first=false
  }
}
