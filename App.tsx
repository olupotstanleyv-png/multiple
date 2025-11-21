


import React, { useState, useMemo, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import AdminDashboard from './components/AdminDashboard';
import LiveInterface from './components/LiveInterface';
import CreationStudio from './components/CreationStudio';
import CustomerSupport from './components/CustomerSupport';
import BlogPage from './components/BlogPage';
import RegistrationPage from './components/RegistrationPage';
import { Order, Feedback, BlogPost, User, Delivery, DeliveryAgent, GeoLocation } from './types';
import { DEFAULT_CSV_DATA, INITIAL_AGENTS } from './constants';
import { MessageSquare, ShieldCheck, Store, CheckCircle, Home, Wrench, ShoppingBag, HelpCircle, BookOpen, UserPlus, ArrowRight, Globe, ChevronDown, LogOut, Package, Car, Coffee, PenTool, ArrowLeft, AlignJustify } from 'lucide-react';

type ViewState = 'landing' | 'chat' | 'admin' | 'live' | 'create' | 'support' | 'blog' | 'register' | 'category';

const BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=2070&auto=format&fit=crop", // Coffee Pour
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=2047&auto=format&fit=crop", // Cafe Interior
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070&auto=format&fit=crop", // Restaurant Vibes
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=2070&auto=format&fit=crop"  // Coffee Cup
];

const PRODUCT_CATEGORIES = [
  "Coffee",
  "Tea",
  "Bakery",
  "Breakfast",
  "Sandwiches",
  "Salads",
  "Dessert",
  "Cold Drinks",
  "Merchandise"
];

const LANGUAGES = [
  { code: 'en', name: 'English', greeting: "Hello! Welcome to Stanley's Cafe. Would you like to see our menu or order a coffee?" },
  { code: 'es', name: 'Español', greeting: "¡Hola! Bienvenido a Stanley's Cafe. ¿Te gustaría ver nuestro menú o pedir un café?" },
  { code: 'fr', name: 'Français', greeting: "Bonjour! Bienvenue chez Stanley's Cafe. Voulez-vous voir notre menu ou commander un café?" },
  { code: 'de', name: 'Deutsch', greeting: "Hallo! Willkommen im Stanley's Cafe. Möchten Sie unser Menü sehen oder einen Kaffee bestellen?" },
  { code: 'zh', name: '中文 (Chinese)', greeting: "您好！欢迎来到 Stanley's Cafe。您想看菜单还是点杯咖啡？" },
  { code: 'ar', name: 'العربية (Arabic)', greeting: "مرحباً! أهلاً بك في مقهى ستانلي. هل ترغب في الاطلاع على القائمة أو طلب قهوة؟" },
  { code: 'hi', name: 'हिन्दी (Hindi)', greeting: "नमस्ते! स्टेनली कैफे में आपका स्वागत है। क्या आप हमारा मेनू देखना चाहेंगे या कॉफी ऑर्डर करना चाहेंगे?" },
];

const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: '1',
    title: 'The Secret to Our Signature Roast',
    excerpt: 'Discover the journey of our beans from sustainable farms in Ethiopia to your cup.',
    content: `At Stanley's Cafe, we believe great coffee starts at the source.

Our signature blend uses 100% Arabica beans sourced directly from fair-trade cooperatives in Ethiopia and Colombia. 

**Why it matters:**
- **Sustainability:** We pay above-market rates to support farmers.
- **Flavor:** High-altitude growing conditions create complex floral and fruity notes.
- **Roasting:** Small-batch roasting ensures every bean is developed to perfection.

Come in today and taste the difference in our new seasonal pour-over!`,
    author: 'Stanley',
    date: new Date().toLocaleDateString(),
    imageUrl: 'https://images.unsplash.com/photo-1447933601400-b8a9dc8da731?q=80&w=800&auto=format&fit=crop'
  },
  {
    id: '2',
    title: 'New Vegan Pastries Have Arrived!',
    excerpt: 'Indulge without compromise. Try our new line of plant-based treats.',
    content: `We heard your requests, and we delivered! 

Our bakery counter now features a dedicated section for vegan delights.

**New Items:**
- **Vegan Blueberry Scones:** Moist, crumbly, and bursting with fruit.
- **Avocado Dark Chocolate Brownies:** Rich, fudgy, and completely dairy-free.
- **Banana Walnut Bread:** A classic comfort food, reimagined.

Pair them with our Oat Milk Latte for the perfect afternoon pick-me-up.`,
    author: 'Sarah (Head Baker)',
    date: new Date(Date.now() - 86400000 * 2).toLocaleDateString(),
    imageUrl: 'https://images.unsplash.com/photo-1545216560-6843019f7a3f?q=80&w=800&auto=format&fit=crop'
  }
];

