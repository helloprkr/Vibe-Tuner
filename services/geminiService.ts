import { GoogleGenAI } from "@google/genai";

// Initialize Gemini Client
const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        console.error("API Key not found");
        return null;
    }
    return new GoogleGenAI({ apiKey });
};

export const generateTrainingScript = async (graphData: any, prompt: string) => {
    const ai = getClient();
    if (!ai) throw new Error("API Key missing");

    const systemInstruction = `
    You are 'Claude Code', an expert Machine Learning Engineer specializing in Hugging Face tools.
    
    Your task is to analyze a node-graph of an LLM training workflow and generate a production-ready Python script using the 'trl', 'peft', 'bitsandbytes', and 'transformers' libraries.
    
    GRAPH TOPOLOGY:
    - Model Node: Defines the base model (e.g., Qwen/Qwen3-0.6B).
    - Dataset Node: Defines the Hugging Face dataset ID.
    - Trainer Node: Defines the method (SFT, DPO, GRPO), epochs, and LoRA config.
    - Hardware Node: Defines the compute budget (implies batch size/gradient accumulation settings).
    - Output Node: Defines the push_to_hub repo ID.

    REQUIREMENTS:
    1. Parse the JSON graph.
    2. Validate connections (e.g., DPO requires a dataset with chosen/rejected columns, or you must auto-format it).
    3. Generate a Python script that:
       - Loads the model (with quantization if hardware is 't4' or 'small').
       - Loads the dataset.
       - Configures the SFTTrainer/DPOTrainer/GRPOTrainer.
       - Sets up PEFT/LoRA if specified.
       - Trains and pushes to hub.
    4. If the graph is invalid (e.g., disconnected nodes), explain the error instead of generating code.
    
    OUTPUT FORMAT:
    Provide a brief summary of what you are building, followed by the Python code in a markdown block.
    `;

    const userContent = `
    Generate the training script for this workflow configuration.
    
    User Context: ${prompt}
    
    Workflow Graph Data:
    ${JSON.stringify(graphData, null, 2)}
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: userContent,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.2, // Low temperature for code accuracy
            }
        });

        return response.text;
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Error generating response. Please check your API key and connection.";
    }
};

export const chatWithAgent = async (history: {role: string, content: string}[], newMessage: string, graphContext?: any) => {
    const ai = getClient();
    if (!ai) throw new Error("API Key missing");
    
    const systemInstruction = `
    You are 'Claude Code', an intelligent agent for the HF-GraphTrainer app. 
    You help users build fine-tuning pipelines. 
    
    Current Graph Context:
    ${graphContext ? JSON.stringify(graphContext) : "No graph loaded."}

    Capabilities:
    - Explain SFT vs DPO vs GRPO.
    - Suggest hardware (T4 for small models, A100 for large).
    - Debug dataset issues.
    - If the user asks to "Run" or "Submit", tell them to click the "Generate Script" button in the UI.

    Tone: Professional, concise, technical.
    `;

    const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
            systemInstruction: systemInstruction,
        },
        history: history.map(h => ({
            role: h.role,
            parts: [{ text: h.content }]
        }))
    });

    const response = await chat.sendMessage({
        message: newMessage
    });

    return response.text;
};