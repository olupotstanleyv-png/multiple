
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { MODELS, API_KEY } from '../constants';
import { createPCM16Blob, decodeAudioData, base64ToUint8Array } from '../services/audioUtils';
import { Mic, MicOff, Radio, Activity, Database, AlertTriangle, MessageSquareText } from 'lucide-react';
import { SharedStateProps } from '../types';

// Use Omit to make onUpdateSheetData optional if not passed, although App passes it.
const LiveInterface: React.FC<SharedStateProps> = ({ sheetData }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  
  // Transcription State
  const [transcripts, setTranscripts] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [realtimeInput, setRealtimeInput] = useState('');
  const [realtimeOutput, setRealtimeOutput] = useState('');
  
  const inputAccumulator = useRef('');
  const outputAccumulator = useRef('');
  const transcriptsContainerRef = useRef<HTMLDivElement>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Auto-scroll to bottom of transcription
  useEffect(() => {
    if (transcriptsContainerRef.current) {
        transcriptsContainerRef.current.scrollTop = transcriptsContainerRef.current.scrollHeight;
    }
  }, [transcripts, realtimeInput, realtimeOutput]);

  const cleanup = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (inputAudioContextRef.current) {
        inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
    }
    setIsConnected(false);
    setIsSpeaking(false);
    setVolume(0);
    
    // Reset accumulators but keep transcript history visible
    inputAccumulator.current = '';
    outputAccumulator.current = '';
    setRealtimeInput('');
    setRealtimeOutput('');
  };

  const startSession = async () => {
    setError(null);
    setTranscripts([]); // Clear previous session transcripts
    inputAccumulator.current = '';
    outputAccumulator.current = '';
    setRealtimeInput('');
    setRealtimeOutput('');
    
    if (!API_KEY) {
        setError("API Key is missing. Please check your configuration.");
        return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: API_KEY });
      
      const outputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;
      
      const inputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      inputAudioContextRef.current = inputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const outputNode = outputCtx.createGain();
      outputNode.connect(outputCtx.destination);
      
      // Inject Sheet Data
      let systemInstruction = "You are a friendly, knowledgeable AI Barista at Stanley's Cafe. Your goal is to help customers choose drinks, explain menu items, and take orders verbally.";
      if (sheetData) {
          systemInstruction += `\n\nDATABASE CONTEXT: The user has connected the following menu database:\n${sheetData}\n\nUse this data to answer questions about ingredients, stock, and prices accurately. If an item is out of stock, suggest an alternative.`;
      }

      const sessionPromise = ai.live.connect({
        model: MODELS.LIVE_AUDIO,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: systemInstruction,
          inputAudioTranscription: {}, // Enable input transcription
          outputAudioTranscription: {}, // Enable output transcription
        },
        callbacks: {
          onopen: () => {
            console.log('Live Session Connected');
            setIsConnected(true);

            const source = inputCtx.createMediaStreamSource(stream);
            sourceRef.current = source;
            
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              
              let sum = 0;
              for(let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
              setVolume(Math.sqrt(sum / inputData.length));

              const pcmBlob = createPCM16Blob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Audio Output Handling
            const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
                setIsSpeaking(true);
                if (outputCtx.state === 'suspended') await outputCtx.resume();

                const audioBuffer = await decodeAudioData(
                    base64ToUint8Array(base64Audio),
                    outputCtx,
                    24000,
                    1
                );
                
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                
                const source = outputCtx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputNode);
                
                source.addEventListener('ended', () => {
                    sourcesRef.current.delete(source);
                    if (sourcesRef.current.size === 0) setIsSpeaking(false);
                });

                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                sourcesRef.current.add(source);
            }

            // Transcription Handling
            const serverContent = msg.serverContent;
            if (serverContent) {
                if (serverContent.outputTranscription) {
                    const text = serverContent.outputTranscription.text;
                    outputAccumulator.current += text;
                    setRealtimeOutput(outputAccumulator.current);
                }
                
                if (serverContent.inputTranscription) {
                    const text = serverContent.inputTranscription.text;
                    inputAccumulator.current += text;
                    setRealtimeInput(inputAccumulator.current);
                }

                if (serverContent.turnComplete) {
                    if (inputAccumulator.current) {
                        setTranscripts(prev => [...prev, { role: 'user', text: inputAccumulator.current }]);
                        inputAccumulator.current = '';
                        setRealtimeInput('');
                    }
                    if (outputAccumulator.current) {
                        setTranscripts(prev => [...prev, { role: 'model', text: outputAccumulator.current }]);
                        outputAccumulator.current = '';
                        setRealtimeOutput('');
                    }
                }

                if (serverContent.interrupted) {
                    sourcesRef.current.forEach(s => s.stop());
                    sourcesRef.current.clear();
                    nextStartTimeRef.current = 0;
                    setIsSpeaking(false);
                    
                    // Commit whatever was spoken before interruption
                    if (outputAccumulator.current) {
                        setTranscripts(prev => [...prev, { role: 'model', text: outputAccumulator.current }]);
                    }
                    outputAccumulator.current = '';
                    setRealtimeOutput('');
                }
            }
          },
          onclose: () => {
            console.log('Live Session Closed');
            setIsConnected(false);
          },
          onerror: (err: any) => {
            console.error('Live Session Error', err);
            let msg = "Connection error. Please retry.";
            
            if (err.message) {
                if (err.message.includes("401") || err.message.includes("403")) {
                    msg = "Authentication failed. Please check your API Key.";
                } else if (err.message.includes("503")) {
                    msg = "Server is busy. Please try again later.";
                } else if (err.message.includes("network") || err.message.includes("Network")) {
                    msg = "Network error. Please check your internet connection.";
                } else {
                    msg = `Error: ${err.message}`;
                }
            }
            
            setError(msg);
            cleanup();
          }
        }
      });
      
      sessionPromiseRef.current = sessionPromise;

    } catch (e: any) {
      console.error(e);
      let msg = "Failed to start session.";
      
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        msg = "Microphone permission denied. Please allow access in your browser settings.";
      } else if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
        msg = "No microphone found on this device.";
      } else if (e.name === 'NotReadableError' || e.name === 'TrackStartError') {
        msg = "Microphone is busy or cannot be accessed.";
      } else if (e.message) {
        msg = `Initialization Error: ${e.message}`;
      }

      setError(msg);
    }
  };

  useEffect(() => {
    return () => cleanup();
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 bg-gray-900 text-white rounded-lg shadow-inner overflow-hidden">
      <div className="flex flex-col items-center flex-shrink-0">
        <div className="mb-6 text-center">
            <h2 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">
            <Radio className="text-red-500 animate-pulse" /> Gemini Live
            </h2>
            <p className="text-gray-400">Talk to your AI Barista</p>
            {sheetData && (
                <div className="mt-2 inline-flex items-center gap-1 bg-green-900/50 text-green-400 px-3 py-1 rounded-full text-xs border border-green-700">
                    <Database size={12} /> Menu Connected
                </div>
            )}
        </div>

        <div className="relative w-48 h-48 mb-8 flex items-center justify-center">
            {/* Visualizer Rings */}
            <div className={`absolute inset-0 rounded-full border-4 border-blue-500 opacity-20 transform transition-transform duration-100`} 
                style={{ transform: `scale(${1 + volume * 5})` }}></div>
            <div className={`absolute inset-4 rounded-full border-4 border-purple-500 opacity-30 transform transition-transform duration-100`}
                style={{ transform: `scale(${1 + volume * 3})` }}></div>
            
            <div className={`z-10 w-32 h-32 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-[0_0_50px_rgba(79,70,229,0.5)] ${isSpeaking ? 'animate-pulse' : ''}`}>
            {isConnected ? <Activity size={48} className="text-white" /> : <MicOff size={48} className="text-gray-300" />}
            </div>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-md mb-4">
            {!isConnected ? (
            <button 
                onClick={startSession}
                className="flex items-center justify-center gap-2 w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-lg transition-all"
            >
                <Mic /> Start Conversation
            </button>
            ) : (
            <button 
                onClick={cleanup}
                className="flex items-center justify-center gap-2 w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-lg transition-all"
            >
                <MicOff /> End Session
            </button>
            )}
            
            {error && (
            <div className="p-3 bg-red-900/50 border border-red-500 rounded-lg text-red-200 text-center text-sm flex items-center justify-center gap-2">
                <AlertTriangle size={16} className="shrink-0" />
                <span>{error}</span>
            </div>
            )}
        </div>
      </div>

      {/* Transcription Box */}
      <div className="w-full max-w-2xl flex-1 min-h-0 flex flex-col gap-2">
           <div className="flex items-center gap-2 text-gray-400 text-xs uppercase tracking-widest font-semibold">
               <MessageSquareText size={12} /> Live Transcription
           </div>
           <div 
                ref={transcriptsContainerRef}
                className="flex-1 bg-black/40 rounded-xl border border-gray-700 p-4 overflow-y-auto space-y-3 shadow-inner"
           >
                {transcripts.length === 0 && !realtimeInput && !realtimeOutput && (
                    <div className="h-full flex items-center justify-center text-gray-600 italic text-sm">
                        Start speaking to order coffee or ask about the menu...
                    </div>
                )}
                
                {transcripts.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-blue-600/80 text-blue-50 rounded-br-none' : 'bg-gray-700/80 text-gray-100 rounded-bl-none'}`}>
                            {msg.text}
                        </div>
                    </div>
                ))}

                {/* Realtime Streaming Indicators */}
                {realtimeInput && (
                     <div className="flex justify-end">
                        <div className="max-w-[80%] p-3 rounded-2xl text-sm bg-blue-600/40 text-blue-100/70 rounded-br-none italic animate-pulse border border-blue-500/30">
                            {realtimeInput}
                        </div>
                    </div>
                )}
                
                {realtimeOutput && (
                     <div className="flex justify-start">
                        <div className="max-w-[80%] p-3 rounded-2xl text-sm bg-gray-700/40 text-gray-200/70 rounded-bl-none italic animate-pulse border border-gray-600/30">
                            {realtimeOutput}
                        </div>
                    </div>
                )}
           </div>
      </div>
      
      <div className="mt-4 text-xs text-gray-500 flex-shrink-0">
         Model: {MODELS.LIVE_AUDIO}
      </div>
    </div>
  );
};

export default LiveInterface;
