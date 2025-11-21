
import React, { useState } from 'react';
import { MessageSquare, ChevronDown, ChevronUp, Mail, Phone, Search, HelpCircle, ArrowLeft, Info, PhoneCall, Cpu, Database, Zap, Users, PackageCheck, Truck, Coffee, Utensils } from 'lucide-react';

interface CustomerSupportProps {
  onBack: () => void;
  onStartChat: () => void;
}

const FAQS = [
  {
    question: "What are your opening hours?",
    answer: "We are open Monday through Friday from 7:00 AM to 8:00 PM, and Weekends from 8:00 AM to 9:00 PM."
  },
  {
    question: "Do you offer vegan or gluten-free options?",
    answer: "Yes! We have a variety of vegan pastries and milk alternatives (Oat, Almond, Soy). We also offer gluten-free bread for our sandwiches."
  },
  {
    question: "Is there free Wi-Fi available?",
    answer: "Absolutely. We offer high-speed free Wi-Fi for all our customers. You can find the password on your receipt or ask our staff."
  },
  {
    question: "How can I place an order online?",
    answer: "You can place an order directly through our Chatbot on this website! Just click 'Order Now' or 'Start Chat Order' to browse the menu and purchase."
  },
  {
    question: "Do you take reservations?",
    answer: "We operate mostly on a first-come, first-served basis, but we do accept reservations for groups of 6 or more. Please contact us to book."
  },
  {
    question: "Where are you located?",
    answer: "We are located at 123 Coffee Lane, Brewtown, CA 90210. There is parking available at the rear of the building."
  }
];

