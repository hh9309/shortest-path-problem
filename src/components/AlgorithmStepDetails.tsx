import React, { useState, useEffect } from 'react';
import { 
  ListTree, 
  Layers, 
  ArrowRight, 
  CheckCircle2, 
  Activity, 
  ChevronRight, 
  Table as TableIcon,
  GitCommit,
  Search,
  Zap,
  Clock,
  Code2,
  TrendingDown,
  Check,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sliders
} from 'lucide-react';
import { GraphData, AlgorithmType, StepState } from '../types';

interface AlgorithmStepDetailsProps {
  graph: GraphData;
  sourceId: string;
  targetId: string;
  algorithm: AlgorithmType;
  stepsHistory: StepState[];
  currentStepIndex: number;
  setCurrentStepIndex: (index: number) => void;
}

export const AlgorithmStepDetails: React.FC<AlgorithmStepDetailsProps> = ({
  graph,
  sourceId,
  targetId,
  algorithm,
  stepsHistory,
  currentStepIndex,
  setCurrentStepIndex,
}) => {
  // Primary View Mode: 'overview' (概览模式) vs 'detailed' (细粒度模式)
  const [viewMode, setViewMode] = useState<'overview' | 'detailed'>('overview');

  // Sub-tabs inside Detailed Mode
  const [detailedSubTab, setDetailedSubTab] = useState<'codeState' | 'fullTable' | 'pathTrace'>('codeState');
  const [filterQuery, setFilterQuery] = useState<string>('');

  // Auto-play state & Playback speed slider
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1); // 0.25x to 3.0x

  // Auto-Play timer effect
  useEffect(() => {
    let timerId: NodeJS.Timeout | null = null;
    if (isPlaying) {
      const delay = Math.round(1000 / playbackSpeed);
      timerId = setInterval(() => {
        setCurrentStepIndex((prevIndex) => {
          if (prevIndex < stepsHistory.length - 1) {
            return prevIndex + 1;
          } else {
            setIsPlaying(false);
            return prevIndex;
          }
        });
      }, delay);
    }
    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [isPlaying, playbackSpeed, stepsHistory.length, setCurrentStepIndex]);

  const currentStep = stepsHistory[currentStepIndex] || stepsHistory[0];
  const prevStep = currentStepIndex > 0 ? stepsHistory[currentStepIndex - 1] : null;

  const sourceNode = graph.nodes.find(n => n.id === sourceId);
  const targetNode = graph.nodes.find(n => n.id === targetId);

  // Extract critical convergence points across the execution history
  const getCriticalMilestones = () => {
    if (!stepsHistory || stepsHistory.length === 0) return [];

    const milestones: {
      stepIndex: number;
      step: StepState;
      type: 'init' | 'relaxation' | 'visited' | 'converged';
      title: string;
      nodeLabel?: string;
      oldDist?: number;
      newDist?: number;
    }[] = [];

    // 1. Initialization Milestone
    milestones.push({
      stepIndex: 0,
      step: stepsHistory[0],
      type: 'init',
      title: `起点 [${sourceNode?.label || sourceId || 'Source'}] 初始化`,
      nodeLabel: sourceNode?.label || sourceId,
      newDist: 0,
    });

    // 2. Track distance updates & node settlement milestones
    stepsHistory.forEach((step, idx) => {
      if (idx === 0) return;
      const prev = stepsHistory[idx - 1];

      // Check if dist[v] updated
      let relaxedNodeId: string | null = null;
      let oldD = Infinity;
      let newD = Infinity;

      Object.keys(step.dist).forEach(nId => {
        if (step.dist[nId] !== prev.dist[nId]) {
          relaxedNodeId = nId;
          oldD = prev.dist[nId];
          newD = step.dist[nId];
        }
      });

      if (relaxedNodeId) {
        const nLabel = graph.nodes.find(n => n.id === relaxedNodeId)?.label || relaxedNodeId;
        milestones.push({
          stepIndex: idx,
          step,
          type: 'relaxation',
          title: `节点 [${nLabel}] 最短距离松弛至 ${newD}`,
          nodeLabel: nLabel,
          oldDist: oldD,
          newDist: newD,
        });
      }

      // Check target node convergence
      if (targetId && step.visited?.includes(targetId) && !prev.visited?.includes(targetId)) {
        const tLabel = targetNode?.label || targetId;
        milestones.push({
          stepIndex: idx,
          step,
          type: 'converged',
          title: `终点 [${tLabel}] 获得确定性最优解`,
          nodeLabel: tLabel,
          newDist: step.dist[targetId],
        });
      }
    });

    // 3. Final Step
    if (stepsHistory.length > 1 && milestones[milestones.length - 1]?.stepIndex !== stepsHistory.length - 1) {
      const lastIdx = stepsHistory.length - 1;
      milestones.push({
        stepIndex: lastIdx,
        step: stepsHistory[lastIdx],
        type: 'converged',
        title: '全图演化完成，算法收敛结束',
      });
    }

    return milestones;
  };

  const milestones = getCriticalMilestones();

  // Reconstruct path
  const reconstructPath = (step: StepState) => {
    if (!targetId || !sourceId || !step) return { pathNodes: [], pathEdges: [], totalCost: Infinity };
    
    const prev = step.prev;
    const pathNodes: string[] = [];
    const pathEdges: { source: string; target: string; weight: number }[] = [];
    
    let curr = targetId;
    const visitedSet = new Set<string>();

    while (curr && curr !== sourceId && !visitedSet.has(curr)) {
      visitedSet.add(curr);
      const parent = prev[curr];
      if (!parent) break;

      const edge = graph.edges.find(e =>
        (e.source === parent && e.target === curr) ||
        (!graph.isDirected && e.source === curr && e.target === parent)
      );

      if (edge) {
        pathEdges.unshift({
          source: parent,
          target: curr,
          weight: edge.weight
        });
      }
      pathNodes.unshift(curr);
      curr = parent;
    }

    if (curr === sourceId) {
      pathNodes.unshift(sourceId);
      const totalCost = step.dist[targetId];
      return { pathNodes, pathEdges, totalCost };
    }

    return { pathNodes: [], pathEdges: [], totalCost: Infinity };
  };

  const currentPathInfo = reconstructPath(currentStep);

  // Filter full steps
  const filteredSteps = stepsHistory.map((s, idx) => ({ step: s, originalIndex: idx })).filter(item => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    return (
      item.step.description.toLowerCase().includes(q) ||
      (item.step.currNodeId && item.step.currNodeId.toLowerCase().includes(q)) ||
      `step ${item.originalIndex + 1}`.includes(q)
    );
  });

  // Generate algorithm pseudocode according to algorithm type
  const getAlgorithmCodeSnippet = () => {
    if (algorithm === 'floyd') {
      return [
        { line: 1, code: 'for k in nodes:  # 中转点 k', active: true },
        { line: 2, code: '  for i in nodes:  # 起点 i', active: true },
        { line: 3, code: '    for j in nodes:  # 终点 j', active: true },
        { line: 4, code: '      if dist[i][k] + dist[k][j] < dist[i][j]:', active: true },
        { line: 5, code: '        dist[i][j] = dist[i][k] + dist[k][j]', active: currentStep?.description.includes('更新') || false },
        { line: 6, code: '        path[i][j] = path[k][j]', active: currentStep?.description.includes('更新') || false },
      ];
    } else if (algorithm === 'bellman') {
      return [
        { line: 1, code: 'for pass in range(|V| - 1): # 迭代松弛轮次', active: true },
        { line: 2, code: '  for edge(u, v, weight) in edges:', active: true },
        { line: 3, code: '    if dist[u] != inf and dist[u] + weight < dist[v]:', active: true },
        { line: 4, code: '      dist[v] = dist[u] + weight  # 触发距离更新', active: currentStep?.relaxedEdges && currentStep.relaxedEdges.length > 0 },
        { line: 5, code: '      prev[v] = u', active: currentStep?.relaxedEdges && currentStep.relaxedEdges.length > 0 },
      ];
    } else {
      // Default: Dijkstra
      return [
        { line: 1, code: 'u = min_distance_unvisited_node(Q) # 弹出已知距离最小节点', active: true },
        { line: 2, code: 'S.add(u) # 标记节点 u 进入确定集 S', active: currentStep?.visited?.includes(currentStep?.currNodeId || '') || false },
        { line: 3, code: 'for neighbor v, weight in adj[u]: # 遍历邻接边', active: true },
        { line: 4, code: '  if dist[u] + weight < dist[v]: # 三角不等式松弛检查', active: true },
        { line: 5, code: '    dist[v] = dist[u] + weight # 更新更优距离', active: currentStep?.relaxedEdges && currentStep.relaxedEdges.length > 0 },
        { line: 6, code: '    prev[v] = u # 更新前驱指针', active: currentStep?.relaxedEdges && currentStep.relaxedEdges.length > 0 },
      ];
    }
  };

  const codeLines = getAlgorithmCodeSnippet();

  return (
    <div className="bg-white/70 backdrop-blur-md border border-slate-200/80 rounded-2xl p-5 shadow-sm text-slate-800 flex flex-col space-y-4">
      {/* Top Header & Dual Mode Switcher Banner */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200">
            <ListTree className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <span>求解步骤精细展示模块</span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full font-mono font-bold uppercase">
                {algorithm} Step Engine
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              提供时间轴概览收敛点与代码级的细粒度 dist[v] 松弛逻辑拆解
            </p>
          </div>
        </div>

        {/* Primary Dual View Mode Switcher */}
        <div className="flex items-center space-x-1.5 bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/90 text-xs">
          <button
            onClick={() => setViewMode('overview')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-extrabold transition-all ${
              viewMode === 'overview'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>概览模式 (时间轴关键收敛点)</span>
          </button>

          <button
            onClick={() => setViewMode('detailed')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-extrabold transition-all ${
              viewMode === 'detailed'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>细粒度模式 (dist[v]松弛代码逻辑)</span>
          </button>
        </div>
      </div>

      {/* Dynamic Playback & Speed Controls Bar (自动播放与滑动条调速) */}
      <div className="bg-white/80 border border-slate-200/80 p-3.5 rounded-xl shadow-2xs flex items-center justify-between flex-wrap gap-3">
        {/* Playback Step Control Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIndex(0);
            }}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition border border-slate-200/80"
            title="重置演练步至起点"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIndex(Math.max(0, currentStepIndex - 1));
            }}
            disabled={currentStepIndex === 0}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 rounded-lg transition border border-slate-200/80"
            title="上一步松弛操作"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Main Auto Play / Pause Toggle Button */}
          <button
            onClick={() => {
              if (currentStepIndex >= stepsHistory.length - 1) {
                setCurrentStepIndex(0);
              }
              setIsPlaying(!isPlaying);
            }}
            className={`px-4 py-2 font-bold rounded-lg transition shadow-sm flex items-center space-x-2 text-xs ${
              isPlaying
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-200'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-200'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-white" />
                <span>暂停自动演练</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>{currentStepIndex >= stepsHistory.length - 1 ? '重新自动演练' : '自动播放求解松弛'}</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIndex(Math.min(stepsHistory.length - 1, currentStepIndex + 1));
            }}
            disabled={currentStepIndex === stepsHistory.length - 1}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 rounded-lg transition border border-slate-200/80"
            title="下一步松弛操作"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Step Counter Indicator */}
        <div className="flex items-center space-x-2 text-xs font-mono font-bold text-slate-700 bg-slate-100/90 border border-slate-200 px-3 py-1.5 rounded-lg">
          <span className="text-slate-500 font-sans">当前步:</span>
          <span className="text-indigo-600 text-sm">#{currentStepIndex + 1}</span>
          <span className="text-slate-400">/</span>
          <span className="text-slate-600">{stepsHistory.length}</span>
        </div>

        {/* Playback Speed Range Slider */}
        <div className="flex items-center space-x-3 bg-slate-50 border border-slate-200/90 p-2 rounded-xl text-xs">
          <div className="flex items-center space-x-1.5 text-slate-700 font-bold shrink-0">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span>播放速度:</span>
            <span className="bg-indigo-100 text-indigo-800 font-mono px-2 py-0.5 rounded text-[11px]">
              {playbackSpeed}x
            </span>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-[10px] text-slate-400 font-medium">慢 (0.25x)</span>
            <input
              type="range"
              min="0.25"
              max="3.0"
              step="0.25"
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
              className="w-28 sm:w-36 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <span className="text-[10px] text-slate-400 font-medium">快 (3.0x)</span>
          </div>

          <div className="hidden xl:flex items-center space-x-1 text-[10px] text-slate-500 border-l border-slate-200 pl-2">
            <span>帧间隔:</span>
            <span className="font-mono font-bold text-indigo-600">{Math.round(1000 / playbackSpeed)}ms</span>
          </div>
        </div>
      </div>

      {/* ================= MODE 1: OVERVIEW TIMELINE MODE ================= */}
      {viewMode === 'overview' && (
        <div className="space-y-4 text-xs">
          {/* Summary Metrics Cards Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-slate-500 font-medium block mb-1">总演化帧数</span>
              <span className="text-lg font-extrabold text-slate-900 font-mono">
                {stepsHistory.length} <span className="text-xs font-normal text-slate-400">Frames</span>
              </span>
            </div>

            <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-slate-500 font-medium block mb-1">关键收敛里程碑</span>
              <span className="text-lg font-extrabold text-indigo-700 font-mono">
                {milestones.length} <span className="text-xs font-normal text-slate-400">Events</span>
              </span>
            </div>

            <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-slate-500 font-medium block mb-1">当前焦点步骤</span>
              <span className="text-lg font-extrabold text-amber-700 font-mono">
                #{currentStepIndex + 1}
              </span>
            </div>

            <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-slate-500 font-medium block mb-1">当前目标计算花费</span>
              <span className="text-lg font-extrabold text-emerald-700 font-mono">
                {currentStep?.dist[targetId] === Infinity ? '∞' : currentStep?.dist[targetId]}
              </span>
            </div>
          </div>

          {/* Timeline View */}
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-bold text-slate-900 flex items-center space-x-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>算法演化收敛时间轴 (Key Convergence Timeline)</span>
              </h4>
              <span className="text-slate-400 text-[11px] font-medium">点击任意收敛节点可一键跳转演练画板</span>
            </div>

            {/* Timeline Stream */}
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-indigo-100">
              {milestones.map((m, idx) => {
                const isSelected = m.stepIndex === currentStepIndex;

                return (
                  <div key={idx} className="relative group">
                    {/* Timeline Node Bullet */}
                    <div className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      isSelected 
                        ? 'bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-100 scale-110 z-10' 
                        : 'bg-white border-indigo-400 text-indigo-600 group-hover:border-indigo-600'
                    }`}>
                      <div className="w-2 h-2 rounded-full bg-current" />
                    </div>

                    {/* Timeline Card */}
                    <div 
                      onClick={() => setCurrentStepIndex(m.stepIndex)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/90 border-indigo-300 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded font-mono font-bold text-[11px]">
                            帧 #{m.stepIndex + 1}
                          </span>
                          <span className="font-extrabold text-slate-900 text-xs">
                            {m.title}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          {m.oldDist !== undefined && m.newDist !== undefined && (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded font-mono font-bold text-[11px] flex items-center space-x-1">
                              <TrendingDown className="w-3 h-3 text-emerald-600" />
                              <span>dist[{m.nodeLabel}]: {m.oldDist === Infinity ? '∞' : m.oldDist} ➔ {m.newDist}</span>
                            </span>
                          )}

                          <button
                            onClick={(e) => { e.stopPropagation(); setCurrentStepIndex(m.stepIndex); }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              isSelected ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-700 border border-slate-200 hover:bg-indigo-50'
                            }`}
                          >
                            {isSelected ? '当前所在帧' : '跳转演练'}
                          </button>
                        </div>
                      </div>

                      <p className="text-slate-600 text-[11px] mt-1.5 font-medium">
                        {m.step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE 2: DETAILED CODE & STATE LOGIC MODE ================= */}
      {viewMode === 'detailed' && (
        <div className="space-y-4 text-xs">
          {/* Sub Navigation Bar for Detailed Mode */}
          <div className="flex items-center justify-between bg-slate-100/80 p-1 rounded-xl border border-slate-200/80 text-xs flex-wrap gap-2">
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setDetailedSubTab('codeState')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center space-x-1.5 ${
                  detailedSubTab === 'codeState' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>松弛代码行与 dist[v] 实时状态</span>
              </button>

              <button
                onClick={() => setDetailedSubTab('fullTable')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center space-x-1.5 ${
                  detailedSubTab === 'fullTable' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>全过程求解轨迹表 ({stepsHistory.length} 步)</span>
              </button>

              <button
                onClick={() => setDetailedSubTab('pathTrace')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center space-x-1.5 ${
                  detailedSubTab === 'pathTrace' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitCommit className="w-3.5 h-3.5" />
                <span>路径逆向回溯推导</span>
              </button>
            </div>

            {/* Frame Controls */}
            <div className="flex items-center space-x-2 px-2">
              <button
                onClick={() => setCurrentStepIndex(Math.max(0, currentStepIndex - 1))}
                disabled={currentStepIndex === 0}
                className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg disabled:opacity-40 hover:bg-slate-50"
              >
                ◀ 上一步
              </button>
              <span className="font-mono font-bold text-indigo-700">
                #{currentStepIndex + 1} / {stepsHistory.length}
              </span>
              <button
                onClick={() => setCurrentStepIndex(Math.min(stepsHistory.length - 1, currentStepIndex + 1))}
                disabled={currentStepIndex === stepsHistory.length - 1}
                className="px-2.5 py-1 bg-indigo-600 text-white font-bold rounded-lg disabled:opacity-40 hover:bg-indigo-500"
              >
                下一步 ▶
              </button>
            </div>
          </div>

          {/* Sub-Tab Content 1: Code Logic + dist[v] State */}
          {detailedSubTab === 'codeState' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Column: Algorithm Code Snippet with Active Line Highlight */}
              <div className="lg:col-span-5 bg-slate-900 text-slate-100 p-4 rounded-xl shadow-2xs font-mono space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-cyan-400 flex items-center space-x-1.5">
                    <Code2 className="w-4 h-4" />
                    <span>{algorithm.toUpperCase()} 算法底层松弛代码逻辑</span>
                  </span>
                  <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">Python Pseudocode</span>
                </div>

                <div className="space-y-1 text-xs">
                  {codeLines.map((l) => (
                    <div
                      key={l.line}
                      className={`flex items-center space-x-3 px-2 py-1 rounded font-mono transition ${
                        l.active
                          ? 'bg-indigo-950/90 text-cyan-200 border-l-2 border-cyan-400 font-bold'
                          : 'text-slate-500 opacity-60'
                      }`}
                    >
                      <span className="text-slate-600 w-4 text-right select-none">{l.line}</span>
                      <span className="whitespace-pre">{l.code}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  当前触发动作: <strong className="text-amber-300 font-bold">{currentStep?.description}</strong>
                </div>
              </div>

              {/* Right Column: Real-time dist[v] Array & State Delta */}
              <div className="lg:col-span-7 bg-white/80 border border-slate-200/80 p-4 rounded-xl shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>距离向量 dist[v] 实时变化快照</span>
                  </h4>
                  <span className="text-[11px] text-slate-500 font-medium">高亮显示本帧发生更动节点</span>
                </div>

                {/* Grid of Nodes' dist[v] */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {graph.nodes.map(n => {
                    const currentDist = currentStep?.dist[n.id];
                    const prevDist = prevStep ? prevStep.dist[n.id] : undefined;
                    const isChanged = prevDist !== undefined && prevDist !== currentDist;
                    const isVisited = currentStep?.visited?.includes(n.id);
                    const isCurr = currentStep?.currNodeId === n.id;

                    return (
                      <div
                        key={n.id}
                        className={`p-3 rounded-xl border font-mono transition ${
                          isChanged
                            ? 'bg-emerald-50/90 border-emerald-300 shadow-xs ring-2 ring-emerald-200'
                            : (isCurr
                              ? 'bg-amber-50 border-amber-300'
                              : 'bg-slate-50/80 border-slate-200')
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-900 text-xs">
                            {n.label}
                          </span>
                          {isChanged && (
                            <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[9px] font-bold animate-pulse">
                              UPDATED
                            </span>
                          )}
                          {isVisited && !isChanged && (
                            <span className="px-1.5 py-0.2 bg-indigo-100 text-indigo-700 rounded text-[9px] font-bold">
                              SETTLED
                            </span>
                          )}
                        </div>

                        <div className="text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>dist[{n.label}]:</span>
                            <strong className={`font-bold ${isChanged ? 'text-emerald-700 text-sm' : 'text-slate-900'}`}>
                              {currentDist === Infinity ? '∞' : currentDist}
                            </strong>
                          </div>

                          {prevDist !== undefined && (
                            <div className="flex justify-between text-[10px] text-slate-400 border-t border-slate-200/60 pt-1 mt-1">
                              <span>上一帧:</span>
                              <span>{prevDist === Infinity ? '∞' : prevDist}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inequality Relaxation Logic Box */}
                <div className="bg-indigo-50/80 border border-indigo-200 p-3 rounded-xl space-y-1.5 text-indigo-900 font-mono text-xs">
                  <div className="font-bold text-indigo-950 flex items-center space-x-1.5">
                    <Activity className="w-4 h-4 text-indigo-600" />
                    <span>三角不等式松弛判定表达式 (Relaxation Inequality):</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-indigo-200 font-bold text-center text-indigo-800 text-xs">
                    {currentStep?.currNodeId ? (
                      `dist[${graph.nodes.find(n => n.id === currentStep.currNodeId)?.label || currentStep.currNodeId}] + weight < dist[neighbor]`
                    ) : (
                      '无活动松弛节点'
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sub-Tab Content 2: Full Execution Table */}
          {detailedSubTab === 'fullTable' && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    placeholder="搜索步骤描述、节点名称或关键字..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                  />
                </div>
                <span className="text-slate-500 font-medium text-[11px]">
                  点击表格中的任意步骤行可直接跳转画板演练
                </span>
              </div>

              <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white/90 shadow-2xs max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-bold z-10">
                    <tr>
                      <th className="p-2.5 w-16 text-center">帧号</th>
                      <th className="p-2.5">焦点节点/边</th>
                      <th className="p-2.5">推导与松弛动作</th>
                      <th className="p-2.5">距离向量 dist[] 快照</th>
                      <th className="p-2.5 text-center">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSteps.map(({ step, originalIndex }) => {
                      const isActive = originalIndex === currentStepIndex;
                      const focusNodeLabel = step.currNodeId ? (graph.nodes.find(n => n.id === step.currNodeId)?.label || step.currNodeId) : '-';

                      return (
                        <tr
                          key={originalIndex}
                          onClick={() => setCurrentStepIndex(originalIndex)}
                          className={`cursor-pointer transition ${
                            isActive
                              ? 'bg-indigo-50/90 font-bold border-l-4 border-l-indigo-600'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <td className="p-2.5 text-center font-mono font-bold text-indigo-700">
                            #{originalIndex + 1}
                          </td>
                          <td className="p-2.5 font-bold text-slate-900">
                            {focusNodeLabel}
                          </td>
                          <td className="p-2.5 text-slate-800">
                            {step.description}
                          </td>
                          <td className="p-2.5 font-mono text-[11px]">
                            <div className="flex flex-wrap gap-1">
                              {graph.nodes.map(n => {
                                const d = step.dist[n.id];
                                const dStr = d === undefined ? '' : (d === Infinity ? '∞' : d);
                                return (
                                  <span key={n.id} className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-700">
                                    {n.label}:{dStr}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td className="p-2.5 text-center">
                            <button
                              onClick={(e) => { e.stopPropagation(); setCurrentStepIndex(originalIndex); }}
                              className={`px-2 py-1 rounded text-[11px] font-bold ${
                                isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              {isActive ? '当前演练' : '跳转此帧'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Tab Content 3: Path Reconstruction */}
          {detailedSubTab === 'pathTrace' && (
            <div className="space-y-4 text-xs">
              <div className="bg-white/80 border border-slate-200/80 p-4 rounded-xl shadow-2xs space-y-3">
                <h4 className="font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-2">
                  <GitCommit className="w-4 h-4 text-indigo-600" />
                  <span>前驱指针 prev[v] 逆向回溯推导 ({sourceNode?.label || sourceId} ➔ {targetNode?.label || targetId})</span>
                </h4>

                {currentPathInfo.pathNodes.length > 0 ? (
                  <div className="space-y-4">
                    <div className="bg-indigo-50/70 border border-indigo-200 p-3 rounded-xl flex items-center flex-wrap gap-2 text-indigo-900 font-bold">
                      <span className="text-slate-600 text-xs font-semibold">最短路径节点链:</span>
                      {currentPathInfo.pathNodes.map((nId, idx) => {
                        const label = graph.nodes.find(n => n.id === nId)?.label || nId;
                        return (
                          <React.Fragment key={nId}>
                            <span className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg shadow-2xs text-indigo-900">
                              {label}
                            </span>
                            {idx < currentPathInfo.pathNodes.length - 1 && (
                              <ArrowRight className="w-4 h-4 text-indigo-500" />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      <span className="font-bold text-slate-800 block">各断段边权累加推导 (Cost Additive Analysis):</span>
                      <div className="space-y-1.5 font-mono">
                        {currentPathInfo.pathEdges.map((pe, idx) => {
                          const sLabel = graph.nodes.find(n => n.id === pe.source)?.label || pe.source;
                          const tLabel = graph.nodes.find(n => n.id === pe.target)?.label || pe.target;
                          return (
                            <div key={idx} className="flex justify-between items-center p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800">
                              <span className="font-bold">路段 {idx + 1}: [{sLabel}] ➔ [{tLabel}]</span>
                              <span className="text-indigo-700 font-extrabold">权值 w = {pe.weight}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-slate-200 flex justify-between items-center font-bold text-sm text-slate-900">
                        <span>全程最短路径总和:</span>
                        <span className="text-emerald-700 font-extrabold text-base">
                          {currentPathInfo.totalCost === Infinity ? '不可达 (∞)' : currentPathInfo.totalCost}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                    <p className="font-bold mb-1">当前起点到终点在当前步骤下尚未连通</p>
                    <p className="text-xs text-slate-400">请尝试推进播放进度条，或检查图中是否存在可达路径</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
