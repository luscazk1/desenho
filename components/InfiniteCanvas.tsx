
import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { Stroke, DrawingSettings, Point, CanvasState, Layer } from '../types';

interface InfiniteCanvasProps {
  history: Stroke[];
  activeStrokes: Record<string, Stroke>;
  layers: Layer[];
  settings: DrawingSettings;
  userId: string;
  activeLayerId: string;
  onDrawStart: (stroke: Stroke) => void;
  onDrawPoint: (point: Point) => void;
  onDrawEnd: (stroke: Stroke) => void;
  onCursorMove: (pos: Point, isDrawing: boolean) => void;
  onViewStateChange: (state: CanvasState) => void;
}

export interface InfiniteCanvasHandle {
  zoomToFit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export const InfiniteCanvas = forwardRef<InfiniteCanvasHandle, InfiniteCanvasProps>(({ 
  history, 
  activeStrokes,
  layers,
  settings, 
  userId, 
  activeLayerId,
  onDrawStart,
  onDrawPoint,
  onDrawEnd,
  onCursorMove,
  onViewStateChange
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [viewState, setViewState] = useState<CanvasState>({
    offset: { x: 0, y: 0 },
    scale: 1
  });

  const [mousePos, setMousePos] = useState<Point | null>(null);
  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const currentStrokeRef = useRef<Point[]>([]);
  const lastMousePosRef = useRef<Point>({ x: 0, y: 0 });

  const performZoom = useCallback((factor: number, centerX: number, centerY: number) => {
    setViewState(prev => {
      const newScale = Math.min(Math.max(prev.scale * factor, 0.05), 40);
      if (newScale === prev.scale) return prev;
      const worldX = (centerX - prev.offset.x) / prev.scale;
      const worldY = (centerY - prev.offset.y) / prev.scale;
      const newState = {
        scale: newScale,
        offset: {
          x: centerX - worldX * newScale,
          y: centerY - worldY * newScale
        }
      };
      onViewStateChange(newState);
      return newState;
    });
  }, [onViewStateChange]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => performZoom(1.2, window.innerWidth / 2, window.innerHeight / 2),
    zoomOut: () => performZoom(1 / 1.2, window.innerWidth / 2, window.innerHeight / 2),
    zoomToFit: () => {
      if (history.length === 0) {
        const reset = { offset: { x: 0, y: 0 }, scale: 1 };
        setViewState(reset);
        onViewStateChange(reset);
        return;
      }
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      history.forEach(stroke => {
        stroke.points.forEach(p => {
          if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
        });
      });
      const padding = 60;
      const contentWidth = maxX - minX || 1;
      const contentHeight = maxY - minY || 1;
      const scaleX = (window.innerWidth - padding * 2) / contentWidth;
      const scaleY = (window.innerHeight - padding * 2) / contentHeight;
      const newScale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.1), 5);
      const newState = {
        offset: {
          x: (window.innerWidth / 2) - ((minX + maxX) / 2 * newScale),
          y: (window.innerHeight / 2) - ((minY + maxY) / 2 * newScale)
        },
        scale: newScale
      };
      setViewState(newState);
      onViewStateChange(newState);
    }
  }));

  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: any) => {
    if (!stroke.points || stroke.points.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = stroke.opacity || 1;
    ctx.lineWidth = stroke.size;
    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
    }
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length - 1; i++) {
      const xc = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
      const yc = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
      ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, xc, yc);
    }
    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  };

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(viewState.offset.x, viewState.offset.y);
    ctx.scale(viewState.scale, viewState.scale);
    layers.forEach(layer => {
      if (!layer.visible) return;
      ctx.globalAlpha = layer.opacity;
      
      // Desenhar histórico desta camada
      // Fix: Added explicit type (s: Stroke) to prevent TypeScript from inferring 'unknown'
      history.filter((s: Stroke) => s.layerId === layer.id || (!s.layerId && layer.id === 'default')).forEach(stroke => {
        drawStroke(ctx, stroke);
      });

      // Desenhar traços ativos (outros usuários) desta camada
      // Fix: Added explicit type (s: Stroke) to prevent TypeScript from inferring 'unknown'
      Object.values(activeStrokes).filter((s: Stroke) => s.layerId === layer.id || (!s.layerId && layer.id === 'default')).forEach(stroke => {
        drawStroke(ctx, stroke);
      });

      // Desenhar meu traço atual
      if (isDrawingRef.current && layer.id === activeLayerId && currentStrokeRef.current.length > 1) {
        drawStroke(ctx, {
          points: currentStrokeRef.current,
          color: settings.color,
          size: settings.size,
          opacity: settings.opacity,
          tool: settings.tool
        });
      }
    });
    ctx.restore();
  }, [history, activeStrokes, viewState, settings, layers, activeLayerId]);

  useEffect(() => { render(); }, [render]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheelRaw = (e: WheelEvent) => {
      e.preventDefault();
      if (!e.shiftKey && e.deltaY !== 0) {
        performZoom(Math.pow(1.001, -e.deltaY), e.clientX, e.clientY);
      } else {
        const next = { ...viewState, offset: { x: viewState.offset.x - e.deltaX, y: viewState.offset.y - e.deltaY }};
        setViewState(next);
        onViewStateChange(next);
      }
    };
    canvas.addEventListener('wheel', handleWheelRaw, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheelRaw);
  }, [performZoom, viewState, onViewStateChange]);

  const screenToWorld = (clientX: number, clientY: number): Point => ({
    x: (clientX - viewState.offset.x) / viewState.scale,
    y: (clientY - viewState.offset.y) / viewState.scale
  });

  const startInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    lastMousePosRef.current = { x: clientX, y: clientY };
    setMousePos({ x: clientX, y: clientY });
    if (settings.tool === 'hand' || (e.nativeEvent instanceof MouseEvent && (e.nativeEvent.button === 1 || e.nativeEvent.button === 2))) {
      isPanningRef.current = true;
      return;
    }
    const currentLayer = layers.find(l => l.id === activeLayerId);
    if (currentLayer?.locked) return;
    if ('touches' in e && e.touches.length > 1) { isPanningRef.current = true; return; }
    isDrawingRef.current = true;
    const worldPos = screenToWorld(clientX, clientY);
    currentStrokeRef.current = [worldPos];
    onDrawStart({
      id: Math.random().toString(36).substr(2, 9),
      userId,
      points: [worldPos],
      color: settings.color,
      size: settings.size,
      opacity: settings.opacity,
      tool: settings.tool === 'eraser' ? 'eraser' : 'brush',
      layerId: activeLayerId
    });
    render();
  };

  const moveInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setMousePos({ x: clientX, y: clientY });
    const worldPos = screenToWorld(clientX, clientY);
    onCursorMove(worldPos, isDrawingRef.current);
    if (isPanningRef.current) {
      const dx = clientX - lastMousePosRef.current.x;
      const dy = clientY - lastMousePosRef.current.y;
      const next = { ...viewState, offset: { x: viewState.offset.x + dx, y: viewState.offset.y + dy }};
      setViewState(next);
      onViewStateChange(next);
      lastMousePosRef.current = { x: clientX, y: clientY };
      return;
    }
    if (!isDrawingRef.current) return;
    currentStrokeRef.current.push(worldPos);
    onDrawPoint(worldPos);
    render();
  };

  const endInteraction = () => {
    if (isDrawingRef.current && currentStrokeRef.current.length > 1) {
      onDrawEnd({
        id: Math.random().toString(36).substr(2, 9),
        userId,
        points: [...currentStrokeRef.current],
        color: settings.color,
        size: settings.size,
        opacity: settings.opacity,
        tool: settings.tool === 'eraser' ? 'eraser' : 'brush',
        layerId: activeLayerId
      });
    }
    isDrawingRef.current = false;
    isPanningRef.current = false;
    currentStrokeRef.current = [];
    render();
  };

  const cursorSize = settings.size * viewState.scale;
  const showCursor = mousePos && settings.tool !== 'hand';

  return (
    <div className="absolute inset-0 overflow-hidden cursor-none">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 block touch-none ${settings.tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onMouseDown={startInteraction}
        onMouseMove={moveInteraction}
        onMouseUp={endInteraction}
        onMouseLeave={() => { setMousePos(null); endInteraction(); }}
        onTouchStart={startInteraction}
        onTouchMove={moveInteraction}
        onTouchEnd={endInteraction}
        onContextMenu={(e) => e.preventDefault()}
      />
      {showCursor && (
        <div className="pointer-events-none absolute rounded-full border border-white/50 shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
          style={{
            left: mousePos.x, top: mousePos.y,
            width: cursorSize, height: cursorSize,
            transform: 'translate(-50%, -50%)',
            backgroundColor: settings.tool === 'eraser' ? 'rgba(255,255,255,0.2)' : settings.color,
            opacity: settings.opacity * 0.5, mixBlendMode: 'difference'
          }}
        />
      )}
    </div>
  );
});
