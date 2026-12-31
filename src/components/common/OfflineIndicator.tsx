import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#D56989]/90 backdrop-blur-xs px-3.5 py-1 text-xs font-medium text-white shadow-lg animate-in slide-in-from-top duration-300">
      <WifiOff className="w-3.5 h-3.5 animate-pulse text-[#C2DC80]" />
      <span>离线模式 — 本地已安全缓存，打卡与动作库正常使用</span>
    </div>
  );
};
