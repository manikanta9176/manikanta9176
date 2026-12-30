import { projects, renderCard } from './banner-cards.mjs'
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const phases = ['dawn', 'day', 'sunset', 'night']

// Same seasonal solar altitude model as manikanta.net, fixed to Hyderabad.
// A GitHub image is shared by all visitors and cannot read a visitor's clock.
export function phaseAt(now) {
  const rad = Math.PI / 180
  const lat = 17.4 * rad
  const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86400000
  const tilt = -23.44 * rad * Math.cos(2 * Math.PI * (day + 10) / 365.25)
  const hour = (now.getUTCHours() + now.getUTCMinutes() / 60 + 78.5 / 15) % 24
  const altitude = Math.asin(Math.sin(lat) * Math.sin(tilt)
    + Math.cos(lat) * Math.cos(tilt) * Math.cos((hour - 12) * 15 * rad)) / rad
  if (altitude < -6) return 'night'
  if (altitude < 9) return hour < 12 ? 'dawn' : 'sunset'
  return 'day'
}

function image(name) {
  const bytes = readFileSync(new URL(`../assets/sky/${name}.webp`, import.meta.url))
  return 'data:image/webp;base64,' + bytes.toString('base64')
}

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('\n')
const num = n => Math.round(n * 100) / 100

const css = `
  @keyframes drift { from {transform:translateX(-950px)} to {transform:translateX(2200px)} }
  @keyframes cross {
    0%   {transform:translate(-65px,143px)}
    19%  {transform:translate(430px,89px)}
    37%  {transform:translate(900px,125px)}
    53%  {transform:translate(1320px,65px)}
    70%  {transform:translate(1760px,89px)}
    85%  {transform:translate(2150px,73px)}
    100% {transform:translate(2540px,124px)}
  }
  @keyframes sail { from {transform:translate(1430px,481px)} to {transform:translate(-260px,508px)} }
  @keyframes bank {
    0%,100% {transform:translateY(0) rotate(4deg)}
    50% {transform:translateY(-17px) rotate(-7deg)}
  }
  @keyframes flap {
    0%,28%,56%,100% {transform:scaleY(1)}
    13%,41% {transform:scaleY(-.69)}
    68%,89% {transform:scaleY(.34)}
  }
  @keyframes fall { to {stroke-dashoffset:-200} }
  @keyframes spray {
    0% {transform:translate(0,0) scale(.5);opacity:0}
    33% {opacity:.63}
    100% {transform:translate(25px,-54px) scale(1.24);opacity:0}
  }
  @keyframes glow { from {opacity:.15} to {opacity:.86} }
  @media (prefers-reduced-motion: reduce) { * {animation-play-state:paused !important} }
`

