import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BarChart, niceTicks } from './BarChart'

describe('BarChart', () => {
  it('draws no bar for a null value and labels the gap (AC-14, Review Focus 5)', () => {
    const { container } = render(<BarChart title="t" labels={['a', 'b', 'c']} values={[1, null, 3]} format={(v) => v.toFixed(1)} />)
    const bars = container.querySelectorAll('rect[data-bar]')
    expect(bars).toHaveLength(2)
    expect([...bars].map((b) => b.getAttribute('data-index'))).toEqual(['0', '2'])
    expect(container.querySelector('[data-missing="1"]')?.textContent).toBe('—')
    expect(container.querySelector('[aria-label="c: 3.0"]')).not.toBeNull()
  })
  it('marks only the highlighted bar', () => {
    const { container } = render(<BarChart title="t" labels={['a', 'b']} values={[1, 2]} highlight={1} format={String} />)
    expect(container.querySelectorAll('rect[data-highlight]')).toHaveLength(1)
  })
})

describe('niceTicks', () => {
  it('gives round ticks from 0 that top out at or above the maximum', () => {
    expect(niceTicks(12.1)).toEqual([0, 5, 10, 15])
    expect(niceTicks(0.121)).toEqual([0, 0.05, 0.1, 0.15])
    expect(niceTicks(580517)).toEqual([0, 200000, 400000, 600000])
  })
})
