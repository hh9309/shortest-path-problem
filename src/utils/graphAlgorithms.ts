import { GraphData, StepState, SPTNode, NodeData, EdgeData } from '../types';

/**
 * Runs Dijkstra's Shortest Path Algorithm and returns step-by-step state history.
 */
export function runDijkstra(graph: GraphData, sourceId: string): StepState[] {
  const steps: StepState[] = [];
  const nodes = graph.nodes;
  const edges = graph.edges;

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>();
  const visitedList: string[] = [];
  const relaxedEdges: string[] = [];

  // Init
  nodes.forEach(node => {
    dist[node.id] = node.id === sourceId ? 0 : Infinity;
    prev[node.id] = null;
    unvisited.add(node.id);
  });

  const sourceNode = nodes.find(n => n.id === sourceId);
  const initialLog = [`初始化: 源点为 [${sourceNode?.label || sourceId}], 距离设置为 0, 其余节点设置为 ∞`];

  steps.push({
    stepIndex: 0,
    description: `算法初始化完成，源点设置 [${sourceNode?.label || sourceId}]`,
    dist: { ...dist },
    prev: { ...prev },
    visited: [],
    relaxedEdges: [],
    logs: initialLog
  });

  let stepCounter = 1;

  while (unvisited.size > 0) {
    // Pick unvisited node with min dist
    let currId: string | null = null;
    let minDist = Infinity;

    unvisited.forEach(nodeId => {
      if (dist[nodeId] < minDist) {
        minDist = dist[nodeId];
        currId = nodeId;
      }
    });

    if (!currId || minDist === Infinity) {
      steps.push({
        stepIndex: stepCounter++,
        description: `剩余节点 ${Array.from(unvisited).map(id => nodes.find(n => n.id === id)?.label).join(', ')} 无法从源点到达`,
        dist: { ...dist },
        prev: { ...prev },
        visited: [...visitedList],
        relaxedEdges: [...relaxedEdges],
        logs: [`所有可连通节点松弛完毕，计算结束。`]
      });
      break;
    }

    unvisited.delete(currId);
    visitedList.push(currId);
    const currNode = nodes.find(n => n.id === currId);

    const stepLogs = [`选中当前最短距离节点 [${currNode?.label}] (dist = ${minDist}), 标为确定状态 (Visited)`];

    steps.push({
      stepIndex: stepCounter++,
      description: `选中当前已确定最短距离节点 [${currNode?.label}]`,
      currNodeId: currId,
      dist: { ...dist },
      prev: { ...prev },
      visited: [...visitedList],
      relaxedEdges: [...relaxedEdges],
      logs: stepLogs
    });

    // Get outgoing edges
    const outgoingEdges = edges.filter(e => {
      if (graph.isDirected) {
        return e.source === currId;
      } else {
        return e.source === currId || e.target === currId;
      }
    });

    for (const edge of outgoingEdges) {
      const neighborId = edge.source === currId ? edge.target : edge.source;
      const neighborNode = nodes.find(n => n.id === neighborId);

      if (edge.weight < 0) {
        stepLogs.push(`⚠️ 警告: 发现负权边 ${edge.source}->${edge.target} (w=${edge.weight})，Dijkstra 贪心假设可能失效！`);
      }

      if (!visitedList.includes(neighborId)) {
        const newDist = dist[currId] + edge.weight;
        if (newDist < dist[neighborId]) {
          const oldDistStr = dist[neighborId] === Infinity ? '∞' : dist[neighborId].toString();
          dist[neighborId] = newDist;
          prev[neighborId] = currId;
          if (!relaxedEdges.includes(edge.id)) {
            relaxedEdges.push(edge.id);
          }

          stepLogs.push(`⚡ 松弛边 [${currNode?.label}] -> [${neighborNode?.label}] (w=${edge.weight}): dist[${neighborNode?.label}] 从 ${oldDistStr} 更新为 ${newDist}`);

          steps.push({
            stepIndex: stepCounter++,
            description: `松弛节点 [${neighborNode?.label}]: ${oldDistStr} ➔ ${newDist}`,
            currNodeId: currId,
            currEdgeId: edge.id,
            dist: { ...dist },
            prev: { ...prev },
            visited: [...visitedList],
            relaxedEdges: [...relaxedEdges],
            logs: [...stepLogs]
          });
        }
      }
    }
  }

  return steps;
}

/**
 * Runs SPFA (Shortest Path Faster Algorithm) step-by-step with negative cycle detection.
 */
