"""Tests V3 — Shoot, Grab, Climb, Step, Difficulty"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from world import World
from kb import KnowledgeBase, make_clause
from resolution import resolution_refutation, resolve, negate_literal
from agent import Agent

def sep(n): print(f"\n{'='*60}\n  {n}\n{'='*60}")

def test_resolution():
    sep("RESOLUTION ENGINE")
    assert negate_literal("P") == "~P"
    assert negate_literal("~P") == "P"
    r = resolve(frozenset({"P","Q"}), frozenset({"~P","R"}))
    assert frozenset({"Q","R"}) in r
    res = resolution_refutation([frozenset({"P"}), frozenset({"~P","Q"})], "Q")
    assert res["entailed"]
    res = resolution_refutation([frozenset({"P"})], "R")
    assert not res["entailed"]
    print("  ✅ All resolution tests passed")

def test_world():
    sep("WORLD ENGINE")
    w = World(4, 4, seed=42)
    assert w.agent_pos == (0,0)
    assert w.has_arrow == True
    assert w.wumpus_alive == True
    print(f"  ✅ World created\n     {repr(w).replace(chr(10), chr(10)+'     ')}")

    # Test shoot
    w2 = World(4, 4, seed=10)
    print(f"  Grid: {repr(w2).replace(chr(10), chr(10)+'     ')}")
    r = w2.shoot("right")
    assert w2.has_arrow == False
    print(f"  ✅ Shoot: {r['message']}, arrow gone: {not w2.has_arrow}")

    # Test grab
    w3 = World(2, 2, seed=5)
    print(f"  Grid: {repr(w3).replace(chr(10), chr(10)+'     ')}")
    r = w3.grab()
    assert r["success"] == False  # Not on gold
    print(f"  ✅ Grab on non-gold: {r['message']}")

    # Test climb
    w4 = World(2, 2, seed=5)
    r = w4.climb()
    assert r["success"] == True and r["status"] == "escaped"
    print(f"  ✅ Climb without gold: {r['message']}")

    # Test difficulty
    we = World(4, 4, difficulty="easy", seed=1)
    wh = World(4, 4, difficulty="hard", seed=1)
    pe = sum(1 for r in range(4) for c in range(4) if we.grid[r][c] == "P")
    ph = sum(1 for r in range(4) for c in range(4) if wh.grid[r][c] == "P")
    print(f"  ✅ Difficulty: Easy pits={pe}, Hard pits={ph}")

    # Test score
    w5 = World(4, 4, seed=100)
    w5.move_agent("right")
    assert w5.score == -1
    w5.shoot("up")
    assert w5.score == -11  # -1 move -10 shoot
    print(f"  ✅ Score after move+shoot: {w5.score}")

    print("\n  🎉 All World tests passed!")

def test_kb():
    sep("KB")
    kb = KnowledgeBase()
    kb.tell_percepts(0, 0, {"breeze": False, "stench": False, "glitter": False, "scream": False, "bump": False}, [(0,1),(1,0)])
    r = kb.ask_safe(0, 1)
    assert r["is_safe"]
    print(f"  ✅ KB safe query works")

    kb2 = KnowledgeBase()
    kb2.tell_percepts(0, 0, {"breeze": True, "stench": False, "glitter": False, "scream": False, "bump": False}, [(0,1),(1,0)])
    r = kb2.ask_safe(0, 1)
    assert not r["is_safe"]
    print(f"  ✅ KB breeze → not proven safe")
    print("\n  🎉 All KB tests passed!")

def test_agent_step():
    sep("AGENT STEP-BY-STEP")
    w = World(4, 4, seed=42)
    agent = Agent(w)
    print(f"  Grid:\n     {repr(w).replace(chr(10), chr(10)+'     ')}")

    steps = 0
    while steps < 30:
        result = agent.step()
        if result is None:
            print(f"  Step {steps+1}: DONE/STUCK")
            break
        steps += 1
        status = result.get("status", "?")
        msg = result.get("message", "?")
        print(f"  Step {steps}: {msg}")
        if w.game_over:
            break

    print(f"  Result: {w.game_result or 'stuck'}, Score: {w.score}")
    print(f"  ✅ Step-by-step works ({steps} steps)")
    print(f"  Inference log entries: {len(agent.inference_log)}")

def test_auto_play_stress():
    sep("AUTO-PLAY STRESS (10 games, 3 difficulties)")
    for diff in ["easy", "medium", "hard"]:
        results = {"won": 0, "dead": 0, "stuck": 0, "escaped": 0}
        for seed in range(1, 11):
            w = World(4, 4, difficulty=diff, seed=seed)
            agent = Agent(w)
            r = agent.auto_play()
            outcome = r["result"]
            results[outcome] = results.get(outcome, 0) + 1
        active = results.get("won",0) + results.get("dead",0) + results.get("escaped",0)
        print(f"  {diff:6s}: Won={results.get('won',0)} Dead={results.get('dead',0)} Escaped={results.get('escaped',0)} Stuck={results.get('stuck',0)} Active={active}/10")
        assert active >= 5, f"Too many stuck games on {diff}"

    print("\n  🎉 Auto-play stress test passed!")

if __name__ == "__main__":
    print("\n🧪 WUMPUS WORLD V3 — TEST SUITE")
    print("=" * 60)
    test_resolution()
    test_world()
    test_kb()
    test_agent_step()
    test_auto_play_stress()
    print("\n" + "=" * 60)
    print("  ✅✅✅ ALL V3 TESTS PASSED! ✅✅✅")
    print("=" * 60)
