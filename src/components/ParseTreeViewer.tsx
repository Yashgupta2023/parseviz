import React from 'react'
import { ParseNode } from '../parsers/simulator'

type Props = { root: ParseNode | null | undefined }

export default function ParseTreeViewer({ root }: Props) {
  if (!root) return <div className="small">No parse tree.</div>

  function renderNode(node: ParseNode, depth: number = 0): JSX.Element {
    const isLeaf = node.children.length === 0
    return (
      <div key={node.symbol + depth} style={{ marginLeft: `${depth * 20}px`, padding: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="small" style={{ fontWeight: isLeaf ? 'normal' : 'bold', color: isLeaf ? '#7ef0eb' : '#cfeeea' }}>
            {node.symbol}
          </span>
        </div>
        {node.children.length > 0 && (
          <div style={{ borderLeft: '1px solid #0b2b2a', marginLeft: 8, paddingLeft: 8 }}>
            {node.children.map((child, i) => <div key={i}>{renderNode(child, depth + 1)}</div>)}
          </div>
        )}
      </div>
    )
  }

  return <div style={{ background: '#001021', padding: 8, borderRadius: 6 }}>{renderNode(root)}</div>
}
