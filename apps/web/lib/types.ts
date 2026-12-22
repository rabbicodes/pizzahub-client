export type Role = "customer" | "vendor" | "admin";

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified?: boolean;
  role: Role;
  isBlocked: boolean;
  businessName: string | null;
  subscriptionPlan: "free" | "premium";
  subscriptionExpiresAt: string | null;
  createdAt: string | null;
  updatedAt?: string | null;
}

export interface VendorBrief {
  id: string;
  name: string;
  email?: string;
  image: string | null;
  businessName: string | null;
  subscriptionPlan?: "free" | "premium";
}

export interface MenuItem {
  id: string;
  vendorId: string;
  itemName: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images: string[];
  status: "pending" | "approved" | "rejected" | "inactive";
  createdAt: string;
  updatedAt?: string;
  vendor: VendorBrief | null;
}

export interface Order {
  id: string;
  itemId: string;
  vendorId: string;
  customerId: string;
  deliveryDate: string;
  deliveryAddress: string;
  message: string;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  createdAt: string;
  updatedAt?: string;
  item: {
    id: string;
    itemName: string;
    category: string;
    price: number;
    location: string;
    images: string[];
    status: string;
  } | null;
  customer: VendorBrief | null;
  vendor: VendorBrief | null;
}

export interface Transaction {
  id: string;
  vendorId: string;
  vendorEmail: string | null;
  plan: string;
  amount: number;
  currency: string;
  status: string;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  stripeSubscriptionId?: string | null;
  priceId: string | null;
  createdAt: string;
  vendor?: VendorBrief | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
