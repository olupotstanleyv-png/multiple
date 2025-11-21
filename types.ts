
import { Modality } from "@google/genai";

export enum AppMode {
  CHAT = 'chat',
  ADMIN = 'admin',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text?: string;
  image?: string; // base64
  timestamp: number;
  isLoading?: boolean;
  groundingMetadata?: any;
}

export enum ModelType {
  FLASH_LITE = 'gemini-flash-lite-latest',
  FLASH = 'gemini-2.5-flash',
  PRO = 'gemini-3-pro-preview',
}

export interface Order {
  id: string;
  customerName: string;
  items: string;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  timestamp: number;
  source?: 'web' | 'pos'; // New field
  paymentMethod?: 'cash' | 'card' | 'online'; // New field
  totalAmount?: number; // New field
}

export interface Feedback {
  id: string;
  customerName: string;
  contact: string;
  message: string;
  timestamp: number;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  imageUrl?: string;
}

export interface User {
    id: string;
    username: string;
    email: string;
    regType: string; // 'Personal' | 'Business' | 'Company Administrator'
    password?: string; // In a real app, hash this!
    
    // Personal
    firstName?: string;
    lastName?: string;
    jobTitle?: string;

    // Company
    companyName?: string;
    companyLegalName?: string;
    companyEmail?: string;
    vatNumber?: string;

    // Address
    streetAddress?: string;
    city?: string;
    country?: string;
    state?: string;
    zipCode?: string;
    phone?: string;

    // Metadata
    registrationDate: number;
    documents?: {[key: string]: string}; // file names
}

// --- Delivery System Types ---

export interface GeoLocation {
  lat: number;
  lng: number;
}

export interface DeliveryAgent {
  id: string;
  name: string;
  status: 'idle' | 'busy' | 'offline';
  location: GeoLocation;
  phone: string;
  avatar: string;
  vehicleType: 'scooter' | 'bike' | 'car';
  currentOrderId?: string;
}

export interface Delivery {
  id: string;
  orderId: string;
  customerName: string;
  address: string;
  status: 'pending' | 'assigned' | 'picked_up' | 'en_route' | 'delivered' | 'failed';
  agentId?: string;
  assignedTime?: number;
  estimatedArrival?: number; // timestamp
  location: GeoLocation; // Destination
}

// --- Procurement & Inventory Types ---

export interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  leadTime: number; // days
  rating: number; // 1-5
  categories: string[];
}

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  status: 'draft' | 'ordered' | 'in_transit' | 'received' | 'cancelled';
  items: PurchaseOrderItem[];
  totalCost: number;
  createdAt: number;
  expectedDelivery?: number;
  receivedAt?: number;
}

// Component Props
export interface SharedStateProps {
  sheetData: string | null;
  onUpdateSheetData: (data: string | null) => void;
  orders: Order[];
  feedbacks: Feedback[];
  blogPosts: BlogPost[];
  users?: User[]; 
  
  // Delivery State
  deliveries?: Delivery[];
  agents?: DeliveryAgent[];
  onAddDelivery?: (delivery: Delivery) => void;
  onUpdateDelivery?: (id: string, updates: Partial<Delivery>) => void;
  onAssignAgent?: (deliveryId: string, agentId: string) => void;
  onUpdateAgentLocation?: (agentId: string, location: GeoLocation) => void;
  
  onAddOrder: (order: Omit<Order, 'id' | 'timestamp' | 'status'>) => void;
  onUpdateOrder: (id: string, status: Order['status']) => void;
  onAddFeedback: (feedback: Omit<Feedback, 'id' | 'timestamp'>) => void;
  onAddBlogPost: (post: Omit<BlogPost, 'id' | 'date'>) => void;
  onUpdateBlogPost: (id: string, post: Partial<BlogPost>) => void;
  onDeleteBlogPost: (id: string) => void;
  onBack: () => void;
  
  // Multilingual Support
  currentLanguage: string;
  initialGreeting: string;
  
  // Auth
  currentUser?: User;
}

export enum ImageAspectRatio {
  SQUARE = '1:1',
  PORTRAIT_3_4 = '3:4',
  LANDSCAPE_4_3 = '4:3',
  PORTRAIT_9_16 = '9:16',
  LANDSCAPE_16_9 = '16:9',
}

export enum VideoAspectRatio {
  LANDSCAPE = '16:9',
  PORTRAIT = '9:16',
}

declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
