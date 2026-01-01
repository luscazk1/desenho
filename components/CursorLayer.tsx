
import React from 'react';
import { User, Point } from '../types';

interface CursorLayerProps {
  users: User[];
  offset: Point;
  scale: number;
}

export const CursorLayer: React.FC<CursorLayerProps> = ({ users, offset, scale }) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {users.map(user => {
        // Projetar posição do mundo para posição da tela
        const screenX = user.cursor.x * scale + offset.x;
        const screenY = user.cursor.y * scale + offset.y;
        
        const isDrawing = user.isDrawing;
        const brushSize = (user.currentSettings?.size || 5) * scale;
        
        return (
          <div 
            key={user.id}
            className="absolute transition-all duration-100 ease-out z-50"
            style={{ 
              left: `${screenX}px`, 
              top: `${screenY}px`,
            }}
          >
            {/* Ícone de Pincel/Cursor */}
            <div 
              className={`relative transition-transform duration-200 ${isDrawing ? 'scale-110 -rotate-12' : 'rotate-0'}`}
              style={{ transformOrigin: 'bottom left' }}
            >
              <svg 
                width="24" height="24" viewBox="0 0 24 24" 
                fill="none" stroke="currentColor" strokeWidth="2" 
                className="drop-shadow-md"
                style={{ color: user.color }}
              >
                <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" fill="currentColor" fillOpacity="0.2" />
              </svg>
              
              {/* Indicador de tamanho do pincel remoto (opcional, só aparece ao desenhar) */}
              {isDrawing && (
                <div 
                  className="absolute -top-1 -left-1 rounded-full border border-white/50 opacity-30"
                  style={{ 
                    width: brushSize, 
                    height: brushSize, 
                    backgroundColor: user.color,
                    transform: 'translate(-50%, -50%)'
                  }}
                />
              )}
            </div>

            {/* Nickname Flutuante */}
            <div 
              className="absolute left-4 top-4 px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap font-bold text-white shadow-lg flex items-center gap-1.5 backdrop-blur-sm"
              style={{ backgroundColor: `${user.color}cc` }}
            >
              <span className="max-w-[80px] truncate">{user.name}</span>
              {isDrawing && <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