const CustomerSupport: React.FC<CustomerSupportProps> = ({ onBack, onStartChat }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  const filteredFaqs = FAQS.filter(f => 
    f.question.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-[#075E54] text-white pt-12 pb-24 px-6 relative overflow-hidden shadow-lg">
        {/* Background Image Layer */}
        <div className="absolute inset-0 z-0">
            <img 
                src="https://images.unsplash.com/photo-1453614512568-c4024d13c247?q=80&w=2832&auto=format&fit=crop" 
                alt="Customer Support Background" 
                className="w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#075E54]/90 to-[#075E54]/70"></div>
        </div>

        <button 
            onClick={onBack} 
            className="absolute top-6 left-6 text-white/80 hover:text-white flex items-center gap-2 transition-colors font-medium z-20"
        >
            <ArrowLeft size={20} /> Back to Home
        </button>
        <div className="max-w-4xl mx-auto text-center relative z-10 pt-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">Customer Service Hub</h1>
          <p className="text-xl text-green-100 max-w-2xl mx-auto">How can we help you today? Browse our FAQs, learn more about us, or get in touch.</p>
          
          {/* Search Bar */}
          <div className="mt-10 max-w-xl mx-auto relative">
            <input 
                type="text" 
                placeholder="Search for answers..." 
                className="w-full py-4 pl-12 pr-4 rounded-full text-gray-800 shadow-xl focus:outline-none focus:ring-4 focus:ring-green-400/30 transition-shadow"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-4 top-4 text-gray-400" size={20} />
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full px-6 pb-20 relative z-20 -mt-16 space-y-12">
        
        {/* About Us Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden flex flex-col md:flex-row">
           <div className="md:w-1/3 h-64 md:h-auto relative">
               <img 
                src="https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=800&auto=format&fit=crop" 
                alt="Cafe Interior" 
                className="w-full h-full object-cover"
               />
               <div className="absolute inset-0 bg-[#075E54]/20"></div>
           </div>
           <div className="p-8 md:p-10 flex-1 flex flex-col justify-center">
               <div className="flex items-center gap-2 mb-4 text-[#075E54]">
                   <Info size={24} />
                   <h2 className="text-sm font-bold uppercase tracking-wider">About Us</h2>
               </div>
               <h3 className="text-3xl font-bold text-gray-900 mb-4">Welcome to Stanley's Cafe</h3>
               <p className="text-gray-600 leading-relaxed text-lg mb-6">
                   Established in 2024, Stanley's Cafe blends the warmth of traditional hospitality with cutting-edge convenience. 
                   We pride ourselves on serving artisanal coffee and freshly baked pastries, sourced from local ingredients.
               </p>
               
               <div className="space-y-4">
                   {/* Our Team */}
                   <div className="bg-gray-50 p-5 rounded-xl border border-gray-100">
                       <h4 className="font-bold text-gray-800 mb-2 flex items-center gap-2"><Users size={18} className="text-[#075E54]"/> Our Team</h4>
                       <p className="text-sm text-gray-600 leading-relaxed">
                           Our team of expert baristas and culinary creatives is passionate about coffee culture. 
                           With years of experience in specialty brewing and baking, they ensure every cup and plate meets the highest standards of quality. 
                           Whether you're a coffee connoisseur or just need a morning pick-me-up, we're here to make your day better.
                       </p>
                   </div>
                   
                   {/* Order Process */}
                   <div className="bg-green-50 p-5 rounded-xl border border-green-100">
                       <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><Utensils size={18} className="text-[#075E54]"/> Service Process</h4>
                       <ol className="relative border-l border-green-300 ml-3 space-y-4">
                          <li className="ml-4">
                              <div className="absolute w-3 h-3 bg-green-500 rounded-full mt-1.5 -left-1.5 border border-white"></div>
                              <p className="text-sm text-gray-700"><strong>1. Browse & Order:</strong> Use our AI Chatbot to view the menu, check ingredients, and place your order.</p>
                          </li>
                          <li className="ml-4">
                              <div className="absolute w-3 h-3 bg-green-500 rounded-full mt-1.5 -left-1.5 border border-white"></div>
                              <p className="text-sm text-gray-700"><strong>2. Kitchen Sync:</strong> Your order is instantly sent to our kitchen display system for preparation.</p>
                          </li>
                          <li className="ml-4">
                              <div className="absolute w-3 h-3 bg-green-500 rounded-full mt-1.5 -left-1.5 border border-white"></div>
                              <p className="text-sm text-gray-700"><strong>3. Crafting:</strong> Our baristas brew your coffee and warm your pastries to perfection.</p>
                          </li>
                          <li className="ml-4">
                              <div className="absolute w-3 h-3 bg-green-500 rounded-full mt-1.5 -left-1.5 border border-white"></div>
                              <p className="text-sm text-gray-700"><strong>4. Serve:</strong> We deliver your order to your table or have it ready for quick pickup at the counter.</p>
                          </li>
                       </ol>
                   </div>

                   {/* Who We Are Dropdown */}
                   <div className="border border-gray-200 rounded-xl overflow-hidden">
                      <button 
                        onClick={() => setIsAboutOpen(!isAboutOpen)}
                        className="w-full flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors text-left group"
                      >
                        <span className="font-bold text-gray-800 group-hover:text-[#075E54] transition-colors">System Operation & Technology</span>
                        {isAboutOpen ? <ChevronUp className="text-[#075E54]"/> : <ChevronDown className="text-gray-400"/>}
                      </button>
                      <div className={`transition-all duration-500 ease-in-out overflow-hidden ${isAboutOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                        <div className="p-6 bg-gray-50 text-sm text-gray-600 space-y-4 border-t border-gray-100">
                            <p>
                                <strong className="text-[#075E54]">Innovation Meets Tradition:</strong> We aren't just a cafe; we are a tech-forward dining experience. By integrating Google Gemini AI, we've created a system where technology serves hospitality, not replaces it.
                            </p>
                            <div className="grid grid-cols-1 gap-3 mt-2">
                                <div className="flex gap-3 items-start">
                                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600 mt-1"><Cpu size={16}/></div>
                                    <div>
                                        <strong className="text-gray-900 block">AI-Powered Chatbot</strong>
                                        Our "Omnichat" assistant understands natural language, allowing you to ask about ingredients, allergens, and recommendations just like talking to a barista.
                                    </div>
                                </div>
                                <div className="flex gap-3 items-start">
                                    <div className="bg-green-100 p-2 rounded-lg text-green-600 mt-1"><Database size={16}/></div>
                                    <div>
                                        <strong className="text-gray-900 block">Live Inventory</strong>
                                        Our inventory is powered by a live Google Sheet. When a manager updates stock in the spreadsheet, the chatbot knows instantly, preventing orders for sold-out items.
                                    </div>
                                </div>
                                <div className="flex gap-3 items-start">
                                    <div className="bg-yellow-100 p-2 rounded-lg text-yellow-600 mt-1"><Zap size={16}/></div>
                                    <div>
                                        <strong className="text-gray-900 block">Instant Kitchen Sync</strong>
                                        Orders placed via chat skip the POS line and are sent directly to our kitchen display system, reducing wait times and manual errors.
                                    </div>
                                </div>
                            </div>
                        </div>
                      </div>
                   </div>
               </div>
           </div>
        </div>

        {/* Contact Us Section */}
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <PhoneCall className="text-[#075E54]" /> Contact Us
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Chatbot */}
                <button onClick={onStartChat} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border-b-4 border-[#25D366] group text-left hover:-translate-y-1">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-[#25D366] mb-4 group-hover:scale-110 transition-transform">
                        <MessageSquare size={24} />
                    </div>
                    <h3 className="font-bold text-gray-800">Chat with AI</h3>
                    <p className="text-gray-500 text-sm mt-2">Instant support & ordering.</p>
                </button>

                {/* WhatsApp */}
                <a href="https://wa.me/97150524171" target="_blank" rel="noreferrer" className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border-b-4 border-[#25D366] group hover:-translate-y-1">
                    <div className="w-12 h-12 bg-[#25D366] rounded-full flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform">
                        <Phone size={24} className="fill-current" />
                    </div>
                    <h3 className="font-bold text-gray-800">WhatsApp</h3>
                    <p className="text-gray-500 text-sm mt-2 font-mono">050-524-171</p>
                    <span className="text-xs text-green-600 font-semibold mt-1 inline-block">Click to message</span>
                </a>

                {/* Email */}
                <a href="mailto:support@stanleyscafe.com" className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border-b-4 border-blue-500 group hover:-translate-y-1">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-500 mb-4 group-hover:scale-110 transition-transform">
                        <Mail size={24} />
                    </div>
                    <h3 className="font-bold text-gray-800">Email Us</h3>
                    <p className="text-gray-500 text-sm mt-2">For detailed inquiries.</p>
                </a>

                {/* Phone */}
                <a href="tel:050524171" className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border-b-4 border-orange-500 group hover:-translate-y-1">
                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-orange-500 mb-4 group-hover:scale-110 transition-transform">
                        <Phone size={24} />
                    </div>
                    <h3 className="font-bold text-gray-800">Call Us</h3>
                    <p className="text-gray-500 text-sm mt-2">Mon-Fri, 8am-5pm</p>
                </a>
            </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3 bg-gray-50/50">
                <HelpCircle className="text-[#075E54]" />
                <h2 className="text-xl font-bold text-gray-800">Frequently Asked Questions</h2>
            </div>
            
            <div className="divide-y divide-gray-100">
                {filteredFaqs.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">No questions found matching your search.</div>
                ) : filteredFaqs.map((faq, index) => (
                    <div key={index} className="group">
                        <button 
                            onClick={() => setOpenIndex(openIndex === index ? null : index)}
                            className="w-full flex items-center justify-between p-6 text-left hover:bg-gray-50 transition-colors focus:outline-none"
                        >
                            <span className={`font-medium text-lg transition-colors ${openIndex === index ? 'text-[#075E54]' : 'text-gray-800'}`}>
                                {faq.question}
                            </span>
                            {openIndex === index ? 
                                <ChevronUp className="text-[#075E54]" /> : 
                                <ChevronDown className="text-gray-400 group-hover:text-gray-600" />
                            }
                        </button>
                        <div 
                            className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${
                                openIndex === index ? 'max-h-48 pb-6 opacity-100' : 'max-h-0 opacity-0'
                            }`}
                        >
                            <p className="text-gray-600 leading-relaxed pl-4 border-l-2 border-[#075E54]/20">
                                {faq.answer}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </div>
    </div>
  );
};

export default CustomerSupport;
