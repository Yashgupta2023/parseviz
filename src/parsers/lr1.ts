import { Grammar, Production } from './grammar'

export type LR1Item = { lhs: string; rhs: string[]; dot: number; lookaheads: Set<string> }

function itemCoreKey(it: LR1Item) {
  return `${it.lhs}->${it.rhs.join(' ')}@${it.dot}`
}

function itemsEqual(a: LR1Item[], b: LR1Item[]) {
  if (a.length !== b.length) return false
  const ma = new Map<string, Set<string>>()
  for (const it of a) {
    const k = itemCoreKey(it)
    if (!ma.has(k)) ma.set(k, new Set())
    for (const la of it.lookaheads) ma.get(k)!.add(la)
  }
  const mb = new Map<string, Set<string>>()
  for (const it of b) {
    const k = itemCoreKey(it)
    if (!mb.has(k)) mb.set(k, new Set())
    for (const la of it.lookaheads) mb.get(k)!.add(la)
  }
  if (ma.size !== mb.size) return false
  for (const [k, sa] of ma) {
    const sb = mb.get(k)
    if (!sb) return false
    if (sa.size !== sb.size) return false
    for (const x of sa) if (!sb.has(x)) return false
  }
  return true
}

function getFIRSTMap(grammar: Grammar) {
  // compute using existing computeFirstFollow in grammar module to leverage FIRST implementation
  // lazy import to avoid circular dependency at module load
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { computeFirstFollow } = require('./grammar')
  const ff = computeFirstFollow(grammar)
  const FIRST = new Map<string, Set<string>>()
  for (const k of Object.keys(ff.FIRST)) FIRST.set(k, new Set(ff.FIRST[k]))
  return FIRST
}

function getFirstOfSequence(seq: string[], FIRST: Map<string, Set<string>>) {
  const res = new Set<string>()
  if (seq.length === 0) { res.add('ε'); return res }
  let nullablePrefix = true
  for (const sym of seq) {
    const firstSym = FIRST.get(sym) || new Set([sym])
    for (const s of firstSym) if (s !== 'ε') res.add(s)
    if (!firstSym.has('ε')) { nullablePrefix = false; break }
  }
  if (nullablePrefix) res.add('ε')
  return res
}

export function closureLR1(items: LR1Item[], grammar: Grammar) {
  const FIRST = getFIRSTMap(grammar)
  const res = new Map<string, LR1Item>()
  const queue = items.map(it => ({ lhs: it.lhs, rhs: it.rhs.slice(), dot: it.dot, lookaheads: new Set(it.lookaheads) }))

  while (queue.length > 0) {
    const it = queue.shift()!
    const core = `${it.lhs}->${it.rhs.join(' ')}@${it.dot}`
    // merge lookaheads if duplicate
    if (res.has(core)) {
      const existing = res.get(core)!
      let changed = false
      for (const la of it.lookaheads) if (!existing.lookaheads.has(la)) { existing.lookaheads.add(la); changed = true }
      if (!changed) continue
    } else {
      res.set(core, it)
    }

    const B = it.rhs[it.dot]
    if (!B) continue
    if (!grammar.nonterminals.includes(B)) continue

    const beta = it.rhs.slice(it.dot + 1)
    for (const p of grammar.productions) {
      if (p.lhs !== B) continue
      // compute lookahead set: FIRST(beta + a) for each a in it.lookaheads
      const newLook = new Set<string>()
      for (const a of it.lookaheads) {
        const seq = beta.concat([a])
        const firstSeq = getFirstOfSequence(seq, FIRST)
        for (const t of firstSeq) if (t !== 'ε') newLook.add(t)
      }
      if (newLook.size === 0) continue
      const newItem: LR1Item = { lhs: p.lhs, rhs: p.rhs.filter(r => r !== 'ε'), dot: 0, lookaheads: newSetFrom(newLook) }
      const key = `${newItem.lhs}->${newItem.rhs.join(' ')}@0`
      // enqueue
      queue.push(newItem)
    }
  }

  return Array.from(res.values())
}

function newSetFrom(s: Set<string>) { const r = new Set<string>(); for (const x of s) r.add(x); return r }

export function gotoLR1(items: LR1Item[], symbol: string, grammar: Grammar) {
  const moved: LR1Item[] = []
  for (const it of items) {
    if (it.rhs[it.dot] === symbol) {
      moved.push({ lhs: it.lhs, rhs: it.rhs, dot: it.dot + 1, lookaheads: new Set(it.lookaheads) })
    }
  }
  if (moved.length === 0) return []
  return closureLR1(moved, grammar)
}

export function canonicalCollectionLR1(grammar: Grammar) {
  // augment grammar
  const startPrime = grammar.start + "'"
  const augmentedProd: Production = { lhs: startPrime, rhs: [grammar.start] }
  const prods = [augmentedProd].concat(grammar.productions)
  const g2: Grammar = { ...grammar, start: startPrime, productions: prods }

  const startItem: LR1Item = { lhs: startPrime, rhs: [grammar.start], dot: 0, lookaheads: new Set(['$']) }
  const startClosure = closureLR1([startItem], g2)

  const states: LR1Item[][] = [startClosure]
  const transitions: Array<{ from: number; symbol: string; to: number }> = []

  for (let i = 0; i < states.length; i++) {
    const st = states[i]
    const symbols = new Set<string>()
    for (const it of st) {
      const sym = it.rhs[it.dot]
      if (sym) symbols.add(sym)
    }
    for (const sym of Array.from(symbols)) {
      const gto = gotoLR1(st, sym, g2)
      if (gto.length === 0) continue
      let found = -1
      for (let j = 0; j < states.length; j++) if (itemsEqual(states[j], gto)) { found = j; break }
      if (found === -1) { found = states.length; states.push(gto) }
      transitions.push({ from: i, symbol: sym, to: found })
    }
  }

  return { grammar: g2, states, transitions }
}

export function buildCLRTable(grammar: Grammar) {
  const coll = canonicalCollectionLR1(grammar)
  const states = coll.states
  const transitions = coll.transitions
  const action: Record<number, Record<string, string>> = {}
  const gotoTable: Record<number, Record<string, number>> = {}
  const conflicts: Array<{state:number, symbol:string, existing:string, added:string}> = []

  const transMap = new Map<string, number>()
  for (const t of transitions) transMap.set(`${t.from}::${t.symbol}`, t.to)

  for (let i = 0; i < states.length; i++) { action[i] = {}; gotoTable[i] = {} }

  for (let i = 0; i < states.length; i++) {
    const st = states[i]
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
        // reduce by production for each lookahead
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

  return { collection: coll, action, goto: gotoTable, conflicts }
}

function arraysEqual(a: any[], b: any[]) { if (a.length !== b.length) return false; for (let i=0;i<a.length;i++) if (a[i]!==b[i]) return false; return true }
