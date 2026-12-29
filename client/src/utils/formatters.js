const FALLBACK_SOCKET_BASE = import.meta.env.PROD
  ? 'https://final-year-project-1-xdyc.onrender.com'
  : 'http://localhost:5000';

const SOCKET_BASE = import.meta.env.VITE_SOCKET_URL || FALLBACK_SOCKET_BASE;

export const getMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${SOCKET_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const formatCountdown = (expiresAt) => {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h left`;
  }
  return `${hours}h ${mins}m left`;
};

export const formatFullAddress = (addr) => {
  if (!addr) return '';
  if (typeof addr === 'string') return addr;
  return [addr.streetAddress, addr.landmark, addr.city, addr.state, addr.pincode]
    .filter(Boolean)
    .join(', ');
};

export const STATUS_COLORS = {
  available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  partially_claimed: 'bg-amber-100 text-amber-800 border-amber-200',
  claimed: 'bg-blue-100 text-blue-800 border-blue-200',
  assigned: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  picked_up: 'bg-purple-100 text-purple-800 border-purple-200',
  delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  expired: 'bg-rose-100 text-rose-800 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  open: 'bg-amber-100 text-amber-800 border-amber-200',
  fulfilled: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};
