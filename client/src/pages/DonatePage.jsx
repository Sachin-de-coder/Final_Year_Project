import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Leaf, Printer, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DemoPaymentModal from '../components/DemoPaymentModal';

const PRESETS = [100, 250, 500, 1000];

const DonatePage = () => {
  const { user } = useAuth();
  const [amount, setAmount] = useState(500);
  const [customAmount, setCustomAmount] = useState('');
  const [purpose, setPurpose] = useState('NGO Meals Fund');
  const [donorName, setDonorName] = useState(user?.name || '');
  const [donorEmail, setDonorEmail] = useState(user?.email || '');
  const [modalOpen, setModalOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const finalAmount = customAmount ? Number(customAmount) : amount;

  const handleOpenCheckout = (e) => {
    e.preventDefault();
    if (!finalAmount || finalAmount < 1) return;
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="no-print bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-slate-900">
          <Leaf className="w-5 h-5 text-emerald-600" />
          <span>HarvestLink</span>
        </Link>
        <Link
          to={user ? `/${user.role}` : '/'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-8">
        {receipt ? (
          <div className="bg-white rounded-2xl border-2 border-emerald-600 p-8 shadow-lg text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Official Demo Donation Receipt
            </p>
            <h1 className="text-3xl font-extrabold text-slate-900">₹{receipt.amountInr}</h1>
            <p className="text-sm text-slate-600">
              Thank you, <strong>{receipt.donorName}</strong>, for supporting{' '}
              <strong>{receipt.purpose}</strong>!
            </p>
            <div className="bg-slate-50 rounded-xl p-4 text-xs font-mono text-left space-y-2 border border-slate-200">
              <div className="flex justify-between">
                <span>Receipt Number:</span>
                <span className="font-bold">{receipt.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Transaction ID:</span>
                <span className="font-bold">{receipt.demoTransactionId}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{new Date(receipt.createdAt).toLocaleString()}</span>
              </div>
            </div>
            <div className="no-print flex justify-center gap-3 pt-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <button
                onClick={() => setReceipt(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
              >
                Donate Again
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                <Heart className="w-3.5 h-3.5" />
                Support Zero-Waste Food Rescue
              </span>
              <h1 className="text-2xl font-bold text-slate-900 mt-3">
                Sponsor Meals & Volunteer Logistics
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Every contribution helps fund insulated meal containers, NGO meal kits, and
                volunteer fuel stipends.
              </p>
            </div>

            <form onSubmit={handleOpenCheckout} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Select Preset Amount (INR)
                </label>
                <div className="grid grid-cols-4 gap-2.5">
                  {PRESETS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setAmount(val);
                        setCustomAmount('');
                      }}
                      className={`py-2.5 rounded-xl border font-bold text-sm transition-colors ${
                        !customAmount && amount === val
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      ₹{val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Or Enter Custom Amount (₹)
                </label>
                <input
                  type="number"
                  min={10}
                  placeholder="e.g., 1500"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Donation Purpose
                </label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="NGO Meals Fund">NGO Meals Fund</option>
                  <option value="Volunteer Fuel Fund">Volunteer Fuel Fund</option>
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder="Supporter Name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email (for receipt)
                  </label>
                  <input
                    type="email"
                    required
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition-colors"
              >
                Donate ₹{finalAmount} via Demo Checkout
              </button>
            </form>
          </div>
        )}
      </main>

      <DemoPaymentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={(payment) => setReceipt(payment)}
        title={`Donate to ${purpose}`}
        amountInr={finalAmount}
        platformFeeNote="100% goes to the selected community fund (0% platform fee)."
        paymentPayload={{
          type: 'monetary_donation',
          purpose,
          donorName,
          donorEmail,
        }}
      />
    </div>
  );
};

export default DonatePage;
