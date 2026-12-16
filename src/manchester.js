// Angles follow Lancashire's July 2025 ground plan, with the Pavilion at -Z.
// Row depths, seat counts and GBP ticket prices are illustrative.
export const manchesterStands = ['Stand A','Stand B','Stand C','Stand D','Stand E']
export const manchesterBays = []

const lower = {name:'1', radius:89, height:1.12, depth:.74, rows:22, rise:.34}
const front = {...lower, rows:18}
const upper = {name:'2', radius:99, height:11, depth:.75, rows:17, rise:.43}
const terrace = {name:'2', radius:104, height:8.1, depth:.74, rows:23, rise:.41}

function blocks(letter, first, from, to, prices, tier, count=18) {
  const span = (to-from) * Math.PI / 180 / prices.length
  const stand = manchesterStands.find(s=>s.endsWith(letter))
  prices.forEach((price,i)=>{
    const num=first+i
    manchesterBays.push({
      ...tier, id:letter+num, letter, stand, num, count, price, span,
      angle:from*Math.PI/180+(i+.5)*span
    })
  })
}

// A wraps around the hotel. Its narrow fourth block sits beside the hospitality area.
blocks('A',1,286,324,[95,85,85],lower)
blocks('A',4,324,331,[80],lower,14)
blocks('A',5,331,345,[null],lower)
blocks('A',6,345,380,[75,75,75],lower)
// B starts at 2 on the public match plan. B and C have a partially covered lower tier.
blocks('B',2,22,30,[65],lower,16)
blocks('B',3,30,74,[70,75,85,95,105],front)
blocks('B',8,30,74,[75,80,90,95,110],upper)
blocks('C',1,106,136,[105,95,85],front)
blocks('C',4,136,148,[75,70],front,12)
blocks('C',6,106,148,[110,100,90,80],upper)
// The temporary stand is a continuous rake separated by a cross aisle.
blocks('D',1,150,204,[55,50,50,50,55],front)
blocks('D',6,150,204,[45,40,40,40,45],terrace)
blocks('E',1,207,253,[70,75,85,90,95,100],lower,16)
