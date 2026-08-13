var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_genai = require("@google/genai");
var import_vite = require("vite");
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  const getAiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY \u73AF\u5883\u53D8\u91CF\u672A\u5B9A\u4E49");
    }
    return new import_genai.GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  };
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", serverTime: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app.post("/api/ai/generate-graph", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "\u8BF7\u63D0\u4F9B\u5EFA\u56FE\u63D0\u793A\u8BCD Prompt" });
      }
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: `\u4F60\u662F\u4E00\u4E2A\u7F51\u7EDC\u56FE\u8BBA\u4E0E\u8FD0\u7B79\u5B66\u4E13\u5BB6\u3002\u6839\u636E\u7528\u6237\u63CF\u8FF0\uFF0C\u751F\u6210\u4E00\u4E2A\u6700\u7B26\u5408\u63CF\u8FF0\u7684\u5305\u542B\u8282\u70B9\u4E0E\u5E26\u6743\u8FB9\u7684\u7F51\u7EDC\u56FE JSON \u6570\u636E\u3002
\u7528\u6237\u9700\u6C42: "${prompt}"

\u8BF7\u8FD4\u56DE\u5408\u6CD5\u7684 JSON\uFF0C\u683C\u5F0F\u5982\u4E0B:
{
  "isDirected": true,
  "nodes": [
    { "id": "N1", "label": "\u5317\u4EAC", "x": 120, "y": 150, "category": "\u67A2\u7EBD" },
    { "id": "N2", "label": "\u4E0A\u6D77", "x": 450, "y": 300, "category": "\u7EC8\u7AEF" }
  ],
  "edges": [
    { "id": "e1", "source": "N1", "target": "N2", "weight": 120 }
  ]
}
\u8282\u70B9\u5750\u6807 x \u8BF7\u5728 100~700 \u4E4B\u95F4\uFF0Cy \u8BF7\u5728 100~500 \u4E4B\u95F4\u5206\u5E03\u5747\u5300\u4E0D\u91CD\u53E0\u3002\u8282\u70B9\u6570\u91CF\u901A\u5E38 5~10 \u4E2A\uFF0C\u8FB9\u6743\u9700\u5305\u542B\u5408\u7406\u7684\u6570\u503C\uFF08\u5982\u8DDD\u79BB/\u7528\u65F6/\u6210\u672C\uFF09\u3002`,
        config: {
          responseMimeType: "application/json"
        }
      });
      const text = response.text || "{}";
      const graphData = JSON.parse(text);
      res.json({ success: true, graph: graphData });
    } catch (error) {
      console.error("AI Generate Graph Error:", error);
      res.status(500).json({ error: error.message || "\u751F\u6210\u56FE\u62D3\u6251\u5931\u8D25" });
    }
  });
  app.post("/api/ai/diagnose", async (req, res) => {
    try {
      const { graph, sourceId, targetId } = req.body;
      if (!graph) {
        return res.status(400).json({ error: "\u8BF7\u63D0\u4F9B\u5F85\u8BCA\u65AD\u7684\u56FE\u62D3\u6251\u6570\u636E" });
      }
      const ai = getAiClient();
      const promptText = `\u4F60\u662F\u4E00\u4E2A\u9AD8\u7EA7\u8FD0\u7B79\u7F51\u7EDC\u4F18\u5316\u4E0E\u56FE\u8BBA\u8BCA\u65AD AI\u3002\u8BF7\u5BF9\u4EE5\u4E0B\u7F51\u7EDC\u56FE\u505A\u6DF1\u5165\u62D3\u6251\u4E0E\u74F6\u9888\u5206\u6790\u3002

\u7F51\u7EDC\u4FE1\u606F:
- \u6709\u5411\u56FE: ${graph.isDirected ? "\u662F" : "\u5426"}
- \u8282\u70B9\u5217\u8868: ${JSON.stringify(graph.nodes.map((n) => ({ id: n.id, label: n.label })))}
- \u8FB9\u5217\u8868: ${JSON.stringify(graph.edges.map((e) => ({
        id: e.id,
        source: graph.nodes.find((n) => n.id === e.source)?.label || e.source,
        target: graph.nodes.find((n) => n.id === e.target)?.label || e.target,
        weight: e.weight
      })))}
- \u6E90\u70B9/\u8D77\u70B9: ${graph.nodes.find((n) => n.id === sourceId)?.label || sourceId || "\u672A\u6307\u5B9A"}
- \u7EC8\u70B9: ${graph.nodes.find((n) => n.id === targetId)?.label || targetId || "\u672A\u6307\u5B9A"}

\u8BF7\u6DF1\u5165\u5206\u6790\u5E76\u6309\u4EE5\u4E0B JSON \u7ED3\u6784\u8FD4\u56DE:
{
  "summary": "100\u5B57\u5DE6\u53F3\u7684\u9AD8\u7EA7\u8FD0\u7B79\u5B66\u7F51\u7EDC\u62D3\u6251\u603B\u7ED3",
  "overallTopologyScore": 85,
  "bottlenecks": [
    {
      "edgeId": "\u8FB9ID",
      "sourceLabel": "\u8D77\u70B9\u540D",
      "targetLabel": "\u7EC8\u70B9\u540D",
      "reason": "\u4E3A\u4EC0\u4E48\u8FD9\u6761\u8FB9\u662F\u7F51\u7EDC\u5361\u53E3\uFF08\u4F8B\u5982\uFF1A\u6D41\u91CF\u5FC5\u7ECF\u4E14\u9AD8\u5EF6\u65F6/\u9AD8\u6210\u672C\uFF09",
      "severity": "high"
    }
  ],
  "cutPoints": [
    {
      "nodeId": "\u8282\u70B9ID",
      "nodeLabel": "\u8282\u70B9\u540D",
      "impact": "\u5982\u679C\u6B64\u8282\u70B9\u6545\u969C\u5C06\u5BFC\u81F4\u7684\u8FDE\u901A\u6027\u65AD\u88C2\u5F71\u54CD"
    }
  ],
  "redundantEdges": [
    {
      "edgeId": "\u8FB9ID",
      "reason": "\u4E3A\u4EC0\u4E48\u8BE5\u8FB9\u662F\u5197\u4F59\u8FB9\uFF08\u4F8B\u5982\uFF1A\u8DDD\u79BB\u8FDC\u5927\u4E8E\u66FF\u4EE3\u8DEF\u5F84\uFF09"
    }
  ],
  "suggestions": [
    "\u4F18\u5316\u5EFA\u8BAE1: \u589E\u8BBE\u5E73\u884C\u5907\u7528\u94FE\u8DEF\u4EE5\u964D\u4F4E\u5361\u53E3\u98CE\u9669",
    "\u4F18\u5316\u5EFA\u8BAE2: \u8C03\u6574\u90E8\u5206\u8FB9\u6743\u5B9E\u73B0\u6D41\u91CF\u5206\u6D41"
  ]
}`;
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai.Type.OBJECT,
            properties: {
              summary: { type: import_genai.Type.STRING },
              overallTopologyScore: { type: import_genai.Type.NUMBER },
              bottlenecks: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    edgeId: { type: import_genai.Type.STRING },
                    sourceLabel: { type: import_genai.Type.STRING },
                    targetLabel: { type: import_genai.Type.STRING },
                    reason: { type: import_genai.Type.STRING },
                    severity: { type: import_genai.Type.STRING }
                  }
                }
              },
              cutPoints: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    nodeId: { type: import_genai.Type.STRING },
                    nodeLabel: { type: import_genai.Type.STRING },
                    impact: { type: import_genai.Type.STRING }
                  }
                }
              },
              redundantEdges: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    edgeId: { type: import_genai.Type.STRING },
                    reason: { type: import_genai.Type.STRING }
                  }
                }
              },
              suggestions: {
                type: import_genai.Type.ARRAY,
                items: { type: import_genai.Type.STRING }
              }
            },
            required: ["summary", "overallTopologyScore", "bottlenecks", "cutPoints", "redundantEdges", "suggestions"]
          }
        }
      });
      const resultText = response.text || "{}";
      const diagnosisResult = JSON.parse(resultText);
      res.json({ success: true, diagnosis: diagnosisResult });
    } catch (error) {
      console.error("AI Diagnosis Error:", error);
      res.status(500).json({ error: error.message || "AI \u62D3\u6251\u8BCA\u65AD\u670D\u52A1\u5F02\u5E38" });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\u6700\u77ED\u8DEF\u5B9E\u9A8C\u5BA4\u670D\u52A1\u5668\u5DF2\u542F\u52A8: http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
