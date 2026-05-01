"""
Resolution Refutation Engine
=============================
Implements Resolution Refutation for propositional logic.

Algorithm:
1. Negate the query
2. Add to KB clauses
3. Resolve pairs, count inference steps
4. Empty clause → entailed, No new clauses → not entailed
"""

from typing import List, Set, Dict, FrozenSet

Literal = str
Clause = FrozenSet[Literal]


def negate_literal(lit: Literal) -> Literal:
    """Negate a literal. ~P → P, P → ~P."""
    return lit[1:] if lit.startswith("~") else f"~{lit}"


def is_tautology(clause: Clause) -> bool:
    """Check if clause contains both L and ~L."""
    for lit in clause:
        if negate_literal(lit) in clause:
            return True
    return False


def resolve(c1: Clause, c2: Clause) -> List[Clause]:
    """Resolve two clauses on complementary literals."""
    resolvents = []
    for lit in c1:
        comp = negate_literal(lit)
        if comp in c2:
            new_c = (c1 - {lit}) | (c2 - {comp})
            if not is_tautology(new_c):
                resolvents.append(frozenset(new_c))
    return resolvents


def resolution_refutation(kb_clauses: List[Clause], query: Literal) -> Dict:
    """
    Resolution Refutation: check if KB entails query.

    Args:
        kb_clauses: KB clauses in CNF
        query: Literal to prove (e.g., "~P_0_1")

    Returns:
        {entailed: bool, inference_steps: int, empty_clause_found: bool, new_clauses_count: int}
    """
    inference_steps = 0
    negated_query = negate_literal(query)

    clauses: Set[Clause] = set()
    for c in kb_clauses:
        if c and not is_tautology(c):
            clauses.add(c)
    clauses.add(frozenset({negated_query}))

    max_iter = 10000
    for _ in range(max_iter):
        new_clauses: Set[Clause] = set()
        clist = list(clauses)
        n = len(clist)

        for i in range(n):
            for j in range(i + 1, n):
                for resolvent in resolve(clist[i], clist[j]):
                    inference_steps += 1
                    if len(resolvent) == 0:
                        return {"entailed": True, "inference_steps": inference_steps,
                                "empty_clause_found": True, "new_clauses_count": len(new_clauses)}
                    if resolvent not in clauses:
                        subsumed = any(ex.issubset(resolvent) for ex in clauses)
                        if not subsumed:
                            new_clauses.add(resolvent)

        if new_clauses.issubset(clauses):
            return {"entailed": False, "inference_steps": inference_steps,
                    "empty_clause_found": False, "new_clauses_count": 0}
        clauses |= new_clauses

    return {"entailed": False, "inference_steps": inference_steps,
            "empty_clause_found": False, "new_clauses_count": len(clauses)}
