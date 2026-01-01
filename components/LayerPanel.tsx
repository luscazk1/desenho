
import React from 'react';
import { Layer } from '../types';

interface LayerPanelProps {
  layers: Layer[];
  activeLayerId: string;
  onLayersChange: (layers: Layer[]) => void;
  onSelectLayer: (id: string) => void;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({ 
  layers, 
  activeLayerId, 
  onLayersChange, 
  onSelectLayer 
}) => {
  const addLayer = () => {
    const newLayer: Layer = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Camada ${layers.length + 1}`,
      visible: true,
      locked: false,
      opacity: 1
    };
    onLayersChange([...layers, newLayer]);
    onSelectLayer(newLayer.id);
  };

  const toggleVisibility = (id: string) => {
    onLayersChange(layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l));
  };

  const toggleLock = (id: string) => {
    onLayersChange(layers.map(l => l.id === id ? { ...l, locked: !l.locked } : l));
  };

  const removeLayer = (id: string) => {
    if (layers.length <= 1) return;
    onLayersChange(layers.filter(l => l.id !== id));
  };

  const moveLayer = (index: number, direction: 'up' | 'down') => {
    const newLayers = [...layers];
    const targetIndex = direction === 'up' ? index + 1 : index - 1;
    if (targetIndex < 0 || targetIndex >= layers.length) return;
    
    [newLayers[index], newLayers[targetIndex]] = [newLayers[targetIndex], newLayers[index]];
    onLayersChange(newLayers);
  };

  return (
    <div className="absolute top-4 right-4 w-64 bg-slate-800/90 backdrop-blur border border-slate-700 rounded-xl shadow-2xl flex flex-col max-h-[60vh] overflow-hidden pointer-events-auto">
      <div className="p-3 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Camadas</h3>
        <button 
          onClick={addLayer}
          className="p-1.5 hover:bg-blue-600/20 text-blue-400 rounded-lg transition-colors"
          title="Nova Camada"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
        {[...layers].reverse().map((layer, revIndex) => {
          const index = layers.length - 1 - revIndex;
          const isActive = layer.id === activeLayerId;

          return (
            <div 
              key={layer.id}
              onClick={() => onSelectLayer(layer.id)}
              className={`group flex items-center gap-2 p-2 rounded-lg transition-all cursor-pointer ${isActive ? 'bg-blue-600 shadow-lg text-white' : 'hover:bg-slate-700/50 text-slate-400'}`}
            >
              <button 
                onClick={(e) => { e.stopPropagation(); toggleVisibility(layer.id); }}
                className={`p-1 rounded ${isActive ? 'hover:bg-blue-500' : 'hover:bg-slate-600'}`}
                title={layer.visible ? 'Ocultar' : 'Mostrar'}
              >
                {layer.visible ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                ) : (
                  <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"/></svg>
                )}
              </button>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{layer.name}</p>
              </div>

              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleLock(layer.id); }}
                  className="p-1 hover:bg-slate-600 rounded"
                  title={layer.locked ? 'Desbloquear' : 'Bloquear'}
                >
                  {layer.locked ? (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                  ) : (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"/></svg>
                  )}
                </button>
                <button onClick={(e) => { e.stopPropagation(); moveLayer(index, 'up'); }} className="p-1 hover:bg-slate-600 rounded"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7"/></svg></button>
                <button onClick={(e) => { e.stopPropagation(); moveLayer(index, 'down'); }} className="p-1 hover:bg-slate-600 rounded"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg></button>
                <button onClick={(e) => { e.stopPropagation(); removeLayer(layer.id); }} className="p-1 hover:bg-red-500 rounded text-red-400 group-hover:text-white"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
