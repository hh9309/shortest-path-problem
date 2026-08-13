import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  RotateCcw, 
  Zap, 
  AlertTriangle, 
  Table, 
  Activity, 
  CheckCircle, 
  Sliders,
  Maximize2
} from 'lucide-react';
import { GraphData, AlgorithmType, StepState } from '../types';
import { runDijkstra, runSPFA, runBellmanFord, runFloydWarshall } from '../utils/graphAlgorithms';

interface AlgorithmControlsProps {
  graph: GraphData;
  sourceId: string;
  setSourceId: (id: string) => void;
  targetId: string;
  setTargetId: (id: string) => void;
  algorithm: AlgorithmType;
  setAlgorithm: (algo: AlgorithmType) => void;
  currentStepIndex: number;
  setCurrentStepIndex: (idx: number) => void;
  stepsHistory: StepState[];
  setStepsHistory: (steps: StepState[]) => void;
  onHighlightPath: (edgeIds: string[]) => void;
}

export const AlgorithmControls: React.FC<AlgorithmControlsProps> = ({
  graph,
  sourceId,
  setSourceId,
  targetId,
  setTargetId,
  algorithm,
  setAlgorithm,
  currentStepIndex,
  setCurrentStepIndex,
  stepsHistory,
  setStepsHistory,
  onHighlightPath
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1); // 0.5x, 1x, 2x, 4x
  const [viewMode, setViewMode] = useState<'vector' | 'matrix'>('vector');

  // Re-run algorithm trace when graph, source, or algorithm changes
  useEffect(() => {
    let steps: StepState[] = [];
    const sId = sourceId || (graph.nodes[0]?.id ?? '');

    if (algorithm === 'dijkstra') {
      steps = runDijkstra(graph, sId);
    } else if (algorithm === 'spfa') {
      steps = runSPFA(graph, sId);
    } else if (algorithm === 'bellman-ford') {
      steps = runBellmanFord(graph, sId);
    } else if (algorithm === 'floyd-warshall') {
      steps = runFloydWarshall(graph);
    }

    setStepsHistory(steps);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [graph, sourceId, algorithm]);

  // Auto-Play Timer Effect
  useEffect(() => {
    let interval: any = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentStepIndex(prev => {
          if (prev < stepsHistory.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, 1000 / speed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, stepsHistory.length, speed]);

  const currentStep = stepsHistory[currentStepIndex] || stepsHistory[0];

  // Trace back shortest path from source to target if available
  useEffect(() => {
    if (currentStep && targetId && sourceId) {
      const prev = currentStep.prev;
      const pathEdgeIds: string[] = [];

      let curr = targetId;
      while (curr && prev[curr] && curr !== sourceId) {
        const parent = prev[curr]!;
        const edge = graph.edges.find(e =>
          (e.source === parent && e.target === curr) ||
          (!graph.isDirected && e.source === curr && e.target === parent)
        );
        if (edge) pathEdgeIds.push(edge.id);
        curr = parent;
      }

      onHighlightPath(pathEdgeIds);
    }
  }, [currentStepIndex, targetId, sourceId]);

  return (
    <div className="bg-white/70 backdrop-blur-md border border-slate-200/80 rounded-2xl p-4 shadow-sm text-slate-800 flex flex-col space-y-4">
      {/* Algorithm Paradigm Switcher */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-200 shadow-2xs">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">双范式分步求解引擎</h3>
            <p className="text-xs text-slate-500">实时观察边松弛 (Relaxation)、距离更新向量与中继状态</p>
          </div>
        </div>

        {/* Algorithm Buttons ("多用切片") */}
        <div className="flex items-center space-x-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80 text-xs">
          <button
            onClick={() => setAlgorithm('dijkstra')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              algorithm === 'dijkstra' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dijkstra (贪心/正权)
          </button>
          <button
            onClick={() => setAlgorithm('spfa')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              algorithm === 'spfa' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            SPFA (队列松弛)
          </button>
          <button
            onClick={() => setAlgorithm('bellman-ford')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              algorithm === 'bellman-ford' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bellman-Ford (负权负环)
          </button>
          <button
            onClick={() => setAlgorithm('floyd-warshall')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              algorithm === 'floyd-warshall' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Floyd-Warshall (全网全对)
          </button>
        </div>
      </div>

      {/* Source & Target Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="flex items-center space-x-2 bg-white/80 p-2 rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-emerald-700 font-bold shrink-0">起点 S:</span>
          <select
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
          >
            {graph.nodes.map(n => (
              <option key={n.id} value={n.id}>
                [{n.label}] (ID: {n.id})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-2 bg-white/80 p-2 rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-rose-700 font-bold shrink-0">终点 T:</span>
          <select
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
          >
            {graph.nodes.map(n => (
              <option key={n.id} value={n.id}>
                [{n.label}] (ID: {n.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Execution Animation Bar */}
      <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs flex items-center justify-between flex-wrap gap-3">
        {/* Playback Controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentStepIndex(0)}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
            title="重置步骤"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentStepIndex(Math.max(0, currentStepIndex - 1))}
            disabled={currentStepIndex === 0}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 rounded-lg transition"
            title="上一步"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg transition shadow-md shadow-indigo-200 flex items-center space-x-1.5 text-xs"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{isPlaying ? '暂停演练' : '自动演示'}</span>
          </button>

          <button
            onClick={() => setCurrentStepIndex(Math.min(stepsHistory.length - 1, currentStepIndex + 1))}
            disabled={currentStepIndex === stepsHistory.length - 1}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 rounded-lg transition"
            title="下一步"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress & Speed Selector */}
        <div className="flex items-center space-x-4">
          <div className="text-xs font-mono font-bold text-slate-700">
            帧: <span className="text-indigo-600">{currentStepIndex + 1}</span> / {stepsHistory.length}
          </div>

          <div className="flex items-center space-x-1 bg-slate-100 border border-slate-200 p-1 rounded-lg text-xs">
            <span className="text-slate-500 text-[11px] px-1 font-semibold">倍速:</span>
            {[0.5, 1, 2, 4].map(s => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2 py-0.5 rounded font-bold ${
                  speed === s ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Negative Cycle Warning Banner if detected */}
      {currentStep?.negativeCycleDetected && (
        <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-start space-x-3 text-rose-800 text-xs shadow-2xs animate-pulse">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <strong className="text-rose-900 font-bold block mb-0.5">🚨 捕捉到负权回路 (Negative Cycle Alert)</strong>
            <p className="text-rose-700 leading-relaxed">
              当前网络中存在使路径长度可无限缩小的负权回路！在该负环上持续绕行会导致无限套利，经典单源最短路径在此无有限收敛解。
            </p>
          </div>
        </div>
      )}

      {/* Step Description & Formula Card */}
      <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs text-xs space-y-1">
        <div className="text-slate-500 font-semibold flex items-center justify-between">
          <span>当前松弛帧说明:</span>
          <span className="text-indigo-600 font-mono font-bold">松弛定理: dist[v] &gt; dist[u] + w(u,v)</span>
        </div>
        <p className="font-bold text-slate-900 text-sm">
          {currentStep?.description || '计算完成'}
        </p>
      </div>

      {/* Vector vs Floyd Matrix View Tabs */}
      {algorithm === 'floyd-warshall' ? (
        /* Floyd Matrix Grid View */
        <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs overflow-x-auto text-xs">
          <h4 className="font-bold text-slate-800 mb-2">Floyd-Warshall 全网对距离矩阵 D^(k)</h4>
          <table className="w-full text-center border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                <th className="p-2 font-bold">起点 \ 终点</th>
                {graph.nodes.map(n => (
                  <th key={n.id} className="p-2 font-bold text-slate-800">{n.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {graph.nodes.map((rowNode, rowIndex) => (
                <tr key={rowNode.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-2 font-bold text-indigo-700 bg-indigo-50/50">{rowNode.label}</td>
                  {graph.nodes.map((colNode, colIndex) => {
                    const val = currentStep?.floydMatrix?.[rowIndex]?.[colIndex];
                    const valStr = val === undefined ? '' : (val === Infinity ? '∞' : val.toString());
                    const isUpdated = currentStep?.iStep === rowIndex && currentStep?.jStep === colIndex;

                    return (
                      <td
                        key={colNode.id}
                        className={`p-2 font-mono transition ${
                          isUpdated ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300' : 'text-slate-800 font-medium'
                        }`}
                      >
                        {valStr}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Distance & Predecessor Vector Cards */
        <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs text-xs space-y-2">
          <h4 className="font-bold text-slate-800">实时距离向量 dist[v] & 前驱指针 prev[v]</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {graph.nodes.map(node => {
              const dVal = currentStep?.dist[node.id];
              const dStr = dVal === undefined ? '' : (dVal === Infinity ? '∞' : dVal.toString());
              const pVal = currentStep?.prev[node.id];
              const pLabel = pVal ? (graph.nodes.find(n => n.id === pVal)?.label || pVal) : 'None';

              const isCurr = currentStep?.currNodeId === node.id;
              const isVisited = currentStep?.visited?.includes(node.id);

              return (
                <div
                  key={node.id}
                  className={`p-2 rounded-xl border transition shadow-2xs ${
                    isCurr
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : (isVisited
                          ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
                          : 'bg-slate-50 border-slate-200 text-slate-800')
                  }`}
                >
                  <div className="font-bold text-slate-900 flex items-center justify-between mb-1">
                    <span>{node.label}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">ID: {node.id}</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-500 font-medium">dist:</span>
                    <span className="font-bold text-indigo-600">{dStr}</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-500 font-medium">prev:</span>
                    <span className="font-bold text-emerald-600">{pLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step Trace Logs Feeds */}
      <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80 shadow-2xs text-xs">
        <h4 className="font-bold text-slate-800 mb-1.5 flex items-center space-x-1">
          <Activity className="w-3.5 h-3.5 text-indigo-600" />
          <span>算法内部控制台日志 Stream:</span>
        </h4>
        <div className="bg-slate-900 border border-slate-800 text-slate-200 rounded-lg p-2.5 max-h-32 overflow-y-auto font-mono text-[11px] space-y-1 shadow-inner">
          {currentStep?.logs?.map((log, idx) => (
            <div key={idx} className="leading-relaxed">
              {log}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
