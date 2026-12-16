import * as T from 'three'
import { addField } from './field'
import { addArchitecture, texture } from './architecture'
import { addBowl } from './bowl'
import { addTowers } from './towers'
import { seatEye, xyz } from './venue'

const clamp = T.MathUtils.clamp
const lerp = T.MathUtils.lerp
const smooth = x => x*x*(3-2*x)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

function daylight(scene,football) {
  const sun = new T.DirectionalLight(0xfff5e5,2.1)
  sun.position.set(-80,140,-45)
  scene.add(sun,new T.HemisphereLight(0xffffff,0x9cacc2,1.65))
  const shadow = texture(512,512,ctx=>{
    const gradient=ctx.createRadialGradient(256,256,0,256,256,256)
    for(const [r,a] of [[0,.54],[.69,.52],[.746,.36],[.78,.22],[.84,.055],[.89,0],[1,0]]){
      gradient.addColorStop(r,'rgba(23,40,64,'+a+')')
    }
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,512,512)
  })
  const plane=new T.Mesh(new T.PlaneGeometry(football?314:386,football?270:364),new T.MeshBasicMaterial({transparent:true,map:shadow,depthWrite:false,opacity:football ? .62 : 1}))
  plane.rotation.x=-Math.PI/2
  plane.position.set(7,-1.2,football?-6:6)
  scene.add(plane)
  // Make a wraparound sky, including a thin layer of high clouds.
  const sky = texture(2048,512,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#1973c2')
    grad.addColorStop(.56,'#72b3e9')
    grad.addColorStop(.86,'#c4e1f8')
    grad.addColorStop(1,'#f0f2f4')
    ctx.fillStyle=grad
    ctx.fillRect(0,0,w,h)
    let seed=384
    const random=()=> (seed=seed*16807%2147483647)/2147483647
    for(let i=0;i<70;i++){
      const x=random()*w, y=180+random()*315
      for(let j=0;j<95;j++){
        const dx=(random()-.5)*160, dy=(random()-.5)*46*(1-Math.abs(dx/90))
        const r=7+random()*19
        const g=ctx.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r)
        g.addColorStop(0,'rgba(255,255,255,.12)')
        g.addColorStop(1,'rgba(255,255,255,0)')
        ctx.fillStyle=g
        ctx.fillRect(x+dx-r,y+dy-r,r*2,r*2)
      }
    }
  })
  sky.wrapT = T.ClampToEdgeWrapping
  sky.repeat.y=2
  sky.offset.y=-1
  const dome = new T.Mesh(new T.SphereGeometry(990,60,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,transparent:true,depthWrite:false}))
  dome.renderOrder = -5
  scene.add(dome)
  return dome
}

