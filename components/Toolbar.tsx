
import React from 'react';
import { DrawingSettings, Tool } from '../types';

interface ToolbarProps {
  settings: DrawingSettings;
  onSettingsChange: (s: DrawingSettings) => void;
  onClear: () => void;
  onUndo: () => void;
  currentZoom: number;
  onZoomToFit: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  isBotActive: boolean;
  onToggleBot: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ 
  settings, 
  onSettingsChange, 
  onClear, 
  onUndo, 
  currentZoom, 
  onZoomToFit, 
  onZoomIn, 
  onZoomOut,
  isBotActive,
  onToggleBot
}) => {
  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#ffffff', '#000000'];

  const handleExport = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const link = document.createElement('a');
      link.download = `canvas-export-${Date.now()}.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
  };

  const ToolButton = ({ tool, icon, label }: { tool: Tool, icon: React.ReactNode, label: string }) => (
    <button 
      onClick={() => onSettingsChange({ ...settings, tool })}
      className={`p-2.5 rounded-xl transition-all ${settings.tool === tool ? 'bg-blue-600 text-white shadow-lg scale-110' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
      title={label}
    >
      {icon}
    </button>
  );

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col gap-3 items-center w-full max-w-fit px-4 pointer-events-none">
      
      {/* Zoom Controls Overlay */}
      <div className="flex gap-2 p-1.5 bg-slate-800/95 backdrop-blur-xl border border-slate-700 rounded-xl shadow-2xl pointer-events-auto mb-1">
        <button className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg text-xs font-bold px-3">
          Zoom: {Math.round(currentZoom * 100)}%
        </button>
        <div className="w-px h-4 bg-slate-700 my-auto"></div>
        <button 
          onClick={onZoomToFit}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg" 
          title="Zoom to Fit All Drawings"
        >
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>
        </button>
        <div className="w-px h-4 bg-slate-700 my-auto"></div>
        <button 
          onClick={onZoomOut}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg" 
          title="Zoom Out"
        >
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4"/></svg>
        </button>
        <button 
          onClick={onZoomIn}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg" 
          title="Zoom In"
        >
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
        </button>
      </div>

      {/* Opacity & Size Panel */}
      <div className="flex gap-4 px-6 py-2 bg-slate-800/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl pointer-events-auto items-center">
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Tamanho</span>
          <div className="relative flex items-center group">
            <input 
              type="range" 
              min="1" 
              max="150" 
              value={settings.size} 
              onChange={(e) => onSettingsChange({...settings, size: parseInt(e.target.value)})} 
              className="w-24 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500" 
            />
            {/* Visual Size Preview Circle */}
            <div 
              className="absolute -top-12 left-1/2 -translate-x-1/2 pointer-events-none transition-opacity opacity-0 group-hover:opacity-100 flex flex-col items-center"
            >
              <div 
                className="rounded-full border border-slate-400 bg-slate-200 shadow-xl"
                style={{ 
                  width: `${settings.size}px`, 
                  height: `${settings.size}px`,
                  maxHeight: '40px',
                  maxWidth: '40px'
                }}
              />
              <span className="text-[10px] font-mono mt-1 text-white bg-slate-900 px-1 rounded">{settings.size}px</span>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono w-6 text-center">{settings.size}</span>
        </div>
        
        <div className="w-px h-4 bg-slate-700 my-auto mx-2"></div>
        
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Opacidade</span>
          <input type="range" min="0.1" max="1" step="0.05" value={settings.opacity} onChange={(e) => onSettingsChange({...settings, opacity: parseFloat(e.target.value)})} className="w-20 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
          <span className="text-[10px] text-slate-400 font-mono w-6 text-center">{Math.round(settings.opacity * 100)}%</span>
        </div>
      </div>

      {/* Main Bar */}
      <div className="flex items-center gap-4 px-6 py-3 bg-slate-800/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl pointer-events-auto transition-all">
        
        <div className="flex bg-slate-900/50 p-1.5 rounded-xl border border-slate-700">
          <ToolButton tool="brush" label="Pincel (B)" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>} />
          <ToolButton tool="eraser" label="Borracha (E)" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>} />
          <ToolButton tool="hand" label="Mão / Pan (H)" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 013 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v4.5M10 10V11"/></svg>} />
        </div>

        <div className="h-8 w-px bg-slate-700"></div>

        <div className="flex items-center gap-1.5 bg-slate-900/50 p-1.5 rounded-xl border border-slate-700">
          {colors.map(c => (
            <button
              key={c}
              onClick={() => onSettingsChange({ ...settings, color: c, tool: 'brush' })}
              className={`w-6 h-6 rounded-lg border-2 transition-all hover:scale-110 ${settings.color === c && settings.tool === 'brush' ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-80'}`}
              style={{ backgroundColor: c }}
            />
          ))}
          <div className="w-px h-4 bg-slate-700 mx-1"></div>
          <input 
            type="color" 
            value={settings.color}
            onChange={(e) => onSettingsChange({ ...settings, color: e.target.value, tool: 'brush' })}
            className="w-6 h-6 p-0 bg-transparent border-none cursor-pointer rounded-lg overflow-hidden"
          />
        </div>

        <div className="h-8 w-px bg-slate-700"></div>

        <div className="flex gap-1 bg-slate-900/50 p-1.5 rounded-xl border border-slate-700">
          <button 
            onClick={onToggleBot} 
            className={`p-2 transition-colors ${isBotActive ? 'text-fuchsia-400' : 'text-slate-400 hover:text-white'}`} 
            title="Ativar/Desativar Bot de Teste IA"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"/>
            </svg>
          </button>
          <button onClick={onUndo} className="p-2 text-slate-400 hover:text-white transition-colors" title="Desfazer (Ctrl+Z)">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"/></svg>
          </button>
          <button onClick={handleExport} className="p-2 text-slate-400 hover:text-white transition-colors" title="Exportar PNG">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          </button>
          <button onClick={onClear} className="p-2 text-slate-400 hover:text-red-400 transition-colors" title="Limpar Tudo">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
    </div>
  );
};
