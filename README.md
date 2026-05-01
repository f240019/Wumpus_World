<div align="center">

```text
  _       __                                  _       __           __    __      ___    ____
 | |     / /_  ______ ___  ____  __  _______ | |     / /___  _____/ /___/ /     /   |  /  _/
 | | /| / / / / / __ `__ \/ __ \/ / / / ___/ | | /| / / __ \/ ___/ / __  /     / /| |  / /  
 | |/ |/ / /_/ / / / / / / /_/ / /_/ (__  )  | |/ |/ / /_/ / /  / / /_/ /     / ___ |_/ /   
 |__/|__/\__,_/_/ /_/ /_/ .___/\__,_/____/   |__/|__/\____/_/  /_/\__,_/     /_/  |_/___/   
                       /_/                                                                  
```
<img src="https://capsule-render.vercel.app/api?type=waving&color=1e293b&height=150&section=header&text=Propositional%20Logic%20Simulation&fontSize=30&fontColor=ffffff" width="100%" />

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#)
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](#)
[![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)](#)
[![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E)](#)
[![AI](https://img.shields.io/badge/AI-Resolution_Refutation-FF6F00?style=for-the-badge&logo=probot&logoColor=white)](#)

> **"Navigate the cave. Find the gold. Kill the Wumpus. Prove you are safe."**

</div>

<br/>

A stunning, highly-polished web simulation of the classic **Wumpus World** AI problem. Built with a **React (Vite)** frontend and a **Python Flask** backend, this project demonstrates a purely propositional logic AI agent using **Resolution Refutation** to mathematically guarantee its survival in a dangerous, dynamically generated cave.

---

## ✨ Outstanding Features

| 🧠 True AI Deduction | 💻 Premium Dashboard | 🎲 Dynamic Worlds |
|:---:|:---:|:---:|
| Relies purely on **Resolution Refutation** and a CNF Knowledge Base. No random guessing—only mathematical proof. | A dark-themed, glassmorphic 3-column UI featuring live metrics, an active inference log, and agent inventory. | Play anywhere from a tiny 2x2 grid to a massive 10x10 map with Easy, Medium, and Hard scaling rules. |

<br/>

### 🎯 Additional Highlights
- **⏯️ Auto-Play & Step Mode**: Watch the AI calculate safe paths at lightning speed, or step through the logic move-by-move to truly understand its reasoning engine.
- **🔊 Immersive Audio Engine**: Powered by a custom Web Audio API synthesizer. Experience spooky ambient cave hums, terrifying dissonant death screams, and triumphant victory arpeggios.
- **🕹️ Manual Override**: Don't want to watch? Grab the keyboard! Use your Arrow Keys/WASD to move, and press `F` to fire your single arrow to slay the Wumpus.

---

## 🛠️ Architecture & Tech Stack

<div align="center">

| Area | Technologies Used | Description |
| :--- | :--- | :--- |
| **Frontend** | ⚛️ React.js, Vite, Vanilla CSS | Handles the dynamic 3-column UI, grid rendering, glassmorphic styling, and Web Audio API synthesis. |
| **Backend** | 🐍 Python 3, Flask, CORS | Manages session states, map generation (seeds), and RESTful API endpoints. |
| **AI Engine** | 🧮 Propositional Logic, CNF | A fully custom reasoning engine utilizing the Conjunctive Normal Form to perform automated theorem proving. |

</div>

---

## 🚀 Quick Start Guide

Want to run this locally? It takes less than 2 minutes!

### 1️⃣ Start the Python Engine
Open your terminal, navigate to the `backend` folder, and run the Flask server:
```bash
cd backend
pip install -r requirements.txt
python app.py
```
*(Runs securely on `http://localhost:5000`)*

### 2️⃣ Start the React Interface
Open a second terminal window, go to the `frontend` folder, and spin up the Vite dev server:
```bash
cd frontend
npm install
npm run dev
```
*(Runs instantly on `http://localhost:3000`)*

---

## 🎮 How to Play

1. **Configure the Board**: Select your map size (up to 10x10) and difficulty (Easy/Medium/Hard).
2. **Start the Game**: Click `🎲 New Game`.
3. **Choose Your Path**:
   - Click `⏩ Instant` to let the AI solve the board immediately.
   - Click `⏯️ Step Play` to watch the AI deduce its moves one cell at a time.
   - Or, manually move using the **D-Pad** on screen. (Press `F` to toggle your bow!)

<br/>

<div align="center">
  <img src="https://img.shields.io/badge/Status-Completed-success?style=for-the-badge" />
  <p><i>Developed for Advanced Agentic Coding & Artificial Intelligence Coursework</i></p>
</div>
