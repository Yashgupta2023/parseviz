import { Grammar } from './grammar'
import { canonicalCollectionLR1, LR1Item } from './lr1'

// Build LALR by merging LR(1) states with identical kernels (cores without lookaheads)

function kernelKey(state: LR1Item[]) {
  // kernel: items with dot>0 or the start item
  const cores = state.filter(it => it.dot > 0 || it.lhs.endsWith("'"))
    .map(it => `${it.lhs}->${it.rhs.join(' ')}@${it.dot}`)
    .sort()
  return cores.join('|')
}

export function buildLALRTable(grammar: Grammar) {
  const coll = canonicalCollectionLR1(grammar)
  const groups = new Map<string, number[]>()
  for (let i = 0; i < coll.states.length; i++) {
    const key = kernelKey(coll.states[i])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(i)
  }

  // mapping old state -> new state id
  const stateMap = new Map<number, number>()
  const mergedStates: Array<LR1Item[]> = []
  for (const [key, arr] of groups.entries()) {
    const merged: Record<string, LR1Item> = {}
    for (const sidx of arr) {
      const st = coll.states[sidx]
      for (const it of st) {
        const core = `${it.lhs}->${it.rhs.join(' ')}@${it.dot}`
        if (!merged[core]) merged[core] = { lhs: it.lhs, rhs: it.rhs, dot: it.dot, lookaheads: new Set<string>() }
        for (const la of it.lookaheads) merged[core].lookaheads.add(la)
      }
    }
    const items = Object.values(merged)
    const newId = mergedStates.length
    mergedStates.push(items)
    for (const sidx of arr) stateMap.set(sidx, newId)
  }

  // build transitions between merged states
  const transitions: Array<{ from: number; symbol: string; to: number }> = []
  for (const t of coll.transitions) {
    const from = stateMap.get(t.from)!
    const to = stateMap.get(t.to)!
    if (from === undefined || to === undefined) continue
    transitions.push({ from, symbol: t.symbol, to })
  }

  // build ACTION/GOTO similar to CLR but on merged states
  const action: Record<number, Record<string, string>> = {}
  const gotoTable: Record<number, Record<string, number>> = {}
  const conflicts: Array<{state:number, symbol:string, existing:string, added:string}> = []

  // build transMap for merged transitions
  const transMap = new Map<string, number>()
  for (const t of transitions) transMap.set(`${t.from}::${t.symbol}`, t.to)

  for (let i = 0; i < mergedStates.length; i++) { action[i] = {}; gotoTable[i] = {} }

  for (let i = 0; i < mergedStates.length; i++) {
    const st = mergedStates[i]
    for (const it of st) {
      const sym = it.rhs[it.dot]
      if (sym) {
        if (!grammar.nonterminals.includes(sym)) {
          const to = transMap.get(`${i}::${sym}`)
          if (to !== undefined) action[i][sym] = `s${to}`
        } else {
          const to = transMap.get(`${i}::${sym}`)
          if (to !== undefined) gotoTable[i][sym] = to
        }
      } else {
        if (it.lhs === coll.grammar.start) {
          for (const la of it.lookaheads) action[i][la] = 'acc'
        } else {
          const prodIdx = coll.grammar.productions.findIndex(p => p.lhs === it.lhs && arraysEqual(p.rhs.filter(r=>r!=='ε'), it.rhs))
          if (prodIdx === -1) continue
          for (const la of it.lookaheads) {
            const val = `r${prodIdx}`
            const prev = action[i][la]
            if (prev && prev !== val) {
              // Detect shift-reduce or reduce-reduce conflicts with clear labels
              const existingType = prev.startsWith('s') ? 'shift' : (prev.startsWith('r') ? 'reduce' : 'other')
              conflicts.push({ state: i, symbol: la, existing: `${existingType} (${prev})`, added: `reduce (${val})` })
            }
            action[i][la] = val
          }
        }
      }
    }
  }

  return { collection: { grammar: coll.grammar, states: mergedStates, transitions }, action, goto: gotoTable, conflicts }
}

function arraysEqual(a: any[], b: any[]) { if (a.length !== b.length) return false; for (let i=0;i<a.length;i++) if (a[i]!==b[i]) return false; return true }
