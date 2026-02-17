import { Grammar } from './grammar'
import { canonicalCollection } from './lr0'

export function buildSLRTable(grammar: Grammar, firstFollow: { FIRST: Record<string,string[]>; FOLLOW: Record<string,string[]> }) {
  const coll = canonicalCollection(grammar)
  const states = coll.states
  const transitions = coll.transitions
  const action: Record<number, Record<string, string>> = {}
  const gotoTable: Record<number, Record<string, number>> = {}
  const conflicts: Array<{state:number, symbol:string, existing:string, added:string}> = []

  const transMap = new Map<string, number>()
  for (const t of transitions) transMap.set(`${t.from}::${t.symbol}`, t.to)

  for (let i = 0; i < states.length; i++) {
    action[i] = {}
    gotoTable[i] = {}
  }

  for (let i = 0; i < states.length; i++) {
    const st = states[i]
    for (const it of st) {
      const sym = it.rhs[it.dot]
      if (sym) {
        // if symbol is a terminal -> shift
        if (!grammar.nonterminals.includes(sym)) {
          const to = transMap.get(`${i}::${sym}`)
          if (to !== undefined) {
            const prev = action[i][sym]
            const val = `s${to}`
            if (prev && prev !== val) {
              conflicts.push({ state: i, symbol: sym, existing: prev, added: val })
            }
            action[i][sym] = val
          }
        } else {
          // goto
          const to = transMap.get(`${i}::${sym}`)
          if (to !== undefined) gotoTable[i][sym] = to
        }
      } else {
        // dot at end -> reduce
        if (it.lhs === coll.grammar.start) {
          action[i]['$'] = 'acc'
        } else {
          // find production index in augmented grammar
          const prodIdx = coll.grammar.productions.findIndex(p => {
            const rhsFiltered = p.rhs.filter(r => r !== 'ε')
            if (rhsFiltered.length !== it.rhs.length) return false
            for (let k = 0; k < rhsFiltered.length; k++) if (rhsFiltered[k] !== it.rhs[k]) return false
            return p.lhs === it.lhs
          })
          if (prodIdx === -1) continue
          const follows = firstFollow.FOLLOW[it.lhs] || []
          for (const a of follows) {
            const prev = action[i][a]
            const val = `r${prodIdx}`
            if (prev && prev !== val) {
              // Detect shift-reduce or reduce-reduce conflicts with clear labels
              const existingType = prev.startsWith('s') ? 'shift' : (prev.startsWith('r') ? 'reduce' : 'other')
              conflicts.push({ state: i, symbol: a, existing: `${existingType} (${prev})`, added: `reduce (${val})` })
            }
            action[i][a] = val
          }
        }
      }
    }
  }

  return { collection: coll, action, goto: gotoTable, conflicts }
}
