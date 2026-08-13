import React, { useState } from 'react';
import { 
  BookOpen, 
  CheckCircle2, 
  HelpCircle, 
  Sparkles, 
  Cpu, 
  TrendingUp, 
  Network, 
  GitBranch, 
  Table, 
  AlertTriangle, 
  ShieldCheck, 
  Code, 
  Zap, 
  Layers,
  Search,
  Bookmark
} from 'lucide-react';

interface KnowledgeItem {
  id: string;
  category: 'foundation' | 'algorithm' | 'structure' | 'or_bottleneck' | 'complexity';
  categoryLabel: string;
  title: string;
  subtitle: string;
  formula?: string;
  takeaways: string[];
  keyConcept: string;
  application: string;
  failureScenario?: string;
}

const KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  {
    id: 'k1',
    category: 'foundation',
    categoryLabel: '图论基础',
    title: '图拓扑与表达矩阵 (Graph Topology & Matrices)',
    subtitle: '图的三种核心存储与邻接矩阵表达',
    formula: 'A[i][j] = w(v_i, v_j) \\quad (\\text{若不存在边则为 } \\infty)',
    keyConcept: '图 (Graph) 由节点集合 V (Vertices) 与带权边集合 E (Edges) 构成。有向图边具备方向性，无向图对称。网络密度 Density = |E| / (|V|(|V|-1)) 决定稠密与稀疏性质。',
    takeaways: [
      '邻接矩阵 (Adjacency Matrix): 空间 O(|V|²)，适合 O(1) 快速查询任意节点间边权，常用于 Floyd 全源算法。',
      '邻接表 (Adjacency List): 空间 O(|V|+|E|)，遍历邻居节点极快，适合稀疏图与 Dijkstra 堆优化。',
      '节点度数 (Degree): 出度 d⁺(v) 衡量辐射力，入度 d⁻(v) 衡量汇聚力。总度数最高者即拓扑核心枢纽 (Hub Node)。'
    ],
    application: '城市公路/物流网络建模、数据通信路由表配置。'
  },
  {
    id: 'k2',
    category: 'algorithm',
    categoryLabel: '核心算法',
    title: 'Dijkstra 贪心最短路径算法',
    subtitle: '基于优先队列与单调递增性的单源路径求解',
    formula: 'dist[v] = \\min(dist[v],\\; dist[u] + w(u,v))',
    keyConcept: '贪心策略 (Greedy Strategy)。每次从未确定集合中挑选 dist 最小的节点 u，将其加入确定集 S，并对 u 的所有邻边 (u, v) 进行松弛。',
    takeaways: [
      '单调性前提: 假设每条边权 w(u,v) ≥ 0。一旦节点被弹出优先队列，其最短距离 dist[u] 即达到全局最优，后续不再修改。',
      '优先队列/小顶堆优化: 时间复杂度提升至 O((|V| + |E|) log |V|)，避免 O(|V|²) 轮询问。',
      '路径回溯: 通过前驱节点指针 prev[v] = u 逆向压栈即可还原从 S 到 T 的最优跳转路径。'
    ],
    failureScenario: '存在负权边 (Negative Weights) 时，贪心选择的单调递增假设打破，已确定节点可能被后续负权路线更新，导致算法失效。',
    application: '高德/谷歌地图导航路线规划、车载导航即时路径推荐。'
  },
  {
    id: 'k3',
    category: 'algorithm',
    categoryLabel: '核心算法',
    title: 'Bellman-Ford 算法与负权环检测',
    subtitle: '基于动态规划递推的全边松弛与环路诊断',
    formula: 'dist^{(k)}[v] = \\min\\Big(dist^{(k-1)}[v],\\; \\min_{(u,v)\\in E} (dist^{(k-1)}[u] + w(u,v))\\Big)',
    keyConcept: '穷举松弛 (Relaxation Exhaustion)。对全网所有 |E| 条边连续执行 |V|-1 轮松弛。若网络无负权环，则任何无环简单路径最多包含 |V|-1 条边，|V|-1 轮必达到全局收敛。',
    takeaways: [
      '时间复杂度 O(|V|·|E|)，空间 O(|V|)，天生支持负权边。',
      '负权环诊断 (Negative Cycle Detection): 在第 |V| 轮额外松弛中，若仍有 dist[v] > dist[u] + w(u,v) 成立，则必然存在环路权值之和小于 0 的负环。',
      'SPFA 队列优化: 维护待更新节点队列，避免无效无动静的边松弛，平均复杂度降低至 O(k·|E|)。'
    ],
    failureScenario: '图中包含从起点可达的负权环时，最短开销将趋近于 -∞，此时不存在确定的最短路径。',
    application: '金融套利检测 (货币交叉汇率负环套利)、支持负边成本的供应链调度。'
  },
  {
    id: 'k4',
    category: 'algorithm',
    categoryLabel: '核心算法',
    title: 'Floyd-Warshall 全源最短路径算法',
    subtitle: '三重循环插值动态规划 (All-Pairs Shortest Path)',
    formula: 'D^{(k)}[i][j] = \\min\\Big(D^{(k-1)}[i][j],\\; D^{(k-1)}[i][k] + D^{(k-1)}[k][j]\\Big)',
    keyConcept: '以节点 k 为中间允许插值点，逐步扩充允许经过的中间节点集合 {1, 2, ..., k}。代码极简（三重 for 循环），直接求解点对 (i, j) 间的距离矩阵。',
    takeaways: [
      '时间复杂度 O(|V|³)，空间复杂度 O(|V|²)。最外层循环必须严格先枚举插值点 k。',
      '全源距离矩阵: 一次运行即可获得任意两点 i 到 j 的最短开销 D[i][j]。',
      '传递闭包与连通性检测: 将加法换为逻辑与/或，可用于判断图中任意两点间的可达性 (Transitive Closure)。'
    ],
    application: '全网节点连通度矩阵计算、全网中心度分析、密集图路由表一次性生成。'
  },
  {
    id: 'k5',
    category: 'structure',
    categoryLabel: '数据结构',
    title: '最短路径树 (Shortest Path Tree, SPT)',
    subtitle: '单源最短路径集合生成的无环生成树结构',
    formula: 'T_{spt} = (V_{reachable},\\; E_{spt}), \\quad \\text{其中 } |E_{spt}| = |V_{reachable}| - 1',
    keyConcept: '从起点 S 到全网所有可达节点的最短路径共同构成以 S 为根的生成树。SPT 不包含任何回路，树中从 S 到任何节点 v 的路径即为全局最优路径。',
    takeaways: [
      '唯一性与多解性: 当图中存在多条同等最小权值的路径时，前驱选择不同会导致生成不同的 SPT 树结构，但节点的 dist[v] 距离值唯一。',
      '生成机制: 算法收敛后，所有满足 dist[v] = dist[u] + w(u,v) 且 prev[v] = u 的边 (u,v) 组成 SPT 树边集合。',
      '分支扩散: 树的深度代表到达各节点所需经过的最少跳转层级。'
    ],
    application: '组播路由 (IP Multicast Routing)、网络广播生成树优化。'
  },
  {
    id: 'k6',
    category: 'or_bottleneck',
    categoryLabel: '运筹瓶颈',
    title: '网络卡口边与关键割点 (Bottlenecks & Cut Points)',
    subtitle: '运筹网络流量吞吐上限与连通脆弱性诊断',
    formula: '\\text{Bottleneck Edge} = \\arg\\max_{e \\in P_{opt}} w(e), \\quad \\text{Cut Point } v: \\text{G - } v \\text{ 导致连通分量增加}',
    keyConcept: '运筹瓶颈分析关注网络的最弱环节。卡口边 (Bottleneck Edge) 决定路径最大延时/最高成本；割点 (Cut Point) 则是全网拓扑的单点故障节点 (Single Point of Failure)。',
    takeaways: [
      '卡口边诊断: 最优路径上权值占比最高或吞吐容量最小的边。对该边扩容能获得最高的投入产出比 (ROI)。',
      '割点 (Articulation Points) 检测: 利用 Tarjan 深度优先搜索 (DFS) 的 low[v] 与 dfn[v] 时间戳判定。移除割点会导致全网分割为不连通子图。',
      '冗余度增强: 在卡口边和割点周边部署平行冗余链路 (Redundant Links)，将单路径依赖提升为多通路容灾。'
    ],
    application: '电网干线故障分流、物流枢纽节点防拥堵扩容、网络安全攻防分析。'
  },
  {
    id: 'k7',
    category: 'complexity',
    categoryLabel: '复杂度对比',
    title: '最短路径算法综合性能对比表 (Algorithm Benchmarks)',
    subtitle: '时空复杂度与适用条件一览',
    keyConcept: '针对不同的网络规模与边权性质，选择最契合的算法是运筹调优的核心。',
    takeaways: [
      'Dijkstra (小顶堆): 时间 O((|V|+|E|)log|V|), 空间 O(|V|), 限制: 非负权边, 场景: 稀疏图单源路径',
      'Bellman-Ford: 时间 O(|V|·|E|), 空间 O(|V|), 限制: 无负权环, 场景: 含负权边单源路径及负环检测',
      'Floyd-Warshall: 时间 O(|V|³), 空间 O(|V|²), 限制: 无负权环, 场景: 全源最短路及密集图求解'
    ],
    application: '算法选型指南与运筹优化系统设计。'
  }
];

