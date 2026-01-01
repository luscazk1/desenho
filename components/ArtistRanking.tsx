
import React, { useMemo } from 'react';
import { Stroke, User } from '../types';

interface ArtistRankingProps {
  history: Stroke[];
  otherUsers: Record<string, User>;
  currentUser: User;
}

interface RankItem {
  userId: string;
  name: string;
  color: string;
  count: number;
  isMe: boolean;
}

export const ArtistRanking: React.FC<ArtistRankingProps> = ({ history, otherUsers, currentUser }) => {
  const ranking = useMemo(() => {
    const counts: Record<string, number> = {};
    
    // Contar traços por usuário
    history.forEach(stroke => {
      counts[stroke.userId] = (counts[stroke.userId] || 0) + 1;
    });

    const items: RankItem[] = Object.entries(counts).map(([userId, count]) => {
      const isMe = userId === currentUser.id;
      const user = isMe ? currentUser : otherUsers[userId];
      
      return {
        userId,
        name: user?.name || (userId.startsWith('bot-') ? '🤖 Robô Artista' : 'Usuário Antigo'),
        color: user?.color || '#64748b',
        count,
        isMe
      };
    });

    // Ordenar por contagem e pegar top 5
    return items.sort((a, b) => b.count - a.count).slice(0, 5);
  }, [history, otherUsers, currentUser]);

  if (ranking.length === 0) return null;

  const maxCount = ranking[0].count;

  return (
    <div className="absolute top-24 left-4 w-52 bg-slate-800/80 backdrop-blur-md border border-slate-700 rounded-2xl shadow-2xl pointer-events-none overflow-hidden transition-all duration-500 animate-in fade-in slide-in-from-left-4">
      <div className="px-3 py-2 border-b border-slate-700 bg-slate-900/40 flex items-center gap-2">
        <svg className="w-3.5 h-3.5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Top Artistas</h3>
      </div>
      
      <div className="p-2 space-y-3">
        {ranking.map((item, index) => (
          <div key={item.userId} className={`space-y-1 transition-all duration-300 ${item.isMe ? 'scale-105 origin-left' : ''}`}>
            <div className="flex justify-between items-center px-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`text-[10px] font-bold ${index === 0 ? 'text-yellow-500' : 'text-slate-500'}`}>
                  #{index + 1}
                </span>
                <span className="text-[11px] font-semibold text-slate-200 truncate" style={{ color: item.isMe ? '#fff' : item.color }}>
                  {item.name} {item.isMe && '(Você)'}
                </span>
              </div>
              <span className="text-[9px] font-mono text-slate-500 bg-slate-900/50 px-1 rounded">
                {item.count}
              </span>
            </div>
            
            {/* Barra de Progresso Relativa */}
            <div className="h-1 w-full bg-slate-700/50 rounded-full overflow-hidden">
              <div 
                className="h-full transition-all duration-1000 ease-out rounded-full"
                style={{ 
                  width: `${(item.count / maxCount) * 100}%`,
                  backgroundColor: item.color,
                  boxShadow: `0 0 8px ${item.color}44`
                }}
              />
            </div>
          </div>
        ))}
      </div>
      
      <div className="px-3 py-1.5 bg-slate-900/20 text-center">
        <p className="text-[8px] text-slate-500 font-medium italic">Baseado em traços ativos</p>
      </div>
    </div>
  );
};
