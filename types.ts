export enum NodeType {
  MODEL = 'model',
  DATASET = 'dataset',
  TRAINER = 'trainer',
  HARDWARE = 'hardware',
  OUTPUT = 'output',
}

export enum TrainingMethod {
  SFT = 'SFT',
  DPO = 'DPO',
  GRPO = 'GRPO',
}

export interface NodeData {
  label: string;
  [key: string]: any;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
}

export interface AppState {
  isLoggedIn: boolean;
  hfToken: string;
  anthropicKey: string;
}

export interface SimulationStep {
  message: string;
  delay: number;
}