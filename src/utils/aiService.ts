import { GraphData, AIDiagnosisResult } from '../types';

export type LLMModelType = 'gemini-3-flash' | 'deepseek-v4-pro';

export const getStoredLLMConfig = () => {
  const apiKey = localStorage.getItem('LLM_API_KEY') || '';
  const model = (localStorage.getItem('LLM_MODEL') as LLMModelType) || 'gemini-3-flash';
  return { apiKey, model };
};

export const setStoredLLMConfig = (apiKey: string, model: LLMModelType) => {
  localStorage.setItem('LLM_API_KEY', apiKey);
  localStorage.setItem('LLM_MODEL', model);
};

// Clean json response string
const extractJSON = (rawText: string): any => {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return JSON.parse(cleaned);
};

/**
 * Generate Graph Topology from Prompt
 */
export const generateGraphWithLLM = async (
  prompt: string,
  apiKey: string,
  model: LLMModelType
): Promise<GraphData> => {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('请先点击右上角 ⚙️ 齿轮图标配置您的 API-Key');
  }

  const systemPrompt = `你是一个网络图论与运筹学专家。根据用户描述，生成一个最符合描述的包含节点与带权边的网络图 JSON 数据。
用户需求: "${prompt}"

请直接返回可解析的合法 JSON，不要包含任何额外说明。 JSON 格式必须如下:
{
  "isDirected": true,
  "nodes": [
    { "id": "N1", "label": "节点1", "x": 150, "y": 200, "category": "枢纽" },
    { "id": "N2", "label": "节点2", "x": 450, "y": 300, "category": "终端" }
  ],
  "edges": [
    { "id": "e1", "source": "N1", "target": "N2", "weight": 10 }
  ]
}
注意:
1. 节点坐标 x 请分布在 100~700 之间，y 在 100~500 之间，均匀不重叠。
2. 节点数量通常为 5~10 个。
3. 边权需要是合理的正整数。`;

  let responseText = '';

  if (model === 'gemini-3-flash') {
    // Gemini API Direct Client-side Call
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `Gemini API 请求失败 (HTTP ${res.status})`);
    }

    const data = await res.json();
    responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    // DeepSeek API Direct Client-side Call (OpenAI compatible)
    const url = 'https://api.deepseek.com/v1/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: 'You are a graph theory expert returning raw JSON.' },
          { role: 'user', content: systemPrompt }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `DeepSeek API 请求失败 (HTTP ${res.status})`);
    }

    const data = await res.json();
    responseText = data.choices?.[0]?.message?.content || '';
  }

  const graphData = extractJSON(responseText);
  return graphData;
};

/**
 * Perform Network Diagnosis with LLM
 */
export const diagnoseGraphWithLLM = async (
  graph: GraphData,
  sourceId: string,
  targetId: string,
  apiKey: string,
  model: LLMModelType
): Promise<AIDiagnosisResult> => {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('请先点击右上角 ⚙️ 齿轮图标配置您的 API-Key');
  }

  const sourceNode = graph.nodes.find(n => n.id === sourceId);
  const targetNode = graph.nodes.find(n => n.id === targetId);

  const promptText = `你是一个高级运筹网络优化与图论诊断 AI。请对以下网络图做深入拓扑与瓶颈分析。

网络信息:
- 有向图: ${graph.isDirected ? '是' : '否'}
- 节点列表: ${JSON.stringify(graph.nodes.map(n => ({ id: n.id, label: n.label })))}
- 边列表: ${JSON.stringify(graph.edges.map(e => ({
    id: e.id,
    source: graph.nodes.find(n => n.id === e.source)?.label || e.source,
    target: graph.nodes.find(n => n.id === e.target)?.label || e.target,
    weight: e.weight
  })))}
- 源点/起点: ${sourceNode?.label || sourceId || '未指定'}
- 终点: ${targetNode?.label || targetId || '未指定'}

请深入分析并直接返回符合以下 JSON 结构的文本:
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

  let responseText = '';

  if (model === 'gemini-3-flash') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `Gemini API 请求失败 (HTTP ${res.status})`);
    }

    const data = await res.json();
    responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    // DeepSeek API
    const url = 'https://api.deepseek.com/v1/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: 'You are a graph theory expert returning raw JSON.' },
          { role: 'user', content: promptText }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `DeepSeek API 请求失败 (HTTP ${res.status})`);
    }

    const data = await res.json();
    responseText = data.choices?.[0]?.message?.content || '';
  }

  const diagnosisResult = extractJSON(responseText);
  return diagnosisResult;
};

/**
 * Direct LLM General QA Question Answering (No graph creation)
 */
export const askLLMQuestion = async (
  question: string,
  apiKey: string,
  model: LLMModelType,
  currentGraphContext?: GraphData
): Promise<string> => {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('请先点击右上角 ⚙️ 齿轮图标配置您的 API-Key');
  }

  const systemContext = currentGraphContext ? `当前画板网络上下文:
- 节点数: ${currentGraphContext.nodes.length} 个 (例如: ${currentGraphContext.nodes.map(n => n.label).join(', ')})
- 边数: ${currentGraphContext.edges.length} 条
- 有向图: ${currentGraphContext.isDirected ? '是' : '否'}` : '无图上下文';

  const fullPrompt = `你是一个专业的图论、最短路径算法与运筹学 AI 导师。
请针对用户的提问，给出清晰、严谨、有条理的解答（可用 Markdown 列表和公式表达，语气专业且亲切）。
注意：请直接回答问题，不要返回 JSON，不要尝试作图或生成图代码。

${systemContext}

用户提问: "${question}"`;

  if (model === 'gemini-3-flash') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }]
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `Gemini API 请求失败 (HTTP ${res.status})`);
    }

    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '大模型未返回有效回答。';
  } else {
    // DeepSeek API
    const url = 'https://api.deepseek.com/v1/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: 'You are a graph theory and operations research expert AI teacher.' },
          { role: 'user', content: fullPrompt }
        ]
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `DeepSeek API 请求失败 (HTTP ${res.status})`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || '大模型未返回有效回答。';
  }
};

