import { cn } from "@/lib/utils";

export const getStatusBadgeColor = (status: string) => {
  switch (status) {
    case "scheduled":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "waiting":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "in_examination":
      return "bg-teal-100 text-teal-800 border-teal-200";
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "cancelled":
      return "bg-red-100 text-red-800 border-red-200";
    case "no_show":
      return "bg-orange-100 text-orange-800 border-orange-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export const getStatusLabel = (status: string) => {
  switch (status) {
    case "scheduled":
      return "مجدول";
    case "waiting":
      return "في الانتظار";
    case "in_examination":
      return "في الكشف";
    case "completed":
      return "مكتمل";
    case "cancelled":
      return "ملغي";
    case "no_show":
      return "لم يحضر";
    default:
      return status;
  }
};

export const getPaymentMethodLabel = (method: string) => {
  switch (method) {
    case "cash":
      return "نقد";
    case "card":
      return "بطاقة";
    case "transfer":
      return "تحويل";
    default:
      return method;
  }
};

export const getGenderLabel = (gender?: string | null) => {
  if (!gender) return "غير محدد";
  switch (gender.toLowerCase()) {
    case "male":
      return "ذكر";
    case "female":
      return "أنثى";
    default:
      return gender;
  }
};

export const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatTime = (date: string) => {
  return new Date(date).toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP'
  }).format(amount);
};
