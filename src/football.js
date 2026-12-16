import {FrontSide} from 'three'
import {Panels, Beams, texture} from './architecture.js'
import {attachSeating} from './bowl.js'
import {footballBays} from './footballVenue.js'
import {addFootballRoof} from './footballRoof.js'
import {addFootballPitch} from './footballPitch.js'
import {createReplay} from './goalReplay.js'

// A shared atlas gives the stands continuous rows of red and white seats.
function standMap(bands){
  const lettering={N1:'UNITED',N2:'MANCHESTER',W2:'STRETFORD',W1:'END',E1:'MUFC',S2:'OLD TRAFFORD'}
  return texture(2048,bands.length*128,(c,w)=>{
    for(const [i,band] of bands.entries()){
      const y=i*128
      const g=c.createLinearGradient(0,y,0,y+128)
      g.addColorStop(0,'#e51932')
      g.addColorStop(.82,'#c30a23')
      g.addColorStop(1,'#9c0c23')
      c.fillStyle=g
      c.fillRect(0,y,w,128)
      const title=lettering[band.key]
      if(title){
        c.save()
        c.translate(w/2,y+100)
        c.font='900 104px Arial'
        c.scale(w*(title.length>=7?.96:.62)/c.measureText(title).width,1)
        c.textAlign='center'
        c.fillStyle='#fff9f4'
        c.fillText(title,0,0)
        c.restore()
      }
      const r=128/band.rows
      const cell=w/(band.blocks.length*18)
      for(let row=0;row<band.rows;row++){
        const top=y+row*r
        c.fillStyle='#27031b9c'
        c.fillRect(0,top,w,r*.29)
        c.fillStyle='#ffffff59'
        c.fillRect(0,top+r*.31,w,r*.145)
        for(let x=0;x<w;x+=cell){
          c.fillStyle='#250c19a3'
          c.fillRect(x,top,cell*.13,r)
          c.fillStyle='rgba(24,5,19,'+(.08+.08*Math.sin(row*3+x*14))+')'
          c.fillRect(x,top,cell,r)
        }
      }
    }
  })
}

function messageStrip(goal=false){
  return texture(4096,128,(c,w,h)=>{
    const titles=goal?['GOAL!','UNITED  1 – 0  CITY','GOAL!','MANCHESTER UNITED']
      :['MANCHESTER UNITED','THEATRE OF DREAMS','OLD TRAFFORD','MANCHESTER']
    c.textAlign='center'
    titles.forEach((title,i)=>{
      c.fillStyle=i%2?(goal?'#ad001f':'#161622'):(goal?'#ffdf78':'#c70b27')
      c.fillRect(i*1024,0,1024,h)
      c.fillStyle=goal && i%2===0?'#a50226':'#ffffff'
      c.font='bold 82px Arial'
      c.fillText(title,i*1024+512,94,910)
    })
  })
}

export function addStands(scene){
  const tiers=new Panels(), walls=new Panels(), glass=new Panels(), signs=new Panels(), rails=new Beams()
  const ids=[], bands=[]
  for(const bay of footballBays){
    const key=bay.side+bay.name
    let band=bands.find(s=>s.key===key)
    if(!band){band={key,rows:bay.rows,blocks:[]};bands.push(band)}
    band.blocks.push(bay)
  }
  for(const [index,band] of bands.entries())for(const [i,b] of band.blocks.entries()){
    const {rows,point:p,corner,span,name}=b
    const n=band.blocks.length
    const slices=corner?Math.ceil(span/.1):2
    const top=name==='3'||name==='4'
    for(let j=0;j<slices;j++){
      const u=j/slices,v=(j+1)/slices
      const a=.06+u*.88,d=.06+v*.88
      const face=(r,h,R,H)=>[p(r,u,h),p(r,v,h),p(R,v,H),p(R,u,H)]
      tiers.quad([p(0,a,.52),p(0,d,.52),p(rows,d,.54),p(rows,a,.54)],
        top?0xdbc4cf:0xfff5f1,top?0x9a8b9d:0xc5b6bb,1/(n*slices),.99/bands.length,(i+u)/n)
      for(let k=tiers.uv.length-7;k<tiers.uv.length;k+=2)tiers.uv[k]+=(bands.length-1-index+.005)/bands.length
      ids.push(b)
      walls.quad(face(0,0,rows,0),0x818892,0x454757)
      walls.quad(face(0,-.58,0,.52),0x505261,0xabb3b6)
      if(name==='1'){
        walls.quad(face(-3,-.15,0,.12),0x323543,0x98999d)
        walls.quad(face(-3,.55,-3,1.44),0x2b3039,0x151624)
        signs.quad(face(-3.04,.56,-3.04,1.44),0xeeeeff,0xffffff,.25/slices,1,(i+u)*.25)
      } else if(name==='2'){
        walls.quad(face(-1.35,.16,0,.08),0xc3c5ca,0x686c7a)
      } else {
        walls.quad(face(-.38,-1.68,rows,-.9),0x666975,0x222634)
        walls.quad(face(-.38,-1.68,-.38,.58),0x242938,0xe4e4e5)
        signs.quad(face(-.42,-1.23,-.42,.07),0xf4eefd,0xfbfbff,.25/slices,1,(i+u)*.25)
        rails.add(p(-.31,u,.44),p(-.31,u,1.04),.05,0xa8a8b2)
        rails.add(p(-.31,u,1.04),p(-.31,v,1.04),.06,0xf7f8ff)
      }
      if(name!=='1'){
        walls.quad(face(rows,-.36,rows,3.04),0x262631,0x121724)
        glass.quad(face(rows-.04,.46,rows-.04,2.83),0x212b3b,(j+i)%2?0x6d8090:0x495867)
        rails.add(p(rows-.07,u,.25),p(rows-.07,u,2.87),.14,0xa8acaf)
        rails.add(p(rows,u,2.91),p(rows,v,2.91),.21,0xe3e6ec)
      }
    }
    for(const [u,v] of [[0,.06],[.94,1]]){
      for(let j=0;j<rows;j++){
        walls.quad([p(j,u,.29),p(j,v,.29),p(j+1,v,.29-b.rise),p(j+1,u,.29-b.rise)],0xbbbcc0,0x787d87)
        walls.quad([p(j,u,.29-b.rise),p(j,v,.29-b.rise),p(j,v,.29),p(j,u,.29)],0x464958,0x8c8c92)
      }
    }
    // Red-framed access tunnels sit between blocks, outside the seat footprint.
    if(!corner && i%2===0){
      const r=rows-4
      walls.quad([p(r,-.06,0),p(r,.06,0),p(r,.06,1.53),p(r,-.06,1.53)],0x0f121c,0x313243)
      rails.add(p(r,-.068,1.58),p(r,.068,1.58),.15,0xcd1b2c)
      for(const u of [-.064,.064])rails.add(p(r,u,0),p(r,u,1.53),.12,0xc92d31)
    }
  }
  const normal=messageStrip(),goal=messageStrip(true)
  const leds=signs.mesh({map:normal,side:FrontSide})
  scene.add(walls.mesh(),glass.mesh(),rails.mesh(),leds)
  const seating=attachSeating(scene,tiers.mesh({map:standMap(bands)}),ids,footballBays)
  return {...seating,showGoal(scored){leds.material.map=scored?goal:normal}}
}

export function addFootball(scene){
  const bowl=addStands(scene)
  const roof=addFootballRoof(scene)
  const updateNet=addFootballPitch(scene)
  const replay=createReplay(scene,updateNet)
  return {...bowl,...roof,replay}
}
