import { Grammar } from './grammar'

// Generic shift-reduce simulator for ACTION/GOTO tables
// ACTION: Record<state, Record<symbol, string>> where string is: 'sN' | 'rP' | 'acc'
// GOTO: Record<state, Record<nonterminal, state>>

export type ParseNode = { symbol: string; children: ParseNode[] }

export function simulateShiftReduce(grammar: Grammar, action: Record<number, Record<string, string>>, gotoTable: Record<number, Record<string, number>>, inputStr: string) {
  const tokens = inputStr.trim() === '' ? ['$'] : inputStr.split(/\s+/).filter(Boolean).concat(['$'])
  const stack: Array<number | string> = []
  stack.push(0)

  // parallel node stack for building parse tree (nodes only for symbols)
  const nodeStack: ParseNode[] = []

  const steps: Array<{ stack: Array<number | string>; input: string[]; action: string; parseTree?: ParseNode | null }> = []

  let stepCount = 0
  while (true) {
    const state = stack[stack.length - 1] as number
    const look = tokens[0]
    const actRow = action[state] || {}
    const act = actRow[look]
    // capture tree snapshot (root if single node present)
    const root = nodeStack.length === 0 ? null : nodeStack[0]
    steps.push({ stack: [...stack], input: [...tokens], action: act || `error: no action for state ${state}, symbol ${look}`, parseTree: root })
    if (!act) break
    if (act === 'acc' || act === 'ACC' || act === 'accept') {
      steps[steps.length-1].action = 'accept'
      // root of parse tree should be the single node on nodeStack
      steps[steps.length-1].parseTree = nodeStack.length > 0 ? nodeStack[0] : null
      break
    }
    if (act[0] === 's') {
      // shift
      const to = parseInt(act.slice(1), 10)
      const tok = tokens.shift()!
      // push token and state
      stack.push(tok)
      stack.push(to)
      // push leaf node
      nodeStack.unshift({ symbol: tok, children: [] })
      stepCount++
      continue
    }
    if (act[0] === 'r') {
      const prodIdx = parseInt(act.slice(1), 10)
      const prod = grammar.productions[prodIdx]
      const rhsLen = prod.rhs.length === 1 && prod.rhs[0] === 'ε' ? 0 : prod.rhs.length
      // pop 2 * rhsLen items from stack
      for (let i = 0; i < rhsLen * 2; i++) stack.pop()
      const curState = stack[stack.length - 1] as number
      // build node: pop rhsLen nodes from nodeStack (they were pushed as leaves in reverse order)
      const children: ParseNode[] = []
      for (let i = 0; i < rhsLen; i++) {
        const nd = nodeStack.shift()!
        children.push(nd)
      }
      // children were collected left-to-right? We shift from front which has last-shifted token at index 0
      // Reverse to restore left-to-right order
      children.reverse()
      const newNode: ParseNode = { symbol: prod.lhs, children }
      // push new node onto nodeStack front
      nodeStack.unshift(newNode)

      stack.push(prod.lhs)
      const gotoState = gotoTable[curState] && gotoTable[curState][prod.lhs]
      if (gotoState === undefined) {
        steps[steps.length-1].action = `error: no goto from state ${curState} on ${prod.lhs}`
        break
      }
      stack.push(gotoState)
      steps[steps.length-1].action = `reduce by ${prod.lhs} -> ${prod.rhs.join(' ')}`
      steps[steps.length-1].parseTree = nodeStack.length > 0 ? nodeStack[0] : null
      stepCount++
      continue
    }
    steps[steps.length-1].action = `unknown action ${act}`
    break
  }

  return steps
}