export function runSPFA(graph: GraphData, sourceId: string): StepState[] {
  const steps: StepState[] = [];
  const nodes = graph.nodes;
  const edges = graph.edges;

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const inQueue: Record<string, boolean> = {};
  const updateCount: Record<string, number> = {};
  const queue: string[] = [];
  const relaxedEdges: string[] = [];

  nodes.forEach(n => {
    dist[n.id] = n.id === sourceId ? 0 : Infinity;
    prev[n.id] = null;
    inQueue[n.id] = false;
    updateCount[n.id] = 0;
  });

  queue.push(sourceId);
  inQueue[sourceId] = true;
  updateCount[sourceId] = 1;

  const sourceNode = nodes.find(n => n.id === sourceId);
  let stepCounter = 0;

  steps.push({
    stepIndex: stepCounter++,
    description: `SPFA 初始化: 将源点 [${sourceNode?.label}] 入队`,
    dist: { ...dist },
    prev: { ...prev },
    visited: [],
    inQueue: [...queue],
    relaxedEdges: [],
    logs: [`初始化: 源点 [${sourceNode?.label}] 入队, dist=0`]
  });

  while (queue.length > 0) {
    const currId = queue.shift()!;
    inQueue[currId] = false;
    const currNode = nodes.find(n => n.id === currId);

    const stepLogs = [`队首节点 [${currNode?.label}] 出队，开始松弛其邻居节点`];

    steps.push({
      stepIndex: stepCounter++,
      description: `节点 [${currNode?.label}] 出队检查`,
      currNodeId: currId,
      dist: { ...dist },
      prev: { ...prev },
      visited: [],
      inQueue: [...queue],
      relaxedEdges: [...relaxedEdges],
      logs: stepLogs
    });

    const outgoing = edges.filter(e => {
      if (graph.isDirected) return e.source === currId;
      return e.source === currId || e.target === currId;
    });

    for (const edge of outgoing) {
      const neighborId = edge.source === currId ? edge.target : edge.source;
      const neighborNode = nodes.find(n => n.id === neighborId);

      if (dist[currId] !== Infinity && dist[currId] + edge.weight < dist[neighborId]) {
        const oldDistStr = dist[neighborId] === Infinity ? '∞' : dist[neighborId].toString();
        dist[neighborId] = dist[currId] + edge.weight;
        prev[neighborId] = currId;

        if (!relaxedEdges.includes(edge.id)) {
          relaxedEdges.push(edge.id);
        }

        stepLogs.push(`⚡ 松弛成功 [${currNode?.label}] -> [${neighborNode?.label}]: dist 从 ${oldDistStr} 变成 ${dist[neighborId]}`);

        if (!inQueue[neighborId]) {
          queue.push(neighborId);
          inQueue[neighborId] = true;
          updateCount[neighborId] = (updateCount[neighborId] || 0) + 1;

          stepLogs.push(`节点 [${neighborNode?.label}] 入队 (第 ${updateCount[neighborId]} 次进队)`);

          if (updateCount[neighborId] >= nodes.length) {
            stepLogs.push(`🚨 检测到负权回路 (Negative Cycle)! 节点 [${neighborNode?.label}] 进队超过 |V|=${nodes.length} 次！算法终止！`);

            steps.push({
              stepIndex: stepCounter++,
              description: `🚨 检测到负权回路 (Negative Cycle)!`,
              currNodeId: neighborId,
              currEdgeId: edge.id,
              dist: { ...dist },
              prev: { ...prev },
              visited: [],
              inQueue: [...queue],
              relaxedEdges: [...relaxedEdges],
              negativeCycleDetected: true,
              negativeCycleNodes: [neighborId, currId],
              negativeCycleEdges: [edge.id],
              logs: stepLogs
            });
            return steps;
          }
        }

        steps.push({
          stepIndex: stepCounter++,
          description: `松弛节点 [${neighborNode?.label}] 并入队`,
          currNodeId: currId,
          currEdgeId: edge.id,
          dist: { ...dist },
          prev: { ...prev },
          visited: [],
          inQueue: [...queue],
          relaxedEdges: [...relaxedEdges],
          logs: [...stepLogs]
        });
      }
    }
  }

  steps.push({
    stepIndex: stepCounter++,
    description: `SPFA 算法执行完成，队列已空`,
    dist: { ...dist },
    prev: { ...prev },
    visited: [],
    inQueue: [],
    relaxedEdges: [...relaxedEdges],
    logs: [`队列为空，无负权回路，SPFA 求解完毕。`]
  });

  return steps;
}

