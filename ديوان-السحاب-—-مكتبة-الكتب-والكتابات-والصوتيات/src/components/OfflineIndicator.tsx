import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-lg bg-[#111315] text-white px-3.5 py-2 text-xs font-medium shadow-lg border border-white/10"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
      <span>وضع عدم الاتصال — يتم عرض البيانات المحفوظة</span>
    </div>
  );
}
