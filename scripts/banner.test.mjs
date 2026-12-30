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
