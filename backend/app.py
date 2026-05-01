"""Flask API V4 — removed climb/grab endpoints"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from world import World
from agent import Agent

app = Flask(__name__)
CORS(app)
game_state = {"world": None, "agent": None}

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/new_game", methods=["POST"])
def new_game():
    data = request.get_json() or {}
    rows = int(data.get("rows", 4))
    cols = int(data.get("cols", 4))
    difficulty = data.get("difficulty", "medium")
    if not (2 <= rows <= 10) or not (2 <= cols <= 10):
        return jsonify({"error": "rows/cols must be 2-10"}), 400
    if difficulty not in ("easy", "medium", "hard"):
        return jsonify({"error": "difficulty must be easy/medium/hard"}), 400
    try:
        world = World(rows=rows, cols=cols, difficulty=difficulty)
        agent = Agent(world)
        game_state["world"] = world
        game_state["agent"] = agent
        return jsonify({
            "grid_size": [rows, cols], "agent_position": list(world.agent_pos),
            "percepts": world.percepts(*world.agent_pos),
            "grid_state": world.grid_state(),
            "kb_size": agent.kb.size, "status": "playing",
            "difficulty": difficulty, "has_arrow": True,
            "message": f"New {rows}×{cols} {difficulty} game started.",
            "inference_log": agent.inference_log[-3:],
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/move", methods=["POST"])
def move():
    if not game_state["agent"]:
        return jsonify({"error": "No game."}), 400
    data = request.get_json() or {}
    direction = data.get("direction")
    if direction not in ("up", "down", "left", "right"):
        return jsonify({"error": "Invalid direction"}), 400
    try:
        return jsonify(game_state["agent"].make_move(direction))
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/shoot", methods=["POST"])
def shoot():
    if not game_state["agent"]:
        return jsonify({"error": "No game."}), 400
    data = request.get_json() or {}
    direction = data.get("direction")
    if direction not in ("up", "down", "left", "right"):
        return jsonify({"error": "Invalid direction"}), 400
    try:
        return jsonify(game_state["agent"].execute_action({"type": "shoot", "direction": direction}))
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/step", methods=["POST"])
def step():
    if not game_state["agent"]:
        return jsonify({"error": "No game."}), 400
    try:
        result = game_state["agent"].step()
        if result is None:
            gs = game_state["world"].grid_state()
            return jsonify({
                "done": True, "result": game_state["world"].game_result or "stuck",
                "grid_state": gs, "message": "Auto-play complete.",
                "total_inference_steps": game_state["agent"].kb.total_inference_steps,
                "kb_size": game_state["agent"].kb.size,
                "inference_log": game_state["agent"].inference_log[-5:],
            })
        result["done"] = False
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/auto_play", methods=["POST"])
def auto_play():
    if not game_state["agent"]:
        return jsonify({"error": "No game."}), 400
    try:
        return jsonify(game_state["agent"].auto_play())
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)
