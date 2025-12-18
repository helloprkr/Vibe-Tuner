import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Database, Box, Cpu, Zap, UploadCloud, Server } from 'lucide-react';

const NodeWrapper: React.FC<{ 
  title: string; 
  color: string; 
  icon: React.ReactNode; 
  children: React.ReactNode; 
  selected?: boolean;
}> = ({ title, color, icon, children, selected }) => (
  <div className={`shadow-xl rounded-lg border-2 w-64 transition-all duration-200 bg-[#1e1e2e] ${selected ? 'border-white shadow-white/20' : 'border-[#313244]'}`}>
    <div className={`h-8 px-3 flex items-center gap-2 rounded-t-[5px] text-xs font-bold uppercase tracking-wider text-[#11111b]`} style={{ backgroundColor: color }}>
      {icon}
      <span>{title}</span>
    </div>
    <div className="p-3 text-sm text-[#cdd6f4]">
      {children}
    </div>
  </div>
);

export const ModelNode = memo(({ data, selected }: NodeProps) => {
  return (
    <NodeWrapper title="Base Model" color="#89b4fa" icon={<Box size={14} />} selected={selected}>
      <div className="flex flex-col gap-2">
        <label className="text-[10px] uppercase text-gray-500 font-bold">Model ID</label>
        <div className="bg-[#11111b] p-2 rounded border border-[#313244] text-xs truncate">
            {data.modelName || "Qwen/Qwen3-0.6B"}
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-[#89b4fa] !w-3 !h-3" />
    </NodeWrapper>
  );
});

export const DatasetNode = memo(({ data, selected }: NodeProps) => {
  return (
    <NodeWrapper title="Dataset" color="#a6e3a1" icon={<Database size={14} />} selected={selected}>
       <div className="flex flex-col gap-2">
        <label className="text-[10px] uppercase text-gray-500 font-bold">Dataset ID</label>
        <div className="bg-[#11111b] p-2 rounded border border-[#313244] text-xs truncate">
            {data.datasetName || "open-r1/codeforces-cots"}
        </div>
        <div className="text-[10px] text-gray-400">
             Type: {data.type || "Instruction"}
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-[#a6e3a1] !w-3 !h-3" />
    </NodeWrapper>
  );
});

export const TrainerNode = memo(({ data, selected }: NodeProps) => {
  return (
    <NodeWrapper title="Trainer" color="#f38ba8" icon={<Zap size={14} />} selected={selected}>
      <div className="flex flex-col gap-2">
        <label className="text-[10px] uppercase text-gray-500 font-bold">Method</label>
        <div className="bg-[#11111b] p-2 rounded border border-[#313244] text-xs font-mono text-[#f38ba8]">
            {data.method || "SFT"}
        </div>
         <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-400">
            <div>Epochs: {data.epochs || 3}</div>
            <div>LoRA: {data.useLora ? 'Yes' : 'No'}</div>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="in-model" style={{ top: '30%' }} className="!bg-[#89b4fa] !w-3 !h-3" />
      <Handle type="target" position={Position.Left} id="in-dataset" style={{ top: '70%' }} className="!bg-[#a6e3a1] !w-3 !h-3" />
      <Handle type="source" position={Position.Right} className="!bg-[#f38ba8] !w-3 !h-3" />
    </NodeWrapper>
  );
});

export const HardwareNode = memo(({ data, selected }: NodeProps) => {
  return (
    <NodeWrapper title="Hardware" color="#fab387" icon={<Cpu size={14} />} selected={selected}>
      <div className="flex flex-col gap-2">
        <label className="text-[10px] uppercase text-gray-500 font-bold">GPU Class</label>
         <div className="bg-[#11111b] p-2 rounded border border-[#313244] text-xs truncate">
            {data.gpu || "t4-small"}
        </div>
        <div className="text-[10px] text-gray-400">
             Cost: {data.cost || "$0.75/hr"}
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="!bg-[#f38ba8] !w-3 !h-3" />
      <Handle type="source" position={Position.Right} className="!bg-[#fab387] !w-3 !h-3" />
    </NodeWrapper>
  );
});

export const OutputNode = memo(({ data, selected }: NodeProps) => {
  return (
    <NodeWrapper title="Hub Output" color="#cba6f7" icon={<UploadCloud size={14} />} selected={selected}>
       <div className="flex flex-col gap-2">
        <label className="text-[10px] uppercase text-gray-500 font-bold">Repo ID</label>
         <div className="bg-[#11111b] p-2 rounded border border-[#313244] text-xs truncate">
            {data.repoId || "username/my-model"}
        </div>
        <div className="flex items-center gap-2 mt-1">
             <span className={`w-2 h-2 rounded-full ${data.pushToHub ? 'bg-green-500' : 'bg-red-500'}`}></span>
             <span className="text-[10px] text-gray-400">Push to Hub</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="!bg-[#fab387] !w-3 !h-3" />
    </NodeWrapper>
  );
});
