import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderMarkdown, slug } from './markdown'

const html = (md: string) => render(<div>{renderMarkdown(md)}</div>).container.innerHTML

describe('renderMarkdown', () => {
  it('renders headings with ids, paragraphs and inline marks', () => {
    const out = html('## What a voxel is\n\nA **voxel** is a `3D` pixel, see [BrainWeb](https://x.org).')
    expect(out).toContain('<h2 id="what-a-voxel-is">What a voxel is</h2>')
    expect(out).toContain('<strong>voxel</strong>')
    expect(out).toContain('<code>3D</code>')
    expect(out).toContain('<a href="https://x.org">BrainWeb</a>')
  })
  it('renders lists and fenced code without touching its contents', () => {
    const out = html('- one\n- two **b**\n\n1. first\n2. second\n\n```\na * b * c\n```')
    expect(out).toContain('<ul><li>one</li><li>two <strong>b</strong></li></ul>')
    expect(out).toContain('<ol><li>first</li><li>second</li></ol>')
    expect(out).toContain('<pre><code>a * b * c</code></pre>')
  })
  it('joins wrapped paragraph lines and never renders raw HTML', () => {
    const out = html('one\ntwo <b>x</b>')
    expect(out).toContain('<p>one two &lt;b&gt;x&lt;/b&gt;</p>')
  })
})

describe('slug', () => {
  it('makes stable ids', () => expect(slug('T1, T2 & PD: what differs?')).toBe('t1-t2-pd-what-differs'))
})
