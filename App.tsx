import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactFlow, {
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
} from 'reactflow';
import { 
  Play, 
  MessageSquare, 
  Settings, 
  Save, 
  Loader2,
  X,
  Send,
  Wand2,
  Box,
  Database,
  Zap,
  Cpu,
  UploadCloud,
  Lock,
  CheckCircle,
  Terminal,
  LogOut
} from 'lucide-react';
import { ModelNode, DatasetNode, TrainerNode, HardwareNode, OutputNode } from './components/CustomNodes';
import { generateTrainingScript, chatWithAgent } from './services/geminiService';
import { NodeType, TrainingMethod, ChatMessage, AppState, SimulationStep } from './types';

// Initial Nodes for the Demo
const initialNodes: Node[] = [
  { id: '1', type: NodeType.MODEL, position: { x: 50, y: 50 }, data: { modelName: 'Qwen/Qwen3-0.6B' } },
  { id: '2', type: NodeType.DATASET, position: { x: 50, y: 250 }, data: { datasetName: 'open-r1/codeforces-cots', type: 'Instruction' } },
  { id: '3', type: NodeType.TRAINER, position: { x: 400, y: 150 }, data: { method: TrainingMethod.SFT, epochs: 3, useLora: false } },
  { id: '4', type: NodeType.HARDWARE, position: { x: 750, y: 150 }, data: { gpu: 't4-small', cost: '$0.75/hr' } },
  { id: '5', type: NodeType.OUTPUT, position: { x: 1100, y: 150 }, data: { repoId: 'user/qwen-finetune', pushToHub: true } },
];

const initialEdges: Edge[] = [
  { id: 'e1-3', source: '1', target: '3', sourceHandle: null, targetHandle: 'in-model', animated: true, style: { stroke: '#89b4fa', strokeWidth: 2 } },
  { id: 'e2-3', source: '2', target: '3', sourceHandle: null, targetHandle: 'in-dataset', animated: true, style: { stroke: '#a6e3a1', strokeWidth: 2 } },
  { id: 'e3-4', source: '3', target: '4', animated: true, style: { stroke: '#f38ba8', strokeWidth: 2 } },
  { id: 'e4-5', source: '4', target: '5', animated: true, style: { stroke: '#fab387', strokeWidth: 2 } },
];

const nodeTypes = {
  [NodeType.MODEL]: ModelNode,
  [NodeType.DATASET]: DatasetNode,
  [NodeType.TRAINER]: TrainerNode,
  [NodeType.HARDWARE]: HardwareNode,
  [NodeType.OUTPUT]: OutputNode,
};

