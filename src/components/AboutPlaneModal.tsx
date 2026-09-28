import React from 'react';
import { PorcoAvatar } from './PorcoAvatar';
import { X, Plane, Wrench, Shield, Feather, Sparkles } from 'lucide-react';

interface AboutPlaneModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutPlaneModal: React.FC<AboutPlaneModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 no-game-input animate-fadeIn">
      <div className="relative max-w-xl w-full bg-gradient-to-b from-[#2a170f] to-[#1a0e08] border-2 border-[#b84332] rounded-2xl p-6 shadow-2xl text-amber-50 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-amber-900/40">
          <div className="flex items-center gap-3">
            <div className="p-1 rounded-xl bg-gradient-to-br from-[#4a2215] to-[#1a0a05] border border-amber-400/40 shadow-sm">
              <PorcoAvatar size={42} mood="normal" showBadge={true} />
            </div>
            <div>
              <h2 className="text-xl font-bold font-display text-amber-100 flex items-center gap-2">
                薩伏亞 S.21 飛行艇（Savoia S.21）
              </h2>
              <span className="text-[11px] text-amber-300/70 font-sans-hud">
                波爾哥·羅素的孤高座駕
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4 my-4 text-xs md:text-sm text-amber-100/90 leading-relaxed font-display">
          {/* Lore */}
          <div className="bg-[#1f0e08]/80 border border-amber-900/40 rounded-xl p-4">
            <div className="flex items-center gap-2 text-amber-300 font-bold mb-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              機體傳奇與歷史背景
            </div>
            <p>
              《紅豬》（Porco Rosso）中波爾哥·羅素所駕駛的愛機，是架構於 1920 年代義大利史奈德盃（Schneider Trophy）水上競速機的傳奇名機。
              鮮紅的義大利賽車塗裝、白色船型機腹、高架在機翼上方的 V12 發動機與木質雙葉螺旋槳，構成吉卜力動畫史上最具詩意的機械浪漫。
            </p>
          </div>

          {/* Technical Specs */}
          <div className="bg-[#1f0e08]/80 border border-amber-900/40 rounded-xl p-4">
            <div className="flex items-center gap-2 text-amber-300 font-bold mb-2.5">
              <Shield className="w-4 h-4 text-amber-400" />
              規格諸元（S.21 菲奧改裝增壓版）
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-sans-hud">
              <div className="bg-[#150905] p-2 rounded-lg border border-amber-950">
                <span className="text-amber-400/80">機身長度：</span> 7.92 米
              </div>
              <div className="bg-[#150905] p-2 rounded-lg border border-amber-950">
                <span className="text-amber-400/80">主翼展幅：</span> 9.30 米
              </div>
              <div className="bg-[#150905] p-2 rounded-lg border border-amber-950">
                <span className="text-amber-400/80">核心引擎：</span> 伊索塔·弗拉斯基尼 Asso 750 (改裝)
              </div>
              <div className="bg-[#150905] p-2 rounded-lg border border-amber-950">
                <span className="text-amber-400/80">極速紀錄：</span> 330 ~ 350+ km/h
              </div>
              <div className="bg-[#150905] p-2 rounded-lg border border-amber-950 col-span-2">
                <span className="text-amber-400/80">水上武裝：</span> 雙聯裝 7.7mm 空用機槍（通常用於威嚇空賊）
              </div>
            </div>
          </div>

          {/* Flight Mechanics Guide */}
          <div className="bg-[#1f0e08]/80 border border-amber-900/40 rounded-xl p-4">
            <div className="flex items-center gap-2 text-amber-300 font-bold mb-2">
              <Feather className="w-4 h-4 text-amber-400" />
              2.5D 空氣動力學手感
            </div>
            <p className="text-xs leading-relaxed text-amber-200/80">
              遊戲採用物理動態模型：按住發動機時，機體會以強烈升力攀升，且機首會因仰角俯仰（Pitch Up）；
              鬆開操縱桿時，在重力作用下自然低頭俯衝滑翔（Pitch Down）。善用慣性保持平穩，在礁岩石柱的縫隙中穿行。
            </p>
          </div>

          {/* 3D Model Extension Note */}
          <div className="bg-[#1f0e08]/80 border border-amber-900/40 rounded-xl p-4">
            <div className="flex items-center gap-2 text-amber-300 font-bold mb-2">
              <Wrench className="w-4 h-4 text-amber-400" />
              3D 模型架構與 GLTF 擴充支援
            </div>
            <p className="text-xs leading-relaxed text-amber-200/80">
              目前機體由 100% 程式化立體幾何精準構建（包含機首豬鼻駕駛員、義大利三色旗尾翼與排氣管），無需依賴外部龐大檔案。
              本程式碼同時支援引入 <code className="text-amber-300 font-mono">GLTFLoader</code> 直接置換為外部真實 <code className="text-amber-300 font-mono">savoia_s21.glb</code> 模型。
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-3 border-t border-amber-900/40">
          <button
            onClick={onClose}
            className="py-1.5 px-5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-semibold tracking-wider transition-colors"
          >
            關閉
          </button>
        </div>
      </div>
    </div>
  );
};
