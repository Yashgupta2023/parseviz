import React from 'react'
import { Grammar } from '../parsers/grammar'

type Props = {
  grammar: Grammar,
  action: Record<number, Record<string, string>>,
  goto: Record<number, Record<string, number>>
}

export default function ParseTable({ grammar, action, goto }: Props) {
  // compute terminal headers from action map
  const termSet = new Set<string>()
  Object.keys(action).forEach(s => Object.keys(action[parseInt(s,10)] || {}).forEach(sym => termSet.add(sym)))
  termSet.add('$')
  // remove nonterminals accidentally present
  grammar.nonterminals.forEach(nt => termSet.delete(nt))
  const terms = Array.from(termSet).sort()

  const states = Object.keys(action).map(k => parseInt(k, 10)).sort((a,b) => a-b)

  return (
    <div className="table-container">
      <table className="parse-table">
        <thead>
          <tr>
            <th>State</th>
            {terms.map(t => <th key={t}>{t}</th>)}
            {grammar.nonterminals.map(nt => <th key={nt}>{nt}</th>)}
          </tr>
        </thead>
        <tbody>
          {states.map(sidx => (
            <tr key={sidx}>
              <td><strong>{sidx}</strong></td>
              {terms.map(t => {
                const entry = (action[sidx] && action[sidx][t]) || ''
                let disp = ''
                let cls = ''
                if (!entry) {
                  disp = ''
                } else if (entry.startsWith('s')) {
                  disp = `shift ${entry.slice(1)}`
                  cls = 'cell-shift'
                } else if (entry.startsWith('r')) {
                  const idx = parseInt(entry.slice(1), 10)
                  const prod = grammar.productions[idx]
                  if (prod) {
                    disp = `reduce: ${prod.lhs} → ${prod.rhs.join(' ')}`
                  } else {
                    disp = `reduce ${idx}`
                  }
                  cls = 'cell-reduce'
                } else if (entry === 'acc') {
                  disp = 'accept'
                  cls = 'cell-acc'
                }
                return <td key={t} className={`code ${cls}`} title={disp}>{disp}</td>
              })}

              {grammar.nonterminals.map(nt => (
                <td key={nt} className="code">{(goto[sidx] && goto[sidx][nt]) ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
