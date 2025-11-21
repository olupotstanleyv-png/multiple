
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { SharedStateProps, Order, BlogPost, Delivery, DeliveryAgent, Supplier, PurchaseOrder, PurchaseOrderItem } from '../types';
import { DEFAULT_CSV_DATA, INITIAL_SUPPLIERS } from '../constants';
import { 
  Check, X, Clock, Package, Database, LayoutDashboard, 
  Search, DollarSign, Image as ImageIcon, 
  Plus, Minus, RefreshCw, MessageSquare, Edit, Trash2, Printer, 
  Download, Globe, CloudLightning, User, Users,
  ChefHat, Bell, ArrowRight, CheckCircle, AlertTriangle, Mail,
  Store, Radio, MapPin, Bike, LogOut, Zap, Car, Truck,
  Calendar, Phone, TrendingUp, PieChart, BarChart3, FileSpreadsheet,
  Container, Factory, ClipboardList, Archive, Scan, History, FileText,
  BarChart, ArrowUpRight, ArrowDownRight, Save, Camera, XCircle,
  Briefcase, ShoppingBag, Box, CreditCard, Banknote, Monitor, ChevronDown,
  ArrowLeftRight, AlertCircle
} from 'lucide-react';

interface StockMovement {
    id: string;
    productId: string;
    productName: string;
    change: number;
    reason: 'sale' | 'restock' | 'audit' | 'manual' | 'return' | 'damage' | 'theft' | 'internal';
    timestamp: number;
    user: string;
}

type MainView = 'management' | 'delivery' | 'cms' | 'database';
type ManagementView = 'pos' | 'orders' | 'inventory' | 'procurement';

// Cart Item Interface for POS
interface CartItem {
    productId: string;
    name: string;
    price: number;
    quantity: number;
    rowIndex: number; // For quick stock updates
}

