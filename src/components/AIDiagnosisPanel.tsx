import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  AlertTriangle, 
  TrendingUp, 
  CheckCircle2, 
  RefreshCw, 
  Send, 
  Zap, 
  ShieldAlert,
  ArrowRight,
  Settings,
  Key,
  Cpu,
  Check,
  X,
  Lock,
  Globe
} from 'lucide-react';
import { GraphData, AIDiagnosisResult } from '../types';
import { 
  getStoredLLMConfig, 
  setStoredLLMConfig, 
  askLLMQuestion,
  diagnoseGraphWithLLM, 
  LLMModelType 
} from '../utils/aiService';
import { MessageSquare, Bot, User } from 'lucide-react';

interface AIDiagnosisPanelProps {
  graph: GraphData;
  setGraph: React.Dispatch<React.SetStateAction<GraphData>>;
  sourceId: string;
  targetId: string;
  onHighlightBottleneck: (edgeId?: string) => void;
}

export const AIDiagnosisPanel: React.FC<AIDiagnosisPanelProps> = ({
  graph,
  setGraph,
  sourceId,
  targetId,
  onHighlightBottleneck
}) => {
  const [qaInput, setQaInput] = useState<string>('');
  const [isQALoading, setIsQALoading] = useState<boolean>(false);
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant'; text: string; time: string }[]>([
    {
      role: 'assistant',
      text: '你好！我是图论与算法提问助手。您可以向我咨询 Dijkstra、Bellman-Ford、Floyd-Warshall 算法原理，或是图拓扑、卡口边与割点分析问题。',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isDiagnosing, setIsDiagnosing] = useState<boolean>(false);
  const [diagnosisResult, setDiagnosisResult] = useState<AIDiagnosisResult | null>(null);

  // LLM Config State
  const [showLLMModal, setShowLLMModal] = useState<boolean>(false);
  const [apiKey, setApiKey] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<LLMModelType>('gemini-3-flash');
  const [modalNotice, setModalNotice] = useState<string | null>(null);

  // Sync stored LLM config on mount
  useEffect(() => {
    const config = getStoredLLMConfig();
    setApiKey(config.apiKey);
    setSelectedModel(config.model);
  }, []);

  // Open modal handler
  const handleOpenModal = (notice?: string) => {
    const config = getStoredLLMConfig();
    setApiKey(config.apiKey);
    setSelectedModel(config.model);
    setModalNotice(notice || null);
    setShowLLMModal(true);
  };

  // Save modal handler
  const handleSaveLLMConfig = () => {
    if (!apiKey.trim()) {
      alert('请填写有效的 API-Key！');
      return;
    }
    setStoredLLMConfig(apiKey.trim(), selectedModel);
    setShowLLMModal(false);
    setModalNotice(null);
  };

  // Trigger LLM QA Answering (No Graph Creation / 不要作图)
  const handleAskQuestion = async (customPrompt?: string) => {
    const query = customPrompt || qaInput;
    if (!query.trim()) return;

    const currentConfig = getStoredLLMConfig();
    if (!currentConfig.apiKey || !currentConfig.apiKey.trim()) {
      handleOpenModal('所有大模型提问必须手工输入 API-Key 后方可发起请求！');
      return;
    }

    const userMsg = {
      role: 'user' as const,
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    if (!customPrompt) setQaInput('');
    setIsQALoading(true);

    try {
      const answer = await askLLMQuestion(
        query,
        currentConfig.apiKey,
        currentConfig.model,
        graph
      );

      const botMsg = {
        role: 'assistant' as const,
        text: answer,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg = {
        role: 'assistant' as const,
        text: '❌ 提问失败: ' + (err.message || '未知异常，请检查 API-Key 或网络配置'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, errorMsg]);
    } finally {
      setIsQALoading(false);
    }
  };


  // Trigger AI Topology & Bottleneck Diagnosis
  const handleRunDiagnosis = async () => {
    const currentConfig = getStoredLLMConfig();
    if (!currentConfig.apiKey || !currentConfig.apiKey.trim()) {
      handleOpenModal('所有大模型调用必须手工输入 API-Key 后方可发起诊断请求！');
      return;
    }

    setIsDiagnosing(true);
    try {
      const result = await diagnoseGraphWithLLM(
        graph,
        sourceId,
        targetId,
        currentConfig.apiKey,
        currentConfig.model
      );
      setDiagnosisResult(result);
    } catch (err: any) {
      console.warn('Client-side LLM Diagnosis failed, trying server route...', err);
      try {
        const res = await fetch('/api/ai/diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ graph, sourceId, targetId })
        });
        const data = await res.json();
        if (data.success && data.diagnosis) {
          setDiagnosisResult(data.diagnosis);
        } else {
          alert('AI 诊断失败: ' + (err.message || data.error));
        }
      } catch (fallbackErr: any) {
        alert('大模型诊断请求异常: ' + err.message);
      }
    } finally {
      setIsDiagnosing(false);
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-md border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col space-y-5 h-full overflow-y-auto text-slate-800">
      {/* Header Slice */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl shadow-md shadow-purple-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <span>AI 拓扑与瓶颈诊断引擎</span>
            </h3>
            <p className="text-xs text-slate-500">支持自然语言对话建图与网络卡口 (Bottleneck Edge)、割点 (Cut Points) 智能诊断</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleRunDiagnosis}
            disabled={isDiagnosing}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs transition shadow-md shadow-purple-200 flex items-center space-x-1.5 disabled:opacity-50"
          >
            {isDiagnosing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>{isDiagnosing ? '正在深度诊断拓扑...' : '一键 AI 瓶颈诊断'}</span>
          </button>

          {/* Far Right Gear Settings Button for LLM Modal */}
          <button
            onClick={() => handleOpenModal()}
            title="配置 AI 大模型参数与 API-Key"
            className="p-2 bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-purple-700 border border-slate-200 hover:border-purple-300 rounded-xl transition shadow-2xs flex items-center justify-center"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Current Model Status Bar */}
      <div className="flex items-center justify-between bg-purple-50/60 border border-purple-100 px-3 py-1.5 rounded-xl text-xs">
        <div className="flex items-center space-x-2">
          <Cpu className="w-3.5 h-3.5 text-purple-600" />
          <span className="text-slate-600 font-medium">当前应用大模型:</span>
          <span className="font-bold text-purple-800 font-mono bg-purple-100/80 px-2 py-0.5 rounded border border-purple-200">
            {selectedModel === 'gemini-3-flash' ? 'gemini-3-flash' : 'deepseek-v4-pro'}
          </span>
        </div>

        <div className="flex items-center space-x-1">
          {apiKey ? (
            <span className="text-[11px] text-emerald-700 font-bold flex items-center space-x-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <Check className="w-3 h-3 text-emerald-600" />
              <span>API-Key 已就绪</span>
            </span>
          ) : (
            <span className="text-[11px] text-amber-700 font-bold flex items-center space-x-1 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              <Lock className="w-3 h-3 text-amber-600" />
              <span>需要 API-Key</span>
            </span>
          )}
        </div>
      </div>

      {/* Slice 1: LLM QA Chatbox (向大模型提问给出回答，不要作图) */}
      <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs flex flex-col">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-xs flex items-center space-x-1.5">
            <MessageSquare className="w-4 h-4 text-purple-600" />
            <span>大模型对话问答 (LLM Chat & QA)</span>
            <span className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-mono">
              纯文本问答 • 不修改拓扑图形
            </span>
          </h4>
        </div>

        {/* Quick Question Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
          <span className="text-slate-400 font-medium shrink-0">快捷提问:</span>
          {[
            'Dijkstra 为何不能处理负权边？',
            'Bellman-Ford 负权环检测原理',
            'Floyd-Warshall 状态转移推导',
            '如何识别网络卡口与割点？'
          ].map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleAskQuestion(q)}
              disabled={isQALoading}
              className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200/70 rounded-lg shrink-0 font-medium transition disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat History Box */}
        <div className="max-h-56 overflow-y-auto space-y-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
          {chatHistory.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-start space-x-2 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="p-1.5 bg-purple-600 text-white rounded-lg shrink-0 mt-0.5 shadow-2xs">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`p-3 rounded-2xl max-w-[85%] space-y-1 ${
                  msg.role === 'user'
                    ? 'bg-purple-600 text-white rounded-tr-none shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between space-x-3 text-[10px] opacity-70 border-b border-current/10 pb-1 mb-1 font-mono">
                  <span className="font-bold">{msg.role === 'user' ? '您' : 'AI 导引助手'}</span>
                  <span>{msg.time}</span>
                </div>
                <div className="whitespace-pre-wrap leading-relaxed text-[11px]">
                  {msg.text}
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="p-1.5 bg-slate-800 text-white rounded-lg shrink-0 mt-0.5 shadow-2xs">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}

          {isQALoading && (
            <div className="flex items-center space-x-2 p-2 bg-purple-50 border border-purple-200 text-purple-800 rounded-xl text-xs font-medium animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-600" />
              <span>大模型正在思考推导中，请稍候...</span>
            </div>
          )}
        </div>

        {/* Input Row */}
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={qaInput}
            onChange={(e) => setQaInput(e.target.value)}
            placeholder="输入您的图论、最短路或运筹优化问题向大模型提问..."
            className="flex-1 bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-none"
            onKeyDown={(e) => { if (e.key === 'Enter') handleAskQuestion(); }}
          />
          <button
            onClick={() => handleAskQuestion()}
            disabled={isQALoading || !qaInput.trim()}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-purple-200 flex items-center space-x-1 disabled:opacity-50 shrink-0"
          >
            {isQALoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>向大模型提问</span>
          </button>
        </div>
      </div>


      {/* Slice 2: AI Diagnosis Results Display */}
      {diagnosisResult ? (
        <div className="space-y-4 text-xs">
          {/* Topology Score & Summary */}
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 flex items-center justify-between gap-4 shadow-2xs">
            <div className="space-y-1">
              <span className="text-slate-500 block text-[11px] font-semibold">AI 拓扑综合健康度得分:</span>
              <p className="text-slate-700 leading-relaxed text-xs">{diagnosisResult.summary}</p>
            </div>
            <div className="flex flex-col items-center justify-center bg-purple-50 border border-purple-200 p-3 rounded-2xl shrink-0 shadow-2xs">
              <span className="text-2xl font-black text-purple-700 font-mono">{diagnosisResult.overallTopologyScore}</span>
              <span className="text-[10px] text-purple-600 font-bold">/ 100 分</span>
            </div>
          </div>

          {/* Bottlenecks Slices */}
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs">
            <h4 className="font-bold text-rose-700 flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>关键网络卡口 (Bottleneck Edges)</span>
            </h4>
            {diagnosisResult.bottlenecks.length === 0 ? (
              <p className="text-slate-400 italic font-medium">未发现显著单链路过载卡口</p>
            ) : (
              <div className="space-y-2">
                {diagnosisResult.bottlenecks.map((b, idx) => (
                  <div
                    key={idx}
                    onClick={() => onHighlightBottleneck(b.edgeId)}
                    className="p-3 bg-rose-50/80 border border-rose-200 rounded-xl hover:border-rose-300 transition cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-rose-900 flex items-center space-x-2">
                        <span>[{b.sourceLabel}] ➔ [{b.targetLabel}]</span>
                        <span className="text-[10px] bg-rose-100 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-bold uppercase">
                          {b.severity} 级风险
                        </span>
                      </div>
                      <p className="text-slate-600 text-[11px] mt-1 font-medium">{b.reason}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-rose-600 shrink-0 ml-2" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Single Points of Failure / Cut Points */}
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs">
            <h4 className="font-bold text-amber-700 flex items-center space-x-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>单点故障 / 关键割点 (Single Point of Failure)</span>
            </h4>
            {diagnosisResult.cutPoints.length === 0 ? (
              <p className="text-slate-400 italic font-medium">网络冗余连通良好，无单一割点风险</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {diagnosisResult.cutPoints.map((cp, idx) => (
                  <div key={idx} className="p-2.5 bg-amber-50/80 border border-amber-200 rounded-xl">
                    <span className="font-bold text-amber-900 block">节点: {cp.nodeLabel}</span>
                    <span className="text-slate-600 text-[11px] block mt-0.5 font-medium">{cp.impact}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Optimization Suggestions */}
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 space-y-3 shadow-2xs">
            <h4 className="font-bold text-emerald-700 flex items-center space-x-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>AI 拓扑优化建议 (Optimization Advice)</span>
            </h4>
            <ul className="space-y-2 text-slate-700">
              {diagnosisResult.suggestions.map((s, idx) => (
                <li key={idx} className="flex items-start space-x-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white/50 border border-slate-200/80 rounded-xl min-h-[260px]">
          <Sparkles className="w-12 h-12 text-purple-400/60 mb-3 animate-pulse" />
          <h4 className="font-bold text-slate-800 mb-1">准备就绪，点击顶部“一键 AI 瓶颈诊断”</h4>
          <p className="text-xs text-slate-500 max-w-sm font-medium">
            AI 引擎将全方位分析图拓扑、计算割点与卡口链路，并给出量化优化方案。
          </p>
        </div>
      )}

      {/* LLM Setting & API-Key Dialog Modal */}
      {showLLMModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5 text-slate-800">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-purple-50 text-purple-700 rounded-xl border border-purple-200">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">大模型设置与 API-Key 校验</h3>
                  <p className="text-xs text-slate-500">用于 GitHub Pages 纯前端托管及浏览器直接调用</p>
                </div>
              </div>

              <button
                onClick={() => setShowLLMModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Warning Notice if required */}
            {modalNotice && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-medium flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{modalNotice}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              {/* Field 1: Manual API-Key input */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Key className="w-3.5 h-3.5 text-purple-600" />
                  <span>1. 手工输入 API-Key:</span>
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="例如: AIzaSy... 或 sk-..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono text-xs text-slate-800 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  提示: 部署在 GitHub Pages 或纯前端运行环境中，所有 AI 大模型调用必须在此输入 API-Key 授权，Key 将保存在您的浏览器本地。
                </p>
              </div>

              {/* Field 2: Select between gemini-3-flash and deepseek-v4-pro */}
              <div className="space-y-2">
                <label className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Cpu className="w-3.5 h-3.5 text-purple-600" />
                  <span>2. 选择大模型 (Select LLM):</span>
                </label>

                <div className="grid grid-cols-1 gap-2">
                  <div
                    onClick={() => setSelectedModel('gemini-3-flash')}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      selectedModel === 'gemini-3-flash'
                        ? 'bg-purple-50/80 border-purple-500 shadow-2xs'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-900 flex items-center space-x-2">
                        <span>gemini-3-flash</span>
                        <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-mono font-bold">
                          Google AI
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">高速实时推理，适用于拓扑结构快速构建与分析</p>
                    </div>
                    {selectedModel === 'gemini-3-flash' && (
                      <Check className="w-4 h-4 text-purple-600 shrink-0 ml-2" />
                    )}
                  </div>

                  <div
                    onClick={() => setSelectedModel('deepseek-v4-pro')}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      selectedModel === 'deepseek-v4-pro'
                        ? 'bg-purple-50/80 border-purple-500 shadow-2xs'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-900 flex items-center space-x-2">
                        <span>deepseek-v4-pro</span>
                        <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-bold">
                          DeepSeek Pro
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">深度运筹推理模型，针对图论复杂割点与瓶颈切片强化</p>
                    </div>
                    {selectedModel === 'deepseek-v4-pro' && (
                      <Check className="w-4 h-4 text-purple-600 shrink-0 ml-2" />
                    )}
                  </div>
                </div>
              </div>

              {/* GitHub Pages Deployment Note */}
              <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl flex items-center space-x-2 text-[11px] text-slate-600">
                <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>GitHub Pages 纯前端模式部署支持 100% 浏览器原生请求。</span>
              </div>
            </div>

            {/* Field 3: Confirm LLM Model Button */}
            <div className="pt-2 border-t border-slate-100 flex justify-end space-x-2">
              <button
                onClick={() => setShowLLMModal(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition text-xs"
              >
                取消
              </button>
              <button
                onClick={handleSaveLLMConfig}
                className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold hover:from-purple-500 hover:to-indigo-500 transition shadow-md shadow-purple-200 text-xs flex items-center space-x-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>3. 确认大模型</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
