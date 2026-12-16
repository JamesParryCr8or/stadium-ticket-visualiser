import '@fontsource-variable/inter/index.css'
import './style.css'
import {
  createIcons, Globe2, ChevronDown, CircleHelp, MapPin, CalendarDays, Rotate3d,
  Box, Eye, Minus, Plus, RotateCcw, Maximize, Minimize, Expand, Armchair, ChevronLeft, ChevronRight, ChevronUp, Undo2, Move,
  Pencil, ArrowRight, Info, Check, X, Play, Pause
} from 'lucide'
import {bindSeatNavigation} from './seatNavigation.js'
import { stands as melbourneStands, bays as melbourneBays, groupAt, available, rowName, numbers } from './venue'
import { manchesterStands, manchesterBays } from './manchester.js'
import { footballStands, footballBays } from './footballVenue.js'

const $ = sel => document.querySelector(sel)
const $$ = sel => [...document.querySelectorAll(sel)]
const icons = {Globe2, ChevronDown, CircleHelp, MapPin, CalendarDays, Rotate3d,
  Box, Eye, Minus, Plus, RotateCcw, Maximize, Minimize, Expand, Armchair, ChevronLeft, ChevronRight, ChevronUp, Undo2, Move, Pencil, ArrowRight, Info, Check, X, Play, Pause}
createIcons({icons})
const requested = new URLSearchParams(location.search).get('venue')
const venue = ['manchester','old-trafford'].includes(requested) ? requested : 'melbourne'
const football = venue==='old-trafford'
const match = football ? {
  city:'Manchester', ground:'Old Trafford', currency:'GBP',
  home:'Man United', away:'Man City', series:'Manchester derby',
  stands:footballStands, bays:footballBays, section:'STH122', anchor:8, row:14
} : venue==='manchester' ? {
  city:'Manchester', ground:'Emirates Old Trafford', currency:'GBP',
  home:'England', away:'India', series:'Rothesay Test', date:'Wed, 23 Jul 2025', start:'11:00 am',
  stands:manchesterStands, bays:manchesterBays, section:'C3', anchor:8, row:9
} : {
  city:'Melbourne', ground:'Melbourne Cricket Ground', currency:'AUD',
  home:'Australia', away:'New Zealand', series:'Boxing Day Test', date:'Sat, 26 Dec 2026', start:'10:30 am',
  stands:melbourneStands, bays:melbourneBays, section:'M14', anchor:7.5, row:9
}
const {stands,bays} = match
const findBay = id => bays.find(b => b.id===id)
const teams = match.home+' vs '+match.away
const ground = venue==='melbourne' ? match.ground : match.ground+', '+match.city
const fixtureType = football ? 'Match simulation' : 'Day 1'
document.body.classList.toggle('football',football)
document.documentElement.lang=venue==='melbourne'?'en-AU':'en-GB'
document.title='Seatwise · '+teams+' at '+(venue==='melbourne'?'the MCG':match.ground)
$('#venue').value=venue
$('#venue-label').textContent=football?match.ground:match.city
$('#'+venue+'-info').hidden=false
$('#series').textContent=match.series
$('#fixture-type').textContent=fixtureType
$('h1').innerHTML=match.home+' <span>vs</span> '+match.away
$('#ground').textContent=ground
$('#schedule').hidden=football
if(!football){
  $('#date').textContent=match.date
  $('#start').textContent=match.start
}
$('#map').setAttribute('aria-label','3D '+ground+'. Drag to look around. Arrow keys rotate the stadium or move between seats in seat view. Use plus and minus to zoom.')
$('#currency').value=match.currency
$('#currency-label').textContent=match.currency

