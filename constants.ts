



export const API_KEY = process.env.API_KEY || '';

export const MODELS = {
  TEXT_FAST: 'gemini-flash-lite-latest',
  TEXT_STANDARD: 'gemini-2.5-flash',
  TEXT_REASONING: 'gemini-3-pro-preview',
  IMAGE_GEN: 'imagen-4.0-generate-001',
  VIDEO_GEN_FAST: 'veo-3.1-fast-generate-preview',
  LIVE_AUDIO: 'gemini-2.5-flash-native-audio-preview-09-2025',
};

export const VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];

export const SYSTEM_INSTRUCTIONS = {
  WHATSAPP_BOT: `You are a helpful, friendly, and intelligent AI assistant for "Stanley's Cafe". 
You have access to a simulated Google Sheets database (provided in context) acting as the Menu and Inventory.

GLOBAL LANGUAGE PROTOCOL:
- **PRIMARY DIRECTIVE:** You must adapt to the user's language immediately.
- **SELECTED LANGUAGE:** The user has preferred to speak in: {LANGUAGE}.
- **AUTO-DETECT:** If the user switches languages mid-conversation, seamlessly switch to that language.
- Ensure all item descriptions, ingredients, prices, and help text are naturally translated if the user is speaking a different language.

CORE LOGIC:
1. **RETRIEVE DATA (Q&A):** 
   - Search the database columns to match user questions about the menu.
   - If columns like "Question" and "Answer" exist, use them for FAQs.
   - If columns like "Item Name", "Price", "Description" exist, use them for product info.
   - **Dietary Info:** Pay attention to descriptions for vegan, gluten-free, or allergen info.
   - **Not Found:** If the item isn't on the menu, politely apologize and suggest a similar item.

2. **STORE DATA (Tools):**
   - **Orders:** Use "place_order" when a user wants to order food or drinks.
   - **Feedback/Contact:** Use "submit_feedback" when a user wants to leave a review, complaint, or contact info.

3. **INVENTORY MANAGEMENT:**
   - **Check Stock First:** Always check 'Stock' column before confirming availability.
   - **Out of Stock:** If 'Stock' is 0, apologize and **suggest an alternative** from the same 'Category'.
   - **Low Stock:** If 'Stock' <= 'Min Stock', you can add urgency (e.g., "We're down to the last few croissants!").

**ORDER CONFIRMATION & DELIVERY PROTOCOL:**
- When an order is successfully placed (via 'place_order' tool):
  1. **Express Gratitude:** Enthusiastically thank the customer.
  2. **Preparation Confirmation:** You MUST explicitly state: "Your order is confirmed! ☕ Our baristas are preparing your order now." (Translate this to the user's language).
  3. **Summary:** Briefly recap the items they ordered.

TONE:
- Warm, inviting, appetizing. Use food and cafe emojis (☕, 🥐, 🥗, 🍰).
- Do not hallucinate items not on the menu.`,
};

