import { useState } from 'react';
import { Navigation, CheckCircle2, RefreshCw, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const LiveGpsButton = ({ location, onCapture }) => {
  const [capturing, setCapturing] = useState(false);

  const handleCapture = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser. Your street address & mobile number will be used.');
      return;
    }

    setCapturing(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const captured = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
          capturedAt: new Date().toISOString(),
        };
        onCapture(captured);
        toast.success('Live GPS location captured!');
        setCapturing(false);
      },
      (err) => {
        setCapturing(false);
        const msg =
          err.code === 1
            ? 'GPS permission denied. Falling back to your entered street address and mobile number.'
            : 'Unable to fetch GPS signal. Falling back to your entered street address and mobile number.';
        toast.error(msg, { duration: 4500 });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const hasCoords = location?.lat !== null && location?.lat !== undefined && location?.lng !== null && location?.lng !== undefined;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleCapture}
        disabled={capturing}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors shadow-sm"
      >
        {capturing ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : hasCoords ? (
          <RefreshCw className="w-4 h-4" />
        ) : (
          <Navigation className="w-4 h-4" />
        )}
        {capturing
          ? 'Capturing GPS...'
          : hasCoords
          ? 'Refresh Live Location'
          : 'Use My Current Live Location'}
      </button>

      {hasCoords && (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Live GPS Captured ✓ ({location.lat}, {location.lng})
        </span>
      )}
    </div>
  );
};

export default LiveGpsButton;