const AdminDashboard: React.FC<SharedStateProps> = ({ 
  sheetData, 
  onUpdateSheetData, 
  orders, 
  feedbacks,
  blogPosts,
  users = [],
  deliveries = [],
  agents = [],
  onAddOrder,
  onUpdateOrder,
  onAddBlogPost,
  onUpdateBlogPost,
  onDeleteBlogPost,
  onAddDelivery,
  onUpdateDelivery,
  onAssignAgent,
  onUpdateAgentLocation,
  onBack,
  currentLanguage,
  currentUser
}) => {
  // Navigation State
  const [mainView, setMainView] = useState<MainView>('management');
  const [managementView, setManagementView] = useState<ManagementView>('pos'); // Default to POS
  const [inventorySubTab, setInventorySubTab] = useState<'view' | 'scanner' | 'audit' | 'forecasting' | 'reports' | 'traceability'>('view');
  const [isNavDropdownOpen, setIsNavDropdownOpen] = useState(false);

  const [tempData, setTempData] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [inventorySearchQuery, setInventorySearchQuery] = useState('');
  
  // POS State
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [posSearch, setPosSearch] = useState('');
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [posPaymentMethod, setPosPaymentMethod] = useState<'cash' | 'card'>('card');
  const [posCategory, setPosCategory] = useState<string>('All');

  // Procurement State (Persisted)
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
      try {
          const saved = localStorage.getItem('omnichat_suppliers');
          return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
      } catch { return INITIAL_SUPPLIERS; }
  });
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
      try {
          const saved = localStorage.getItem('omnichat_pos');
          return saved ? JSON.parse(saved) : [];
      } catch { return []; }
  });

  // Stock Movements (Persisted)
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() => {
      try {
          const saved = localStorage.getItem('omnichat_stock_movements');
          return saved ? JSON.parse(saved) : [];
      } catch { return []; }
  });

  // Modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isStockAdjustModalOpen, setIsStockAdjustModalOpen] = useState(false);
  const [selectedProductForAdjust, setSelectedProductForAdjust] = useState<any>(null);
  const [stockAdjustType, setStockAdjustType] = useState<'in' | 'out'>('in');
  const [stockAdjustReason, setStockAdjustReason] = useState<string>('restock');
  const [stockAdjustQty, setStockAdjustQty] = useState(0);

  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [inventoryReportOpen, setInventoryReportOpen] = useState(false);

  // Scanner State
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCode, setScannedCode] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);

  // Audit State
  const [auditData, setAuditData] = useState<{[id: string]: number}>({});

  // Effects
  useEffect(() => {
    localStorage.setItem('omnichat_suppliers', JSON.stringify(suppliers));
    localStorage.setItem('omnichat_pos', JSON.stringify(purchaseOrders));
    localStorage.setItem('omnichat_stock_movements', JSON.stringify(stockMovements));
  }, [suppliers, purchaseOrders, stockMovements]);

  useEffect(() => {
    if (sheetData) {
        setTempData(sheetData);
    } else {
        setTempData(DEFAULT_CSV_DATA);
    }
  }, [sheetData]);

  // --- CSV Utilities ---
  const splitCSV = (line: string) => {
      return line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(v => v.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
  };

  const joinCSV = (row: string[]) => {
      return row.map(cell => {
          const stringCell = String(cell || '');
          if (stringCell.includes(',') || stringCell.includes('"') || stringCell.includes('\n')) {
              return `"${stringCell.replace(/"/g, '""')}"`;
          }
          return stringCell;
      }).join(',');
  };

  // --- Core Data Parsing ---
  const { headers, rows, parsedProducts } = useMemo(() => {
      const dataToParse = sheetData || tempData;
      if (!dataToParse) return { headers: [], rows: [], parsedProducts: [] };
      const lines = dataToParse.split('\n').filter(l => l.trim());
      if (lines.length < 1) return { headers: [], rows: [], parsedProducts: [] };
      const headers = splitCSV(lines[0]);
      const rows = lines.slice(1).map((line, idx) => {
          const values = splitCSV(line);
          while(values.length < headers.length) values.push('');
          return { values, originalIndex: idx + 1 };
      });
      const products = rows.map(row => {
          const getVal = (keys: string[]) => {
              const idx = headers.findIndex(h => keys.includes(h.toLowerCase()));
              return idx !== -1 ? row.values[idx] : '';
          };
          return {
              id: getVal(['item id', 'id', 'itemid']),
              name: getVal(['item name', 'name', 'itemname', 'product']),
              category: getVal(['category', 'cat']),
              price: getVal(['price', 'cost']),
              description: getVal(['description', 'desc']),
              stock: parseInt(getVal(['stock', 'qty', 'quantity'])) || 0,
              minStock: parseInt(getVal(['min stock', 'min', 'threshold'])) || 5,
              image: getVal(['image url', 'image', 'img', 'url']),
              rating: getVal(['rating', 'rate']),
              _rowIndex: row.originalIndex
          };
      }).filter(p => p.name);
      return { headers, rows, parsedProducts: products };
  }, [sheetData, tempData]);

  const handleProductSave = (e: React.FormEvent) => {
      e.preventDefault();
      const formData = new FormData(e.target as HTMLFormElement);
      const newValues: string[] = [];
      
      headers.forEach(header => {
          newValues.push(formData.get(header) as string || '');
      });

      const lines = (sheetData || tempData).split('\n').filter(l => l.trim());
      
      if (editingRowIndex !== null) {
          // Edit existing
          if (editingRowIndex < lines.length) {
              lines[editingRowIndex] = joinCSV(newValues);
          }
      } else {
          // Add new
          lines.push(joinCSV(newValues));
      }

      const newData = lines.join('\n');
      onUpdateSheetData(newData);
      setTempData(newData);
      setIsProductModalOpen(false);
      setEditingRowIndex(null);
  };

  // --- Stock Management ---
  const logStockMovement = (productId: string, productName: string, change: number, reason: StockMovement['reason']) => {
      const newMovement: StockMovement = {
          id: Date.now().toString() + Math.random().toString().slice(2,5),
          productId,
          productName,
          change,
          reason,
          timestamp: Date.now(),
          user: currentUser ? currentUser.username : 'Admin'
      };
      setStockMovements(prev => [newMovement, ...prev]);
  };

  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
      const lines = (sheetData || tempData).split('\n').filter(l => l.trim());
      if (rowIndex >= lines.length) return;
      const rowValues = splitCSV(lines[rowIndex]);
      while (rowValues.length <= colIndex) rowValues.push('');
      rowValues[colIndex] = value;
      lines[rowIndex] = joinCSV(rowValues);
      const newData = lines.join('\n');
      setTempData(newData);
      onUpdateSheetData(newData);
  };

  const handleStockChange = (rowIndex: number, change: number, reason: StockMovement['reason'] = 'manual') => {
     const stockIdx = headers.findIndex(h => ['stock', 'qty', 'quantity'].includes(h.toLowerCase()));
     if (stockIdx === -1) return;
     
     const currentRow = rows.find(r => r.originalIndex === rowIndex);
     if (!currentRow) return;
     
     const product = parsedProducts.find(p => p._rowIndex === rowIndex);
     const currentVal = parseInt(currentRow.values[stockIdx] || '0');
     const newVal = Math.max(0, currentVal + change);
     
     updateCell(rowIndex, stockIdx, newVal.toString());
     if (product) logStockMovement(product.id, product.name, change, reason);
  };

  // --- POS Logic ---
  const addToCart = (product: any) => {
      setPosCart(prev => {
          const existing = prev.find(item => item.productId === product.id);
          if (existing) {
              // Check stock
              if (existing.quantity + 1 > product.stock) {
                  alert("Insufficient stock!");
                  return prev;
              }
              return prev.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
          } else {
              if (product.stock < 1) {
                  alert("Out of stock!");
                  return prev;
              }
              return [...prev, {
                  productId: product.id,
                  name: product.name,
                  price: parseFloat(product.price) || 0,
                  quantity: 1,
                  rowIndex: product._rowIndex
              }];
          }
      });
  };

  const removeFromCart = (productId: string) => {
      setPosCart(prev => prev.filter(item => item.productId !== productId));
  };

  const updateCartQty = (productId: string, delta: number) => {
      setPosCart(prev => prev.map(item => {
          if (item.productId === productId) {
              const newQty = Math.max(1, item.quantity + delta);
              // Find product to check stock
              const product = parsedProducts.find(p => p.id === productId);
              if (product && newQty > product.stock) {
                  alert("Max stock reached");
                  return item;
              }
              return { ...item, quantity: newQty };
          }
          return item;
      }));
  };

  const cartTotal = posCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const processPOSSale = () => {
      // 1. Create Order
      const orderItemsString = posCart.map(item => `${item.quantity}x ${item.name}`).join(', ');
      const newOrder: Omit<Order, 'id' | 'timestamp' | 'status'> = {
          customerName: 'Walk-in Customer', // Could add customer selection later
          items: orderItemsString,
          source: 'pos',
          paymentMethod: posPaymentMethod,
          totalAmount: cartTotal
      };
      
      onAddOrder(newOrder);
      
      // 2. Update Stock
      posCart.forEach(item => {
          handleStockChange(item.rowIndex, -item.quantity, 'sale');
      });

      // 3. Clear Cart & Close
      setPosCart([]);
      setIsCheckoutModalOpen(false);
      alert("Sale processed successfully!");
  };


  // --- Inventory Analytics ---
  const inventoryAnalytics = useMemo(() => {
      const productUsage: Record<string, number> = {};
      const totalDays = 30;
      
      orders.forEach(order => {
          const items = order.items.split(/[,;\n]/);
          items.forEach(itemStr => {
              let qty = 1;
              let name = itemStr.trim().toLowerCase();
              const match = itemStr.trim().match(/^(\d+)\s*(?:x|of)?\s*(?:-)?\s*(.+)/i);
              if (match) {
                  qty = parseInt(match[1], 10);
                  name = match[2].trim().toLowerCase();
              }
              const product = parsedProducts.find(p => p.name.toLowerCase().includes(name) || name.includes(p.name.toLowerCase()));
              if (product) productUsage[product.id] = (productUsage[product.id] || 0) + qty;
          });
      });

      const analyzedProducts = parsedProducts.map(p => {
          const avgDailyUsage = (productUsage[p.id] || 0) / totalDays || 0.5;
          const reorderPoint = Math.ceil((avgDailyUsage * 7) + (avgDailyUsage * 2)); // 7 day lead, 2 day safety
          const unitPrice = parseFloat(p.price) || 5;
          const eoq = Math.ceil(Math.sqrt((2 * (avgDailyUsage * 365) * 50) / (unitPrice * 0.20)));

          return {
              ...p,
              analytics: {
                  avgDailyUsage,
                  reorderPoint,
                  economicOrderQuantity: eoq,
                  status: p.stock <= 0 ? 'Critical' : p.stock <= reorderPoint ? 'Reorder' : 'Healthy',
                  budgetRequired: p.stock <= reorderPoint ? (eoq * unitPrice) : 0
              }
          };
      });

      return { analyzedProducts };
  }, [parsedProducts, orders]);

  // --- Scanner ---
  const startScanner = () => {
      setIsScanning(true);
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(stream => {
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
            }
        })
        .catch(err => console.error("Camera access denied", err));
  };

  const stopScanner = () => {
      setIsScanning(false);
      if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(t => t.stop());
          videoRef.current.srcObject = null;
      }
  };

  const handleSimulatedScan = () => {
      const randomProduct = parsedProducts[Math.floor(Math.random() * parsedProducts.length)];
      if (randomProduct) {
          setScannedCode(randomProduct.id);
      }
  };

  // --- Navigation Components ---
  const TopNavItem = ({ id, label, icon: Icon, active, onClick }: { id: string, label: string, icon: any, active: boolean, onClick: () => void }) => (
      <button
        onClick={onClick}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${active ? 'bg-white text-[#075E54] shadow-md' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
      >
          <Icon size={18}/> {label}
      </button>
  );

  const RectangleDropdown = () => (
      <div className="relative">
          <button 
            onClick={() => setIsNavDropdownOpen(!isNavDropdownOpen)}
            className="flex items-center gap-2 px-4 py-2 bg-[#064e46] rounded-lg hover:bg-[#053f38] transition-colors border border-[#097569] shadow-sm"
          >
             <LayoutDashboard size={18} className="text-green-300"/>
             <span className="font-bold text-sm text-white tracking-wide">{
                 managementView === 'pos' ? 'Point of Sale' :
                 managementView === 'orders' ? 'Orders' :
                 managementView === 'inventory' ? 'Inventory' : 'Procurement'
             }</span>
             <ChevronDown size={14} className={`text-green-300 transition-transform ${isNavDropdownOpen ? 'rotate-180' : ''}`}/>
          </button>

          {isNavDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 overflow-hidden animate-fade-in p-2">
                  <div className="text-xs font-bold text-gray-400 uppercase px-3 py-2 tracking-wider">Management Modules</div>
                  
                  <button onClick={() => { setManagementView('pos'); setIsNavDropdownOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${managementView === 'pos' ? 'bg-green-50 text-[#075E54]' : 'hover:bg-gray-50 text-gray-700'}`}>
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-[#075E54]"><Monitor size={16}/></div>
                      <div className="text-left">
                          <div className="font-bold text-sm">POS System</div>
                          <div className="text-[10px] text-gray-500">Process Sales</div>
                      </div>
                      {managementView === 'pos' && <Check size={14} className="ml-auto"/>}
                  </button>

                  <button onClick={() => { setManagementView('orders'); setIsNavDropdownOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${managementView === 'orders' ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-50 text-gray-700'}`}>
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><ClipboardList size={16}/></div>
                      <div className="text-left">
                          <div className="font-bold text-sm">All Orders</div>
                          <div className="text-[10px] text-gray-500">Track & Complete</div>
                      </div>
                      {managementView === 'orders' && <Check size={14} className="ml-auto"/>}
                  </button>

                  <button onClick={() => { setManagementView('inventory'); setIsNavDropdownOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${managementView === 'inventory' ? 'bg-orange-50 text-orange-600' : 'hover:bg-gray-50 text-gray-700'}`}>
                      <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600"><Box size={16}/></div>
                      <div className="text-left">
                          <div className="font-bold text-sm">Inventory</div>
                          <div className="text-[10px] text-gray-500">Stock & Reports</div>
                      </div>
                      {managementView === 'inventory' && <Check size={14} className="ml-auto"/>}
                  </button>

                  <button onClick={() => { setManagementView('procurement'); setIsNavDropdownOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${managementView === 'procurement' ? 'bg-purple-50 text-purple-600' : 'hover:bg-gray-50 text-gray-700'}`}>
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600"><Factory size={16}/></div>
                      <div className="text-left">
                          <div className="font-bold text-sm">Procurement</div>
                          <div className="text-[10px] text-gray-500">Suppliers & POs</div>
                      </div>
                      {managementView === 'procurement' && <Check size={14} className="ml-auto"/>}
                  </button>
              </div>
          )}
      </div>
  );

  const SubNavItem = ({ id, label, icon: Icon }: { id: typeof inventorySubTab, label: string, icon: any }) => (
      <button
        onClick={() => setInventorySubTab(id)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${inventorySubTab === id ? 'bg-[#075E54] text-white border-[#075E54]' : 'bg-white text-gray-600 border-gray-200 hover:border-[#075E54]'}`}
      >
          <Icon size={14}/> {label}
      </button>
  );

  const categoryValues = useMemo(() => {
    const map: Record<string, number> = {};
    parsedProducts.forEach(p => {
        map[p.category] = (map[p.category] || 0) + (p.stock * (parseFloat(p.price) || 0));
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [parsedProducts]);

  const uniqueCategories = useMemo(() => ['All', ...Array.from(new Set(parsedProducts.map(p => p.category)))], [parsedProducts]);

  const calculateInventoryTotalValue = () => {
      return parsedProducts.reduce((sum, p) => sum + (p.stock * (parseFloat(p.price) || 0)), 0);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100 font-sans overflow-hidden">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-modal, .print-modal * { visibility: visible; }
          .print-modal { position: fixed; left: 0; top: 0; width: 100%; height: 100%; background: white; z-index: 9999; padding: 20px; overflow: visible; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* LEVEL 1: GLOBAL NAVIGATION */}
      <header className="bg-[#075E54] text-white flex-shrink-0 shadow-lg z-30">
          <div className="h-16 px-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                   <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                       <LayoutDashboard size={20}/>
                   </div>
                   <span className="font-bold text-lg tracking-tight block leading-tight hidden md:block">Stanley's Admin</span>
                   
                   {mainView === 'management' && (
                       <>
                        <div className="h-6 w-px bg-white/20"></div>
                        <RectangleDropdown />
                       </>
                   )}
              </div>
              
              <div className="flex items-center gap-1 px-4">
                  <TopNavItem id="management" label="Management" icon={Briefcase} active={mainView === 'management'} onClick={() => setMainView('management')} />
                  <div className="w-px h-8 bg-white/20 mx-2"></div>
                  <TopNavItem id="delivery" label="Delivery" icon={Truck} active={mainView === 'delivery'} onClick={() => setMainView('delivery')} />
                  <TopNavItem id="cms" label="Content" icon={FileText} active={mainView === 'cms'} onClick={() => setMainView('cms')} />
                  <TopNavItem id="database" label="Data" icon={Database} active={mainView === 'database'} onClick={() => setMainView('database')} />
              </div>

              <div className="flex items-center gap-3">
                  <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors flex items-center gap-2 text-sm font-medium" title="Exit Admin">
                      <LogOut size={16}/> Exit
                  </button>
              </div>
          </div>
      </header>

      {/* LEVEL 2: INVENTORY SUB-TABS (Only visible if Management > Inventory is active) */}
      {mainView === 'management' && managementView === 'inventory' && (
           <div className="bg-gray-50 border-b border-gray-200 px-6 py-2 flex items-center gap-2 overflow-x-auto flex-shrink-0 z-10">
                <span className="text-xs font-bold text-gray-400 uppercase mr-2">Inventory Tools:</span>
                <SubNavItem id="view" label="List" icon={Package} />
                <SubNavItem id="scanner" label="Scanner" icon={Scan} />
                <SubNavItem id="audit" label="Audit" icon={ClipboardList} />
                <SubNavItem id="forecasting" label="Forecasting" icon={TrendingUp} />
                <SubNavItem id="reports" label="Reports" icon={BarChart} />
                <SubNavItem id="traceability" label="Traceability" icon={History} />
           </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-hidden relative flex flex-col bg-gray-100/50">
          <div className="flex-1 overflow-y-auto p-6">
              
              {/* --- POS SYSTEM VIEW --- */}
              {mainView === 'management' && managementView === 'pos' && (
                  <div className="flex flex-col md:flex-row gap-6 h-full max-w-7xl mx-auto animate-fade-in">
                      {/* LEFT: Product Grid */}
                      <div className="flex-1 flex flex-col gap-4">
                           <div className="flex gap-4">
                               <div className="relative flex-1">
                                   <Search className="absolute left-3 top-3 text-gray-400" size={18}/>
                                   <input 
                                     className="w-full pl-10 p-3 rounded-xl border border-gray-200 shadow-sm focus:ring-2 focus:ring-[#075E54] outline-none"
                                     placeholder="Search products..."
                                     value={posSearch}
                                     onChange={(e) => setPosSearch(e.target.value)}
                                   />
                               </div>
                           </div>
                           
                           <div className="flex gap-2 overflow-x-auto pb-2">
                               {uniqueCategories.map(cat => (
                                   <button 
                                      key={cat}
                                      onClick={() => setPosCategory(cat)}
                                      className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${posCategory === cat ? 'bg-[#075E54] text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
                                   >
                                       {cat}
                                   </button>
                               ))}
                           </div>

                           <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-y-auto pr-2">
                               {parsedProducts
                                .filter(p => (posCategory === 'All' || p.category === posCategory) && p.name.toLowerCase().includes(posSearch.toLowerCase()))
                                .map(product => (
                                    <button 
                                        key={product.id}
                                        onClick={() => addToCart(product)}
                                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all text-left flex flex-col group relative overflow-hidden"
                                    >
                                        <div className="h-32 mb-3 bg-gray-100 rounded-lg overflow-hidden">
                                            {product.image ? <img src={product.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform"/> : <div className="w-full h-full flex items-center justify-center text-gray-300"><ImageIcon size={24}/></div>}
                                        </div>
                                        <h4 className="font-bold text-gray-800 leading-tight mb-1">{product.name}</h4>
                                        <div className="mt-auto flex justify-between items-center">
                                            <span className="font-bold text-[#075E54]">${product.price}</span>
                                            <span className={`text-xs px-2 py-1 rounded-full ${product.stock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                {product.stock} Left
                                            </span>
                                        </div>
                                        {product.stock === 0 && <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center font-bold text-red-600 rotate-[-15deg] text-xl border-4 border-red-600 m-8 rounded">SOLD OUT</div>}
                                    </button>
                                ))}
                           </div>
                      </div>

                      {/* RIGHT: Cart */}
                      <div className="w-full md:w-96 bg-white rounded-2xl shadow-xl border border-gray-200 flex flex-col h-[calc(100vh-140px)]">
                          <div className="p-4 border-b bg-gray-50 rounded-t-2xl">
                              <h3 className="font-bold text-gray-800 flex items-center gap-2"><ShoppingBag size={20}/> Current Order</h3>
                              <p className="text-xs text-gray-500">Order #{Date.now().toString().slice(-6)}</p>
                          </div>
                          
                          <div className="flex-1 overflow-y-auto p-4 space-y-4">
                              {posCart.length === 0 ? (
                                  <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                                      <ShoppingBag size={48} className="mb-4"/>
                                      <p>Cart is empty</p>
                                  </div>
                              ) : (
                                  posCart.map(item => (
                                      <div key={item.productId} className="flex justify-between items-start">
                                          <div className="flex-1">
                                              <div className="font-bold text-gray-800">{item.name}</div>
                                              <div className="text-xs text-gray-500">${item.price.toFixed(2)} x {item.quantity}</div>
                                          </div>
                                          <div className="flex items-center gap-3">
                                              <div className="font-bold text-gray-800">${(item.price * item.quantity).toFixed(2)}</div>
                                              <div className="flex items-center border rounded-lg overflow-hidden">
                                                  <button onClick={() => updateCartQty(item.productId, -1)} className="px-2 py-1 hover:bg-gray-100">-</button>
                                                  <button onClick={() => removeFromCart(item.productId)} className="px-2 py-1 hover:bg-red-100 text-red-500 border-l border-gray-100"><Trash2 size={14}/></button>
                                                  <button onClick={() => updateCartQty(item.productId, 1)} className="px-2 py-1 hover:bg-gray-100 border-l border-gray-100">+</button>
                                              </div>
                                          </div>
                                      </div>
                                  ))
                              )}
                          </div>

                          <div className="p-6 bg-gray-50 border-t rounded-b-2xl space-y-4">
                              <div className="flex justify-between text-gray-600">
                                  <span>Subtotal</span>
                                  <span>${cartTotal.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-gray-600">
                                  <span>Tax (5%)</span>
                                  <span>${(cartTotal * 0.05).toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-2xl font-bold text-gray-900 pt-4 border-t border-gray-200">
                                  <span>Total</span>
                                  <span>${(cartTotal * 1.05).toFixed(2)}</span>
                              </div>
                              
                              <button 
                                disabled={posCart.length === 0}
                                onClick={() => setIsCheckoutModalOpen(true)}
                                className="w-full py-4 bg-[#075E54] hover:bg-[#064e46] disabled:bg-gray-300 text-white rounded-xl font-bold text-lg shadow-lg transition-all hover:-translate-y-1"
                              >
                                  Checkout
                              </button>
                          </div>
                      </div>
                  </div>
              )}

              {/* --- ORDERS VIEW --- */}
              {mainView === 'management' && managementView === 'orders' && (
                  <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
                      <div className="flex justify-between items-center">
                          <div>
                              <h2 className="text-2xl font-bold text-gray-800">Orders Dashboard</h2>
                              <p className="text-gray-500">Track POS and Web orders in one place.</p>
                          </div>
                          <div className="flex gap-2">
                              <button onClick={() => setInvoiceOrder(orders[0])} className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 font-medium hover:bg-gray-50 flex items-center gap-2">
                                  <Printer size={18}/> Last Invoice
                              </button>
                          </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                              <div className="flex items-center justify-between mb-2">
                                  <p className="text-gray-500 text-xs font-bold uppercase">Total Sales</p>
                                  <DollarSign size={16} className="text-green-500"/>
                              </div>
                              <p className="text-3xl font-bold text-gray-800">${orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0).toFixed(2)}</p>
                          </div>
                           <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                              <div className="flex items-center justify-between mb-2">
                                  <p className="text-gray-500 text-xs font-bold uppercase">POS Orders</p>
                                  <Monitor size={16} className="text-blue-500"/>
                              </div>
                              <p className="text-3xl font-bold text-blue-600">{orders.filter(o => o.source === 'pos').length}</p>
                          </div>
                          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                              <div className="flex items-center justify-between mb-2">
                                  <p className="text-gray-500 text-xs font-bold uppercase">Web Orders</p>
                                  <Globe size={16} className="text-purple-500"/>
                              </div>
                              <p className="text-3xl font-bold text-purple-600">{orders.filter(o => o.source !== 'pos').length}</p>
                          </div>
                          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col">
                              <div className="flex items-center justify-between mb-2">
                                  <p className="text-gray-500 text-xs font-bold uppercase">Pending</p>
                                  <Clock size={16} className="text-orange-400"/>
                              </div>
                              <p className="text-3xl font-bold text-orange-500">{orders.filter(o => o.status === 'pending').length}</p>
                          </div>
                      </div>

                      {/* Order List */}
                      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                          <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
                              <h3 className="font-bold text-gray-700 flex items-center gap-2"><ClipboardList size={18}/> All Orders</h3>
                              <input 
                                type="text" 
                                placeholder="Search orders..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="px-3 py-1.5 border rounded-lg text-sm focus:ring-2 focus:ring-[#075E54] outline-none"
                              />
                          </div>
                          <table className="w-full text-sm text-left">
                              <thead className="bg-gray-50 text-gray-500">
                                  <tr>
                                      <th className="px-6 py-3">ID</th>
                                      <th className="px-6 py-3">Source</th>
                                      <th className="px-6 py-3">Customer</th>
                                      <th className="px-6 py-3">Items</th>
                                      <th className="px-6 py-3">Amount</th>
                                      <th className="px-6 py-3">Status</th>
                                      <th className="px-6 py-3 text-right">Actions</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                  {orders.filter(o => o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || o.id.includes(searchQuery)).map(order => (
                                      <tr key={order.id} className="hover:bg-gray-50">
                                          <td className="px-6 py-3 font-mono text-gray-500">#{order.id.slice(-6)}</td>
                                          <td className="px-6 py-3">
                                              {order.source === 'pos' ? <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">POS</span> : <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-bold">WEB</span>}
                                          </td>
                                          <td className="px-6 py-3 font-medium">{order.customerName}</td>
                                          <td className="px-6 py-3 text-gray-600 truncate max-w-xs">{order.items}</td>
                                          <td className="px-6 py-3 font-bold">${(order.totalAmount || 0).toFixed(2)}</td>
                                          <td className="px-6 py-3">
                                              <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize ${
                                                  order.status === 'completed' ? 'bg-green-100 text-green-800' : 
                                                  order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                                  'bg-yellow-100 text-yellow-800'
                                              }`}>
                                                  {order.status}
                                              </span>
                                          </td>
                                          <td className="px-6 py-3 text-right flex justify-end gap-2">
                                              <button onClick={() => setInvoiceOrder(order)} className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded text-gray-600" title="Print"><Printer size={16}/></button>
                                              <button onClick={() => onUpdateOrder(order.id, 'completed')} className="p-1.5 bg-green-50 hover:bg-green-100 text-green-600 rounded" title="Complete"><Check size={16}/></button>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </div>
              )}

              {/* --- INVENTORY VIEW --- */}
              {mainView === 'management' && managementView === 'inventory' && (
                  <div className="max-w-7xl mx-auto">
                      {/* VIEW */}
                      {inventorySubTab === 'view' && (
                          <div className="space-y-4 animate-fade-in">
                                <div className="flex justify-between items-center">
                                    <div className="flex gap-2 items-center">
                                        <div className="relative">
                                            <Search className="text-gray-400 absolute left-3 top-2.5" size={16}/>
                                            <input 
                                                className="border rounded-lg pl-10 pr-3 py-2 text-sm w-64 focus:ring-2 focus:ring-[#075E54] outline-none" 
                                                placeholder="Search products..."
                                                value={inventorySearchQuery}
                                                onChange={(e) => setInventorySearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <button 
                                            onClick={() => setInventoryReportOpen(true)}
                                            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm hover:bg-gray-50"
                                        >
                                            <Printer size={16}/> Generate Report
                                        </button>
                                    </div>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => {
                                                setSelectedProductForAdjust(null);
                                                setIsStockAdjustModalOpen(true);
                                            }}
                                            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm hover:bg-gray-50"
                                        >
                                            <ArrowLeftRight size={16}/> Stock In/Out
                                        </button>
                                        <button 
                                            onClick={() => {
                                                setEditingRowIndex(null);
                                                setIsProductModalOpen(true);
                                            }} 
                                            className="bg-[#075E54] text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow hover:bg-[#064e46]"
                                        >
                                            <Plus size={16}/> Add Product
                                        </button>
                                    </div>
                                </div>
                                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-gray-50 text-gray-500">
                                            <tr>
                                                <th className="px-4 py-3">Product</th>
                                                <th className="px-4 py-3 text-center">Stock</th>
                                                <th className="px-4 py-3 text-center">Status</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {parsedProducts.filter(p => p.name.toLowerCase().includes(inventorySearchQuery.toLowerCase())).map(p => (
                                                <tr key={p.id} className="hover:bg-gray-50">
                                                    <td className="px-4 py-3">
                                                        <div>
                                                            <p className="font-bold text-gray-800">{p.name}</p>
                                                            <p className="text-xs text-gray-500">{p.id} • {p.category}</p>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-center font-mono text-lg">{p.stock}</td>
                                                    <td className="px-4 py-3 text-center">
                                                        {p.stock <= p.minStock ? 
                                                            <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-bold">Low</span> : 
                                                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-bold">OK</span>
                                                        }
                                                    </td>
                                                    <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                                                        <button 
                                                            onClick={() => {
                                                                setEditingRowIndex(p._rowIndex);
                                                                setIsProductModalOpen(true);
                                                            }}
                                                            className="text-gray-500 hover:text-blue-600"
                                                            title="Edit"
                                                        >
                                                            <Edit size={16}/>
                                                        </button>
                                                        <button 
                                                            onClick={() => {
                                                                setSelectedProductForAdjust(p);
                                                                setIsStockAdjustModalOpen(true);
                                                            }}
                                                            className="text-[#075E54] hover:text-[#064e46] font-medium text-xs"
                                                        >
                                                            Adjust Stock
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                          </div>
                      )}

                      {/* SCANNER */}
                      {inventorySubTab === 'scanner' && (
                          <div className="flex flex-col md:flex-row gap-6 h-[600px] animate-fade-in">
                               <div className="flex-1 bg-black rounded-2xl overflow-hidden relative flex flex-col items-center justify-center">
                                   {isScanning ? (
                                       <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover"/>
                                   ) : (
                                       <div className="text-center text-gray-500">
                                           <Scan size={64} className="mx-auto mb-4 opacity-50"/>
                                           <p>Camera Inactive</p>
                                       </div>
                                   )}
                                   {isScanning && (
                                       <div className="absolute inset-0 border-2 border-[#075E54]/50 flex items-center justify-center">
                                           <div className="w-64 h-40 border-2 border-white/80 rounded-lg relative">
                                                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-red-500 -mt-1 -ml-1"></div>
                                                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-red-500 -mt-1 -mr-1"></div>
                                                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-red-500 -mb-1 -ml-1"></div>
                                                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-red-500 -mb-1 -mr-1"></div>
                                                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-red-500 animate-pulse"></div>
                                           </div>
                                       </div>
                                   )}
                                   <div className="absolute bottom-8 flex gap-4">
                                       <button onClick={isScanning ? stopScanner : startScanner} className="bg-white text-black px-6 py-3 rounded-full font-bold flex items-center gap-2 shadow-lg hover:bg-gray-100">
                                           <Camera size={20}/> {isScanning ? 'Stop Camera' : 'Start Camera'}
                                       </button>
                                       <button onClick={handleSimulatedScan} className="bg-[#075E54] text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-[#064e46]">
                                           Simulate Scan
                                       </button>
                                   </div>
                               </div>
                               
                               <div className="w-full md:w-96 bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                                   <div className="p-6 border-b bg-gray-50">
                                       <h3 className="font-bold text-gray-800 flex items-center gap-2"><Scan size={20}/> Scanned Item</h3>
                                   </div>
                                   <div className="flex-1 p-6 flex flex-col justify-center">
                                       {scannedCode ? (
                                           (() => {
                                               const product = parsedProducts.find(p => p.id === scannedCode);
                                               if (!product) return <div className="text-center text-red-500">Unknown Item Code: {scannedCode}</div>;
                                               return (
                                                   <div className="text-center">
                                                       <div className="w-32 h-32 bg-gray-100 rounded-xl mx-auto mb-4 overflow-hidden">
                                                           {product.image && <img src={product.image} className="w-full h-full object-cover"/>}
                                                       </div>
                                                       <h4 className="text-2xl font-bold text-gray-900 mb-1">{product.name}</h4>
                                                       <p className="text-gray-500 mb-6">{product.id}</p>
                                                       
                                                       <div className="flex items-center justify-center gap-4 mb-6">
                                                           <div className="text-center">
                                                               <div className="text-xs text-gray-400 uppercase">Current</div>
                                                               <div className="text-2xl font-mono font-bold">{product.stock}</div>
                                                           </div>
                                                           <ArrowRight className="text-gray-300"/>
                                                           <div className="text-center">
                                                               <div className="text-xs text-gray-400 uppercase">New</div>
                                                               <div className="text-2xl font-mono font-bold text-[#075E54]">{product.stock + 1}</div>
                                                           </div>
                                                       </div>

                                                       <div className="grid grid-cols-2 gap-3">
                                                           <button onClick={() => handleStockChange(product._rowIndex, 1, 'restock')} className="py-3 bg-[#075E54] text-white rounded-lg font-bold hover:bg-[#064e46] flex items-center justify-center gap-2"><Plus/> Add 1</button>
                                                           <button onClick={() => handleStockChange(product._rowIndex, -1, 'sale')} className="py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 flex items-center justify-center gap-2"><Minus/> Remove 1</button>
                                                       </div>
                                                       <button onClick={() => setScannedCode('')} className="mt-4 text-gray-400 hover:text-gray-600 text-sm underline">Scan Next Item</button>
                                                   </div>
                                               );
                                           })()
                                       ) : (
                                           <div className="text-center text-gray-400">
                                               <div className="w-20 h-20 border-4 border-dashed border-gray-200 rounded-xl mx-auto mb-4 flex items-center justify-center">
                                                   <Scan size={32} className="opacity-50"/>
                                               </div>
                                               <p>Ready to Scan</p>
                                               <p className="text-xs mt-2">Use camera or physical scanner</p>
                                               <input 
                                                 type="text" 
                                                 className="mt-4 w-full border p-2 rounded opacity-50 text-center" 
                                                 placeholder="Manual Code Entry"
                                                 onKeyDown={(e) => {
                                                     if(e.key === 'Enter') {
                                                         setScannedCode((e.target as HTMLInputElement).value);
                                                         (e.target as HTMLInputElement).value = '';
                                                     }
                                                 }}
                                               />
                                           </div>
                                       )}
                                   </div>
                               </div>
                          </div>
                      )}

                      {/* AUDIT */}
                      {inventorySubTab === 'audit' && (
                          <div className="space-y-6 animate-fade-in">
                              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center">
                                  <div>
                                      <h3 className="font-bold text-lg text-gray-800">Stock Reconciliation</h3>
                                      <p className="text-sm text-gray-500">Enter physical counts to adjust system inventory.</p>
                                  </div>
                                  <button 
                                    onClick={() => {
                                        Object.entries(auditData).forEach(([id, actual]) => {
                                            const p = parsedProducts.find(prod => prod.id === id);
                                            if (p && p.stock !== actual) {
                                                const diff = actual - p.stock;
                                                handleStockChange(p._rowIndex, diff, 'audit');
                                            }
                                        });
                                        setAuditData({});
                                        alert("Audit Completed & Stock Adjusted");
                                    }}
                                    className="px-6 py-3 bg-[#075E54] text-white rounded-lg font-bold shadow hover:bg-[#064e46] flex items-center gap-2"
                                  >
                                      <Save size={18}/> Commit Adjustments
                                  </button>
                              </div>

                              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                                  <table className="w-full text-left text-sm">
                                      <thead className="bg-gray-50 text-gray-500">
                                          <tr>
                                              <th className="px-6 py-3">Product</th>
                                              <th className="px-6 py-3 text-center">System Stock</th>
                                              <th className="px-6 py-3 text-center w-32">Actual Count</th>
                                              <th className="px-6 py-3 text-center">Discrepancy</th>
                                          </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-100">
                                          {parsedProducts.map(p => {
                                              const actual = auditData[p.id] !== undefined ? auditData[p.id] : p.stock;
                                              const diff = actual - p.stock;
                                              return (
                                                  <tr key={p.id} className={diff !== 0 ? 'bg-yellow-50' : ''}>
                                                      <td className="px-6 py-3 font-medium">{p.name}</td>
                                                      <td className="px-6 py-3 text-center font-mono">{p.stock}</td>
                                                      <td className="px-6 py-3">
                                                          <input 
                                                            type="number" 
                                                            className={`w-full border rounded px-2 py-1 text-center font-bold ${diff !== 0 ? 'border-yellow-500 text-yellow-800' : 'border-gray-200'}`}
                                                            value={auditData[p.id] ?? ''}
                                                            placeholder={p.stock.toString()}
                                                            onChange={(e) => setAuditData(prev => ({...prev, [p.id]: parseInt(e.target.value) || 0}))}
                                                          />
                                                      </td>
                                                      <td className="px-6 py-3 text-center">
                                                          {diff !== 0 ? (
                                                              <span className={`font-bold ${diff > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                  {diff > 0 ? '+' : ''}{diff}
                                                              </span>
                                                          ) : <span className="text-gray-300">-</span>}
                                                      </td>
                                                  </tr>
                                              );
                                          })}
                                      </tbody>
                                  </table>
                              </div>
                          </div>
                      )}

                      {/* FORECASTING */}
                      {inventorySubTab === 'forecasting' && (
                          <div className="space-y-6 animate-fade-in">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                   <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                       <h3 className="font-bold text-lg text-gray-800 mb-4">Reorder Point Analysis</h3>
                                       <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                                           {inventoryAnalytics.analyzedProducts.filter(p => p.analytics.status !== 'Healthy').map(p => (
                                               <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                                   <div>
                                                       <div className="font-bold text-gray-800">{p.name}</div>
                                                       <div className="text-xs text-gray-500">Avg Usage: {p.analytics.avgDailyUsage.toFixed(1)}/day</div>
                                                   </div>
                                                   <div className="text-right">
                                                       <div className="text-red-600 font-bold text-sm">ROP: {p.analytics.reorderPoint}</div>
                                                       <div className="text-blue-600 font-bold text-xs">EOQ: {p.analytics.economicOrderQuantity}</div>
                                                   </div>
                                               </div>
                                           ))}
                                           {inventoryAnalytics.analyzedProducts.filter(p => p.analytics.status !== 'Healthy').length === 0 && (
                                               <div className="text-center py-10 text-gray-400">Inventory levels are optimal.</div>
                                           )}
                                       </div>
                                   </div>
                                   
                                   <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
                                       <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-4">
                                           <DollarSign size={32}/>
                                       </div>
                                       <h3 className="text-3xl font-bold text-gray-900">${inventoryAnalytics.analyzedProducts.reduce((acc, p) => acc + p.analytics.budgetRequired, 0).toFixed(2)}</h3>
                                       <p className="text-gray-500 mt-2">Projected Capital for Restock</p>
                                       <p className="text-xs text-gray-400 mt-4 max-w-xs">Based on Economic Order Quantity (EOQ) model to minimize holding and ordering costs.</p>
                                   </div>
                              </div>
                          </div>
                      )}

                      {/* REPORTS */}
                      {inventorySubTab === 'reports' && (
                          <div className="space-y-6 animate-fade-in">
                              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                                  <h3 className="font-bold text-lg text-gray-800 mb-6">Inventory Value by Category</h3>
                                  <div className="flex items-end gap-4 h-64">
                                      {categoryValues.map((cat, i) => {
                                          const maxVal = Math.max(...categoryValues.map(c => c.value));
                                          const height = (cat.value / maxVal) * 100;
                                          return (
                                              <div key={i} className="flex-1 flex flex-col items-center group relative">
                                                  <div className="w-full bg-[#075E54] opacity-80 hover:opacity-100 transition-opacity rounded-t-md" style={{height: `${Math.max(height, 5)}%`}}></div>
                                                  <span className="mt-2 text-xs font-medium text-gray-600 rotate-45 origin-left translate-y-4 block whitespace-nowrap">{cat.name}</span>
                                                  <div className="absolute bottom-full mb-2 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                                                      ${cat.value.toFixed(0)}
                                                  </div>
                                              </div>
                                          );
                                      })}
                                  </div>
                                  <div className="h-8"></div>
                              </div>
                          </div>
                      )}

                      {/* TRACEABILITY */}
                      {inventorySubTab === 'traceability' && (
                          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
                              <table className="w-full text-left text-sm">
                                  <thead className="bg-gray-50 text-gray-500">
                                      <tr>
                                          <th className="px-6 py-3">Time</th>
                                          <th className="px-6 py-3">Product</th>
                                          <th className="px-6 py-3">Change</th>
                                          <th className="px-6 py-3">Reason</th>
                                          <th className="px-6 py-3">User</th>
                                      </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100">
                                      {stockMovements.map((move) => (
                                          <tr key={move.id} className="hover:bg-gray-50">
                                              <td className="px-6 py-3 text-gray-500 font-mono text-xs">
                                                  {new Date(move.timestamp).toLocaleString()}
                                              </td>
                                              <td className="px-6 py-3 font-medium text-gray-800">{move.productName}</td>
                                              <td className="px-6 py-3">
                                                  <span className={`font-bold ${move.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                      {move.change > 0 ? '+' : ''}{move.change}
                                                  </span>
                                              </td>
                                              <td className="px-6 py-3">
                                                  <span className={`px-2 py-0.5 rounded text-xs uppercase font-bold tracking-wider border ${
                                                      move.reason === 'sale' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                      move.reason === 'restock' ? 'bg-green-50 text-green-700 border-green-200' :
                                                      move.reason === 'audit' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                                      'bg-gray-50 text-gray-600 border-gray-200'
                                                  }`}>
                                                      {move.reason}
                                                  </span>
                                              </td>
                                              <td className="px-6 py-3 text-gray-500">{move.user}</td>
                                          </tr>
                                      ))}
                                      {stockMovements.length === 0 && (
                                          <tr><td colSpan={5} className="text-center py-8 text-gray-400">No stock movements recorded yet.</td></tr>
                                      )}
                                  </tbody>
                              </table>
                          </div>
                      )}
                  </div>
              )}

              {/* --- PROCUREMENT VIEW --- */}
              {mainView === 'management' && managementView === 'procurement' && (
                  <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
                       {/* Suppliers */}
                      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                           <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
                               <h3 className="font-bold text-gray-800">Suppliers</h3>
                               <button className="text-xs bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded">Add Supplier</button>
                           </div>
                           <table className="w-full text-sm text-left">
                               <thead className="bg-gray-50 text-gray-500">
                                   <tr>
                                       <th className="px-6 py-3">Name</th>
                                       <th className="px-6 py-3">Contact</th>
                                       <th className="px-6 py-3">Categories</th>
                                       <th className="px-6 py-3">Rating</th>
                                   </tr>
                               </thead>
                               <tbody className="divide-y divide-gray-100">
                                   {suppliers.map(s => (
                                       <tr key={s.id}>
                                           <td className="px-6 py-3 font-bold text-gray-700">{s.name}</td>
                                           <td className="px-6 py-3">
                                               <div className="text-xs">{s.email}</div>
                                               <div className="text-xs text-gray-500">{s.phone}</div>
                                           </td>
                                           <td className="px-6 py-3 text-xs text-gray-500">{s.categories.join(', ')}</td>
                                           <td className="px-6 py-3 text-yellow-500">{'★'.repeat(Math.round(s.rating))}</td>
                                       </tr>
                                   ))}
                               </tbody>
                           </table>
                      </div>

                      {/* Purchase Orders */}
                      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                          <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
                               <h3 className="font-bold text-gray-800">Active Purchase Orders</h3>
                               <button 
                                  onClick={() => {
                                      // Auto-generate PO for low stock items
                                      const lowStock = inventoryAnalytics.analyzedProducts.filter(p => p.stock <= p.minStock);
                                      if (lowStock.length === 0) {
                                          alert("No items below reorder point.");
                                          return;
                                      }
                                      
                                      const newPO: PurchaseOrder = {
                                          id: `PO-${Date.now()}`,
                                          supplierId: 'sup_1', // simplified logic
                                          status: 'ordered',
                                          items: lowStock.map(p => ({
                                              productId: p.id,
                                              productName: p.name,
                                              quantity: p.analytics.economicOrderQuantity || 10,
                                              unitCost: parseFloat(p.price) * 0.5 // Assume 50% margin
                                          })),
                                          totalCost: 0, // calculate below
                                          createdAt: Date.now(),
                                          expectedDelivery: Date.now() + (7 * 24 * 60 * 60 * 1000)
                                      };
                                      newPO.totalCost = newPO.items.reduce((sum, item) => sum + (item.quantity * item.unitCost), 0);
                                      setPurchaseOrders(prev => [newPO, ...prev]);
                                  }}
                                  className="text-xs bg-[#075E54] text-white hover:bg-[#064e46] px-3 py-1.5 rounded flex items-center gap-2"
                               >
                                   <Plus size={14}/> Generate PO (Auto)
                               </button>
                           </div>
                           <table className="w-full text-sm text-left">
                               <thead className="bg-gray-50 text-gray-500">
                                   <tr>
                                       <th className="px-6 py-3">PO ID</th>
                                       <th className="px-6 py-3">Date</th>
                                       <th className="px-6 py-3">Status</th>
                                       <th className="px-6 py-3">Items</th>
                                       <th className="px-6 py-3">Total</th>
                                       <th className="px-6 py-3 text-right">Action</th>
                                   </tr>
                               </thead>
                               <tbody className="divide-y divide-gray-100">
                                   {purchaseOrders.map(po => (
                                       <tr key={po.id}>
                                           <td className="px-6 py-3 font-mono text-gray-600">{po.id}</td>
                                           <td className="px-6 py-3 text-gray-500">{new Date(po.createdAt).toLocaleDateString()}</td>
                                           <td className="px-6 py-3">
                                               <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                                                   po.status === 'received' ? 'bg-green-100 text-green-700' : 
                                                   po.status === 'ordered' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100'
                                               }`}>
                                                   {po.status}
                                               </span>
                                           </td>
                                           <td className="px-6 py-3 text-xs text-gray-600 max-w-xs truncate">
                                               {po.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                                           </td>
                                           <td className="px-6 py-3 font-bold text-gray-700">${po.totalCost.toFixed(2)}</td>
                                           <td className="px-6 py-3 text-right">
                                               {po.status !== 'received' && (
                                                   <button 
                                                      onClick={() => {
                                                          // Receive PO
                                                          setPurchaseOrders(prev => prev.map(p => p.id === po.id ? {...p, status: 'received', receivedAt: Date.now()} : p));
                                                          // Update Inventory
                                                          po.items.forEach(item => {
                                                              const product = parsedProducts.find(p => p.id === item.productId);
                                                              if (product) {
                                                                  handleStockChange(product._rowIndex, item.quantity, 'restock');
                                                              }
                                                          });
                                                      }}
                                                      className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                                                   >
                                                       Receive
                                                   </button>
                                               )}
                                           </td>
                                       </tr>
                                   ))}
                                   {purchaseOrders.length === 0 && (
                                       <tr><td colSpan={6} className="text-center py-8 text-gray-400">No active purchase orders.</td></tr>
                                   )}
                               </tbody>
                           </table>
                      </div>
                  </div>
              )}
          </div>
      </main>

      {/* --- MODALS --- */}

      {/* Product Modal (Add/Edit) */}
      {isProductModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                  <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                      <h3 className="font-bold text-gray-800">{editingRowIndex !== null ? 'Edit Product' : 'Add Product'}</h3>
                      <button onClick={() => {setIsProductModalOpen(false); setEditingRowIndex(null);}}><X size={20} className="text-gray-500 hover:text-black"/></button>
                  </div>
                  <form onSubmit={handleProductSave} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                      {headers.map(header => (
                          <div key={header}>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{header}</label>
                              <input 
                                  name={header} 
                                  defaultValue={editingRowIndex !== null ? rows.find(r => r.originalIndex === editingRowIndex)?.values[headers.indexOf(header)] : ''}
                                  className="w-full p-2 border rounded focus:ring-2 focus:ring-[#075E54] outline-none"
                              />
                          </div>
                      ))}
                      <button type="submit" className="w-full py-3 bg-[#075E54] text-white rounded-lg font-bold hover:bg-[#064e46]">{editingRowIndex !== null ? 'Save Changes' : 'Add Item'}</button>
                  </form>
              </div>
          </div>
      )}

      {/* Stock Adjust Modal (In/Out) */}
      {isStockAdjustModalOpen && (
           <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
               <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                   <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2"><ArrowLeftRight size={18}/> Stock Adjustment</h3>
                        <button onClick={() => setIsStockAdjustModalOpen(false)}><X size={20} className="text-gray-500 hover:text-black"/></button>
                   </div>
                   <div className="p-6">
                       {!selectedProductForAdjust ? (
                           <div className="text-center py-8">
                               <p className="text-gray-500">Please select a product from the inventory list to adjust.</p>
                               <button onClick={() => setIsStockAdjustModalOpen(false)} className="mt-4 px-4 py-2 bg-gray-200 rounded text-gray-700 font-bold">Close</button>
                           </div>
                       ) : (
                           <div className="space-y-6">
                               <div>
                                   <div className="text-sm text-gray-500">Product</div>
                                   <div className="font-bold text-xl text-gray-800">{selectedProductForAdjust.name}</div>
                                   <div className="text-sm text-gray-500">Current Stock: <span className="font-bold text-gray-800">{selectedProductForAdjust.stock}</span></div>
                               </div>

                               <div className="flex bg-gray-100 p-1 rounded-lg">
                                   <button onClick={() => setStockAdjustType('in')} className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${stockAdjustType === 'in' ? 'bg-white text-green-600 shadow' : 'text-gray-500'}`}>Stock In (+)</button>
                                   <button onClick={() => setStockAdjustType('out')} className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${stockAdjustType === 'out' ? 'bg-white text-red-600 shadow' : 'text-gray-500'}`}>Stock Out (-)</button>
                               </div>

                               <div>
                                   <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Reason</label>
                                   <select 
                                    className="w-full p-2 border rounded-lg"
                                    value={stockAdjustReason}
                                    onChange={(e) => setStockAdjustReason(e.target.value)}
                                   >
                                       {stockAdjustType === 'in' ? (
                                           <>
                                            <option value="restock">Restock / Purchase</option>
                                            <option value="return">Customer Return</option>
                                            <option value="audit">Audit Correction</option>
                                           </>
                                       ) : (
                                           <>
                                            <option value="sale">Manual Sale</option>
                                            <option value="damage">Damaged / Expired</option>
                                            <option value="theft">Theft / Loss</option>
                                            <option value="internal">Internal Use</option>
                                            <option value="audit">Audit Correction</option>
                                           </>
                                       )}
                                   </select>
                               </div>

                               <div>
                                   <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Quantity</label>
                                   <input 
                                    type="number" 
                                    min="1"
                                    className="w-full p-2 border rounded-lg font-mono text-lg font-bold"
                                    value={stockAdjustQty}
                                    onChange={(e) => setStockAdjustQty(parseInt(e.target.value) || 0)}
                                   />
                               </div>

                               <button 
                                onClick={() => {
                                    if (stockAdjustQty <= 0) return;
                                    const change = stockAdjustType === 'in' ? stockAdjustQty : -stockAdjustQty;
                                    handleStockChange(selectedProductForAdjust._rowIndex, change, stockAdjustReason as any);
                                    setIsStockAdjustModalOpen(false);
                                    setStockAdjustQty(0);
                                }}
                                className={`w-full py-3 text-white rounded-lg font-bold ${stockAdjustType === 'in' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                               >
                                   Confirm {stockAdjustType === 'in' ? 'Addition' : 'Deduction'}
                               </button>
                           </div>
                       )}
                   </div>
               </div>
           </div>
      )}

      {/* POS Checkout Modal */}
      {isCheckoutModalOpen && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
              <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
                  <div className="bg-[#075E54] text-white p-6 text-center">
                      <h3 className="text-2xl font-bold">Confirm Payment</h3>
                      <p className="opacity-80">Total Due: ${(cartTotal * 1.05).toFixed(2)}</p>
                  </div>
                  <div className="p-6 space-y-6">
                      <div>
                          <label className="block text-sm font-bold text-gray-500 uppercase mb-3">Payment Method</label>
                          <div className="grid grid-cols-2 gap-4">
                              <button 
                                onClick={() => setPosPaymentMethod('card')}
                                className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${posPaymentMethod === 'card' ? 'border-[#075E54] bg-green-50 text-[#075E54]' : 'border-gray-200 hover:bg-gray-50'}`}
                              >
                                  <CreditCard size={24}/>
                                  <span className="font-bold">Card / Digital</span>
                              </button>
                              <button 
                                onClick={() => setPosPaymentMethod('cash')}
                                className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${posPaymentMethod === 'cash' ? 'border-[#075E54] bg-green-50 text-[#075E54]' : 'border-gray-200 hover:bg-gray-50'}`}
                              >
                                  <Banknote size={24}/>
                                  <span className="font-bold">Cash</span>
                              </button>
                          </div>
                      </div>
                      
                      <button 
                        onClick={processPOSSale}
                        className="w-full py-4 bg-[#075E54] text-white rounded-xl font-bold text-lg shadow-lg hover:bg-[#064e46] flex items-center justify-center gap-2"
                      >
                          <CheckCircle size={20}/> Complete Sale
                      </button>
                      <button onClick={() => setIsCheckoutModalOpen(false)} className="w-full py-2 text-gray-500 font-bold hover:text-black">Cancel</button>
                  </div>
              </div>
          </div>
      )}

      {/* Inventory Report Invoice Modal */}
      {inventoryReportOpen && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 print-modal">
              <div className="bg-white w-full max-w-2xl h-[85vh] p-8 rounded-none shadow-2xl flex flex-col">
                  <div className="flex-1 overflow-y-auto">
                      <div className="border-b-2 border-gray-800 pb-8 mb-8">
                          <div className="flex justify-between items-start">
                              <div>
                                  <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-1">STANLEY'S CAFE</h1>
                                  <p className="text-sm text-gray-500">INVENTORY VALUATION REPORT</p>
                              </div>
                              <div className="text-right">
                                  <h2 className="text-xl font-bold text-gray-400">STOCK REPORT</h2>
                                  <p className="text-sm font-mono">{new Date().toLocaleDateString()}</p>
                              </div>
                          </div>
                      </div>
                      
                      <div className="mb-8">
                          <table className="w-full text-sm text-left">
                              <thead className="border-b border-gray-300">
                                  <tr>
                                      <th className="py-2">Product</th>
                                      <th className="py-2">Category</th>
                                      <th className="py-2 text-center">Qty</th>
                                      <th className="py-2 text-right">Unit Cost</th>
                                      <th className="py-2 text-right">Total Value</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                  {parsedProducts.map(p => (
                                      <tr key={p.id}>
                                          <td className="py-2 font-medium">{p.name}</td>
                                          <td className="py-2 text-gray-500 text-xs uppercase">{p.category}</td>
                                          <td className="py-2 text-center font-mono">{p.stock}</td>
                                          <td className="py-2 text-right text-gray-500">${parseFloat(p.price || '0').toFixed(2)}</td>
                                          <td className="py-2 text-right font-bold">${(p.stock * (parseFloat(p.price) || 0)).toFixed(2)}</td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>

                      <div className="border-t-2 border-gray-800 pt-4">
                          <div className="flex justify-end text-xl font-bold">
                              <span className="mr-8">TOTAL INVENTORY VALUE:</span>
                              <span>${calculateInventoryTotalValue().toFixed(2)}</span>
                          </div>
                          <div className="flex justify-end text-sm text-gray-500 mt-1">
                              <span className="mr-8">Total Items Count:</span>
                              <span>{parsedProducts.reduce((acc, p) => acc + p.stock, 0)} units</span>
                          </div>
                      </div>
                  </div>

                  <div className="text-center space-y-4 mt-6 no-print">
                      <div className="flex gap-4 justify-center">
                          <button onClick={() => window.print()} className="px-6 py-2 bg-black text-white font-bold rounded hover:bg-gray-800 flex items-center gap-2"><Printer size={16}/> Print Report</button>
                          <button onClick={() => setInventoryReportOpen(false)} className="px-6 py-2 bg-gray-200 text-gray-800 font-bold rounded hover:bg-gray-300">Close</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Order Invoice Modal */}
      {invoiceOrder && (
          <div id="invoice-modal" className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 print-modal">
              <div className="bg-white w-full max-w-lg min-h-[600px] p-8 rounded-none shadow-2xl flex flex-col">
                  <div className="flex-1 border-b-2 border-gray-800 pb-8 mb-8">
                      <div className="text-center mb-8">
                          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight mb-2">STANLEY'S CAFE</h1>
                          <p className="text-sm text-gray-500">123 Coffee Lane, Brewtown, CA</p>
                          <p className="text-sm text-gray-500">Tel: (555) 123-4567</p>
                      </div>
                      <div className="flex justify-between items-end mb-8 font-mono text-sm">
                          <div>
                              <p className="text-gray-500">ORDER #</p>
                              <p className="font-bold text-xl">{invoiceOrder.id.slice(-6)}</p>
                          </div>
                          <div className="text-right">
                              <p className="text-gray-500">DATE</p>
                              <p>{new Date(invoiceOrder.timestamp).toLocaleDateString()}</p>
                          </div>
                      </div>
                      <div className="mb-8">
                          <p className="text-xs text-gray-500 mb-1">CUSTOMER</p>
                          <p className="font-bold text-lg">{invoiceOrder.customerName}</p>
                          {invoiceOrder.paymentMethod && <p className="text-xs text-gray-400 mt-1 uppercase">Paid via {invoiceOrder.paymentMethod}</p>}
                      </div>
                      <div className="border-t border-b border-gray-200 py-4 mb-4">
                          <div className="grid grid-cols-1 gap-2 text-sm">
                              {invoiceOrder.items.split(',').map((item, i) => (
                                  <div key={i} className="flex justify-between">
                                      <span>{item.trim()}</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                      {invoiceOrder.totalAmount && (
                          <div className="flex justify-between text-xl font-bold mt-4">
                              <span>TOTAL</span>
                              <span>${invoiceOrder.totalAmount.toFixed(2)}</span>
                          </div>
                      )}
                  </div>
                  <div className="text-center space-y-4">
                      <p className="font-mono text-xs">THANK YOU FOR YOUR BUSINESS!</p>
                      <div className="flex gap-4 justify-center no-print">
                          <button onClick={() => window.print()} className="px-6 py-2 bg-black text-white font-bold rounded hover:bg-gray-800">Print Receipt</button>
                          <button onClick={() => setInvoiceOrder(null)} className="px-6 py-2 bg-gray-200 text-gray-800 font-bold rounded hover:bg-gray-300">Close</button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default AdminDashboard;