const JOB_SIMULATION_STEPS: SimulationStep[] = [
    { message: "✅ Job submitted successfully! Job ID: job-x829mn3", delay: 1000 },
    { message: "🚀 Provisioning t4-small instance...", delay: 2000 },
    { message: "⬇️ Downloading Qwen/Qwen3-0.6B...", delay: 3500 },
    { message: "📦 Installing dependencies (transformers, trl, peft)...", delay: 5000 },
    { message: "🔄 Starting training run...", delay: 6500 },
    { message: "Step 1/500 | Loss: 2.41 | LR: 1.0e-5", delay: 8000 },
    { message: "Step 50/500 | Loss: 1.85 | LR: 2.0e-5", delay: 9500 },
    { message: "Step 100/500 | Loss: 1.23 | LR: 1.8e-5", delay: 11000 },
    { message: "Step 200/500 | Loss: 0.89 | LR: 1.5e-5", delay: 12500 },
    { message: "✅ Training complete. Pushing to Hub...", delay: 14000 },
    { message: "🎉 Model available at: huggingface.co/user/qwen-finetune", delay: 16000 },
];

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRunningJob, setIsRunningJob] = useState(false);
  
  // App State for "Login"
  const [appState, setAppState] = useState<AppState>({
    isLoggedIn: false,
    hfToken: '',
    anthropicKey: ''
  });
  const [loginForm, setLoginForm] = useState({ token: '', key: '' });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: '0', role: 'model', content: "Hello! I'm Claude Code, your Hugging Face Skills agent. I can help you design your fine-tuning workflow. Connect your account to get started.", timestamp: Date.now() }
  ]);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const onConnect = useCallback((params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true, style: { strokeWidth: 2, stroke: '#cdd6f4' } }, eds)), [setEdges]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
    if (!isChatOpen) setIsChatOpen(true);
  }, [isChatOpen]);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const updateNodeData = (key: string, value: any) => {
    if (!selectedNodeId) return;
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNodeId) {
          return { ...node, data: { ...node.data, [key]: value } };
        }
        return node;
      })
    );
  };

  const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      // Simulate validation
      if (loginForm.key.length > 5 || loginForm.token.length > 5) {
          setAppState({
              isLoggedIn: true,
              hfToken: loginForm.token,
              anthropicKey: loginForm.key
          });
          setChatMessages(prev => [...prev, {
              id: Date.now().toString(),
              role: 'model',
              content: "✅ Connected to Claude Code & Hugging Face Hub. Ready to train.",
              timestamp: Date.now()
          }]);
      }
  };

  const handleRunJob = async () => {
    setIsChatOpen(true);
    setIsGenerating(true);
    
    const graphData = {
        nodes: nodes.map(n => ({ id: n.id, type: n.type, data: n.data })),
        edges: edges.map(e => ({ source: e.source, target: e.target }))
    };

    setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: "Generate the training script and start the job.", timestamp: Date.now() }]);

    const response = await generateTrainingScript(graphData, "Create a training script.");
    
    setIsGenerating(false);
    setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', content: response, timestamp: Date.now() }]);
    
    // Auto-run simulation after generation
    runTerminalSimulation();
  };

  const runTerminalSimulation = () => {
    setIsRunningJob(true);
    let currentStep = 0;
    
    const interval = setInterval(() => {
        if (currentStep >= JOB_SIMULATION_STEPS.length) {
            clearInterval(interval);
            setIsRunningJob(false);
            return;
        }

        const step = JOB_SIMULATION_STEPS[currentStep];
        setChatMessages(prev => [...prev, { 
            id: Date.now().toString(), 
            role: 'system', 
            content: step.message, 
            timestamp: Date.now() 
        }]);
        currentStep++;
    }, 1500); // Average delay between steps
  };

  const handleChatSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || isGenerating) return;

    const userMsg = chatInput;
    setChatInput("");
    setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: userMsg, timestamp: Date.now() }]);
    setIsGenerating(true);

    // Pass graph context to the agent so it knows what we are talking about
    const graphContext = {
        nodes: nodes.map(n => ({ type: n.type, data: n.data })),
    };

    const apiHistory = chatMessages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content }));
    const response = await chatWithAgent(apiHistory, userMsg, graphContext);

    setIsGenerating(false);
    setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', content: response, timestamp: Date.now() }]);
  };

  const saveGraph = () => {
      const graphState = { nodes, edges };
      localStorage.setItem('hf-graph-trainer-save', JSON.stringify(graphState));
      setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'system', content: "💾 Graph saved to local storage.", timestamp: Date.now() }]);
  };

  const loadGraph = () => {
      const saved = localStorage.getItem('hf-graph-trainer-save');
      if (saved) {
          const parsed = JSON.parse(saved);
          setNodes(parsed.nodes);
          setEdges(parsed.edges);
          setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'system', content: "📂 Graph loaded successfully.", timestamp: Date.now() }]);
      }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  // Login Modal
  if (!appState.isLoggedIn) {
      return (
          <div className="w-screen h-screen flex items-center justify-center bg-[#11111b] text-[#cdd6f4] p-4">
              <div className="max-w-md w-full bg-[#181825] border border-[#313244] rounded-xl p-8 shadow-2xl">
                  <div className="flex items-center gap-3 mb-6 justify-center">
                    <div className="bg-gradient-to-tr from-yellow-400 to-orange-500 p-3 rounded-lg">
                        <Wand2 size={32} className="text-white" />
                    </div>
                    <h1 className="font-bold text-2xl tracking-tight">HF<span className="text-[#a6e3a1]">Graph</span>Trainer</h1>
                  </div>
                  
                  <div className="space-y-4">
                      <p className="text-center text-gray-400 text-sm mb-6">
                          Connect your Anthropic and Hugging Face accounts to access the Claude Code agent and submit training jobs.
                      </p>
                      
                      <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold uppercase text-gray-500">Anthropic API Key</label>
                            <input 
                                type="password" 
                                placeholder="sk-ant-..."
                                className="w-full bg-[#11111b] border border-[#313244] rounded p-3 text-sm focus:border-[#fab387] outline-none transition-colors"
                                value={loginForm.key}
                                onChange={e => setLoginForm({...loginForm, key: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold uppercase text-gray-500">Hugging Face Write Token</label>
                            <input 
                                type="password" 
                                placeholder="hf_..."
                                className="w-full bg-[#11111b] border border-[#313244] rounded p-3 text-sm focus:border-[#a6e3a1] outline-none transition-colors"
                                value={loginForm.token}
                                onChange={e => setLoginForm({...loginForm, token: e.target.value})}
                            />
                        </div>
                        
                        <button 
                            type="submit"
                            className="w-full bg-[#cba6f7] hover:bg-[#d0b3f5] text-[#11111b] font-bold py-3 rounded-lg transition-all mt-4 flex items-center justify-center gap-2"
                        >
                            Connect Account
                        </button>
                      </form>

                      <div className="text-center">
                           <button onClick={() => setAppState({ isLoggedIn: true, hfToken: 'demo', anthropicKey: 'demo' })} className="text-xs text-gray-500 underline hover:text-white">
                               Skip & Use Demo Mode
                           </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  return (
    <div className="w-screen h-screen flex flex-col bg-[#11111b] text-[#cdd6f4] overflow-hidden">
      {/* Header */}
      <header className="h-14 border-b border-[#313244] bg-[#181825] flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-yellow-400 to-orange-500 p-2 rounded-lg">
             <Wand2 size={20} className="text-white" />
          </div>
          <h1 className="font-bold text-lg tracking-tight hidden sm:block">HF<span className="text-[#a6e3a1]">Graph</span>Trainer</h1>
          <div className="flex items-center gap-1 text-[10px] bg-[#313244] px-2 py-1 rounded-full text-green-400 border border-green-900/30">
             <CheckCircle size={10} />
             <span>Connected</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
            {!process.env.API_KEY && (
                <div className="text-xs text-red-400 font-mono px-3 py-1 bg-red-900/20 rounded border border-red-900/50 mr-2">
                    Missing API_KEY
                </div>
            )}
             <button onClick={loadGraph} className="p-2 text-gray-400 hover:text-white transition-colors" title="Load Graph">
                <UploadCloud size={16} />
            </button>
            <button onClick={saveGraph} className="flex items-center gap-2 px-3 py-2 text-sm bg-[#313244] hover:bg-[#45475a] rounded-md transition-colors">
                <Save size={16} />
                <span className="hidden sm:inline">Save</span>
            </button>
            <button 
                onClick={handleRunJob}
                disabled={isGenerating || isRunningJob}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-[#89b4fa] hover:bg-[#b4befe] text-[#11111b] font-bold rounded-md transition-all shadow-lg shadow-[#89b4fa]/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isGenerating || isRunningJob ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                <span>{isRunningJob ? 'Running Job...' : 'Run Fine-tune'}</span>
            </button>
            <button 
                onClick={() => setAppState({ isLoggedIn: false, hfToken: '', anthropicKey: '' })}
                className="ml-2 p-2 text-red-400 hover:bg-red-900/20 rounded-md transition-colors"
                title="Logout"
            >
                <LogOut size={16} />
            </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex relative">
        {/* ReactFlow Canvas */}
        <div className="flex-1 h-full relative">
             <ReactFlowProvider>
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    onNodeClick={onNodeClick}
                    onPaneClick={onPaneClick}
                    nodeTypes={nodeTypes}
                    fitView
                    className="bg-[#11111b]"
                >
                    <Background color="#313244" gap={20} variant={BackgroundVariant.Dots} />
                    <Controls className="!bg-[#181825] !border-[#313244] !fill-[#cdd6f4]" />
                    
                    <Panel position="top-left" className="bg-[#181825] border border-[#313244] p-2 rounded-lg shadow-xl flex flex-col gap-2">
                        <div className="text-xs font-bold text-gray-400 uppercase mb-1 px-1">Add Node</div>
                        <div className="grid grid-cols-1 gap-1">
                             <button onClick={() => setNodes(nds => [...nds, { id: Date.now().toString(), type: NodeType.MODEL, position: { x: 100, y: 100 }, data: { modelName: 'New Model' } }])} className="flex items-center gap-2 text-xs p-2 hover:bg-[#313244] rounded text-left group">
                                <Box size={14} className="text-[#89b4fa] group-hover:scale-110 transition-transform" /> Model
                             </button>
                             <button onClick={() => setNodes(nds => [...nds, { id: Date.now().toString(), type: NodeType.DATASET, position: { x: 100, y: 150 }, data: { datasetName: 'New Dataset' } }])} className="flex items-center gap-2 text-xs p-2 hover:bg-[#313244] rounded text-left group">
                                <Database size={14} className="text-[#a6e3a1] group-hover:scale-110 transition-transform" /> Dataset
                             </button>
                             <button onClick={() => setNodes(nds => [...nds, { id: Date.now().toString(), type: NodeType.TRAINER, position: { x: 100, y: 200 }, data: { method: 'SFT' } }])} className="flex items-center gap-2 text-xs p-2 hover:bg-[#313244] rounded text-left group">
                                <Zap size={14} className="text-[#f38ba8] group-hover:scale-110 transition-transform" /> Trainer
                             </button>
                             <button onClick={() => setNodes(nds => [...nds, { id: Date.now().toString(), type: NodeType.HARDWARE, position: { x: 100, y: 250 }, data: { gpu: 't4-small' } }])} className="flex items-center gap-2 text-xs p-2 hover:bg-[#313244] rounded text-left group">
                                <Cpu size={14} className="text-[#fab387] group-hover:scale-110 transition-transform" /> Hardware
                             </button>
                             <button onClick={() => setNodes(nds => [...nds, { id: Date.now().toString(), type: NodeType.OUTPUT, position: { x: 100, y: 300 }, data: { repoId: 'user/model' } }])} className="flex items-center gap-2 text-xs p-2 hover:bg-[#313244] rounded text-left group">
                                <UploadCloud size={14} className="text-[#cba6f7] group-hover:scale-110 transition-transform" /> Output
                             </button>
                        </div>
                    </Panel>
                </ReactFlow>
            </ReactFlowProvider>
        </div>

        {/* Right Sidebar (Properties + Chat) */}
        <div className={`border-l border-[#313244] bg-[#181825] transition-all duration-300 flex flex-col ${isChatOpen ? 'w-96' : 'w-12'} relative shadow-2xl z-20`}>
            {/* Toggle Button */}
            <button 
                onClick={() => setIsChatOpen(!isChatOpen)}
                className="absolute -left-3 top-1/2 bg-[#313244] p-1 rounded-full border border-[#45475a] hover:bg-[#45475a] z-10 transition-transform hover:scale-110"
            >
                {isChatOpen ? <X size={12} /> : <MessageSquare size={12} />}
            </button>

            {isChatOpen && (
                <>
                    {/* Properties Panel (Top Half if Node Selected) */}
                    {selectedNode && (
                        <div className="flex-none p-4 border-b border-[#313244] max-h-[40%] overflow-y-auto">
                            <div className="flex items-center gap-2 mb-4 text-[#cdd6f4]">
                                <Settings size={16} />
                                <h2 className="font-bold uppercase text-sm">Node Properties</h2>
                            </div>
                            
                            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="space-y-1">
                                    <label className="text-xs text-gray-400">Label/Name</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm focus:border-[#89b4fa] outline-none"
                                        value={selectedNode.data.label || selectedNode.type}
                                        readOnly
                                    />
                                </div>

                                {/* Dynamic Inputs based on Node Type */}
                                {selectedNode.type === NodeType.MODEL && (
                                     <div className="space-y-1">
                                        <label className="text-xs text-gray-400">Model ID (Hugging Face)</label>
                                        <input 
                                            type="text" 
                                            className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm text-white focus:border-[#89b4fa] outline-none"
                                            value={selectedNode.data.modelName}
                                            onChange={(e) => updateNodeData('modelName', e.target.value)}
                                        />
                                    </div>
                                )}

                                {selectedNode.type === NodeType.TRAINER && (
                                    <>
                                        <div className="space-y-1">
                                            <label className="text-xs text-gray-400">Method</label>
                                            <select 
                                                className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm text-white focus:border-[#89b4fa] outline-none"
                                                value={selectedNode.data.method}
                                                onChange={(e) => updateNodeData('method', e.target.value)}
                                            >
                                                <option value={TrainingMethod.SFT}>SFT (Supervised)</option>
                                                <option value={TrainingMethod.DPO}>DPO (Preference)</option>
                                                <option value={TrainingMethod.GRPO}>GRPO (Reinforcement)</option>
                                            </select>
                                        </div>
                                         <div className="space-y-1">
                                            <label className="text-xs text-gray-400">Epochs</label>
                                            <input 
                                                type="number" 
                                                className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm text-white focus:border-[#89b4fa] outline-none"
                                                value={selectedNode.data.epochs || 3}
                                                onChange={(e) => updateNodeData('epochs', parseInt(e.target.value))}
                                            />
                                        </div>
                                        <div className="flex items-center gap-2 p-2 bg-[#11111b] rounded border border-[#313244]">
                                            <input 
                                                type="checkbox"
                                                checked={selectedNode.data.useLora || false}
                                                onChange={(e) => updateNodeData('useLora', e.target.checked)}
                                                className="accent-[#89b4fa]"
                                            />
                                            <label className="text-xs text-gray-300">Use LoRA / PEFT</label>
                                        </div>
                                    </>
                                )}

                                {selectedNode.type === NodeType.DATASET && (
                                     <div className="space-y-1">
                                        <label className="text-xs text-gray-400">Dataset ID</label>
                                        <input 
                                            type="text" 
                                            className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm text-white focus:border-[#89b4fa] outline-none"
                                            value={selectedNode.data.datasetName}
                                            onChange={(e) => updateNodeData('datasetName', e.target.value)}
                                        />
                                    </div>
                                )}
                                
                                {selectedNode.type === NodeType.HARDWARE && (
                                     <div className="space-y-1">
                                        <label className="text-xs text-gray-400">GPU Type</label>
                                        <select 
                                            className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm text-white focus:border-[#89b4fa] outline-none"
                                            value={selectedNode.data.gpu}
                                            onChange={(e) => updateNodeData('gpu', e.target.value)}
                                        >
                                            <option value="t4-small">NVIDIA T4 Small ($0.75/hr)</option>
                                            <option value="a10g-small">A10G Small ($1.50/hr)</option>
                                            <option value="a100-large">A100 Large ($4.00/hr)</option>
                                        </select>
                                    </div>
                                )}

                                {selectedNode.type === NodeType.OUTPUT && (
                                     <div className="space-y-1">
                                        <label className="text-xs text-gray-400">Repository ID</label>
                                        <input 
                                            type="text" 
                                            className="w-full bg-[#11111b] border border-[#313244] rounded p-2 text-sm text-white focus:border-[#89b4fa] outline-none"
                                            value={selectedNode.data.repoId}
                                            onChange={(e) => updateNodeData('repoId', e.target.value)}
                                        />
                                        <div className="flex items-center gap-2 mt-2 p-2 bg-[#11111b] rounded border border-[#313244]">
                                            <input 
                                                type="checkbox"
                                                checked={selectedNode.data.pushToHub || false}
                                                onChange={(e) => updateNodeData('pushToHub', e.target.checked)}
                                                className="accent-[#cba6f7]"
                                            />
                                            <label className="text-xs text-gray-300">Push to Hub</label>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Chat Terminal */}
                    <div className="flex-1 flex flex-col bg-[#11111b] overflow-hidden relative">
                        <div className="p-3 border-b border-[#313244] flex items-center justify-between bg-[#181825]">
                            <div className="flex items-center gap-2">
                                <Terminal size={14} className="text-green-400" />
                                <span className="text-xs font-mono font-bold tracking-wider">CLAUDE_CODE_AGENT</span>
                            </div>
                            <div className="flex gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 hover:bg-yellow-500 transition-colors"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-green-500/80 hover:bg-green-500 transition-colors"></div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-sm scroll-smooth">
                            {chatMessages.map((msg) => (
                                <div key={msg.id} className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[90%] p-3 rounded-lg whitespace-pre-wrap break-words text-xs sm:text-sm shadow-sm ${
                                        msg.role === 'user' 
                                            ? 'bg-[#313244] text-white rounded-br-none' 
                                            : msg.role === 'system'
                                            ? 'bg-transparent text-green-400 border border-green-900/50 w-full font-mono'
                                            : 'bg-[#1e1e2e] text-[#a6adc8] border border-[#313244] rounded-bl-none'
                                    }`}>
                                        {msg.content}
                                    </div>
                                    {msg.role !== 'system' && (
                                        <span className="text-[10px] text-gray-600 px-1 opacity-50">
                                            {msg.role === 'user' ? 'You' : 'Claude'} • {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                        </span>
                                    )}
                                </div>
                            ))}
                            {isGenerating && (
                                <div className="flex items-center gap-2 text-gray-500 text-xs animate-pulse pl-2">
                                    <Loader2 size={12} className="animate-spin" />
                                    <span>Processing workflow...</span>
                                </div>
                            )}
                            {isRunningJob && (
                                 <div className="flex items-center gap-2 text-green-500 text-xs animate-pulse pl-2 mt-2 border-t border-green-900/30 pt-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
                                    <span>Job Running on Hugging Face...</span>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        <form onSubmit={handleChatSubmit} className="p-3 bg-[#181825] border-t border-[#313244] flex gap-2">
                            <input 
                                type="text"
                                placeholder={isRunningJob ? "Job is running..." : "Instruct the agent (e.g. 'Use AdamW')..."}
                                className="flex-1 bg-[#11111b] border border-[#313244] rounded px-3 py-2 text-sm focus:border-[#89b4fa] outline-none font-mono transition-colors"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                disabled={isRunningJob}
                            />
                            <button 
                                type="submit" 
                                disabled={isGenerating || !chatInput.trim() || isRunningJob}
                                className="bg-[#89b4fa] text-[#11111b] p-2 rounded hover:bg-[#b4befe] disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
                            >
                                <Send size={16} />
                            </button>
                        </form>
                    </div>
                </>
            )}
        </div>
      </div>
    </div>
  );
}