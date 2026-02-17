import React, { useState } from 'react'
import { Grammar } from '../parsers/grammar'
import { canonicalCollection, buildLR0Table } from '../parsers/lr0'
import DFAViewer from './DFAViewer'
import ParseTable from './ParseTable'

export default function LR0Panel({ grammar }: { grammar: Grammar }) {
  const [collection, setCollection] = useState<any | null>(null)
  const [tables, setTables] = useState<any | null>(null)
  const [showStates, setShowStates] = useState(false)

  function onBuild() {
    const coll = canonicalCollection(grammar)
    setCollection(coll)
    const t = buildLR0Table(grammar)
    setTables(t)
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onBuild}>Build LR(0) Collection & Table</button>
      </div>

      {collection && (
        <div style={{ marginTop: 10 }}>
          {tables?.conflicts && tables.conflicts.length > 0 && (
            <div style={{ padding: 10, background: '#330000', border: '2px solid #ff6666', borderRadius: 6, marginBottom: 10 }}>
              <strong style={{ color: '#ffaaaa' }}>⚠ Conflicts Detected ({tables.conflicts.length})</strong>
              <div style={{ marginTop: 8, fontSize: 12 }}>
                {tables.conflicts.map((c: any, i: number) => (
                  <div key={i} style={{ color: '#ffdddd' }}>
                    State {c.state}, symbol '<strong>{c.symbol}</strong>': {c.existing} vs {c.added}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button onClick={() => setShowStates(!showStates)} style={{ marginBottom: 8 }}>
            {showStates ? 'Hide' : 'View'} States ({collection.states.length})
          </button>

          {showStates && (
            <div style={{ maxHeight: 220, overflow: 'auto', background: '#001021', padding: 8, borderRadius: 6, marginBottom: 10 }}>
              {collection.states.map((st: any, i: number) => (
                <div key={i} style={{ padding: 8, borderBottom: '1px solid #082' }}>
                  <div><strong>State {i}</strong></div>
                  <pre className="small" style={{ whiteSpace: 'pre-wrap' }}>{st.map((it: any) => `${it.lhs} -> ${it.rhs.slice(0,it.dot).join(' ')} . ${it.rhs.slice(it.dot).join(' ')}`).join('\n')}</pre>
                </div>
              ))}
            </div>
          )}

          <h4 style={{ marginTop: 8 }}>DFA Viewer</h4>
          <DFAViewer collection={collection} onNodeClick={(id) => { /* future: focus state */ }} />
        </div>
      )}

      {tables && (
        <div style={{ marginTop: 10 }}>
          <h4>LR(0) Parsing Table</h4>
          <ParseTable action={tables.action} goto={tables.goto} productions={collection.grammar.productions} terminals={collection.grammar.terminals} nonterminals={collection.grammar.nonterminals} />
        </div>
      )}
    </div>
  )
}
