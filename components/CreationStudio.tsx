
import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { MODELS, API_KEY } from '../constants';
import { ImageAspectRatio, VideoAspectRatio } from '../types';
import { Image as ImageIcon, Video, Loader2, Download, Wand2, AlertTriangle } from 'lucide-react';

const CreationStudio: React.FC = () => {
  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Image specific
  const [imgAspect, setImgAspect] = useState<ImageAspectRatio>(ImageAspectRatio.SQUARE);
  
  // Video specific
  const [vidAspect, setVidAspect] = useState<VideoAspectRatio>(VideoAspectRatio.LANDSCAPE);
  const [uploadImage, setUploadImage] = useState<{data: string, mimeType: string} | null>(null);
  const [hasVeoKey, setHasVeoKey] = useState(false);

  useEffect(() => {
    checkVeoKey();
  }, []);

  const checkVeoKey = async () => {
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasVeoKey(hasKey);
    } else {
        setHasVeoKey(true); 
    }
  };

  const handleVeoAuth = async () => {
      if (window.aistudio) {
          await window.aistudio.openSelectKey();
          setHasVeoKey(true);
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setUploadImage({
                  data: (reader.result as string).split(',')[1],
                  mimeType: file.type
              });
          };
          reader.readAsDataURL(file);
      }
  };

  const generateImage = async () => {
    setIsGenerating(true);
    setError(null);
    setResultUrl(null);
    try {
      const ai = new GoogleGenAI({ apiKey: API_KEY });
      const response = await ai.models.generateImages({
        model: MODELS.IMAGE_GEN,
        prompt: prompt,
        config: {
          numberOfImages: 1,
          aspectRatio: imgAspect,
          outputMimeType: 'image/jpeg'
        }
      });
      
      const b64 = response.generatedImages?.[0]?.image?.imageBytes;
      if (b64) {
        setResultUrl(`data:image/jpeg;base64,${b64}`);
      }
    } catch (e: any) {
      setError(e.message || "Failed to generate image");
    } finally {
      setIsGenerating(false);
    }
  };

  const generateVideo = async () => {
    setIsGenerating(true);
    setError(null);
    setResultUrl(null);
    
    const ai = new GoogleGenAI({ apiKey: API_KEY }); 

    try {
        let operation;
        
        if (uploadImage) {
            // Image to Video
            operation = await ai.models.generateVideos({
                model: MODELS.VIDEO_GEN_FAST,
                prompt: prompt || undefined, // Optional prompt if image provided
                image: {
                    imageBytes: uploadImage.data,
                    mimeType: uploadImage.mimeType
                },
                config: {
                    numberOfVideos: 1,
                    resolution: '720p', // fast model supports 720p or 1080p usually, keeping safely to 720p
                    aspectRatio: vidAspect
                }
            });
        } else {
            // Text to Video
            if (!prompt) throw new Error("Prompt required for text-to-video");
            operation = await ai.models.generateVideos({
                model: MODELS.VIDEO_GEN_FAST,
                prompt: prompt,
                config: {
                    numberOfVideos: 1,
                    resolution: '720p',
                    aspectRatio: vidAspect
                }
            });
        }

        // Polling
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000)); // 5s poll
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (videoUri) {
            const fetchRes = await fetch(`${videoUri}&key=${API_KEY}`);
            const blob = await fetchRes.blob();
            setResultUrl(URL.createObjectURL(blob));
        } else {
            throw new Error("No video URI returned");
        }

    } catch (e: any) {
        setError(e.message || "Failed to generate video");
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <div className="h-full p-6 bg-white overflow-y-auto">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <Wand2 className="text-purple-600" /> Creative Studio
        </h2>

        {/* Mode Switcher */}
        <div className="flex gap-4 mb-8 border-b pb-4">
          <button 
            onClick={() => setMode('image')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${mode === 'image' ? 'bg-purple-100 text-purple-700 ring-2 ring-purple-500' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <ImageIcon /> Imagen 4
          </button>
          <button 
            onClick={() => setMode('video')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${mode === 'video' ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-500' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <Video /> Veo 3
          </button>
        </div>

        {/* Settings Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Prompt</label>
                <textarea 
                  className="w-full p-4 border rounded-xl focus:ring-2 focus:ring-purple-500 outline-none resize-none h-32 bg-gray-50"
                  placeholder={mode === 'image' ? "A latte with intricate swan art on a rustic wooden table..." : "Slow motion cinematic shot of espresso dripping into a glass..."}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>

              {mode === 'image' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Aspect Ratio</label>
                    <div className="flex flex-wrap gap-2">
                        {Object.values(ImageAspectRatio).map(ratio => (
                            <button 
                                key={ratio}
                                onClick={() => setImgAspect(ratio as ImageAspectRatio)}
                                className={`px-3 py-1 text-xs border rounded-lg ${imgAspect === ratio ? 'bg-purple-600 text-white border-purple-600' : 'text-gray-600'}`}
                            >
                                {ratio}
                            </button>
                        ))}
                    </div>
                  </div>
              )}

              {mode === 'video' && (
                  <div className="space-y-4">
                      {!hasVeoKey && (
                          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg flex items-start gap-3">
                              <AlertTriangle className="text-yellow-600 shrink-0" size={20}/>
                              <div>
                                  <p className="text-sm text-yellow-800 mb-2">Veo requires a selected API key.</p>
                                  <button onClick={handleVeoAuth} className="text-xs bg-yellow-600 text-white px-2 py-1 rounded hover:bg-yellow-700">Select API Key</button>
                                  <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="block text-xs mt-2 underline text-yellow-700">Billing Info</a>
                              </div>
                          </div>
                      )}

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Aspect Ratio</label>
                        <div className="flex gap-2">
                            <button onClick={() => setVidAspect(VideoAspectRatio.LANDSCAPE)} className={`flex-1 py-2 border rounded-lg ${vidAspect === VideoAspectRatio.LANDSCAPE ? 'bg-blue-600 text-white' : ''}`}>16:9 (Landscape)</button>
                            <button onClick={() => setVidAspect(VideoAspectRatio.PORTRAIT)} className={`flex-1 py-2 border rounded-lg ${vidAspect === VideoAspectRatio.PORTRAIT ? 'bg-blue-600 text-white' : ''}`}>9:16 (Portrait)</button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Start Image (Optional)</label>
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                        {uploadImage && <p className="text-xs text-green-600 mt-1">Image loaded</p>}
                      </div>
                  </div>
              )}

              <button 
                onClick={mode === 'image' ? generateImage : generateVideo}
                disabled={isGenerating || (mode === 'video' && !hasVeoKey)}
                className="w-full py-4 bg-black hover:bg-gray-800 disabled:bg-gray-300 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all"
              >
                  {isGenerating ? <Loader2 className="animate-spin"/> : <Wand2 />}
                  Generate {mode === 'image' ? 'Image' : 'Video'}
              </button>
              {error && <p className="text-red-500 text-sm">{error}</p>}
           </div>

           {/* Result Area */}
           <div className="bg-gray-100 rounded-2xl p-1 flex items-center justify-center min-h-[400px] border-2 border-dashed border-gray-300">
               {isGenerating ? (
                   <div className="text-center">
                       <Loader2 className="animate-spin h-12 w-12 text-gray-400 mx-auto mb-2"/>
                       <p className="text-gray-500 animate-pulse">{mode === 'video' ? 'Generating Video (this takes a moment)...' : 'Dreaming up image...'}</p>
                   </div>
               ) : resultUrl ? (
                   <div className="relative group w-full h-full flex items-center justify-center">
                       {mode === 'image' ? (
                           <img src={resultUrl} alt="Generated" className="max-w-full max-h-full rounded shadow-lg object-contain" />
                       ) : (
                           <video src={resultUrl} controls autoPlay loop className="max-w-full max-h-full rounded shadow-lg" />
                       )}
                       <a href={resultUrl} download={`generated.${mode === 'image' ? 'jpg' : 'mp4'}`} className="absolute bottom-4 right-4 bg-white/90 hover:bg-white text-black p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                           <Download size={20} />
                       </a>
                   </div>
               ) : (
                   <div className="text-center text-gray-400">
                       {mode === 'image' ? <ImageIcon size={48} className="mx-auto mb-2 opacity-20"/> : <Video size={48} className="mx-auto mb-2 opacity-20"/>}
                       <p>Generated content will appear here</p>
                   </div>
               )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default CreationStudio;
