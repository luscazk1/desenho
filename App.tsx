
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { InfiniteCanvas, InfiniteCanvasHandle } from './components/InfiniteCanvas';
import { Toolbar } from './components/Toolbar';
import { LayerPanel } from './components/LayerPanel';
import { ArtistRanking } from './components/ArtistRanking';
import { CursorLayer } from './components/CursorLayer';
import { DrawingSettings, User, Stroke, Layer, Point } from './types';
import { io, Socket } from "https://cdn.socket.io/4.7.2/socket.io.esm.min.js";

const App: React.FC = () => {
  const [userName, setUserName] = useState<string | null>(localStorage.getItem('canvas_nickname'));
  const [isNameConfirmed, setIsNameConfirmed] = useState<boolean>(!!localStorage.getItem('canvas_nickname'));
  const [tempName, setTempName] = useState('');
  const [statusMsg, setStatusMsg] = useState('Conectando...');

  const [currentUser, setCurrentUser] = useState<User>({
    id: Math.random().toString(36).substr(2, 9),
    name: userName || 'Anônimo',
    cursor: { x: 0, y: 0 },
    color: '#' + Math.floor(Math.random()*16777215).toString(16)
  });

  const [settings, setSettings] = useState<DrawingSettings>({
    color: currentUser.color,
    size: 5,
    opacity: 1,
    tool: 'brush'
  });

  const [history, setHistory] = useState<Stroke[]>([]);
  const [activeStrokes, setActiveStrokes] = useState<Record<string, Stroke>>({});
  const [otherUsers, setOtherUsers] = useState<Record<string, User>>({});
  const [layers, setLayers] = useState<Layer[]>([
    { id: 'default', name: 'Camada 1', visible: true, locked: false, opacity: 1 }
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>('default');
  const [viewState, setViewState] = useState({ offset: { x: 0, y: 0 }, scale: 1 });
  
  const socketRef = useRef<Socket | null>(null);
  const canvasRef = useRef<InfiniteCanvasHandle>(null);

  useEffect(() => {
    if (!isNameConfirmed) return;

    // No Render, a URL é a mesma do site
    const socket = io();
    socketRef.current = socket;

    socket.on('connect', () => {
      setStatusMsg('Online');
      socket.emit('join', {
        id: currentUser.id,
        name: currentUser.name,
        color: currentUser.color,
        cursor: currentUser.cursor
      });
    });

    socket.on('init', (data: { history: Stroke[], layers: Layer[] }) => {
      setHistory(data.history);
      setLayers(data.layers);
    });

    socket.on('stroke', (stroke: Stroke) => {
      setHistory(prev => [...prev, stroke]);
    });

    socket.on('stroke-start', (stroke: Stroke) => {
      setActiveStrokes(prev => ({ ...prev, [stroke.userId]: stroke }));
    });

    socket.on('stroke-point', (data: { userId: string, point: Point }) => {
      setActiveStrokes(prev => {
        const stroke = prev[data.userId];
        if (!stroke) return prev;
        return {
          ...prev,
          [data.userId]: { ...stroke, points: [...stroke.points, data.point] }
        };
      });
    });

    socket.on('stroke-end', (userId: string) => {
      setActiveStrokes(prev => {
        const newStrokes = { ...prev };
        delete newStrokes[userId];
        return newStrokes;
      });
    });

    socket.on('cursor-update', (user: User) => {
      if (user.id === currentUser.id) return;
      setOtherUsers(prev => ({ ...prev, [user.id]: user }));
    });

    socket.on('user-left', (socketId: string) => {
      setOtherUsers(prev => {
        const newUsers = { ...prev };
        const userId = Object.keys(newUsers).find(id => id === socketId);
        if (userId) delete newUsers[userId];
        return newUsers;
      });
    });

    socket.on('clear-canvas', () => {
      setHistory([]);
    });

    socket.on('disconnect', () => setStatusMsg('Desconectado'));

    return () => {
      socket.disconnect();
    };
  }, [isNameConfirmed, currentUser.id, currentUser.name, currentUser.color]);

  const handleDrawStart = (stroke: Stroke) => {
    socketRef.current?.emit('stroke-start', stroke);
  };

  const handleDrawPoint = (point: Point) => {
    socketRef.current?.emit('stroke-point', { userId: currentUser.id, point });
  };

  const handleDrawEnd = (stroke: Stroke) => {
    setHistory(prev => [...prev, stroke]);
    socketRef.current?.emit('stroke', stroke);
    socketRef.current?.emit('stroke-end', currentUser.id);
  };

  const handleCursorMove = (pos: Point, isDrawing: boolean) => {
    socketRef.current?.emit('cursor-move', {
      ...currentUser,
      cursor: pos,
      isDrawing,
      currentSettings: { size: settings.size, color: settings.color, tool: settings.tool }
    });
  };

  const handleClear = () => {
    if (confirm('Limpar o canvas global para todos?')) {
      socketRef.current?.emit('clear-canvas');
    }
  };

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
            onClear={handleClear}
            onUndo={() => {}}
            currentZoom={viewState.scale}
            onZoomToFit={() => canvasRef.current?.zoomToFit()}
            onZoomIn={() => canvasRef.current?.zoomIn()}
            onZoomOut={() => canvasRef.current?.zoomOut()}
            isBotActive={false} onToggleBot={() => {}}
          />
          <LayerPanel layers={layers} activeLayerId={activeLayerId} onLayersChange={setLayers} onSelectLayer={setActiveLayerId} />
          <ArtistRanking history={history} otherUsers={otherUsers} currentUser={currentUser} />
          
          <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
            <div className={`px-3 py-1 bg-slate-800/80 backdrop-blur rounded-lg border border-slate-700 text-[10px] font-bold flex items-center gap-2 transition-colors ${statusMsg === 'Online' ? 'text-green-400' : 'text-red-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusMsg === 'Online' ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></span>
              {statusMsg.toUpperCase()}
            </div>
            <div className="px-3 py-1 bg-slate-800/80 backdrop-blur rounded-lg border border-slate-700 text-xs text-white font-medium">
              <span style={{ color: currentUser.color }}>●</span> {currentUser.name}
            </div>
          </div>
        </>
      ) : (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950 px-4">
          <div className="w-full max-w-md p-8 bg-slate-800 border border-slate-700 rounded-3xl shadow-2xl">
            <h1 className="text-2xl font-black text-center mb-2 text-white">Aggie Clone</h1>
            <p className="text-slate-400 text-center mb-8 text-sm">Desenho Colaborativo Real-Time</p>
            <form onSubmit={handleConfirmName} className="space-y-4">
              <input 
                type="text" autoFocus placeholder="Seu apelido..." value={tempName} onChange={e => setTempName(e.target.value)}
                className="w-full px-5 py-4 bg-slate-900 border border-slate-700 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
              <button type="submit" className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-500 active:scale-95 transition-all shadow-lg shadow-blue-900/20">
                Começar a Desenhar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