export const KnowledgeGuidePanel: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>('k2');

  const filteredItems = KNOWLEDGE_ITEMS.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.keyConcept.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col space-y-5 h-full overflow-y-auto text-slate-800 font-sans">
      
      {/* Header Slice */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-4 flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200 flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
              <span>7. 知识导引 (Knowledge & Learning Guide)</span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-mono font-bold">
                Project Knowledge Base
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              汇集本项目涉及的图论拓扑、三大学条最短路算法、SPT 生成树、复杂度推导与运筹瓶颈精炼知识点
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索知识点关键词..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
          />
        </div>
      </div>

      {/* Filter Category Pills */}
      <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs shrink-0 no-scrollbar">
        {[
          { id: 'all', label: '全部 7 大知识点' },
          { id: 'foundation', label: '一、 图论基础' },
          { id: 'algorithm', label: '二、 核心算法' },
          { id: 'structure', label: '三、 最短路径树 SPT' },
          { id: 'or_bottleneck', label: '四、 运筹瓶颈与割点' },
          { id: 'complexity', label: '五、 算法复杂度对比' }
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition shrink-0 border ${
              selectedCategory === cat.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-indigo-600'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Knowledge Cards Grid / Accordion */}
      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 text-xs">
            未找到包含“{searchQuery}”的相关知识点，请换个词重试。
          </div>
        ) : (
          filteredItems.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className={`border rounded-2xl transition-all duration-200 overflow-hidden ${
                  isExpanded 
                    ? 'bg-white border-indigo-300 shadow-md ring-1 ring-indigo-200' 
                    : 'bg-white/90 border-slate-200/90 hover:border-slate-300 shadow-2xs'
                }`}
              >
                {/* Card Title Bar */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="p-4 flex items-center justify-between cursor-pointer select-none bg-slate-50/50 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md font-bold font-mono">
                      {item.categoryLabel}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                        <span>{item.title}</span>
                      </h3>
                      <p className="text-xs text-slate-500">{item.subtitle}</p>
                    </div>
                  </div>

                  <button className="px-3 py-1 bg-white hover:bg-slate-100 text-indigo-700 border border-slate-200 rounded-lg text-xs font-bold transition shadow-2xs">
                    {isExpanded ? '收起导引' : '展开精炼详解'}
                  </button>
                </div>

                {/* Card Expanded Content */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-100 space-y-4 text-xs">
                    {/* Formula Highlight if exists */}
                    {item.formula && (
                      <div className="p-3 bg-indigo-50/70 border border-indigo-200/80 rounded-xl font-mono text-center text-indigo-900 font-bold text-xs shadow-2xs">
                        <span className="text-[10px] text-indigo-600 block mb-1 font-sans">核心数学公式 / 状态转移方程:</span>
                        <code>{item.formula}</code>
                      </div>
                    )}

                    {/* Key Concept Overview */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <span className="font-bold text-slate-800 block text-[11px]">精炼理论定义与核心机制:</span>
                      <p className="text-slate-700 leading-relaxed text-[11px] font-medium">{item.keyConcept}</p>
                    </div>

                    {/* Takeaway Bullets */}
                    <div className="space-y-2">
                      <span className="font-bold text-slate-900 block flex items-center space-x-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        <span>关键要点与算法特征 (Key Takeaways):</span>
                      </span>
                      <ul className="space-y-1.5 pl-2">
                        {item.takeaways.map((t, idx) => (
                          <li key={idx} className="flex items-start space-x-2 text-[11px] text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="leading-relaxed font-medium">{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Failure Scenario if present */}
                    {item.failureScenario && (
                      <div className="p-3 bg-rose-50/80 border border-rose-200/80 rounded-xl space-y-1 text-rose-900">
                        <span className="font-bold block text-[11px] flex items-center space-x-1 text-rose-800">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                          <span>边界限制与失效条件 (Failure Scenario):</span>
                        </span>
                        <p className="text-[11px] leading-relaxed text-slate-700 font-medium">{item.failureScenario}</p>
                      </div>
                    )}

                    {/* Practical Application */}
                    <div className="p-3 bg-emerald-50/60 border border-emerald-200/80 rounded-xl space-y-1 text-emerald-950">
                      <span className="font-bold text-emerald-900 block text-[11px] flex items-center space-x-1">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                        <span>实际工程与运筹应用 (Engineering Applications):</span>
                      </span>
                      <p className="text-[11px] leading-relaxed text-slate-700 font-medium">{item.application}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Knowledge Summary Matrix */}
      <div className="bg-indigo-900 text-white p-5 rounded-2xl shadow-md space-y-3 mt-4">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-sm">三大算法综合对比一览 (Algorithm Comparison Matrix)</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] font-mono border-collapse">
            <thead>
              <tr className="border-b border-indigo-700 text-indigo-200 font-bold">
                <th className="p-2">算法名称</th>
                <th className="p-2">时间复杂度</th>
                <th className="p-2">空间复杂度</th>
                <th className="p-2">支持负权边</th>
                <th className="p-2">最佳适用场景</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-800/60 text-slate-200">
              <tr>
                <td className="p-2 font-bold text-amber-300">Dijkstra (堆优化)</td>
                <td className="p-2">O((|V|+|E|) log |V|)</td>
                <td className="p-2">O(|V|)</td>
                <td className="p-2 text-rose-300 font-bold">❌ 否</td>
                <td className="p-2 font-sans">非负权边的单源最短路（最常用）</td>
              </tr>
              <tr>
                <td className="p-2 font-bold text-emerald-300">Bellman-Ford</td>
                <td className="p-2">O(|V| · |E|)</td>
                <td className="p-2">O(|V|)</td>
                <td className="p-2 text-emerald-300 font-bold">✅ 是</td>
                <td className="p-2 font-sans">包含负权边网络及负权环诊断</td>
              </tr>
              <tr>
                <td className="p-2 font-bold text-cyan-300">Floyd-Warshall</td>
                <td className="p-2">O(|V|³)</td>
                <td className="p-2">O(|V|²)</td>
                <td className="p-2 text-emerald-300 font-bold">✅ 是</td>
                <td className="p-2 font-sans">全源点对最短路与密集图传递闭包</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
