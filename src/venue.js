export const step = Math.PI * 2 / 57
export const origin = -21 * Math.PI / 180
export const levels = {
  M: { name: '1', radius: 89, height: 1.12, depth: .75, rise: .252, count: 14 },
  N: { name: '2', radius: 107.8, height: 13.1, depth: .8, rise: .41, count: 16 },
  P: { name: '2A', radius: 111, height: 20.1, depth: .8, rise: .42, count: 16 },
  // Leave room for the concourse between the longest upper tier and the outer glazing.
  Q: { name: '4', radius: 116, height: 25.8, depth: .59, rise: .49, count: 18 }
}
export const stands = ['Shane Warne Stand', 'Ponsford Stand', 'MCC Members Reserve', 'Olympic Stand']
export function xyz(radius, y, a) {
  return [radius * Math.cos(a), y, (radius - 11) * Math.sin(a)]
}

export function rowName(index) {
  return String.fromCharCode(65 + index % 26).repeat(1 + Math.floor(index / 26))
}

// The fixture plan distinguishes public reserves, the two sightscreens and members' allocations.
// Prices, individual seat numbers and the sample inventory are for the local demo.
const reserves = {
  M: 'EEEEEEDDDDD'.padEnd(13, 'D') + 'CCC' + '-------' + '----' + 'DDD' + 'CCCCCC' + '-------------' + 'AAAA' + 'BBBB',
  N: 'CCCCCCC' + 'BBBBBB' + 'AAAAAAA' + '--------' + 'BBB' + 'CCCCC' + '------------' + 'AAAAA' + 'BBBB',
  P: 'EEEEEEE' + 'DDDDDD' + 'CCCCCCC' + '--------',
  Q: 'FFFFFFFF' + 'EEEEEE' + 'DDDDDDDD' + 'EEEEEE' + 'FFFFFFFF' + '------------' + 'DDDDDDDDD'
}
const prices = { A: 165, B: 125, C: 95, D: 75, E: 55, F: 35 }
export const bays = []
for (let num = 1; num <= 57; num++) {
  const stand = num <= 28 ? 0 : num <= 36 ? 1 : num <= 48 ? 2 : 3
  for (const [letter, tier] of Object.entries(levels)) {
    if (letter === 'P' && stand !== 0 && (num < 42 || num > 45)) continue
    const rows = {M: stand ? 40 : 38, N: [11,17,13,13][stand], P: 6, Q: stand ? 39 : 30}[letter]
    const reserve = reserves[letter][num-1]
    bays.push({
      ...tier, rows, num, letter, stand: stands[stand], id: letter+num,
      reserve, price: prices[reserve], angle: origin + (num - .5) * step
    })
  }
}
export const inventory = bays.filter(b => b.price)
export const findBay = id => bays.find(b => b.id === id)

export function seatPosition(bay, row, seat) {
  if(bay.position)return bay.position(row,seat)
  const { angle, count, radius, depth, height, rise } = bay
  // From inside the bay facing the pitch, higher seat numbers are on the right.
  const theta = angle - ((seat - .5) / count - .5) * (bay.span ?? step) * .86
  return { theta, xyz: xyz(radius + depth*(row + .56), height + row*rise, theta) }
}

export function seatEye(bay, row, seat) {
  const {xyz:[x,y,z]} = seatPosition(bay,row,seat)
  return [x,y+1.95,z]
}

export const numbers = n => Array.from({length:n}, (_,i) => i + 1)

export function available(bay, row, seat) {
  if (!bay.price || row < 0 || row >= bay.rows || seat < 1 || seat > bay.count) return false
  // Keep one group of at least six together in every row.
  const seed = bay.num * 91 + bay.letter.charCodeAt(0) * 101 + row*139
  const start = (seed * 37) % (bay.count - 5) + 1
  if (seat >= start && seat < start + 6) return true
  return Math.abs(Math.sin(seed * 13 + seat * 11.7)) > .65
}

export function groupAt(bay, row, quantity, anchor, requireAnchor = false) {
  const choices = numbers(bay.count - quantity + 1)
    .map(start => numbers(quantity).map(n => n + start - 1))
    .filter(group => (!requireAnchor || group.includes(anchor)) && group.every(n => available(bay,row,n)))
  const distance = seats => Math.abs(seats[0] + (quantity - 1) * .5 - anchor)
  return choices.sort((a,b) => distance(a)-distance(b))[0]
}

export function moveSeat({bay,row,number}, direction, quantity, availableOnly = false) {
  const dr = direction === 'up' ? -1 : direction === 'down' ? 1 : 0
  const dn = direction === 'left' ? -1 : direction === 'right' ? 1 : 0
  if (!dr && !dn) return null

  // Walk at most one circuit, never treating the starting seat as a move.
  const limit = dr ? bay.rows : bay.count
  for (let i = 1; i < limit; i++) {
    row = (row + dr + bay.rows) % bay.rows
    number = (number - 1 + dn + bay.count) % bay.count + 1
    if (!availableOnly || groupAt(bay,row,quantity,number,true)) return {bay,row,number}
  }
  return null
}