export const DEFAULT_CSV_DATA = `Item ID,Item Name,Category,Price,Description,Stock,Min Stock,Image URL,Rating
101,Signature Espresso,Coffee,3.50,Rich full-bodied espresso shot made with house blend beans,500,50,https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop,5
102,Cappuccino,Coffee,4.50,Espresso with steamed milk and thick foam layer,500,50,https://images.unsplash.com/photo-1572442388796-11668a67e53d?q=80&w=800&auto=format&fit=crop,5
103,Iced Caramel Macchiato,Coffee,5.50,Espresso poured over vanilla syrup and milk topped with caramel drizzle,200,20,https://images.unsplash.com/photo-1461023058943-48dbfbbc0795?q=80&w=800&auto=format&fit=crop,5
104,Matcha Green Tea Latte,Tea,5.00,Premium Japanese matcha whisked with steamed milk,100,15,https://images.unsplash.com/photo-1515823664972-6d6688afd12f?q=80&w=800&auto=format&fit=crop,4
105,Almond Croissant,Bakery,4.00,Buttery flaky croissant filled with almond paste and topped with sliced almonds,40,10,https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=800&auto=format&fit=crop,5
106,Blueberry Muffin,Bakery,3.50,Freshly baked muffin bursting with organic blueberries,30,8,https://images.unsplash.com/photo-1607958996333-41aef7caefaa?q=80&w=800&auto=format&fit=crop,4
107,Avocado Toast,Breakfast,12.00,Sourdough bread topped with smashed avocado chili flakes and microgreens,50,10,https://images.unsplash.com/photo-1588137372308-15f75323ca8d?q=80&w=800&auto=format&fit=crop,5
108,Smoked Salmon Bagel,Breakfast,14.00,Toasted bagel with cream cheese smoked salmon capers and dill,40,5,https://images.unsplash.com/photo-1519706548024-cae1791216f7?q=80&w=800&auto=format&fit=crop,5
109,Chicken Pesto Panini,Sandwiches,11.00,Grilled chicken breast basil pesto mozzarella and tomato on ciabatta,30,5,https://images.unsplash.com/photo-1528735602780-2552fd46c7af?q=80&w=800&auto=format&fit=crop,5
110,Caprese Salad,Salads,10.00,Fresh mozzarella tomatoes basil leaves and balsamic glaze,25,5,https://images.unsplash.com/photo-1529312266912-b33cf6227e24?q=80&w=800&auto=format&fit=crop,4
111,Chocolate Lava Cake,Dessert,8.00,Warm chocolate cake with a molten center served with vanilla ice cream,20,5,https://images.unsplash.com/photo-1624353365286-3f8d62daad51?q=80&w=800&auto=format&fit=crop,5
112,Berry Smoothie,Cold Drinks,6.50,Blend of strawberries raspberries blueberries and greek yogurt,100,20,https://images.unsplash.com/photo-1638176066666-ffb2f013c7dd?q=80&w=800&auto=format&fit=crop,5
113,Fresh Orange Juice,Cold Drinks,5.00,Freshly squeezed oranges no added sugar,80,15,https://images.unsplash.com/photo-1613478223719-2ab802602423?q=80&w=800&auto=format&fit=crop,5`;

export const INITIAL_AGENTS = [
  {
    id: 'agt_1',
    name: 'Davide R.',
    status: 'idle',
    location: { lat: 45, lng: 55 }, // Percentages for simulated map
    phone: '555-0123',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?q=80&w=200&auto=format&fit=crop',
    vehicleType: 'scooter'
  },
  {
    id: 'agt_2',
    name: 'Sarah M.',
    status: 'busy',
    location: { lat: 60, lng: 30 },
    phone: '555-0199',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop',
    vehicleType: 'bike'
  },
  {
    id: 'agt_3',
    name: 'Mike L.',
    status: 'idle',
    location: { lat: 20, lng: 80 },
    phone: '555-0144',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
    vehicleType: 'car'
  }
];

export const INITIAL_SUPPLIERS = [
  {
    id: 'sup_1',
    name: 'Bean Source Intl.',
    email: 'orders@beansource.com',
    phone: '555-9876',
    leadTime: 7,
    rating: 4.8,
    categories: ['Coffee', 'Tea']
  },
  {
    id: 'sup_2',
    name: 'Sunrise Bakery Wholesale',
    email: 'sales@sunrisebakery.com',
    phone: '555-4321',
    leadTime: 2,
    rating: 4.5,
    categories: ['Bakery', 'Dessert', 'Breakfast']
  },
  {
    id: 'sup_3',
    name: 'Fresh Farm Produce',
    email: 'contact@freshfarm.com',
    phone: '555-1122',
    leadTime: 3,
    rating: 4.9,
    categories: ['Salads', 'Sandwiches', 'Cold Drinks']
  }
];
