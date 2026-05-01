"""
Knowledge Base for Wumpus World
================================
Propositional logic Knowledge Base using CNF clauses.
Supports TELL (add knowledge) and ASK (query using Resolution Refutation).

Literal Convention:
    Positive literal: "P_0_1" means "There IS a pit at (0,1)"
    Negative literal: "~P_0_1" means "There is NO pit at (0,1)"

    P_r_c = Pit at (r, c)
    W_r_c = Wumpus at (r, c)
"""

from typing import List, Set, Tuple, Optional, FrozenSet
from resolution import resolution_refutation


# Type aliases for clarity
Literal = str                       # e.g., "P_0_1" or "~P_0_1"
Clause = FrozenSet[Literal]         # A disjunction of literals (set for deduplication)


def negate_literal(literal: Literal) -> Literal:
    """Negate a literal. ~P becomes P, P becomes ~P."""
    if literal.startswith("~"):
        return literal[1:]
    return f"~{literal}"


def make_clause(*literals: Literal) -> Clause:
    """Create a clause (frozenset) from literals."""
    return frozenset(literals)


class KnowledgeBase:
    """
    Propositional Logic Knowledge Base for Wumpus World.

    Stores clauses in CNF (Conjunctive Normal Form).
    Uses Resolution Refutation for entailment queries.
    """

    def __init__(self):
        """Initialize an empty Knowledge Base."""
        self.clauses: Set[Clause] = set()
        self.total_inference_steps: int = 0

    def tell(self, clause: Clause) -> None:
        """
        Add a clause to the Knowledge Base.

        A clause is a frozenset of literals representing a disjunction.
        Example: frozenset({"P_0_1", "P_1_0"}) means (P_0_1 ∨ P_1_0)

        Args:
            clause: A frozenset of literal strings
        """
        # Don't add tautologies (clause containing both P and ~P)
        if self._is_tautology(clause):
            return

        # Don't add empty clauses
        if not clause:
            return

        # Don't add duplicate clauses
        if clause in self.clauses:
            return

        # Subsumption: remove clauses that are supersets of the new clause
        # (the new clause is more specific/stronger)
        subsumed = {c for c in self.clauses if clause.issubset(c)}
        self.clauses -= subsumed

        # Don't add if an existing clause subsumes the new one
        for c in self.clauses:
            if c.issubset(clause):
                return

        self.clauses.add(clause)

    def tell_literal(self, literal: Literal) -> None:
        """Add a single literal as a unit clause."""
        self.tell(make_clause(literal))

    def tell_percepts(self, row: int, col: int, percepts: dict, adjacent: List[Tuple[int, int]]) -> None:
        """
        Tell the KB about percepts observed at a given cell.

        This encodes the percept rules into propositional clauses:
        - No breeze → ¬P for all adjacent cells
        - Breeze → P in at least one adjacent cell
        - No stench → ¬W for all adjacent cells
        - Stench → W in at least one adjacent cell

        Args:
            row: Agent's current row
            col: Agent's current column
            percepts: Dict with "breeze", "stench", "glitter" booleans
            adjacent: List of (row, col) tuples for adjacent cells
        """
        # The current cell is safe (agent is alive here)
        self.tell_literal(f"~P_{row}_{col}")
        self.tell_literal(f"~W_{row}_{col}")

        if not percepts["breeze"]:
            # No breeze → NO pit in ANY adjacent cell
            for ar, ac in adjacent:
                self.tell_literal(f"~P_{ar}_{ac}")
        else:
            # Breeze → at least one adjacent cell has a pit
            # (P_adj1 ∨ P_adj2 ∨ ... ∨ P_adjN)
            pit_literals = [f"P_{ar}_{ac}" for ar, ac in adjacent]
            self.tell(make_clause(*pit_literals))

        if not percepts["stench"]:
            # No stench → NO wumpus in ANY adjacent cell
            for ar, ac in adjacent:
                self.tell_literal(f"~W_{ar}_{ac}")
        else:
            # Stench → at least one adjacent cell has wumpus
            # (W_adj1 ∨ W_adj2 ∨ ... ∨ W_adjN)
            wumpus_literals = [f"W_{ar}_{ac}" for ar, ac in adjacent]
            self.tell(make_clause(*wumpus_literals))

    def ask_safe(self, row: int, col: int) -> dict:
        """
        Ask the KB whether cell (row, col) is safe.

        A cell is safe if:
        1. KB ⊨ ¬P_row_col  (no pit proven)
        2. KB ⊨ ¬W_row_col  (no wumpus proven)

        Uses Resolution Refutation for each query.

        Args:
            row: Target row
            col: Target column

        Returns:
            Dictionary with:
            - is_safe: True if BOTH no-pit and no-wumpus are entailed
            - no_pit: Result of pit query
            - no_wumpus: Result of wumpus query
            - inference_steps: Total inference steps used
            - pit_details: Detailed resolution result for pit query
            - wumpus_details: Detailed resolution result for wumpus query
        """
        clauses_list = list(self.clauses)

        # Query 1: Is there no pit? (prove ¬P_row_col)
        pit_query = f"~P_{row}_{col}"
        pit_result = resolution_refutation(clauses_list, pit_query)

        # Query 2: Is there no wumpus? (prove ¬W_row_col)
        wumpus_query = f"~W_{row}_{col}"
        wumpus_result = resolution_refutation(clauses_list, wumpus_query)

        total_steps = pit_result["inference_steps"] + wumpus_result["inference_steps"]
        self.total_inference_steps += total_steps

        is_safe = pit_result["entailed"] and wumpus_result["entailed"]

        return {
            "is_safe": is_safe,
            "no_pit": pit_result["entailed"],
            "no_wumpus": wumpus_result["entailed"],
            "inference_steps": total_steps,
            "pit_details": pit_result,
            "wumpus_details": wumpus_result,
        }

    def ask_dangerous(self, row: int, col: int) -> dict:
        """
        Ask the KB whether cell (row, col) is DEFINITELY dangerous.

        A cell is dangerous if:
        1. KB ⊨ P_row_col  (pit is proven), OR
        2. KB ⊨ W_row_col  (wumpus is proven)

        Args:
            row: Target row
            col: Target column

        Returns:
            Dictionary with danger assessment
        """
        clauses_list = list(self.clauses)

        # Query: Is there a pit?
        pit_query = f"P_{row}_{col}"
        pit_result = resolution_refutation(clauses_list, pit_query)

        # Query: Is there a wumpus?
        wumpus_query = f"W_{row}_{col}"
        wumpus_result = resolution_refutation(clauses_list, wumpus_query)

        total_steps = pit_result["inference_steps"] + wumpus_result["inference_steps"]
        self.total_inference_steps += total_steps

        is_dangerous = pit_result["entailed"] or wumpus_result["entailed"]

        return {
            "is_dangerous": is_dangerous,
            "has_pit": pit_result["entailed"],
            "has_wumpus": wumpus_result["entailed"],
            "inference_steps": total_steps,
        }

    @property
    def size(self) -> int:
        """Return the number of clauses in the KB."""
        return len(self.clauses)

    def _is_tautology(self, clause: Clause) -> bool:
        """Check if a clause is a tautology (contains both P and ~P)."""
        for literal in clause:
            if negate_literal(literal) in clause:
                return True
        return False

    def get_all_clauses_readable(self) -> List[str]:
        """Return all clauses in a human-readable format for debugging."""
        result = []
        for clause in sorted(self.clauses, key=lambda c: len(c)):
            literals = sorted(clause)
            if len(literals) == 1:
                result.append(literals[0])
            else:
                result.append(f"({' ∨ '.join(literals)})")
        return result

    def __repr__(self) -> str:
        """String representation of the KB."""
        clauses_str = "\n  ".join(self.get_all_clauses_readable())
        return f"KB({self.size} clauses):\n  {clauses_str}"
