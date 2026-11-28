import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, PhoneOff } from 'lucide-react';
import TopLayerDialog from './TopLayerDialog';

function VoiceInterviewContent({ onClose, jobTitle }) {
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
    if (!hasStarted) return;
    const interval = setInterval(() => {
      setTimer((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [hasStarted]);

  useEffect(() => {
    isClosedRef.current = false;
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
    <div className="bg-[#FFFDFB] dark:bg-[#311E42] border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-6 sm:p-10 shadow-2xl flex flex-col items-center w-full max-h-[88dvh] overflow-y-auto custom-scrollbar relative isolate">
      {/* Back Button */}
      <button
        type="button"
        onClick={onClose}
        className="self-start flex items-center gap-1.5 font-mono text-xs font-semibold text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] mb-6 transition-colors cursor-pointer min-h-[36px]"
      >
        ← Back to Dashboard
      </button>

      {/* Top Bar */}
      <div className="w-full flex justify-between items-center mb-8 gap-3">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#BE123C] dark:bg-[#FB7185] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#BE123C] dark:bg-[#FB7185]"></span>
          </span>
          <span className="text-[#BE123C] dark:text-[#FDA4AF] font-mono text-xs sm:text-sm uppercase tracking-widest font-semibold">
            Live Session
          </span>
        </div>
        <div className="text-[#5E445A] dark:text-[#DFC9D8] font-mono text-lg sm:text-xl tracking-widest tabular-nums">
          {formatTime(timer)}
        </div>
      </div>

      {/* Liquid AI Sphere */}
      <div className="relative mb-8 flex items-center justify-center">
        <div
          className="absolute w-40 h-40 rounded-full border border-[#BE123C]/25 dark:border-[#FDA4AF]/25 kyc-orbit-slow pointer-events-none"
          aria-hidden="true"
        />
        <div
          className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center transition-transform duration-300 ${
            !isListening ? 'scale-105' : 'scale-100'
          }`}
          style={{
            background: 'radial-gradient(circle at 34% 28%, #FFFFFF 0%, #FDA4AF 24%, #E11D48 58%, #3E214F 100%)',
            boxShadow: '0 0 48px rgba(225,29,72,0.38), inset 0 2px 12px rgba(255,255,255,0.65)',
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
            <div className="absolute inset-0 rounded-full border-4 border-[#FBBF24] border-t-transparent animate-spin opacity-80"></div>
          )}
        </div>
      </div>

      {/* Subtitles */}
      <div className="min-h-24 flex flex-col items-center justify-center mb-6 w-full px-2">
        {!isListening ? (
          <p className="text-base sm:text-lg font-semibold text-[#2B1729] dark:text-[#FDF8FA] text-center leading-relaxed">
            &ldquo;{transcript}&rdquo;
          </p>
        ) : (
          <div className="w-full">
            <p className="text-xs sm:text-sm text-[#B45309] dark:text-[#FBBF24] font-mono mb-2 text-center uppercase tracking-widest font-semibold">
              You are speaking...
            </p>
            <p className="text-base sm:text-lg font-semibold text-[#2B1729] dark:text-[#FDF8FA]/95 text-center leading-relaxed">
              {userSpeech || '...'}
            </p>
          </div>
        )}
      </div>

      {/* Fallback manual answer input */}
      {hasStarted && !speechSupported && (
        <div className="w-full mb-6">
          <textarea
            rows={2}
            value={typedAnswer}
            onChange={(e) => setTypedAnswer(e.target.value)}
            placeholder="Type your interview answer here..."
            className="w-full p-3.5 rounded-2xl bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266] text-[#2B1729] dark:text-[#FDF8FA] placeholder-[#8E7089] dark:placeholder-[#B291AA] text-base md:text-sm focus:outline-none focus:border-[#BE123C] dark:focus:border-[#FB7185] resize-none"
          />
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center gap-6">
        {!hasStarted ? (
          <button
            type="button"
            autoFocus
            onClick={handleStart}
            className="kyc-cta-gradient hover:brightness-105 text-white font-semibold py-3.5 px-8 rounded-full text-base sm:text-lg shadow-[0_8px_24px_rgba(190,18,60,0.34)] transition-transform active:scale-[0.98] tracking-wide cursor-pointer"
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
                  ? 'bg-[#FEF3C7] dark:bg-[#432E24] border-[#FDE68A] dark:border-[#7D5736] text-[#B45309] dark:text-[#FBBF24]'
                  : 'bg-[#F5EFF2] dark:bg-[#3D2652] border-[#E8DCE3] dark:border-[#6B4680] text-[#5E445A] dark:text-[#DFC9D8]'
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
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] transition-colors active:scale-95 cursor-pointer"
          title="End Interview"
          aria-label="End Interview"
        >
          <PhoneOff className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

export default function VoiceInterview({ open = false, onClose, jobTitle = 'Senior Software Engineer' }) {
  return (
    <TopLayerDialog
      open={open}
      onClose={onClose}
      label="Voice Interview Studio"
      className="w-full max-w-2xl"
    >
      {open && <VoiceInterviewContent key={jobTitle} onClose={onClose} jobTitle={jobTitle} />}
    </TopLayerDialog>
  );
}
