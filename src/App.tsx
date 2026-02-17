import React, { useState } from 'react'
import GrammarEditor from './components/GrammarEditor'
import ParserDemo from './components/ParserDemo'
import { parseGrammar, computeFirstFollow, Grammar } from './parsers/grammar'

const defaultGrammar = `E -> T E'
E' -> + T E' | ε
T -> F T'
T' -> * F T' | ε
F -> ( E ) | id`

export default function App() {
  const [grammarText, setGrammarText] = useState(defaultGrammar)
  const [grammar, setGrammar] = useState<Grammar | null>(parseGrammar(defaultGrammar))

  function onUpdate(text: string) {
    setGrammarText(text)
    try {
      const g = parseGrammar(text)
      setGrammar(g)
    } catch (e) {
      setGrammar(null)
    }
  }

  const ff = grammar ? computeFirstFollow(grammar) : null

  return (
    <div className="app">
      <header className="topbar">ParseViz — Starter</header>
      <div className="container">
        <div className="left">
          <GrammarEditor text={grammarText} onChange={onUpdate} />
        </div>
        <div className="center">
          <ParserDemo grammar={grammar} firstFollow={ff} />
        </div>
      </div>
    </div>
  )
}
