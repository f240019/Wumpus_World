"""
Agent V4 — Removed climb/grab, simplified strategy, path tracking
"""
from typing import List, Tuple, Optional, Dict, Set
from collections import deque
from world import World
from kb import KnowledgeBase


class Agent:
    def __init__(self, world: World):
        self.world = world
        self.kb = KnowledgeBase()
        self.inference_log = []
        self.last_inference_steps = 0
        self.path_queue = deque()
        self._process_current_cell()

    def _process_current_cell(self):
        row, col = self.world.agent_pos
        percepts = self.world.percepts(row, col)
        adjacent = self.world.get_adjacent(row, col)
        self.kb.tell_percepts(row, col, percepts, adjacent)
        active = [k for k, v in percepts.items() if v and k not in ("bump", "scream")]
        self.inference_log.append({
            "cell": [row, col], "percepts": percepts,
            "kb_size": self.kb.size, "action": "observe",
            "details": f"At ({row},{col}): {', '.join(active) if active else 'clear'}",
        })

    def _get_frontier(self):
        frontier = set()
        for vr, vc in self.world.visited:
            for ar, ac in self.world.get_adjacent(vr, vc):
                if (ar, ac) not in self.world.visited:
                    frontier.add((ar, ac))
        return list(frontier)

    def _classify_frontier(self):
        frontier = self._get_frontier()
        classified = {"safe": [], "dangerous": [], "unknown": []}
        total_steps = 0
        for r, c in frontier:
            safety = self.kb.ask_safe(r, c)
            total_steps += safety["inference_steps"]
            if safety["is_safe"]:
                classified["safe"].append((r, c))
            else:
                danger = self.kb.ask_dangerous(r, c)
                total_steps += danger["inference_steps"]
                if danger["is_dangerous"]:
                    classified["dangerous"].append((r, c))
                else:
                    classified["unknown"].append((r, c))
        self.last_inference_steps = total_steps
        self.inference_log.append({
            "action": "classify",
            "safe": [list(c) for c in classified["safe"]],
            "dangerous": [list(c) for c in classified["dangerous"]],
            "unknown": [list(c) for c in classified["unknown"]],
            "inference_steps": total_steps,
            "details": f"Safe:{len(classified['safe'])} Unknown:{len(classified['unknown'])} Dangerous:{len(classified['dangerous'])}",
        })
        return classified

    def _bfs_path(self, start, target):
        if start == target: return []
        queue = deque([(start, [])])
        visited_bfs = {start}
        while queue:
            (cr, cc), path = queue.popleft()
            for direction, (dr, dc) in World.DIRECTIONS.items():
                nr, nc = cr + dr, cc + dc
                if not self.world.is_valid(nr, nc) or (nr, nc) in visited_bfs: continue
                new_path = path + [direction]
                if (nr, nc) == target: return new_path
                if (nr, nc) in self.world.visited:
                    visited_bfs.add((nr, nc))
                    queue.append(((nr, nc), new_path))
        return []

    def _should_shoot(self):
        if not self.world.has_arrow or not self.world.wumpus_alive: return None
        row, col = self.world.agent_pos
        percepts = self.world.percepts(row, col)
        if not percepts["stench"]: return None
        for direction, (dr, dc) in World.DIRECTIONS.items():
            r, c = row + dr, col + dc
            if self.world.is_valid(r, c) and (r, c) not in self.world.visited:
                safety = self.kb.ask_safe(r, c)
                if not safety["no_wumpus"]:
                    return direction
        return None

    def choose_action(self):
        pos = self.world.agent_pos

        # Shoot if stench detected
        shoot_dir = self._should_shoot()
        if shoot_dir:
            self.inference_log.append({"action": "decide", "details": f"Stench! Shooting {shoot_dir}"})
            return {"type": "shoot", "direction": shoot_dir}

        # Follow queued path
        if self.path_queue:
            return {"type": "move", "direction": self.path_queue.popleft()}

        classified = self._classify_frontier()

        # Priority 1: Safe frontier
        if classified["safe"]:
            best_path = None
            for target in classified["safe"]:
                path = self._bfs_path(pos, target)
                if path and (best_path is None or len(path) < len(best_path)):
                    best_path = path
            if best_path:
                self.inference_log.append({"action": "decide", "details": f"Moving to proven-safe cell ({len(best_path)} steps)"})
                for step in best_path[1:]: self.path_queue.append(step)
                return {"type": "move", "direction": best_path[0]}

        # Priority 2: Unknown (risk)
        if classified["unknown"]:
            best_path = None
            for target in classified["unknown"]:
                path = self._bfs_path(pos, target)
                if path and (best_path is None or len(path) < len(best_path)):
                    best_path = path
            if best_path:
                self.inference_log.append({"action": "decide", "details": f"Risk: unknown cell ({len(best_path)} steps)"})
                for step in best_path[1:]: self.path_queue.append(step)
                return {"type": "move", "direction": best_path[0]}

        return None

    def execute_action(self, action):
        if action is None: return None

        if action["type"] == "shoot":
            direction = action["direction"]
            result = self.world.shoot(direction)
            if result.get("killed"):
                for r in range(self.world.rows):
                    for c in range(self.world.cols):
                        self.kb.tell_literal(f"~W_{r}_{c}")
                self.inference_log.append({"action": "shoot", "details": f"Shot {direction} — KILLED!"})
            else:
                self.inference_log.append({"action": "shoot", "details": f"Shot {direction} — missed"})
            result["grid_state"] = self.world.grid_state()
            result["inference_steps"] = self.last_inference_steps
            result["total_inference_steps"] = self.kb.total_inference_steps
            result["kb_size"] = self.kb.size
            result["inference_log"] = self.inference_log[-5:]
            return result

        if action["type"] == "move":
            direction = action["direction"]
            safety_check = None
            dr, dc = World.DIRECTIONS[direction]
            tr, tc = self.world.agent_pos[0] + dr, self.world.agent_pos[1] + dc
            if self.world.is_valid(tr, tc):
                safety_check = self.kb.ask_safe(tr, tc)
                self.last_inference_steps = safety_check["inference_steps"]

            result = self.world.move_agent(direction)
            if result["success"] and self.world.agent_alive:
                self._process_current_cell()

            result["safety_check"] = safety_check
            result["inference_steps"] = self.last_inference_steps
            result["total_inference_steps"] = self.kb.total_inference_steps
            result["kb_size"] = self.kb.size
            result["grid_state"] = self.world.grid_state()
            result["inference_log"] = self.inference_log[-5:]
            return result

        return None

    def make_move(self, direction):
        return self.execute_action({"type": "move", "direction": direction})

    def step(self):
        if self.world.game_over: return None
        action = self.choose_action()
        if action is None: return None
        return self.execute_action(action)

    def auto_play(self):
        moves = []
        max_steps = self.world.rows * self.world.cols * 8
        for i in range(max_steps):
            if self.world.game_over: break
            action = self.choose_action()
            if action is None: break
            result = self.execute_action(action)
            if result is None: break
            moves.append({
                "move_number": i + 1, "action": action["type"],
                "direction": action.get("direction"),
                "position": result.get("agent_position"),
                "status": result.get("status"),
                "message": result.get("message"),
                "inference_steps": result.get("inference_steps", 0),
            })
            if self.world.game_over: break

        return {
            "moves": moves, "total_moves": len(moves),
            "result": self.world.game_result or "stuck",
            "total_inference_steps": self.kb.total_inference_steps,
            "kb_size": self.kb.size,
            "cells_visited": len(self.world.visited),
            "total_cells": self.world.rows * self.world.cols,
            "grid_state": self.world.grid_state(),
            "inference_log": self.inference_log[-10:],
        }
