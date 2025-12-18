# HF-GraphTrainer 🪄

<div align="center">

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white)
![Hugging Face](https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-Skills-yellow?style=for-the-badge)

**A ComfyUI-style node editor for orchestrating LLM Fine-Tuning pipelines.**  
*Design workflows visually. Generate code instantly. Train effortlessly.*

</div>

---

## 📖 Table of Contents
- [What is HF-GraphTrainer?](#-what-is-hf-graphtrainer)
- [Why We Built This](#-the-philosophy-why-nodes)
- [Features](#-key-features)
- [How It Works](#-how-it-works)
- [What Remains for Production](#-the-gap-what-remains-to-be-fully-functional)
- [Installation](#-getting-started)

---

## 🤖 What is HF-GraphTrainer?

**HF-GraphTrainer** is a visual IDE for fine-tuning Large Language Models (LLMs). Instead of wrestling with complex YAML configuration files, CLI arguments, or disjointed Python scripts, you utilize a node-based interface to design your training pipeline.

It integrates with an AI Agent (simulated as "Claude Code") to interpret your visual graph and generate production-ready **Hugging Face TRL (Transformer Reinforcement Learning)** scripts. It bridges the gap between high-level architectural intent and low-level execution code.

---

## 🧠 The Philosophy: Why Nodes?

Generative AI workflows are becoming increasingly complex DAGs (Directed Acyclic Graphs).
*   **Inference** solved this with tools like **ComfyUI**, allowing users to pipe latents into VAEs and Samplers visually.
*   **Training** is even more complex: *Base Model -> Tokenizer -> Dataset Formatting -> SFT -> Merge Adapters -> DPO -> GGUF Conversion.*

**We believe that:**
1.  **Visual > Textual:** Seeing the flow of data from a dataset to a trainer node reduces logical errors.
2.  **Topology is Logic:** The connection between nodes *is* the code. Connecting a model to an SFT node implies a specific set of import statements and parameter configurations.
3.  **Agents need Context:** An AI agent writes better code when provided with a structured JSON representation of a graph rather than a vague text prompt.

---

## ✨ Key Features

*   **🎨 Infinite Canvas:** A React Flow-powered drag-and-drop interface styled after the popular "Dark Modern" IDE aesthetic.
*   **🧩 Modular Nodes:**
    *   **Model:** Select base models (e.g., Qwen, Llama, Mistral).
    *   **Dataset:** Input HF Dataset IDs (supports Instruction, Preference, and text types).
    *   **Trainer:** Configure SFT, DPO, or GRPO methods with LoRA/QLoRA toggles.
    *   **Hardware:** Estimate costs and select GPU classes (T4 vs A100).
    *   **Output:** Configure Hugging Face Hub destinations.
*   **💬 Claude Code Integration:** A specialized AI agent that lives in the side panel. It understands the graph context and answers technical questions about hyper-parameters or dataset formatting.
*   **⚡ Script Generation:** Click "Run" to convert your visual graph into a raw Python script using the `trl`, `peft`, and `transformers` libraries.
*   **🖥️ Job Simulation:** Includes a terminal emulation layer that mimics the output of a real cloud training run, providing feedback on loss curves and training steps.

---

## ⚙️ How It Works

1.  **Connect:** Log in (simulated) to link your Anthropic and Hugging Face accounts.
2.  **Design:** Drag nodes onto the canvas. Connect a **Dataset** and **Model** to a **Trainer**, then pipe that to **Hardware** and **Output**.
3.  **Configure:** Click a node to adjust specific parameters (Epochs, Learning Rate, LoRA rank) in the properties panel.
4.  **Generate:** Ask the Agent to "Run the job". The app serializes the graph to JSON, sends it to the LLM, and receives a functional Python training script.
5.  **Simulate:** The built-in terminal simulates the provisioning of the GPU and the training progress.

---

## 🚧 The Gap: What Remains to be Fully Functional

Currently, this application is a **high-fidelity frontend interface** with an AI generation layer. To turn this into a production SaaS that *actually* trains models, the following backend architecture is required:

1.  **The Execution Engine (Backend)**
    *   **Current State:** The app generates the Python script and *simulates* the run in the browser console.
    *   **Required:** A backend (Python/FastAPI or Node.js) that accepts the generated script.
    *   **Infrastructure:** Integration with a GPU provider (e.g., **SkyPilot**, **RunPod**, or **Hugging Face Inference Endpoints**). The backend needs to spin up a Docker container, inject the script, and execute it.

2.  **Real-Time WebSocket Logging**
    *   **Current State:** The terminal shows pre-defined simulation steps.
    *   **Required:** The training container must stream `stdout/stderr` (training loss, tqdm bars) via WebSockets back to the React frontend.

3.  **True Auth Integration**
    *   **Current State:** The login screen accepts any key > 5 chars for demonstration.
    *   **Required:** OAuth2 flow with Hugging Face to actually obtain a write-scoped token for pushing models to the Hub.

4.  **State Persistence**
    *   **Current State:** Saves to `localStorage`.
    *   **Required:** A database (PostgreSQL) to save user workflows, job history, and billing/credits.

---

## 🚀 Getting Started

### Prerequisites
*   Node.js 18+
*   A Google Gemini API Key (acting as the brain for "Claude Code" in this demo).

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/your-username/hf-graph-trainer.git
    cd hf-graph-trainer
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Set up Environment**
    Create a `.env` file in the root:
    ```env
    # The app currently uses Google Gemini to simulate the agent logic
    API_KEY=your_google_gemini_api_key_here
    ```

4.  **Run the App**
    ```bash
    npm start
    ```

Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

---

<div align="center">
  <sub>Built with ❤️ by the Open Source Community</sub>
</div>