import React, { useState, useRef, useCallback } from 'react';
import { fileToBase64, decode, decodeAudioData } from './utils/audio';
import { generateStoryFromImage, generateSpeechFromText } from './services/gemini';
import { Spinner } from './components/Spinner';

const App: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [story, setStory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [isAudioGenerating, setIsAudioGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setStory(null); // Reset story on new image
    stopAudio();
  };

  const generateStory = async () => {
    if (!imageFile) return;

    setIsLoading(true);
    setLoadingStep('Consulting the oracles...');
    
    try {
      const base64 = await fileToBase64(imageFile);
      const mimeType = imageFile.type;
      
      setLoadingStep('Weaving the narrative...');
      const result = await generateStoryFromImage(base64, mimeType);
      setStory(result.story);
    } catch (error) {
      console.error(error);
      alert("Failed to conjure a story. Please try again.");
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
      } catch (e) {
        // ignore if already stopped
      }
      audioSourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const playStory = async () => {
    if (!story) return;
    
    if (isPlaying) {
      stopAudio();
      return;
    }

    setIsAudioGenerating(true);

    try {
      const base64Audio = await generateSpeechFromText(story);
      
      if (!base64Audio) {
        throw new Error("No audio generated");
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      // Resume context if suspended (browser policy)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioContextRef.current,
        24000,
        1
      );

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => setIsPlaying(false);
      
      audioSourceRef.current = source;
      source.start();
      setIsPlaying(true);

    } catch (error) {
      console.error("Audio playback failed", error);
      alert("The voice of the narrator could not be summoned.");
    } finally {
      setIsAudioGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
      
      {/* Ambient Background Effects */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-magic-900 rounded-full blur-[120px] opacity-30"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-magic-700 rounded-full blur-[120px] opacity-20"></div>
      </div>

      <header className="mb-12 text-center z-10">
        <h1 className="text-5xl md:text-7xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-magic-200 via-white to-magic-300 mb-4 drop-shadow-lg">
          Muse
        </h1>
        <p className="text-magic-200 text-lg md:text-xl font-light tracking-wide max-w-xl mx-auto">
          Where images find their voice. Upload a scene, and let AI tell its story.
        </p>
      </header>

      <main className="w-full max-w-5xl z-10 flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
        
        {/* Left Panel: Image Input & Preview */}
        <div className={`flex-1 w-full transition-all duration-500 ${story ? 'lg:w-1/2' : 'lg:w-full max-w-2xl mx-auto'}`}>
          <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl relative overflow-hidden group">
            
            {/* Hover Glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-magic-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

            {!imagePreview ? (
              <label className="flex flex-col items-center justify-center w-full h-96 border-2 border-dashed border-magic-500/30 rounded-xl cursor-pointer hover:bg-magic-500/5 hover:border-magic-400 transition-all duration-300 group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <svg className="w-16 h-16 mb-4 text-magic-400 group-hover:scale-110 transition-transform duration-300" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/>
                  </svg>
                  <p className="mb-2 text-lg text-gray-300"><span className="font-bold text-magic-300">Click to upload</span> a scene</p>
                  <p className="text-xs text-gray-500">PNG, JPG (Max 10MB)</p>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
            ) : (
              <div className="relative w-full rounded-xl overflow-hidden shadow-lg border border-white/5">
                 {/* Close/Remove Button */}
                 <button 
                    onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                        setStory(null);
                        stopAudio();
                    }}
                    className="absolute top-2 right-2 bg-black/60 hover:bg-red-500/80 text-white p-2 rounded-full backdrop-blur-md transition-colors z-20"
                    title="Remove image"
                 >
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                     </svg>
                 </button>
                 <img src={imagePreview} alt="Uploaded preview" className="w-full h-auto object-cover max-h-[60vh]" />
              </div>
            )}

            {imagePreview && !story && !isLoading && (
              <div className="mt-6 flex justify-center">
                <button
                  onClick={generateStory}
                  className="relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-white transition-all duration-200 bg-magic-600 font-sans rounded-lg hover:bg-magic-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-magic-500 focus:ring-offset-gray-900 shadow-lg hover:shadow-magic-500/30 hover:-translate-y-1"
                >
                  <span className="mr-2">✨</span> Write Story
                </button>
              </div>
            )}

            {isLoading && (
              <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm z-20 flex items-center justify-center rounded-2xl">
                <Spinner label={loadingStep} />
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Story Output */}
        {story && (
          <div className="flex-1 w-full lg:w-1/2 animate-fade-in-up">
            <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl h-full flex flex-col relative">
              <div className="absolute -top-4 -left-4 text-6xl text-magic-600 opacity-50 font-serif">“</div>
              
              <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 mb-8">
                <p className="text-xl md:text-2xl leading-relaxed text-gray-200 font-serif tracking-wide whitespace-pre-wrap drop-shadow-sm">
                  {story}
                </p>
              </div>

              <div className="absolute -bottom-4 -right-4 text-6xl text-magic-600 opacity-50 font-serif rotate-180">“</div>

              <div className="mt-auto border-t border-white/10 pt-6 flex justify-between items-center">
                 <div className="text-sm text-magic-300/60 font-sans uppercase tracking-widest">
                    Generated by Gemini 3 Pro
                 </div>
                 
                 <button
                   onClick={playStory}
                   disabled={isAudioGenerating}
                   className={`flex items-center space-x-3 px-6 py-3 rounded-full font-bold text-sm uppercase tracking-wider transition-all duration-300 ${
                     isPlaying 
                       ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50' 
                       : 'bg-magic-600 text-white hover:bg-magic-500 shadow-lg hover:shadow-magic-500/40'
                   } disabled:opacity-50 disabled:cursor-not-allowed`}
                 >
                    {isAudioGenerating ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Generating Voice...
                        </>
                    ) : isPlaying ? (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
                            </svg>
                            Stop Reading
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                            </svg>
                            Read Aloud
                        </>
                    )}
                 </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;