const App: React.FC = () => {
  // --- Persistent State Initialization ---
  const [sheetData, setSheetData] = useState<string | null>(() => {
    return localStorage.getItem('omnichat_sheet_data') || DEFAULT_CSV_DATA;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('omnichat_orders');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [feedbacks, setFeedbacks] = useState<Feedback[]>(() => {
    try {
      const saved = localStorage.getItem('omnichat_feedbacks');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => {
    try {
      const saved = localStorage.getItem('omnichat_blog_posts');
      return saved ? JSON.parse(saved) : INITIAL_BLOG_POSTS;
    } catch (e) { return INITIAL_BLOG_POSTS; }
  });
  
  // User Persistence
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('omnichat_users');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  // Delivery State Persistence
  const [deliveries, setDeliveries] = useState<Delivery[]>(() => {
      try {
          const saved = localStorage.getItem('omnichat_deliveries');
          return saved ? JSON.parse(saved) : [];
      } catch (e) { return []; }
  });

  const [agents, setAgents] = useState<DeliveryAgent[]>(() => {
      try {
          const saved = localStorage.getItem('omnichat_agents');
          return saved ? JSON.parse(saved) : INITIAL_AGENTS as DeliveryAgent[];
      } catch (e) { return INITIAL_AGENTS as DeliveryAgent[]; }
  });

  const [currentUser, setCurrentUser] = useState<User | undefined>(undefined);

  // --- Persistence Effects ---
  useEffect(() => {
    localStorage.setItem('omnichat_sheet_data', sheetData || '');
  }, [sheetData]);

  useEffect(() => {
    localStorage.setItem('omnichat_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('omnichat_feedbacks', JSON.stringify(feedbacks));
  }, [feedbacks]);

  useEffect(() => {
    localStorage.setItem('omnichat_blog_posts', JSON.stringify(blogPosts));
  }, [blogPosts]);

  useEffect(() => {
    localStorage.setItem('omnichat_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('omnichat_deliveries', JSON.stringify(deliveries));
  }, [deliveries]);

  useEffect(() => {
    localStorage.setItem('omnichat_agents', JSON.stringify(agents));
  }, [agents]);


  const [currentView, setCurrentView] = useState<ViewState>('landing');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  // Language State
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0]);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isProductMenuOpen, setIsProductMenuOpen] = useState(false);

  // Background Slideshow State
  const [currentBgIndex, setCurrentBgIndex] = useState(0);

  useEffect(() => {
    if (currentView === 'landing') {
        const interval = setInterval(() => {
            setCurrentBgIndex(prev => (prev + 1) % BACKGROUND_IMAGES.length);
        }, 5000);
        return () => clearInterval(interval);
    }
  }, [currentView]);

  const handleAddOrder = (orderData: Omit<Order, 'id' | 'timestamp' | 'status'>) => {
    const newOrder: Order = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      status: 'pending',
      ...orderData
    };
    setOrders(prev => [newOrder, ...prev]);
  };

  const handleUpdateOrder = (id: string, status: Order['status']) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  const handleAddFeedback = (feedbackData: Omit<Feedback, 'id' | 'timestamp'>) => {
      const newFeedback: Feedback = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          ...feedbackData
      };
      setFeedbacks(prev => [newFeedback, ...prev]);
  };

  const handleAddBlogPost = (postData: Omit<BlogPost, 'id' | 'date'>) => {
      const newPost: BlogPost = {
          id: Date.now().toString(),
          date: new Date().toLocaleDateString(),
          ...postData
      };
      setBlogPosts(prev => [newPost, ...prev]);
  };

  const handleUpdateBlogPost = (id: string, updatedPost: Partial<BlogPost>) => {
      setBlogPosts(prev => prev.map(post => post.id === id ? { ...post, ...updatedPost } : post));
  };

  const handleDeleteBlogPost = (id: string) => {
      setBlogPosts(prev => prev.filter(post => post.id !== id));
  };

  // Delivery Handlers
  const handleAddDelivery = (delivery: Delivery) => {
      setDeliveries(prev => [delivery, ...prev]);
  };

  const handleUpdateDelivery = (id: string, updates: Partial<Delivery>) => {
      setDeliveries(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  };

  const handleAssignAgent = (deliveryId: string, agentId: string) => {
      setDeliveries(prev => prev.map(d => d.id === deliveryId ? { ...d, agentId, status: 'assigned', assignedTime: Date.now() } : d));
      setAgents(prev => prev.map(a => a.id === agentId ? { ...a, status: 'busy', currentOrderId: deliveryId } : a));
  };

  const handleUpdateAgentLocation = (agentId: string, location: GeoLocation) => {
      setAgents(prev => prev.map(a => a.id === agentId ? { ...a, location } : a));
  };

  const handleRegister = (userData: User) => {
      const newUser = { ...userData, id: Date.now().toString() };
      setUsers(prev => [...prev, newUser]);
      setCurrentUser(newUser);
      setCurrentView('chat');
  };

  // Parse Sheet Data for Menu Display
  const menuItems = useMemo(() => {
      if (!sheetData) return [];
      const lines = sheetData.split('\n');
      if (lines.length < 2) return [];
      
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''));
      const items = [];

      for(let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          const row = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
          const obj: any = {};
          headers.forEach((h, idx) => obj[h] = row[idx]);

          // Flexible Key Mapping
          items.push({
              id: obj['item id'] || obj['id'],
              name: obj['item name'] || obj['name'],
              category: obj['category'] || 'General',
              price: obj['price'] || '0',
              description: obj['description'] || '',
              image: obj['image url'] || obj['image'] || '',
              stock: parseInt(obj['stock'] || '0'),
          });
      }
      return items;
  }, [sheetData]);

  const handleCategoryClick = (category: string) => {
      setSelectedCategory(category);
      setIsProductMenuOpen(false);
      setCurrentView('category');
  };

  const scrollToMenu = () => {
    if (currentView !== 'landing') {
        setCurrentView('landing');
        // Need a slight delay to allow render
        setTimeout(() => {
             document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    } else {
        document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // --- Main Layout Components ---

  const Navigation = () => (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-white/90 backdrop-blur-md border-b border-gray-200 z-50 flex items-center justify-between px-4 sm:px-8 transition-all shadow-sm">
        <div className="flex items-center gap-8">
            <div 
                onClick={() => {
                    setCurrentView('landing');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-2 opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
            >
                <div className="w-8 h-8 bg-[#075E54] rounded-lg flex items-center justify-center shadow-sm text-white">
                    <Coffee size={18} />
                </div>
                <span className="font-extrabold text-lg tracking-tight text-gray-800 hidden md:block">Stanley's Cafe</span>
            </div>

            {/* Nav Links */}
            <div className="hidden md:flex items-center gap-6">
                <button 
                    onClick={() => {
                        setCurrentView('landing');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex items-center gap-2 text-gray-600 hover:text-[#075E54] font-medium transition-colors"
                >
                    <Home size={18} />
                    <span>Home</span>
                </button>
                
                {/* Menu Dropdown */}
                <div className="relative">
                    <button 
                        onClick={() => setIsProductMenuOpen(!isProductMenuOpen)}
                        className="flex items-center gap-2 text-gray-600 hover:text-[#075E54] font-medium transition-colors"
                    >
                        <AlignJustify size={18} />
                        <span>Menu</span>
                        <ChevronDown size={14} className={`transition-transform ${isProductMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isProductMenuOpen && (
                         <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 animate-fade-in overflow-hidden">
                             {PRODUCT_CATEGORIES.map(cat => (
                                 <button 
                                    key={cat}
                                    onClick={() => handleCategoryClick(cat)}
                                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-700 hover:text-[#075E54] transition-colors border-b border-gray-50 last:border-none"
                                 >
                                     {cat}
                                 </button>
                             ))}
                         </div>
                    )}
                </div>

                <button 
                    onClick={() => setCurrentView('blog')}
                    className="flex items-center gap-2 text-gray-600 hover:text-[#075E54] font-medium transition-colors"
                >
                    <BookOpen size={18} />
                    <span>Blog</span>
                </button>
                <button 
                    onClick={() => setCurrentView('support')}
                    className="flex items-center gap-2 text-gray-600 hover:text-[#075E54] font-medium transition-colors"
                >
                    <HelpCircle size={18} />
                    <span>Support</span>
                </button>
            </div>
        </div>

        <div className="flex items-center gap-3">
            {/* Language Selector */}
            <div className="relative">
                <button 
                    onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-gray-100 text-gray-600 font-medium text-sm transition-colors"
                >
                    <Globe size={18} />
                    <span className="hidden sm:inline">{selectedLang.code.toUpperCase()}</span>
                    <ChevronDown size={14} className={`transition-transform ${isLangMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isLangMenuOpen && (
                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 animate-fade-in">
                        {LANGUAGES.map(lang => (
                            <button 
                                key={lang.code}
                                onClick={() => {
                                    setSelectedLang(lang);
                                    setIsLangMenuOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center justify-between ${selectedLang.code === lang.code ? 'text-[#075E54] font-bold' : 'text-gray-700'}`}
                            >
                                {lang.name}
                                {selectedLang.code === lang.code && <CheckCircle size={14}/>}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            
            <button 
                onClick={() => setCurrentView('chat')}
                className="flex items-center gap-2 px-4 py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-full font-bold text-sm shadow-sm hover:shadow-md transition-all active:scale-95"
            >
                <MessageSquare size={18} className="fill-current"/>
                <span className="hidden sm:inline">Chat with AI Barista</span>
            </button>
            <button 
                onClick={() => setCurrentView('admin')}
                className="flex items-center justify-center w-9 h-9 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 rounded-full transition-all"
                title="Admin Dashboard"
            >
                <ShieldCheck size={18} />
            </button>
        </div>
    </nav>
  );

  const Footer = () => (
    <footer className="py-8 text-center text-gray-500 text-sm bg-gray-50 border-t border-gray-200 relative z-10">
        <p>&copy; {new Date().getFullYear()} Stanley's Cafe. Powered by Google Gemini.</p>
        <div className="mt-2 flex justify-center gap-4">
            <button onClick={() => setCurrentView('support')} className="hover:text-[#075E54]">Help Center</button>
            <button onClick={() => setCurrentView('blog')} className="hover:text-[#075E54]">Blog</button>
        </div>
    </footer>
  );

  const MainLayout: React.FC<{children: React.ReactNode}> = ({children}) => (
      <div className="flex flex-col min-h-screen w-full bg-gray-50 relative overflow-x-hidden font-sans text-gray-900 pt-16">
          <style>{`
            @keyframes slideInRight {
                from { opacity: 0; transform: translateX(50px); }
                to { opacity: 1; transform: translateX(0); }
            }
            .animate-slide-right {
                animation: slideInRight 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
            }
            .bg-crossfade {
                transition: opacity 1.5s ease-in-out;
            }
            `}</style>
            <Navigation />
            <div className="flex-1">
                {children}
            </div>
            <Footer />
      </div>
  );

  const renderContent = () => {
    const sharedProps = {
        sheetData,
        onUpdateSheetData: setSheetData,
        orders,
        feedbacks,
        blogPosts,
        users,
        deliveries,
        agents,
        onAddDelivery: handleAddDelivery,
        onUpdateDelivery: handleUpdateDelivery,
        onAssignAgent: handleAssignAgent,
        onUpdateAgentLocation: handleUpdateAgentLocation,
        onAddOrder: handleAddOrder,
        onUpdateOrder: handleUpdateOrder,
        onAddFeedback: handleAddFeedback,
        onAddBlogPost: handleAddBlogPost,
        onUpdateBlogPost: handleUpdateBlogPost,
        onDeleteBlogPost: handleDeleteBlogPost,
        onBack: () => setCurrentView('landing'),
        currentLanguage: selectedLang.name,
        initialGreeting: selectedLang.greeting,
        currentUser: currentUser
    };

    switch (currentView) {
      case 'chat':
        return <ChatInterface {...sharedProps} />;
      case 'admin':
        return <AdminDashboard {...sharedProps} />;
      case 'live':
          return (
              <div className="h-screen w-full bg-gray-900 relative">
                  <div className="absolute top-4 left-4 z-10">
                      <button onClick={() => setCurrentView('landing')} className="text-white/50 hover:text-white flex items-center gap-2">
                          <Home size={20} /> Back
                      </button>
                  </div>
                  <LiveInterface {...sharedProps} />
              </div>
          );
       case 'create':
            return (
                <div className="h-screen w-full flex flex-col relative">
                    <div className="bg-white border-b px-4 py-2 flex items-center">
                        <button onClick={() => setCurrentView('landing')} className="text-gray-500 hover:text-black flex items-center gap-2 mr-4">
                            <Home size={20} /> Back
                        </button>
                        <span className="font-bold">Studio</span>
                    </div>
                    <CreationStudio />
                </div>
            );
       case 'support':
            return (
                <MainLayout>
                    <CustomerSupport 
                        onBack={() => setCurrentView('landing')}
                        onStartChat={() => setCurrentView('chat')}
                    />
                </MainLayout>
            );
       case 'blog':
            return (
                <MainLayout>
                    <BlogPage 
                        posts={blogPosts}
                        onBack={() => setCurrentView('landing')}
                    />
                </MainLayout>
            );
       case 'register':
            // Keeping component in codebase but not linked from nav, just in case.
            return (
                <MainLayout>
                    <RegistrationPage 
                        onBack={() => setCurrentView('landing')}
                        onRegister={handleRegister} 
                    />
                </MainLayout>
            );
       case 'category':
            // Category Page View
            const categoryItems = menuItems.filter(item => item.category === selectedCategory);
            return (
                <MainLayout>
                    <div className="bg-white py-12 px-4 sm:px-8 min-h-[80vh]">
                        <div className="max-w-6xl mx-auto">
                            <button onClick={() => setCurrentView('landing')} className="mb-8 flex items-center gap-2 text-gray-500 hover:text-[#075E54]">
                                <ArrowLeft size={18}/> Back to Home
                            </button>
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">{selectedCategory}</h1>
                            <p className="text-gray-500 mb-8">Browse our selection of quality items from {selectedCategory}.</p>
                            
                            {categoryItems.length === 0 ? (
                                <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
                                    No products found in this category.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                    {categoryItems.map((item, idx) => (
                                        <div key={idx} className="group bg-gray-50 rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-100">
                                            <div className="h-48 overflow-hidden relative">
                                                <img 
                                                   src={item.image} 
                                                   alt={item.name} 
                                                   className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                                                   onError={(e) => e.currentTarget.style.display = 'none'} 
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                                {item.stock === 0 && (
                                                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-20">
                                                        <span className="bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-lg">Sold Out</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-6">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h4 className="font-bold text-lg text-gray-900 group-hover:text-[#075E54] transition-colors">{item.name}</h4>
                                                    <span className="font-bold text-[#075E54] bg-[#075E54]/10 px-2 py-1 rounded-lg text-sm">${item.price}</span>
                                                </div>
                                                <p className="text-gray-600 text-sm mb-4 line-clamp-2 h-10">{item.description}</p>
                                                <button 
                                                   onClick={() => setCurrentView('chat')}
                                                   className="w-full py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold text-sm hover:bg-[#075E54] hover:text-white hover:border-[#075E54] transition-all flex items-center justify-center gap-2"
                                                >
                                                    <MessageSquare size={16} /> Order via Chat
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </MainLayout>
            );
      default:
        return (
           <MainLayout>
             {/* Hero Section */}
             <div className="flex flex-col items-center justify-center pt-16 pb-20 px-4 text-center relative overflow-hidden min-h-[85vh] -mt-16">
                {/* Animated Background */}
                <div className="absolute inset-0 z-0 bg-black">
                    {BACKGROUND_IMAGES.map((img, index) => (
                        <img 
                            key={index}
                            src={img} 
                            alt="Cafe Background" 
                            className={`absolute inset-0 w-full h-full object-cover bg-crossfade ${
                                index === currentBgIndex ? 'opacity-60' : 'opacity-0'
                            }`}
                        />
                    ))}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/30 to-white z-10"></div>
                </div>

                <div className="z-10 max-w-4xl space-y-8 relative flex flex-col items-center mt-20">
                    <div className="animate-slide-right">
                        <span className="inline-block py-1 px-3 rounded-full bg-black/80 text-white font-bold text-xs sm:text-sm mb-4 border border-white/20 uppercase tracking-wider backdrop-blur-md">
                            Artisanal Coffee & Eats
                        </span>
                        <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 tracking-tight leading-[1.1] mb-2 drop-shadow-xl">
                          Stanley's Cafe <br/>
                          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#25D366] to-[#075E54] drop-shadow-sm">Experience Taste</span>
                        </h1>
                    </div>
                    
                    <div className="animate-slide-right" style={{animationDelay: '0.2s'}}>
                         <div className="max-w-2xl mx-auto bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-white/60 shadow-sm">
                            <p className="text-base sm:text-lg text-gray-800 leading-relaxed font-medium">
                               Connect with our AI barista to <strong>customize your drink</strong>, <strong>check real-time pastry stock</strong>, and <strong>place an order</strong> instantly in {selectedLang.name}.
                            </p>
                         </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 animate-slide-right" style={{animationDelay: '0.4s'}}>
                       <button 
                         onClick={() => setCurrentView('chat')}
                         className="w-full sm:w-auto px-8 py-4 bg-[#075E54] hover:bg-[#064e46] text-white rounded-xl font-bold text-xl shadow-xl transition-transform hover:-translate-y-1 flex items-center justify-center gap-3 ring-4 ring-[#075E54]/20"
                       >
                          <MessageSquare size={24} className="fill-current"/>
                          <span>Chat with AI Barista</span>
                       </button>
                       <button 
                         onClick={scrollToMenu}
                         className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-gray-100 text-[#075E54] rounded-xl font-bold text-xl shadow-lg transition-transform hover:-translate-y-1 flex items-center justify-center gap-3 border border-gray-200"
                       >
                          <Coffee size={24} />
                          <span>Browse Menu</span>
                       </button>
                    </div>
                </div>
             </div>

             {/* Featured Products Section */}
             <div id="menu-section" className="relative bg-white py-20 px-4 sm:px-8 z-10">
                 <div className="max-w-6xl mx-auto">
                     <div className="text-center mb-16">
                         <div className="flex items-center justify-center gap-2 mb-3 text-[#075E54]">
                            <ShoppingBag size={24} />
                            <span className="font-bold uppercase tracking-widest text-sm">Freshly Made</span>
                         </div>
                         <h2 className="text-4xl font-extrabold text-gray-900">Our Menu Favorites</h2>
                         <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
                             Explore our selection of ethically sourced coffees, fresh pastries, and hearty sandwiches. 
                             Use the chatbot to ask about allergens or dietary options!
                         </p>
                     </div>

                     {/* Show just a few categories as preview */}
                     {['Coffee', 'Bakery', 'Breakfast'].map((category) => (
                         <div key={category} className="mb-16">
                             <div className="flex justify-between items-end mb-8 pb-2 border-b border-gray-100">
                                 <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                     <span className="bg-[#075E54] w-2 h-8 rounded-full"></span>
                                     {category}
                                 </h3>
                                 <button onClick={() => handleCategoryClick(category)} className="text-[#075E54] font-bold text-sm hover:underline">View All</button>
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                 {menuItems.filter(i => i.category === category).slice(0, 3).map((item, idx) => (
                                     <div key={idx} className="group bg-gray-50 rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-100">
                                         <div className="h-48 overflow-hidden relative">
                                             <img 
                                                src={item.image} 
                                                alt={item.name} 
                                                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                                                onError={(e) => e.currentTarget.style.display = 'none'} 
                                             />
                                             <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                         </div>
                                         <div className="p-6">
                                             <div className="flex justify-between items-start mb-2">
                                                 <h4 className="font-bold text-lg text-gray-900 group-hover:text-[#075E54] transition-colors">{item.name}</h4>
                                                 <span className="font-bold text-[#075E54] bg-[#075E54]/10 px-2 py-1 rounded-lg text-sm">${item.price}</span>
                                             </div>
                                             <p className="text-gray-600 text-sm mb-4 line-clamp-2 h-10">{item.description}</p>
                                             <button 
                                                onClick={() => setCurrentView('chat')}
                                                className="w-full py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold text-sm hover:bg-[#075E54] hover:text-white hover:border-[#075E54] transition-all flex items-center justify-center gap-2"
                                             >
                                                 <MessageSquare size={16} /> Order via Chat
                                             </button>
                                         </div>
                                     </div>
                                 ))}
                             </div>
                         </div>
                     ))}
                 </div>
             </div>
           </MainLayout>
        );
    }
  };

  return <>{renderContent()}</>;
};

export default App;