import {
  LayoutDashboard,
  PlusCircle,
  Package,
  Award,
  MapPin,
  ShoppingBag,
  Megaphone,
  Truck,
  ClipboardList,
  Trophy,
  ShieldCheck,
  Users,
  Activity,
  Recycle,
  Crown,
  IndianRupee,
} from 'lucide-react';

export const getNavItemsForRole = (role) => {
  switch (role) {
    case 'donor':
      return [
        { to: '/donor', label: 'Overview', icon: LayoutDashboard },
        { to: '/donor/post', label: 'Post Surplus Food', icon: PlusCircle },
        { to: '/donor/listings', label: 'My Listings & OTPs', icon: Package },
        { to: '/donor/certificates', label: 'Impact Certificates', icon: Award },
        { to: '/donor/subscription', label: 'SaaS Subscription', icon: Crown },
        { to: '/compost-marketplace', label: 'Compost Marketplace', icon: Recycle },
      ];
    case 'ngo':
      return [
        { to: '/ngo', label: 'Nearby Food Feed', icon: MapPin },
        { to: '/ngo/claims', label: 'My Claims & OTPs', icon: ShoppingBag },
        { to: '/ngo/urgent', label: 'Urgent Needs Board', icon: Megaphone },
      ];
    case 'volunteer':
      return [
        { to: '/volunteer', label: 'Available Tasks', icon: ClipboardList },
        { to: '/volunteer/active', label: 'Active Deliveries', icon: Truck },
        { to: '/volunteer/leaderboard', label: 'Leaderboard', icon: Trophy },
      ];
    case 'admin':
      return [
        { to: '/admin', label: 'Live Analytics', icon: Activity },
        { to: '/admin/revenue', label: 'Revenue & Payments', icon: IndianRupee },
        { to: '/admin/verifications', label: 'Verification Queue', icon: ShieldCheck },
        { to: '/admin/users', label: 'User Management', icon: Users },
        { to: '/admin/donations', label: 'Donations Monitor', icon: Package },
        { to: '/admin/compost', label: 'Compost & Bio-Gas', icon: Recycle },
      ];
    case 'compost_partner':
      return [{ to: '/compost-marketplace', label: 'Compost Marketplace', icon: Recycle }];
    default:
      return [];
  }
};
