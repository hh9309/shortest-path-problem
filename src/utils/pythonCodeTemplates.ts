import { GraphData } from '../types';

export function generatePythonDijkstraCode(graph: GraphData, sourceId: string): string {
  const sourceNode = graph.nodes.find(n => n.id === sourceId);
  const sourceLabel = sourceNode?.label || sourceId;

  return `# ============================================================
# 最短路网络优化实验室 - Dijkstra 算法源码
# 支持 Pandas 边列表加载与 NetworkX 图拓扑计算
# ============================================================
import heapq
import pandas as pd
import networkx as nx

def dijkstra_custom(nodes, edges, source):
    """
    原生 Python 优先队列 (Min-Heap) Dijkstra 实现
    """
    # 构建邻接表
    adj = {node: [] for node in nodes}
    for u, v, w in edges:
        adj[u].append((v, w))
        if not ${graph.isDirected ? 'True' : 'False'}: # 无向图
            adj[v].append((u, w))

    dist = {node: float('inf') for node in nodes}
    prev = {node: None for node in nodes}
    dist[source] = 0

    # 优先队列 (dist, node)
    pq = [(0, source)]

    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue

        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                prev[v] = u
                heapq.heappush(pq, (dist[v], v))

    return dist, prev

# 1. 图数据定义
nodes = [${graph.nodes.map(n => `'${n.label}'`).join(', ')}]
edges = [
${graph.edges.map(e => {
  const s = graph.nodes.find(n => n.id === e.source)?.label || e.source;
  const t = graph.nodes.find(n => n.id === e.target)?.label || e.target;
  return `    ('${s}', '${t}', ${e.weight})`;
}).join(',\n')}
]

# 2. 执行自定义 Dijkstra 算法
source_node = '${sourceLabel}'
dist, prev = dijkstra_custom(nodes, edges, source_node)

print(f"=== 从源点 [{source_node}] 出发的全局最短路径距离 ===")
for node, d in dist.items():
    print(f" -> 至 {node}: 最短距离 = {d}")

# 3. NetworkX 快捷校验
G = nx.${graph.isDirected ? 'DiGraph' : 'Graph'}()
for u, v, w in edges:
    G.add_edge(u, v, weight=w)

nx_dist, nx_path = nx.single_source_dijkstra(G, source_node)
print("\\n=== NetworkX 标准库计算结果 ===")
print("最短距离向量:", nx_dist)
`;
}

export function generatePythonFloydCode(graph: GraphData): string {
  return `# ============================================================
# 最短路网络优化实验室 - Floyd-Warshall 全网对最短路算法
# ============================================================
import pandas as pd
import numpy as np

def floyd_warshall(nodes, edges, is_directed=True):
    n = len(nodes)
    node_to_idx = {node: i for i, node in enumerate(nodes)}
    idx_to_node = {i: node for i, node in enumerate(nodes)}

    # 初始化距离矩阵 D
    D = np.full((n, n), fill_value=float('inf'))
    np.fill_diagonal(D, 0)

    for u, v, w in edges:
        i, j = node_to_idx[u], node_to_idx[v]
        D[i, j] = min(D[i, j], w)
        if not is_directed:
            D[j, i] = min(D[j, i], w)

    # 动态规划三重循环: D^(k)[i][j] = min(D[i][j], D[i][k] + D[k][j])
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if D[i, k] + D[k, j] < D[i, j]:
                    D[i, j] = D[i, k] + D[k, j]

    return D, idx_to_node

nodes = [${graph.nodes.map(n => `'${n.label}'`).join(', ')}]
edges = [
${graph.edges.map(e => {
  const s = graph.nodes.find(n => n.id === e.source)?.label || e.source;
  const t = graph.nodes.find(n => n.id === e.target)?.label || e.target;
  return `    ('${s}', '${t}', ${e.weight})`;
}).join(',\n')}
]

dist_matrix, idx_to_node = floyd_warshall(nodes, edges, is_directed=${graph.isDirected ? 'True' : 'False'})

# 导出为 Pandas DataFrame 显示全网最短距离表
df = pd.DataFrame(dist_matrix, index=nodes, columns=nodes)
print("=== Floyd-Warshall 全网最短距离矩阵 (D) ===")
print(df)
`;
}

export function generatePythonPandasExcelCode(): string {
  return `# ============================================================
# 最短路网络优化实验室 - Pandas 批量 Excel/CSV 加载与 NetworkX 建模
# ============================================================
import pandas as pd
import networkx as nx

# 1. 从 Excel / CSV 加载边列表
# 假设文件名为 'network_edges.xlsx'，包含列: [Source_Label, Target_Label, Weight]
def load_and_solve_from_excel(file_path, source_node):
    # 使用 Pandas 读取数据
    df = pd.read_excel(file_path) # 或 pd.read_csv(file_path)
    print("加载边列表成功，前 5 行预览:")
    print(df.head())

    # 2. 一键转换为 NetworkX 图
    G = nx.from_pandas_edgelist(
        df,
        source='Source_Label',
        target='Target_Label',
        edge_attr='Weight',
        create_using=nx.DiGraph()
    )

    # 3. 求解最短路径与计算 SPT (Shortest Path Tree)
    length, path = nx.single_source_dijkstra(G, source_node)

    print(f"\\n从源点 {source_node} 出发的所有最短路径:")
    for target, p in path.items():
        print(f"终点 {target}: 路径 = {' -> '.join(p)}, 总距离 = {length[target]}")

    return G, length, path

# 示例调用 (解除注释运行):
# G, length, path = load_and_solve_from_excel('network_edges.xlsx', '北京')
`;
}
