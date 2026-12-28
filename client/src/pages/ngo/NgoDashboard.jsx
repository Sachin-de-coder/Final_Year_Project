import { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, KeyRound, Star, Megaphone, CheckCircle2, Navigation, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import AddressContactCard from '../../components/AddressContactCard';
import { getNavItemsForRole } from '../../utils/navItems';
import { STATUS_COLORS, formatCountdown, getMediaUrl, formatFullAddress } from '../../utils/formatters';

const NgoDashboard = () => {
  const { user, socket } = useAuth();
  const location = useLocation();

  const [listings, setListings] = useState([]);
  const [claims, setClaims] = useState([]);
  const [urgentNeeds, setUrgentNeeds] = useState([]);
  const [liveVolunteerLocs, setLiveVolunteerLocs] = useState({});
  const [filters, setFilters] = useState({
    city: user?.city || '',
    pincode: '',
    diet: 'all',
    category: 'all',
  });
  const [loading, setLoading] = useState(true);

  const [claimTarget, setClaimTarget] = useState(null);
  const [claimServings, setClaimServings] = useState(1);
  const [claimedSuccessInfo, setClaimedSuccessInfo] = useState(null);

  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    foodQualityScore: 5,
    comments: '',
  });

  const [needForm, setNeedForm] = useState({
    title: '',
    description: '',
    servingsNeeded: 30,
    dietaryType: 'veg',
    neededBy: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString().slice(0, 16),
    city: user?.city || '',
    pincode: user?.pincode || '',
    contactPhone: user?.phone || '',
  });

  const activeTab = location.pathname.includes('/claims')
    ? 'claims'
    : location.pathname.includes('/urgent')
    ? 'urgent'
    : 'feed';

  const loadFeed = useCallback(async () => {
    try {
      const { data } = await api.get('/listings', { params: filters });
      setListings(data.listings || []);
    } catch {
      toast.error('Failed to load food feed');
    }
  }, [filters]);

  const loadClaimsAndNeeds = useCallback(async () => {
    try {
      const [claimsRes, needsRes] = await Promise.all([
        api.get('/donations/my-claims'),
        api.get('/urgent-needs?mine=true'),
      ]);
      setClaims(claimsRes.data.donations || []);
      setUrgentNeeds(needsRes.data.urgentNeeds || []);
    } catch {
      toast.error('Failed to load NGO records');
    }
  }, []);

  useEffect(() => {
    Promise.all([loadFeed(), loadClaimsAndNeeds()]).finally(() => setLoading(false));
  }, [loadFeed, loadClaimsAndNeeds]);

  useEffect(() => {
    if (!socket) return;
    socket.on('listing_created', loadFeed);
    socket.on('donation_updated', () => {
      loadFeed();
      loadClaimsAndNeeds();
    });
    socket.on('location:updated', (payload) => {
      if (payload?.donationId) {
        setLiveVolunteerLocs((prev) => ({
          ...prev,
          [payload.donationId]: payload,
        }));
      }
    });
    return () => {
      socket.off('listing_created', loadFeed);
      socket.off('donation_updated');
      socket.off('location:updated');
    };
  }, [socket, loadFeed, loadClaimsAndNeeds]);

  // Join active claim rooms for live volunteer GPS
  useEffect(() => {
    if (!socket || claims.length === 0) return;
    claims.forEach((c) => {
      if (['assigned', 'picked_up'].includes(c.status)) {
        socket.emit('join:donation', c._id);
      }
    });
  }, [socket, claims]);

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/donations/claim', {
        listingId: claimTarget._id,
        claimedServings: Number(claimServings),
      });
      toast.success('Food claimed! Donor contact & navigation details unlocked.');
      setClaimTarget(null);
      setClaimedSuccessInfo(data.donation);
      loadFeed();
      loadClaimsAndNeeds();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Claim failed');
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/feedback', {
        donationId: feedbackTarget._id,
        ...feedbackForm,
      });
      toast.success('Feedback submitted!');
      setFeedbackTarget(null);
      loadClaimsAndNeeds();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback');
    }
  };

  const handleCreateUrgentNeed = async (e) => {
    e.preventDefault();
    try {
      await api.post('/urgent-needs', needForm);
      toast.success('Urgent need broadcasted to donors!');
      setNeedForm({ ...needForm, title: '', description: '' });
      loadClaimsAndNeeds();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post urgent need');
    }
  };

  const handleFulfillNeed = async (id) => {
    try {
      await api.patch(`/urgent-needs/${id}`, { status: 'fulfilled' });
      toast.success('Marked as fulfilled');
      loadClaimsAndNeeds();
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsForRole('ngo')} title="NGO / Receiver Portal">
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* CITY / PINCODE SEARCH FEED */}
          {activeTab === 'feed' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Filter by City (e.g. Bengaluru)"
                    value={filters.city}
                    onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Pincode (e.g. 560038)"
                  value={filters.pincode}
                  onChange={(e) =>
                    setFilters({ ...filters, pincode: e.target.value.replace(/\D/g, '') })
                  }
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={filters.diet}
                  onChange={(e) => setFilters({ ...filters, diet: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="all">All Diets</option>
                  <option value="veg">Veg</option>
                  <option value="vegan">Vegan</option>
                  <option value="non-veg">Non-Veg</option>
                </select>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="all">All Categories</option>
                  <option value="cooked">Cooked</option>
                  <option value="bakery">Bakery</option>
                  <option value="packaged">Packaged</option>
                  <option value="raw">Raw Produce</option>
                </select>
              </div>

              {listings.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
                  No available surplus food found matching your filters. Try clearing the city or
                  pincode filter.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {listings.map((item) => (
                    <div
                      key={item._id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
                    >
                      {item.imageUrl && (
                        <img
                          src={getMediaUrl(item.imageUrl)}
                          alt={item.title}
                          className="h-40 w-full object-cover"
                        />
                      )}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              {item.dietaryType} • {item.category}
                            </span>
                            <span className="text-xs font-medium text-amber-600">
                              {formatCountdown(item.expiresAt)}
                            </span>
                          </div>
                          <h3 className="font-bold text-slate-900 mt-2">{item.title}</h3>
                          <p className="text-xs text-slate-500 mt-1">
                            By {item.donorId?.name} • {item.pickupAddress?.city} (
                            {item.pickupAddress?.pincode})
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatFullAddress(item.pickupAddress)}
                          </p>
                          <p className="text-sm font-semibold text-emerald-700 mt-2">
                            {item.remainingServings} servings available
                          </p>
                        </div>
                        <button
                          disabled={!user?.isVerified}
                          onClick={() => {
                            setClaimTarget(item);
                            setClaimServings(item.remainingServings);
                          }}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Claim Food
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY CLAIMS & DELIVERY OTPs */}
          {activeTab === 'claims' && (
            <div className="space-y-4">
              {claims.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
                  You haven&apos;t claimed any food yet.
                </div>
              ) : (
                claims.map((c) => {
                  const liveLoc =
                    liveVolunteerLocs[c._id] ||
                    (c.volunteerLiveLocation?.lat ? c.volunteerLiveLocation : null);
                  return (
                    <div
                      key={c._id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-900">{c.listingId?.title}</h3>
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${
                                STATUS_COLORS[c.status]
                              }`}
                            >
                              {c.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 mt-1">
                            {c.claimedServings} servings from <strong>{c.donorId?.name}</strong>
                          </p>
                          {c.volunteerId && (
                            <p className="text-xs text-slate-500 mt-1">
                              Volunteer: {c.volunteerId.name} ({c.volunteerId.phone})
                            </p>
                          )}
                          {liveLoc?.lat && (
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${liveLoc.lat},${liveLoc.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline mt-1"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              Live Volunteer Location ({liveLoc.lat}, {liveLoc.lng})
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          {['assigned', 'picked_up'].includes(c.status) && (
                            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2 rounded-xl font-mono font-bold text-sm">
                              <KeyRound className="w-4 h-4" />
                              Delivery OTP: {c.deliveryOTP}
                            </div>
                          )}
                          {c.status === 'delivered' && !c.hasFeedback && (
                            <button
                              onClick={() => setFeedbackTarget(c)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600"
                            >
                              <Star className="w-4 h-4" />
                              Rate Food Quality
                            </button>
                          )}
                          {c.hasFeedback && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                              <CheckCircle2 className="w-4 h-4" />
                              Feedback Submitted
                            </span>
                          )}
                        </div>
                      </div>

                      <AddressContactCard
                        title="Donor Pickup Contact & Navigation"
                        name={c.donorId?.name}
                        address={c.pickupAddress}
                        phone={c.donorPhone || c.donorId?.phone}
                        instructions={c.listingId?.pickupInstructions}
                        location={c.pickupLocation}
                      />
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* URGENT NEEDS BOARD */}
          {activeTab === 'urgent' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <Megaphone className="w-5 h-5 text-amber-500" />
                  <h2 className="font-bold text-slate-900">Broadcast Urgent Requirement</h2>
                </div>
                <form onSubmit={handleCreateUrgentNeed} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                    <input
                      type="text"
                      required
                      value={needForm.title}
                      onChange={(e) => setNeedForm({ ...needForm, title: e.target.value })}
                      placeholder="e.g., Need 40 veg meals by 8 PM"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Servings Needed
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={needForm.servingsNeeded}
                        onChange={(e) =>
                          setNeedForm({ ...needForm, servingsNeeded: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Dietary Preference
                      </label>
                      <select
                        value={needForm.dietaryType}
                        onChange={(e) => setNeedForm({ ...needForm, dietaryType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      >
                        <option value="veg">Veg</option>
                        <option value="vegan">Vegan</option>
                        <option value="non-veg">Non-Veg</option>
                        <option value="any">Any</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                      <input
                        type="text"
                        value={needForm.city}
                        onChange={(e) => setNeedForm({ ...needForm, city: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={needForm.contactPhone}
                        onChange={(e) => setNeedForm({ ...needForm, contactPhone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Needed By *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={needForm.neededBy}
                      onChange={(e) => setNeedForm({ ...needForm, neededBy: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!user?.isVerified}
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600 disabled:opacity-50"
                  >
                    Notify Donors
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                <h2 className="font-bold text-slate-900">Your Urgent Requests</h2>
                {urgentNeeds.length === 0 ? (
                  <p className="text-sm text-slate-500">No urgent requests posted yet.</p>
                ) : (
                  urgentNeeds.map((n) => (
                    <div
                      key={n._id}
                      className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-500">
                          {n.servingsNeeded} {n.dietaryType} servings • Status: {n.status}
                        </p>
                      </div>
                      {n.status === 'open' && (
                        <button
                          onClick={() => handleFulfillNeed(n._id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                        >
                          Mark Fulfilled
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Claim Modal */}
      {claimTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleClaimSubmit}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Claim {claimTarget.title}</h3>
            <p className="text-sm text-slate-600">
              Available: <strong>{claimTarget.remainingServings}</strong> servings. Enter how many
              servings your NGO needs:
            </p>
            <input
              type="number"
              min={1}
              max={claimTarget.remainingServings}
              required
              value={claimServings}
              onChange={(e) => setClaimServings(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClaimTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Confirm Claim
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Post-Claim Donor Contact & Google Maps Modal */}
      {claimedSuccessInfo && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-xl">
            <h3 className="font-bold text-lg text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Claim Confirmed! Donor Contact Unlocked
            </h3>
            <AddressContactCard
              title="Pickup From Donor"
              name={claimedSuccessInfo.donorId?.name}
              address={claimedSuccessInfo.pickupAddress}
              phone={claimedSuccessInfo.donorPhone}
              instructions={claimedSuccessInfo.listingId?.pickupInstructions}
              location={claimedSuccessInfo.pickupLocation}
            />
            <button
              onClick={() => setClaimedSuccessInfo(null)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleFeedbackSubmit}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Rate Donation</h3>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Overall Rating (1-5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={feedbackForm.rating}
                onChange={(e) => setFeedbackForm({ ...feedbackForm, rating: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Food Quality Score (1-5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={feedbackForm.foodQualityScore}
                onChange={(e) =>
                  setFeedbackForm({ ...feedbackForm, foodQualityScore: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Comments</label>
              <textarea
                rows={3}
                value={feedbackForm.comments}
                onChange={(e) => setFeedbackForm({ ...feedbackForm, comments: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

export default NgoDashboard;