let selected = findBay(match.section), row=match.row, currency=match.currency, stage=0, seatView=false, viewer, toast
let quantity=2
let seats=groupAt(selected,row,quantity,match.anchor)
let focusSeat=seats[0]
let lastChoice
const currentPlace=()=>({bay:selected,row,number:focusSeat})
const rates = {AUD:1, GBP:.51, USD:.66, NZD:1.1}
const money = (price,decimals=0,count=1) => {
  const unit = Math.round(price * rates[currency] / rates[match.currency] * 100)
  return (currency==='GBP'?'£':'$') + (unit*count/100).toFixed(decimals)
}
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
    const list=bays.filter(b=>b.stand===stand).sort((a,b)=>a.letter.localeCompare(b.letter)||a.num-b.num)
    if(!list.length)continue
    for(const b of list) group.append(new Option(b.id+' · Level '+b.name+' · '+(b.price?money(b.price):'Preview only'),b.id))
    $('#bay').append(group)
  }
}
function drawRows(){
  const root=$('#chairs')
  const focused=root.contains(document.activeElement)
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
      const chosen=row===r&&seats?.includes(n)
      const current=row===r&&focusSeat===n
      const key=rowName(r)+n
      el.dataset.key=key
      el.setAttribute('aria-pressed',chosen)
      el.className=busy?'taken':chosen?'chosen':''
      if(current)el.setAttribute('aria-current','true')
      el.title='Row '+rowName(r)+', seat '+n+(busy?' (unavailable, preview only)':'')
      el.setAttribute('aria-label',el.title)
      el.textContent=n
      el.onclick=()=>jumpTo({bay:selected,row:r,number:n})
      line.append(el)
    }
    line.append(letter.cloneNode(true))
    root.append(line)
  }
  if(focused)root.querySelector('[aria-current]')?.focus({preventScroll:true})
}
function labelFor({bay,row,number}){
  return bay.id+' · Row '+rowName(row)+' · Seat '+number
}
function groupFor({bay,row:r,number}){
  if(bay===selected && row===r && seats?.length===quantity && seats.includes(number))return seats
  return groupAt(bay,r,quantity,number,true)
}
function statusFor({bay,row,number},group){
  if(!bay.price)return 'Preview only'
  if(!available(bay,row,number))return 'Sold'
  return group?'Available':'Group won’t fit'
}
function seatHint(place){
  return labelFor(place)+' · '+statusFor(place,groupFor(place))
}
function jumpTo(place){
  if(stage)return
  seats=groupFor(place)
  selected=place.bay
  row=place.row
  focusSeat=place.number
  update()
  setView(true)
}
bindSeatNavigation({
  state:()=>({place:currentPlace(),quantity,active:seatView&&!stage}),
  jumpTo,note
})
$('#return-seat').onclick=()=>{
  if(!lastChoice||stage)return
  selected=lastChoice.bay
  row=lastChoice.row
  focusSeat=lastChoice.number
  seats=lastChoice.seats
  quantity=seats.length
  update()
}
function update() {
  const place=currentPlace()
  const status=statusFor(place,seats)
  if(seats)lastChoice={...place,seats}
  $('#seat-label').textContent=labelFor(place)
  $('#seat-status').textContent=status
  $('#seat-caption').classList.toggle('unavailable',!seats)
  $('#return-seat').hidden=!!seats||!lastChoice
  $('.view-title span').textContent='View from seat '+focusSeat
  $('.preview').setAttribute('aria-label','View from '+labelFor(place)+', '+status)
  $('#count').value=quantity
  $('#less').disabled=quantity===1
  $('#more').disabled=quantity===6
  $('#bay').value=selected.id
  const stand=football?selected.stand.replace(/^Sir /,'').replace(/ Stand$/,''):selected.stand
  $('#bay-text').innerHTML='<strong>'+selected.id+'</strong> <em>·</em> '+stand
  $('#bay').title=selected.id+' · '+selected.stand
  if($('#row').options.length!==selected.rows){
    $('#row').replaceChildren(...numbers(selected.rows).map(n=>new Option(rowName(n-1),n-1)))
  }
  $('#row').value=row
  $('#row-text').textContent=rowName(row)
  $('#checkout').disabled=!seats
  $('#checkout span').textContent=seats?'Continue to checkout':
    available(selected,row,focusSeat)?'No room for '+quantity+' together':'Seat unavailable'
  $('#checkout svg').style.display=seats?'':'none'
  $('#which').textContent=seats?summary():'Row '+rowName(row)+' · Seat '+focusSeat
  $('#unit').textContent=seats?money(selected.price,currency===match.currency?0:2)+' × '+quantity:status
  const total=seats?money(selected.price,2,quantity):'—'
  for(const el of $$('.sum'))el.innerHTML=seats?'<small>'+currency+'</small> '+total:'—'
  if(seats){
    const schedule=football?'':match.date+' · '+match.start+'<br>'
    for(const el of $$('.receipt')) el.innerHTML=`<h3>${teams}</h3>
      <p>${match.series} · ${fixtureType}<br>${schedule}${ground}</p>
      <hr><strong>${selected.stand} · ${selected.id}</strong><p>${summary()}</p>
      <div class="between"><span>${quantity} ticket${quantity===1?'':'s'}</span><strong>${currency} ${total}</strong></div>`
  }
  drawRows()
  viewer?.choose(selected,row,focusSeat)
}

