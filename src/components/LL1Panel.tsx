import React, { useState } from 'react'
import { Grammar } from '../parsers/grammar'
import { buildLL1Table, simulateLL1, LL1Table } from '../parsers/ll1'

export default function LL1Panel({ grammar, firstFollow }: { grammar: Grammar; firstFollow: any }) {
  const [input, setInput] = useState('id + id * id')
  const [table, setTable] = useState<LL1Table | null>(null)
  const [steps, setSteps] = useState<Array<any>>([])

  function onBuild() {
    const t = buildLL1Table(grammar, firstFollow)
    setTable(t)
    setSteps([])
  }

  function onRun() {
    if (!table) onBuild()
    const tbl = (table || buildLL1Table(grammar, firstFollow)).table
    const s = simulateLL1(grammar, tbl, input)
    setSteps(s)
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={input} onChange={e => setInput(e.target.value)} style={{ flex: 1, padding: 8, borderRadius: 6 }} />
        <button onClick={onBuild}>Build Table</button>
        <button onClick={onRun}>Run</button>
      </div>

      <div style={{ marginTop: 10 }}>
        <h4>LL(1) Table</h4>
        {table ? (
          <div className="table-container">
            <table className="parse-table">
              <thead>
                <tr>
                  <th>Nonterminal</th>
                  {/* collect all terminals present in table headers */}
                  {Array.from(new Set(Object.values(table.table).flatMap((r: any) => Object.keys(r)))).map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.keys(table.table).map(nt => (
                  <tr key={nt}>
                    <td><strong>{nt}</strong></td>
                    {Array.from(new Set(Object.values(table.table).flatMap((r: any) => Object.keys(r)))).map((term) => {
                      const entry = table.table[nt][term]
                      let display = ''
                      let cls = ''
                      if (entry === undefined || entry === null) display = ''
                      else if (Array.isArray(entry)) {
                        display = entry.map((idx: number) => `${grammar.productions[idx].lhs} → ${grammar.productions[idx].rhs.join(' ')}`).join(' | ')
                        cls = 'cell-conflict'
                      } else {
                        const idx = entry as number
                        display = `${grammar.productions[idx].lhs} → ${grammar.productions[idx].rhs.join(' ')}`
                      }
                      return <td key={term} className={`code ${cls}`}>{display}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="small">No table built yet.</div>}
      </div>

      <div style={{ marginTop: 12 }}>
        <h4>Run Steps</h4>
        <div style={{ maxHeight: 260, overflow: 'auto', background: '#001021', padding: 8, borderRadius: 6 }}>
          {steps.length === 0 && <div className="small">No run yet.</div>}
          {steps.map((st, i) => (
            <div key={i} style={{ padding: 6, borderBottom: '1px solid #082' }}>
              <div><strong>Step {i}</strong> — {st.action}</div>
              <div className="small">Stack: {st.stack.join(' ')}</div>
              <div className="small">Input: {st.input.join(' ')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