export function createViewer({addFootball, onReplay, addTrafford, findBay, canvas, pins, preview, onSelect, onView, onSeat, seatHint, money}) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(35,1,.075,2000)
  const dome=daylight(scene,!!addFootball)
  const manchester=!!addTrafford
  if(!addFootball)addField(scene,manchester)
  if(!manchester && !addFootball){
    addArchitecture(scene)
    addTowers(scene)
  }
  const bowl=addFootball?addFootball(scene):manchester?addTrafford(scene):addBowl(scene)
  const {replay}=bowl
  let playhead=0, playing=false, lastFrame, following=false
  let focus=replay?.frame(0)
  const ray = new T.Raycaster()
  const hint = document.createElement('div')
  hint.className='chair-hint'
  hint.hidden=true
  canvas.after(hint)
  let hoverFrame=0
  let w,h,raf,needPreview=true
  let selected, row, seat, pov=false, progress=0, start=0, target=0, previous=0
  let yaw, elevation, zoom, pan, tilt, lens
  const buttons = []
  const previewCtx = preview.getContext('2d')
  const resize = new ResizeObserver(() => { needPreview=true; invalidate() })
  resize.observe(canvas)
  function invalidate() {
    clearHover()
    if(!raf) raf=requestAnimationFrame(render)
  }
  function reset() {
    if(!pov) {
      yaw=addFootball ? .68 : manchester ? -.64 : -.44
      elevation=addFootball ? .79 : .675
      zoom=manchester?1.09:1
    }
    pan=0
    tilt=0
    lens=1
    following=false
    invalidate()
  }
  reset()
  function pinLayout(){
    pins.replaceChildren()
    buttons.length=0
    const featured = (addFootball
      ? ['STH127','W104','NW3431','N4406','N1404','NE3420','E235','E232']
      : manchester
      ? ['A2','A4','A7','B4','B12','C2','C9','D7','D4','E3','E6']
      : ['M3','N9','M14','N20','Q26','M31','N35','M51','M56']).map(findBay)
    for(const b of [selected,...featured]){
      if(buttons.some(([bay])=>Math.cos(b.angle-bay.angle)>.923))continue
      const el = document.createElement('button')
      el.type='button'
      el.className='pin'+(b===selected?' picked':'')
      el.textContent=b.price?money(b.price):b.id
      el.setAttribute('aria-label', b===selected?'View from section '+b.id:'Select section '+b.id+', '+el.textContent+' per ticket')
      el.title = b.id+' · '+b.stand
      el.addEventListener('click',()=> b===selected ? onView(true) : onSelect(b))
      const offset=manchester?b.depth*b.rows*.45:b.letter==='M'?8:2
      const pos = new T.Vector3(...(b.center||xyz(b.radius+offset,b.height+(manchester?b.rise*b.rows*.45+1:3),b.angle)))
      buttons.push([b,el,pos])
      pins.append(el)
    }
  }
  function positionPins(){
    const placed=[]
    for(const [,el,position] of buttons) {
      const p=position.clone().project(camera)
      const x=(.5+p.x/2)*w, y=(.5-p.y/2)*h
      const small = w<560
      const outside=x<30 || x>w-30 || y<36 || y>h+5
      const near=placed.some(([u,v])=>Math.abs(u-x)<(small?53:82) && Math.abs(v-y)<(small?38:58))
      el.hidden=outside||near
      if(el.hidden)continue
      placed.push([x,y])
      el.style.left=x+'px'
      el.style.top=y+'px'
    }
  }
  function seatCamera(aspect,isPreview){
    const eye = new T.Vector3(...seatEye(selected,row,seat))
    // Watching a replay turns the camera without moving the viewer out of their chair.
    const track=following && !isPreview ? (reduced.matches?1:smooth(clamp(playhead/.7,0,1))) : 0
    const delta=eye.clone()
    if(track)delta.addScaledVector(focus,-track)
    const dir = Math.atan2(delta.x,delta.z) + pan
    const pitch = Math.atan2(delta.y, Math.hypot(delta.x,delta.z)) + tilt
    const look = new T.Vector3(-Math.sin(dir)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(dir)*Math.cos(pitch))
    const wide=clamp(94/aspect,37,73)
    const action=T.MathUtils.radToDeg(2*Math.atan(Math.max(8,14/aspect)/delta.length()))
    const fov=lerp(wide,clamp(action,8,wide),track)/(isPreview?1:lens)
    return {eye,look,fov}
  }
  function pose(t,aspect,isPreview=false){
    const {eye,look,fov}=seatCamera(aspect,isPreview)
    const d=640/zoom
    const center = new T.Vector3(0,manchester?-9:addFootball?8:14,0)
    const pole=new T.Vector3(d*Math.cos(elevation)*Math.sin(yaw),d*Math.sin(elevation)+center.y,d*Math.cos(elevation)*Math.cos(yaw))
    const seatTarget=eye.clone().addScaledVector(look,90)
    const travel = smooth(clamp((t-.38)/.62,0,1))
    // Approach from inside the bowl to stay clear of the roof and hospitality decks.
    camera.position.copy(pole).lerp(new T.Vector3(eye.x*.44,69,eye.z*.44),smooth(clamp(t/.62,0,1))).lerp(eye,travel)
    camera.lookAt(center.lerp(seatTarget,smooth(t)))
    camera.aspect=aspect
    const opening=addFootball?Math.max(312/aspect,251):Math.max(331/aspect,291)
    const fullFov=T.MathUtils.radToDeg(2*Math.atan(opening/1280))
    camera.fov = lerp(fullFov,fov,t)
    camera.near = t<.76 ? 1 : .06
    camera.updateProjectionMatrix()
    dome.position.copy(camera.position)
    dome.visible=t>.48
    dome.material.opacity=clamp((t-.48)*4,0,1)
    bowl.details.visible=t>.63
    bowl.marker.visible=t===0
    bowl.setOverview?.(t<.83)
    if(replay){
      // Keep the ball legible even when watching from the opposite end.
      const metresPerPixel=2*camera.position.distanceTo(replay.ball.position)*Math.tan(camera.fov*Math.PI/360)/h
      replay.ball.scale.setScalar(clamp(metresPerPixel*17,1,2.3))
    }
    renderer.render(scene,camera)
  }
  function setTime(seconds){
    playhead=clamp(seconds,0,replay.duration)
    focus=replay.frame(playhead)
    const scored=replay.ball.position.x < -52.61
    bowl.showGoal(scored)
    if(playhead===replay.duration)playing=false
    if(!playing)needPreview=true
    onReplay(playhead,playing,replay.duration,scored)
  }
  function watchReplay(){
    if(!pov)onView(true)
    following=true
    pan=tilt=0
    lens=1
    lastFrame=undefined
    invalidate()
  }
  function playReplay(){
    watchReplay()
    playing=true
    setTime(playhead===replay.duration?0:playhead)
  }
  function pauseReplay(){
    playing=false
    setTime(playhead)
    invalidate()
  }
  function seekReplay(seconds){
    watchReplay()
    setTime(seconds)
  }
  function render(time){
    raf=0
    if(!selected)return
    w=canvas.clientWidth
    h=canvas.clientHeight
    if(!w||!h)return
    if(progress!==target){
      const t=clamp((time-start)/1050,0,1)
      progress=reduced.matches||t>=1 ? target : lerp(previous,target,smooth(t))
      if(progress!==target)invalidate()
    }
    if(playing && progress===1){
      const dt=lastFrame===undefined?0:(time-lastFrame)/1000
      lastFrame=time
      setTime(playhead+dt)
      if(playing)raf=requestAnimationFrame(render)
    }
    const dpr=Math.min(2,Math.max(1.5,window.devicePixelRatio))
    const width=Math.round(dpr*w),height=Math.round(dpr*h)
    if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
    if(needPreview){
      const pw=preview.clientWidth, ph=preview.clientHeight
      if(pw&&ph){
        const ratio=pw/ph
        const sw=Math.min(width,height*ratio),sh=sw/ratio
        renderer.setViewport(0,0,sw,sh)
        pose(1,ratio,true)
        preview.width=Math.round(pw*2)
        preview.height=Math.round(ph*2)
        previewCtx.drawImage(canvas,0,height-sh,sw,sh,0,0,preview.width,preview.height)
        renderer.setViewport(0,0,width,height)
        needPreview=false
      }
    }
    pose(progress,w/h)
    pins.hidden=progress>0
    if(!progress)positionPins()
  }

  function setView(next){
    if(next===pov)return
    if(!next && replay){
      if(playing)pauseReplay()
      following=false
    }
    pov=next
    target=next?1:0
    start=performance.now()
    previous=progress
    pan=tilt=0
    lens=1
    invalidate()
  }
  function choose(b,r,s){
    const changed=b!==selected
    if(!changed && r===row && s===seat)return
    selected=b
    row=r
    seat=s
    bowl.select(b)
    if(changed)pinLayout()
    pan=tilt=0
    needPreview=true
    invalidate()
  }
  function magnify(factor){
    if(pov)lens=clamp(lens*factor,.8,3)
    else zoom=clamp(zoom*factor,.76,2.33)
    invalidate()
  }
  function drag(dx,dy){
    if(pov){
      pan+=dx*.0028/lens
      tilt=clamp(tilt-dy*.0028/lens,-1.12,.88)
    }else{
      yaw-=dx*.007
      elevation=clamp(elevation+dy*.005,.26,1.52)
    }
    invalidate()
  }
  function pick(e){
    if(!w || progress!==target || document.body.classList.contains('locked'))return
    const box=canvas.getBoundingClientRect()
    ray.near=camera.near
    ray.setFromCamera(new T.Vector2(2*(e.clientX-box.left)/w-1,1-2*(e.clientY-box.top)/h),camera)
    if(pov)return bowl.chairAt(ray)
    const bay=bowl.hit(ray)
    if(bay)return {bay}
  }
  function clearHover(){
    cancelAnimationFrame(hoverFrame)
    hoverFrame=0
    hint.hidden=true
    canvas.style.cursor=''
  }
  function hover(e){
    if(hoverFrame || e.pointerType==='touch')return
    hoverFrame=requestAnimationFrame(()=>{
      hoverFrame=0
      const hit=pick(e)
      canvas.style.cursor=hit?'pointer':'grab'
      hint.hidden=!hit?.number
      if(hint.hidden)return
      hint.textContent=seatHint(hit)
      const rect=canvas.getBoundingClientRect()
      const half=hint.offsetWidth/2+6
      hint.style.left=clamp(e.clientX-rect.left,half,w-half)+'px'
      hint.style.top=Math.max(48,e.clientY-rect.top)+'px'
    })
  }
  const pointers=new Map()
  let moved=0
  canvas.onpointerleave=clearHover
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    clearHover()
    canvas.setPointerCapture(e.pointerId)
    moved=pointers.size?Infinity:0
    pointers.set(e.pointerId,e)
    canvas.style.cursor='grabbing'
  }
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId)
    if(!old){
      if(!pointers.size)hover(e)
      return
    }
    pointers.set(e.pointerId,e)
    const other=[...pointers.values()].find(v=>v!==e)
    if(other) {
      const distance=pt=>Math.hypot(other.clientX-pt.clientX,other.clientY-pt.clientY)
      magnify(Math.max(1,distance(e))/Math.max(1,distance(old)))
      moved=10
    }else{
      const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
      moved+=Math.abs(dx)+Math.abs(dy)
      if(moved>4)drag(dx,dy)
    }
  }
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId); moved=10;clearHover()}
  canvas.onpointerup=e=>{
    const last=pointers.get(e.pointerId)
    if(!last)return
    pointers.delete(e.pointerId)
    clearHover()
    if(pointers.size || moved+Math.hypot(e.clientX-last.clientX,e.clientY-last.clientY)>4)return
    const hit=pick(e)
    if(!hit)return
    if(hit.number)onSeat(hit)
    else if(hit.bay===selected)onView(true)
    else onSelect(hit.bay)
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY,-100,100)*.002))
  },{passive:false})
  canvas.onkeydown=e=>{
    const moves={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,24],ArrowDown:[0,-24]}
    if(moves[e.key] && pov && !document.body.classList.contains('locked'))return
    if(moves[e.key])drag(...moves[e.key])
    else if(e.key==='+'||e.key==='=')magnify(1.2)
    else if(e.key==='-')magnify(1/1.2)
    else if(e.key==='Home')reset()
    else return
    e.preventDefault()
  }
  return {choose, setView, reset, magnify, playReplay, pauseReplay, seekReplay,
    replayDuration:replay?.duration, refresh(){pinLayout(); needPreview=true;invalidate()}}
}
