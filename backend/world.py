"""
World Engine V4 — Fixed random placement, removed climb, simplified win
"""
import random
import time
from typing import Dict, List, Tuple, Optional

DIFFICULTY = {
    "easy":   {"pit_prob": 0.10},
    "medium": {"pit_prob": 0.20},
    "hard":   {"pit_prob": 0.30},
}

class World:
    DIRECTIONS = {
        "up": (-1, 0), "down": (1, 0),
        "left": (0, -1), "right": (0, 1),
    }

    def __init__(self, rows=4, cols=4, difficulty="medium", seed=None):
        if not (2 <= rows <= 10):
            raise ValueError(f"Rows must be 2-10, got {rows}")
        if not (2 <= cols <= 10):
            raise ValueError(f"Cols must be 2-10, got {cols}")
        if difficulty not in DIFFICULTY:
            raise ValueError(f"Difficulty must be easy/medium/hard")

        self.rows = rows
        self.cols = cols
        self.difficulty = difficulty
        self.pit_probability = DIFFICULTY[difficulty]["pit_prob"]

        # CRITICAL FIX: Always reseed for truly random placement
        if seed is not None:
            random.seed(seed)
        else:
            random.seed(int(time.time() * 1000000) % (2**32))

        self.grid = [["E" for _ in range(cols)] for _ in range(rows)]

        self.agent_pos = (0, 0)
        self.agent_alive = True
        self.has_arrow = True
        self.wumpus_alive = True
        self.game_over = False
        self.game_result = None
        self.score = 0
        self.move_count = 0
        self.visited = {(0, 0)}
        self.path = [(0, 0)]  # Track full path for visualization

        self._scream = False
        self._bump = False

        self._place_entities()

    def _place_entities(self):
        available = [(r, c) for r in range(self.rows) for c in range(self.cols) if (r, c) != (0, 0)]
        if len(available) < 2:
            raise ValueError("Grid too small")
        random.shuffle(available)

        wc = available.pop()
        self.grid[wc[0]][wc[1]] = "W"
        self.wumpus_pos = wc

        gc = available.pop()
        self.grid[gc[0]][gc[1]] = "G"
        self.gold_pos = gc

        for r, c in available:
            if random.random() < self.pit_probability:
                self.grid[r][c] = "P"

    def is_valid(self, row, col):
        return 0 <= row < self.rows and 0 <= col < self.cols

    def get_adjacent(self, row, col):
        adj = []
        for dr, dc in self.DIRECTIONS.values():
            nr, nc = row + dr, col + dc
            if self.is_valid(nr, nc):
                adj.append((nr, nc))
        return adj

    def percepts(self, row, col):
        if not self.is_valid(row, col):
            raise ValueError(f"Invalid position ({row}, {col})")
        adj = self.get_adjacent(row, col)
        breeze = any(self.grid[r][c] == "P" for r, c in adj)
        stench = any(self.grid[r][c] == "W" for r, c in adj) if self.wumpus_alive else False
        glitter = self.grid[row][col] == "G"
        return {
            "breeze": breeze, "stench": stench, "glitter": glitter,
            "scream": self._scream, "bump": self._bump,
        }

    def move_agent(self, direction):
        if self.game_over:
            return {"success": False, "message": "Game is already over.", "status": self.game_result, "score": self.score}
        if direction not in self.DIRECTIONS:
            raise ValueError(f"Invalid direction '{direction}'")

        self.move_count += 1
        self.score -= 1
        self._scream = False
        self._bump = False

        dr, dc = self.DIRECTIONS[direction]
        nr, nc = self.agent_pos[0] + dr, self.agent_pos[1] + dc

        if not self.is_valid(nr, nc):
            self._bump = True
            return {
                "success": False, "message": f"Bump! Wall at {direction}.",
                "agent_position": list(self.agent_pos), "prev_position": list(self.agent_pos),
                "percepts": self.percepts(*self.agent_pos),
                "status": "playing", "score": self.score, "move_count": self.move_count,
            }

        prev_pos = list(self.agent_pos)
        self.agent_pos = (nr, nc)
        self.visited.add(self.agent_pos)
        self.path.append(self.agent_pos)
        cell = self.grid[nr][nc]

        if cell == "P":
            self.score -= 1000
            self.agent_alive = False
            self.game_over = True
            self.game_result = "dead"
            return {
                "success": True, "message": f"💀 Fell into a pit at ({nr},{nc})!",
                "agent_position": [nr, nc], "prev_position": prev_pos,
                "percepts": self.percepts(nr, nc),
                "status": "dead", "score": self.score, "move_count": self.move_count,
                "death_cause": "pit",
            }

        if cell == "W" and self.wumpus_alive:
            self.score -= 1000
            self.agent_alive = False
            self.game_over = True
            self.game_result = "dead"
            return {
                "success": True, "message": f"💀 Eaten by the Wumpus at ({nr},{nc})!",
                "agent_position": [nr, nc], "prev_position": prev_pos,
                "percepts": self.percepts(nr, nc),
                "status": "dead", "score": self.score, "move_count": self.move_count,
                "death_cause": "wumpus",
            }

        if cell == "G":
            self.score += 1000
            self.game_over = True
            self.game_result = "won"
            return {
                "success": True, "message": f"🏆 Found the GOLD at ({nr},{nc})! Victory!",
                "agent_position": [nr, nc], "prev_position": prev_pos,
                "percepts": self.percepts(nr, nc),
                "status": "won", "score": self.score, "move_count": self.move_count,
            }

        return {
            "success": True, "message": f"Moved to ({nr},{nc}).",
            "agent_position": [nr, nc], "prev_position": prev_pos,
            "percepts": self.percepts(nr, nc),
            "status": "playing", "score": self.score, "move_count": self.move_count,
        }

    def shoot(self, direction):
        if self.game_over:
            return {"success": False, "message": "Game over.", "status": self.game_result}
        if not self.has_arrow:
            return {"success": False, "message": "No arrow left!", "status": "playing", "score": self.score}
        if direction not in self.DIRECTIONS:
            raise ValueError(f"Invalid direction")

        self.has_arrow = False
        self.score -= 10
        self.move_count += 1
        self._scream = False

        dr, dc = self.DIRECTIONS[direction]
        r, c = self.agent_pos
        killed = False

        while True:
            r, c = r + dr, c + dc
            if not self.is_valid(r, c):
                break
            if (r, c) == self.wumpus_pos and self.wumpus_alive:
                self.wumpus_alive = False
                self._scream = True
                self.grid[r][c] = "E"
                killed = True
                break

        msg = "🎯 Wumpus killed! You hear a scream!" if killed else "Arrow missed. Silence."
        return {
            "success": True, "killed": killed, "message": msg,
            "agent_position": list(self.agent_pos),
            "percepts": self.percepts(*self.agent_pos),
            "status": "playing", "score": self.score,
            "move_count": self.move_count, "has_arrow": False,
        }

    def grid_state(self):
        grid_data = []
        for r in range(self.rows):
            row_data = []
            for c in range(self.cols):
                cell = {
                    "row": r, "col": c,
                    "visited": (r, c) in self.visited,
                    "is_agent": (r, c) == self.agent_pos,
                }
                if (r, c) in self.visited or self.game_over:
                    cell["content"] = self.grid[r][c]
                    cell["percepts"] = self.percepts(r, c)
                else:
                    cell["content"] = "unknown"
                    cell["percepts"] = None
                row_data.append(cell)
            grid_data.append(row_data)

        return {
            "rows": self.rows, "cols": self.cols, "grid": grid_data,
            "agent_position": list(self.agent_pos),
            "visited_count": len(self.visited),
            "total_cells": self.rows * self.cols,
            "score": self.score, "move_count": self.move_count,
            "has_arrow": self.has_arrow,
            "wumpus_alive": self.wumpus_alive,
            "difficulty": self.difficulty,
            "path": [list(p) for p in self.path],
        }

    def __repr__(self):
        lines = []
        for r in range(self.rows):
            row = ""
            for c in range(self.cols):
                if (r, c) == self.agent_pos: row += "[A] "
                else: row += f"[{self.grid[r][c]}] "
            lines.append(row.strip())
        return "\n".join(lines)
