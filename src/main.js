import '@fontsource-variable/inter/index.css'
import './style.css'
import {
  createIcons, Globe2, ChevronDown, CircleHelp, MapPin, CalendarDays, Rotate3d,
  Box, Eye, Minus, Plus, RotateCcw, Maximize, Minimize, Expand, Armchair, ChevronLeft, ChevronRight,
  Pencil, ArrowRight, Info, Check, X
} from 'lucide'
import { stands, inventory, groupAt, findBay, available, rowName, numbers } from './venue'

const $ = sel => document.querySelector(sel)
const $$ = sel => [...document.querySelectorAll(sel)]
const icons = {Globe2, ChevronDown, CircleHelp, MapPin, CalendarDays, Rotate3d,
  Box, Eye, Minus, Plus, RotateCcw, Maximize, Minimize, Expand, Armchair, ChevronLeft, ChevronRight, Pencil, ArrowRight, Info, Check, X}
createIcons({icons})
let selected = findBay('M14'), row=9, seats=[7,8], currency='AUD', stage=0, seatView=false, viewer, toast
let focusSeat=7
let inspecting=false
const rates = {AUD:1, GBP:.51, USD:.66, NZD:1.1}
const money = (n,decimals=0) => (currency==='GBP'?'£':'$') + (Math.round(n*rates[currency]*100)/100).toFixed(decimals)
const summary = () => 'Row '+rowName(row)+' · Seat'+(seats.length>1?'s ':' ')+seats.join(', ')

function note(message){
  $('#message').textContent=message
  $('#message').hidden=false
  clearTimeout(toast)
  toast=setTimeout(()=>$('#message').hidden=true,3500)
}
function populate(){
  $('#bay').replaceChildren()
  for(const stand of stands){
    const group=document.createElement('optgroup')
    group.label=stand
    const list=inventory.filter(b=>b.stand===stand).sort((a,b)=>a.letter.localeCompare(b.letter)||a.num-b.num)
    if(!list.length)continue
    for(const b of list) group.append(new Option(b.id+' · Level '+b.name+' · '+money(b.price),b.id))
    $('#bay').append(group)
  }
}
function drawRows(){
  const root=$('#chairs')
  const focused=document.activeElement?.dataset?.key
  root.replaceChildren()
  root.style.setProperty('--seats',selected.count)
  const first=Math.min(selected.rows-5,Math.max(0,row-2))
  for(let r=first;r<first+5;r++){
    const line=document.createElement('div')
    line.className='seatrow'+(row===r?' active':'')
    const letter=document.createElement('span')
    letter.textContent=rowName(r)
    line.append(letter)
    for(const n of numbers(selected.count)){
      const el=document.createElement('button')
      const busy=!available(selected,r,n)
      const chosen=row===r&&seats.includes(n)
      const key=rowName(r)+n
      el.dataset.key=key
      el.setAttribute('aria-pressed',chosen)
      el.disabled=busy
      el.className=busy?'taken':chosen?'chosen':''
      el.title='Row '+rowName(r)+', seat '+n+(busy?' (unavailable)':'')
      el.setAttribute('aria-label',el.title)
      el.textContent=n
      el.onclick=()=>jumpTo({bay:selected,row:r,number:n})
      line.append(el)
    }
    line.append(letter.cloneNode(true))
    root.append(line)
  }
  if(focused)root.querySelector('[data-key="'+focused+'"]')?.focus({preventScroll:true})
}
function labelFor({bay,row,number}){
  return bay.id+' · Row '+rowName(row)+' · Seat '+number
}
function groupFor({bay,row:r,number}){
  if(bay===selected && r===row && seats.includes(number))return seats
  return groupAt(bay,r,seats.length,number,true)
}
function seatHint(place){
  return labelFor(place)+(groupFor(place)?'':' · View only')
}
function jumpTo(place){
  if(stage)return
  const {bay,row:r,number}=place
  const group=groupFor(place)
  if(group){
    selected=bay
    row=r
    seats=group
    focusSeat=number
    update()
  }else if(viewer){
    // Leave the order and its thumbnail intact while exploring a view-only chair.
    inspecting=true
    $('#seat-caption span').textContent=labelFor(place)
    $('#prev-seat').hidden=$('#next-seat').hidden=true
    $('#return-seat').hidden=false
    viewer.choose(bay,r,number,true)
    note((available(bay,r,number)?'Your group won’t fit here.':'This seat is unavailable.')+' Preview only. Your tickets are unchanged.')
  }
  setView(true)
}
function showSeat(){
  if(inspecting)$('#message').hidden=true
  inspecting=false
  $('#return-seat').hidden=true
  if(!seats.includes(focusSeat))focusSeat=seats[0]
  $('#seat-caption span').textContent=labelFor({bay:selected,row,number:focusSeat})
  $('#prev-seat').hidden=$('#next-seat').hidden=seats.length<2
  $('.view-title span').textContent='View from seat '+focusSeat
  $('.preview').setAttribute('aria-label','View from '+$('#seat-caption span').textContent)
  viewer?.choose(selected,row,focusSeat)
}
function compareSeat(delta){
  focusSeat=seats[(seats.indexOf(focusSeat)+delta+seats.length)%seats.length]
  showSeat()
}
$('#prev-seat').onclick=()=>compareSeat(-1)
$('#next-seat').onclick=()=>compareSeat(1)
$('#return-seat').onclick=showSeat
function update() {
  $('#count').value=seats.length
  $('#less').disabled=seats.length===1
  $('#more').disabled=seats.length===6
  $('#bay').value=selected.id
  $('#bay-text').innerHTML='<strong>'+selected.id+'</strong> <em>·</em> '+selected.stand
  $('#row').replaceChildren(...numbers(selected.rows).map(n=>new Option(rowName(n-1),n-1)))
  $('#row').value=row
  $('#row-text').textContent=rowName(row)
  $('#which').textContent=summary()
  $('#unit').textContent=money(selected.price,currency==='AUD'?0:2)+' × '+seats.length
  for(const el of $$('.sum')) el.innerHTML='<small>'+currency+'</small> '+money(selected.price*seats.length,2)
  for(const el of $$('.receipt')) el.innerHTML='<h3>Australia vs New Zealand</h3><p>Boxing Day Test · Day 1<br>Sat, 26 Dec 2026 · 10:30 am<br>Melbourne Cricket Ground</p><hr><strong>'+selected.stand+' · '+selected.id+'</strong><p>'+summary()+'</p><div class="between"><span>'+seats.length+' ticket'+(seats.length===1?'':'s')+'</span><strong>'+currency+' '+money(selected.price*seats.length,2)+'</strong></div>'
  drawRows()
  showSeat()
}

