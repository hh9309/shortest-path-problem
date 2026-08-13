import React, { useState } from 'react';
import { 
  Download, 
  Printer, 
  FileText, 
  CheckCircle2, 
  Network, 
  X, 
  Share2,
  BookOpen,
  BarChart3,
  Route,
  Activity,
  AlertTriangle,
  Lightbulb,
  Check,
  Zap,
  ShieldAlert,
  Layers,
  ArrowRight,
  TrendingUp,
  Clock
} from 'lucide-react';
import { GraphData, AlgorithmType, StepState } from '../types';
import { computeGraphMetrics } from '../utils/graphAlgorithms';

interface ReportModalProps {
  graph: GraphData;
  sourceId: string;
  targetId: string;
  algorithm: AlgorithmType;
  stepsHistory: StepState[];
  currentStepIndex: number;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  graph,
  sourceId,
  targetId,
  algorithm,
  stepsHistory,
  currentStepIndex,
  onClose
}) => {
  const [activeSection, setActiveSection] = useState<'all' | 'sec1' | 'sec2' | 'sec3' | 'sec4' | 'sec5' | 'sec6'>('all');

  const sourceNode = graph.nodes.find(n => n.id === sourceId);
  const targetNode = graph.nodes.find(n => n.id === targetId);
  const currentStep = stepsHistory[currentStepIndex] || stepsHistory[stepsHistory.length - 1];
  const metrics = computeGraphMetrics(graph);

  // Trace final path
  const pathNodes: string[] = [];
  const pathNodeIds: string[] = [];
  if (currentStep && targetId && sourceId) {
    let curr: string | null = targetId;
    const visited = new Set<string>();
    while (curr && !visited.has(curr)) {
      visited.add(curr);
      const nodeLabel = graph.nodes.find(n => n.id === curr)?.label || curr;
      pathNodes.unshift(nodeLabel);
      pathNodeIds.unshift(curr);
      if (curr === sourceId) break;
      curr = currentStep.prev[curr];
    }
  }

  const isReachable = currentStep?.dist[targetId] !== undefined && currentStep?.dist[targetId] !== Infinity;
  const targetDist = isReachable ? currentStep?.dist[targetId] : '∞ (不可达)';

  // Calculate degree stats
  const degreeList = graph.nodes.map(n => {
    const inDeg = metrics.inDegrees[n.id] || 0;
    const outDeg = metrics.outDegrees[n.id] || 0;
    return {
      id: n.id,
      label: n.label,
      inDeg,
      outDeg,
      totalDeg: inDeg + outDeg
    };
  }).sort((a, b) => b.totalDeg - a.totalDeg);

  const topHubNode = degreeList[0];

  // Relaxation stats
  const totalSteps = stepsHistory.length;
  const relaxationSteps = stepsHistory.filter(s => s.description.includes('松弛') || s.description.includes('更新'));
  const visitedNodesCount = currentStep?.visited ? currentStep.visited.length : 0;

  // Path edge breakdown
  const pathEdges: { source: string; target: string; weight: number }[] = [];
  let pathTotalWeight = 0;
  if (isReachable && pathNodeIds.length > 1) {
    for (let i = 0; i < pathNodeIds.length - 1; i++) {
      const u = pathNodeIds[i];
      const v = pathNodeIds[i + 1];
      const uLabel = graph.nodes.find(n => n.id === u)?.label || u;
      const vLabel = graph.nodes.find(n => n.id === v)?.label || v;
      const edgeObj = graph.edges.find(e => 
        (e.source === u && e.target === v) || (!graph.isDirected && e.source === v && e.target === u)
      );
      const w = edgeObj ? edgeObj.weight : 0;
      pathEdges.push({ source: uLabel, target: vLabel, weight: w });
      pathTotalWeight += w;
    }
  }

  // Max weight edge on shortest path (Bottleneck candidate)
  const maxPathEdge = pathEdges.slice().sort((a, b) => b.weight - a.weight)[0];

  // Algorithm Complexity mapping
  const algorithmInfo = {
    dijkstra: {
      name: "Dijkstra 算法",
      timeComp: "O((|V| + |E|) log |V|)",
      spaceComp: "O(|V|)",
      principle: "基于贪心选择与单调递增性，维护起点到各节点的最短距离估计值，每次挑选未确定集合中 dist 最小的节点进行邻域松弛。",
      suitable: "适用于非负权边的单源最短路径求解"
    },
    bellman: {
      name: "Bellman-Ford 算法",
      timeComp: "O(|V| · |E|)",
      spaceComp: "O(|V|)",
      principle: "基于动态规划递推，对全网所有边进行 |V|-1 轮穷举松弛，第 |V| 轮松弛仍能更新则判断存在负权回路。",
      suitable: "适用于包含负权边的网络拓扑及负权环检测"
    },
    floyd: {
      name: "Floyd-Warshall 算法",
      timeComp: "O(|V|³)",
      spaceComp: "O(|V|²)",
      principle: "基于三重循环的三元组 (k, i, j) 动态规划，依次将节点 k 作为中间插值点，更新点对 (i, j) 之间的最短距离。",
      suitable: "适用于密集图的全源 (All-Pairs) 最短路径求解"
    }
  }[algorithm] || {
    name: algorithm.toUpperCase(),
    timeComp: "O(|V| · |E|)",
    spaceComp: "O(|V|)",
    principle: "图论网络最短路径状态转移与松弛更新求解。",
    suitable: "网络拓扑最短路径分析"
  };

  // Generate Markdown
  const handleDownloadMarkdown = () => {
    const mdContent = `# 图网络最短路径与运筹优化综合实验报告

**实验项目**: 短途/长途网络拓扑求解与卡口诊断实验
**生成时间**: ${new Date().toLocaleString()}
**求解算法**: ${algorithmInfo.name}
**网络模式**: ${graph.isDirected ? '有向图 (Directed Graph)' : '无向图 (Undirected Graph)'}

---

## 一、 实验目的与理论基础 (Objectives & Theoretical Framework)

### 1.1 实验目的
对复杂运筹网络拓扑开展单源/全源最短路径求解，跟踪距离向量 $dist[v]$ 与前驱指针 $prev[v]$ 的松弛演化历程，并针对网络卡口 (Bottlenecks) 和关键割点 (Cut Points) 进行脆弱性诊断与优化评估。

### 1.2 算法理论原理与复杂度
- **算法名称**: ${algorithmInfo.name}
- **时间复杂度**: \`${algorithmInfo.timeComp}\`
- **空间复杂度**: \`${algorithmInfo.spaceComp}\`
- **算法核心原理**: ${algorithmInfo.principle}
- **适用场景**: ${algorithmInfo.suitable}

---

## 二、 实验室图网络拓扑参数 (Network Topology & Metrics)

### 2.1 全网全局统计指标
- **节点总数 |V|**: ${metrics.nodeCount} 个
- **边链路数 |E|**: ${metrics.edgeCount} 条
- **网络拓扑密度 (Density)**: ${metrics.density}
- **链路总权重**: ${metrics.totalWeight} | **平均权重**: ${metrics.edgeCount > 0 ? (metrics.totalWeight / metrics.edgeCount).toFixed(2) : '0'}
- **权重区间**: [ ${metrics.minWeight === Infinity ? 0 : metrics.minWeight}, ${metrics.maxWeight === -Infinity ? 0 : metrics.maxWeight} ]
- **负权边检测**: ${metrics.hasNegativeWeight ? '🚨 包含负权边 (Negative Weight Edges Present)' : '✅ 全网均为非负权边'}

### 2.2 核心枢纽节点 (Hub Nodes & Degree Statistics)
- **拓扑核心枢纽**: [${topHubNode?.label || '无'}] (总度数 = ${topHubNode?.totalDeg || 0}, 出度 = ${topHubNode?.outDeg || 0}, 入度 = ${topHubNode?.inDeg || 0})
${degreeList.slice(0, 5).map((d, i) => `- 排名 ${i + 1}: 节点 [${d.label}] | 入度: ${d.inDeg} | 出度: ${d.outDeg} | 总度数: ${d.totalDeg}`).join('\n')}

---

## 三、 算法求解结果与最优路径 (Optimization Results & Optimal Path)

### 3.1 求解配置与计算结果
- **起止节点**: 起点 S [${sourceNode?.label || sourceId}] ➔ 终点 T [${targetNode?.label || targetId}]
- **最短路径总耗费**: **${targetDist}**
- **最优路线节点序列**: ${pathNodes.length > 0 ? pathNodes.join(' ➔ ') : '不可达 (No connected path)'}

### 3.2 最优路径细分链路明细
${pathEdges.length > 0 ? pathEdges.map((e, idx) => `${idx + 1}. [${e.source}] ➔ [${e.target}] | 权值: ${e.weight}`).join('\n') : '- 暂无连通路径段'}

### 3.3 全网节点最短距离向量与前驱表 (Dist & Prev Vectors)
| 节点 (Node) | 最短距离 dist[v] | 前驱节点 prev[v] | 可达状态 (Status) |
| :--- | :--- | :--- | :--- |
${graph.nodes.map(n => {
  const d = currentStep?.dist[n.id];
  const p = currentStep?.prev[n.id];
  const pLabel = p ? (graph.nodes.find(node => node.id === p)?.label || p) : 'None';
  const status = d === 0 ? '源点 (Source)' : d === Infinity || d === undefined ? '不可达' : '已到达 (Visited)';
  return `| ${n.label} | ${d === Infinity || d === undefined ? '∞' : d} | ${pLabel} | ${status} |`;
}).join('\n')}

---

## 四、 动态松弛演化与状态轨迹 (Relaxation Evolution & Trace Logs)

### 4.1 算法演化迭代统计
- **演化迭代总帧数**: ${totalSteps} 帧
- **确定最终距离节点数**: ${visitedNodesCount} / ${graph.nodes.length}
- **有效松弛更新次数**: ${relaxationSteps.length} 次

### 4.2 核心步骤演示日志 (Execution Logs)
${stepsHistory.map((s, idx) => `**[帧 ${idx + 1}]** ${s.description}\n${s.logs ? s.logs.map(l => `  - ${l}`).join('\n') : ''}`).join('\n\n')}

---

## 五、 网络性能评估与卡口瓶颈诊断 (Performance & Bottleneck Assessment)

### 5.1 最优路径卡口链路 (Path Bottleneck)
${maxPathEdge ? `- **最大负载卡口段**: [${maxPathEdge.source}] ➔ [${maxPathEdge.target}] (权重 = ${maxPathEdge.weight})\n- **卡口权值占比**: ${pathTotalWeight > 0 ? ((maxPathEdge.weight / pathTotalWeight) * 100).toFixed(1) : 0}% 最优路径开销来源于此单段` : '- 当前未形成连通路径卡口'}

### 5.2 拓扑脆弱性与单点故障风险 (Resilience & Cut Points)
- **关键枢纽点风险**: 节点 [${topHubNode?.label}] 承载网络主要连通度，一旦故障可能导致全网分割。
- **路径冗余度评估**: ${metrics.density < 0.3 ? '⚠️ 当前图密度较低 (< 0.3)，存在较高单路径依赖，建议增加平行冗余链路。' : '✅ 当前网络连通密度良好，备用路由丰富。'}

---

## 六、 运筹优化建议与实验结论 (Recommendations & Conclusion)

### 6.1 运筹结构优化策略
1. **降延时/降成本增效**: 针对卡口段 ${maxPathEdge ? `[${maxPathEdge.source} ➔ ${maxPathEdge.target}]` : '高权值边'} 进行扩容或引入平行替代链路。
2. **冗余容灾增强**: 在核心枢纽 [${topHubNode?.label}] 周边增设备用分流节点，降低单点故障风险。
3. **算法适用性结论**: 本实验验证了 ${algorithmInfo.name} 在 ${graph.isDirected ? '有向图' : '无向图'} 拓扑下的 ${algorithmInfo.timeComp} 收敛性能。

---
*最短路问题与网络优化实验室 (Shortest Path Lab) 自动生成*
`;

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `shortest_path_lab_report_${Date.now()}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl max-w-4xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden space-y-4 text-slate-800">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <span>全过程网络优化实验报告</span>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-mono font-bold">
                  Academic & Engineering Report
                </span>
              </h2>
              <p className="text-xs text-slate-500">包含理论基础、拓扑参数、求解路径、演化轨迹、瓶颈诊断与优化建议等 6 大完整模块</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Filter Tabs */}
        <div className="flex items-center space-x-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80 text-xs overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveSection('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'all' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全部 6 大部分
          </button>
          <button
            onClick={() => setActiveSection('sec1')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'sec1' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            一、实验目的与理论
          </button>
          <button
            onClick={() => setActiveSection('sec2')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'sec2' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            二、网络拓扑参数
          </button>
          <button
            onClick={() => setActiveSection('sec3')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'sec3' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            三、求解结果与路径
          </button>
          <button
            onClick={() => setActiveSection('sec4')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'sec4' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            四、动态松弛轨迹
          </button>
          <button
            onClick={() => setActiveSection('sec5')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'sec5' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            五、瓶颈与风险评估
          </button>
          <button
            onClick={() => setActiveSection('sec6')}
            className={`px-3 py-1.5 rounded-lg font-bold transition shrink-0 ${
              activeSection === 'sec6' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            六、运筹优化建议
          </button>
        </div>

        {/* Scrollable Report Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50 border border-slate-200/80 rounded-xl p-5 text-xs text-slate-800 space-y-6 shadow-2xs font-sans">
          
          {/* SECTION 1: 实验目的与理论基础 */}
          {(activeSection === 'all' || activeSection === 'sec1') && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">一、 实验目的与算法理论基础 (Objectives & Theoretical Framework)</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="font-bold text-slate-900 block">1.1 实验目的</span>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    对复杂网络拓扑结构开展最短路径求解与运筹瓶颈分析，观察距离向量 $dist[v]$ 的单调松弛与前驱指针 $prev[v]$ 的逆向路径回溯过程，评估算法的收敛速度与空间开销。
                  </p>
                </div>

                <div className="space-y-1 bg-indigo-50/60 p-3 rounded-lg border border-indigo-200/80">
                  <span className="font-bold text-indigo-900 block flex items-center justify-between">
                    <span>1.2 当前选定算法: {algorithmInfo.name}</span>
                    <span className="font-mono text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-bold">
                      {algorithmInfo.timeComp}
                    </span>
                  </span>
                  <p className="text-slate-700 leading-relaxed text-[11px]">
                    {algorithmInfo.principle}
                  </p>
                  <p className="text-indigo-800 font-medium text-[11px] mt-1">
                    • 适用场景: {algorithmInfo.suitable}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: 实验室图网络拓扑参数 */}
          {(activeSection === 'all' || activeSection === 'sec2') && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">二、 实验室图网络拓扑参数 (Network Topology & Structural Metrics)</h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block font-medium">拓扑模式</span>
                  <strong className="text-slate-900 text-xs">{graph.isDirected ? '有向图 (Directed)' : '无向图 (Undirected)'}</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block font-medium">节点数 |V| / 边数 |E|</span>
                  <strong className="text-slate-900 text-xs">{metrics.nodeCount} 个节点 / {metrics.edgeCount} 条边</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block font-medium">网络密度 (Density)</span>
                  <strong className="text-emerald-700 text-xs">{metrics.density}</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block font-medium">负权边检测</span>
                  <strong className={metrics.hasNegativeWeight ? "text-rose-600 text-xs" : "text-emerald-700 text-xs"}>
                    {metrics.hasNegativeWeight ? '🚨 包含负权边' : '✅ 无负权边'}
                  </strong>
                </div>
              </div>

              {/* Hub Node Analysis */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <span className="font-bold text-slate-800 block">核心枢纽节点 (Top Hub Node):</span>
                <p className="text-slate-600 text-[11px]">
                  全网度数最高的枢纽节点为 <strong className="text-indigo-700">[{topHubNode?.label}]</strong>（总度数: {topHubNode?.totalDeg}, 出度: {topHubNode?.outDeg}, 入度: {topHubNode?.inDeg}）。
                </p>
              </div>
            </div>
          )}

          {/* SECTION 3: 算法求解结果与最优路径 */}
          {(activeSection === 'all' || activeSection === 'sec3') && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                <Route className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">三、 算法求解结果与最优路径 (Optimization Results & Optimal Path)</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-indigo-50/70 p-3 rounded-lg border border-indigo-200 flex flex-col justify-between">
                  <div>
                    <span className="text-indigo-800 text-[11px] font-bold block">求解起止节点对</span>
                    <span className="text-slate-900 font-extrabold text-sm block mt-1">
                      {sourceNode?.label} ➔ {targetNode?.label}
                    </span>
                  </div>
                  <span className="text-indigo-700 font-mono text-[10px] mt-2">Algorithm: {algorithm.toUpperCase()}</span>
                </div>

                <div className="bg-emerald-50/70 p-3 rounded-lg border border-emerald-200 flex flex-col justify-between">
                  <div>
                    <span className="text-emerald-800 text-[11px] font-bold block">计算出的全局最短路开销</span>
                    <span className="text-emerald-700 font-black text-lg block mt-1">
                      {targetDist}
                    </span>
                  </div>
                  <span className="text-emerald-800 font-mono text-[10px] mt-2">
                    {isReachable ? '✅ 最优解计算成功' : '⚠️ 节点间不连通'}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col justify-between">
                  <div>
                    <span className="text-slate-500 text-[11px] font-bold block">回溯出的路径节点跳转序列</span>
                    <div className="text-indigo-900 font-bold text-xs mt-1 bg-white p-1.5 rounded border border-slate-200 font-mono overflow-x-auto">
                      {pathNodes.length > 0 ? pathNodes.join(' ➔ ') : '不可达'}
                    </div>
                  </div>
                  <span className="text-slate-500 text-[10px] mt-2">包含 {pathNodes.length} 个节点，{pathEdges.length} 段边</span>
                </div>
              </div>

              {/* Vector Table */}
              <div className="mt-2 overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-[11px] font-mono">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-2">节点 (Node)</th>
                      <th className="p-2">最短距离 dist[v]</th>
                      <th className="p-2">前驱指针 prev[v]</th>
                      <th className="p-2">状态 (Status)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {graph.nodes.map(n => {
                      const d = currentStep?.dist[n.id];
                      const p = currentStep?.prev[n.id];
                      const pLabel = p ? (graph.nodes.find(node => node.id === p)?.label || p) : 'None';
                      return (
                        <tr key={n.id} className="hover:bg-slate-50">
                          <td className="p-2 font-bold text-slate-800">{n.label}</td>
                          <td className="p-2 font-bold text-indigo-700">{d === Infinity || d === undefined ? '∞' : d}</td>
                          <td className="p-2 text-slate-600">{pLabel}</td>
                          <td className="p-2">
                            {n.id === sourceId ? (
                              <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded font-bold text-[10px]">起点</span>
                            ) : d === Infinity || d === undefined ? (
                              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-bold text-[10px]">未连通</span>
                            ) : (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded font-bold text-[10px]">已确定</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: 动态松弛过程与演化轨迹 */}
          {(activeSection === 'all' || activeSection === 'sec4') && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">四、 动态松弛过程与演化轨迹 (Relaxation Evolution & Trace Logs)</h3>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
                <span><strong>演化总帧数:</strong> {totalSteps} 帧</span>
                <span><strong>最终确定节点数:</strong> {visitedNodesCount} / {graph.nodes.length}</span>
                <span><strong>发生距离松弛更动次数:</strong> {relaxationSteps.length} 次</span>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1 border border-slate-200 rounded-lg p-2 bg-slate-50 text-[11px] font-mono">
                {stepsHistory.map((s, idx) => (
                  <div key={idx} className="p-1.5 bg-white rounded border border-slate-200/80 space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-700">[帧 {idx + 1}] {s.description}</span>
                      <span className="text-[10px] text-slate-400">Step #{idx + 1}</span>
                    </div>
                    {s.logs && s.logs.length > 0 && (
                      <div className="text-slate-600 pl-2 border-l-2 border-indigo-200 text-[10px]">
                        {s.logs.map((l, lIdx) => (
                          <div key={lIdx}>• {l}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 5: 网络性能评估与卡口瓶颈诊断 */}
          {(activeSection === 'all' || activeSection === 'sec5') && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">五、 网络性能评估与卡口瓶颈诊断 (Performance & Bottleneck Assessment)</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg space-y-1">
                  <span className="font-bold text-rose-900 block flex items-center space-x-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    <span>5.1 最优路径关键卡口段 (Path Bottleneck)</span>
                  </span>
                  {maxPathEdge ? (
                    <p className="text-slate-700 text-[11px] leading-relaxed">
                      最优路径中权值最大的卡口链路为 <strong className="text-rose-800">[{maxPathEdge.source}] ➔ [{maxPathEdge.target}]</strong>（权重为 {maxPathEdge.weight}），约占全路径总耗费的 <strong className="text-rose-800">{((maxPathEdge.weight / (pathTotalWeight || 1)) * 100).toFixed(1)}%</strong>。
                    </p>
                  ) : (
                    <p className="text-slate-500 italic text-[11px]">当前未生成有效连通路径</p>
                  )}
                </div>

                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg space-y-1">
                  <span className="font-bold text-amber-900 block flex items-center space-x-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    <span>5.2 单点故障与脆弱度评估</span>
                  </span>
                  <p className="text-slate-700 text-[11px] leading-relaxed">
                    拓扑核心枢纽节点 <strong className="text-amber-900">[{topHubNode?.label}]</strong> 汇聚了最高的出入度连接。如果该节点发生故障，全网连通度将受到严重影响。
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: 运筹优化建议与实验结论 */}
          {(activeSection === 'all' || activeSection === 'sec6') && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
                <Lightbulb className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">六、 运筹优化建议与实验结论 (Optimization Recommendations & Conclusion)</h3>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-1 text-slate-800">
                  <span className="font-bold text-emerald-900 block">6.1 网络扩容与结构优化策略:</span>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
                    <li>针对卡口链路 {maxPathEdge ? `[${maxPathEdge.source} ➔ ${maxPathEdge.target}]` : '高耗费链路'} 建议进行带宽扩容或引入平行替代链路，以降低整体延时。</li>
                    <li>在核心枢纽 [{topHubNode?.label}] 周边建立冗余绕行通道，降低单点故障导致的连通性断裂风险。</li>
                    <li>根据求解向量 $dist[v]$ 结果，优先对高延迟终点节点规划增设中间转发站点。</li>
                  </ul>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 space-y-1">
                  <span className="font-bold text-slate-800 block">6.2 实验结论与验签:</span>
                  <p>
                    本实验通过 {algorithmInfo.name} 算法成功完成了图拓扑求解，验证了距离松弛公式 $dist[v] = \min(dist[v], dist[u] + w(u,v))$ 的全局收敛特性。报告由系统实时编译验签。
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs flex-wrap gap-2">
          <span className="text-slate-500 font-medium">支持导出完整 6 大部分的 Markdown (.md) 与 PDF 打印文件</span>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg flex items-center space-x-1 font-bold transition shadow-2xs"
            >
              <Printer className="w-4 h-4" />
              <span>打印 / 导出 PDF</span>
            </button>

            <button
              onClick={handleDownloadMarkdown}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center space-x-1.5 transition shadow-md shadow-indigo-200"
            >
              <Download className="w-4 h-4" />
              <span>导出 Markdown (.md) 报告</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
