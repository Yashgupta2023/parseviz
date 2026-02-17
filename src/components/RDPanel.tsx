import React, { useState } from 'react'
import { Grammar } from '../parsers/grammar'
import { simulateRecursiveDescent } from '../parsers/rd'

export default function RDPanel({ grammar, firstFollow }: { grammar: Grammar; firstFollow: any }) {
  const [input, setInput] = useState('id + id * id')
  const [steps, setSteps] = useState<Array<any>>([])

  function onRun() {
    const s = simulateRecursiveDescent(grammar, firstFollow, input)
    setSteps(s)
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={input} onChange={e => setInput(e.target.value)} style={{ flex: 1, padding: 8, borderRadius: 6 }} />
        <button onClick={onRun}>Run RD</button>
      </div>

      <div style={{ marginTop: 10 }}>
        <h4>RD Steps</h4>
        <div style={{ maxHeight: 260, overflow: 'auto', background: '#001021', padding: 8, borderRadius: 6 }}>
          {steps.length === 0 && <div className="small">No run yet.</div>}
          {steps.map((st, i) => (
            <div key={i} style={{ padding: 6, borderBottom: '1px solid #082' }}>
              <div><strong>Step {i}</strong> — {st.action}</div>
              <div className="small">Call Stack: {st.callStack.join(' > ') || '(empty)'}</div>
              <div className="small">Input: {st.remainingInput.join(' ')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
