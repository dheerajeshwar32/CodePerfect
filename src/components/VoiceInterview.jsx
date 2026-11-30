import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Award,
} from 'lucide-react';
import TopLayerDialog from './TopLayerDialog';
import {
  TOTAL_INTERVIEW_ROUNDS,
  buildOpeningQuestion,
  evaluateInterviewTurnOffline,
  buildSessionSummary,
} from '../interviewEngine.js';

function getPreferredVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find(
      (v) =>
        v.name.includes('Samantha') ||
        v.name.includes('Zira') ||
        v.name.includes('Google US English') ||
        v.name.includes('UK English Female')
    ) ||
    voices[0] ||
    null
  );
}

function getScoreTone(score) {
  if (score >= 80) {
    return 'bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border-[#F5C6D4] dark:border-[#7B3E5E]';
  }
  if (score >= 60) {
    return 'bg-[#FEF3C7] dark:bg-[#432E24] text-[#B45309] dark:text-[#FBBF24] border-[#FDE68A] dark:border-[#7D5736]';
  }
  return 'bg-[#F3E8FF] dark:bg-[#3A2454] text-[#7E22CE] dark:text-[#D8B4FE] border-[#DDD6FE] dark:border-[#6A4594]';
}

function VoiceInterviewContent({ onClose, jobTitle, jobSkills = [], userSkills = [] }) {
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const [phase, setPhase] = useState('intro'); // 'intro' | 'active' | 'summary'
  const [round, setRound] = useState(1);
  const [currentPrompt, setCurrentPrompt] = useState(() =>
    buildOpeningQuestion({ jobTitle, jobSkills, userSkills })
  );
  const [turns, setTurns] = useState([]);
  const [answerDraft, setAnswerDraft] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [engineSource, setEngineSource] = useState(null); // 'gemini' | 'local' | null
  const [micStatusNote, setMicStatusNote] = useState('');
  const [timer, setTimer] = useState(0);

  const recognitionRef = useRef(null);
  const ttsSafetyTimerRef = useRef(null);
  const abortControllerRef = useRef(null);
  const isClosedRef = useRef(false);
  const sessionEpochRef = useRef(0);

  const committedDraftRef = useRef('');
  const micArmedRef = useRef(false);
  const isListeningRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const isEvaluatingRef = useRef(false);
  const isVoiceMutedRef = useRef(false);
  const phaseRef = useRef('intro');

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);
  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);
  useEffect(() => {
    isEvaluatingRef.current = isEvaluating;
  }, [isEvaluating]);
  useEffect(() => {
    isVoiceMutedRef.current = isVoiceMuted;
  }, [isVoiceMuted]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (phase !== 'active') return;
    const interval = setInterval(() => {
      setTimer((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const stopSpeaking = () => {
    if (ttsSafetyTimerRef.current) {
      clearTimeout(ttsSafetyTimerRef.current);
      ttsSafetyTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const stopMic = () => {
    setInterimText('');
    setIsListening(false);
    isListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Already stopped
      }
    }
  };

  const startMic = () => {
    if (
      !recognitionRef.current ||
      isClosedRef.current ||
      isSpeakingRef.current ||
      isEvaluatingRef.current ||
      phaseRef.current !== 'active'
    ) {
      return;
    }
    setMicStatusNote('');
    try {
      isListeningRef.current = true;
      setIsListening(true);
      recognitionRef.current.start();
    } catch {
      // Ignore already-started attempt
    }
  };

  const speakQuestion = (text, { autoListenAfter = true } = {}) => {
    stopMic();
    if (isVoiceMutedRef.current || typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
      setIsSpeaking(false);
      if (autoListenAfter && micArmedRef.current && speechSupported) {
        startMic();
      }
      return;
    }

    const activeEpoch = sessionEpochRef.current;
    window.speechSynthesis.cancel();
    if (ttsSafetyTimerRef.current) clearTimeout(ttsSafetyTimerRef.current);

    setIsSpeaking(true);
    isSpeakingRef.current = true;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    const aiVoice = getPreferredVoice();
    if (aiVoice) utterance.voice = aiVoice;

    const finishSpeech = () => {
      if (isClosedRef.current || sessionEpochRef.current !== activeEpoch) return;
      if (ttsSafetyTimerRef.current) {
        clearTimeout(ttsSafetyTimerRef.current);
        ttsSafetyTimerRef.current = null;
      }
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      if (autoListenAfter && micArmedRef.current && speechSupported && phaseRef.current === 'active') {
        startMic();
      }
    };

    utterance.onend = finishSpeech;
    utterance.onerror = finishSpeech;
    ttsSafetyTimerRef.current = setTimeout(
      finishSpeech,
      Math.max(4500, Math.min(18000, text.length * 75))
    );
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    isClosedRef.current = false;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        if (isClosedRef.current || !isListeningRef.current) return;
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += piece;
          } else {
            interimChunk += piece;
          }
        }

        if (finalChunk.trim()) {
          const prev = committedDraftRef.current.trimEnd();
          const joined = prev ? `${prev} ${finalChunk.trim()}` : finalChunk.trim();
          committedDraftRef.current = joined;
          setAnswerDraft(joined);
        }
        setInterimText(interimChunk.trim());
      };

      recognition.onerror = (event) => {
        if (isClosedRef.current) return;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          micArmedRef.current = false;
          setMicStatusNote('Microphone permission denied — you can type your answer smoothly below.');
          setIsListening(false);
          isListeningRef.current = false;
        } else if (event.error === 'no-speech') {
          setInterimText('');
        }
      };

      recognition.onend = () => {
        setInterimText('');
        if (
          !isClosedRef.current &&
          isListeningRef.current &&
          !isSpeakingRef.current &&
          !isEvaluatingRef.current &&
          phaseRef.current === 'active'
        ) {
          try {
            recognition.start();
          } catch {
            // Safe ignore rapid restart race
          }
        }
      };

      recognitionRef.current = recognition;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      isClosedRef.current = true;
      sessionEpochRef.current += 1;
      abortControllerRef.current?.abort();
      if (ttsSafetyTimerRef.current) clearTimeout(ttsSafetyTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Already stopped
        }
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const beginRoundSession = (armMic) => {
    const nextEpoch = sessionEpochRef.current + 1;
    sessionEpochRef.current = nextEpoch;
    abortControllerRef.current?.abort();
    stopSpeaking();
    stopMic();

    const opening = buildOpeningQuestion({ jobTitle, jobSkills, userSkills });
    micArmedRef.current = Boolean(armMic && speechSupported);
    committedDraftRef.current = '';
    setAnswerDraft('');
    setInterimText('');
    setTurns([]);
    setRound(1);
    setTimer(0);
    setEngineSource(null);
    setCurrentPrompt(opening);
    setPhase('active');
    phaseRef.current = 'active';

    setTimeout(() => {
      if (!isClosedRef.current && sessionEpochRef.current === nextEpoch) {
        speakQuestion(opening.question, { autoListenAfter: true });
      }
    }, 120);
  };

  const handleStart = async () => {
    let micGranted = false;
    setMicStatusNote('');

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && speechSupported) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        micGranted = true;
      }
    } catch {
      setMicStatusNote('Microphone unavailable or denied — continue with full adaptive text mode below.');
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const unlockAudio = new SpeechSynthesisUtterance('');
      unlockAudio.volume = 0;
      window.speechSynthesis.speak(unlockAudio);
    }

    beginRoundSession(micGranted);
  };

  const handleAnswerChange = (e) => {
    const val = e.target.value;
    committedDraftRef.current = val;
    setAnswerDraft(val);
    if (interimText) setInterimText('');
  };

  const handleToggleMic = () => {
    if (!speechSupported || isEvaluating) return;
    if (isSpeaking) stopSpeaking();
    if (isListening) {
      micArmedRef.current = false;
      stopMic();
    } else {
      micArmedRef.current = true;
      startMic();
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isVoiceMuted;
    setIsVoiceMuted(nextMuted);
    isVoiceMutedRef.current = nextMuted;
    if (nextMuted && isSpeaking) {
      stopSpeaking();
      if (micArmedRef.current && speechSupported && phase === 'active' && !isEvaluating) {
        startMic();
      }
    }
  };

  const handleSubmitAnswer = async () => {
    const combinedAnswer = (interimText ? `${answerDraft} ${interimText}` : answerDraft).trim();
    if (!combinedAnswer || isEvaluating || phase !== 'active') return;

    const activeEpoch = sessionEpochRef.current;
    stopSpeaking();
    stopMic();
    setIsEvaluating(true);
    isEvaluatingRef.current = true;

    const payload = {
      jobTitle,
      jobSkills,
      userSkills,
      round,
      totalRounds: TOTAL_INTERVIEW_ROUNDS,
      history: turns.map((t) => ({
        round: t.round,
        focusLabel: t.focusLabel,
        question: t.question,
        answer: t.answer,
      })),
      currentQuestion: currentPrompt.question,
      candidateAnswer: combinedAnswer,
    };

    let evaluation = null;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (response.ok) {
        const data = await response.json();
        if (data && typeof data.turnScore === 'number') {
          evaluation = data;
        }
      }
    } catch {
      // Offline or serverless endpoint unavailable -> adaptive local fallback
    } finally {
      clearTimeout(timeoutId);
    }

    if (!evaluation) {
      evaluation = evaluateInterviewTurnOffline(payload);
    }

    if (isClosedRef.current || sessionEpochRef.current !== activeEpoch) return;

    const completedTurn = {
      round,
      focusLabel: currentPrompt.focusLabel,
      question: currentPrompt.question,
      answer: combinedAnswer,
      turnScore: evaluation.turnScore,
      strength: evaluation.strength,
      gap: evaluation.gap,
      followUpFocus: evaluation.followUpFocus,
      rubric: evaluation.rubric,
      source: evaluation.source || 'local',
    };

    const updatedTurns = [...turns, completedTurn];
    setTurns(updatedTurns);
    setEngineSource(completedTurn.source === 'gemini' ? 'gemini' : 'local');
    committedDraftRef.current = '';
    setAnswerDraft('');
    setInterimText('');
    setIsEvaluating(false);
    isEvaluatingRef.current = false;

    if (round >= TOTAL_INTERVIEW_ROUNDS || !evaluation.nextQuestion) {
      setPhase('summary');
      phaseRef.current = 'summary';
      return;
    }

    const nextPrompt = {
      focusLabel: evaluation.followUpFocus || `Round ${round + 1} Follow-Up`,
      question: evaluation.nextQuestion,
    };
    setRound((r) => r + 1);
    setCurrentPrompt(nextPrompt);
    speakQuestion(nextPrompt.question, { autoListenAfter: true });
  };

  const handleFinishEarly = () => {
    if (turns.length === 0 || isEvaluating) return;
    stopSpeaking();
    stopMic();
    setPhase('summary');
    phaseRef.current = 'summary';
  };

  const sessionSummary = useMemo(() => buildSessionSummary(turns), [turns]);
  const latestTurn = turns.length > 0 ? turns[turns.length - 1] : null;
  const displayDraft = interimText
    ? answerDraft
      ? `${answerDraft.trimEnd()} ${interimText}`
      : interimText
    : answerDraft;
  const wordCount = displayDraft.trim() ? displayDraft.trim().split(/\s+/).length : 0;

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="bg-[#FFFDFB] dark:bg-[#311E42] border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-5 sm:p-8 shadow-2xl flex flex-col w-full max-h-[90dvh] overflow-y-auto custom-scrollbar relative isolate">
      {/* Top Studio Controls Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E8DCE3] dark:border-[#4E3266]">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] transition-colors cursor-pointer min-h-[36px]"
        >
          ← Back to Dashboard
        </button>

        <div className="flex items-center gap-2 sm:gap-3 ml-auto">
          {engineSource && (
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F5EFF2] dark:bg-[#261734] text-[#5E445A] dark:text-[#DFC9D8] border border-[#E8DCE3] dark:border-[#4E3266]">
              <Sparkles className="w-3 h-3 text-[#B45309] dark:text-[#FBBF24]" />
              {engineSource === 'gemini' ? 'Gemini Adaptive AI' : 'Local Adaptive Engine'}
            </span>
          )}

          {phase === 'active' && (
            <>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isVoiceMuted ? 'Unmute AI interviewer voice' : 'Mute AI interviewer voice'}
                title={isVoiceMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
                className="p-2 rounded-xl bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266] text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                {isVoiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <span className="font-mono text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E]">
                Round {round}/{TOTAL_INTERVIEW_ROUNDS}
              </span>
              <span className="font-mono text-sm sm:text-base font-bold text-[#2B1729] dark:text-[#FDF8FA] tracking-wider tabular-nums">
                {formatTime(timer)}
              </span>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] transition-colors active:scale-95 cursor-pointer"
            title="End Interview"
            aria-label="End Interview"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* INTRO PHASE */}
      {phase === 'intro' && (
        <div className="flex flex-col items-center text-center py-4 sm:py-6 animate-in fade-in">
          <div className="relative mb-7 flex items-center justify-center">
            <div
              className="absolute w-36 h-36 rounded-full border border-[#BE123C]/25 dark:border-[#FDA4AF]/25 kyc-orbit-slow pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center"
              style={{
                background: 'radial-gradient(circle at 34% 28%, #FFFFFF 0%, #FDA4AF 24%, #E11D48 58%, #3E214F 100%)',
                boxShadow: '0 0 44px rgba(225,29,72,0.34), inset 0 2px 10px rgba(255,255,255,0.65)',
              }}
            >
              <Mic className="w-8 h-8 text-white" />
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E] mb-3">
            <Sparkles className="w-3 h-3 text-[#B45309] dark:text-[#FBBF24]" />
            Adaptive Voice &amp; Logic Interviewer
          </span>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1729] dark:text-[#FDF8FA] mb-2">
            Mock Studio: {jobTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#5E445A] dark:text-[#DFC9D8] max-w-lg leading-relaxed mb-5">
            Complete {TOTAL_INTERVIEW_ROUNDS} adaptive rounds. Every follow-up pivots dynamically to the architecture decisions, tradeoffs, and edge cases in your previous answer.
          </p>

          {jobSkills.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5 mb-6 max-w-lg">
              {jobSkills.slice(0, 6).map((skill) => (
                <span
                  key={skill}
                  className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F5EFF2] dark:bg-[#261734] text-[#5E445A] dark:text-[#DFC9D8] border border-[#E8DCE3] dark:border-[#4E3266]"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          {micStatusNote && (
            <div className="mb-5 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FEF3C7] dark:bg-[#432E24] border border-[#FDE68A] dark:border-[#7D5736] text-[#B45309] dark:text-[#FBBF24] text-xs font-medium max-w-md">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{micStatusNote}</span>
            </div>
          )}

          <button
            type="button"
            autoFocus
            onClick={handleStart}
            className="kyc-cta-gradient hover:brightness-105 text-white font-semibold py-3.5 px-8 rounded-full text-base shadow-[0_8px_24px_rgba(190,18,60,0.34)] transition-transform active:scale-[0.98] tracking-wide cursor-pointer flex items-center gap-2.5"
          >
            <span>Start Adaptive Interview</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ACTIVE INTERVIEW PHASE */}
      {phase === 'active' && (
        <div className="flex flex-col gap-4 animate-in fade-in">
          {/* Previous Round Adaptive Coaching Pivot */}
          {latestTurn && (
            <div className="rounded-2xl p-4 bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266] flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${getScoreTone(latestTurn.turnScore)}`}>
                    Round {latestTurn.round} Score: {latestTurn.turnScore}%
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#F3E8FF] dark:bg-[#3A2454] text-[#7E22CE] dark:text-[#D8B4FE] border border-[#DDD6FE] dark:border-[#6A4594]">
                    Adapted To: {latestTurn.followUpFocus}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#2B1729] dark:text-[#FDF8FA] leading-relaxed">
                <strong className="font-semibold text-[#BE123C] dark:text-[#FDA4AF]">Strength: </strong>
                {latestTurn.strength}
              </p>
              <p className="text-xs text-[#5E445A] dark:text-[#DFC9D8] leading-relaxed">
                <strong className="font-semibold text-[#B45309] dark:text-[#FBBF24]">Next Focus: </strong>
                {latestTurn.gap}
              </p>
            </div>
          )}

          {/* AI Question Spotlight */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#FFF0F4]/60 dark:bg-[#2D183D] border border-[#F5C6D4] dark:border-[#6B4680] relative">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center transition-transform duration-300 ${
                    isSpeaking ? 'scale-105' : 'scale-100'
                  }`}
                  style={{
                    background: 'radial-gradient(circle at 34% 28%, #FFFFFF 0%, #FDA4AF 26%, #E11D48 62%, #3E214F 100%)',
                    boxShadow: '0 0 22px rgba(225,29,72,0.3)',
                  }}
                >
                  {isSpeaking ? (
                    <div className="flex gap-0.5 items-center h-4">
                      {[1, 2, 3].map((bar) => (
                        <span
                          key={bar}
                          className="w-1 bg-white rounded-full animate-pulse motion-reduce:animate-none"
                          style={{ height: bar === 2 ? '100%' : '60%' }}
                        />
                      ))}
                    </div>
                  ) : (
                    <Sparkles className="w-4 h-4 text-white" />
                  )}
                </div>
                <div>
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#BE123C] dark:text-[#FDA4AF]">
                    {isEvaluating
                      ? 'Evaluating Answer & Adapting...'
                      : isSpeaking
                      ? 'Interviewer Speaking'
                      : currentPrompt.focusLabel}
                  </span>
                  <span className="text-xs text-[#5E445A] dark:text-[#DFC9D8]">
                    Question {round} of {TOTAL_INTERVIEW_ROUNDS}
                  </span>
                </div>
              </div>

              {!isVoiceMuted && !isEvaluating && (
                <button
                  type="button"
                  onClick={() => speakQuestion(currentPrompt.question, { autoListenAfter: false })}
                  className="font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full bg-[#FFFDFB] dark:bg-[#3D2652] text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] border border-[#E8DCE3] dark:border-[#6B4680] cursor-pointer flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Replay Audio
                </button>
              )}
            </div>

            <p className="font-display text-lg sm:text-xl font-bold text-[#2B1729] dark:text-[#FDF8FA] leading-snug">
              &ldquo;{currentPrompt.question}&rdquo;
            </p>
          </div>

          {micStatusNote && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FEF3C7] dark:bg-[#432E24] border border-[#FDE68A] dark:border-[#7D5736] text-[#B45309] dark:text-[#FBBF24] text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{micStatusNote}</span>
            </div>
          )}

          {/* Unified Voice + Text Answer Editor */}
          <div className="rounded-2xl bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266] p-4 focus-within:border-[#BE123C] dark:focus-within:border-[#FB7185] transition-colors">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="interviewResponseBox"
                className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#7A5E75] dark:text-[#B291AA] flex items-center gap-2"
              >
                {isListening && (
                  <span className="inline-block w-2 h-2 rounded-full bg-[#BE123C] dark:bg-[#FB7185] animate-ping motion-reduce:animate-none" />
                )}
                <span>
                  {isListening
                    ? 'Listening via Microphone (you can also edit below)'
                    : speechSupported
                    ? 'Your Response (Speak or Type)'
                    : 'Your Response (Text Studio)'}
                </span>
              </label>
              <span className="font-mono text-[10px] font-semibold text-[#7A5E75] dark:text-[#B291AA] tabular-nums">
                {wordCount} words
              </span>
            </div>

            <textarea
              id="interviewResponseBox"
              rows={4}
              disabled={isEvaluating}
              value={displayDraft}
              onChange={handleAnswerChange}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmitAnswer();
                }
              }}
              placeholder="Explain your approach, specific metrics, tradeoffs, and failure handling... (Ctrl/Cmd + Enter to submit)"
              className="w-full bg-transparent text-[#2B1729] dark:text-[#FDF8FA] placeholder-[#7A5E75] dark:placeholder-[#B291AA] text-base md:text-sm leading-relaxed focus:outline-none resize-none disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-2 border-t border-[#E8DCE3] dark:border-[#4E3266]">
              <div className="flex items-center gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    disabled={isEvaluating}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 min-h-[38px] ${
                      isListening
                        ? 'bg-[#FEF3C7] dark:bg-[#432E24] border-[#FDE68A] dark:border-[#7D5736] text-[#B45309] dark:text-[#FBBF24]'
                        : 'bg-[#FFFDFB] dark:bg-[#311E42] border-[#E8DCE3] dark:border-[#6B4680] text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF]'
                    }`}
                  >
                    {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                    <span>{isListening ? 'Pause Mic' : 'Use Mic'}</span>
                  </button>
                )}

                {turns.length > 0 && (
                  <button
                    type="button"
                    onClick={handleFinishEarly}
                    disabled={isEvaluating}
                    className="font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-2 rounded-xl bg-[#FFFDFB] dark:bg-[#311E42] text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] border border-[#E8DCE3] dark:border-[#4E3266] cursor-pointer disabled:opacity-50 min-h-[38px]"
                  >
                    Finish &amp; Score
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={isEvaluating || !displayDraft.trim()}
                className="kyc-cta-gradient hover:brightness-105 text-white font-semibold px-5 py-2.5 rounded-xl text-xs sm:text-sm shadow-[0_6px_18px_rgba(190,18,60,0.28)] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2 min-h-[40px] ml-auto"
              >
                {isEvaluating ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Evaluating &amp; Adapting...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {round >= TOTAL_INTERVIEW_ROUNDS ? 'Submit Final Answer' : 'Submit & Adapt'}
                    </span>
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUMMARY SCORECARD PHASE */}
      {phase === 'summary' && (
        <div className="flex flex-col gap-5 animate-in fade-in">
          <div className="kyc-spotlight-banner rounded-3xl p-6 border border-[#FB7185]/35 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FDE68A] mb-2">
                <Award className="w-3.5 h-3.5" />
                <span>{sessionSummary.readinessTier}</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                {jobTitle} Debrief
              </h2>
              <p className="text-xs text-[#DFC9D8] mt-1">
                Completed {turns.length} adaptive round{turns.length === 1 ? '' : 's'} in {formatTime(timer)}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#B291AA]">
                Readiness Score
              </span>
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight kyc-score-display">
                {sessionSummary.overallScore}%
              </span>
            </div>
          </div>

          {/* Rubric Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: 'Technical Depth', value: sessionSummary.rubric.technicalDepth, bar: 'bg-[#BE123C] dark:bg-[#FB7185]' },
              { label: 'Problem Solving', value: sessionSummary.rubric.problemSolving, bar: 'bg-[#D97706] dark:bg-[#FBBF24]' },
              { label: 'Communication', value: sessionSummary.rubric.communication, bar: 'bg-[#7E22CE] dark:bg-[#C084FC]' },
            ].map((metric) => (
              <div
                key={metric.label}
                className="rounded-2xl p-4 bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266]"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5E445A] dark:text-[#DFC9D8]">
                    {metric.label}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#2B1729] dark:text-[#FDF8FA] tabular-nums">
                    {metric.value}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#FFFDFB] dark:bg-[#1E1228] overflow-hidden border border-[#E8DCE3] dark:border-[#4E3266]">
                  <div className={`h-full rounded-full ${metric.bar}`} style={{ width: `${metric.value}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Per-Round Adaptive Log */}
          <div className="space-y-3">
            {turns.map((turn) => (
              <div
                key={turn.round}
                className="rounded-2xl p-4 bg-[#F5EFF2]/80 dark:bg-[#261734]/80 border border-[#E8DCE3] dark:border-[#4E3266] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#BE123C] dark:text-[#FDA4AF]">
                    Round {turn.round} • {turn.focusLabel}
                  </span>
                  <span className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${getScoreTone(turn.turnScore)}`}>
                    {turn.turnScore}%
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#2B1729] dark:text-[#FDF8FA]">
                  Q: {turn.question}
                </p>
                <p className="text-xs text-[#5E445A] dark:text-[#DFC9D8] italic line-clamp-2">
                  &ldquo;{turn.answer}&rdquo;
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="flex items-start gap-1.5 text-[#2B1729] dark:text-[#FDF8FA]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FDA4AF] shrink-0 mt-0.5" />
                    <span>{turn.strength}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-[#5E445A] dark:text-[#DFC9D8]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
                    <span>{turn.gap}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => beginRoundSession(micArmedRef.current)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-[#FFE4EC] dark:hover:bg-[#5E2C4C] transition-colors min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Practice Again</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="kyc-cta-gradient hover:brightness-105 text-white font-semibold px-6 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-[0_6px_18px_rgba(190,18,60,0.28)] cursor-pointer min-h-[40px]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VoiceInterview({
  open = false,
  onClose,
  jobTitle = 'Senior Software Engineer',
  jobSkills = [],
  userSkills = [],
}) {
  return (
    <TopLayerDialog
      open={open}
      onClose={onClose}
      label="Adaptive Voice Interview Studio"
      className="w-full max-w-3xl"
    >
      {open && (
        <VoiceInterviewContent
          key={`${jobTitle}-${(jobSkills || []).join(',')}`}
          onClose={onClose}
          jobTitle={jobTitle}
          jobSkills={jobSkills}
          userSkills={userSkills}
        />
      )}
    </TopLayerDialog>
  );
}
