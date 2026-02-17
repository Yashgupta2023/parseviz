import React, { useState } from 'react'
import { Grammar } from '../parsers/grammar'
import LL1Panel from './LL1Panel'
import RDPanel from './RDPanel'
import LR0Panel from './LR0Panel'
import SLRPanel from './SLRPanel'
import CLRPanel from './CLRPanel'
import LALRPanel from './LALRPanel'

export default function ParserDemo({ grammar, firstFollow }: { grammar: Grammar | null; firstFollow: any }) {
  if (!grammar) return (
    <div className="card">
      <h3>Parser Demo</h3>
      <p>Invalid grammar. Fix the editor input.</p>
    </div>
  )

  const [parserType, setParserType] = useState<'ll1'|'rd'|'lr0'|'slr'|'clr'|'lalr'>(() => {
    try { return (localStorage.getItem('parserType') as any) || 'll1' } catch { return 'll1' }
  })

  const descriptions: Record<string,string> = {
    ll1: 'LL(1) predictive parsing — builds an LL(1) table and simulates decisions.',
    rd: 'Recursive-descent (simulated) — shows call-stack and matched tokens.',
    lr0: 'LR(0) canonical collection and DFA viewer.',
    slr: 'SLR(1) table generation using FOLLOW sets and shift-reduce simulation.',
    clr: 'CLR (LR(1)) — canonical collection with lookahead and full LR(1) table.',
    lalr: 'LALR(1) — merged LR(1) kernels for compact tables (may have fewer states).'
  }

  function setAndStoreParser(p: any) { setParserType(p); try { localStorage.setItem('parserType', p) } catch {} }

  return (
    <div className="card">
      <h3>Parser Demo</h3>
      <p className="small">Start symbol: <strong>{grammar.start}</strong></p>

      <div style={{ marginBottom: 8 }}>
        <label className="small">Choose parser: </label>
        <select value={parserType} onChange={e => setAndStoreParser(e.target.value)} style={{ marginLeft: 8, padding: 6, borderRadius: 6 }}>
          <option value="ll1">LL(1) Predictive Parser</option>
          <option value="rd">Recursive Descent (Simulated)</option>
          <option value="lr0">LR(0) / DFA</option>
          <option value="slr">SLR(1)</option>
          <option value="clr">CLR / LR(1)</option>
          <option value="lalr">LALR(1)</option>
        </select>
        <div className="small" style={{ marginTop: 6 }}>{descriptions[parserType]}</div>
      </div>

      <div>
        <h4>Productions</h4>
        <ul>
          {grammar.productions.map((p, i) => (
            <li key={i}><code>{p.lhs} → {p.rhs.join(' ')}</code></li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <h4>FIRST sets</h4>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(firstFollow?.FIRST, null, 2)}</pre>
        </div>
        <div style={{ width: 260 }}>
          <h4>FOLLOW sets</h4>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(firstFollow?.FOLLOW, null, 2)}</pre>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        {parserType === 'll1' && (
          <div>
            <h4>LL(1) Demo</h4>
            <LL1Panel grammar={grammar} firstFollow={firstFollow} />
          </div>
        )}

        {parserType === 'rd' && (
          <div>
            <h4>Recursive Descent Demo</h4>
            <RDPanel grammar={grammar} firstFollow={firstFollow} />
          </div>
        )}

        {parserType === 'lr0' && (
          <div>
            <h4>LR(0) Demo</h4>
            <LR0Panel grammar={grammar} />
          </div>
        )}

        {parserType === 'slr' && (
          <div>
            <h4>SLR(1) Demo</h4>
            <SLRPanel grammar={grammar} firstFollow={firstFollow} />
          </div>
        )}

        {parserType === 'clr' && (
          <div>
            <h4>CLR (LR(1)) Demo</h4>
            <CLRPanel grammar={grammar} firstFollow={firstFollow} />
          </div>
        )}

        {parserType === 'lalr' && (
          <div>
            <h4>LALR(1) Demo</h4>
            <LALRPanel grammar={grammar} />
          </div>
        )}
      </div>

    </div>
  )
}
