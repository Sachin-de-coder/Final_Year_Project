import { useState } from 'react';
import { X, ShieldCheck, Smartphone, CreditCard, Landmark, CheckCircle2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const DemoPaymentModal = ({
  isOpen,
  onClose,
  onSuccess,
  title,
  amountInr,
  platformFeeNote = '',
  paymentPayload = {},
}) => {
  const [method, setMethod] = useState('demo_upi');
  const [upiId, setUpiId] = useState('demo@upi');
  const [bank, setBank] = useState('HDFC Bank (Demo)');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);

  if (!isOpen) return null;

  const handleSimulatePay = async (e) => {
    e.preventDefault();
    setProcessing(true);

    // Realistic 1.5s processing simulation
    await new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      const { data } = await api.post('/payments/demo-pay', {
        ...paymentPayload,
        amountInr,
        paymentMethod: method,
      });
      setReceipt(data.payment);
      toast.success('Simulated payment successful!');
      if (onSuccess) onSuccess(data.payment);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Simulated payment failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleClose = () => {
    setReceipt(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Demo Mode — No real money will be charged
            </span>
            <h3 className="font-bold text-slate-900 mt-1.5">{title || 'Demo Checkout'}</h3>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-900">Payment Simulated!</h4>
              <p className="text-sm text-slate-500 mt-1">
                ₹{receipt.amountInr} processed via {receipt.paymentMethod.replace('demo_', '').toUpperCase()}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 text-left text-xs space-y-2 border border-slate-200 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt #:</span>
                <span className="font-bold text-slate-900">{receipt.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID:</span>
                <span className="font-bold text-slate-900">{receipt.demoTransactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="font-bold text-emerald-600 uppercase">{receipt.status}</span>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSimulatePay} className="p-6 space-y-5">
            {/* Amount Summary */}
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1.5">
              <div className="flex justify-between text-sm text-slate-700">
                <span>Total Payable</span>
                <span className="text-xl font-extrabold text-emerald-700">₹{amountInr}</span>
              </div>
              {platformFeeNote && <p className="text-xs text-slate-500">{platformFeeNote}</p>}
            </div>

            {/* Method Tabs */}
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Select Simulated Method
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'demo_upi', label: 'UPI', icon: Smartphone },
                  { id: 'demo_card', label: 'Card', icon: CreditCard },
                  { id: 'demo_netbanking', label: 'Netbanking', icon: Landmark },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMethod(tab.id)}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-colors ${
                        method === tab.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Simulated Method Inputs */}
            {method === 'demo_upi' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  UPI ID (Pre-filled Demo)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
            )}

            {method === 'demo_card' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Test Card Number
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="4111 **** **** 1111"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    readOnly
                    value="12/28"
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono"
                  />
                  <input
                    type="text"
                    readOnly
                    value="123"
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono"
                  />
                </div>
              </div>
            )}

            {method === 'demo_netbanking' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Select Demo Bank
                </label>
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option>HDFC Bank (Demo)</option>
                  <option>ICICI Bank (Demo)</option>
                  <option>SBI Netbanking (Demo)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 disabled:opacity-70 flex items-center justify-center gap-2 transition-colors"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Simulating Payment...
                </>
              ) : (
                `Pay ₹${amountInr} (Simulate)`
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default DemoPaymentModal;
