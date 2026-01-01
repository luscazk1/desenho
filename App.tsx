
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { InfiniteCanvas, InfiniteCanvasHandle } from './components/InfiniteCanvas';
import { Toolbar } from './components/Toolbar';
import { CursorLayer } from './components/CursorLayer';
import { LayerPanel } from './components/LayerPanel';
import { ArtistRanking } from './components/ArtistRanking';
import { DrawingSettings, User, Stroke, Point, Tool, Layer } from './types';

const App: React.FC = () => {
  const [userName, setUserName] = useState<string | null>(localStorage.getItem('canvas_nickname'));
  const [isNameConfirmed, setIsNameConfirmed] = useState<boolean>(!!localStorage.getItem('canvas_nickname'));
  const [tempName, setTempName] = useState('');
  const [isServerOffline, setIsServerOffline] = useState(false);

  const [currentUser, setCurrentUser] = useState<User>({
    id: Math.random().toString(36).substr(2, 9),
    name: userName || 'Anônimo',
    cursor: { x: 0, y: 0 },
    color: '#' + Math.floor(Math.random()*16777215).toString(16)
  });

  const [settings, setSettings] = useState<DrawingSettings>({
    color: '#3b82f6',
    size: 5,
    opacity: 1,
    tool: 'brush'
  });

  const [otherUsers, setOtherUsers] = useState<Record<string, User>>({});
  const [activeStrokes, setActiveStrokes] = useState<Record<string, Stroke>>({});
  const [onlineCount, setOnlineCount] = useState(1);
  const [history, setHistory] = useState<Stroke[]>([]);
  const [viewState, setViewState] = useState({ offset: { x: 0, y: 0 }, scale: 1 });
  
  const [layers, setLayers] = useState<Layer[]>([
    { id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>('default');
  
  const [isBotActive, setIsBotActive] = useState(false);
  const botRef = useRef({
    id: 'bot-' + Math.random().toString(36).substr(2, 5),
    pos: { x: 100, y: 100 },
    target: { x: 200, y: 200 },
    isDrawing: false,
    angle: 0,
    color: '#ff00ff'
  });

  const socketRef = useRef<any>(null);
  const canvasRef = useRef<InfiniteCanvasHandle>(null);

  const handleConfirmName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = tempName.trim();
    if (trimmed.length >= 2) {
      localStorage.setItem('canvas_nickname', trimmed);
      setUserName(trimmed);
      setCurrentUser(prev => ({ ...prev, name: trimmed }));
      setIsNameConfirmed(true);
    }
  };

  useEffect(() => {
    if (!isNameConfirmed) return;

    // Detectar URL correta
    const socketUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:3000' 
      : window.location.origin;

    // @ts-ignore
    if (typeof window.io === 'undefined') {
      console.error("Socket.IO não carregado. Verifique sua conexão ou hospedagem.");
      setIsServerOffline(true);
      return;
    }

    try {
      // @ts-ignore
      const socket = window.io(socketUrl, {
        reconnectionAttempts: 5,
        timeout: 10000,
      });
      socketRef.current = socket;

      socket.on('connect_error', () => {
        setIsServerOffline(true);
      });

      socket.on('connect', () => {
        setIsServerOffline(false);
        socket.emit('join', currentUser);
      });

      socket.on('init', (data: { history: Stroke[], layers: Layer[] }) => {
        setHistory(data.history || []);
        if (data.layers && data.layers.length > 0) {
          setLayers(data.layers);
          setActiveLayerId(data.layers[data.layers.length - 1].id);
        }
      });

      socket.on('user-joined', (user: User) => {
        setOtherUsers(prev => ({ ...prev, [user.id]: user }));
        setOnlineCount(prev => prev + 1);
      });

      socket.on('user-left', (userId: string) => {
        setOtherUsers(prev => {
          const next = { ...prev };
          delete next[userId];
          return next;
        });
        setActiveStrokes(prev => {
          const next = { ...prev };
          delete next[userId];
          return next;
        });
        setOnlineCount(prev => Math.max(1, prev - 1));
      });

      socket.on('stroke-start', (stroke: Stroke) => {
        setActiveStrokes(prev => ({ ...prev, [stroke.userId]: stroke }));
      });

      socket.on('stroke-point', (data: { userId: string, point: Point }) => {
        setActiveStrokes(prev => {
          const stroke = prev[data.userId];
          if (!stroke) return prev;
          return { ...prev, [data.userId]: { ...stroke, points: [...stroke.points, data.point] } };
        });
      });

      socket.on('stroke-end', (userId: string) => {
        setActiveStrokes(prev => {
          const stroke = prev[userId];
          if (stroke) setHistory(h => [...h, stroke]);
          const next = { ...prev };
          delete next[userId];
          return next;
        });
      });

      socket.on('stroke', (stroke: Stroke) => setHistory(prev => [...prev, stroke]));
      
      socket.on('cursor-update', (data: any) => {
        setOtherUsers(prev => ({
          ...prev,
          [data.id]: { ...prev[data.id], ...data }
        }));
      });

      socket.on('clear-canvas', () => {
        setHistory([]);
        setLayers([{ id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }]);
        setActiveLayerId('default');
        setActiveStrokes({});
      });

      socket.on('layers-update', (updatedLayers: Layer[]) => {
        setLayers(updatedLayers);
      });

      socket.on('undo', (strokeId: string) => {
        setHistory(prev => prev.filter(s => s.id !== strokeId));
      });

    } catch (e) {
      setIsServerOffline(true);
    }

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [isNameConfirmed, currentUser]);

  const handleDrawStart = (stroke: Stroke) => socketRef.current?.emit('stroke-start', { ...stroke, layerId: activeLayerId });
  const handleDrawPoint = (point: Point) => socketRef.current?.emit('stroke-point', { userId: currentUser.id, point });
  const handleDrawEnd = (stroke: Stroke) => {
    const s = { ...stroke, layerId: activeLayerId };
    setHistory(p => [...p, s]);
    socketRef.current?.emit('stroke', s);
    socketRef.current?.emit('stroke-end', currentUser.id);
  };

  const handleCursorMove = (pos: Point, isDrawing: boolean) => {
    socketRef.current?.emit('cursor-move', { 
      id: currentUser.id, name: currentUser.name, color: currentUser.color,
      cursor: pos, isDrawing, settings: { size: settings.size, color: settings.color, tool: settings.tool }
    });
  };

  return (
    <div className="relative w-full h-full bg-slate-900 overflow-hidden font-sans">
      {isNameConfirmed ? (
        <>
          <InfiniteCanvas 
            ref={canvasRef}
            history={history} 
            activeStrokes={activeStrokes}
            layers={layers}
            settings={settings}
            userId={currentUser.id}
            activeLayerId={activeLayerId}
            onDrawStart={handleDrawStart}
            onDrawPoint={handleDrawPoint}
            onDrawEnd={handleDrawEnd}
            onCursorMove={handleCursorMove}
            onViewStateChange={setViewState}
          />
          <CursorLayer users={Object.values(otherUsers)} offset={viewState.offset} scale={viewState.scale} />
          <Toolbar 
            settings={settings} onSettingsChange={setSettings} 
            onClear={() => socketRef.current?.emit('clear-canvas')}
            onUndo={() => {}} // Implementação de undo via socket
            currentZoom={viewState.scale}
            onZoomToFit={() => canvasRef.current?.zoomToFit()}
            onZoomIn={() => canvasRef.current?.zoomIn()}
            onZoomOut={() => canvasRef.current?.zoomOut()}
            isBotActive={isBotActive} onToggleBot={() => setIsBotActive(!isBotActive)}
          />
          <LayerPanel layers={layers} activeLayerId={activeLayerId} onLayersChange={l => socketRef.current?.emit('layers-update', l)} onSelectLayer={setActiveLayerId} />
          <ArtistRanking history={history} otherUsers={otherUsers} currentUser={currentUser} />

          {isServerOffline && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 px-4 py-2 bg-red-500/90 text-white text-xs font-bold rounded-full shadow-lg z-[100] flex items-center gap-2">
              <span className="w-2 h-2 bg-white rounded-full animate-ping"></span>
              Servidor Offline - Modo Offline Ativo
            </div>
          )}
        </>
      ) : (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950">
          <div className="w-full max-w-md p-8 bg-slate-800 border border-slate-700 rounded-3xl shadow-2xl">
            <h1 className="text-2xl font-bold text-center mb-6 text-white">Global Canvas Clone</h1>
            <form onSubmit={handleConfirmName} className="space-y-4">
              <input 
                type="text" placeholder="Seu Apelido" value={tempName} onChange={e => setTempName(e.target.value)}
                className="w-full px-5 py-4 bg-slate-900 border border-slate-700 rounded-2xl text-white outline-none focus:border-blue-500 transition-all"
              />
              <button type="submit" className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-500 transition-all">Entrar</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
