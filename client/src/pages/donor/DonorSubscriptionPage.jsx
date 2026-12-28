import { useEffect, useState, useCallback } from 'react';
import { Check, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import DemoPaymentModal from '../../components/DemoPaymentModal';
import { getNavItemsForRole } from '../../utils/navItems';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    priceInr: 0,
    desc: 'For occasional food donors and small kitchens.',
    features: [
      'Basic surplus food posting',
      'Standard volunteer pickup matching',
      'Basic impact metrics',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    priceInr: 999,
    popular: true,
    desc: 'For active restaurants, bakeries, and caterers.',
    features: [
      'Automated waste analytics & trends',
      'Priority NGO matching alerts',
      'Downloadable tax & impact certificates',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    priceInr: 2999,
    desc: 'For hotel chains, corporate campuses, and event venues.',
    features: [
      'Unlimited event surplus postings',
      'Monthly ESG / CSR compliance reports',
      'Dedicated logistics & account support',
    ],
  },
];

const DonorSubscriptionPage = () => {
  const { refreshUser } = useAuth();
  const [subInfo, setSubInfo] = useState({ currentPlan: 'free', expiresAt: null, subscriptions: [] });
  const [selectedPlan, setSelectedPlan] = useState(null);

  const loadSubscription = useCallback(async () => {
    try {
      const { data } = await api.get('/subscriptions/my');
      setSubInfo(data);
    } catch {
      toast.error('Failed to load subscription details');
    }
  }, []);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  const handleDowngradeFree = async () => {
    try {
      await api.post('/subscriptions/cancel');
      toast.success('Switched to Free plan');
      await Promise.all([loadSubscription(), refreshUser()]);
    } catch {
      toast.error('Failed to switch plan');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsForRole('donor')} title="Donor SaaS Subscription">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Current Active Plan</p>
            <p className="font-bold text-slate-900 uppercase">{subInfo.currentPlan}</p>
          </div>
        </div>
        {subInfo.expiresAt && (
          <p className="text-xs text-slate-500">
            Renews / Expires on {new Date(subInfo.expiresAt).toLocaleDateString()}
          </p>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const isCurrent = subInfo.currentPlan === plan.id;
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 border flex flex-col justify-between shadow-sm ${
                plan.popular ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg text-slate-900">{plan.name}</h3>
                  {plan.popular && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      POPULAR
                    </span>
                  )}
                </div>
                <p className="text-3xl font-extrabold text-slate-900 mt-3">
                  ₹{plan.priceInr}
                  <span className="text-sm font-normal text-slate-500">/month</span>
                </p>
                <p className="text-xs text-slate-500 mt-2">{plan.desc}</p>
                <ul className="mt-5 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                {isCurrent ? (
                  <button
                    disabled
                    className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-500 text-sm font-semibold"
                  >
                    Current Plan
                  </button>
                ) : plan.priceInr === 0 ? (
                  <button
                    onClick={handleDowngradeFree}
                    className="w-full py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                  >
                    Switch to Free
                  </button>
                ) : (
                  <button
                    onClick={() => setSelectedPlan(plan)}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                  >
                    Upgrade to {plan.name}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <DemoPaymentModal
        isOpen={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        onSuccess={async () => {
          await Promise.all([loadSubscription(), refreshUser()]);
        }}
        title={selectedPlan ? `Upgrade to ${selectedPlan.name} Plan` : ''}
        amountInr={selectedPlan?.priceInr || 0}
        platformFeeNote="Monthly SaaS subscription (Demo Simulation)."
        paymentPayload={{
          type: 'saas_subscription',
          plan: selectedPlan?.id,
          billingCycle: 'monthly',
        }}
      />
    </DashboardLayout>
  );
};

export default DonorSubscriptionPage;
