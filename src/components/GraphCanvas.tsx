import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Flag, 
  MapPin, 
  RotateCcw, 
  Shuffle, 
  Edit3, 
  MousePointer, 
  AlertCircle,
  HelpCircle,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Hand,
  Target,
  Focus
} from 'lucide-react';
import { GraphData, NodeData, EdgeData, StepState } from '../types';

interface GraphCanvasProps {
  graph: GraphData;
  setGraph: React.Dispatch<React.SetStateAction<GraphData>>;
  sourceId: string;
  setSourceId: (id: string) => void;
  targetId: string;
  setTargetId: (id: string) => void;
  currentStepState?: StepState;
  highlightEdges?: string[]; // Shortest path edges or bottleneck edges
  highlightedBottleneckEdgeId?: string;
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  graph,
  setGraph,
  sourceId,
  setSourceId,
  targetId,
  setTargetId,
  currentStepState,
  highlightEdges = [],
  highlightedBottleneckEdgeId
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [edgeStartNodeId, setEdgeStartNodeId] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<'select' | 'pan' | 'add-node' | 'add-edge'>('select');
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  // Zoom & Pan state
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panInit, setPanInit] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Edit weight modal
  const [editingEdge, setEditingEdge] = useState<EdgeData | null>(null);
  const [newWeight, setNewWeight] = useState<string>('');

  // Helper to convert screen mouse coordinates to SVG internal canvas coordinates
  const getSVGCoords = (e: React.MouseEvent | MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const safeZoom = (zoom && !isNaN(zoom) && zoom > 0) ? zoom : 1.0;
    const safePanX = (pan && !isNaN(pan.x)) ? pan.x : 0;
    const safePanY = (pan && !isNaN(pan.y)) ? pan.y : 0;
    const calcX = (rawX - safePanX) / safeZoom;
    const calcY = (rawY - safePanY) / safeZoom;
    return {
      x: isNaN(calcX) ? 0 : calcX,
      y: isNaN(calcY) ? 0 : calcY
    };
  };

  // Keyboard shortcut listener for Esc key to cancel edge drawing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEdgeStartNodeId(null);
        if (toolMode === 'add-edge') {
          setToolMode('select');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toolMode]);

  // Non-passive Wheel listener for Canvas Zooming
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const handleWheelEvent = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;

      const rect = svgEl.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      setZoom(prevZoom => {
        const newZoom = Math.min(Math.max(0.3, prevZoom * zoomFactor), 3.0);
        setPan(prevPan => {
          const newPanX = mouseX - (mouseX - prevPan.x) * (newZoom / prevZoom);
          const newPanY = mouseY - (mouseY - prevPan.y) * (newZoom / prevPan);
          return { x: newPanX, y: newPanY };
        });
        return newZoom;
      });
    };

    svgEl.addEventListener('wheel', handleWheelEvent, { passive: false });
    return () => {
      svgEl.removeEventListener('wheel', handleWheelEvent);
    };
  }, []);

  // Zoom Button Controls
  const handleZoomChange = (factor: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setZoom(prevZoom => {
      const newZoom = Math.min(Math.max(0.3, prevZoom * factor), 3.0);
      setPan(prevPan => {
        const newPanX = centerX - (centerX - prevPan.x) * (newZoom / prevZoom);
        const newPanY = centerY - (centerY - prevPan.y) * (newZoom / prevPan);
        return { x: newPanX, y: newPanY };
      });
      return newZoom;
    });
  };

  // Calculate bounding box and automatically scale and center the graph within SVG canvas
  const handleAutoFitCenter = () => {
    if (!svgRef.current || graph.nodes.length === 0) {
      setZoom(1.0);
      setPan({ x: 0, y: 0 });
      return;
    }

    const rect = svgRef.current.getBoundingClientRect();
    const width = rect.width || 700;
    const height = rect.height || 480;

    // Calculate node bounding box
    const xs = graph.nodes.map(n => n.x);
    const ys = graph.nodes.map(n => n.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const bboxWidth = Math.max(maxX - minX, 100);
    const bboxHeight = Math.max(maxY - minY, 100);

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const padding = 75; // comfortable padding around graph
    const availWidth = Math.max(width - padding * 2, 200);
    const availHeight = Math.max(height - padding * 2, 200);

    const scaleX = availWidth / bboxWidth;
    const scaleY = availHeight / bboxHeight;
    let idealZoom = Math.min(scaleX, scaleY);
    // Limit zoom scale between 0.5 and 1.6
    idealZoom = Math.min(Math.max(idealZoom, 0.5), 1.6);

    const idealPanX = (width / 2) - (centerX * idealZoom);
    const idealPanY = (height / 2) - (centerY * idealZoom);

    setZoom(idealZoom);
    setPan({ x: idealPanX, y: idealPanY });
  };

  const handleResetView = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  // Global Window Drag & Release Listener (fixes mouse sticky drag issue)
  useEffect(() => {
    if (!draggingNodeId && !isPanning) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const rawX = e.clientX - rect.left;
      const rawY = e.clientY - rect.top;
      const safeZoom = (zoom && !isNaN(zoom) && zoom > 0) ? zoom : 1.0;
      const safePanX = (pan && !isNaN(pan.x)) ? pan.x : 0;
      const safePanY = (pan && !isNaN(pan.y)) ? pan.y : 0;
      const calcX = (rawX - safePanX) / safeZoom;
      const calcY = (rawY - safePanY) / safeZoom;
      const coords = {
        x: isNaN(calcX) ? 0 : calcX,
        y: isNaN(calcY) ? 0 : calcY
      };

      setMousePos(coords);

      if (isPanning) {
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        setPan({ x: panInit.x + dx, y: panInit.y + dy });
      } else if (draggingNodeId) {
        setGraph(prev => ({
          ...prev,
          nodes: prev.nodes.map(node =>
            node.id === draggingNodeId ? { ...node, x: coords.x, y: coords.y } : node
          )
        }));
      }
    };

    const handleGlobalMouseUp = () => {
      setDraggingNodeId(null);
      setIsPanning(false);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [draggingNodeId, isPanning, panStart, panInit, zoom, pan]);

  // Handle Dragging & Edge Creation
  const handleMouseDownNode = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (toolMode === 'add-edge') {
      if (!edgeStartNodeId) {
        // Step 1: Select start node
        setEdgeStartNodeId(nodeId);
      } else if (edgeStartNodeId !== nodeId) {
        // Step 2: Select end node and create edge on click
        const defaultWeight = Math.floor(Math.random() * 10) + 1;
        const newEdge: EdgeData = {
          id: `e_${Date.now()}`,
          source: edgeStartNodeId,
          target: nodeId,
          weight: defaultWeight
        };

        setGraph(prev => ({
          ...prev,
          edges: [...prev.edges, newEdge]
        }));

        setEditingEdge(newEdge);
        setNewWeight(defaultWeight.toString());
        setEdgeStartNodeId(null);
      }
    } else if (toolMode === 'pan') {
      // Pan mode overrides node clicking
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      setPanInit({ x: pan.x, y: pan.y });
    } else {
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      setDraggingNodeId(nodeId);
    }
  };

  const handleMouseUpNode = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setDraggingNodeId(null);
    setIsPanning(false);

    if (toolMode === 'add-edge' && edgeStartNodeId && edgeStartNodeId !== nodeId) {
      // Step 2 (drag & drop): Select end node on mouse release and create edge
      const defaultWeight = Math.floor(Math.random() * 10) + 1;
      const newEdge: EdgeData = {
        id: `e_${Date.now()}`,
        source: edgeStartNodeId,
        target: nodeId,
        weight: defaultWeight
      };

      setGraph(prev => ({
        ...prev,
        edges: [...prev.edges, newEdge]
      }));

      setEditingEdge(newEdge);
      setNewWeight(defaultWeight.toString());
      setEdgeStartNodeId(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const coords = getSVGCoords(e);
    setMousePos(coords);

    if (isPanning) {
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      setPan({ x: panInit.x + dx, y: panInit.y + dy });
    } else if (draggingNodeId) {
      setGraph(prev => ({
        ...prev,
        nodes: prev.nodes.map(node =>
          node.id === draggingNodeId ? { ...node, x: coords.x, y: coords.y } : node
        )
      }));
    }
  };

  const handleMouseUp = () => {
    setDraggingNodeId(null);
    setIsPanning(false);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // Middle click or pan mode or select mode background click enables panning
    if (e.button === 1 || toolMode === 'pan' || (toolMode === 'select' && e.target === svgRef.current)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      setPanInit({ x: pan.x, y: pan.y });
    }
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    // Avoid node creation if we just finished panning
    if (isPanning) return;

    if (toolMode === 'add-node' && svgRef.current) {
      const coords = getSVGCoords(e);
      const newNodeId = `N_${Date.now().toString().slice(-4)}`;

      const newNode: NodeData = {
        id: newNodeId,
        label: `节点_${graph.nodes.length + 1}`,
        x: coords.x,
        y: coords.y
      };

      setGraph(prev => ({
        ...prev,
        nodes: [...prev.nodes, newNode]
      }));
      setToolMode('select');
    } else {
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setEdgeStartNodeId(null);
    }
  };

  // Helper to determine if bi-directional edge exists between u and v
  const hasReverseEdge = (source: string, target: string) => {
    return graph.edges.some(e => e.source === target && e.target === source);
  };

  // Delete node or edge
  const handleDeleteSelected = () => {
    if (selectedNodeId) {
      setGraph(prev => ({
        ...prev,
        nodes: prev.nodes.filter(n => n.id !== selectedNodeId),
        edges: prev.edges.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId)
      }));
      if (sourceId === selectedNodeId) setSourceId('');
      if (targetId === selectedNodeId) setTargetId('');
      setSelectedNodeId(null);
    } else if (selectedEdgeId) {
      setGraph(prev => ({
        ...prev,
        edges: prev.edges.filter(e => e.id !== selectedEdgeId)
      }));
      setSelectedEdgeId(null);
    }
  };

  // Save Weight Edit
  const handleSaveWeight = () => {
    if (editingEdge) {
      const weightNum = parseFloat(newWeight) || 1;
      setGraph(prev => ({
        ...prev,
        edges: prev.edges.map(e => e.id === editingEdge.id ? { ...e, weight: weightNum } : e)
      }));
      setEditingEdge(null);
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-md border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm flex flex-col h-full">
      {/* Canvas Toolbar Slices */}
      <div className="bg-white/50 backdrop-blur-sm px-4 py-2 border-b border-slate-200/80 flex items-center justify-between flex-wrap gap-2 text-xs">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => { setToolMode('select'); setEdgeStartNodeId(null); }}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-1 font-semibold transition ${
              toolMode === 'select' 
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' 
                : 'bg-white/80 border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span>选择/移动</span>
          </button>

          <button
            onClick={() => { setToolMode('pan'); setSelectedNodeId(null); }}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-1 font-semibold transition ${
              toolMode === 'pan' 
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' 
                : 'bg-white/80 border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>平移拖拽</span>
          </button>

          <button
            onClick={() => { setToolMode('add-node'); setSelectedNodeId(null); }}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-1 font-semibold transition ${
              toolMode === 'add-node' 
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' 
                : 'bg-white/80 border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加节点</span>
          </button>

          <button
            onClick={() => { setToolMode('add-edge'); setSelectedNodeId(null); }}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-1 font-semibold transition ${
              toolMode === 'add-edge' 
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' 
                : 'bg-white/80 border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>连线建边</span>
          </button>

          {(selectedNodeId || selectedEdgeId) && (
            <button
              onClick={handleDeleteSelected}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg flex items-center space-x-1 font-bold transition shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>删除选中项</span>
            </button>
          )}
        </div>

        {/* Source / Target Setting for Selected Node & Layout Controls */}
        <div className="flex items-center space-x-2">
          {selectedNodeId && (
            <div className="flex items-center space-x-1 bg-white/90 px-2 py-1 rounded-lg border border-slate-200/80 shadow-2xs">
              <span className="text-slate-600 font-medium">选中: {graph.nodes.find(n => n.id === selectedNodeId)?.label}</span>
              <button
                onClick={() => setSourceId(selectedNodeId)}
                className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                  sourceId === selectedNodeId ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                设为源点 S
              </button>
              <button
                onClick={() => setTargetId(selectedNodeId)}
                className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                  targetId === selectedNodeId ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                }`}
              >
                设为终点 T
              </button>
            </div>
          )}

          <button
            onClick={handleAutoFitCenter}
            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200/80 flex items-center space-x-1 font-bold transition shadow-2xs"
            title="计算节点坐标包围盒并自动缩放平移至画板中央"
          >
            <Target className="w-3.5 h-3.5 text-indigo-600" />
            <span>一键居中</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas Area */}
      <div 
        className={`relative flex-1 bg-slate-950/80 min-h-[460px] overflow-hidden select-none ${
          isPanning ? 'cursor-grabbing' : (toolMode === 'pan' ? 'cursor-grab' : 'cursor-crosshair')
        }`}
      >
        {/* Helper Guide Banner for Add Edge Tool */}
        {toolMode === 'add-edge' && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-amber-500/95 text-slate-950 font-bold px-4 py-2 rounded-full text-xs shadow-xl flex items-center space-x-2 z-20 animate-bounce">
            <AlertCircle className="w-4 h-4 text-slate-900 shrink-0" />
            {edgeStartNodeId ? (
              <span>
                【第 2 步】已选择起点: [<strong>{graph.nodes.find(n => n.id === edgeStartNodeId)?.label}</strong>]，请点击【目标节点】完成连线（按 Esc 键撤销）
              </span>
            ) : (
              <span>
                【第 1 步】连线建边模式: 请点击图上的【起点节点】（提示：建边后可随时修改权重）
              </span>
            )}
            <button
              onClick={() => { setToolMode('select'); setEdgeStartNodeId(null); }}
              className="ml-2 px-2.5 py-0.5 bg-slate-900 text-white hover:bg-slate-800 rounded-full text-[10px] font-bold"
            >
              退出连线
            </button>
          </div>
        )}

        <svg
          ref={svgRef}
          className="w-full h-full"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleCanvasClick}
          onDoubleClick={(e) => {
            if (e.target === svgRef.current) {
              handleAutoFitCenter();
            }
          }}
        >
          {/* Grid Background Pattern */}
          <defs>
            <pattern id="canvas-grid" width={40 * (zoom || 1)} height={40 * (zoom || 1)} patternUnits="userSpaceOnUse" x={pan?.x || 0} y={pan?.y || 0}>
              <path d={`M ${40 * (zoom || 1)} 0 L 0 0 0 ${40 * (zoom || 1)}`} fill="none" stroke="#334155" strokeWidth="0.5" strokeOpacity="0.4" />
            </pattern>

            {/* Arrow Head Marker Definitions */}
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
            </marker>

            <marker
              id="arrow-relaxed"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#6366f1" />
            </marker>

            <marker
              id="arrow-path"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#f43f5e" />
            </marker>

            <marker
              id="arrow-bottleneck"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
            </marker>
          </defs>

          {/* Grid Fill Rect */}
          <rect width="100%" height="100%" fill="url(#canvas-grid)" />

          {/* Transformed Group for Zooming & Panning */}
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>

            {/* Rubber-band Live Edge Line Preview when drawing edge */}
            {edgeStartNodeId && mousePos && (() => {
              const startNode = graph.nodes.find(n => n.id === edgeStartNodeId);
              if (!startNode) return null;
              return (
                <g className="pointer-events-none">
                  <line
                    x1={startNode.x}
                    y1={startNode.y}
                    x2={mousePos.x}
                    y2={mousePos.y}
                    stroke="#f59e0b"
                    strokeWidth="3"
                    strokeDasharray="6,4"
                    className="animate-pulse"
                  />
                  <circle cx={mousePos.x} cy={mousePos.y} r="6" fill="#f59e0b" className="animate-ping" />
                </g>
              );
            })()}

            {/* Render Edges */}
            {graph.edges.map(edge => {
              const sNode = graph.nodes.find(n => n.id === edge.source);
              const tNode = graph.nodes.find(n => n.id === edge.target);
              if (!sNode || !tNode) return null;

              const isBiDirectional = graph.isDirected && hasReverseEdge(edge.source, edge.target);
              const isRelaxed = currentStepState?.relaxedEdges?.includes(edge.id);
              const isPathEdge = highlightEdges.includes(edge.id);
              const isBottleneck = highlightedBottleneckEdgeId === edge.id;
              const isSelected = selectedEdgeId === edge.id;

              // Compute edge path coordinates (with curve offset if bi-directional)
              let pathD = '';
              let midX = (sNode.x + tNode.x) / 2;
              let midY = (sNode.y + tNode.y) / 2;

              if (isBiDirectional) {
                const dx = tNode.x - sNode.x;
                const dy = tNode.y - sNode.y;
                const len = Math.sqrt(dx * dx + dy * dy) || 1;
                const offsetX = (-dy / len) * 25;
                const offsetY = (dx / len) * 25;

                midX += offsetX;
                midY += offsetY;
                pathD = `M ${sNode.x} ${sNode.y} Q ${midX} ${midY} ${tNode.x} ${tNode.y}`;
              } else {
                pathD = `M ${sNode.x} ${sNode.y} L ${tNode.x} ${tNode.y}`;
              }

              // Determine stroke style
              let strokeColor = '#475569'; // Default Slate-600
              let strokeWidth = 2;
              let markerId = graph.isDirected ? 'url(#arrow)' : undefined;

              if (isBottleneck) {
                strokeColor = '#ef4444'; // Red
                strokeWidth = 4;
                markerId = 'url(#arrow-bottleneck)';
              } else if (isPathEdge) {
                strokeColor = '#f43f5e'; // Rose-500
                strokeWidth = 4;
                markerId = 'url(#arrow-path)';
              } else if (isRelaxed) {
                strokeColor = '#6366f1'; // Indigo-500
                strokeWidth = 3;
                markerId = 'url(#arrow-relaxed)';
              } else if (isSelected) {
                strokeColor = '#38bdf8'; // Sky-400
                strokeWidth = 3;
              }

              return (
                <g key={edge.id} className="cursor-pointer group" onClick={(e) => { e.stopPropagation(); setSelectedEdgeId(edge.id); setSelectedNodeId(null); }}>
                  {/* Edge Path */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={isBottleneck ? '6,3' : undefined}
                    markerEnd={markerId}
                    className="transition-all duration-300"
                  />

                  {/* Weight Badge Background & Text */}
                  <g transform={`translate(${midX}, ${midY})`} onClick={(e) => { e.stopPropagation(); setEditingEdge(edge); setNewWeight(edge.weight.toString()); }}>
                    <rect
                      x="-18"
                      y="-11"
                      width="36"
                      height="22"
                      rx="6"
                      fill={edge.weight < 0 ? '#991b1b' : (isPathEdge ? '#881337' : '#0f172a')}
                      stroke={edge.weight < 0 ? '#f87171' : (isPathEdge ? '#f43f5e' : '#334155')}
                      strokeWidth="1.5"
                      className="group-hover:stroke-indigo-400 transition"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill={edge.weight < 0 ? '#fecaca' : '#f1f5f9'}
                      fontSize="11"
                      fontWeight="bold"
                    >
                      {edge.customLabel || edge.weight}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Render Nodes */}
            {graph.nodes.map(node => {
              const isSource = node.id === sourceId;
              const isTarget = node.id === targetId;
              const isSelected = node.id === selectedNodeId;
              const isEdgeStart = node.id === edgeStartNodeId;
              const isVisited = currentStepState?.visited?.includes(node.id);
              const isCurrentNode = currentStepState?.currNodeId === node.id;
              const isNegativeCycleNode = currentStepState?.negativeCycleNodes?.includes(node.id);

              const distVal = currentStepState?.dist[node.id];
              const distStr = distVal === undefined ? '' : (distVal === Infinity ? '∞' : distVal.toString());

              // Node Circle Color
              let fillColor = '#1e293b'; // Slate-800
              let strokeColor = '#64748b'; // Slate-500
              let strokeWidth = 2;

              if (isNegativeCycleNode) {
                fillColor = '#7f1d1d';
                strokeColor = '#ef4444';
                strokeWidth = 4;
              } else if (isCurrentNode) {
                fillColor = '#78350f'; // Amber
                strokeColor = '#f59e0b';
                strokeWidth = 4;
              } else if (isSource) {
                fillColor = '#064e3b'; // Emerald
                strokeColor = '#10b981';
                strokeWidth = 3;
              } else if (isTarget) {
                fillColor = '#881337'; // Rose
                strokeColor = '#f43f5e';
                strokeWidth = 3;
              } else if (isVisited) {
                fillColor = '#312e81'; // Indigo
                strokeColor = '#818cf8';
                strokeWidth = 2.5;
              } else if (isSelected || isEdgeStart) {
                strokeColor = '#38bdf8'; // Sky-400
                strokeWidth = 3.5;
              }

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseDown={(e) => handleMouseDownNode(e, node.id)}
                  onMouseUp={(e) => handleMouseUpNode(e, node.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="cursor-grab active:cursor-grabbing group"
                >
                  {/* Active Glow Ring */}
                  {(isCurrentNode || isSource || isTarget) && (
                    <circle
                      r="26"
                      fill="none"
                      stroke={isCurrentNode ? '#f59e0b' : (isSource ? '#10b981' : '#f43f5e')}
                      strokeWidth="1.5"
                      className="animate-ping opacity-60"
                    />
                  )}

                  {/* Main Node Circle */}
                  <circle
                    r="18"
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    className="transition-all duration-200 group-hover:scale-110 shadow-lg"
                  />

                  {/* Node Label inside Circle */}
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontWeight="bold"
                    className="pointer-events-none select-none"
                  >
                    {node.label}
                  </text>

                  {/* Distance Badge floating below node */}
                  {distStr !== '' && (
                    <g transform="translate(0, 32)">
                      <rect
                        x="-24"
                        y="-9"
                        width="48"
                        height="18"
                        rx="4"
                        fill="#090d16"
                        stroke="#475569"
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fill="#38bdf8"
                        fontSize="10"
                        fontWeight="bold"
                      >
                        d={distStr}
                      </text>
                    </g>
                  )}

                  {/* Flag Tag for Source / Target */}
                  {isSource && (
                    <g transform="translate(-12, -32)">
                      <rect width="24" height="14" rx="3" fill="#10b981" />
                      <text x="12" y="10" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">S 源</text>
                    </g>
                  )}

                  {isTarget && (
                    <g transform="translate(-12, -32)">
                      <rect width="24" height="14" rx="3" fill="#f43f5e" />
                      <text x="12" y="10" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">T 终</text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating Canvas Legend & Gesture Hint */}
        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl p-2 text-[11px] text-slate-700 flex flex-col sm:flex-row items-start sm:items-center gap-2 shadow-md z-20">
          <div className="flex items-center space-x-2.5">
            <div className="flex items-center space-x-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
              <span>源点 S</span>
            </div>
            <div className="flex items-center space-x-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block"></span>
              <span>终点 T</span>
            </div>
            <div className="flex items-center space-x-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
              <span>松弛点</span>
            </div>
            <div className="flex items-center space-x-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
              <span>确定点</span>
            </div>
          </div>
          <div className="hidden md:block w-[1px] h-3 bg-slate-200" />
          <div className="text-[10px] text-slate-500 font-medium hidden md:block">
            💡 提示：滚轮可连续缩放 | 拖拽背景平移 | 点击/双击空白一键居中
          </div>
        </div>

        {/* Floating Zoom & Pan Controls Pill */}
        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 flex items-center space-x-1.5 shadow-md z-20">
          <button
            onClick={() => handleZoomChange(1.2)}
            className="p-1.5 hover:bg-indigo-50 rounded-lg text-slate-700 hover:text-indigo-600 transition"
            title="放大视角 (+20%)"
          >
            <ZoomIn className="w-4 h-4 text-indigo-600" />
          </button>

          <span className="font-mono font-bold text-[11px] px-1 text-slate-800 min-w-[42px] text-center">
            {Math.round(zoom * 100)}%
          </span>

          <button
            onClick={() => handleZoomChange(1 / 1.2)}
            className="p-1.5 hover:bg-indigo-50 rounded-lg text-slate-700 hover:text-indigo-600 transition"
            title="缩小视角 (-20%)"
          >
            <ZoomOut className="w-4 h-4 text-indigo-600" />
          </button>

          <div className="w-[1px] h-3.5 bg-slate-200 my-auto mx-0.5" />

          <button
            onClick={handleAutoFitCenter}
            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition font-bold text-[11px] flex items-center space-x-1 shadow-xs"
            title="计算节点包围盒并平移缩放至画板中央"
          >
            <Target className="w-3.5 h-3.5" />
            <span>一键居中</span>
          </button>

          <button
            onClick={handleResetView}
            className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-indigo-600 rounded-lg transition flex items-center space-x-1"
            title="恢复 100% 坐标视角"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Edit Weight Modal */}
      {editingEdge && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-5 max-w-sm w-full shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 mb-2">修改边权重 / 成本 (Edge Weight)</h3>
            <p className="text-xs text-slate-500 mb-4">
              当前边: [{graph.nodes.find(n => n.id === editingEdge.source)?.label}] ➔ [{graph.nodes.find(n => n.id === editingEdge.target)?.label}]
            </p>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">数值 (支持负权，如 -5):</label>
              <input
                type="number"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                placeholder="例如: 12"
              />
            </div>

            <div className="flex items-center justify-end space-x-2">
              <button
                onClick={() => setEditingEdge(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-lg transition font-medium"
              >
                取消
              </button>
              <button
                onClick={handleSaveWeight}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-lg font-bold transition shadow-xs"
              >
                更新权重
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

