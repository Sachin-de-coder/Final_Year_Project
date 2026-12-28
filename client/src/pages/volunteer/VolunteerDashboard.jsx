import { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Truck, Trophy, KeyRound, CheckCircle2, Clock, Navigation } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import AddressContactCard from '../../components/AddressContactCard';
import { getNavItemsForRole } from '../../utils/navItems';
import { STATUS_COLORS, formatCountdown } from '../../utils/formatters';

const VolunteerDashboard = () => {
  const { user, refreshUser, socket } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [otpInputs, setOtpInputs] = useState({});
  const [sharingId, setSharingId] = useState(null);
  const watchRef = useRef(null);
  const [loading, setLoading] = useState(true);

  const activeTab = location.pathname.includes('/active')
    ? 'active'
    : location.pathname.includes('/leaderboard')
    ? 'leaderboard'
    : 'tasks';

  const loadData = useCallback(async () => {
    try {
      const [tasksRes, delRes, lbRes] = await Promise.all([
        api.get('/donations/available-tasks'),
        api.get('/donations/my-deliveries'),
        api.get('/donations/leaderboard'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setDeliveries(delRes.data.deliveries || []);
      setLeaderboard(lbRes.data.leaderboard || []);
    } catch {
      toast.error('Failed to load volunteer data');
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
    return () => socket.off('donation_updated', loadData);
  }, [socket, loadData]);

  useEffect(() => {
    return () => {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, []);

  const stopLiveSharing = () => {
    if (watchRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setSharingId(null);
  };

  const toggleShareLiveLocation = (donationId) => {
    if (sharingId === donationId) {
      stopLiveSharing();
      toast('Live location sharing paused');
      return;
    }

    if (!navigator.geolocation) {
      toast.error('Browser Geolocation is not supported');
      return;
    }

    stopLiveSharing();
    if (socket) socket.emit('join:donation', donationId);

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        if (socket) {
          socket.emit('location:update', {
            donationId,
            role: 'volunteer',
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            timestamp: new Date().toISOString(),
          });
        }
      },
      () => {
        toast.error('Unable to access live GPS. Check browser location permissions.');
        stopLiveSharing();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    watchRef.current = id;
    setSharingId(donationId);
    toast.success('Sharing live GPS location with Donor & NGO!');
  };

  const handleAccept = async (id) => {
    try {
      await api.post(`/donations/${id}/accept`);
      toast.success('Delivery task accepted! Contact & Google Maps links unlocked.');
      await loadData();
      navigate('/volunteer/active');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept task');
    }
  };

  const handleVerifyPickup = async (id) => {
    const otp = otpInputs[`pickup_${id}`];
    if (!otp) return toast.error('Enter Pickup OTP from Donor');
    try {
      const { data } = await api.post(`/donations/${id}/verify-pickup`, { otp });
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid Pickup OTP');
    }
  };

  const handleVerifyDelivery = async (id) => {
    const otp = otpInputs[`delivery_${id}`];
    if (!otp) return toast.error('Enter Delivery OTP from NGO');
    try {
      const { data } = await api.post(`/donations/${id}/verify-delivery`, { otp });
      toast.success(data.message);
      if (sharingId === id) stopLiveSharing();
      await Promise.all([loadData(), refreshUser()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid Delivery OTP');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsForRole('volunteer')} title="Volunteer Delivery Portal">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Reward Points</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{user?.points || 0}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Deliveries Completed</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {user?.deliveriesCompleted || 0}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Meals Transported</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">
            {user?.mealsTransported || 0}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* AVAILABLE TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              {tasks.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
                  No unassigned delivery tasks available right now.
                </div>
              ) : (
                tasks.map((t) => (
                  <div
                    key={t._id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900">{t.listingId?.title}</h3>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          {t.claimedServings} servings
                        </span>
                        {t.isPriorityPickup && (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Paid Pickup (₹{t.deliveryFeeInr})
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">
                        <strong>Pickup:</strong> {t.donorId?.name} — {t.pickupAddress?.city} (
                        {t.pickupAddress?.pincode})
                      </p>
                      <p className="text-sm text-slate-600">
                        <strong>Drop-off:</strong> {t.ngoId?.name} — {t.dropAddress?.city} (
                        {t.dropAddress?.pincode})
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 pt-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {formatCountdown(t.listingId?.expiresAt)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleAccept(t._id)}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 flex items-center gap-2"
                    >
                      <Truck className="w-4 h-4" />
                      Accept Task
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ACTIVE DELIVERIES & DUAL OTP */}
          {activeTab === 'active' && (
            <div className="space-y-6">
              {deliveries.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
                  You have no active or past deliveries. Accept a task to get started!
                </div>
              ) : (
                deliveries.map((d) => (
                  <div
                    key={d._id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-lg text-slate-900">{d.listingId?.title}</h3>
                        <p className="text-sm text-slate-600">
                          {d.claimedServings} servings • {d.donorId?.name} → {d.ngoId?.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {d.status !== 'delivered' && (
                          <button
                            type="button"
                            onClick={() => toggleShareLiveLocation(d._id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                              sharingId === d._id
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-50'
                            }`}
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            {sharingId === d._id ? 'Sharing Live GPS ✓' : 'Share Live Location'}
                          </button>
                        )}
                        <span
                          className={`text-xs px-3 py-1 rounded-full border font-semibold ${
                            STATUS_COLORS[d.status]
                          }`}
                        >
                          {d.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Status Timeline */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
                      <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                        1. Assigned
                      </div>
                      <div
                        className={`p-2 rounded-xl border ${
                          ['picked_up', 'delivered'].includes(d.status)
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        2. Picked Up
                      </div>
                      <div
                        className={`p-2 rounded-xl border ${
                          d.status === 'delivered'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        3. Delivered
                      </div>
                    </div>

                    {/* Side-by-side Pickup & Drop-off Contact Cards */}
                    {d.status !== 'delivered' && (
                      <div className="grid md:grid-cols-2 gap-4">
                        <AddressContactCard
                          title="Pickup (Donor)"
                          name={d.donorId?.name}
                          address={d.pickupAddress}
                          phone={d.donorPhone || d.donorId?.phone}
                          instructions={d.listingId?.pickupInstructions}
                          location={d.pickupLocation}
                          accentColor="amber"
                        />
                        <AddressContactCard
                          title="Drop-off (NGO / Orphanage)"
                          name={d.ngoId?.name}
                          address={d.dropAddress}
                          phone={d.ngoPhone || d.ngoId?.phone}
                          location={d.dropLocation}
                          accentColor="emerald"
                        />
                      </div>
                    )}

                    {/* Dual OTP Verification */}
                    {d.status === 'assigned' && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm text-amber-900">
                          <p className="font-semibold flex items-center gap-1.5">
                            <KeyRound className="w-4 h-4" />
                            Step 1: Enter Donor&apos;s Pickup OTP
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="6-digit OTP"
                            value={otpInputs[`pickup_${d._id}`] || ''}
                            onChange={(e) =>
                              setOtpInputs({ ...otpInputs, [`pickup_${d._id}`]: e.target.value })
                            }
                            className="px-3 py-2 rounded-xl border border-amber-300 text-sm font-mono w-32"
                          />
                          <button
                            onClick={() => handleVerifyPickup(d._id)}
                            className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700"
                          >
                            Confirm Pickup
                          </button>
                        </div>
                      </div>
                    )}

                    {d.status === 'picked_up' && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm text-emerald-900">
                          <p className="font-semibold flex items-center gap-1.5">
                            <KeyRound className="w-4 h-4" />
                            Step 2: Enter NGO&apos;s Delivery OTP
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="6-digit OTP"
                            value={otpInputs[`delivery_${d._id}`] || ''}
                            onChange={(e) =>
                              setOtpInputs({ ...otpInputs, [`delivery_${d._id}`]: e.target.value })
                            }
                            className="px-3 py-2 rounded-xl border border-emerald-300 text-sm font-mono w-32"
                          />
                          <button
                            onClick={() => handleVerifyDelivery(d._id)}
                            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                          >
                            Complete Delivery
                          </button>
                        </div>
                      </div>
                    )}

                    {d.status === 'delivered' && (
                      <div className="flex items-center gap-2 text-sm text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Delivered on {new Date(d.deliveredAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* LEADERBOARD */}
          {activeTab === 'leaderboard' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h2 className="font-bold text-slate-900">Top Food Rescue Volunteers</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3">Rank</th>
                      <th className="px-5 py-3">Volunteer</th>
                      <th className="px-5 py-3">Deliveries</th>
                      <th className="px-5 py-3">Meals Transported</th>
                      <th className="px-5 py-3">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboard.map((vol, idx) => (
                      <tr
                        key={vol._id}
                        className={vol._id === user?._id ? 'bg-emerald-50/60 font-semibold' : ''}
                      >
                        <td className="px-5 py-3.5">#{idx + 1}</td>
                        <td className="px-5 py-3.5 text-slate-900">{vol.name}</td>
                        <td className="px-5 py-3.5">{vol.deliveriesCompleted}</td>
                        <td className="px-5 py-3.5">{vol.mealsTransported}</td>
                        <td className="px-5 py-3.5 text-emerald-700 font-bold">{vol.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};

export default VolunteerDashboard;
