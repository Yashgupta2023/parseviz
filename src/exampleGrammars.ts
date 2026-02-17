export const EXAMPLE_GRAMMARS = {
  simple: {
    name: 'Simple Expression',
    description: 'Basic arithmetic: E → E + T | T',
    code: `E -> E + T | T
T -> T * F | F
F -> ( E ) | id`
  },
  unambiguous: {
    name: 'Unambiguous Arithmetic',
    description: 'Precedence: *, +, →',
    code: `E -> E + T | T
T -> T * F | F
F -> ( E ) | id`
  },
  assignment: {
    name: 'Assignment',
    description: 'Variable assignment with expressions',
    code: `S -> id = E | E
E -> E + E | E * E | ( E ) | id | num`
  },
  simple_list: {
    name: 'Simple List',
    description: 'Lists and elements',
    code: `L -> L , id | id`
  },
  if_else: {
    name: 'If-Else Stmt',
    description: 'Simple statement parsing',
    code: `S -> if E then S else S | a
E -> b`
  }
}
