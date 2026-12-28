import { Copy, Phone, ExternalLink, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatFullAddress } from '../utils/formatters';

const AddressContactCard = ({
  title,
  name,
  address,
  phone,
  instructions,
  location,
  accentColor = 'emerald',
}) => {
  const fullAddress = formatFullAddress(address);
  const hasGps = location?.lat !== null && location?.lat !== undefined && location?.lng !== null && location?.lng !== undefined;

  const mapsUrl = hasGps
    ? `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullAddress);
      toast.success('Address copied to clipboard');
    } catch {
      toast.error('Could not copy address');
    }
  };

  const borderClass =
    accentColor === 'amber' ? 'border-amber-200 bg-amber-50/40' : 'border-emerald-200 bg-emerald-50/40';

  return (
    <div className={`rounded-2xl border p-4 space-y-3 ${borderClass}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          {title && (
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {title}
            </p>
          )}
          {name && <h4 className="font-bold text-slate-900">{name}</h4>}
        </div>
        {hasGps && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
            GPS Ready
          </span>
        )}
      </div>

      <div className="text-sm text-slate-700 space-y-1">
        <p className="flex items-start gap-1.5">
          <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{fullAddress || 'Address not provided'}</span>
        </p>
        {instructions && (
          <p className="text-xs text-slate-600 bg-white/80 rounded-lg p-2 border border-slate-200/70">
            <strong>Instructions:</strong> {instructions}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
        >
          <Copy className="w-3.5 h-3.5" />
          Copy Address
        </button>

        {phone && (
          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            <Phone className="w-3.5 h-3.5" />
            Call ({phone})
          </a>
        )}

        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open in Google Maps
        </a>
      </div>
    </div>
  );
};

export default AddressContactCard;
