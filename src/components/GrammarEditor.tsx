import React from 'react'
import { EXAMPLE_GRAMMARS } from '../exampleGrammars'

export default function GrammarEditor({ text, onChange }: { text: string; onChange: (s: string) => void }) {
  return (
    <div className="card">
      <h3>Grammar Editor</h3>
      <p className="small">Enter productions — one per line, use <code>→</code> and <code>|</code> for alternation.</p>
      
      <div style={{ marginBottom: 8 }}>
        <label className="small">Load Example: </label>
        <select 
          onChange={(e) => {
            const ex = EXAMPLE_GRAMMARS[e.target.value as keyof typeof EXAMPLE_GRAMMARS]
            if (ex) onChange(ex.code)
          }}
          style={{ marginLeft: 8, padding: 6, borderRadius: 6, fontSize: '12px' }}
        >
          <option value="">— Select an example —</option>
          {Object.entries(EXAMPLE_GRAMMARS).map(([key, ex]) => (
            <option key={key} value={key}>{ex.name}</option>
          ))}
        </select>
      </div>

      <textarea
        className="grammar"
        value={text}
        onChange={e => onChange(e.target.value)}
        placeholder="E -> E + T | T
T -> T * F | F
F -> ( E ) | id"
      />
      <div style={{ marginTop: 8 }}>
        <button onClick={() => onChange(text)}>Apply Grammar</button>
      </div>
    </div>
  )
}
