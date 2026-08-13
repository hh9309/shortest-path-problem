export interface NodeData {
  id: string;
  label: string;
  x: number;
  y: number;
  category?: string;
  customProps?: Record<string, string | number>;
}

export interface EdgeData {
  id: string;
  source: string;
  target: string;
  weight: number;
  time?: number;       // For multi-metric (e.g. GPS navigation / Logistics)
  cost?: number;       // For multi-metric (e.g. monetary cost or bandwidth metric)
  capacity?: number;   // Bandwidth / Capacity
  customLabel?: string;
}

export interface GraphData {
  isDirected: boolean;
  nodes: NodeData[];
  edges: EdgeData[];
}

export type AlgorithmType = 'dijkstra' | 'spfa' | 'bellman-ford' | 'floyd-warshall';

export interface StepState {
  stepIndex: number;
  description: string;
  currNodeId?: string;
  currEdgeId?: string;
  dist: Record<string, number>;
  prev: Record<string, string | null>;
  visited: string[]; // Node IDs that are finalized/visited
  inQueue?: string[]; // For SPFA
  relaxedEdges: string[]; // Edge IDs that were relaxed in this or active paths
  floydMatrix?: number[][]; // For Floyd-Warshall
  floydNextMatrix?: (string | null)[][]; // For Floyd-Warshall predecessor
  kStep?: number; // Intermediate node index k for Floyd-Warshall
  iStep?: number; // Source node i for Floyd-Warshall
  jStep?: number; // Target node j for Floyd-Warshall
  negativeCycleDetected?: boolean;
  negativeCycleNodes?: string[];
  negativeCycleEdges?: string[];
  logs: string[];
}

export interface SPTNode {
  id: string;
  label: string;
  distFromRoot: number;
  depth: number;
  parentId: string | null;
  children: SPTNode[];
}

export interface CaseStudy {
  id: string;
  name: string;
  category: string;
  description: string;
  iconName: string;
  defaultSource: string;
  defaultTarget: string;
  graph: GraphData;
  insights: string[];
}

export interface AIDiagnosisResult {
  summary: string;
  overallTopologyScore: number;
  bottlenecks: {
    edgeId?: string;
    sourceLabel: string;
    targetLabel: string;
    reason: string;
    severity: 'high' | 'medium' | 'low';
  }[];
  cutPoints: {
    nodeId?: string;
    nodeLabel: string;
    impact: string;
  }[];
  redundantEdges: {
    edgeId?: string;
    reason: string;
  }[];
  suggestions: string[];
}
