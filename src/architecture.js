import * as T from 'three'
import {xyz, origin, step} from './venue.js'

// Batch thousands of curved facade, roof and grandstand panels into a handful of draws.
export class Panels {
  positions = []
  colors = []
  uv = []
  indices = []
  quad(points, from, to = from, u = 1, v = 1, offset = 0) {
    const base = this.positions.length / 3
    for (let i=0; i<4; i++) {
      this.positions.push(...points[i])
      const color = i < 2 ? from : to
      if (color.isColor) this.colors.push(color.r, color.g, color.b)
      else this.colors.push(...new T.Color(color).toArray())
    }
    this.uv.push(offset,0,offset+u,0,offset+u,v,offset,v)
    this.indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  band(a,b,r,y,R,Y,...args) {
    this.quad([xyz(r,y,a),xyz(r,y,b),xyz(R,Y,b),xyz(R,Y,a)],...args)
  }
  mesh(params = {}) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions,3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors,3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.indices)
    return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...params}))
  }
}
export function texture(w,h,paint) {
  // The geometry can also be built without a browser for sightline checks.
  if (typeof document === 'undefined') return null
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  paint(el.getContext('2d'), w, h)
  const map = new T.CanvasTexture(el)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

export class Beams {
  parts = []
  add(p,q,width,color) {
    const start = new T.Vector3(...p), end = new T.Vector3(...q)
    const v = end.clone().sub(start)
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())
    const scale = new T.Vector3(width,v.length() + width*.35,width)
    const mat = new T.Matrix4().compose(start.lerp(end,.5),rotation,scale)
    this.parts.push([mat,new T.Color(color)])
  }
  mesh() {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),this.parts.length)
    this.parts.forEach(([mat,c],i) => {
      mesh.setMatrixAt(i,mat)
      mesh.setColorAt(i,c)
    })
    return mesh
  }
}

export function shade(color,k) { return new T.Color(color).multiplyScalar(k) }
function facade(scene) {
  const panels = new Panels(), frame = new Beams(), glass = new Panels(), signs = new Panels()
  const glazing = texture(512,128,(ctx,w,h) => {
    const sky = ctx.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#101a27')
    sky.addColorStop(.35,'#375368')
    sky.addColorStop(.72,'#8397a1')
    sky.addColorStop(.74,'#334352')
    sky.addColorStop(1,'#131e29')
    ctx.fillStyle = sky
    ctx.fillRect(0,0,w,h)
    for (let i=0; i<8; i++) {
      ctx.fillStyle = 'rgba(10,30,48,' + (i * 19 % 7)/16 + ')'
      ctx.fillRect(i*64,0,64,h)
      ctx.fillStyle='#b8c4cd'
      ctx.fillRect(i*64,0,3,h)
      ctx.fillStyle='#202838'
      ctx.fillRect(i*64+3,0,4,h)
    }
    ctx.fillRect(0,72,w,4)
  })
  const sign = texture(1024,128,(ctx,w,h)=>{
    ctx.fillStyle='#192938'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#f4f6fc'
    ctx.font='bold 56px Arial'
    ctx.textAlign='center'
    ctx.fillText('MELBOURNE CRICKET GROUND',w/2,84)
  })
  for (let i=0; i<57; i++) {
    const a = origin + step*i, b = a+step
    const h = i<28 ? 42 : 47
    const light = .75 - .32*Math.cos(a) - .1*Math.sin(a)
    const wall = (r,y,Y,color,top=color) => panels.band(a,b,r,y,r,Y,shade(color,light),shade(top,light))
    // The upper tier extends over the inner wall, towards the outer glazing.
    wall(134,-1,27,0x1b202a,0x495362)
    panels.band(a,b,134,0,148,0,0x495566,0xcad1d6)
    for(const [y,dy] of [[0,8],[8,7],[15,6],[21,6],[27,7],[34,h-34]]) {
      const rad = y < 20 ? 139 : 141
      const l = shade(0xffffff,light)
      glass.band(a,b,rad,y,rad,y+dy,l,l,1)
      panels.band(a,b,rad,y+dy-.95,rad+2.3,y+dy-.95,0x586678,0xb5c0ca)
      wall(rad+2.3,y+dy-1.15,y+dy+.04,0xb9c4cd,0xf3f5f6)
      wall(rad+2.4,y+dy-1.3,y+dy-1.15,0x2b3441)
      if (y < 26) {
        wall(rad+2.12,y,y+1.1,0x748290,0x253748)
        wall(rad+2.13,y+1.1,y+1.32,0xd0d6db)
      }
    }
    for (let j=0; j<3; j++) {
      const t=a+step*j/3
      frame.add(xyz(141,0,t),xyz(145,h,t),j===0?1.05:.46,0xd5dbe0)
    }
    if (i%3===0) {
      frame.add(xyz(145,0,a),xyz(140,28,a),1.45,0xbecad2)
      frame.add(xyz(145,0,a),xyz(145,15,b),.66,0xc2ccd4)
    }
    if (i%14 === 6) {
      for(let k=-1;k<=1;k++){
        // Exterior signage uses reversed UVs on the outward face.
        signs.band(a+step*k,b+step*k,145.1,20,145.1,25,0xffffff,0xffffff,-1/3,1,1-(k+1)/3)
      }
    }
  }
  scene.add(panels.mesh(),glass.mesh({map:glazing}),frame.mesh(),signs.mesh({map:sign}))
}

