import { Grammar } from './grammar'
import { buildLL1Table } from './ll1'

// Simulate recursive-descent using the LL(1) table to choose productions
// Produces steps showing the call stack and actions
export function simulateRecursiveDescent(grammar: Grammar, firstFollow: any, input: string) {
  const ll1 = buildLL1Table(grammar, firstFollow)
  const table = ll1.table
  const tokens = input.trim() === '' ? ['$'] : input.split(/\s+/).filter(Boolean).concat(['$'])
  const steps: Array<{ callStack: string[]; remainingInput: string[]; action: string }>= []

  // We'll simulate the recursive process with an explicit stack of frames
  type Frame = { nt: string; prodIdx?: number; state?: 'start' | 'after' }
  const callStack: Frame[] = []

  function push(nt: string) { callStack.push({ nt, state: 'start' }) }
  function pop() { callStack.pop() }

  // start
  push(grammar.start)

  while (callStack.length > 0) {
    const top = callStack[callStack.length - 1]
    const look = tokens[0]
    steps.push({ callStack: callStack.map(f => f.nt), remainingInput: [...tokens], action: '' })

    if (!table[top.nt]) { steps[steps.length-1].action = `error: no table row for ${top.nt}`; break }
    const entry = table[top.nt][look]
    if (entry === undefined) { steps[steps.length-1].action = `error: no table entry for ${top.nt}, ${look}`; break }
    if (Array.isArray(entry)) { steps[steps.length-1].action = `conflict: ${entry.join(',')}`; break }
    if (typeof entry !== 'number') { steps[steps.length-1].action = `error: invalid entry type`; break }
    const prod = grammar.productions[entry]
    steps[steps.length-1].action = `${top.nt} -> ${prod.rhs.join(' ')}`

    // pop current nonterminal (simulate entering function and expanding)
    pop()
    // push RHS symbols in reverse as frames for nonterminals, or consume terminals immediately
    if (!(prod.rhs.length === 1 && prod.rhs[0] === 'ε')) {
      for (let i = prod.rhs.length - 1; i >= 0; i--) {
        const sym = prod.rhs[i]
        if (grammar.nonterminals.includes(sym)) push(sym)
        else {
          // terminal: must match input lookahead
          if (tokens[0] === sym) {
            tokens.shift()
            // record a tiny step for the matched terminal
            steps.push({ callStack: callStack.map(f => f.nt), remainingInput: [...tokens], action: `match ${sym}` })
          } else {
            steps.push({ callStack: callStack.map(f => f.nt), remainingInput: [...tokens], action: `error: expected ${sym} but found ${tokens[0]}` })
            return steps
          }
        }
      }
    }
  }

  // when stack empty, check input
  if (tokens.length === 1 && tokens[0] === '$') steps.push({ callStack: [], remainingInput: [...tokens], action: 'accept' })
  else steps.push({ callStack: [], remainingInput: [...tokens], action: 'error: input not fully consumed' })

  return steps
}
