export type Production = { lhs: string; rhs: string[] }
export type Grammar = { start: string; nonterminals: string[]; terminals: string[]; productions: Production[] }

function isNonTerminal(sym: string) {
  // Simple heuristic: uppercase or contains ' ' or '"' considered terminal otherwise nonterminal
  return /^[A-Z][A-Za-z0-9_']*$/.test(sym)
}

export function parseGrammar(text: string): Grammar {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const productions: Production[] = []
  const nonterminals = new Set<string>()
  const terminals = new Set<string>()

  for (const line of lines) {
    const parts = line.split('->')
    if (parts.length !== 2) throw new Error('Invalid production: ' + line)
    const lhs = parts[0].trim()
    nonterminals.add(lhs)
    const rhsRaw = parts[1].trim()
    const alts = rhsRaw.split('|').map(s => s.trim())
    for (const alt of alts) {
      const symbols = alt === 'ε' ? ['ε'] : alt.split(/\s+/).filter(Boolean)
      for (const s of symbols) {
        if (s === 'ε') continue
        if (/^[a-z0-9()+'-*\/]+$/i.test(s) && !isNonTerminal(s)) terminals.add(s)
        else if (isNonTerminal(s)) nonterminals.add(s)
        else terminals.add(s)
      }
      productions.push({ lhs, rhs: symbols })
    }
  }

  // remove any terminals that are also listed as nonterminals
  for (const n of nonterminals) terminals.delete(n)

  const start = productions[0].lhs
  return { start, nonterminals: Array.from(nonterminals), terminals: Array.from(terminals), productions }
}

export function computeFirstFollow(g: Grammar) {
  const FIRST = new Map<string, Set<string>>()
  const FOLLOW = new Map<string, Set<string>>()

  // initialize
  for (const A of g.nonterminals) {
    FIRST.set(A, new Set())
    FOLLOW.set(A, new Set())
  }
  for (const t of g.terminals) {
    FIRST.set(t, new Set([t]))
  }
  FIRST.set('ε', new Set(['ε']))

  // FIRST compute
  let changed = true
  while (changed) {
    changed = false
    for (const p of g.productions) {
      const A = p.lhs
      const firstA = FIRST.get(A)!
      const oldSize = firstA.size
      // for alpha
      if (p.rhs.length === 1 && p.rhs[0] === 'ε') {
        firstA.add('ε')
      } else {
        let nullable = true
        for (const sym of p.rhs) {
          const firstSym = FIRST.get(sym) || new Set([sym])
          for (const s of firstSym) if (s !== 'ε') firstA.add(s)
          if (!(firstSym.has('ε'))) { nullable = false; break }
        }
        if (nullable) firstA.add('ε')
      }
      if (firstA.size !== oldSize) changed = true
    }
  }

  // FOLLOW compute
  FOLLOW.get(g.start)!.add('$')
  changed = true
  while (changed) {
    changed = false
    for (const p of g.productions) {
      const A = p.lhs
      for (let i = 0; i < p.rhs.length; i++) {
        const B = p.rhs[i]
        if (!g.nonterminals.includes(B)) continue
        const followB = FOLLOW.get(B)!
        const oldSize = followB.size
        const beta = p.rhs.slice(i + 1)
        if (beta.length === 0) {
          // add FOLLOW(A)
          for (const s of FOLLOW.get(A)!) followB.add(s)
        } else {
          // add FIRST(beta) \ {ε}
          let allNullable = true
          for (const sym of beta) {
            const firstSym = FIRST.get(sym) || new Set([sym])
            for (const s of firstSym) if (s !== 'ε') followB.add(s)
            if (!firstSym.has('ε')) { allNullable = false; break }
          }
          if (allNullable) for (const s of FOLLOW.get(A)!) followB.add(s)
        }
        if (followB.size !== oldSize) changed = true
      }
    }
  }

  // Convert to plain object for UI
  const firstObj: Record<string,string[]> = {}
  const followObj: Record<string,string[]> = {}
  for (const [k, v] of FIRST) firstObj[k] = Array.from(v)
  for (const [k, v] of FOLLOW) followObj[k] = Array.from(v)

  return { FIRST: firstObj, FOLLOW: followObj }
}

// `computeFirstFollow` is exported above; no additional wrapper needed.