/**
 * Runs Bellman-Ford Shortest Path algorithm with full pass-by-pass relaxation.
 */
export function runBellmanFord(graph: GraphData, sourceId: string): StepState[] {
  const steps: StepState[] = [];
  const nodes = graph.nodes;
  const edges = graph.edges;

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const relaxedEdges: string[] = [];

  nodes.forEach(n => {
    dist[n.id] = n.id === sourceId ? 0 : Infinity;
    prev[n.id] = null;
  });

  const sourceNode = nodes.find(n => n.id === sourceId);
  let stepCounter = 0;

  steps.push({
    stepIndex: stepCounter++,
    description: `Bellman-Ford 初始化，源点 [${sourceNode?.label}], 总节点数 |V|=${nodes.length}, 最多迭代 ${nodes.length - 1} 轮`,
    dist: { ...dist },
    prev: { ...prev },
    visited: [],
    relaxedEdges: [],
    logs: [`Bellman-Ford 初始化完成`]
  });

  // |V| - 1 iterations
  for (let iter = 1; iter <= nodes.length - 1; iter++) {
    let updatedInThisPass = false;
    const passLogs = [`--- 第 ${iter} 轮全网边松弛遍历开始 ---`];

    for (const edge of edges) {
      const u = edge.source;
      const v = edge.target;
      const uNode = nodes.find(n => n.id === u);
      const vNode = nodes.find(n => n.id === v);

      if (dist[u] !== Infinity && dist[u] + edge.weight < dist[v]) {
        const oldDistStr = dist[v] === Infinity ? '∞' : dist[v].toString();
        dist[v] = dist[u] + edge.weight;
        prev[v] = u;
        updatedInThisPass = true;
        if (!relaxedEdges.includes(edge.id)) {
          relaxedEdges.push(edge.id);
        }

        passLogs.push(`第 ${iter} 轮松弛 [${uNode?.label}] -> [${vNode?.label}] (w=${edge.weight}): dist[${vNode?.label}] 从 ${oldDistStr} ➔ ${dist[v]}`);

        steps.push({
          stepIndex: stepCounter++,
          description: `第 ${iter} 轮松弛边 [${uNode?.label}] -> [${vNode?.label}]`,
          currNodeId: u,
          currEdgeId: edge.id,
          dist: { ...dist },
          prev: { ...prev },
          visited: [],
          relaxedEdges: [...relaxedEdges],
          logs: [...passLogs]
        });
      }

      // If undirected graph, also check reverse
      if (!graph.isDirected) {
        if (dist[v] !== Infinity && dist[v] + edge.weight < dist[u]) {
          const oldDistStr = dist[u] === Infinity ? '∞' : dist[u].toString();
          dist[u] = dist[v] + edge.weight;
          prev[u] = v;
          updatedInThisPass = true;

          passLogs.push(`第 ${iter} 轮双向松弛 [${vNode?.label}] -> [${uNode?.label}] (w=${edge.weight}): dist[${uNode?.label}] 从 ${oldDistStr} ➔ ${dist[u]}`);

          steps.push({
            stepIndex: stepCounter++,
            description: `第 ${iter} 轮松弛边 [${vNode?.label}] -> [${uNode?.label}]`,
            currNodeId: v,
            currEdgeId: edge.id,
            dist: { ...dist },
            prev: { ...prev },
            visited: [],
            relaxedEdges: [...relaxedEdges],
            logs: [...passLogs]
          });
        }
      }
    }

    if (!updatedInThisPass) {
      steps.push({
        stepIndex: stepCounter++,
        description: `第 ${iter} 轮遍历无任何节点被更新，算法提早收敛终止`,
        dist: { ...dist },
        prev: { ...prev },
        visited: [],
        relaxedEdges: [...relaxedEdges],
        logs: [`第 ${iter} 轮遍历无任何距离更新，提前收敛完成！`]
      });
      break;
    }
  }

  // Check for negative cycle pass |V|
  let hasNegativeCycle = false;
  const cycleEdges: string[] = [];
  const cycleNodes: string[] = [];

  for (const edge of edges) {
    const u = edge.source;
    const v = edge.target;
    if (dist[u] !== Infinity && dist[u] + edge.weight < dist[v]) {
      hasNegativeCycle = true;
      cycleEdges.push(edge.id);
      cycleNodes.push(u, v);
    }
  }

  if (hasNegativeCycle) {
    steps.push({
      stepIndex: stepCounter++,
      description: `🚨 第 |V| 轮校验发现还能继续松弛！检测到负权回路 (Negative Cycle)!`,
      dist: { ...dist },
      prev: { ...prev },
      visited: [],
      relaxedEdges: [...relaxedEdges],
      negativeCycleDetected: true,
      negativeCycleNodes: Array.from(new Set(cycleNodes)),
      negativeCycleEdges: cycleEdges,
      logs: [`🚨 负环检测警告: 存在可以使路径无穷缩小的负权环！最短路无有限解。`]
    });
  } else {
    steps.push({
      stepIndex: stepCounter++,
      description: `Bellman-Ford 执行结束，无负权回路`,
      dist: { ...dist },
      prev: { ...prev },
      visited: [],
      relaxedEdges: [...relaxedEdges],
      logs: [`算法正常终止，无负权回路，得到全局最优最短距离向量。`]
    });
  }

  return steps;
}