function canopies(scene) {
  const skin = new Panels(), beams = new Beams(), metal = new Panels()
  const ribs = texture(512,256,(ctx,w,h)=>{
    ctx.fillStyle='#eff2f6'
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=8){
      ctx.fillStyle='#b6c1ce'
      ctx.fillRect(i,0,1,h)
      ctx.fillStyle='#ffffff'
      ctx.fillRect(i+1,0,2,h)
    }
    ctx.fillStyle='#8996a3'
    ctx.fillRect(0,0,4,h)
    ctx.fillRect(0,0,w,2)
    ctx.fillStyle='#ffffff'
    ctx.fillRect(4,0,8,h)
  })
  for (let i=0;i<57;i++){
    const south = i < 28
    const a = origin + step*i, b = a + step
    const h = south ? 42.7 : 47.9
    const e = south ? 116.8 : 112.5
    const lum = .94 - .065*Math.cos(a-.1)
    // The translucent leading panels on the northern roof hang below the white outer skin.
    const sections = south
      ? [[e,h+2.2],[122,h+1.95],[137,h+.45],[146,h]]
      : [[e,h+.8],[122,h+1.4],[124,h+2.35],[137,h+2],[146,h]]
    for (let j=1;j<sections.length;j++){
      const [r,y] = sections[j-1], [R,Y] = sections[j]
      const lead = j===1 && !south
      const color = lead ? 0xc7d6e1 : south ? 0xd5dfea : 0xffffff
      const base = shade(color,lum*(lead && i%2 ? .83 : 1))
      const edge = shade(color,lum*(lead ? .65 : .98))
      for(let k=0;k<2;k++){
        const start = a+k*step/2, end = start+step/2
        metal.band(start,end,r,y,R,Y,base,edge,.5,1,k/2)
        skin.band(start,end,r,y-.45,R,Y-.45,0x8094a4,0x384957)
      }
      skin.quad([xyz(r,y,a),xyz(R,Y,a),xyz(R,Y-.45,a),xyz(r,y-.45,a)],0x788a9a)
    }
    const lip = sections[0][1]
    skin.band(a,b,e,lip-1.15,e,lip,0x566674,0xffffff)
    skin.band(a,b,e-.03,lip-.64,e-.03,lip-.31,0x1d3144)
    skin.band(a,b,146,h-1.4,146,h,0x95a1b1,0xf6f8fa)
    const finish = south ? 0x335881 : 0xe9f0f8
    // Cantilever lattice cast in blue steel on the southern stand.
    const point = (f,upper) => {
      const y = h + (south ? 2.25 - 2.3*f : 2.4 - 1.8*f)
      return xyz(119+27*f, y+(upper? (south ? .25+5.5*f : -.7) : (south ? .12 : -1.1-3.1*f)), a)
    }
    beams.add(point(0,true),point(1,true),south?.39:.32,finish)
    beams.add(point(0,false),point(1,false),.34,finish)
    for(let j=0;j<8;j++){
      beams.add(point(j/8,j%2===0),point((j+1)/8,j%2!==0),.23,finish)
      beams.add(point(j/8,false),point(j/8,true),.17,finish)
    }
    if (south) {
      beams.add(point(1,true),xyz(143,29,a),.49,0x2f4e6d)
      beams.add(point(.97,true),xyz(145,h,b),.19,0x455c77)
      // Soft truss shadow falling across the corrugated metal.
      skin.quad([xyz(119,h+2.2,a+.003),xyz(145,h+.19,a+.006),
        xyz(145,h+.18,a+.027),xyz(119,h+2.2,a+.004)],0x91a2b5,0xa1b2c3)
    } else {
      beams.add(xyz(e,lip+.1,a),xyz(122,h+1.46,a),.26,0xf8fdff)
      beams.add(xyz(124,h+2.55,a),xyz(145.8,h+.25,a),.28,0xe6ecf2)
      beams.add(xyz(140,h+1.9,a),xyz(140,h+1.9,b),.3,0xc2cbd4)
    }
    for (let j=0;j<5;j++) {
      const t = a + step*j/5
      beams.add(xyz(e+.2,lip-1.3,t),xyz(144,h-.2,t),.24,0x6e8498)
      beams.add(xyz(e,lip-1.23,t),xyz(e,lip-1.23,t+step*.17),.27,0xe0e6ed)
    }
  }
  scene.add(skin.mesh(),metal.mesh({map:ribs}),beams.mesh())
}

export function addArchitecture(scene) {
  facade(scene)
  canopies(scene)
}
