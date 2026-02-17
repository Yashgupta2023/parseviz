import React, { useRef, useEffect } from 'react'
// @ts-ignore
import * as d3Lib from 'd3'

const d3 = d3Lib as any

export default function DFAViewer({ collection, onNodeClick }: { collection: any; onNodeClick?: (id: number) => void }) {
  const ref = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    if (!collection || !ref.current) return
    const svg = d3.select(ref.current)
    svg.selectAll('*').remove()

    const width = 800
    const height = 400

    const nodes = collection.states.map((s: any, i: number) => ({ id: i, label: `I${i}`, items: s }))
    const links = collection.transitions.map((t: any) => ({ source: t.from, target: t.to, label: t.symbol }))

    const g = svg.append('g')

    const link = g.selectAll('.link')
      .data(links)
      .enter().append('g')
      .attr('class', 'link')

    link.append('line')
      .attr('stroke', '#2b6b6b')
      .attr('stroke-width', 1.5)

    link.append('text')
      .attr('fill', '#9fd5d2')
      .attr('font-size', 10)
      .attr('dy', -4)
      .text((d: any) => d.label)

    const node = g.selectAll('.node')
      .data(nodes)
      .enter().append('g')
      .attr('class', 'node')
      .call(d3.drag()
        .on('start', (event: any, d: any) => {
          if (!event.active) (simulation as any).alphaTarget(0.3).restart()
          d.fx = d.x
          d.fy = d.y
        })
        .on('drag', (event: any, d: any) => {
          d.fx = event.x
          d.fy = event.y
        })
        .on('end', (event: any, d: any) => {
          if (!event.active) (simulation as any).alphaTarget(0)
          d.fx = null
          d.fy = null
        })
      )

    node.append('circle')
      .attr('r', 22)
      .attr('fill', '#08323a')
      .attr('stroke', '#0ea5a4')
      .attr('stroke-width', 1.5)
      .on('click', (_: any, d: any) => onNodeClick && onNodeClick(d.id))

    node.append('text')
      .attr('dy', 4)
      .attr('text-anchor', 'middle')
      .attr('fill', '#e6eef8')
      .attr('font-size', 12)
      .text((d: any) => d.label)

    // small tooltip for item count
    node.append('title').text((d: any) => `${d.items.length} items`)

    const simulation = d3.forceSimulation(nodes as any)
      .force('link', d3.forceLink(links as any).id((d: any) => d.id).distance(120))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))

    simulation.on('tick', () => {
      link.selectAll('line')
        .attr('x1', (d: any) => (d.source as any).x)
        .attr('y1', (d: any) => (d.source as any).y)
        .attr('x2', (d: any) => (d.target as any).x)
        .attr('y2', (d: any) => (d.target as any).y)

      link.selectAll('text')
        .attr('x', (d: any) => (((d.source as any).x + (d.target as any).x) / 2))
        .attr('y', (d: any) => (((d.source as any).y + (d.target as any).y) / 2))

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`)
    })

    // zoom
    svg.call(d3.zoom().on('zoom', (event: any) => {
      g.attr('transform', event.transform as any)
    }))

    return () => {
      simulation.stop()
    }
  }, [collection, onNodeClick])

  return (
    <div style={{ marginTop: 8 }}>
      <svg ref={ref} width="100%" height={420} style={{ borderRadius: 6, background: '#06121a' }} />
    </div>
  )
}