function resizeGroup(count) {
  quantity=count
  seats=groupFor(currentPlace())
  update()
}
function changeBay(bay) {
  if(stage)return
  selected=bay
  row=Math.min(row,bay.rows-1)
  seats=groupAt(bay,row,quantity,(bay.count+1)/2)
  focusSeat=seats?.[0]??Math.ceil(bay.count/2)
  update()
}
function setView(yes) {
  if(!viewer){seatView=yes;return}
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
  if(index && !seats)return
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

$('#less').onclick=()=>resizeGroup(quantity-1)
$('#more').onclick=()=>resizeGroup(quantity+1)
$('#bay').onchange=e=>changeBay(findBay(e.target.value))
$('#row').onchange=e=>{
  row=+e.target.value
  seats=groupAt(selected,row,quantity,focusSeat,seatView)
  if(seats&&!seats.includes(focusSeat))focusSeat=seats[0]
  update()
}
$('#venue').onchange=e=>{
  const url=new URL(location.href)
  url.searchParams.set('venue',e.target.value)
  e.target.value=venue
  location.assign(url)
}
$('#currency').onchange=e=>{
  currency=e.target.value
  $('#currency-label').textContent=currency
  populate()
  update()
  viewer?.refresh()
  if(currency!==match.currency)note('Sample conversion for this demo. Prices are originally in '+match.currency+'.')
}
$('#help').onclick=()=>$('#instructions').showModal()
$('#close').onclick=()=>$('#instructions').close()
$('#instructions').onclick=e=>{if(e.target===$('#instructions') && !$('#instructions').matches(':hover'))$('#instructions').close()}
$('.preview').onclick=()=>{if(seatView)viewer?.reset();setView(true)}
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
  row=match.row
  quantity=2
  selected=findBay(match.section)
  seats=groupAt(selected,row,quantity,match.anchor)
  focusSeat=seats[0]
  update()
  viewer?.reset()
  window.scrollTo({top:0})
}

const replayToggle=$('#replay-toggle')
const seek=$('#replay-seek')
const timer=$('#replay-time')
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function onReplay(time,playing,duration,scored=false){
  const title=scored?'United 1–0':'Goal replay'
  if($('.replay-title').textContent!==title)$('.replay-title').textContent=title
  const state=playing?'pause':time>=duration?'replay':'play'
  if(replayToggle.dataset.state!==state){
    replayToggle.dataset.state=state
    const action=state==='pause'?'Pause goal replay':state==='replay'?'Replay goal':'Play goal replay'
    replayToggle.setAttribute('aria-label',action)
    replayToggle.title=action
  }
  const label=clock(time)+' / '+clock(duration)
  if(timer.textContent!==label){
    timer.textContent=label
    seek.setAttribute('aria-valuetext',clock(time)+' of '+clock(duration))
  }
  seek.value=time
  seek.style.setProperty('--progress',time/duration*100+'%')
}
function bindReplay(){
  $('#replay').hidden=false
  seek.max=viewer.replayDuration
  seek.disabled=replayToggle.disabled=false
  onReplay(0,false,viewer.replayDuration)
  replayToggle.onclick=()=>{
    if(replayToggle.dataset.state==='pause')return viewer.pauseReplay()
    if(replayToggle.dataset.state==='replay')viewer.seekReplay(0)
    viewer.playReplay()
  }
  seek.oninput=()=>viewer.seekReplay(seek.valueAsNumber)
  seek.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return
    e.preventDefault()
    const delta=e.key==='ArrowLeft'||e.key==='ArrowDown'?-.25:.25
    viewer.seekReplay(Math.max(0,Math.min(viewer.replayDuration,seek.valueAsNumber+delta)))
  }
}

populate()
update()
const model = football?import('./football.js'):venue==='manchester'?import('./trafford'):null
Promise.all([import('./viewer'),model]).then(([{createViewer},groundModel])=>{
  viewer=createViewer({
    addTrafford:groundModel?.addTrafford,addFootball:groundModel?.addFootball,onReplay,
    findBay,canvas:$('#map'),pins:$('#pins'),preview:$('#preview'),
    onSelect:changeBay,onView:setView,onSeat:jumpTo,seatHint,money
  })
  if(football)bindReplay()
  update()
  if(seatView)setView(true)
  requestAnimationFrame(()=>$('#loading').hidden=true)
}).catch(error=>{
  console.error(error)
  $('#loading').textContent='3D view unavailable. Enable WebGL and reload to see the stadium.'
  for(const button of $$('.tools button, .preview'))button.disabled=true
})
