import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { GraphCanvas } from './components/GraphCanvas';
import { SPTSandbox } from './components/SPTSandbox';
import { AlgorithmControls } from './components/AlgorithmControls';
import { AlgorithmStepDetails } from './components/AlgorithmStepDetails';
import { DataSandboxSlices } from './components/DataSandboxSlices';
import { CodeEngineModal } from './components/CodeEngineModal';
import { AIDiagnosisPanel } from './components/AIDiagnosisPanel';
import { ReportModal } from './components/ReportModal';
import { KnowledgeGuidePanel } from './components/KnowledgeGuidePanel';
import { CASE_STUDIES } from './data/caseStudies';
import { GraphData, AlgorithmType, StepState, CaseStudy } from './types';
import { Lightbulb, Info, Sparkles } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'canvas' | 'spt' | 'data' | 'code' | 'ai' | 'report' | 'knowledge'>('canvas');

  const [currentCase, setCurrentCase] = useState<CaseStudy | null>(CASE_STUDIES[0]);

  // Main Graph State
  const [graph, setGraph] = useState<GraphData>(CASE_STUDIES[0].graph);
  const [isDirected, setIsDirected] = useState<boolean>(CASE_STUDIES[0].graph.isDirected);
  const [sourceId, setSourceId] = useState<string>(CASE_STUDIES[0].defaultSource);
  const [targetId, setTargetId] = useState<string>(CASE_STUDIES[0].defaultTarget);

  // Algorithm State
  const [algorithm, setAlgorithm] = useState<AlgorithmType>('dijkstra');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [stepsHistory, setStepsHistory] = useState<StepState[]>([]);
  const [highlightEdges, setHighlightEdges] = useState<string[]>([]);
  const [highlightedBottleneckEdgeId, setHighlightedBottleneckEdgeId] = useState<string | undefined>(undefined);

  // Case Selector Callback
  const handleSelectCase = (caseStudy: CaseStudy) => {
    setCurrentCase(caseStudy);
    setGraph(caseStudy.graph);
    setIsDirected(caseStudy.graph.isDirected);
    setSourceId(caseStudy.defaultSource);
    setTargetId(caseStudy.defaultTarget);
    setCurrentStepIndex(0);
    setHighlightedBottleneckEdgeId(undefined);
  };

  // Reset Graph
  const handleResetGraph = () => {
    if (currentCase) {
      handleSelectCase(currentCase);
    } else {
      setGraph(CASE_STUDIES[0].graph);
      setSourceId(CASE_STUDIES[0].defaultSource);
      setTargetId(CASE_STUDIES[0].defaultTarget);
    }
  };

  const currentStepState = stepsHistory[currentStepIndex];

  return (
    <div 
      className="min-h-screen text-slate-800 font-sans flex flex-col antialiased selection:bg-indigo-500 selection:text-white"
      style={{ background: 'radial-gradient(circle at 0% 0%, #f8fafc 0%, #e2e8f0 100%)' }}
    >
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDirected={isDirected}
        setIsDirected={(directed) => {
          setIsDirected(directed);
          setGraph(prev => ({ ...prev, isDirected: directed }));
        }}
        currentCaseId={currentCase?.id || 'custom'}
        onSelectCase={handleSelectCase}
        onResetGraph={handleResetGraph}
      />

      {/* Case Study Context Slice Banner */}
      {currentCase && (
        <div className="bg-white/50 backdrop-blur-md border-b border-slate-200/80 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-amber-500/10 text-amber-700 border border-amber-500/30 rounded-full font-bold text-[11px]">
                {currentCase.category}
              </span>
              <span className="font-bold text-slate-900 text-sm">{currentCase.name}</span>
              <span className="text-slate-500 hidden md:inline">— {currentCase.description}</span>
            </div>

            <div className="flex items-center space-x-3 text-slate-600 text-[11px]">
              <div className="flex items-center space-x-1 bg-white/70 px-2.5 py-1 rounded-full border border-slate-200/60 shadow-2xs">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-slate-600 font-medium">核心思考: {currentCase.insights[0]}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-6">
        {/* Module 1 & Primary Workspace: Canvas + Algorithm Engine + Detailed Step Module */}
        {activeTab === 'canvas' && (
          <div className="flex flex-col gap-6 flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Col: Interactive Canvas */}
              <div className="lg:col-span-7 h-[620px]">
                <GraphCanvas
                  graph={graph}
                  setGraph={setGraph}
                  sourceId={sourceId}
                  setSourceId={setSourceId}
                  targetId={targetId}
                  setTargetId={setTargetId}
                  currentStepState={currentStepState}
                  highlightEdges={highlightEdges}
                  highlightedBottleneckEdgeId={highlightedBottleneckEdgeId}
                />
              </div>

              {/* Right Col: Dual-Paradigm Solver Controls */}
              <div className="lg:col-span-5 h-[620px] overflow-y-auto">
                <AlgorithmControls
                  graph={graph}
                  sourceId={sourceId}
                  setSourceId={setSourceId}
                  targetId={targetId}
                  setTargetId={setTargetId}
                  algorithm={algorithm}
                  setAlgorithm={setAlgorithm}
                  currentStepIndex={currentStepIndex}
                  setCurrentStepIndex={setCurrentStepIndex}
                  stepsHistory={stepsHistory}
                  setStepsHistory={setStepsHistory}
                  onHighlightPath={setHighlightEdges}
                />
              </div>
            </div>

            {/* Detailed Solver Step Execution & Trace Module */}
            <AlgorithmStepDetails
              graph={graph}
              sourceId={sourceId}
              targetId={targetId}
              algorithm={algorithm}
              stepsHistory={stepsHistory}
              currentStepIndex={currentStepIndex}
              setCurrentStepIndex={setCurrentStepIndex}
            />
          </div>
        )}

        {/* Module 2: SPT Sandbox */}
        {activeTab === 'spt' && (
          <div className="flex-1 h-[680px]">
            <SPTSandbox
              graph={graph}
              sourceId={sourceId}
              setSourceId={setSourceId}
            />
          </div>
        )}

        {/* Module 3: Data Sandbox Slices */}
        {activeTab === 'data' && (
          <div className="flex-1 h-[680px]">
            <DataSandboxSlices
              graph={graph}
              setGraph={setGraph}
            />
          </div>
        )}

        {/* Module 4: AI Diagnosis Engine */}
        {activeTab === 'ai' && (
          <div className="flex-1 h-[680px]">
            <AIDiagnosisPanel
              graph={graph}
              setGraph={setGraph}
              sourceId={sourceId}
              targetId={targetId}
              onHighlightBottleneck={(edgeId) => {
                setHighlightedBottleneckEdgeId(edgeId);
                setActiveTab('canvas');
              }}
            />
          </div>
        )}

        {/* Module 5: Code Engine */}
        {activeTab === 'code' && (
          <div className="flex-1 h-[680px]">
            <CodeEngineModal
              graph={graph}
              sourceId={sourceId}
            />
          </div>
        )}

        {/* Module 6: Report Modal */}
        {activeTab === 'report' && (
          <ReportModal
            graph={graph}
            sourceId={sourceId}
            targetId={targetId}
            algorithm={algorithm}
            stepsHistory={stepsHistory}
            currentStepIndex={currentStepIndex}
            onClose={() => setActiveTab('canvas')}
          />
        )}

        {/* Module 7: Knowledge Guide Panel */}
        {activeTab === 'knowledge' && (
          <div className="flex-1 min-h-[680px]">
            <KnowledgeGuidePanel />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white/50 backdrop-blur-md border-t border-slate-200/80 py-3 px-6 text-center text-xs text-slate-500">
        最短路问题 • 基于 React 19 + Tailwind CSS + Gemini AI 构建
      </footer>
    </div>
  );
}
