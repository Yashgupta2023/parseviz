import { Grammar, Production } from './grammar'

export type Item = { lhs: string; rhs: string[]; dot: number }

function itemToString(it: Item) {
  return `${it.lhs}->${it.rhs.slice(0, it.dot).join(' ')}.${it.rhs.slice(it.dot).join(' ')}`
}

function itemsEqual(a: Item[], b: Item[]) {
  const sa = new Set(a.map(itemToString))
  const sb = new Set(b.map(itemToString))
  if (sa.size !== sb.size) return false
  for (const s of sa) if (!sb.has(s)) return false
  return true
}

function closure(items: Item[], grammar: Grammar): Item[] {
  const resMap = new Map<string, Item>()
  const queue: Item[] = items.slice()
  while (queue.length > 0) {
    const it = queue.shift()!
    const key = itemToString(it)
    if (resMap.has(key)) continue
    resMap.set(key, it)
    // symbol after dot
    const sym = it.rhs[it.dot]
    if (!sym) continue
    if (grammar.nonterminals.includes(sym)) {
      // add all productions of sym with dot at 0
      for (const p of grammar.productions) {
        if (p.lhs === sym) {
          const newIt: Item = { lhs: p.lhs, rhs: p.rhs.filter(r => r !== 'ε'), dot: 0 }
          const nk = itemToString(newIt)
          if (!resMap.has(nk)) queue.push(newIt)
        }
      }
    }
  }
  return Array.from(resMap.values())
}

function goto(items: Item[], symbol: string, grammar: Grammar): Item[] {
  const moved: Item[] = []
  for (const it of items) {
    if (it.rhs[it.dot] === symbol) {
      moved.push({ lhs: it.lhs, rhs: it.rhs, dot: it.dot + 1 })
    }
  }
  return closure(moved, grammar)
}

export function canonicalCollection(grammar: Grammar) {
  // augment grammar
  const startPrime = grammar.start + "'"
  const augmentedProd: Production = { lhs: startPrime, rhs: [grammar.start] }
  const prods = [augmentedProd].concat(grammar.productions)
  const g2: Grammar = { ...grammar, start: startPrime, productions: prods }

  const startItem: Item = { lhs: startPrime, rhs: [grammar.start], dot: 0 }
  const startClosure = closure([startItem], g2)

  const states: Item[][] = [startClosure]
  const transitions: Array<{ from: number; symbol: string; to: number }> = []

  for (let i = 0; i < states.length; i++) {
    const st = states[i]
    // collect all symbols that can appear after dot
    const symbols = new Set<string>()
    for (const it of st) {
      const sym = it.rhs[it.dot]
      if (sym) symbols.add(sym)
    }
    for (const sym of Array.from(symbols)) {
      const gto = goto(st, sym, g2)
      if (gto.length === 0) continue
      let found = -1
      for (let j = 0; j < states.length; j++) if (itemsEqual(states[j], gto)) { found = j; break }
      if (found === -1) { found = states.length; states.push(gto) }
      transitions.push({ from: i, symbol: sym, to: found })
    }
  }

  return { grammar: g2, states, transitions }
}

export function buildLR0Table(grammar: Grammar) {
  const coll = canonicalCollection(grammar)
  const states = coll.states
  const transitions = coll.transitions
  const action: Record<number, Record<string, string>> = {}
  const gotoTable: Record<number, Record<string, number>> = {}
  const conflicts: Array<{state:number, symbol:string, existing:string, added:string}> = []

  // map transitions for quick lookup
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
        // shift if terminal (we'll consider terminals as not in nonterminals list)
        if (!grammar.nonterminals.includes(sym)) {
          const to = transMap.get(`${i}::${sym}`)
          if (to !== undefined) action[i][sym] = `s${to}`
        } else {
          const to = transMap.get(`${i}::${sym}`)
          if (to !== undefined) gotoTable[i][sym] = to
        }
      } else {
        // dot at end -> reduce on ALL terminals (LR(0) characteristic)
        if (it.lhs === coll.grammar.start) {
          action[i]['$'] = 'acc'
        } else {
          // find production index in augmented grammar
          const prodIdx = coll.grammar.productions.findIndex(p => p.lhs === it.lhs && arraysEqual(p.rhs.filter(r=>r!=='ε'), it.rhs))
          if (prodIdx === -1) continue
          
          // In LR(0), reduces are on ALL terminals and $ (this is why conflicts are common)
          // Get all terminals from grammar
          const allTerminals = new Set(grammar.terminals)
          allTerminals.add('$')
          
          for (const terminal of allTerminals) {
            const prev = action[i][terminal]
            const val = `r${prodIdx}`
            if (prev && prev !== val) {
              // Detect shift-reduce or reduce-reduce conflict
              const existingType = prev.startsWith('s') ? 'shift' : (prev.startsWith('r') ? 'reduce' : 'other')
              conflicts.push({ state: i, symbol: terminal, existing: `${existingType} (${prev})`, added: `reduce (${val})` })
            }
            action[i][terminal] = val
          }
        }
      }
    }
  }

  return { collection: coll, action, goto: gotoTable, conflicts }
}

function arraysEqual(a: any[], b: any[]) { if (a.length !== b.length) return false; for (let i=0;i<a.length;i++) if (a[i]!==b[i]) return false; return true }