function resizeGroup(count) {
  const center=(seats[0]+seats.at(-1))/2
  seats=groupAt(selected,row,count,center)
  update()
}
function changeBay(bay) {
  if(stage)return
  selected=bay
  row=Math.min(row,bay.rows-1)
  seats=groupAt(bay,row,seats.length,(bay.count+1)/2)
  focusSeat=seats[0]
  update()
}
function setView(yes) {
  if(!viewer){seatView=yes;return}
  if(!yes && inspecting)showSeat()
  seatView=yes
  document.body.classList.toggle('pov',yes)
  $('#overview').setAttribute('aria-pressed',!yes)
  $('#perspective').setAttribute('aria-pressed',yes)
  $('#seat-caption').hidden=!yes
  $('.touch-hint span').textContent=yes?(stage?'Drag to look around':'Drag to look · Click a seat to jump'):'Drag to rotate'
  viewer.setView(yes)
  if(yes&&innerWidth<940)window.scrollTo({top:0,behavior:'instant'})
}

function expand(){
  const full=document.body.classList.toggle('full')
  const label=full?'Exit expanded view':'Expand viewer'
  $('#expand').title=label
  $('#expand').setAttribute('aria-label',label)
  $('#expand').innerHTML='<i data-lucide="'+(full?'minimize':'maximize')+'"></i>'
  createIcons({icons})
}
function step(index) {
  if(inspecting)showSeat()
  stage=index
  if(seatView)$('.touch-hint span').textContent=stage?'Drag to look around':'Drag to look · Click a seat to jump'
  document.body.classList.toggle('locked',!!stage)
  $$('.step').forEach((el,i)=>el.hidden=stage!==i)
  $$('.steps li').forEach((li,i)=>{
    li.removeAttribute('aria-current')
    if(i===stage)li.setAttribute('aria-current','step')
    li.classList.toggle('complete',i<stage)
    li.firstChild.textContent=i<stage?'✓':i+1
  })
  const heading=$('.step:not([hidden]) h2')
  heading.tabIndex=-1
  heading.focus({preventScroll:true})
  if(innerWidth<940) $('aside').scrollIntoView({block:'start'})
  viewer?.refresh()
}

$('#less').onclick=()=>resizeGroup(seats.length-1)
$('#more').onclick=()=>resizeGroup(seats.length+1)
$('#bay').onchange=e=>changeBay(findBay(e.target.value))
$('#row').onchange=e=>{row=+e.target.value;resizeGroup(seats.length)}
$('#currency').onchange=e=>{
  currency=e.target.value
  $('#currency-label').textContent=currency
  populate()
  update()
  viewer?.refresh()
  if(currency!=='AUD')note('Sample conversion for this demo. Prices are originally in AUD.')
}
$('#help').onclick=()=>$('#instructions').showModal()
$('#close').onclick=()=>$('#instructions').close()
$('#instructions').onclick=e=>{if(e.target===$('#instructions') && !$('#instructions').matches(':hover'))$('#instructions').close()}
$('.preview').onclick=()=>{if(inspecting)showSeat();if(seatView)viewer?.reset();setView(true)}
$('#overview').onclick=()=>setView(false)
$('#perspective').onclick=()=>setView(true)
$('#zoom-in').onclick=()=>viewer?.magnify(1.2)
$('#zoom-out').onclick=()=>viewer?.magnify(1/1.2)
$('#reset').onclick=()=>viewer?.reset()
$('#expand').onclick=expand
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#instructions').open) {
    if(document.body.classList.contains('full'))expand()
    else if(seatView)setView(false)
  }
})
$('#checkout').onclick=()=>step(1)
$('.edit').onclick=()=>step(0)
$('#order').onsubmit=e=>{
  e.preventDefault()
  e.currentTarget.reset()
  step(2)
}
$('#again').onclick=()=>{
  step(0)
  setView(false)
  row=9
  seats=[7,8]
  changeBay(findBay('M14'))
  viewer?.reset()
  window.scrollTo({top:0})
}

populate()
update()
import('./viewer').then(({createViewer})=>{
  viewer=createViewer({canvas:$('#map'),pins:$('#pins'),preview:$('#preview'),onSelect:changeBay,onView:setView,onSeat:jumpTo,seatHint,money})
  update()
  if(seatView)setView(true)
  requestAnimationFrame(()=>$('#loading').hidden=true)
}).catch(error=>{
  console.error(error)
  $('#loading').textContent='3D view unavailable. Enable WebGL and reload to see the stadium.'
  for(const button of $$('.tools button, .preview'))button.disabled=true
})
