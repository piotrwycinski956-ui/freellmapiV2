// @vitest-environment jsdom
// The two pieces every page now opens with: the header block and the
// chart-sized empty state. Their contract is structural (what a screen reader
// finds first), so these tests pin the headings and the wording, not the CSS.
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { PageHeader } from './page-header'
import { ChartEmpty } from './chart-empty'

let root: Root
let container: HTMLDivElement

beforeAll(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})
beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('PageHeader', () => {
  it('renders the title as the page heading with its description', () => {
    act(() => root.render(<PageHeader title="Analytics" description="Request volume and latency." />))
    expect(container.querySelector('h1')?.textContent).toBe('Analytics')
    expect(container.textContent).toContain('Request volume and latency.')
  })

  it('keeps an optional eyebrow above the title and actions on the same row', () => {
    act(() => root.render(
      <PageHeader
        eyebrow="Routing"
        title="Models"
        actions={<button type="button">Add</button>}
        divider={false}
      />,
    ))
    const eyebrow = container.querySelector('p')!
    expect(eyebrow.textContent).toBe('Routing')
    expect(eyebrow.nextElementSibling?.tagName).toBe('H1')
    expect(container.querySelector('button')?.textContent).toBe('Add')
  })
})

describe('ChartEmpty', () => {
  it('states why the chart is empty', () => {
    act(() => root.render(<ChartEmpty label="No data yet" />))
    expect(container.textContent).toContain('No data yet')
    expect(container.querySelector('svg')).not.toBeNull()
  })
})
