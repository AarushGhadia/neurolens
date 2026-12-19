/**
 * A deliberately small Markdown renderer for our own content files (no library, no raw HTML):
 * ## / ### headings with ids, paragraphs, - and 1. lists, ``` fenced code, **bold**, *italic*, `code`, [links](url).
 */
import type { ReactNode } from 'react'

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).filter(Boolean).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (link) return <a key={i} href={link[2]}>{link[1]}</a>
    return part
  })
}

export function renderMarkdown(src: string): ReactNode[] {
  const lines = src.replace(/\r/g, '').split('\n')
  const out: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.startsWith('```')) {
      const body: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i])
      i++
      out.push(<pre key={out.length}><code>{body.join('\n')}</code></pre>)
      continue
    }
    const h = /^(#{2,3}) (.+)$/.exec(line)
    if (h) {
      const Tag = h[1].length === 2 ? 'h2' : 'h3'
      out.push(<Tag key={out.length} id={slug(h[2])}>{h[2]}</Tag>)
      i++
      continue
    }
    const listKind = /^- /.test(line) ? 'ul' : /^\d+\. /.test(line) ? 'ol' : null
    if (listKind) {
      const items: string[] = []
      const marker = listKind === 'ul' ? /^- / : /^\d+\. /
      while (i < lines.length && lines[i].trim()) {
        if (marker.test(lines[i])) items.push(lines[i].replace(marker, ''))
        else items[items.length - 1] += ' ' + lines[i].trim() // wrapped item
        i++
      }
      const List = listKind
      out.push(<List key={out.length}>{items.map((t, k) => <li key={k}>{inline(t)}</li>)}</List>)
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{2,3} |- |\d+\. |```)/.test(lines[i])) para.push(lines[i++].trim())
    out.push(<p key={out.length}>{inline(para.join(' '))}</p>)
  }
  return out
}

/** The ## headings of a Markdown source, for a contents list. */
export function headings(src: string): { id: string; text: string }[] {
  return [...src.matchAll(/^## (.+)$/gm)].map((m) => ({ id: slug(m[1]), text: m[1] }))
}
