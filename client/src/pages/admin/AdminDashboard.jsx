import { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Download,
  CheckCircle,
  XCircle,
  Search,
  Flag,
  ExternalLink,
  Recycle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';
import { getNavItemsForRole } from '../../utils/navItems';
import { STATUS_COLORS, getMediaUrl, formatFullAddress } from '../../utils/formatters';

const PIE_COLORS = ['#059669', '#f59e0b', '#0ea5e9', '#8b5cf6'];

const AdminDashboard = () => {
  const location = useLocation();

  const [analytics, setAnalytics] = useState({
    kpis: {
      totalUsers: 0,
      pendingVerifications: 0,
      activeDonations: 0,
      mealsDelivered: 0,
      wasteDivertedKg: 0,
      expiredRate: 0,
    },
    monthlyTrend: [],
    categoryBreakdown: [],
  });
  const [verifications, setVerifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [donations, setDonations] = useState([]);
  const [compost, setCompost] = useState({ compostListings: [], partners: [] });
  const [revenue, setRevenue] = useState({
    kpis: {
      totalRevenueInr: 0,
      totalPlatformCommissionInr: 0,
      byStream: { monetary_donation: 0, delivery_fee: 0, saas_subscription: 0, compost_order: 0 },
      transactionCount: 0,
    },
    streamChartData: [],
    transactions: [],
  });
  const [txnSearch, setTxnSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const activeTab = location.pathname.includes('/verifications')
    ? 'verifications'
    : location.pathname.includes('/users')
    ? 'users'
    : location.pathname.includes('/donations')
    ? 'donations'
    : location.pathname.includes('/compost')
    ? 'compost'
    : location.pathname.includes('/revenue')
    ? 'revenue'
    : 'analytics';

  const loadAll = useCallback(async () => {
    try {
      const [anaRes, verRes, donRes, compRes, revRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/verifications'),
        api.get('/admin/donations'),
        api.get('/admin/compost'),
        api.get('/admin/revenue'),
      ]);
      setAnalytics(anaRes.data);
      setVerifications(verRes.data.users || []);
      setDonations(donRes.data.donations || []);
      setCompost(compRes.data);
      setRevenue(revRes.data);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users', {
        params: { search: userSearch, role: userRoleFilter },
      });
      setUsers(data.users || []);
    } catch {
      toast.error('Failed to load users');
    }
  }, [userSearch, userRoleFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleVerification = async (id, status) => {
    try {
      await api.patch(`/admin/verifications/${id}`, { status });
      toast.success(`Account ${status}`);
      loadAll();
      loadUsers();
    } catch {
      toast.error('Failed to update verification');
    }
  };

  const handleToggleSuspend = async (id) => {
    try {
      const { data } = await api.patch(`/admin/users/${id}/suspend`);
      toast.success(data.message);
      loadUsers();
    } catch {
      toast.error('Failed to update user status');
    }
  };

  const handleFlagDonation = async (id, currentFlag) => {
    try {
      await api.patch(`/admin/donations/${id}/flag`, {
        isFlagged: !currentFlag,
        flagReason: !currentFlag ? 'Overdue pickup flagged by Admin' : '',
      });
      toast.success(!currentFlag ? 'Donation flagged' : 'Flag removed');
      loadAll();
    } catch {
      toast.error('Failed to update flag');
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get('/admin/export-csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'smart-food-impact-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error('Failed to export CSV');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsForRole('admin')} title="Admin Control Console">
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  <Download className="w-4 h-4" />
                  Export Impact CSV
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Users', value: analytics.kpis.totalUsers },
                  { label: 'Pending Approvals', value: analytics.kpis.pendingVerifications },
                  { label: 'Active Donations', value: analytics.kpis.activeDonations },
                  { label: 'Meals Delivered', value: analytics.kpis.mealsDelivered },
                  { label: 'Waste Diverted', value: `${analytics.kpis.wasteDivertedKg} kg` },
                  { label: 'Expired Rate', value: `${analytics.kpis.expiredRate}%` },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm"
                  >
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <h2 className="font-bold text-slate-900 mb-4">Monthly Meals Delivered</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="meals" fill="#059669" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <h2 className="font-bold text-slate-900 mb-4">Surplus by Food Category</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.categoryBreakdown}
                          dataKey="servings"
                          nameKey="name"
                          outerRadius={90}
                          label
                        >
                          {analytics.categoryBreakdown.map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VERIFICATION QUEUE */}
          {activeTab === 'verifications' && (
            <div className="space-y-4">
              {verifications.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
                  No pending Donor or NGO verification requests.
                </div>
              ) : (
                verifications.map((u) => (
                  <div
                    key={u._id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900">{u.name}</h3>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold uppercase">
                          {u.role}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        {u.email} • {u.phone} • {formatFullAddress(u)}
                      </p>
                      {u.verificationDocUrl && (
                        <a
                          href={getMediaUrl(u.verificationDocUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline mt-2"
                        >
                          Preview Verification Document <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleVerification(u._id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleVerification(u._id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* USER MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Search users by name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="all">All Roles</option>
                  <option value="donor">Donors</option>
                  <option value="ngo">NGOs</option>
                  <option value="volunteer">Volunteers</option>
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Verification</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-5 py-3.5 uppercase text-xs font-semibold">{u.role}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full border ${
                              STATUS_COLORS[u.verificationStatus]
                            }`}
                          >
                            {u.verificationStatus}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {u.isSuspended ? (
                            <span className="text-xs font-semibold text-rose-600">Suspended</span>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-600">Active</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            onClick={() => handleToggleSuspend(u._id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                              u.isSuspended
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {u.isSuspended ? 'Reactivate' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DONATIONS MONITOR */}
          {activeTab === 'donations' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3">Food Listing</th>
                    <th className="px-5 py-3">Donor → NGO</th>
                    <th className="px-5 py-3">Servings</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donations.map((d) => (
                    <tr key={d._id} className={d.isFlagged ? 'bg-rose-50/40' : ''}>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {d.listingId?.title || 'N/A'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {d.donorId?.name} → {d.ngoId?.name}
                      </td>
                      <td className="px-5 py-3.5">{d.claimedServings}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full border ${
                            STATUS_COLORS[d.status]
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => handleFlagDonation(d._id, d.isFlagged)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                            d.isFlagged
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600'
                          }`}
                        >
                          <Flag className="w-3.5 h-3.5" />
                          {d.isFlagged ? 'Flagged' : 'Flag Overdue'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* COMPOST / BIO-GAS DIRECTORY */}
          {activeTab === 'compost' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Recycle className="w-5 h-5 text-emerald-600" />
                  <h2 className="font-bold text-slate-900">
                    Compost & Bio-Gas Redirection Partners
                  </h2>
                </div>
                <div className="space-y-3">
                  {compost.partners.map((p) => (
                    <div key={p.id} className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200">
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                        {p.type} • Capacity: {p.capacityPerDayKg} kg/day
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {p.address} • {p.phone}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="font-bold text-slate-900">
                  Expired / Compost-Eligible Batches ({compost.compostListings.length})
                </h2>
                {compost.compostListings.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No expired batches pending compost redirection.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {compost.compostListings.map((l) => (
                      <div key={l._id} className="p-3.5 rounded-xl border border-slate-200 text-sm">
                        <p className="font-semibold text-slate-900">{l.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {l.remainingServings} servings • Donor: {l.donorId?.name} (
                          {formatFullAddress(l.pickupAddress)})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* REVENUE & PAYMENTS */}
          {activeTab === 'revenue' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Demo Revenue', value: `₹${revenue.kpis.totalRevenueInr}` },
                  { label: 'Platform Commission', value: `₹${revenue.kpis.totalPlatformCommissionInr}` },
                  { label: 'Monetary Donations', value: `₹${revenue.kpis.byStream.monetary_donation || 0}` },
                  { label: 'Delivery Fees', value: `₹${revenue.kpis.byStream.delivery_fee || 0}` },
                  { label: 'SaaS Subscriptions', value: `₹${revenue.kpis.byStream.saas_subscription || 0}` },
                  { label: 'Compost Orders', value: `₹${revenue.kpis.byStream.compost_order || 0}` },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm"
                  >
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="text-xl font-extrabold text-slate-900 mt-1">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h2 className="font-bold text-slate-900 mb-4">Revenue Breakdown by Stream (₹)</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenue.streamChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="amount" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Search by Receipt #, Transaction ID, or User..."
                      value={txnSearch}
                      onChange={(e) => setTxnSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    onClick={() => {
                      const headers = [
                        'Receipt',
                        'TransactionID',
                        'Type',
                        'User',
                        'Method',
                        'AmountINR',
                        'PlatformFeeINR',
                        'Status',
                        'Date',
                      ];
                      const rows = revenue.transactions.map((t) => [
                        t.receiptNumber,
                        t.demoTransactionId,
                        t.type,
                        t.donorName || t.userId?.name || 'Anonymous',
                        t.paymentMethod,
                        t.amountInr,
                        t.platformFeeInr,
                        t.status,
                        new Date(t.createdAt).toISOString(),
                      ]);
                      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'demo-revenue-transactions.csv';
                      a.click();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    <Download className="w-4 h-4" />
                    Export Transactions CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Receipt #</th>
                        <th className="px-4 py-3">Transaction ID</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Method</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Fee</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {revenue.transactions
                        .filter((t) => {
                          if (!txnSearch) return true;
                          const q = txnSearch.toLowerCase();
                          return (
                            t.receiptNumber?.toLowerCase().includes(q) ||
                            t.demoTransactionId?.toLowerCase().includes(q) ||
                            t.donorName?.toLowerCase().includes(q) ||
                            t.userId?.name?.toLowerCase().includes(q)
                          );
                        })
                        .map((t) => (
                          <tr key={t._id}>
                            <td className="px-4 py-3 font-mono text-xs">{t.receiptNumber}</td>
                            <td className="px-4 py-3 font-mono text-xs">{t.demoTransactionId}</td>
                            <td className="px-4 py-3 text-xs">{t.type.replace('_', ' ')}</td>
                            <td className="px-4 py-3 text-xs">
                              {t.donorName || t.userId?.name || 'Anonymous'}
                            </td>
                            <td className="px-4 py-3 text-xs uppercase">
                              {t.paymentMethod.replace('demo_', '')}
                            </td>
                            <td className="px-4 py-3 font-bold">₹{t.amountInr}</td>
                            <td className="px-4 py-3 text-xs">₹{t.platformFeeInr}</td>
                            <td className="px-4 py-3">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold uppercase">
                                {t.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {new Date(t.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
