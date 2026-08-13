import React from 'react';
import { 
  Network, 
  GitBranch, 
  FileCode, 
  Sparkles, 
  Compass, 
  Table, 
  Download,
  RotateCcw,
  BookOpen
} from 'lucide-react';
import { CASE_STUDIES } from '../data/caseStudies';
import { CaseStudy } from '../types';

interface NavbarProps {
  activeTab: 'canvas' | 'spt' | 'data' | 'code' | 'ai' | 'report' | 'knowledge';
  setActiveTab: (tab: 'canvas' | 'spt' | 'data' | 'code' | 'ai' | 'report' | 'knowledge') => void;
  isDirected: boolean;
  setIsDirected: (isDirected: boolean) => void;
  currentCaseId: string;
  onSelectCase: (caseStudy: CaseStudy) => void;
  onResetGraph: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isDirected,
  setIsDirected,
  currentCaseId,
  onSelectCase,
  onResetGraph
}) => {
  return (
    <header className="bg-white/70 backdrop-blur-md text-slate-800 border-b border-slate-200/80 sticky top-0 z-30 shadow-xs">
      {/* Primary Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo & Main Title */}
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl text-white shadow-md shadow-indigo-200 flex items-center justify-center font-bold">
              <Network className="w-5 h-5" />
            </div>
            <h1 className="font-extrabold text-xl text-slate-900 tracking-tight">
              最短路问题
            </h1>
          </div>

          {/* Header Controls: Case Study Selector + Graph Settings */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-white/80 p-1 rounded-xl border border-slate-200/80 shadow-2xs">
              <BookOpen className="w-4 h-4 text-amber-500 ml-1.5" />
              <span className="text-xs font-semibold text-slate-600 hidden sm:inline">经典案例库:</span>
              <select
                value={currentCaseId}
                onChange={(e) => {
                  const selected = CASE_STUDIES.find(c => c.id === e.target.value);
                  if (selected) onSelectCase(selected);
                }}
                className="bg-slate-50 text-xs text-indigo-900 border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
              >
                <option value="custom">-- 自定义拓扑图形 --</option>
                {CASE_STUDIES.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.category})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setIsDirected(!isDirected)}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs rounded-lg border border-slate-200/80 transition font-bold shadow-2xs flex items-center space-x-1"
              title="切换有向图 / 无向图"
            >
              <span>{isDirected ? '有向图 ➔' : '无向图 ⇄'}</span>
            </button>

            <button
              onClick={onResetGraph}
              className="p-1.5 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 rounded-lg border border-slate-200/80 transition shadow-2xs"
              title="重置当前画板"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* New Module Navigation Bar (Placed directly in a new dedicated row under the title row) */}
      <div className="border-t border-slate-200/60 bg-slate-50/80 backdrop-blur-md py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-start sm:justify-center overflow-x-auto gap-2.5 no-scrollbar">
          <button
            onClick={() => setActiveTab('canvas')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'canvas'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white/80 border border-slate-200/80 text-slate-700 hover:text-indigo-600 hover:bg-white shadow-2xs'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>1. 图拓扑与算法求解</span>
          </button>

          <button
            onClick={() => setActiveTab('spt')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'spt'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white/80 border border-slate-200/80 text-slate-700 hover:text-emerald-600 hover:bg-white shadow-2xs'
            }`}
          >
            <GitBranch className="w-4 h-4 text-emerald-600" />
            <span>2. SPT 树状沙盒</span>
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'data'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white/80 border border-slate-200/80 text-slate-700 hover:text-amber-600 hover:bg-white shadow-2xs'
            }`}
          >
            <Table className="w-4 h-4 text-amber-600" />
            <span>3. 数据矩阵沙盒</span>
          </button>

          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'ai'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'bg-white/80 border border-purple-200 text-purple-800 hover:bg-purple-50 shadow-2xs'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-500 animate-pulse" />
            <span>4. AI 瓶颈诊断</span>
          </button>

          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'code'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white/80 border border-slate-200/80 text-slate-700 hover:text-cyan-600 hover:bg-white shadow-2xs'
            }`}
          >
            <FileCode className="w-4 h-4 text-cyan-600" />
            <span>5. 代码引擎</span>
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'report'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white/80 border border-slate-200/80 text-slate-700 hover:text-rose-600 hover:bg-white shadow-2xs'
            }`}
          >
            <Download className="w-4 h-4 text-rose-500" />
            <span>6. 实验报告</span>
          </button>

          <button
            onClick={() => setActiveTab('knowledge')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'knowledge'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white/80 border border-slate-200/80 text-slate-700 hover:text-indigo-600 hover:bg-white shadow-2xs'
            }`}
          >
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>7. 知识导引</span>
          </button>
        </div>
      </div>
    </header>
  );
};
