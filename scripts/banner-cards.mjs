import { readFileSync } from 'node:fs'

export const projects = ['tools', 'play', 'terrace', 'risk']
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('\n')
const round = n => +n.toFixed(3)
const spin = (n, draw) => repeat(n, i => `<g transform="rotate(${360*i/n})">${draw(i)}</g>`)

// The four paintings use the same 950 × 380 coordinate space. Light the
// scenery separately from the lettering, frame and link affordance.
const lighting = {
  // RGB gains, shadow tint, light direction, horizon colour, atmospheric haze.
  dawn:   [[.91,.72,.89], [.065,.048,.11], 130, '#ffbcac', '#6f5da6', .32],
  day:    [[1,1,1], [0,0,0], 180, '#fff9ce', '#67cfff', .13],
  sunset: [[1.12,.72,.54], [.035,.01,.062], 785, '#ffad50', '#903357', .27],
  night:  [[.22,.36,.59], [.002,.018,.07], 790, '#a9e1ff', '#020e3e', .56]
}

function lights(id, phase) {
  const [rgb, shadow, x, sun, sky, amount] = lighting[phase]
  const night = phase === 'night'
  const day = phase === 'day'
  // PlayDeck has a naturally warm palette, Terrace a cool one.
  const gain = day && id === 'play' ? [.94,1.09,1.24] :
    day && id === 'terrace' ? [1,1.15,1.04] : rgb
  const matrix = gain.map((value,i) =>
    [0,1,2].map(j => i===j ? value : 0).concat(0,shadow[i]).join(' ')
  ).join(' ') + ' 0 0 0 1 0'
  return `<defs>
    <filter id="exposure" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="${matrix}"/>
    </filter>
    <linearGradient id="atmosphere" x2="0" y2="1">
      <stop stop-color="${sky}" stop-opacity="${amount}"/>
      <stop offset=".58" stop-color="${sky}" stop-opacity="0"/>
      <stop offset="1" stop-color="#23344d" stop-opacity=".18"/>
    </linearGradient>
    <radialGradient id="sunlight">
      <stop stop-color="${sun}" stop-opacity="${night ? .29 : day ? .15 : .72}"/>
      <stop offset="1" stop-color="${sun}" stop-opacity="0"/>
    </radialGradient>
    ${[['lamp','#ffbd47'],['pulse','#55efff'],['mist','#f3fbff'],['shadow','#180925']].map(([name,color])=>
      `<radialGradient id="${name}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join('')}
  </defs>
  <rect width="950" height="380" fill="url(#atmosphere)"/>
  <ellipse cx="${x}" cy="${night?60:day?5:135}" rx="${night?195:420}" ry="215" fill="url(#sunlight)"/>
  ${night ? repeat(42,i=>{
    const seed = i + 79*projects.indexOf(id)
    const cx = (i%2?15:753) + Math.abs((seed*109+seed*seed*17)%181)
    const cy = 7 + Math.abs((seed*seed*43+17*seed)%103)
    return `<circle cx="${cx}" cy="${cy}" r="${i%3?1.3:2.3}" fill="#eff8ff" style="animation:shine ${2+i%4}s ease-in-out -${i*.25}s alternate infinite"/>`
  }):''}`
}

const shared = `
  @keyframes shine { from {opacity:.32} to {opacity:1} }
  @keyframes turn { to {transform:rotate(360deg)} }
  @keyframes flow { to {stroke-dashoffset:-90} }
  @keyframes smoke {
    0% {transform:translate(0,0) scale(.36);opacity:0}
    28% {opacity:.68}
    100% {transform:translate(65px,-76px) scale(1.65);opacity:0}
  }
  @keyframes burst {
    from {transform:scale(.4);opacity:.94}
    to {transform:scale(1.85);opacity:0}
  }
`

function lamp(x,y,r,color='lamp') {
  return `<g style="animation:shine 2.7s ease-in-out -${x%5}s infinite alternate">
    <circle cx="${x}" cy="${y}" r="${r}" fill="url(#${color})"/>
    <circle cx="${x}" cy="${y}" r="${round(r*.11)}" fill="#fffadf"/>
  </g>`
}

// Strands follow individual paths through the lip, sheet and spray.
function water(x,y,w,h,bend,opacity) {
  return `<g transform="translate(${x} ${y})" opacity="${opacity}">
    ${repeat(11,i=>{
      const u=round(w*i/11)
      const l=10+(i*7)%22
      return `<path d="M${u} 0q${bend} 5 ${bend+i%3} ${h*.35}t${i%4-2} ${h*.65}"
        stroke="${i%4?'#e9fcff':'#54b9ef'}" stroke-width="${i%3+1.5}" stroke-linecap="round"
        stroke-dasharray="${l} 22 5 ${63-l}" style="animation:flow ${round(.67+i%5*.093)}s linear -${round(i*.37)}s infinite"/>`
    })}
    <ellipse cx="${w/2+bend}" cy="${h}" rx="${w}" ry="15" fill="url(#mist)" style="animation:shine .87s ease-in-out infinite alternate"/>
  </g>`
}

function workshop(night) {
  // Project the two rotating planes onto the axle of the mill and the brass gear.
  return `<defs>
    <clipPath id="mill"><path d="M321 132Q347 109 383 113L389 143L400 152L394 210L361 211L340 227L321 203Z"/></clipPath>
    <linearGradient id="brass" x2=".85" y2="1"><stop stop-color="#fff1aa"/><stop offset=".5" stop-color="#a75d16"/><stop offset="1" stop-color="#ffca54"/></linearGradient>
  </defs>
  <g clip-path="url(#mill)">
    <g transform="translate(365 172) skewY(-9) scale(.76 1)">
      <circle r="58" fill="#382219"/>
      <g style="animation:turn 7s linear reverse infinite">
        ${spin(10,()=>'<path d="M0 0V-58" stroke="#754523" stroke-width="10"/><path d="M-3 0V-58" stroke="#c18446" stroke-width="2"/>')}
        <circle r="56" stroke="#b57c42" stroke-width="6"/>
        <circle r="52" stroke="#efba73" stroke-width="1.5"/>
      </g>
      <circle r="12" fill="url(#brass)"/>
    </g>
    <path d="M365 173h17" stroke="#98591e" stroke-width="17"/>
    <ellipse cx="381" cy="173" rx="6" ry="9" fill="url(#brass)"/>
  </g>
  <g transform="translate(570 193) skewY(13) scale(.83 1)">
    <circle r="35" fill="#553319"/>
    <g style="animation:turn 9s linear infinite">
      ${spin(6,()=>'<path d="M-3 0L-2 -32H4L3 0Z" fill="url(#brass)"/>')}
      ${spin(20,()=>'<path d="M-3 -33V-40H3V-33Z" fill="#dda044"/>')}
      <circle r="32" stroke="url(#brass)" stroke-width="7"/>
      <circle r="28" stroke="#ffdd8b" stroke-width="1.4"/>
    </g>
    <circle r="11" fill="url(#brass)"/>
    <circle r="5" fill="#65360c"/>
  </g>
  ${water(303,143,21,84,-10,night ? .48 : .82)}
  ${water(348,271,37,88,-12,.78)}
  <g transform="translate(610 42)">
    ${repeat(5,i=>`<circle r="24" fill="url(#mist)" style="animation:smoke 4.5s ease-out -${i*.9}s infinite"/>`)}
  </g>`
}

function observatory(night) {
  const nodes = [[289,117],[450,193],[670,117]]
  return `<style>@keyframes transmit { to {stroke-dashoffset:-100} }</style>
  ${water(277,218,9,72,-3,.65)}
  ${water(564,227,34,100,9,.67)}
  ${['M289 117Q366 170 450 193','M450 193Q570 164 670 117','M670 117Q478 152 289 117'].map((d,i)=>
    `<g stroke-linecap="round" style="animation:transmit ${2+i*.5}s linear -${i*.83}s infinite">
       <path d="${d}" stroke="#54eaff" stroke-width="2.2" opacity=".76"/>
       <path d="${d}" pathLength="100" stroke="#1ce1ff" stroke-width="9" stroke-dasharray="10 90" opacity=".63"/>
       <path d="${d}" pathLength="100" stroke="white" stroke-width="4" stroke-dasharray="7 93"/>
    </g>`).join('')}
  ${nodes.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
    <ellipse rx="23" ry="10" stroke="#8fffff" stroke-width="2.6" style="animation:burst 2.2s ease-out -${i*.7}s infinite"/>
    ${lamp(0,0,30,'pulse')}
  </g>`).join('')}
  ${lamp(533,60,36,'pulse')}
  ${night?lamp(508,151,49):''}`
}

function lighthouse(night) {
  // A rotating lens foreshortens towards the viewer and disappears behind the tower.
  return `<style>
    @keyframes sweep {
      0%,100% {transform:scaleX(1) skewY(-6deg);opacity:.96}
      24% {transform:scaleX(.05) skewY(-6deg);opacity:.55}
      26% {transform:scaleX(-.05) skewY(6deg);opacity:.55}
      50% {transform:scaleX(-1) skewY(6deg);opacity:.96}
      66% {transform:scaleX(-.48) skewY(4deg);opacity:0}
      84% {transform:scaleX(.48) skewY(-4deg);opacity:0}
    }
    @keyframes lens {0%,50%,100% {opacity:.51} 24%,26% {opacity:.87} 75% {opacity:.15}}
  </style>
  <defs>
    <linearGradient id="beam"><stop stop-color="#ffb942" stop-opacity="0"/><stop offset=".65" stop-color="#ffd165" stop-opacity=".62"/><stop offset="1" stop-color="#fffad0"/></linearGradient>
  </defs>
  <g transform="translate(414 61)">
    <g style="animation:sweep 7.5s ease-in-out infinite">
      <path d="M0 -4L-540 -76V85L0 4Z" fill="url(#beam)" opacity=".32"/>
      <path d="M0 -3L-540 -43V61L0 3Z" fill="url(#beam)"/>
      <path d="M0 -2L-540 -15V28L0 2Z" fill="url(#beam)"/>
    </g>
    <circle r="${night?77:49}" fill="url(#lamp)" style="animation:lens 7.5s ease-in-out infinite"/>
    <circle r="5.7" fill="#fffde2"/>
  </g>
  ${water(369,216,19,79,-6,night ? .44 : .72)}
  ${water(490,303,8,40,-3,.51)}`
}
// Orthographic projection of a rounded die rotating about its local X axis.
// The two bounces use parabolic flight arcs. The shadow stays on the board.
function die() {
  const pips = [
    [[0,0]], [[-17,-17],[17,17]], [[-17,-17],[0,0],[17,17]],
    [[-17,-17],[17,-17],[-17,17],[17,17]]
  ]
  pips.push([...pips[3],[0,0]], [...pips[3],[-17,0],[17,0]])
  const side = (n,shade) => `<rect x="-33" y="-33" width="66" height="66" rx="6" fill="${shade}" stroke="#d04019" stroke-width="2"/>
    ${pips[n-1].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6.1" fill="#fff2c6" stroke="#da8c54" stroke-width="1.5"/>`).join('')}`
  const times = [0, ...Array.from({length:49},(_,i)=>26+i), 100]
  // Two forward throws alternate the landing face and finish at the starting pose.
  const keys = (name, at) => {
    const frames = repeat(2,roll => times.map(t => {
      const progress = Math.min(1,Math.max(0,(t-26)/48))
      return `${roll*50+t/2}%{${at(progress,roll)}}`
    }).join(''))
    return `@keyframes ${name}{${frames}}`
  }
  const jump = t => {
    const arc = u => 4*u*(1-u)
    if (t < .625) return 76*arc(t/.625)
    if (t < .875) return 22*arc((t-.625)/.25)
    return 5*arc((t-.875)/.125)
  }
  const spin = (t,roll) => Math.PI * (roll*2.5 + (roll?1.5:2.5)*(1-(1-t)**2))
  const x = [.825,.23,.516], y = [0,.914,-.406], z = [-.565,.335,.754]
  const rotate = (a,b,r) => a.map((u,j)=>u*Math.cos(r)+b[j]*Math.sin(r))
  function face(i,t,roll=0) {
    const angle = spin(t,roll) + i*Math.PI/2
    const u = i===4 ? rotate(z,y,-angle).map(v=>-v) : x
    const v = rotate(y,z,angle)
    const n = i===4 ? x : rotate(z,y,-angle)
    const m = [u[0],u[1],v[0],v[1],33*n[0],33*n[1]].map(round)
    return `transform:matrix(${m});opacity:${n[2]>0?1:0}`
  }
  const duration = '11.6s linear infinite'
  const lift = t => `transform:translateY(${round(-jump(t))}px)`
  const shadow = t => `opacity:${round(.94-jump(t)*.008)}`
  return `<defs><linearGradient id="red" x2=".5" y2="1"><stop stop-color="#ff7846"/><stop offset=".36" stop-color="#ed4118"/><stop offset="1" stop-color="#b22212"/></linearGradient></defs>
  <style>
    ${keys('toss',lift)}
    ${keys('contact',shadow)}
    ${repeat(5,i=>keys('face'+i,(t,roll)=>face(i,t,roll)))}
  </style>
  <ellipse cx="486" cy="219" rx="67" ry="23" fill="url(#shadow)" style="animation:contact ${duration}"/>
  <g transform="translate(491 180)">
    <g style="animation:toss ${duration}">
      <circle r="32" fill="#8d240b"/>
      ${[1,5,6,2,3].map((n,i)=>
        `<g style="${face(i,0)};animation:face${i} ${duration}">${side(n,i===4?'#b63118':'url(#red)')}</g>`).join('')}
    </g>
  </g>`
}

function board() {
  return die() + water(265,229,11,66,-5,.6) + water(632,255,15,64,6,.61)
}

const scenes = { tools: workshop, play: board, terrace: observatory, risk: lighthouse }
const windows = {
  tools: [[460,151,30],[494,151,32],[571,102,19],[666,174,21]],
  play: [[480,103,27],[397,168,13],[545,155,12]],
  terrace: [[412,157,19],[456,154,17],[553,156,17]],
  risk: [[413,123,15],[417,145,19],[469,145,16]]
}

export function renderCard(id,phase,still=false) {
  if (!projects.includes(id) || !Object.hasOwn(lighting,phase)) throw new Error('Unknown card or phase')
  const template = readFileSync(new URL(`../assets/ui/${id}.svg`,import.meta.url),'utf8')
  const href = template.match(/<image [^>]*xlink:href="([^"]+)"\/>/)?.[1]
  if (!href?.startsWith('data:image/webp;base64,')) throw new Error(`Missing painting in ${id}`)
  const night = phase === 'night'
  const mechanical = id === 'tools' || id === 'play'
  let scene = `<svg x="3" y="3" width="410" height="164" viewBox="0 0 950 380" overflow="hidden">
    <style>${shared}</style>
    <image width="950" height="380" filter="url(#exposure)" xlink:href="${href}"/>
    ${lights(id,phase)}
    ${phase==='day'?'':windows[id].map(p=>lamp(...p)).join('')}
    <g style="filter:brightness(${mechanical && night ? .72 : 1})">${scenes[id](night)}</g>
    <style>@media (prefers-reduced-motion:reduce){*{animation-play-state:paused!important}}</style>
  </svg>`
  // Explicit stills also work in clients that ignore media queries within an SVG.
  if (still) scene = scene.replace(/<style>[\s\S]*?<\/style>/g,'').replace(/animation:[^"]+/g,'')
  return template.replace(/<image [^>]+\/>/,()=>scene)
}
