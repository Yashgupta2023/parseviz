import React, { useState } from 'react'
import { Grammar } from '../parsers/grammar'
import { buildSLRTable } from '../parsers/slr'
import { simulateShiftReduce } from '../parsers/simulator'
import ParseTable from './ParseTable'
import ParseTreeViewer from './ParseTreeViewer'

export default function SLRPanel({ grammar, firstFollow }: { grammar: Grammar; firstFollow: any }) {
  const [tables, setTables] = useState<any | null>(null)
  const [showStates, setShowStates] = useState(false)
  const [showTransitions, setShowTransitions] = useState(false)

  function onBuild() {
    const t = buildSLRTable(grammar, firstFollow)
    setTables(t)
    setShowStates(false)
    setShowTransitions(false)
  }

  const [input, setInput] = useState('id + id * id')
  const [simSteps, setSimSteps] = useState<any[]>([])
  const [currentStep, setCurrentStep] = useState(-1)

  function onRunSim() {
    if (!tables) onBuild()
    const t = tables || buildSLRTable(grammar, firstFollow)
    const simGrammar = t.collection.grammar || grammar
    const steps = simulateShiftReduce(simGrammar, t.action, t.goto, input)
    setSimSteps(steps)
    setCurrentStep(-1)
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onBuild}>Build SLR(1) Table</button>
      </div>

      {tables && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h4>SLR(1) Parsing Table ({tables.collection.states.length} states)</h4>
            <div style={{ fontSize: '12px', color: '#a8c0c0' }}>
              {tables.conflicts.length > 0 && <span style={{ color: '#fecaca' }}>⚠ {tables.conflicts.length} conflict(s)</span>}
            </div>
          </div>

          <ParseTable grammar={tables.collection.grammar} action={tables.action} goto={tables.goto} />

          {tables.conflicts.length > 0 && (
            <div style={{ marginTop: 12, background: '#1a0f0f', padding: 10, borderRadius: 6, border: '1px solid #fecaca' }}>
              <h5 style={{ color: '#fecaca', margin: '0 0 8px 0' }}>⚠ Conflicts Detected:</h5>
              {tables.conflicts.map((c: any, i: number) => (
                <div key={i} className="small" style={{ marginBottom: 6 }}>
                  <strong>State {c.state}, symbol `{c.symbol}`:</strong> {c.existing} vs {c.added}
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 8 }}>
            <button onClick={() => setShowStates(!showStates)} style={{ fontSize: '12px', padding: '4px 8px' }}>
              {showStates ? '▼' : '▶'} View States ({tables.collection.states.length})
            </button>
            {showStates && (
              <div style={{ maxHeight: 200, overflow: 'auto', background: '#001021', padding: 8, borderRadius: 6, marginTop: 6 }}>
                {tables.collection.states.map((st: any, i: number) => (
                  <div key={i} style={{ padding: 6, borderBottom: '1px solid #082', fontSize: '12px' }}>
                    <strong>State {i}:</strong>
                    <pre style={{ margin: '4px 0', whiteSpace: 'pre-wrap', fontSize: '11px' }}>
                      {st.map((it: any) => `${it.lhs} → ${it.rhs.slice(0,it.dot).join(' ')} . ${it.rhs.slice(it.dot).join(' ')}`).join('\n')}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <h4>Run Simulation</h4>
        <div style={{ display: 'flex', gap: 8 }}>
          <input 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            placeholder="e.g., id + id * id"
            style={{ flex: 1, padding: 8, borderRadius: 6 }} 
          />
          <button onClick={onRunSim}>Simulate</button>
        </div>

        {simSteps.length > 0 && (
          <div style={{ marginTop: 12, background: '#081216', padding: 10, borderRadius: 6 }}>
            <div style={{ marginBottom: 8, fontSize: '13px', color: '#7ef0eb' }}>
              <strong>Simulation Steps: {simSteps.length}</strong>
            </div>
            <div style={{ maxHeight: 300, overflow: 'auto' }}>
              {simSteps.map((st, i) => (
                <div 
                  key={i} 
                  onClick={() => setCurrentStep(i)}
                  style={{ 
                    padding: 8, 
                    marginBottom: 6, 
                    background: currentStep === i ? '#0b2b2a' : '#001021',
                    border: currentStep === i ? '1px solid #0ea5a4' : '1px solid #0b2b2a',
                    borderRadius: 4, 
                    cursor: 'pointer'
                  }}
                >
                  <div className="small"><strong>Step {i}</strong> — {st.action}</div>
                  <div className="small">Stack: {st.stack.join(' ')}</div>
                  <div className="small">Remaining: {st.input.join(' ')}</div>
                  {currentStep === i && st.parseTree && (
                    <div style={{ marginTop: 6 }}>
                      <h5 className="small">Parse Tree:</h5>
                      <ParseTreeViewer root={st.parseTree} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
