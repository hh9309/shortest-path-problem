import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini AI Client
  const getAiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY 环境变量未定义');
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  };

  // API Route: Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
  });

  // API Route: AI Graph Generation from Natural Language
  app.post('/api/ai/generate-graph', async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: '请提供建图提示词 Prompt' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `你是一个网络图论与运筹学专家。根据用户描述，生成一个最符合描述的包含节点与带权边的网络图 JSON 数据。
用户需求: "${prompt}"

请返回合法的 JSON，格式如下:
{
  "isDirected": true,
  "nodes": [
    { "id": "N1", "label": "北京", "x": 120, "y": 150, "category": "枢纽" },
    { "id": "N2", "label": "上海", "x": 450, "y": 300, "category": "终端" }
  ],
  "edges": [
    { "id": "e1", "source": "N1", "target": "N2", "weight": 120 }
  ]
}
节点坐标 x 请在 100~700 之间，y 请在 100~500 之间分布均匀不重叠。节点数量通常 5~10 个，边权需包含合理的数值（如距离/用时/成本）。`,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const text = response.text || '{}';
      const graphData = JSON.parse(text);
      res.json({ success: true, graph: graphData });
    } catch (error: any) {
      console.error('AI Generate Graph Error:', error);
      res.status(500).json({ error: error.message || '生成图拓扑失败' });
    }
  });

  // API Route: AI Network Topology & Bottleneck Diagnosis
  app.post('/api/ai/diagnose', async (req, res) => {
    try {
      const { graph, sourceId, targetId } = req.body;
      if (!graph) {
        return res.status(400).json({ error: '请提供待诊断的图拓扑数据' });
      }

      const ai = getAiClient();
      const promptText = `你是一个高级运筹网络优化与图论诊断 AI。请对以下网络图做深入拓扑与瓶颈分析。

网络信息:
- 有向图: ${graph.isDirected ? '是' : '否'}
- 节点列表: ${JSON.stringify(graph.nodes.map((n: any) => ({ id: n.id, label: n.label })))}
- 边列表: ${JSON.stringify(graph.edges.map((e: any) => ({
        id: e.id,
        source: graph.nodes.find((n: any) => n.id === e.source)?.label || e.source,
        target: graph.nodes.find((n: any) => n.id === e.target)?.label || e.target,
        weight: e.weight
      })))}
- 源点/起点: ${graph.nodes.find((n: any) => n.id === sourceId)?.label || sourceId || '未指定'}
- 终点: ${graph.nodes.find((n: any) => n.id === targetId)?.label || targetId || '未指定'}

请深入分析并按以下 JSON 结构返回:
{
  "summary": "100字左右的高级运筹学网络拓扑总结",
  "overallTopologyScore": 85,
  "bottlenecks": [
    {
      "edgeId": "边ID",
      "sourceLabel": "起点名",
      "targetLabel": "终点名",
      "reason": "为什么这条边是网络卡口（例如：流量必经且高延时/高成本）",
      "severity": "high"
    }
  ],
  "cutPoints": [
    {
      "nodeId": "节点ID",
      "nodeLabel": "节点名",
      "impact": "如果此节点故障将导致的连通性断裂影响"
    }
  ],
  "redundantEdges": [
    {
      "edgeId": "边ID",
      "reason": "为什么该边是冗余边（例如：距离远大于替代路径）"
    }
  ],
  "suggestions": [
    "优化建议1: 增设平行备用链路以降低卡口风险",
    "优化建议2: 调整部分边权实现流量分流"
  ]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              overallTopologyScore: { type: Type.NUMBER },
              bottlenecks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    edgeId: { type: Type.STRING },
                    sourceLabel: { type: Type.STRING },
                    targetLabel: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    severity: { type: Type.STRING }
                  }
                }
              },
              cutPoints: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nodeId: { type: Type.STRING },
                    nodeLabel: { type: Type.STRING },
                    impact: { type: Type.STRING }
                  }
                }
              },
              redundantEdges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    edgeId: { type: Type.STRING },
                    reason: { type: Type.STRING }
                  }
                }
              },
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['summary', 'overallTopologyScore', 'bottlenecks', 'cutPoints', 'redundantEdges', 'suggestions']
          }
        }
      });

      const resultText = response.text || '{}';
      const diagnosisResult = JSON.parse(resultText);
      res.json({ success: true, diagnosis: diagnosisResult });
    } catch (error: any) {
      console.error('AI Diagnosis Error:', error);
      res.status(500).json({ error: error.message || 'AI 拓扑诊断服务异常' });
    }
  });

  // Vite Middleware in Development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`最短路实验室服务器已启动: http://0.0.0.0:${PORT}`);
  });
}

startServer();
