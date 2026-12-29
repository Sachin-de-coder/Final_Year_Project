import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  Utensils,
  Building2,
  Truck,
  ShieldCheck,
  ArrowRight,
  Recycle,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    mealsRescued: 0,
    wasteDivertedKg: 0,
    co2SavedKg: 0,
    activePartners: 0,
  });

  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/public-stats')
      .then(({ data }) => setStats(data))
      .catch((err) => {
        console.error('Failed to load landing stats:', err.userMessage || err.message);
      })
      .finally(() => setStatsLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Navbar */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Leaf className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">HarvestLink</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/donate"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
            >
              Donate Funds
            </Link>
            {user ? (
              <Link
                to={`/${user.role}`}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                >
                  Join Portal
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-700/60 border border-emerald-500/40 text-emerald-100 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Real-Time Surplus Food Rescue & Zero-Waste Logistics
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Turn Surplus Food Into <span className="text-amber-300">Shared Hope</span>, Not
              Landfill Waste.
            </h1>
            <p className="text-emerald-100/90 text-lg leading-relaxed max-w-xl">
              HarvestLink connects restaurants, caterers, and households with verified NGOs and
              volunteer couriers using geospatial matching, dual-OTP handover verification, and
              automated compost redirection.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/register?role=donor"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 text-slate-900 font-bold text-sm hover:bg-amber-300 transition-colors shadow-lg"
              >
                Donate Surplus Food
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register?role=ngo"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/25 text-white font-semibold text-sm hover:bg-white/20 transition-colors"
              >
                Register as NGO
              </Link>
              <Link
                to="/register?role=volunteer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/25 text-white font-semibold text-sm hover:bg-white/20 transition-colors"
              >
                Deliver as Volunteer
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600/80 border border-emerald-400/40 text-white font-semibold text-sm hover:bg-emerald-600 transition-colors"
              >
                Support with Funds
              </Link>
            </div>
          </div>

          {/* Live Stats Card Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-6">
              <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
                Meals Rescued
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold mt-2">{stats.mealsRescued}+</p>
              <p className="text-xs text-emerald-100/80 mt-1">Delivered safely to NGOs</p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-6">
              <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
                Waste Diverted
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold mt-2">{stats.wasteDivertedKg} kg</p>
              <p className="text-xs text-emerald-100/80 mt-1">Kept out of landfills</p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-6">
              <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
                CO₂ Prevented
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold mt-2">{stats.co2SavedKg} kg</p>
              <p className="text-xs text-emerald-100/80 mt-1">Estimated emissions saved</p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-6">
              <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
                Verified Partners
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold mt-2">{stats.activePartners}</p>
              <p className="text-xs text-emerald-100/80 mt-1">Donors & NGOs active</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">How HarvestLink Works</h2>
          <p className="text-slate-600 mt-2">
            An end-to-end accountable pipeline from surplus kitchen to community table.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Utensils,
              title: '1. Donors Post Surplus',
              desc: 'List prepared or packaged food with expiry timers, dietary tags, and live GPS.',
              color: 'bg-emerald-50 text-emerald-600',
            },
            {
              icon: Building2,
              title: '2. NGOs Claim Atomically',
              desc: 'Nearby verified NGOs filter by city/pincode and claim full or partial batches.',
              color: 'bg-amber-50 text-amber-600',
            },
            {
              icon: Truck,
              title: '3. Dual-OTP Delivery',
              desc: 'Volunteers accept tasks and verify Donor Pickup OTP & NGO Delivery OTP for full trust.',
              color: 'bg-blue-50 text-blue-600',
            },
            {
              icon: Recycle,
              title: '4. Smart Compost Fallback',
              desc: 'Automated cron jobs flag expired items for bio-gas and organic composting partners.',
              color: 'bg-teal-50 text-teal-600',
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className={`w-11 h-11 rounded-xl ${step.color} flex items-center justify-center mb-4`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 bg-white py-6 px-4 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        <span>HarvestLink — Smart Food Waste Management & Donation Portal</span>
      </footer>
    </div>
  );
};

export default LandingPage;
