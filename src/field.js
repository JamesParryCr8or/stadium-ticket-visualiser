import * as T from 'three'
import {texture,Beams} from './architecture'

// All lengths in metres. The square and the centre wicket run north to south.
const fielders = [[.45,-9.1],[2,10],[.2,15.6],[0,-15],[-3.5,-15],[-5.3,-14.2],[-7,-13.6],[22,-13],[-32,7],[42,18],[-27,-22],[14,27],[0,21],[24,-10],[-49,23]]

function turf(c,w,h,manchester) {
  const pixels=c.createImageData(w,h)
  let seed=30124
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0, k=0;i<h;i++) {
    const z=(i/h-.5)*150
    for(let j=0;j<w;j++,k+=4){
      const x=(j/w-.5)*172
      const d=Math.hypot((x-26)/98,(z-14)/88)
      const shade=manchester?0:Math.min(1,Math.max(0,(d-.985)*60))
      const noise=24*(random()-.5)+Math.sin(z*4)*1.8+Math.cos(x*1.4)*1.5
      const stripe=manchester
        ? (Math.floor((x+2.7)/5.4)&1)*19+(Math.floor((z+3.8)/7.6)&1)*5
        : (Math.floor((x+3.45)/6.9)&1)*14+(Math.floor((z+4.9)/9.8)&1)*8
      const tone= stripe+noise+3*Math.cos(x*.54+z*.64)
      let r=84+tone, g=150+tone, b=55+tone*.8
      if(manchester){r-=13;g-=6;b+=5}
      if(Math.abs(x)<11.5 && Math.abs(z)<12.5){
        const wear = Math.abs(x)<1.55 ? 1 : .18+.25*Math.abs(Math.cos(Math.floor(x/3.1+.5)*5))
        r+=wear*(120+noise)
        g+=wear*(28+noise)
        b+=wear*(63+noise)
      }
      pixels.data[k]=r*(1-.53*shade)
      pixels.data[k+1]=g*(1-.43*shade)
      pixels.data[k+2]=b*(1-.16*shade)
      pixels.data[k+3]=255
    }
  }
  c.putImageData(pixels,0,0)
  c.translate(w/2,h/2)
  c.scale(w/172,h/150)
  c.strokeStyle='#f8ffe7'
  c.lineWidth=.26
  c.beginPath()
  c.ellipse(0,0,80,69,0,0,Math.PI*2)
  c.stroke()
  for(const sign of [-1,1]){
    c.fillStyle='#fffde9'
    c.fillRect(-2.25,sign*8.84,4.5,.095)
    c.fillRect(-1.32,sign*10.06,2.64,.085)
    for(const side of [-1,1])c.fillRect(side*1.32,sign*8.84,.075,sign*2.85)
  }
  for(const [x,z] of fielders){
    c.fillStyle='rgba(19,31,40,.38)'
    c.beginPath()
    c.ellipse(x+.48,z+.21,.82,.23,.48,0,Math.PI*2)
    c.fill()
  }
}

export function addField(scene,manchester=false){
  const map=texture(2048,2048,(c,w,h)=>turf(c,w,h,manchester))
  const pitch=new T.Mesh(new T.CircleGeometry(1,256),new T.MeshBasicMaterial({map}))
  pitch.rotation.x=-Math.PI/2
  pitch.scale.set(86.4,75.4,1)
  scene.add(pitch)
  const kit=new Beams()
  for(const z of [-10.06,10.06]){
    for(const x of [-.11,0,.11])kit.add([x,0,z],[x,.72,z],.045,0xeac88f)
    kit.add([-.14,.73,z],[.14,.73,z],.028,0xfbd19c)
  }
  const heads=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshLambertMaterial(),fielders.length*3)
  fielders.forEach(([x,z],i)=>{
    const a=Math.atan2(-x,-z)
    const bat=i<2, umpire=i===12||i===13
    const white=0xfffdf2, cap=bat?(manchester?0x163675:0x073523):umpire?0xe9e5d6:0x23292c
    const pants=umpire?0x1b1b24:white
    const pose=i===3?.29:i>3&&i<7?.16:0
    const p=(u,v,d=0)=>[x+Math.cos(a)*u+Math.sin(a)*d,v,z+Math.cos(a)*d-Math.sin(a)*u]
    for(const s of [-1,1]){
      kit.add(p(s*.16,.07,.13),p(s*.16,.07,-.04),.12,white)
      kit.add(p(s*.16,.13),p(s*.14,.51,pose),.145,pants)
      kit.add(p(s*.14,.51,pose),p(s*.093,.94-pose),.18,pants)
      kit.add(p(s*.17,1.39-pose,pose),p(s*.23,1.1-pose,.08+pose),.128,white)
      kit.add(p(s*.23,1.1-pose,.08+pose),p(s*.12,.88-pose,.17+pose),.105,0xc1956e)
    }
    kit.add(p(0,.93-pose),p(0,1.36-pose,pose),.37,white)
    if(bat)kit.add(p(.11,.96,.15),p(.44,.035,.16),.104,0xeac692)
    const orb=(k,y,rx,ry,color)=>{
      heads.setMatrixAt(i*3+k,new T.Matrix4().makeScale(rx,ry,rx).setPosition(...p(0,y-pose,pose+.035)))
      heads.setColorAt(i*3+k,new T.Color(color))
    }
    orb(0,1.63,.118,.15,0xae795c)
    orb(1,1.71,.135,.092,cap)
    orb(2,1.69,umpire?.235:.16,.023,cap)
  })
  scene.add(heads,kit.mesh())
}