// Give each bird independent wing beats, a glide interval and a gentle bank.
function bird(i, x, y, size) {
  const wing = (side, opacity) => `<g transform="scale(${side} 1)" opacity="${opacity}">
    <path style="animation:flap ${num(1.74 + i * .13)}s ease-in-out -${num(i * .36 + .17)}s infinite"
      d="M-3 1Q4 -12 15 -14L30 -15Q17 -12 11 -6L8 -6L9 -5L4 1Z"/>
  </g>`
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <g style="animation:bank ${4 + i * .6}s ease-in-out -${i}s infinite">
      ${wing(-1, .78)}
      <path d="M-14 -1L-6 0Q2 -4 7 -2L12 0L6 1Q1 4 -6 2L-14 4L-11 1Z"/>
      ${wing(1, 1)}
    </g>
  </g>`
}

function flock(night) {
  const high = [[0,0,.97],[-56,-26,.82],[-92,28,1.03],[-162,47,.79],[-207,-20,.67],[-278,12,.86]]
  const low = [[0,0,.56],[-53,19,.42],[-99,-4,.48],[-148,17,.33]]
  return `<g fill="${night ? '#b3cee9' : '#fff2cd'}" opacity="${night ? .61 : .95}"
    style="animation:cross ${night ? 31 : 23}s linear -12.6s infinite">
    ${high.slice(0, night ? 3 : high.length).map((p,i) => bird(i,...p)).join('')}
  </g>
  ${night ? '' : `<g fill="#142e48" style="animation:sail 24s linear -6.5s infinite">
    <g transform="scale(-1 1)">${low.map((p,i) => bird(i,...p)).join('')}</g>
  </g>`}`
}

function clouds(night) {
  // The slow layers sit in the valley. Larger, nearer clouds cross the frame faster.
  const layers = [
    [24, .74, .43, .17, 147, .38], [67, .52, .28, .2, 126, .89],
    [451, .48, .36, .29, 113, .74], [471, .64, .35, .31, 121, .36],
    [552, .86, .54, .47, 96, .53], [578, .69, .55, .42, 91, .85],
    [603, .97, .89, .75, 70, .29], [611, 1.12, .97, .71, 75, .74],
    [636, 1.14, .94, .9, 63, .98]
  ]
  return layers.map(([y,w,h,a,t,progress],i) => `<g opacity="${num(a*(night ? .37 : 1))}"
    style="animation:drift ${t}s linear -${num(progress*t)}s infinite">
    <use xlink:href="#cloud" transform="translate(${i%2 ? 800*w : 0} ${y}) scale(${i%2 ? -w : w} ${h})"/>
  </g>`).join('\n')
}

function waterfall(night) {
  // Follow the curved lip, fan out under gravity and fade into the mist.
  // Each dash pattern spans 200 units so the current loops seamlessly.
  const streams = repeat(38, i => {
    const u = i/37
    const edge = Math.abs(u - .5)
    const x = 1782 + u * 40
    const bend = Math.sin(i * 13) * 4
    const run = 15 + (i * 23) % 36
    const speed = num(.88 + edge * .6 + (i%4)*.11)
    return `<path d="M${num(x)} 405 Q${num(x-18)} 409 ${num(x-24+bend)} 459
      T${num(1742+u*56+bend)} 544 L${num(1722+u*79+bend*2)} 641"
      stroke="${i%4 ? '#fffef2' : '#308bc4'}" stroke-width="${i%3+1.5}"
      stroke-dasharray="${run} 14 7 39 ${run} ${140-2*run}"
      style="animation:fall ${speed}s linear -${num(i*.317)}s infinite"/>`
  })
  return `<g mask="url(#fade)" opacity="${night ? .42 : .64}" fill="none" stroke-linecap="round">${streams}</g>
    ${repeat(12, i => `<g transform="translate(${1728 + i*6} ${622 + (i*17)%20})">
      <ellipse fill="url(#mist)" rx="40" ry="31" style="animation:spray ${1.7+i%4*.37}s ease-out -${num(i*.67)}s infinite"/>
    </g>`)}`
}

function lights(phase) {
  if (phase === 'day') return ''
  return `<circle cx="1860" cy="375" r="51" fill="url(#lamp)" style="animation:glow 2.8s ease-in-out infinite alternate"/>
    ${repeat(phase === 'night' ? 39 : 13, i => `<g transform="translate(${42+i*367%1530} ${18+i*117%165})">
      <path fill="#fff6da" d="M0 -5L1 -1L4 0L1 1L0 5L-1 1L-4 0L-1 -1Z"
       style="animation:glow ${1.2+i%5*.5}s ease-in-out -${num(i*.43)}s infinite alternate"/>
    </g>`)}`
}

export function render(phase) {
  if (!phases.includes(phase)) throw new Error('Unknown scene')
  const night = phase === 'night'
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="2172" height="724" viewBox="0 0 2172 724">
  <title>Manikanta Potnuru · Senior Full-Stack Developer · Flying Islands at ${phase}</title>
  <style>${css}</style>
  <defs>
    <image id="cloud" width="800" height="267" xlink:href="${image('cloud')}"/>
    <linearGradient id="current" x2="0" y2="1">
      <stop stop-color="white" stop-opacity="0"/><stop offset=".09" stop-color="white"/>
      <stop offset=".7" stop-color="white" stop-opacity=".65"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <mask id="fade"><rect x="1700" y="404" width="145" height="234" fill="url(#current)"/></mask>
    <radialGradient id="mist"><stop stop-color="#eef9ff"/><stop offset="1" stop-color="#e3f6ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="lamp"><stop stop-color="#fff1a4"/><stop offset="1" stop-color="#ff9114" stop-opacity="0"/></radialGradient>
  </defs>
  <image width="2172" height="724" xlink:href="${image(phase)}"/>
  ${lights(phase)}
  ${waterfall(night)}
  ${clouds(night)}
  ${flock(night)}
</svg>\n`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2]
  const phase = phaseAt(new Date())
  mkdirSync(join(dir, 'previews'), { recursive: true })
  for (const name of phases) {
    const svg = render(name)
    writeFileSync(join(dir, 'previews', name + '.svg'), svg)
    if (name === phase) writeFileSync(join(dir, 'flying-islands.svg'), svg)
  }
  copyFileSync(new URL(`../assets/sky/${phase}.webp`, import.meta.url), join(dir, 'still.webp'))
  const cards = join(dir, 'cards')
  mkdirSync(cards, { recursive: true })
  for (const id of projects) {
    writeFileSync(join(cards, id + '.svg'), renderCard(id, phase))
    writeFileSync(join(cards, id + '-still.svg'), renderCard(id, phase, true))
  }
  console.log(phase)
}
