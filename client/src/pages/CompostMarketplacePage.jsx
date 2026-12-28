import { useEffect, useState, useCallback } from 'react';
import { Recycle, ShoppingCart, CheckCircle2, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/DashboardLayout';
import DemoPaymentModal from '../components/DemoPaymentModal';
import AddressContactCard from '../components/AddressContactCard';
import { getNavItemsForRole } from '../utils/navItems';
import { formatFullAddress } from '../utils/formatters';

const CompostMarketplacePage = () => {
  const { user } = useAuth();
  const [available, setAvailable] = useState([]);
  const [myRecords, setMyRecords] = useState([]);
  const [buyTarget, setBuyTarget] = useState(null);
  const [loading, setLoading] = useState(true);

  const [postForm, setPostForm] = useState({
    title: '',
    estimatedWeightKg: 25,
    pricePerKgInr: 8,
    streetAddress: user?.streetAddress || '',
    landmark: user?.landmark || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
    contactPhone: user?.phone || '',
  });

  const loadData = useCallback(async () => {
    try {
      const [availRes, myRes] = await Promise.all([
        api.get('/compost'),
        api.get('/compost/my'),
      ]);
      setAvailable(availRes.data.listings || []);
      setMyRecords(myRes.data.listings || []);
    } catch {
      toast.error('Failed to load compost marketplace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCompost = async (e) => {
    e.preventDefault();
    try {
      await api.post('/compost', postForm);
      toast.success('Waste batch listed on Compost Marketplace!');
      setPostForm({ ...postForm, title: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post compost batch');
    }
  };

  const handleMarkPickedUp = async (id) => {
    try {
      await api.patch(`/compost/${id}/pickup`);
      toast.success('Marked as picked up!');
      loadData();
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <DashboardLayout
      navItems={getNavItemsForRole(user?.role)}
      title="Compost & Bio-Gas Marketplace"
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-6">
          {user?.role === 'donor' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-600" />
                List Inedible Kitchen Waste for Bio-Gas / Compost
              </h2>
              <form onSubmit={handleCreateCompost} className="grid sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Waste description (e.g. Veg peels)"
                  value={postForm.title}
                  onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="Contact Phone"
                  value={postForm.contactPhone}
                  onChange={(e) => setPostForm({ ...postForm, contactPhone: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Weight (kg)"
                  value={postForm.estimatedWeightKg}
                  onChange={(e) =>
                    setPostForm({ ...postForm, estimatedWeightKg: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={25}
                  required
                  placeholder="₹/kg (e.g. 8)"
                  value={postForm.pricePerKgInr}
                  onChange={(e) => setPostForm({ ...postForm, pricePerKgInr: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={postForm.city}
                  onChange={(e) => setPostForm({ ...postForm, city: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Street Address"
                  value={postForm.streetAddress}
                  onChange={(e) => setPostForm({ ...postForm, streetAddress: e.target.value })}
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="Pincode"
                  value={postForm.pincode}
                  onChange={(e) => setPostForm({ ...postForm, pincode: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  List Batch (Total: ₹{postForm.estimatedWeightKg * postForm.pricePerKgInr})
                </button>
              </form>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Recycle className="w-5 h-5 text-emerald-600" />
              Available Bulk Organic Waste Batches ({available.length})
            </h2>
            {available.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-500">
                No compost batches available right now.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {available.map((item) => (
                  <div
                    key={item._id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                        {item.estimatedWeightKg} kg • ₹{item.pricePerKgInr}/kg
                      </span>
                      <h3 className="font-bold text-slate-900">{item.title}</h3>
                      <p className="text-xl font-extrabold text-emerald-700">
                        ₹{item.totalPriceInr}
                      </p>
                      <AddressContactCard
                        title="Pickup Location"
                        name={item.donorId?.name}
                        address={item.pickupAddress}
                        phone={item.contactPhone || item.donorId?.phone}
                        location={item.pickupLocation}
                      />
                    </div>
                    {user?.role === 'compost_partner' && (
                      <button
                        onClick={() => setBuyTarget(item)}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 flex items-center justify-center gap-2"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Buy via Demo Checkout
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h2 className="font-bold text-slate-900">
              {user?.role === 'compost_partner' ? 'My Purchased Batches' : 'My Listed Waste Batches'}
            </h2>
            {myRecords.length === 0 ? (
              <p className="text-sm text-slate-500">No records yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myRecords.map((r) => (
                  <div
                    key={r._id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {r.title} ({r.estimatedWeightKg} kg — ₹{r.totalPriceInr})
                      </p>
                      <p className="text-xs text-slate-500">
                        Status: <strong className="uppercase">{r.status}</strong> •{' '}
                        {formatFullAddress(r.pickupAddress)}
                      </p>
                    </div>
                    {user?.role === 'compost_partner' && r.status === 'sold' && (
                      <button
                        onClick={() => handleMarkPickedUp(r._id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Mark Picked Up
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <DemoPaymentModal
        isOpen={Boolean(buyTarget)}
        onClose={() => setBuyTarget(null)}
        onSuccess={loadData}
        title={buyTarget ? `Purchase ${buyTarget.title}` : ''}
        amountInr={buyTarget?.totalPriceInr || 0}
        platformFeeNote={
          buyTarget
            ? `Includes 5% platform commission (₹${(buyTarget.totalPriceInr * 0.05).toFixed(2)}).`
            : ''
        }
        paymentPayload={{
          type: 'compost_order',
          relatedEntityId: buyTarget?._id,
        }}
      />
    </DashboardLayout>
  );
};

export default CompostMarketplacePage;
