import React, { useState, useEffect } from 'react';
import { FlightRecord, getRankTitle } from '../data/quotes';
import { PilotAvatar } from './PilotAvatar';
import { X, Trophy, Coins, Compass, Trash2, Calendar } from 'lucide-react';

interface FlightLogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FlightLogModal: React.FC<FlightLogModalProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<FlightRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      try {
        const stored = JSON.parse((localStorage.getItem('petrel_flight_logs') ?? localStorage.getItem('porco_flight_logs')) || '[]');
        setLogs(stored);
      } catch {
        setLogs([]);
      }
    }
  }, [isOpen]);

  const handleClearLogs = () => {
    if (window.confirm('確定要清除所有飛行日誌與歷史紀錄嗎？')) {
      localStorage.removeItem('petrel_flight_logs'); localStorage.removeItem('porco_flight_logs');
      setLogs([]);
    }
  };

  if (!isOpen) return null;

  const totalDistance = logs.reduce((sum, item) => sum + item.distance, 0);
  const totalBounties = logs.reduce((sum, item) => sum + item.bounties, 0);
  const bestRecord = logs.length > 0 ? Math.max(...logs.map(l => l.distance)) : 0;
  const bestRank = getRankTitle(bestRecord);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 no-game-input animate-fadeIn">
      <div className="relative max-w-lg w-full bg-gradient-to-b from-[#29160e] to-[#1a0d07] border-2 border-[#b84332] rounded-2xl p-6 shadow-2xl text-amber-50 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-amber-900/40">
          <div className="flex items-center gap-3">
            <div className="p-1 rounded-xl bg-gradient-to-br from-[#4a2215] to-[#1a0a05] border border-amber-400/40 shadow-sm">
              <PilotAvatar size={38} mood="normal" showBadge={false} />
            </div>
            <div>
              <h2 className="text-xl font-bold font-display text-amber-100 flex items-center gap-1.5">
                珊瑚灣飛行日誌
              </h2>
              <span className="text-[11px] text-amber-300/70 font-sans-hud">
                波爾哥·羅素的個人航空航跡紀錄
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-amber-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Career Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 my-4">
          <div className="bg-[#190c07]/80 border border-amber-800/40 rounded-xl p-3 text-center">
            <div className="text-[10px] text-amber-300/70 font-sans-hud mb-1 flex items-center justify-center gap-1">
              <Compass className="w-3 h-3 text-amber-400" />
              最佳里程
            </div>
            <div className="font-mono text-lg font-bold text-amber-200 tabular-nums">
              {bestRecord} <span className="text-xs font-normal">浬</span>
            </div>
          </div>

          <div className="bg-[#190c07]/80 border border-amber-800/40 rounded-xl p-3 text-center">
            <div className="text-[10px] text-amber-300/70 font-sans-hud mb-1 flex items-center justify-center gap-1">
              <Coins className="w-3 h-3 text-yellow-400" />
              累積金幣
            </div>
            <div className="font-mono text-lg font-bold text-yellow-300 tabular-nums">
              {totalBounties}
            </div>
          </div>

          <div className="bg-[#190c07]/80 border border-amber-800/40 rounded-xl p-3 text-center">
            <div className="text-[10px] text-amber-300/70 font-sans-hud mb-1">總巡航程</div>
            <div className="font-mono text-lg font-bold text-amber-100 tabular-nums">
              {totalDistance} <span className="text-xs font-normal">浬</span>
            </div>
          </div>
        </div>

        {/* Highest Rank achieved */}
        <div className="bg-[#381a11]/50 border border-amber-600/30 rounded-xl p-3 mb-4 flex items-center justify-between">
          <span className="text-xs text-amber-200/80">目前最高榮譽頭銜：</span>
          <span className="text-xs font-bold text-amber-300 font-display">
            {bestRank.title}
          </span>
        </div>

        {/* Records list */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2 mb-4">
          {logs.length === 0 ? (
            <div className="text-center py-8 text-amber-200/50 text-sm">
              尚無飛行紀錄。發動引擎起飛，將你的航跡銘刻在珊瑚灣吧！
            </div>
          ) : (
            logs.map((record, index) => {
              const rank = getRankTitle(record.distance);
              return (
                <div
                  key={record.id || index}
                  className="bg-[#200f08]/90 border border-amber-900/30 rounded-xl p-3 flex items-center justify-between text-xs hover:border-amber-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-amber-400/70 w-5">
                      #{index + 1}
                    </span>
                    <div>
                      <div className="font-bold text-amber-100 font-display text-sm">
                        {record.distance} 浬
                        <span className="ml-2 font-normal text-xs text-amber-300/70 font-sans-hud">
                          ({rank.title})
                        </span>
                      </div>
                      <div className="text-[11px] text-amber-400/50 flex items-center gap-1.5 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {record.date}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-yellow-400 font-mono font-semibold">
                    <Coins className="w-3.5 h-3.5" />
                    +{record.bounties}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-amber-900/40">
          {logs.length > 0 ? (
            <button
              onClick={handleClearLogs}
              className="text-xs text-red-400/80 hover:text-red-300 flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              清空紀錄
            </button>
          ) : <div />}
          <button
            onClick={onClose}
            className="py-1.5 px-4 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-semibold tracking-wider transition-colors"
          >
            關閉日誌
          </button>
        </div>
      </div>
    </div>
  );
};