/**
 * Runs Floyd-Warshall All-Pairs Shortest Path Algorithm step-by-step.
 */
export function runFloydWarshall(graph: GraphData): StepState[] {
  const steps: StepState[] = [];
  const nodes = graph.nodes;
  const edges = graph.edges;
  const n = nodes.length;

  const distMatrix: number[][] = Array.from({ length: n }, () => Array(n).fill(Infinity));
  const nextMatrix: (string | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));

  for (let i = 0; i < n; i++) {
    distMatrix[i][i] = 0;
    nextMatrix[i][i] = nodes[i].id;
  }

  edges.forEach(e => {
    const uIndex = nodes.findIndex(node => node.id === e.source);
    const vIndex = nodes.findIndex(node => node.id === e.target);
    if (uIndex !== -1 && vIndex !== -1) {
      if (e.weight < distMatrix[uIndex][vIndex]) {
        distMatrix[uIndex][vIndex] = e.weight;
        nextMatrix[uIndex][vIndex] = nodes[vIndex].id;
      }
      if (!graph.isDirected) {
        if (e.weight < distMatrix[vIndex][uIndex]) {
          distMatrix[vIndex][uIndex] = e.weight;
          nextMatrix[vIndex][uIndex] = nodes[uIndex].id;
        }
      }
    }
  });

  let stepCounter = 0;

  steps.push({
    stepIndex: stepCounter++,
    description: `Floyd-Warshall 邻接矩阵初始化完成`,
    dist: {},
    prev: {},
    visited: [],
    relaxedEdges: [],
    floydMatrix: distMatrix.map(row => [...row]),
    floydNextMatrix: nextMatrix.map(row => [...row]),
    logs: [`Floyd-Warshall 构建初始权值矩阵 D^(0)`]
  });

  for (let k = 0; k < n; k++) {
    const kNode = nodes[k];
    const kLogs = [`以中间节点 k=[${kNode.label}] 为中继点尝试更新全网对 (i, j)`];

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (distMatrix[i][k] !== Infinity && distMatrix[k][j] !== Infinity) {
          const shortcut = distMatrix[i][k] + distMatrix[k][j];
          if (shortcut < distMatrix[i][j]) {
            const iNode = nodes[i];
            const jNode = nodes[j];
            const oldValStr = distMatrix[i][j] === Infinity ? '∞' : distMatrix[i][j].toString();

            distMatrix[i][j] = shortcut;
            nextMatrix[i][j] = nextMatrix[i][k];

            kLogs.push(`⚡ D[${iNode.label}][${jNode.label}] 经 [${kNode.label}] 松弛: ${oldValStr} ➔ ${shortcut}`);

            steps.push({
              stepIndex: stepCounter++,
              description: `经中继 [${kNode.label}] 更新 D[${iNode.label}][${jNode.label}]`,
              dist: {},
              prev: {},
              visited: [],
              relaxedEdges: [],
              kStep: k,
              iStep: i,
              jStep: j,
              currNodeId: kNode.id,
              floydMatrix: distMatrix.map(row => [...row]),
              floydNextMatrix: nextMatrix.map(row => [...row]),
              logs: [...kLogs]
            });
          }
        }
      }
    }
  }

  // Check diagonal for negative cycle
  let negativeCycleDetected = false;
  for (let i = 0; i < n; i++) {
    if (distMatrix[i][i] < 0) {
      negativeCycleDetected = true;
      break;
    }
  }

  steps.push({
    stepIndex: stepCounter++,
    description: negativeCycleDetected ? `🚨 检测到负对角线! 全网存在负权回路` : `Floyd-Warshall 求解完成，已求得全网所有节点对之间的最短路径`,
    dist: {},
    prev: {},
    visited: [],
    relaxedEdges: [],
    negativeCycleDetected,
    floydMatrix: distMatrix.map(row => [...row]),
    floydNextMatrix: nextMatrix.map(row => [...row]),
    logs: [negativeCycleDetected ? `🚨 负对角线 D[i][i] < 0，全网存在负权回路!` : `Floyd-Warshall 矩阵三重循环结束，得到最终距离矩阵 D^(n)。`]
  });

  return steps;
}

