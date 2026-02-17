import { Grammar, Production } from './grammar'

type LL1Table = {
  table: Record<string, Record<string, number | null | number[]>> // nonterminal -> terminal -> production index or null or array for conflicts
  conflicts: Array<{ nonterminal: string; terminal: string; existing: number | number[]; added: number }>
}

function setMapAdd<T>(map: Map<string, Set<T>>, key: string, value: T) {
  if (!map.has(key)) map.set(key, new Set())
  map.get(key)!.add(value)
}

function getFirstOfSequence(seq: string[], FIRST: Map<string, Set<string>>): Set<string> {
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

export function buildLL1Table(grammar: Grammar, firstFollow: { FIRST: Record<string,string[]>; FOLLOW: Record<string,string[]> }): LL1Table {
  const FIRST = new Map<string, Set<string>>()
  const FOLLOW = new Map<string, Set<string>>()
  for (const k of Object.keys(firstFollow.FIRST)) FIRST.set(k, new Set(firstFollow.FIRST[k]))
  for (const k of Object.keys(firstFollow.FOLLOW)) FOLLOW.set(k, new Set(firstFollow.FOLLOW[k]))

  const table: Record<string, Record<string, number | null | number[]>> = {}
  const conflicts: Array<{ nonterminal: string; terminal: string; existing: number | number[]; added: number }> = []

  for (const A of grammar.nonterminals) {
    table[A] = {}
  }

  grammar.productions.forEach((p, idx) => {
    const A = p.lhs
    const alpha = p.rhs.filter(r => r !== 'ε')
    const firstAlpha = getFirstOfSequence(p.rhs, FIRST)
    for (const a of Array.from(firstAlpha)) {
      if (a !== 'ε') {
        const prev = table[A][a]
        if (prev === undefined || prev === null) table[A][a] = idx
        else {
          // conflict
          const existing = prev as number | number[]
          const arr = Array.isArray(existing) ? existing.concat(idx) : [existing, idx]
          table[A][a] = arr
          conflicts.push({ nonterminal: A, terminal: a, existing, added: idx })
        }
      }
    }
    if (firstAlpha.has('ε')) {
      const followA = Array.from(FOLLOW.get(A) || [])
      for (const b of followA) {
        const prev = table[A][b]
        if (prev === undefined || prev === null) table[A][b] = idx
        else {
          const existing = prev as number | number[]
          const arr = Array.isArray(existing) ? existing.concat(idx) : [existing, idx]
          table[A][b] = arr
          conflicts.push({ nonterminal: A, terminal: b, existing, added: idx })
        }
      }
    }
  })

  return { table, conflicts }
}

export function simulateLL1(grammar: Grammar, table: LL1Table['table'], input: string) {
  const tokens = input.trim() === '' ? ['$'] : input.split(/\s+/).filter(Boolean).concat(['$'])
  const stack: string[] = []
  stack.push('$')
  stack.push(grammar.start)

  const steps: Array<{ stack: string[]; input: string[]; action: string }> = []

  while (true) {
    const top = stack[stack.length - 1]
    const look = tokens[0]
    // snapshot
    steps.push({ stack: [...stack], input: [...tokens], action: '' })
    if (top === '$' && look === '$') { steps[steps.length -1].action = 'accept'; break }
    if (top === look && top !== '$') {
      stack.pop()
      tokens.shift()
      steps[steps.length -1].action = `match ${look}`
      continue
    }
    if (grammar.nonterminals.includes(top)) {
      const entry = table[top][look]
      if (entry === undefined) { steps[steps.length -1].action = `error: no table entry for ${top}, ${look}`; break }
      if (Array.isArray(entry)) { steps[steps.length -1].action = `conflict: ${entry.join(',')}`; break }
      const prodIdx = entry as number
      const prod = grammar.productions[prodIdx]
      steps[steps.length -1].action = `${top} -> ${prod.rhs.join(' ')}`
      stack.pop()
      // push RHS in reverse unless epsilon
      if (!(prod.rhs.length === 1 && prod.rhs[0] === 'ε')) {
        for (let i = prod.rhs.length - 1; i >= 0; i--) stack.push(prod.rhs[i])
      }
      continue
    }
    // top is terminal but not matching
    steps[steps.length -1].action = `error: unexpected symbol on stack ${top} vs ${look}`
    break
  }

  return steps
}

export type { LL1Table }
