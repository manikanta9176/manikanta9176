import test from 'node:test'
import assert from 'node:assert/strict'
import { phases, phaseAt, render } from './banner.mjs'

test('Hyderabad sunrise and sunset move with the seasons', () => {
  const at = (date, hour) => phaseAt(new Date(`2026-${date}T${hour}:00+05:30`))
  for (const date of ['06-21', '12-21']) {
    assert.equal(at(date,'00:00'), 'night')
    assert.equal(at(date,'12:00'), 'day')
    assert.equal(at(date,'21:00'), 'night')
  }
  assert.equal(at('06-21', '05:45'), 'dawn')
  assert.equal(at('12-21', '05:45'), 'night')
  assert.equal(at('12-21', '06:45'), 'dawn')
  assert.equal(at('06-21', '06:45'), 'day')
  assert.equal(at('12-21', '17:45'), 'sunset')
  assert.equal(at('06-21', '17:45'), 'day')
  assert.equal(at('06-21', '18:45'), 'sunset')
  assert.equal(at('12-21', '18:45'), 'night')
})

test('all four scenes are deterministic, self-contained and script-free', () => {
  const backgrounds = new Set()
  for (const phase of phases) {
    const svg = render(phase)
    assert.equal(svg, render(phase))
    assert.match(svg, /viewBox="0 0 2172 724"/)
    assert.doesNotMatch(svg.replace(/base64,[^"]+/g, ""), /<script|href="https?:|NaN|undefined/)
    const images = [...svg.matchAll(/href="data:image\/webp;base64,([^"]+)"/g)]
    assert.equal(images.length, 2)
    backgrounds.add(images[1][1])
    for (const motion of ['flap', 'cross', 'drift', 'fall']) {
      assert.ok(svg.includes('animation:' + motion))
    }
  }
  assert.equal(backgrounds.size, 4)
})

import { projects, renderCard } from './banner-cards.mjs'

test('every project has its own animation and a matching still at each solar phase', () => {
  const motion = { tools: 'turn', play: 'toss', terrace: 'transmit', risk: 'sweep' }
  assert.deepEqual(projects, Object.keys(motion))
  for (const id of projects) {
    const settings = new Set()
    let caption
    for (const phase of phases) {
      const svg = renderCard(id, phase)
      const still = renderCard(id, phase, true)
      assert.ok(svg.includes('animation:' + motion[id]))
      assert.ok(svg.includes('prefers-reduced-motion'))
      assert.ok(!/animation:|@keyframes|<animate/.test(still))
      assert.ok(svg === renderCard(id,phase))
      const filter = svg.match(/<feColorMatrix[^>]+>/)?.[0]
      assert.ok(filter && still.includes(filter))
      settings.add(filter)
      for (const card of [svg,still]) {
        const contents = card.replace(/base64,[^"]+/g, '')
        assert.doesNotMatch(contents, /<script|href="https?:|NaN|undefined/)
        assert.match(contents, /viewBox="0 0 416 252"/)
        assert.equal((contents.match(/<text /g) || []).length, 3)
        const label = contents.slice(contents.indexOf('<text '))
        caption ??= label
        assert.equal(label,caption)
      }
    }
    assert.equal(settings.size, phases.length)
  }
})