/**
 * Builds Shortest Path Tree (SPT) from source node $S$.
 */
export function buildSPT(graph: GraphData, sourceId: string): { root: SPTNode; sptEdgeIds: string[] } {
  // Use Dijkstra to compute parent pointers and dist
  const steps = runDijkstra(graph, sourceId);
  const finalStep = steps[steps.length - 1];

  const dist = finalStep.dist;
  const prev = finalStep.prev;

  const sptEdgeIds: string[] = [];

  // Find edges belonging to the SPT
  graph.edges.forEach(e => {
    if (prev[e.target] === e.source && dist[e.target] === dist[e.source] + e.weight) {
      sptEdgeIds.push(e.id);
    } else if (!graph.isDirected && prev[e.source] === e.target && dist[e.source] === dist[e.target] + e.weight) {
      sptEdgeIds.push(e.id);
    }
  });

  // Recursive tree node construction
  function createSPTNode(nodeId: string, depth: number, parentId: string | null): SPTNode {
    const nodeObj = graph.nodes.find(n => n.id === nodeId);
    const childrenIds = Object.keys(prev).filter(childId => prev[childId] === nodeId);

    return {
      id: nodeId,
      label: nodeObj?.label || nodeId,
      distFromRoot: dist[nodeId] ?? Infinity,
      depth,
      parentId,
      children: childrenIds.map(cId => createSPTNode(cId, depth + 1, nodeId))
    };
  }

  const root = createSPTNode(sourceId, 0, null);
  return { root, sptEdgeIds };
}

/**
 * Computes Minimum Spanning Tree (MST) using Kruskal's Algorithm.
 */
export function buildMST(graph: GraphData): { mstEdgeIds: string[]; totalMstWeight: number } {
  const nodes = graph.nodes;
  const edges = [...graph.edges];

  // Union-Find (Disjoint Set Union)
  const parent: Record<string, string> = {};
  nodes.forEach(n => {
    parent[n.id] = n.id;
  });

  function find(i: string): string {
    if (parent[i] === i) return i;
    parent[i] = find(parent[i]);
    return parent[i];
  }

  function union(i: string, j: string): boolean {
    const rootI = find(i);
    const rootJ = find(j);
    if (rootI !== rootJ) {
      parent[rootI] = rootJ;
      return true;
    }
    return false;
  }

  // Sort edges by weight ascending
  edges.sort((a, b) => a.weight - b.weight);

  const mstEdgeIds: string[] = [];
  let totalMstWeight = 0;

  for (const edge of edges) {
    if (union(edge.source, edge.target)) {
      mstEdgeIds.push(edge.id);
      totalMstWeight += edge.weight;
      if (mstEdgeIds.length === nodes.length - 1) {
        break;
      }
    }
  }

  return { mstEdgeIds, totalMstWeight };
}

/**
 * Computes topological & structural metrics for the graph.
 */
export function computeGraphMetrics(graph: GraphData) {
  const n = graph.nodes.length;
  const m = graph.edges.length;

  const maxEdgesPossible = graph.isDirected ? n * (n - 1) : (n * (n - 1)) / 2;
  const density = maxEdgesPossible > 0 ? (m / maxEdgesPossible) : 0;

  const inDegrees: Record<string, number> = {};
  const outDegrees: Record<string, number> = {};

  graph.nodes.forEach(node => {
    inDegrees[node.id] = 0;
    outDegrees[node.id] = 0;
  });

  graph.edges.forEach(edge => {
    outDegrees[edge.source] = (outDegrees[edge.source] || 0) + 1;
    inDegrees[edge.target] = (inDegrees[edge.target] || 0) + 1;
    if (!graph.isDirected) {
      inDegrees[edge.source] = (inDegrees[edge.source] || 0) + 1;
      outDegrees[edge.target] = (outDegrees[edge.target] || 0) + 1;
    }
  });

  let totalWeight = 0;
  let minWeight = Infinity;
  let maxWeight = -Infinity;
  let hasNegativeWeight = false;

  graph.edges.forEach(e => {
    totalWeight += e.weight;
    if (e.weight < minWeight) minWeight = e.weight;
    if (e.weight > maxWeight) maxWeight = e.weight;
    if (e.weight < 0) hasNegativeWeight = true;
  });

  return {
    nodeCount: n,
    edgeCount: m,
    density: parseFloat(density.toFixed(3)),
    inDegrees,
    outDegrees,
    totalWeight,
    minWeight: minWeight === Infinity ? 0 : minWeight,
    maxWeight: maxWeight === -Infinity ? 0 : maxWeight,
    hasNegativeWeight
  };
}

