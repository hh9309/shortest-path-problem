import React, { useState } from 'react';
import { 
  GitBranch, 
  RotateCcw, 
  Layers, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  TreeDeciduous, 
  HelpCircle,
  Zap,
  Info,
  GitCompare,
  ArrowRight,
  AlertTriangle,
  Scale,
  ShieldAlert,
  DollarSign,
  Activity,
  Sparkles,
  Network
} from 'lucide-react';
import { GraphData, SPTNode } from '../types';
import { buildSPT, buildMST, runDijkstra } from '../utils/graphAlgorithms';

interface SPTSandboxProps {
  graph: GraphData;
  sourceId: string;
  setSourceId: (id: string) => void;
}

export const SPTSandbox: React.FC<SPTSandboxProps> = ({
  graph,
  sourceId,
  setSourceId
}) => {
  const [activeTab, setActiveTab] = useState<'spt-tree' | 'dual-compare'>('spt-tree');
  const [showMeshBackground, setShowMeshBackground] = useState<boolean>(true);
  const [pruneNonSPT, setPruneNonSPT] = useState<boolean>(true);
  const [edgeFilter, setEdgeFilter] = useState<'all' | 'spt-only' | 'mst-only' | 'shared'>('all');

  // Compute SPT Tree from current source node
  const activeSourceId = sourceId || (graph.nodes[0]?.id ?? '');
  const { root, sptEdgeIds } = buildSPT(graph, activeSourceId);
  const { mstEdgeIds, totalMstWeight } = buildMST(graph);

  // Get single-source distances for nodes
  const dijkstraSteps = runDijkstra(graph, activeSourceId);
  const finalDist = dijkstraSteps[dijkstraSteps.length - 1]?.dist || {};

  // Helper to flatten tree into levels
  const levelsMap: Record<number, SPTNode[]> = {};
  function traverse(node: SPTNode) {
    if (!levelsMap[node.depth]) {
      levelsMap[node.depth] = [];
    }
    levelsMap[node.depth].push(node);
    node.children.forEach(traverse);
  }
  traverse(root);

  const maxDepth = Math.max(...Object.keys(levelsMap).map(Number));

  // Calculate Total SPT Weight
  let totalSptWeight = 0;
  graph.edges.forEach(e => {
    if (sptEdgeIds.includes(e.id)) {
      totalSptWeight += e.weight;
    }
  });

  // Dual-Tree Edge Categorization
  const sharedEdgeIds = sptEdgeIds.filter(id => mstEdgeIds.includes(id));
  const sptOnlyEdgeIds = sptEdgeIds.filter(id => !mstEdgeIds.includes(id));
  const mstOnlyEdgeIds = mstEdgeIds.filter(id => !sptEdgeIds.includes(id));
  const neitherEdgeIds = graph.edges.map(e => e.id).filter(id => !sptEdgeIds.includes(id) && !mstEdgeIds.includes(id));

  // Cost penalty: SPT weight minus MST weight
  const costPenalty = totalSptWeight - totalMstWeight;
  const costPenaltyPercent = totalMstWeight > 0 ? ((costPenalty / totalMstWeight) * 100).toFixed(1) : '0';

  // Tree Similarity Percentage
  const treeEdgeCount = graph.nodes.length > 1 ? graph.nodes.length - 1 : 1;
  const treeSimilarity = Math.round((sharedEdgeIds.length / treeEdgeCount) * 100);

  // Calculate SVG ViewBox dimensions for Overlay Canvas
  const xs = graph.nodes.map(n => n.x);
  const ys = graph.nodes.map(n => n.y);
  const minX = Math.min(...xs, 100) - 70;
  const maxX = Math.max(...xs, 700) + 70;
  const minY = Math.min(...ys, 100) - 70;
  const maxY = Math.max(...ys, 500) + 70;
  const viewBoxWidth = Math.max(maxX - minX, 640);
  const viewBoxHeight = Math.max(maxY - minY, 400);

  return (
    <div className="bg-white/70 backdrop-blur-md border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col h-full space-y-4 text-slate-800">
      {/* Header Slice */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl shadow-2xs">
            <TreeDeciduous className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <span>最短路径树 (SPT) 沙盒与对比引擎</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-mono font-bold">
                SPT vs MST Engine
              </span>
            </h2>
            <p className="text-xs text-slate-500">将网格拓扑映射为单源无环树，或对比“最短路路由 SPT”与“最小生成树 MST”工程权衡</p>
          </div>
        </div>

        {/* Tab Selector & Controls */}
        <div className="flex items-center space-x-2 text-xs flex-wrap gap-y-2">
          {/* Main Mode Tabs */}
          <div className="bg-slate-100 p-1 rounded-xl border border-slate-200/80 flex items-center space-x-1">
            <button
              onClick={() => setActiveTab('spt-tree')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                activeTab === 'spt-tree'
                  ? 'bg-white text-emerald-800 shadow-2xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TreeDeciduous className="w-3.5 h-3.5" />
              <span>SPT 层级拓扑</span>
            </button>

            <button
              onClick={() => setActiveTab('dual-compare')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                activeTab === 'dual-compare'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>SPT vs. MST 双树对比</span>
              {sptOnlyEdgeIds.length > 0 && (
                <span className="bg-amber-400 text-amber-950 font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">
                  {sptOnlyEdgeIds.length} 冲突
                </span>
              )}
            </button>
          </div>

          {/* Root Selector */}
          <div className="flex items-center space-x-1.5 bg-white/80 px-2.5 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-slate-600 font-semibold">树根 (Root):</span>
            <select
              value={activeSourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="bg-slate-50 text-emerald-800 font-bold border border-slate-200 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
            >
              {graph.nodes.map(n => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>

          {activeTab === 'spt-tree' && (
            <>
              {/* Pruning Toggle */}
              <button
                onClick={() => setPruneNonSPT(!pruneNonSPT)}
                className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center space-x-1 transition shadow-2xs ${
                  pruneNonSPT
                    ? 'bg-emerald-600 text-white shadow-emerald-200'
                    : 'bg-white/80 border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>{pruneNonSPT ? '已剪枝' : '保留全网边'}</span>
              </button>

              {/* Mesh Background Toggle */}
              <button
                onClick={() => setShowMeshBackground(!showMeshBackground)}
                className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center space-x-1 transition shadow-2xs ${
                  showMeshBackground
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'bg-white/80 border border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {showMeshBackground ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showMeshBackground ? '网格背景' : '纯净视图'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mode 1: Pure SPT Layered Tree */}
      {activeTab === 'spt-tree' && (
        <>
          {/* SPT Metrics Slices */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/80 border border-slate-200/80 p-3 rounded-xl shadow-2xs">
              <span className="text-slate-500 block text-[11px] font-semibold">树节点覆盖率</span>
              <span className="text-lg font-bold text-emerald-700">
                {Object.keys(levelsMap).reduce((acc, k) => acc + levelsMap[Number(k)].length, 0)} / {graph.nodes.length}
              </span>
              <span className="text-[10px] text-slate-400 block font-medium">100% 节点全达</span>
            </div>

            <div className="bg-white/80 border border-slate-200/80 p-3 rounded-xl shadow-2xs">
              <span className="text-slate-500 block text-[11px] font-semibold">SPT 树边总数</span>
              <span className="text-lg font-bold text-indigo-700">{sptEdgeIds.length} 边</span>
              <span className="text-[10px] text-slate-400 block font-medium">无环拓扑必然 |V|-1 边</span>
            </div>

            <div className="bg-white/80 border border-slate-200/80 p-3 rounded-xl shadow-2xs">
              <span className="text-slate-500 block text-[11px] font-semibold">树结构最大深度</span>
              <span className="text-lg font-bold text-amber-600">{maxDepth} 层 (Depth)</span>
              <span className="text-[10px] text-slate-400 block font-medium">从 Root 到最远叶子</span>
            </div>

            <div className="bg-white/80 border border-slate-200/80 p-3 rounded-xl shadow-2xs">
              <span className="text-slate-500 block text-[11px] font-semibold">SPT 树边全网总长</span>
              <span className="text-lg font-bold text-cyan-700">{totalSptWeight}</span>
              <span className="text-[10px] text-slate-400 block font-medium">单源最优路径树边权和</span>
            </div>
          </div>

          {/* Main Layered Tree Canvas */}
          <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-x-auto relative flex flex-col justify-center min-h-[380px]">
            <div className="flex items-center justify-around space-x-8 min-w-[650px] py-4">
              {Object.keys(levelsMap).map(depthStr => {
                const depth = Number(depthStr);
                const levelNodes = levelsMap[depth];

                return (
                  <div key={depth} className="flex flex-col items-center space-y-8 relative">
                    {/* Level Title Header */}
                    <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-[11px] font-bold text-slate-400 mb-2">
                      Level {depth} {depth === 0 ? '(根 Root)' : ''}
                    </div>

                    {/* Nodes in this level */}
                    <div className="flex flex-col space-y-6">
                      {levelNodes.map(node => (
                        <div
                          key={node.id}
                          className={`relative flex flex-col items-center p-3 rounded-2xl border transition-all duration-300 shadow-lg ${
                            node.depth === 0
                              ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
                              : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:border-indigo-500'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-sm text-white">{node.label}</span>
                            <span className="text-[10px] bg-slate-950 px-2 py-0.5 rounded text-sky-400 font-mono font-bold border border-slate-800">
                              d = {node.distFromRoot === Infinity ? '∞' : node.distFromRoot}
                            </span>
                          </div>

                          {node.parentId && (
                            <div className="text-[10px] text-slate-400 mt-1 flex items-center space-x-1">
                              <span>父节点:</span>
                              <span className="text-indigo-300 font-medium">{graph.nodes.find(n => n.id === node.parentId)?.label}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Dynamic Topology Explanation Banner */}
            <div className="mt-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-3 text-xs text-slate-200 flex items-start space-x-3">
              <Info className="w-5 h-5 text-indigo-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-indigo-200">SPT 树状沙盒运行机制解析:</span>
                <p className="text-slate-300 leading-relaxed">
                  最短路径树 (Shortest Path Tree) 证明了在任意权值为正的连通图网络中，以某个源点 $S$ 为起点，到所有可达节点的最短路径可以被同时包含在一个<strong className="text-white">无环树状拓扑结构</strong>中。
                  网络中未被选入 SPT 的边称为<strong className="text-amber-300">非 SPT 冗余边</strong>，剪枝这些冗余边可以使网络逻辑结构极其清晰。
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Mode 2: SPT vs. MST Dual Tree Comparison Engine */}
      {activeTab === 'dual-compare' && (
        <div className="space-y-4 flex-1 flex flex-col">
          {/* Key Metrics Comparison Dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Card 1: Total SPT Weight */}
            <div className="bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/30 p-3.5 rounded-xl relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold mb-1">
                <span>SPT 全网总边权</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-mono font-bold">单源时延最优</span>
              </div>
              <div className="text-2xl font-black text-emerald-700">
                {totalSptWeight}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                按源点 [{graph.nodes.find(n => n.id === activeSourceId)?.label}] 到各点的最短路径累计边权
              </p>
            </div>

            {/* Card 2: Total MST Weight */}
            <div className="bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/30 p-3.5 rounded-xl relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold mb-1">
                <span>MST 全网总边权</span>
                <span className="text-[10px] bg-purple-100 text-purple-800 px-1.5 py-0.2 rounded font-mono font-bold">全网建设成本最低</span>
              </div>
              <div className="text-2xl font-black text-purple-700">
                {totalMstWeight}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Kruskal 算法构建的包含全部节点的最小生成树总边权
              </p>
            </div>

            {/* Card 3: Cost Penalty / Delta */}
            <div className={`p-3.5 rounded-xl border relative overflow-hidden ${
              costPenalty > 0
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-900'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900'
            }`}>
              <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold mb-1">
                <span>建设开销溢价 (Cost Delta)</span>
                <Scale className="w-4 h-4 text-amber-600" />
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-amber-700">
                  +{costPenalty}
                </span>
                <span className="text-xs font-bold text-amber-800">
                  (+{costPenaltyPercent}%)
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {costPenalty > 0
                  ? 'SPT 为追求单源路径最优而承受的额外基础设施开销'
                  : '当前拓扑下 SPT 与 MST 成本完全一致！'}
              </p>
            </div>

            {/* Card 4: Structure Similarity & Conflict Edges */}
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold mb-1">
                <span>拓扑结构重合率 / 冲突</span>
                <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-mono font-bold">
                  {treeSimilarity}% 重合
                </span>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-slate-800">
                  {sptOnlyEdgeIds.length}
                </span>
                <span className="text-xs font-bold text-amber-600">
                  个冲突边
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                共用边: {sharedEdgeIds.length} 条 | 独享边: SPT {sptOnlyEdgeIds.length} 条, MST {mstOnlyEdgeIds.length} 条
              </p>
            </div>
          </div>

          {/* Interactive Topology Comparison Canvas */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 relative min-h-[360px] flex flex-col justify-between overflow-hidden shadow-inner">
            {/* Legend & Filter Bar */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-2 flex-wrap gap-2 text-xs">
              <div className="flex items-center space-x-2 text-slate-300 font-bold">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>双树拓扑对比画布 (SPT vs MST Overlay)</span>
              </div>

              {/* Edge Legends */}
              <div className="flex items-center space-x-3 text-[11px] flex-wrap gap-y-1">
                <div className="flex items-center space-x-1.5 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-full text-emerald-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block shadow-2xs"></span>
                  <span>共用边 ({sharedEdgeIds.length})</span>
                </div>

                <div className="flex items-center space-x-1.5 bg-amber-950/60 border border-amber-500/50 px-2 py-0.5 rounded-full text-amber-300 animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-2xs"></span>
                  <span className="font-bold">SPT 独享/冲突边 ({sptOnlyEdgeIds.length})</span>
                </div>

                <div className="flex items-center space-x-1.5 bg-purple-950/60 border border-purple-500/40 px-2 py-0.5 rounded-full text-purple-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-400 inline-block shadow-2xs"></span>
                  <span>MST 独享边 ({mstOnlyEdgeIds.length})</span>
                </div>

                <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-full text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-600 inline-block"></span>
                  <span>未选入边 ({neitherEdgeIds.length})</span>
                </div>
              </div>
            </div>

            {/* SVG Visual Canvas */}
            <div className="w-full h-[320px] relative overflow-hidden flex items-center justify-center">
              <svg
                viewBox={`${minX} ${minY} ${viewBoxWidth} ${viewBoxHeight}`}
                className="w-full h-full max-h-[320px]"
                style={{ preserveAspectRatio: 'xMidYMid meet' }}
              >
                {/* Defs for gradients and markers */}
                <defs>
                  <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                {/* Render Edges */}
                {graph.edges.map(e => {
                  const sNode = graph.nodes.find(n => n.id === e.source);
                  const tNode = graph.nodes.find(n => n.id === e.target);
                  if (!sNode || !tNode) return null;

                  const isShared = sharedEdgeIds.includes(e.id);
                  const isSptOnly = sptOnlyEdgeIds.includes(e.id);
                  const isMstOnly = mstOnlyEdgeIds.includes(e.id);

                  // Edge stroke colors & styles
                  let strokeColor = '#334155'; // default neither
                  let strokeWidth = 1.5;
                  let strokeDasharray = '4,4';
                  let filterAttr = undefined;

                  if (isShared) {
                    strokeColor = '#10b981'; // Emerald
                    strokeWidth = 3.5;
                    strokeDasharray = undefined;
                  } else if (isSptOnly) {
                    strokeColor = '#f59e0b'; // Amber
                    strokeWidth = 3;
                    strokeDasharray = '6,3';
                    filterAttr = 'url(#glow-amber)';
                  } else if (isMstOnly) {
                    strokeColor = '#a855f7'; // Purple
                    strokeWidth = 2.5;
                    strokeDasharray = '5,3';
                  }

                  const midX = (sNode.x + tNode.x) / 2;
                  const midY = (sNode.y + tNode.y) / 2;

                  return (
                    <g key={e.id} className="group cursor-pointer">
                      <line
                        x1={sNode.x}
                        y1={sNode.y}
                        x2={tNode.x}
                        y2={tNode.y}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeDasharray={strokeDasharray}
                        filter={filterAttr}
                        className="transition-all duration-300"
                      />

                      {/* Edge Weight Badge */}
                      <g transform={`translate(${midX}, ${midY})`}>
                        <rect
                          x="-14"
                          y="-10"
                          width="28"
                          height="20"
                          rx="6"
                          fill={isSptOnly ? '#78350f' : isShared ? '#064e3b' : isMstOnly ? '#581c87' : '#0f172a'}
                          stroke={strokeColor}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill={isSptOnly ? '#fef3c7' : isShared ? '#d1fae5' : isMstOnly ? '#f3e8ff' : '#94a3b8'}
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          w={e.weight}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* Render Nodes */}
                {graph.nodes.map(n => {
                  const isRoot = n.id === activeSourceId;
                  const distVal = finalDist[n.id];

                  return (
                    <g key={n.id} transform={`translate(${n.x}, ${n.y})`} className="cursor-pointer">
                      {/* Halo for Root */}
                      {isRoot && (
                        <circle
                          r="26"
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2"
                          strokeDasharray="4,2"
                          className="animate-spin"
                          style={{ animationDuration: '10s' }}
                        />
                      )}

                      {/* Main Node Circle */}
                      <circle
                        r="18"
                        fill={isRoot ? '#065f46' : '#1e293b'}
                        stroke={isRoot ? '#34d399' : '#64748b'}
                        strokeWidth={isRoot ? '3' : '2'}
                        className="shadow-xl hover:scale-110 transition-transform"
                      />

                      {/* Node Label */}
                      <text
                        x="0"
                        y="-2"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="11"
                        fontWeight="bold"
                      >
                        {n.label}
                      </text>

                      {/* Dist tag */}
                      <text
                        x="0"
                        y="10"
                        textAnchor="middle"
                        fill={isRoot ? '#a7f3d0' : '#38bdf8'}
                        fontSize="9"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {isRoot ? 'Root' : `d=${distVal === Infinity ? '∞' : distVal}`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Conflict Edge Breakdown & Engineering Insight Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            {/* Conflict Edges Detailed Breakdown */}
            <div className="lg:col-span-2 bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center space-x-2 text-slate-900 font-bold">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>SPT 冲突边/独享边深度解析 ({sptOnlyEdgeIds.length} 条)</span>
                </div>
                <span className="text-[10px] bg-amber-100 text-amber-900 font-mono font-bold px-2 py-0.5 rounded-full">
                  属于 SPT 但不属于 MST
                </span>
              </div>

              {sptOnlyEdgeIds.length === 0 ? (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-center flex items-center justify-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold">完美契合！当前拓扑与根节点下，SPT 与 MST 结构完全重合，无冲突开销边。</span>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {sptOnlyEdgeIds.map(edgeId => {
                    const edge = graph.edges.find(e => e.id === edgeId);
                    if (!edge) return null;
                    const sNode = graph.nodes.find(n => n.id === edge.source);
                    const tNode = graph.nodes.find(n => n.id === edge.target);

                    return (
                      <div key={edge.id} className="p-3 bg-white border border-amber-200/90 rounded-xl shadow-2xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 font-bold text-slate-800">
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-md font-mono text-xs">
                              {sNode?.label} ➔ {tNode?.label}
                            </span>
                            <span className="text-slate-500 font-mono">边权 w = {edge.weight}</span>
                          </div>
                          <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            路由优先冲突边
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                          <div className="p-2 bg-emerald-50/70 border border-emerald-200/60 rounded-lg text-emerald-900">
                            <span className="font-bold text-emerald-800 block mb-0.5">⚡ SPT 选用原因 (单源延迟):</span>
                            <span>为确保节点 [{tNode?.label}] 从源点的最短距离维持在最优解 d={finalDist[tNode?.id ?? '']}。</span>
                          </div>

                          <div className="p-2 bg-purple-50/70 border border-purple-200/60 rounded-lg text-purple-900">
                            <span className="font-bold text-purple-800 block mb-0.5">💰 MST 弃用原因 (建设成本):</span>
                            <span>该边权 w={edge.weight} 相对较大，MST 为降低全网物理铺设总成本而改用了其他低权边。</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Core Theory & Engineering Principle */}
            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-slate-200 border border-slate-800 rounded-2xl p-4 space-y-3 flex flex-col justify-between shadow-md">
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-indigo-300 font-bold border-b border-slate-800 pb-2">
                  <Scale className="w-4 h-4 text-amber-400" />
                  <span>经典运筹学与网络工程考点</span>
                </div>

                <div className="space-y-2 text-[11px] leading-relaxed text-slate-300">
                  <p>
                    <strong className="text-amber-300 font-bold">为什么“最短路径路由” ≠ “建设成本最低”？</strong>
                  </p>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                    <li>
                      <strong className="text-emerald-300">SPT (最短路径树)</strong>：关注**单源效率**（以特定 Root 为中心的服务延迟/传输时延最小化）。为了拉直单源路径，SPT 宁可拉入部分高权边。
                    </li>
                    <li>
                      <strong className="text-purple-300">MST (最小生成树)</strong>：关注**全局成本**（全网光纤/电缆铺设总长最小化）。MST 追求整体连通的最低代偿，但会导致某些节点间通信路径拉长（折线绕远）。
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-2.5 bg-indigo-900/50 border border-indigo-700/50 rounded-xl text-[10px] text-indigo-200 flex items-start space-x-2">
                <Info className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
                <span>
                  工程实践：IP 路由协议 (如 OSPF) 使用 SPT 算法计算转发表；物理光缆敷设使用 MST 算法控制基建预算。
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
