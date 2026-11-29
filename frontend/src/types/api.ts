// Backend Microservices Contracts matching Spring Boot DTOs

export type UserRole = 'CUSTOMER' | 'RESTAURANT' | 'DELIVERY_PARTNER' | 'ADMIN';
export type ApprovalStatus = 'APPROVED' | 'PENDING' | 'REJECTED';

export interface RegisterRequest {
  email: string;
  password: string;
  role?: Exclude<UserRole, 'ADMIN'>;
  fullName?: string;
  phone?: string;
  address?: string;
  businessName?: string;
  businessAddress?: string;
  vehicleInfo?: string;
  captchaId: string;
  captchaAnswer: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  captchaId: string;
  captchaAnswer: string;
}

export interface CaptchaResponse {
  captchaId: string;
  imageDataUrl: string;
  expiresInSeconds: number;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  userId?: number;
  email?: string;
  role?: UserRole;
  approvalStatus?: ApprovalStatus;
  restaurantId?: number;
  fullName?: string;
  available?: boolean;
}

export interface UserResponse {
  userId: number;
  email: string;
  role: UserRole;
  approvalStatus?: ApprovalStatus;
  fullName?: string;
  phone?: string;
  address?: string;
  businessName?: string;
  businessAddress?: string;
  vehicleInfo?: string;
  restaurantId?: number;
  available?: boolean;
  avatarUrl?: string;
  addressLabel?: string;
  deliveryInstructions?: string;
  city?: string;
  cuisineType?: string;
  fssaiLicense?: string;
  openingHours?: string;
  licenseNumber?: string;
  serviceZone?: string;
  emergencyContact?: string;
  department?: string;
  token?: string;
  tokenType?: string;
}

export interface ProfileUpdateRequest {
  fullName?: string;
  phone?: string;
  address?: string;
  addressLabel?: string;
  deliveryInstructions?: string;
  city?: string;
  avatarUrl?: string;
  businessName?: string;
  businessAddress?: string;
  cuisineType?: string;
  fssaiLicense?: string;
  openingHours?: string;
  vehicleInfo?: string;
  licenseNumber?: string;
  serviceZone?: string;
  emergencyContact?: string;
  department?: string;
  available?: boolean;
}

export interface ApprovalUpdateRequest {
  approvalStatus: ApprovalStatus;
  restaurantId?: number;
}

export interface RestaurantRequest {
  name: string;
  location: string;
}

export interface RestaurantResponse {
  restaurantId: number;
  name: string;
  location: string;
  ownerUserId?: number;
}

export interface MenuItemRequest {
  name: string;
  price: number;
  available?: boolean;
}

export interface MenuItemResponse {
  menuItemId: number;
  restaurantId: number;
  name: string;
  price: number;
  available?: boolean;
}

export interface OrderRequest {
  userId: number;
  restaurantId: number;
  totalAmount: number;
  deliveryAddress?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryInstructions?: string;
}

export interface OrderResponse {
  orderId: number;
  userId: number;
  restaurantId: number;
  totalAmount: number;
  status: string; // "PLACED" | "ACCEPTED" | "REJECTED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED"
  deliveryPartnerId?: number | null;
  deliveryAddress?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryInstructions?: string;
  assignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
}

export interface CreateDeliveryRiderRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  vehicleInfo: string;
  serviceZone?: string;
  licenseNumber?: string;
}

export interface OrderStatusUpdateRequest {
  status: string;
}

export interface OrderDecisionResponse {
  orderId: number;
  restaurantId: number;
  status?: string;
  decision?: string;
}

export interface PaymentRequest {
  orderId: number;
  amount: number;
}

export interface PaymentResponse {
  paymentId: number;
  orderId: number;
  amount: number;
  paymentStatus: string; // "SUCCESS" | "FAILED"
}

export interface NotificationResponse {
  id: number;
  userId?: number;
  orderId?: number;
  restaurantId?: number;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

// Enriched types for rich UI presentation
export interface EnrichedRestaurant extends RestaurantResponse {
  cuisine: string;
  rating: number;
  reviewCount: number;
  deliveryTimeMinutes: number;
  priceRange: '$' | '$$' | '$$$' | '$$$$';
  imageUrl: string;
  heroImageUrl: string;
  tagline: string;
  isPopular?: boolean;
  isOpen: boolean;
  featuredDishes?: string[];
}

export interface EnrichedMenuItem extends MenuItemResponse {
  description: string;
  imageUrl: string;
  category: string;
  isVegetarian: boolean;
  isBestseller?: boolean;
  spicyLevel?: 0 | 1 | 2 | 3;
}

export interface CartItem {
  menuItemId: number;
  restaurantId: number;
  restaurantName: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  isVegetarian?: boolean;
}

export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED';

export interface DocumentUploadDto {
  documentId?: number;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  contentDataUrl?: string;
}

export interface RestaurantApplicationRequest {
  restaurantName: string;
  ownerFullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  cuisineType: string;
  businessRegistrationId: string;
  foodLicenseNumber: string;
  description: string;
  logoDataUrl?: string;
  logoFileName?: string;
  documents: DocumentUploadDto[];
}

export interface RestaurantApplicationSummary {
  applicationId: number;
  applicationCode: string;
  restaurantName: string;
  ownerFullName: string;
  email: string;
  phone: string;
  city: string;
  cuisineType: string;
  status: ApplicationStatus;
  resubmitted: boolean;
  submissionCount: number;
  accountStatus: 'INACTIVE' | 'AWAITING_ACTIVATION' | 'ACTIVE' | string;
  restaurantId?: number;
  createdAt: string;
  decidedAt?: string;
  adminEmailDeliveryStatus?: string;
  applicantEmailDeliveryStatus?: string;
}

export interface AdminAuditLog {
  logId: number;
  applicationId: number;
  applicationCode: string;
  adminUserId?: number;
  adminEmail: string;
  decision: string;
  reason?: string;
  createdAt: string;
}

export interface RestaurantApplicationDetail {
  applicationId: number;
  applicationCode: string;
  restaurantName: string;
  ownerFullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  cuisineType: string;
  businessRegistrationId: string;
  foodLicenseNumber: string;
  description: string;
  logoDataUrl?: string;
  logoFileName?: string;
  status: ApplicationStatus;
  resubmitted: boolean;
  submissionCount: number;
  rejectionReason?: string;
  accountStatus: string;
  userId?: number;
  restaurantId?: number;
  decidedByAdminId?: number;
  decidedByAdminEmail?: string;
  decidedAt?: string;
  activationTokenExpiresAt?: string;
  activationTokenUsed?: boolean;
  adminEmailDeliveryStatus?: string;
  applicantEmailDeliveryStatus?: string;
  createdAt: string;
  updatedAt: string;
  documents: DocumentUploadDto[];
  auditLogs: AdminAuditLog[];
}

export interface ApplicationStatusResponse {
  applicationCode: string;
  restaurantName: string;
  email: string;
  status: ApplicationStatus;
  resubmitted: boolean;
  submissionCount: number;
  accountStatus: string;
  rejectionReason?: string;
  submittedAt: string;
  decidedAt?: string;
  nextStepMessage: string;
}

export interface ActivationVerifyResponse {
  valid: boolean;
  applicationCode: string;
  restaurantName: string;
  ownerFullName: string;
  email: string;
  expiresAt: string;
}