/**
 * Parses CSV text to GraphData
 */
export function parseCSVToGraph(csvText: string, isDirected: boolean): GraphData {
  const lines = csvText.trim().split('\n');
  const nodesMap = new Map<string, NodeData>();
  const edges: EdgeData[] = [];

  let edgeIdx = 1;

  lines.forEach((line, index) => {
    if (index === 0 && (line.toLowerCase().includes('source') || line.includes('起点'))) {
      return; // Header line skip
    }
    const parts = line.split(',').map(s => s.trim());
    if (parts.length >= 2) {
      const sourceLabel = parts[0];
      const targetLabel = parts[1];
      const weight = parts[2] ? parseFloat(parts[2]) || 1 : 1;

      if (!sourceLabel || !targetLabel) return;

      const sourceId = `N_${sourceLabel.replace(/\s+/g, '_')}`;
      const targetId = `N_${targetLabel.replace(/\s+/g, '_')}`;

      if (!nodesMap.has(sourceId)) {
        nodesMap.set(sourceId, {
          id: sourceId,
          label: sourceLabel,
          x: 100 + (nodesMap.size % 4) * 160,
          y: 100 + Math.floor(nodesMap.size / 4) * 120
        });
      }

      if (!nodesMap.has(targetId)) {
        nodesMap.set(targetId, {
          id: targetId,
          label: targetLabel,
          x: 100 + (nodesMap.size % 4) * 160,
          y: 100 + Math.floor(nodesMap.size / 4) * 120
        });
      }

      edges.push({
        id: `e_${edgeIdx++}`,
        source: sourceId,
        target: targetId,
        weight
      });
    }
  });

  return {
    isDirected,
    nodes: Array.from(nodesMap.values()),
    edges
  };
}

/**
 * Converts GraphData to CSV string
 */
export function exportGraphToCSV(graph: GraphData): string {
  const header = 'Source_Label,Target_Label,Weight,Time,Cost\n';
  const rows = graph.edges.map(e => {
    const sNode = graph.nodes.find(n => n.id === e.source);
    const tNode = graph.nodes.find(n => n.id === e.target);
    return `${sNode?.label || e.source},${tNode?.label || e.target},${e.weight},${e.time || ''},${e.cost || ''}`;
  }).join('\n');

  return header + rows;
}

/**
 * Generates a random graph.
 */
export function generateRandomGraph(
  nodeCount: number,
  edgeDensity: number,
  isDirected: boolean,
  allowNegative: boolean
): GraphData {
  const nodes: NodeData[] = [];
  for (let i = 1; i <= nodeCount; i++) {
    const angle = (i / nodeCount) * 2 * Math.PI;
    const radius = 220;
    nodes.push({
      id: `RN_${i}`,
      label: `节点_${i}`,
      x: 380 + Math.cos(angle) * radius,
      y: 280 + Math.sin(angle) * radius
    });
  }

  const edges: EdgeData[] = [];
  let edgeIdCounter = 1;

  for (let i = 0; i < nodeCount; i++) {
    for (let j = 0; j < nodeCount; j++) {
      if (i === j) continue;
      if (!isDirected && j < i) continue;

      if (Math.random() < edgeDensity) {
        let weight = Math.floor(Math.random() * 20) + 1;
        if (allowNegative && Math.random() < 0.2) {
          weight = -Math.floor(Math.random() * 8) - 1;
        }

        edges.push({
          id: `re_${edgeIdCounter++}`,
          source: nodes[i].id,
          target: nodes[j].id,
          weight
        });
      }
    }
  }

  return {
    isDirected,
    nodes,
    edges
  };
}
