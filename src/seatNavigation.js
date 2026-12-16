import {moveSeat} from './venue.js'

// Swipes live on the navigation panel. The 3D canvas owns drag and pinch.
export function bindSeatNavigation({state,jumpTo,note}) {
  const panel=document.querySelector('#seat-caption')
  const skip=document.querySelector('#skip-taken')
  let availableOnly=false

  skip.onclick=()=>{
    availableOnly=!availableOnly
    skip.setAttribute('aria-checked',String(availableOnly))
    note(availableOnly?'Arrows and swipes skip seats that won’t fit your group.':'Arrows and swipes include every seat.')
  }

  function go(direction) {
    const {place,quantity,active}=state()
    if(!active)return
    const target=moveSeat(place,direction,quantity,availableOnly)
    if(target)jumpTo(target)
    else note('No other seat fits in that direction. Turn off Skip unavailable to explore.')
  }
  for(const button of panel.querySelectorAll('[data-direction]')){
    button.onclick=()=>go(button.dataset.direction)
  }

  const directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}
  window.addEventListener('keydown',event=>{
    const direction=directions[event.key]
    if(!direction || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)return
    if(!state().active || document.querySelector('dialog[open]'))return
    if(event.target.isContentEditable || event.target.closest?.('input, textarea, select'))return
    event.preventDefault()
    go(direction)
  })

  let start, swiped=false
  panel.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0 || !state().active)return
    swiped=false
    start={id:event.pointerId,x:event.clientX,y:event.clientY}
    // Capture on the original button so a tap still activates it.
    const target=event.target.closest('button') || panel
    target.setPointerCapture(event.pointerId)
  })
  panel.addEventListener('pointercancel',()=>{start=null})
  panel.addEventListener('pointerup',event=>{
    if(!start || start.id!==event.pointerId)return
    const x=event.clientX-start.x, y=event.clientY-start.y
    start=null
    if(Math.max(Math.abs(x),Math.abs(y))<24)return
    swiped=true
    go(Math.abs(x)>Math.abs(y) ? (x<0?'left':'right') : (y<0?'up':'down'))
  })
  panel.addEventListener('click',event=>{
    if(swiped && event.detail>0){
      event.preventDefault()
      event.stopPropagation()
      swiped=false
    }
  },true)
}
