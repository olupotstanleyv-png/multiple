



import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import { MODELS, API_KEY, SYSTEM_INSTRUCTIONS } from '../constants';
import { ChatMessage, ModelType, SharedStateProps } from '../types';
import { Send, MapPin, Search, Paperclip, X, FileSpreadsheet, ArrowLeft, Globe, User, Camera } from 'lucide-react';

const ChatInterface: React.FC<SharedStateProps> = ({ 
    sheetData, 
    onAddOrder, 
    onAddFeedback, 
    onBack, 
    currentLanguage, 
    initialGreeting,
    currentUser
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'model',
      text: currentUser ? `Welcome back, ${currentUser.username}! ${initialGreeting}` : initialGreeting,
      timestamp: Date.now(),
    }
  ]);
  
  // Reset messages if language changes significantly (or just the greeting)
  useEffect(() => {
      if (messages.length === 1 && messages[0].id === 'init') {
          setMessages([{
              id: `init-${Date.now()}`,
              role: 'model',
              text: currentUser ? `Welcome back, ${currentUser.username}! ${initialGreeting}` : initialGreeting,
              timestamp: Date.now()
          }]);
      }
  }, [initialGreeting, currentUser]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelType>(ModelType.PRO);
  const [useSearch, setUseSearch] = useState(false);
  const [useMaps, setUseMaps] = useState(false);
  const [attachment, setAttachment] = useState<{data: string, mimeType: string} | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
            setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }, (err) => console.warn("Loc error", err));
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        setAttachment({ data: base64Data, mimeType: file.type });
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async () => {
    if ((!input.trim() && !attachment) || isLoading) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      image: attachment?.mimeType.startsWith('image/') ? attachment.data : undefined,
      timestamp: Date.now(),
    };

    const currentMessages = [...messages, newMessage];
    setMessages(currentMessages);
    setInput('');
    setAttachment(null);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: API_KEY });
      
      let tools: any[] = [];
      let toolConfig: any = undefined;

      // Basic Tools
      if (useSearch) tools.push({ googleSearch: {} });
      if (useMaps) {
        tools.push({ googleMaps: {} });
        if (userLocation) {
            toolConfig = { retrievalConfig: { latLng: { latitude: userLocation.lat, longitude: userLocation.lng } } };
        }
      }

      // Function Calling Tool for Orders
      const orderFunctionDecl = {
        name: "place_order",
        description: "Place a new customer order in the system.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            customerName: { type: Type.STRING, description: "The name of the customer." },
            items: { type: Type.STRING, description: "A summary of items purchased (e.g., '2 Apples, 5 Bananas')." }
          },
          required: ["customerName", "items"]
        }
      };

      // Function Calling Tool for Feedback
      const feedbackFunctionDecl = {
          name: "submit_feedback",
          description: "Submit customer feedback, complaints, or contact details.",
          parameters: {
              type: Type.OBJECT,
              properties: {
                  customerName: { type: Type.STRING, description: "Name of customer." },
                  contact: { type: Type.STRING, description: "Email or Phone number provided." },
                  message: { type: Type.STRING, description: "The feedback content or message." }
              },
              required: ["customerName", "message", "contact"]
          }
      };

      tools.push({ functionDeclarations: [orderFunctionDecl, feedbackFunctionDecl] });

      const modelToUse = (useSearch || useMaps) ? MODELS.TEXT_STANDARD : (selectedModel === ModelType.FLASH_LITE ? MODELS.TEXT_FAST : MODELS.TEXT_REASONING);

      const contentParts: any[] = [];
      if (attachment) {
        contentParts.push({ inlineData: { data: attachment.data, mimeType: attachment.mimeType } });
      }
      if (newMessage.text) {
        contentParts.push({ text: newMessage.text });
      }

      // Inject Sheet Data and Language Preference
      let sysInstruction = SYSTEM_INSTRUCTIONS.WHATSAPP_BOT.replace('{LANGUAGE}', currentLanguage);
      if (sheetData) {
          sysInstruction += `\n\nDATABASE CONTEXT (Use this for Retrieval):\n${sheetData}\n\nIMPORTANT: Answer based STRICTLY on the above database.`;
      }
      if (currentUser) {
          sysInstruction += `\n\nCURRENT USER CONTEXT:
          Name: ${currentUser.username}
          Type: ${currentUser.regType}
          Email: ${currentUser.email}
          Phone: ${currentUser.phone || 'Not Provided'}
          Address: ${currentUser.streetAddress ? `${currentUser.streetAddress}, ${currentUser.city}` : 'Not Provided'}
          
          Use this information to auto-fill order details or assist the user without asking for repetitive info.`;
      }
      
      if (attachment) {
          sysInstruction += `\n\nIMAGE CONTEXT: The user has uploaded an image. If it looks like a product or food item, they might be asking for a "Custom Order" or "Special Request" based on this image. Analyze the image and see if we can make something similar from our inventory ingredients.`;
      }

      // First Call
      const result = await ai.models.generateContent({
        model: modelToUse,
        contents: { parts: contentParts },
        config: {
           systemInstruction: sysInstruction,
           tools: tools.length > 0 ? tools : undefined,
           toolConfig: toolConfig,
        }
      });

      const candidates = result.candidates;
      if (!candidates || candidates.length === 0) throw new Error("No response");

      const firstCandidate = candidates[0];
      const content = firstCandidate.content;
      const parts = content.parts || [];
      
      // Handle Function Calls
      const functionCalls = parts.filter(part => part.functionCall).map(p => p.functionCall);
      
      if (functionCalls.length > 0) {
          const functionResponses = [];
          
          for (const call of functionCalls) {
              if (call.name === 'place_order') {
                  const { customerName, items } = call.args as any;
                  // Use logged in user name if they didn't provide one, or override
                  const finalName = customerName || (currentUser ? currentUser.username : 'Guest');
                  onAddOrder({ customerName: finalName, items });
                  functionResponses.push({
                      functionResponse: {
                          name: 'place_order',
                          id: call.id,
                          response: { 
                            result: `Order successfully created in system (ID: ${Date.now()}). Customer: ${finalName}. Status: Pending Delivery. INSTRUCTION TO MODEL: Confirm the order to the user, thank them warmly, and explicitly mention that delivery is on the way.` 
                          }
                      }
                  });
              } else if (call.name === 'submit_feedback') {
                  const { customerName, contact, message } = call.args as any;
                  onAddFeedback({ customerName, contact, message });
                  functionResponses.push({
                      functionResponse: {
                          name: 'submit_feedback',
                          id: call.id,
                          response: { result: "Feedback submitted successfully." }
                      }
                  });
              }
          }

          // Send Tool Response back to model
          const result2 = await ai.models.generateContent({
              model: modelToUse,
              config: { systemInstruction: sysInstruction }, // keep context
              contents: [
                  { role: 'user', parts: contentParts }, // original
                  { role: 'model', parts: parts }, // model turn with tool call
                  { role: 'user', parts: functionResponses } // tool response
              ]
          });

          const responseText = result2.text || "Request processed.";
          setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: responseText,
            timestamp: Date.now(),
          }]);

      } else {
          // Normal Text Response
          const responseText = result.text || "I couldn't generate a text response.";
          const groundingChunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
          setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: responseText,
            groundingMetadata: groundingChunks,
            timestamp: Date.now(),
          }]);
      }

    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: `Error: ${error.message || 'Something went wrong.'}`,
        timestamp: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#efe7dd] relative">
      {/* Header */}
      <div className="bg-[#075E54] p-4 flex items-center justify-between text-white shadow-md z-10">
        <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-1 hover:bg-white/20 rounded-full transition-colors">
                <ArrowLeft size={24} />
            </button>
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <FileSpreadsheet size={20} />
            </div>
            <div>
                <h1 className="font-bold">Omnichat</h1>
                <p className="text-xs opacity-80 flex items-center gap-1">
                    {sheetData ? 'Connected' : 'Online'} • <Globe size={10}/> {currentLanguage}
                </p>
            </div>
        </div>
        {currentUser && (
            <div className="flex items-center gap-2 text-xs bg-white/10 px-3 py-1 rounded-full">
                <User size={12} /> {currentUser.username}
            </div>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] p-3 rounded-lg shadow-sm relative ${
                msg.role === 'user' 
                  ? 'bg-[#dcf8c6] rounded-tr-none' 
                  : 'bg-white rounded-tl-none'
              }`}
            >
              {msg.image && (
                  <div className="mb-2 rounded overflow-hidden border border-gray-200">
                      <img src={`data:image/png;base64,${msg.image}`} alt="attachment" className="max-w-full max-h-64 object-cover" />
                  </div>
              )}
              <div className="text-sm text-gray-800 whitespace-pre-wrap prose prose-sm max-w-none">
                <ReactMarkdown components={{
                    img: ({node, ...props}) => <img {...props} className="rounded-lg max-h-64 object-cover border my-2" />
                }}>
                    {msg.text || ''}
                </ReactMarkdown>
              </div>
              
              {/* Grounding Sources */}
              {msg.groundingMetadata && (
                  <div className="mt-2 pt-2 border-t border-gray-200 text-xs">
                      <p className="font-semibold text-gray-500 mb-1">Sources:</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.groundingMetadata.map((chunk: any, idx: number) => {
                             if (chunk.web) {
                                 return <a key={idx} href={chunk.web.uri} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline bg-blue-50 px-2 py-1 rounded"><Search size={10}/> {chunk.web.title}</a>;
                             }
                             if (chunk.maps) {
                                 return <a key={idx} href={chunk.maps.uri} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-green-600 hover:underline bg-green-50 px-2 py-1 rounded"><MapPin size={10}/> {chunk.maps.title}</a>
                             }
                             return null;
                        })}
                      </div>
                  </div>
              )}

              <span className="text-[10px] text-gray-500 block text-right mt-1">
                {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-white p-2 md:p-3 shadow-lg">
        {attachment && (
            <div className="flex items-center gap-2 mb-2 bg-gray-100 p-2 rounded">
                <span className="text-xs font-mono truncate max-w-[200px]">{attachment.mimeType}</span>
                <button onClick={() => setAttachment(null)} className="text-red-500"><X size={16}/></button>
            </div>
        )}
        <div className="flex flex-col gap-2">
             {/* Tools Bar */}
            <div className="flex gap-2 px-1">
                <div className="bg-gray-100 p-1 rounded-full flex gap-1">
                     <button 
                        onClick={() => setSelectedModel(ModelType.FLASH_LITE)}
                        className={`px-3 py-1 text-xs rounded-full transition-all ${selectedModel === ModelType.FLASH_LITE ? 'bg-white shadow text-black font-semibold' : 'text-gray-500'}`}
                    >
                        Lite
                    </button>
                     <button 
                        onClick={() => setSelectedModel(ModelType.PRO)}
                        className={`px-3 py-1 text-xs rounded-full transition-all ${selectedModel === ModelType.PRO ? 'bg-white shadow text-black font-semibold' : 'text-gray-500'}`}
                    >
                        Pro
                    </button>
                </div>
                <button 
                    onClick={() => {setUseSearch(!useSearch); setUseMaps(false);}} 
                    className={`p-2 rounded-full text-xs flex items-center gap-1 transition-colors ${useSearch ? 'bg-blue-100 text-blue-700 border border-blue-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'}`}
                >
                    <Search size={14}/> Search
                </button>
                <button 
                    onClick={() => {setUseMaps(!useMaps); setUseSearch(false);}} 
                    className={`p-2 rounded-full text-xs flex items-center gap-1 transition-colors ${useMaps ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'}`}
                >
                    <MapPin size={14}/> Maps
                </button>
                 <label className="p-2 rounded-full text-xs flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-600 cursor-pointer hover:text-blue-600 transition-colors" title="Upload image for custom order">
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                    <Camera size={14}/> Custom Order / Attach
                </label>
            </div>

            <div className="flex items-end gap-2">
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if(e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage();
                        }
                    }}
                    placeholder="Type a message..."
                    className="flex-1 bg-gray-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#075E54] resize-none max-h-32 min-h-[48px]"
                    rows={1}
                />
                <button
                    onClick={sendMessage}
                    disabled={isLoading || (!input.trim() && !attachment)}
                    className="bg-[#075E54] hover:bg-[#128C7E] text-white p-3 rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-transform active:scale-95"
                >
                    {isLoading ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" /> : <Send size={20} />}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
