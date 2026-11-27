import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, PhoneOff } from 'lucide-react';

export default function VoiceInterview({ onClose, jobTitle = 'Senior Software Engineer' }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('Initializing secure neural connection...');
  const [userSpeech, setUserSpeech] = useState('');
  const [typedAnswer, setTypedAnswer] = useState('');
  const [timer, setTimer] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [speechSupported] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(isListening);
  const startDelayRef = useRef(null);
  const seqIntervalRef = useRef(null);
  const isClosedRef = useRef(false);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!hasStarted) return;
    const interval = setInterval(() => {
      setTimer((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [hasStarted]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += piece;
          } else {
            interimTranscript += piece;
          }
        }

        setUserSpeech((prev) => finalTranscript || interimTranscript || prev);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          setTranscript('Microphone access denied. Check permissions or type your response below.');
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        if (!isClosedRef.current && isListeningRef.current && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch {
            // Safe ignore duplicate start attempt
          }
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      isClosedRef.current = true;
      if (startDelayRef.current) clearTimeout(startDelayRef.current);
      if (seqIntervalRef.current) clearInterval(seqIntervalRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop error if not running
        }
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!recognitionRef.current) return;
    if (isListening) {
      try {
        recognitionRef.current.start();
      } catch {
        // Ignore already-started error
      }
    } else {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped error
      }
    }
  }, [isListening]);

  useEffect(() => {
    if (!hasStarted) return;

    const speak = (text) => {
      if (isClosedRef.current) return;
      if ('speechSynthesis' in window) {
        if (
          text === '(Waiting for your response...)' ||
          text.startsWith('Initializing') ||
          text === 'Listening...'
        ) {
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const aiVoice =
          voices.find(
            (v) =>
              v.name.includes('Samantha') ||
              v.name.includes('Zira') ||
              v.name.includes('Google US English') ||
              v.name.includes('UK English Female')
          ) || voices[0];
        if (aiVoice) utterance.voice = aiVoice;
        window.speechSynthesis.speak(utterance);
      }
    };

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    const sequence = [
      "Hello. I'm your AI technical interviewer.",
      `Let's discuss your experience for the ${jobTitle} role.`,
      'Can you describe a time when you had to optimize a complex system?',
      '(Waiting for your response...)',
    ];
    let i = 0;

    startDelayRef.current = setTimeout(() => {
      if (isClosedRef.current) return;
      setTranscript(sequence[0]);
      speak(sequence[0]);
      i++;

      seqIntervalRef.current = setInterval(() => {
        if (isClosedRef.current) {
          clearInterval(seqIntervalRef.current);
          return;
        }
        if (i < sequence.length) {
          setTranscript(sequence[i]);
          speak(sequence[i]);
          i++;
        } else {
          if (speechSupported) {
            setIsListening(true);
            setTranscript('Listening...');
            setUserSpeech('');
          } else {
            setTranscript('Microphone speech recognition is unsupported in this browser. Type your response below.');
          }
          clearInterval(seqIntervalRef.current);
        }
      }, 3600);
    }, 800);

    return () => {
      if (startDelayRef.current) clearTimeout(startDelayRef.current);
      if (seqIntervalRef.current) clearInterval(seqIntervalRef.current);
    };
  }, [jobTitle, hasStarted, speechSupported]);

  const handleStart = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (err) {
      console.warn('Audio permission delayed or denied', err);
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const unlockAudio = new SpeechSynthesisUtterance('');
      unlockAudio.volume = 0.01;
      window.speechSynthesis.speak(unlockAudio);
    }
    setHasStarted(true);
    setTranscript('Connection established. Waiting for AI...');
  };

  const handleToggleMic = () => {
    if (!speechSupported) return;
    if (!isListening) {
      setUserSpeech('');
    }
    setIsListening(!isListening);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#2D325A]/50 dark:bg-[#121735]/90 backdrop-blur-2xl animate-in fade-in p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Voice Interview Studio"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] rounded-full blur-[130px] opacity-25 dark:opacity-30 dark:mix-blend-screen"
          style={{
            background: 'radial-gradient(circle, rgba(82,104,255,0.55) 0%, rgba(45,50,90,0.12) 100%)',
          }}
        ></div>
      </div>

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto custom-scrollbar">
        {/* Studio Card */}
        <div className="bg-white dark:bg-[#1B224B] backdrop-blur-2xl border border-[#DCE6FA] dark:border-[#334185] rounded-3xl p-6 sm:p-10 shadow-2xl flex flex-col items-center animate-fade-in-up">
          {/* Back Button */}
          <button
            type="button"
            onClick={onClose}
            className="self-start flex items-center gap-1.5 text-xs font-semibold text-[#4F5783] dark:text-[#B3C0EB] hover:text-[#5268FF] dark:hover:text-white mb-6 transition-colors cursor-pointer min-h-[36px]"
          >
            ← Back to Dashboard
          </button>

          {/* Top Bar */}
          <div className="w-full flex justify-between items-center mb-8 gap-3">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#059669] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#059669]"></span>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-mono text-xs sm:text-sm uppercase tracking-widest font-semibold">
                Live Session
              </span>
            </div>
            <div className="text-[#4F5783] dark:text-[#B3C0EB] font-mono text-lg sm:text-xl tracking-widest">
              {formatTime(timer)}
            </div>
          </div>

          {/* AI Orb */}
          <div className="relative mb-8">
            <div
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center transition-transform duration-300 ${
                !isListening ? 'scale-105' : 'scale-100'
              }`}
              style={{
                background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #7C9BFF 28%, #5268FF 62%, #2D325A 100%)',
                boxShadow: '0 0 45px rgba(82,104,255,0.4), inset 0 2px 12px rgba(255,255,255,0.6)',
              }}
            >
              {!isListening && hasStarted && (
                <div className="flex gap-1 items-center h-10">
                  {[
                    { bar: 1, h: '60%', d: '0.3s' },
                    { bar: 2, h: '90%', d: '0.4s' },
                    { bar: 3, h: '45%', d: '0.25s' },
                    { bar: 4, h: '80%', d: '0.35s' },
                    { bar: 5, h: '55%', d: '0.45s' },
                  ].map(({ bar, h, d }) => (
                    <div
                      key={bar}
                      className="w-1.5 bg-white rounded-full animate-pulse"
                      style={{ height: h, animationDuration: d }}
                    ></div>
                  ))}
                </div>
              )}

              {isListening && (
                <div className="absolute inset-0 rounded-full border-4 border-[#059669] border-t-transparent animate-spin opacity-60"></div>
              )}
            </div>
          </div>

          {/* Subtitles */}
          <div className="min-h-24 flex flex-col items-center justify-center mb-6 w-full px-2">
            {!isListening ? (
              <p className="text-base sm:text-lg font-semibold text-[#2D325A] dark:text-[#F0F4FF] text-center leading-relaxed">
                &ldquo;{transcript}&rdquo;
              </p>
            ) : (
              <div className="w-full">
                <p className="text-xs sm:text-sm text-emerald-600 dark:text-emerald-400 font-mono mb-2 text-center uppercase tracking-widest font-semibold">
                  You are speaking...
                </p>
                <p className="text-base sm:text-lg font-semibold text-[#2D325A] dark:text-[#F0F4FF]/95 text-center leading-relaxed">
                  {userSpeech || '...'}
                </p>
              </div>
            )}
          </div>

          {/* Fallback manual answer input if SpeechRecognition unavailable */}
          {hasStarted && !speechSupported && (
            <div className="w-full mb-6">
              <textarea
                rows={2}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="Type your interview answer here..."
                className="w-full p-3.5 rounded-2xl bg-[#F4F7FF] dark:bg-[#141A3B] border border-[#DCE6FA] dark:border-[#334185] text-[#2D325A] dark:text-[#F0F4FF] placeholder-[#747EA8] dark:placeholder-[#8A99CF] text-base md:text-sm focus:outline-none focus:border-[#5268FF] resize-none"
              />
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center gap-6">
            {!hasStarted ? (
              <button
                type="button"
                onClick={handleStart}
                className="bg-[#5268FF] hover:bg-[#4256E8] text-white font-semibold py-3.5 px-8 rounded-full text-base sm:text-lg shadow-[0_6px_20px_rgba(82,104,255,0.35)] transition-transform active:scale-[0.98] tracking-wide cursor-pointer"
              >
                Start Interview
              </button>
            ) : (
              speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`w-14 h-14 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
                      : 'bg-[#EEF2FF] dark:bg-[#242D61] border-[#C7D4FF] dark:border-[#3D4B94] text-[#4F5783] dark:text-[#B3C0EB]'
                  }`}
                  title={isListening ? 'Mute Microphone' : 'Unmute Microphone'}
                  aria-label={isListening ? 'Mute Microphone' : 'Unmute Microphone'}
                >
                  {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>
              )
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 transition-colors active:scale-95 cursor-pointer"
              title="End Interview"
              aria-label="End Interview"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
