// A rounded rectangle around the touchlines. Coordinates are metres, +X is east.
// Blocks follow the stadium plan. Row counts, prices and chair spacing are illustrative.
const sides={
  N: ['Sir Alex Ferguson Stand',0,-33,-Math.PI/2,104],
  NE:['North East Quadrant',52,-33,-Math.PI/4,0],
  E: ['East Stand',52,0,0,66],
  SE:['South East Quadrant',52,33,Math.PI/4,0],
  S: ['Sir Bobby Charlton Stand',0,33,Math.PI/2,104],
  SW:['South West Quadrant',-52,33,3*Math.PI/4,0],
  W: ['Stretford End',-52,0,Math.PI,66],
  NW:['North West Quadrant',-52,-33,5*Math.PI/4,0]
}

export const footballStands=Object.values(sides).map(([stand])=>stand)
export const footballBays=[]

// The first two areas share a continuous slope either side of a walkway.
const lower={name:'1',radius:0,rows:16,height:.59,depth:.75,rise:.35}
const back={name:'2',radius:13,rows:17,height:6.58,depth:.76,rise:.402}
const upper={name:'3',radius:21,rows:24,height:16.45,depth:.75,rise:.48}
const high={name:'4',radius:35,rows:19,height:31.1,depth:.73,rise:.565}
const seq=(prefix,n,count,delta=1)=>Array.from({length:count},(_,i)=>prefix+(n+i*delta))

function terrace(side,tier,ids,price){
  const [stand,x,z,angle,length]=sides[side]
  const corner=!length
  const span=corner?Math.PI/(2*ids.length):0
  const width=length/ids.length
  ids.forEach((id,index)=>{
    const bearing=u=>angle+(index+u-ids.length/2)*span
    // u runs clockwise along the block, from the left edge on the stadium plan.
    function point(row,u,offset=0) {
      const a=bearing(u), d=9+tier.radius+tier.depth*row
      const lateral=(index+u-ids.length/2)*width
      return [x+d*Math.cos(a)-lateral*Math.sin(a),tier.height+row*tier.rise+offset,z+d*Math.sin(a)+lateral*Math.cos(a)]
    }
    const count=corner&&tier===lower?16:18
    const center=point(tier.rows/2,.5)
    const bay={
      ...tier,id,stand,side,count,point,bearing,center,corner,span,width,
      angle:Math.atan2(center[2],center[0]),
      letter:side,num:Number(id.match(/\d+/)[0]),
      price:['STH224','STH225','E132'].includes(id)?null:price,
      position(row,number){
        const u=.5+(.5-(number-.5)/count)*.87
        return {theta:bearing(u),xyz:point(row+.56,u,-.56*tier.rise)}
      }
    }
    footballBays.push(bay)
  })
}

terrace('N',lower,seq('N',1411,9,-1),76)
terrace('N',back,seq('N',2411,9,-1),83)
terrace('N',upper,seq('N',3408,8,-1),68)
terrace('N',high,seq('N',4408,8,-1),49)
terrace('NE',lower,['N1401'],59)
terrace('NE',back,['N2402','N2401'],62)
terrace('NE',upper,seq('NE',3424,8,-1),65)
terrace('E',lower,seq('E',138,6,-1),55)
terrace('E',back,seq('E',239,7,-1),60)
terrace('E',upper,seq('E',336,6,-1),49)
terrace('SE',lower,['E132'],55)
terrace('SE',back,['E232','E231','E230'],59)
terrace('S',lower,seq('STH',128,8,-1),85)
terrace('S',back,seq('STH',228,8,-1),95)
terrace('SW',lower,['W10'],55)
terrace('SW',back,['W212','W211','W210','W209'],62)
terrace('W',lower,seq('W',106,6,-1),57)
terrace('W',back,seq('W',208,8,-1),62)
terrace('W',upper,seq('W',3106,6,-1),54)
terrace('NW',lower,['N1413'],59)
terrace('NW',back,['N2413','N2412'],62)
terrace('NW',upper,seq('NW',3434,8,-1),65)
