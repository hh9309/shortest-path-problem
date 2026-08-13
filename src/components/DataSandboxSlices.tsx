import React, { useState } from 'react';
import { 
  Table, 
  Plus, 
  Trash2, 
  Download, 
  Upload, 
  FileSpreadsheet, 
  Grid, 
  BarChart2, 
  CheckCircle2, 
  Edit2
} from 'lucide-react';
import { GraphData, EdgeData, NodeData } from '../types';
import { computeGraphMetrics, exportGraphToCSV, parseCSVToGraph } from '../utils/graphAlgorithms';

interface DataSandboxSlicesProps {
  graph: GraphData;
  setGraph: React.Dispatch<React.SetStateAction<GraphData>>;
}

export const DataSandboxSlices: React.FC<DataSandboxSlicesProps> = ({
  graph,
  setGraph
}) => {
  const [dataTab, setDataTab] = useState<'edgelist' | 'matrix' | 'metrics' | 'import'>('edgelist');
  const [csvInput, setCsvInput] = useState<string>('');

  const metrics = computeGraphMetrics(graph);

  // Add Edge Row
  const handleAddEdgeRow = () => {
    if (graph.nodes.length < 2) return;
    const newEdge: EdgeData = {
      id: `e_${Date.now()}`,
      source: graph.nodes[0].id,
      target: graph.nodes[1].id,
      weight: 10
    };
    setGraph(prev => ({ ...prev, edges: [...prev.edges, newEdge] }));
  };

  // Remove Edge Row
  const handleRemoveEdgeRow = (id: string) => {
    setGraph(prev => ({
      ...prev,
      edges: prev.edges.filter(e => e.id !== id)
    }));
  };

  // Update Edge Property
  const handleUpdateEdge = (id: string, field: keyof EdgeData, val: any) => {
    setGraph(prev => ({
      ...prev,
      edges: prev.edges.map(e => {
        if (e.id === id) {
          return { ...e, [field]: val };
        }
        return e;
      })
    }));
  };

  // Direct Adjacency Matrix Cell Update
  const handleUpdateMatrixCell = (sourceId: string, targetId: string, valueStr: string) => {
    const newWeight = parseFloat(valueStr);
    if (isNaN(newWeight)) {
      // Remove edge
      setGraph(prev => ({
        ...prev,
        edges: prev.edges.filter(e => !(e.source === sourceId && e.target === targetId))
      }));
    } else {
      // Upsert edge
      setGraph(prev => {
        const existingIndex = prev.edges.findIndex(e => e.source === sourceId && e.target === targetId);
        let updatedEdges = [...prev.edges];

        if (existingIndex !== -1) {
          updatedEdges[existingIndex] = { ...updatedEdges[existingIndex], weight: newWeight };
        } else {
          updatedEdges.push({
            id: `e_${Date.now()}`,
            source: sourceId,
            target: targetId,
            weight: newWeight
          });
        }

        if (!graph.isDirected) {
          const revIndex = updatedEdges.findIndex(e => e.source === targetId && e.target === sourceId);
          if (revIndex !== -1) {
            updatedEdges[revIndex] = { ...updatedEdges[revIndex], weight: newWeight };
          }
        }

        return { ...prev, edges: updatedEdges };
      });
    }
  };

  // Import CSV
  const handleImportCSV = () => {
    if (!csvInput.trim()) return;
    try {
      const parsedGraph = parseCSVToGraph(csvInput, graph.isDirected);
      setGraph(parsedGraph);
      setDataTab('edgelist');
    } catch (err) {
      alert('CSV 解析错误，请检查格式 (Source, Target, Weight)');
    }
  };

  // Download CSV
  const handleDownloadCSV = () => {
    const csvStr = exportGraphToCSV(graph);
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `shortest_path_edges_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white/70 backdrop-blur-md border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col space-y-4 h-full text-slate-800">
      {/* Tab Navigation Bar ("多用切片") */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl shadow-2xs">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">多模式建图与数据沙盒</h3>
            <p className="text-xs text-slate-500">支持 Edge List 交互表格、邻接矩阵直接编辑与 Excel/CSV 批量导入导出</p>
          </div>
        </div>

        <div className="flex items-center space-x-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80 text-xs">
          <button
            onClick={() => setDataTab('edgelist')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              dataTab === 'edgelist' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            边列表 (Edge List)
          </button>
          <button
            onClick={() => setDataTab('matrix')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              dataTab === 'matrix' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            邻接矩阵 (Adjacency Matrix)
          </button>
          <button
            onClick={() => setDataTab('metrics')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              dataTab === 'metrics' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            拓扑指标分析
          </button>
          <button
            onClick={() => setDataTab('import')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${
              dataTab === 'import' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            CSV/Excel 导入导出
          </button>
        </div>
      </div>

      {/* Tab 1: Edge List Interactive Table */}
      {dataTab === 'edgelist' && (
        <div className="flex-1 flex flex-col space-y-3 min-h-[360px]">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">共 {graph.edges.length} 条边链路，双击单元格或下拉框可直接修改:</span>
            <button
              onClick={handleAddEdgeRow}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-lg font-bold transition shadow-xs flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新增边 (Add Edge)</span>
            </button>
          </div>

          <div className="flex-1 border border-slate-200/80 rounded-xl overflow-y-auto bg-white/90 shadow-2xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-600 sticky top-0 border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-2.5">边 ID</th>
                  <th className="p-2.5">起点 Source</th>
                  <th className="p-2.5">终点 Target</th>
                  <th className="p-2.5">距离/权重 (Weight)</th>
                  <th className="p-2.5">时延 (Time)</th>
                  <th className="p-2.5">成本 (Cost)</th>
                  <th className="p-2.5 text-center">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {graph.edges.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50 font-medium">
                    <td className="p-2.5 font-mono text-slate-400">{e.id}</td>
                    <td className="p-2.5">
                      <select
                        value={e.source}
                        onChange={(evt) => handleUpdateEdge(e.id, 'source', evt.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 rounded px-2 py-1 text-xs font-bold"
                      >
                        {graph.nodes.map(n => (
                          <option key={n.id} value={n.id}>{n.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2.5">
                      <select
                        value={e.target}
                        onChange={(evt) => handleUpdateEdge(e.id, 'target', evt.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 rounded px-2 py-1 text-xs font-bold"
                      >
                        {graph.nodes.map(n => (
                          <option key={n.id} value={n.id}>{n.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2.5 font-mono">
                      <input
                        type="number"
                        value={e.weight}
                        onChange={(evt) => handleUpdateEdge(e.id, 'weight', parseFloat(evt.target.value) || 0)}
                        className="bg-slate-50 border border-slate-200 text-amber-700 font-bold rounded px-2 py-1 w-20 text-xs"
                      />
                    </td>
                    <td className="p-2.5 font-mono">
                      <input
                        type="number"
                        value={e.time || ''}
                        onChange={(evt) => handleUpdateEdge(e.id, 'time', parseFloat(evt.target.value) || 0)}
                        placeholder="--"
                        className="bg-slate-50 border border-slate-200 text-slate-700 rounded px-2 py-1 w-20 text-xs font-semibold"
                      />
                    </td>
                    <td className="p-2.5 font-mono">
                      <input
                        type="number"
                        value={e.cost || ''}
                        onChange={(evt) => handleUpdateEdge(e.id, 'cost', parseFloat(evt.target.value) || 0)}
                        placeholder="--"
                        className="bg-slate-50 border border-slate-200 text-slate-700 rounded px-2 py-1 w-20 text-xs font-semibold"
                      />
                    </td>
                    <td className="p-2.5 text-center">
                      <button
                        onClick={() => handleRemoveEdgeRow(e.id)}
                        className="p-1 hover:bg-rose-50 text-rose-600 rounded transition"
                        title="删除边"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Adjacency Matrix Direct Matrix Editor */}
      {dataTab === 'matrix' && (
        <div className="flex-1 flex flex-col space-y-3 min-h-[360px] overflow-x-auto">
          <span className="text-xs text-slate-500 font-medium">邻接矩阵网格 (输入数值更新权值，清空或填 ∞ 表示无边连接):</span>
          <div className="flex-1 border border-slate-200/80 rounded-xl bg-white/90 p-4 overflow-auto shadow-2xs">
            <table className="w-full text-center border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <th className="p-2 border-r border-slate-200 font-bold">起点 \ 终点</th>
                  {graph.nodes.map(n => (
                    <th key={n.id} className="p-2 font-bold text-slate-800 border-r border-slate-200">{n.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {graph.nodes.map(sNode => (
                  <tr key={sNode.id} className="border-b border-slate-200">
                    <td className="p-2 font-bold text-indigo-700 bg-indigo-50/50 border-r border-slate-200">{sNode.label}</td>
                    {graph.nodes.map(tNode => {
                      const edge = graph.edges.find(e =>
                        e.source === sNode.id && e.target === tNode.id
                      ) || (!graph.isDirected ? graph.edges.find(e => e.source === tNode.id && e.target === sNode.id) : null);

                      const isDiagonal = sNode.id === tNode.id;

                      return (
                        <td key={tNode.id} className="p-1 border-r border-slate-200">
                          {isDiagonal ? (
                            <span className="text-slate-400 font-mono font-bold">0</span>
                          ) : (
                            <input
                              type="text"
                              defaultValue={edge ? edge.weight : '∞'}
                              onBlur={(evt) => handleUpdateMatrixCell(sNode.id, tNode.id, evt.target.value)}
                              className="w-14 bg-slate-50 text-center border border-slate-200 rounded py-1 text-xs font-mono font-bold text-amber-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Graph Metrics */}
      {dataTab === 'metrics' && (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs min-h-[360px]">
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs">
            <h4 className="font-bold text-slate-800 flex items-center space-x-2 border-b border-slate-200 pb-2">
              <BarChart2 className="w-4 h-4 text-indigo-600" />
              <span>网络宏观拓扑参数</span>
            </h4>
            <div className="space-y-2 text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">网络图类型:</span>
                <span className="font-bold text-indigo-700">{graph.isDirected ? '有向带权图 (Directed)' : '无向带权图 (Undirected)'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">总节点数 |V|:</span>
                <span className="font-bold text-slate-900">{metrics.nodeCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">总边数 |E|:</span>
                <span className="font-bold text-slate-900">{metrics.edgeCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">网络密度 (Density):</span>
                <span className="font-bold text-emerald-700">{metrics.density}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">包含负权边:</span>
                <span className={`font-bold ${metrics.hasNegativeWeight ? 'text-rose-600' : 'text-slate-600'}`}>
                  {metrics.hasNegativeWeight ? '是 (建议使用 Bellman-Ford/SPFA)' : '否 (适合 Dijkstra)'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs">
            <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-2">节点入度 & 出度分布 (Degree Distribution)</h4>
            <div className="max-h-56 overflow-y-auto space-y-1.5 font-mono">
              {graph.nodes.map(n => (
                <div key={n.id} className="flex justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-[11px]">
                  <span className="font-bold text-slate-900">{n.label}</span>
                  <div className="space-x-3">
                    <span>In: <strong className="text-indigo-600">{metrics.inDegrees[n.id] || 0}</strong></span>
                    <span>Out: <strong className="text-amber-600">{metrics.outDegrees[n.id] || 0}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: CSV / Excel Import Export */}
      {dataTab === 'import' && (
        <div className="flex-1 flex flex-col space-y-4 text-xs min-h-[360px]">
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs">
            <h4 className="font-bold text-slate-800">批量 CSV 边列表导入 (Batch CSV Import)</h4>
            <p className="text-slate-500 text-[11px] font-medium">
              格式: <code className="text-indigo-600 font-bold">起点名称, 终点名称, 权重/距离</code> (每行一条边)
            </p>
            <textarea
              rows={6}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Source_Label, Target_Label, Weight&#10;北京, 天津, 120&#10;北京, 济南, 400&#10;天津, 济南, 310"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            />
            <button
              onClick={handleImportCSV}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg transition shadow-md shadow-indigo-200 flex items-center space-x-1.5"
            >
              <Upload className="w-4 h-4" />
              <span>解析并加载图拓扑</span>
            </button>
          </div>

          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 flex items-center justify-between shadow-2xs">
            <div>
              <h4 className="font-bold text-slate-800">导出当前网络边列表 (Export CSV)</h4>
              <p className="text-slate-500 text-[11px] font-medium">下载包含起点、终点、距离、时延与成本信息的标准的 CSV 文件</p>
            </div>
            <button
              onClick={handleDownloadCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition shadow-md shadow-emerald-200 flex items-center space-x-1.5 shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>导出 CSV 文件</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
