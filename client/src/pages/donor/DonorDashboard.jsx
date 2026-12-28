import { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Utensils,
  Leaf,
  CloudOff,
  PlusCircle,
  Edit3,
  Trash2,
  Printer,
  KeyRound,
  Image as ImageIcon,
  Megaphone,
  Navigation,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import DemoPaymentModal from '../../components/DemoPaymentModal';
import LiveGpsButton from '../../components/LiveGpsButton';
import { getNavItemsForRole } from '../../utils/navItems';
import { STATUS_COLORS, formatCountdown, getMediaUrl, formatFullAddress } from '../../utils/formatters';

const DonorDashboard = () => {
  const { user, socket } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [impact, setImpact] = useState({
    kpis: { totalMealsDonated: 0, wastePreventedKg: 0, co2SavedKg: 0, completedCount: 0 },
    chartData: [],
    completedDonations: [],
  });
  const [listings, setListings] = useState([]);
  const [urgentNeeds, setUrgentNeeds] = useState([]);
  const [liveVolunteerLocs, setLiveVolunteerLocs] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedCert, setSelectedCert] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'cooked',
    dietaryType: 'veg',
    quantityServings: 20,
    expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16),
    storageNote: '',
    streetAddress: user?.streetAddress || '',
    landmark: user?.landmark || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
    contactPhone: user?.phone || '',
    pickupInstructions: '',
    isPriorityPickup: false,
  });
  const [gps, setGps] = useState({
    lat: user?.currentLocation?.lat ?? null,
    lng: user?.currentLocation?.lng ?? null,
    accuracy: null,
    capturedAt: null,
  });
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [priorityCheckout, setPriorityCheckout] = useState(null);

  const activeTab = location.pathname.includes('/post')
    ? 'post'
    : location.pathname.includes('/listings')
    ? 'listings'
    : location.pathname.includes('/certificates')
    ? 'certificates'
    : 'overview';

  const loadData = useCallback(async () => {
    try {
      const [impactRes, listingsRes, urgentRes] = await Promise.all([
        api.get('/donations/donor-impact'),
        api.get('/listings/my'),
        api.get('/urgent-needs'),
      ]);
      setImpact(impactRes.data);
      setListings(listingsRes.data.listings || []);
      setUrgentNeeds(urgentRes.data.urgentNeeds || []);
    } catch {
      toast.error('Failed to load donor dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    socket.on('donation_updated', loadData);
    socket.on('urgent_need_created', loadData);
    socket.on('location:updated', (payload) => {
      if (payload?.donationId) {
        setLiveVolunteerLocs((prev) => ({
          ...prev,
          [payload.donationId]: payload,
        }));
      }
    });
    return () => {
      socket.off('donation_updated', loadData);
      socket.off('urgent_need_created', loadData);
      socket.off('location:updated');
    };
  }, [socket, loadData]);

  // Join active donation rooms to receive volunteer live GPS updates
  useEffect(() => {
    if (!socket || listings.length === 0) return;
    listings.forEach((l) => {
      l.donations?.forEach((d) => {
        if (['assigned', 'picked_up'].includes(d.status)) {
          socket.emit('join:donation', d._id);
        }
      });
    });
  }, [socket, listings]);

  const handlePostOrUpdate = async (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test((form.contactPhone || '').trim())) {
      toast.error('Please enter a valid 10-digit contact phone number');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/listings/${editingId}`, form);
        toast.success('Listing updated!');
        setEditingId(null);
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        if (gps.lat !== null && gps.lng !== null) {
          fd.append('lat', gps.lat);
          fd.append('lng', gps.lng);
          if (gps.accuracy) fd.append('accuracy', gps.accuracy);
          if (gps.capturedAt) fd.append('capturedAt', gps.capturedAt);
        }
        if (imageFile) fd.append('image', imageFile);

        const { data } = await api.post('/listings', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Surplus food posted & NGOs notified!');

        if (form.isPriorityPickup && data.listing) {
          setPriorityCheckout({
            listingId: data.listing._id,
            fee: data.listing.deliveryFeeInr || (Number(form.quantityServings) > 40 ? 100 : 50),
          });
          setImageFile(null);
          await loadData();
          return;
        }
      }
      setImageFile(null);
      await loadData();
      navigate('/donor/listings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title,
      description: item.description || '',
      category: item.category,
      dietaryType: item.dietaryType,
      quantityServings: item.quantityServings,
      expiresAt: new Date(item.expiresAt).toISOString().slice(0, 16),
      storageNote: item.storageNote || '',
      streetAddress: item.pickupAddress?.streetAddress || '',
      landmark: item.pickupAddress?.landmark || '',
      city: item.pickupAddress?.city || '',
      state: item.pickupAddress?.state || '',
      pincode: item.pickupAddress?.pincode || '',
      contactPhone: item.contactPhone || user?.phone || '',
      pickupInstructions: item.pickupInstructions || '',
      isPriorityPickup: item.isPriorityPickup || false,
    });
    navigate('/donor/post');
  };

  const handleCancelListing = async (id) => {
    if (!window.confirm('Cancel this unclaimed food listing?')) return;
    try {
      await api.delete(`/listings/${id}`);
      toast.success('Listing cancelled');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel listing');
    }
  };

  const handleConvertToCompost = async (item) => {
    const weightKg = Math.max(5, Math.round(item.remainingServings * 0.4));
    try {
      await api.post('/compost', {
        sourceListingId: item._id,
        title: `${item.title} (Expired Surplus)`,
        estimatedWeightKg: weightKg,
        pricePerKgInr: 8,
        pickupAddress: item.pickupAddress,
        contactPhone: item.contactPhone,
        lat: item.pickupLocation?.lat,
        lng: item.pickupLocation?.lng,
      });
      toast.success('Listed on Compost & Bio-Gas Marketplace!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to list for compost');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsForRole('donor')} title="Donor Dashboard">
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Total Meals Donated</span>
                    <Utensils className="w-5 h-5 text-emerald-600" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    {impact.kpis.totalMealsDonated}
                  </p>
                  <p className="text-xs text-emerald-600 mt-1">
                    Across {impact.kpis.completedCount} completed deliveries
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Food Waste Prevented</span>
                    <Leaf className="w-5 h-5 text-amber-500" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    {impact.kpis.wastePreventedKg} kg
                  </p>
                  <p className="text-xs text-slate-500 mt-1">~0.4 kg rescued per meal</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Estimated CO₂ Saved</span>
                    <CloudOff className="w-5 h-5 text-teal-600" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    {impact.kpis.co2SavedKg} kg
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Landfill methane prevented</p>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <h2 className="font-bold text-slate-900 mb-4">Monthly Impact (Meals Rescued)</h2>
                  {impact.chartData.length === 0 ? (
                    <p className="text-sm text-slate-500 py-12 text-center">
                      Complete your first delivery to see impact charts.
                    </p>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={impact.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="month" fontSize={12} />
                          <YAxis fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="meals" fill="#059669" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <Megaphone className="w-5 h-5 text-amber-500" />
                    <h2 className="font-bold text-slate-900">Urgent NGO Needs</h2>
                  </div>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {urgentNeeds.length === 0 ? (
                      <p className="text-sm text-slate-500">No urgent requests right now.</p>
                    ) : (
                      urgentNeeds.map((need) => (
                        <div
                          key={need._id}
                          className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-sm"
                        >
                          <p className="font-semibold text-slate-900">{need.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {need.ngoId?.name} ({need.city || need.ngoId?.city}) •{' '}
                            {need.servingsNeeded} {need.dietaryType} servings
                          </p>
                          <button
                            onClick={() => navigate('/donor/post')}
                            className="mt-2 text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Respond with Surplus Food →
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* POST SURPLUS FOOD */}
          {activeTab === 'post' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-3xl">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? 'Edit Food Listing' : 'Post Surplus Food'}
                </h2>
                {editingId && (
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-xs text-slate-500 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handlePostOrUpdate} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Food Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g., Fresh Veg Biryani & Raita Trays"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="cooked">Cooked Meal</option>
                      <option value="raw">Raw Produce / Groceries</option>
                      <option value="packaged">Packaged Food</option>
                      <option value="bakery">Bakery Items</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Dietary Type *
                    </label>
                    <select
                      value={form.dietaryType}
                      onChange={(e) => setForm({ ...form, dietaryType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="veg">Vegetarian</option>
                      <option value="vegan">Vegan</option>
                      <option value="non-veg">Non-Vegetarian</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Total Servings *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={form.quantityServings}
                      onChange={(e) => setForm({ ...form, quantityServings: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Expires At *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={form.expiresAt}
                      onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Description & Storage Note
                    </label>
                    <textarea
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Packaging details, allergens, or refrigeration instructions..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Full Structured Pickup Address */}
                  <div className="sm:col-span-2 border-t border-slate-100 pt-3">
                    <h3 className="text-sm font-bold text-slate-800 mb-2">
                      Pickup Address & Contact Details
                    </h3>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Street Address (House/Shop No., Building, Street) *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.streetAddress}
                      onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Nearby Landmark
                    </label>
                    <input
                      type="text"
                      value={form.landmark}
                      onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      10-Digit Contact Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={form.contactPhone}
                      onChange={(e) =>
                        setForm({ ...form, contactPhone: e.target.value.replace(/\D/g, '') })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Pincode *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={form.pincode}
                      onChange={(e) =>
                        setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Pickup Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.pickupInstructions}
                      onChange={(e) => setForm({ ...form, pickupInstructions: e.target.value })}
                      placeholder="e.g., Gate 2, ask for Chef Raj"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {!editingId && (
                  <>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="text-xs font-semibold text-slate-600">
                        Capture Live GPS for Direct Google Maps Navigation
                      </p>
                      <LiveGpsButton location={gps} onCapture={(loc) => setGps(loc)} />
                    </div>

                    <label className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isPriorityPickup}
                        onChange={(e) =>
                          setForm({ ...form, isPriorityPickup: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <div className="text-sm">
                        <span className="font-semibold text-slate-900">
                          Request Priority Volunteer Pickup (₹
                          {Number(form.quantityServings) > 40 ? 100 : 50})
                        </span>
                        <p className="text-xs text-slate-600">
                          Highlights your batch with a Paid Pickup badge on the Volunteer board.
                        </p>
                      </div>
                    </label>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Food Photo (Optional)
                      </label>
                      <label className="flex items-center gap-2 border border-dashed border-slate-300 rounded-xl p-3 cursor-pointer hover:border-emerald-500">
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                        <span className="text-sm text-slate-600">
                          {imageFile ? imageFile.name : 'Upload an image of the surplus food'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={submitting || !user?.isVerified}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
                >
                  <PlusCircle className="w-4 h-4" />
                  {submitting
                    ? 'Submitting...'
                    : editingId
                    ? 'Update Listing'
                    : 'Publish Surplus Food'}
                </button>
              </form>
            </div>
          )}

          {/* MY LISTINGS & PICKUP OTPs */}
          {activeTab === 'listings' && (
            <div className="space-y-4">
              {listings.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
                  <p className="text-slate-500">You haven&apos;t posted any food listings yet.</p>
                </div>
              ) : (
                listings.map((item) => {
                  const isUnclaimed =
                    item.status === 'available' &&
                    item.remainingServings === item.quantityServings;
                  return (
                    <div
                      key={item._id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex gap-4">
                          {item.imageUrl && (
                            <img
                              src={getMediaUrl(item.imageUrl)}
                              alt={item.title}
                              className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                            />
                          )}
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-slate-900">{item.title}</h3>
                              <span
                                className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${
                                  STATUS_COLORS[item.status]
                                }`}
                              >
                                {item.status.replace('_', ' ')}
                              </span>
                              {item.priorityFeePaid && (
                                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-semibold">
                                  Paid Pickup
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-600 mt-1">
                              {item.remainingServings} / {item.quantityServings} servings remaining
                              • {item.dietaryType} • {item.category}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {formatFullAddress(item.pickupAddress)} •{' '}
                              {formatCountdown(item.expiresAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {item.status === 'expired' && item.isCompostEligible && (
                            <button
                              onClick={() => handleConvertToCompost(item)}
                              className="px-3.5 py-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold hover:bg-teal-100"
                            >
                              List on Compost Marketplace
                            </button>
                          )}
                          {isUnclaimed && (
                            <>
                              <button
                                onClick={() => handleEditClick(item)}
                                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                                title="Edit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleCancelListing(item._id)}
                                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                title="Cancel Listing"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Associated Claims & Pickup OTP */}
                      {item.donations?.length > 0 && (
                        <div className="border-t border-slate-100 pt-3 space-y-2">
                          <p className="text-xs font-semibold text-slate-500 uppercase">
                            Active Claims & Handover OTPs
                          </p>
                          {item.donations.map((don) => {
                            const liveLoc = liveVolunteerLocs[don._id] || (don.volunteerLiveLocation?.lat ? don.volunteerLiveLocation : null);
                            return (
                              <div
                                key={don._id}
                                className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 rounded-xl p-3 text-sm"
                              >
                                <div>
                                  <span className="font-semibold text-slate-900">
                                    {don.ngoId?.name}
                                  </span>{' '}
                                  claimed <strong>{don.claimedServings}</strong> servings
                                  <span className="ml-2 text-xs text-slate-500">
                                    (Status: {don.status.replace('_', ' ')})
                                  </span>
                                  {don.volunteerId && (
                                    <p className="text-xs text-slate-600 mt-0.5">
                                      Volunteer: {don.volunteerId.name} ({don.volunteerId.phone})
                                    </p>
                                  )}
                                  {liveLoc?.lat && (
                                    <a
                                      href={`https://www.google.com/maps/dir/?api=1&destination=${liveLoc.lat},${liveLoc.lng}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline mt-1"
                                    >
                                      <Navigation className="w-3 h-3" />
                                      Track Volunteer Live ({liveLoc.lat}, {liveLoc.lng})
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                                {don.status === 'assigned' && (
                                  <div className="flex items-center gap-2 bg-amber-100 border border-amber-300 text-amber-900 px-3 py-1.5 rounded-lg font-mono font-bold text-sm">
                                    <KeyRound className="w-4 h-4" />
                                    Pickup OTP: {don.pickupOTP}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* IMPACT CERTIFICATES */}
          {activeTab === 'certificates' && (
            <div className="space-y-6">
              {selectedCert ? (
                <div className="bg-white rounded-2xl border-4 border-emerald-600 p-8 sm:p-12 max-w-3xl mx-auto text-center space-y-5 shadow-lg">
                  <div className="flex justify-center">
                    <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Leaf className="w-8 h-8" />
                    </div>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                    Certificate of Appreciation
                  </p>
                  <h2 className="text-3xl font-extrabold text-slate-900">{user?.name}</h2>
                  <p className="text-slate-600 max-w-xl mx-auto leading-relaxed">
                    In recognition of your generous contribution of{' '}
                    <strong className="text-slate-900">
                      {selectedCert.claimedServings} meals
                    </strong>{' '}
                    ({selectedCert.listingId?.title}) delivered to{' '}
                    <strong className="text-slate-900">{selectedCert.ngoId?.name}</strong>, saving
                    approximately{' '}
                    <strong>{(selectedCert.claimedServings * 0.4).toFixed(1)} kg</strong> of food
                    from landfill waste.
                  </p>
                  <p className="text-xs text-slate-400">
                    Delivered on {new Date(selectedCert.deliveredAt).toLocaleDateString()} •
                    Certificate ID: {selectedCert._id}
                  </p>
                  <div className="no-print pt-4 flex justify-center gap-3">
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                    >
                      <Printer className="w-4 h-4" />
                      Print / Save PDF
                    </button>
                    <button
                      onClick={() => setSelectedCert(null)}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Back to List
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                  <h2 className="font-bold text-slate-900 mb-4">
                    Completed Donations — Appreciation Certificates
                  </h2>
                  {impact.completedDonations.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Certificates are generated automatically once a donation is delivered.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {impact.completedDonations.map((d) => (
                        <div
                          key={d._id}
                          className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {d.listingId?.title} ({d.claimedServings} meals)
                            </p>
                            <p className="text-xs text-slate-500">
                              Delivered to {d.ngoId?.name} on{' '}
                              {new Date(d.deliveredAt).toLocaleDateString()}
                            </p>
                          </div>
                          <button
                            onClick={() => setSelectedCert(d)}
                            className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                          >
                            View Certificate
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <DemoPaymentModal
        isOpen={Boolean(priorityCheckout)}
        onClose={() => {
          setPriorityCheckout(null);
          navigate('/donor/listings');
        }}
        onSuccess={() => {
          loadData();
        }}
        title="Priority Volunteer Pickup Fee"
        amountInr={priorityCheckout?.fee || 50}
        platformFeeNote="Flat logistics priority fee (₹50 small / ₹100 large batch)."
        paymentPayload={{
          type: 'delivery_fee',
          relatedEntityId: priorityCheckout?.listingId,
        }}
      />
    </DashboardLayout>
  );
};

export default DonorDashboard;
