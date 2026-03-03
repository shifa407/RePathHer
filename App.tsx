import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, 
  MapPin, 
  BookOpen, 
  Scale, 
  Users, 
  Mic, 
  MicOff, 
  Send, 
  ChevronRight, 
  Sparkles,
  Award,
  Clock,
  GraduationCap,
  Briefcase,
  TrendingUp,
  MessageCircle,
  Volume2,
  Search,
  LogIn,
  UserPlus,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateCareerRoadmap, getAiAssistantResponse, searchLegalRights } from './services/geminiService';

// Types
interface UserData {
  name: string;
  age: string;
  education: string;
  yearGap: string;
  interests: string;
  skills: string;
}

interface RoadmapStep {
  step: string;
  description: string;
}

interface CareerRoadmap {
  domain: string;
  roadmap: RoadmapStep[];
  skills_to_acquire: string[];
  eligibility_percentage: number;
  eligibility_explanation: string;
  legal_context: {
    laws: string[];
    schemes: string[];
  };
}

interface Message {
  id: number;
  user_name: string;
  message: string;
  type: 'user' | 'mentor';
  created_at?: string;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<'home' | 'pathfinder' | 'resources' | 'legal' | 'community' | 'login'>('login');
  const [language, setLanguage] = useState<'en' | 'ta'>('en');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authData, setAuthData] = useState({ username: '', password: '' });
  const [authError, setAuthError] = useState('');
  
  const [userData, setUserData] = useState<UserData>({
    name: '',
    age: '',
    education: '',
    yearGap: '',
    interests: '',
    skills: ''
  });
  const [userId, setUserId] = useState<number | null>(null);
  const [points, setPoints] = useState(0);
  const [isUserSaved, setIsUserSaved] = useState(false);
  const [news, setNews] = useState<{ id: number; title: string }[]>([]);
  const [roadmap, setRoadmap] = useState<CareerRoadmap | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Legal Search State
  const [legalSearchQuery, setLegalSearchQuery] = useState('');
  const [isLegalSearching, setIsLegalSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{ laws: string[], schemes: string[] } | null>(null);

  // Pathfinder AI Chat State
  const [pathfinderMessages, setPathfinderMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([
    { role: 'ai', text: language === 'en' 
      ? "Hello! I'm your Career Pathfinder. Let's talk about your professional goals and personal situation so I can create the perfect roadmap for you. What kind of work environment do you prefer?" 
      : "வணக்கம்! நான் உங்கள் தொழில் பாதை வழிகாட்டி. உங்களுக்கான சரியான பாதையை உருவாக்க உங்கள் இலக்குகள் மற்றும் சூழ்நிலை பற்றி பேசலாம். நீங்கள் எந்த வகையான பணிச்சூழலை விரும்புகிறீர்கள்?" }
  ]);
  const [pathfinderInput, setPathfinderInput] = useState('');
  const [isPathfinderListening, setIsPathfinderListening] = useState(false);
  
  // AI Assistant State
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (isAiOpen && !isListening && !isSpeaking) {
      toggleListening();
    } else if (!isAiOpen && isListening) {
      toggleListening();
    }
  }, [isAiOpen]);
  
  // Pathfinder Questions
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const questions = language === 'en' ? [
    "What kind of work environment do you prefer? (Remote, Office, Hybrid)",
    "How many hours per week can you realistically commit to work right now?",
    "Do you prefer technical tasks or creative/people-oriented tasks?",
    "What was your previous job role and what did you enjoy most about it?",
    "Are you open to taking short-term certification courses?"
  ] : [
    "நீங்கள் எந்த வகையான பணிச்சூழலை விரும்புகிறீர்கள்? (தொலைதூர, அலுவலகம், கலப்பு)",
    "தற்போது வாரத்திற்கு எத்தனை மணிநேரம் வேலை செய்ய முடியும்?",
    "நீங்கள் தொழில்நுட்பப் பணிகளை விரும்புகிறீர்களா அல்லது படைப்பாற்றல்/மக்கள் சார்ந்த பணிகளை விரும்புகிறீர்களா?",
    "உங்கள் முந்தைய வேலை என்ன, அதில் நீங்கள் எதை அதிகம் ரசித்தீர்கள்?",
    "குறுகிய கால சான்றிதழ் படிப்புகளை எடுக்க நீங்கள் தயாரா?"
  ];

  // Community State
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  // Speech Synthesis with Female Voice
  const speak = (text: string) => {
    window.speechSynthesis.cancel(); // Stop any current speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'en' ? 'en-US' : 'ta-IN';
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    // Try to find a female voice
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(voice => 
      (voice.name.toLowerCase().includes('female') || 
       voice.name.toLowerCase().includes('woman') || 
       voice.name.toLowerCase().includes('samantha') || 
       voice.name.toLowerCase().includes('victoria') ||
       voice.name.toLowerCase().includes('pallavi')) && 
      voice.lang.includes(language === 'en' ? 'en' : 'ta')
    );
    
    if (femaleVoice) {
      utterance.voice = femaleVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  };

  // Points update helper
  const addPoints = async (amount: number) => {
    if (!userId) return;
    try {
      const res = await fetch('/api/user/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, points: amount })
      });
      const data = await res.json();
      if (data.success) {
        setPoints(data.points);
        const msg = language === 'en' 
          ? `Congratulations! You earned ${amount} points. Total: ${data.points}` 
          : `வாழ்த்துக்கள்! நீங்கள் ${amount} புள்ளிகளைப் பெற்றுள்ளீர்கள். மொத்தம்: ${data.points}`;
        speak(msg);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Speech Recognition
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Ensure voices are loaded
    window.speechSynthesis.getVoices();
    
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'en' ? 'en-US' : 'ta-IN';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        setAiInput(transcript);
        handleAiSubmit(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };
    }

    fetchNews();
    fetchMessages();
  }, [language]);

  const fetchNews = async () => {
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      setNews(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/messages');
      const data = await res.json();
      setMessages(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...userData, auth_id: userId })
      });
      const data = await res.json();
      // setUserId(data.id); // userId is now auth_id
      setIsUserSaved(true);
      setActiveSection('pathfinder');
      
      // Award points for profile completion
      await addPoints(50);
      
      const welcome = language === 'en' 
        ? `Welcome ${userData.name}! You've earned 50 points for starting your journey. Let's find your path.` 
        : `வரவேற்கிறோம் ${userData.name}! உங்கள் பயணத்தைத் தொடங்கியதற்காக 50 புள்ளிகளைப் பெற்றுள்ளீர்கள். உங்கள் பாதையைக் கண்டறியலாம்.`;
      speak(welcome);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/api/login' : '/api/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      });
      const data = await res.json();
      if (data.success) {
        if (authMode === 'login') {
          setUserId(data.user.id);
          setIsLoggedIn(true);
          if (data.profile) {
            setUserData({
              name: data.profile.name,
              age: data.profile.age.toString(),
              education: data.profile.education,
              yearGap: data.profile.year_gap.toString(),
              interests: data.profile.interests,
              skills: data.profile.skills
            });
            setPoints(data.profile.points);
            setIsUserSaved(true);
            setActiveSection('home');
          } else {
            setActiveSection('home');
          }
        } else {
          setAuthMode('login');
          setAuthError('Account created! Please login.');
        }
      } else {
        setAuthError(data.error);
      }
    } catch (e) {
      setAuthError('An error occurred. Please try again.');
    }
  };

  const handleLegalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalSearchQuery.trim()) return;
    setIsLegalSearching(true);
    try {
      const results = await searchLegalRights(legalSearchQuery, language);
      setSearchResults(results);
      setIsLegalSearching(false);
      speak(language === 'en' ? `Found laws and schemes for ${legalSearchQuery}` : `${legalSearchQuery} க்கான சட்டங்கள் மற்றும் திட்டங்கள் கண்டறியப்பட்டன`);
    } catch (e) {
      console.error(e);
      setIsLegalSearching(false);
    }
  };

  const handleAnswer = (answer: string) => {
    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      generateRoadmap(newAnswers);
    }
  };

  const generateRoadmap = async (finalAnswers: string[]) => {
    setIsGenerating(true);
    try {
      const data = await generateCareerRoadmap(userData, finalAnswers);
      setRoadmap(data);
      setIsGenerating(false);
      
      // Award points for completing pathfinder
      await addPoints(100);
      
      const msg = language === 'en' 
        ? `I have generated a roadmap for you in the ${data.domain} domain. You earned 100 points!` 
        : `${data.domain} துறையில் உங்களுக்கான பாதையை நான் உருவாக்கியுள்ளேன். நீங்கள் 100 புள்ளிகளைப் பெற்றுள்ளீர்கள்!`;
      speak(msg);
    } catch (e) {
      console.error(e);
      setIsGenerating(false);
    }
  };

  const handleAiSubmit = async (text: string = aiInput) => {
    if (!text.trim()) return;
    const userMsg = { role: 'user' as const, text };
    setAiMessages(prev => [...prev, userMsg]);
    setAiInput('');
    
    const context = roadmap 
      ? `User is looking at a roadmap for ${roadmap.domain}. Eligibility: ${roadmap.eligibility_percentage}%. Explanation: ${roadmap.eligibility_explanation}`
      : `User is exploring the website. User Data: ${JSON.stringify(userData)}`;
    
    try {
      const response = await getAiAssistantResponse(text, context, language);
      const aiMsg = { role: 'ai' as const, text: response };
      setAiMessages(prev => [...prev, aiMsg]);
      speak(response);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      window.speechSynthesis.cancel(); // Stop AI speaking if user starts talking
      setIsSpeaking(false);
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  // Pathfinder AI Chat Logic
  const handlePathfinderSubmit = async (text: string = pathfinderInput) => {
    if (!text.trim()) return;
    const userMsg = { role: 'user' as const, text };
    setPathfinderMessages(prev => [...prev, userMsg]);
    setPathfinderInput('');
    
    const context = `User Profile: ${JSON.stringify(userData)}. This is a career personalization chat. Help the user explore their options before generating a roadmap.`;
    
    try {
      const response = await getAiAssistantResponse(text, context, language);
      const aiMsg = { role: 'ai' as const, text: response };
      setPathfinderMessages(prev => [...prev, aiMsg]);
      speak(response);
    } catch (e) {
      console.error(e);
    }
  };

  const togglePathfinderListening = () => {
    if (isPathfinderListening) {
      recognitionRef.current?.stop();
      setIsPathfinderListening(false);
    } else {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      if (recognitionRef.current) {
        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setPathfinderInput(transcript);
          handlePathfinderSubmit(transcript);
          setIsPathfinderListening(false);
        };
        recognitionRef.current.start();
        setIsPathfinderListening(true);
      }
    }
  };

  const generateRoadmapFromChat = async () => {
    setIsGenerating(true);
    try {
      const chatHistory = pathfinderMessages.map(m => `${m.role}: ${m.text}`).join('\n');
      const data = await generateCareerRoadmap(userData, [chatHistory]);
      setRoadmap(data);
      setIsGenerating(false);
      
      // Award points for completing pathfinder
      await addPoints(100);
      
      const msg = language === 'en' 
        ? `I have generated a roadmap for you in the ${data.domain} domain. You earned 100 points!` 
        : `${data.domain} துறையில் உங்களுக்கான பாதையை நான் உருவாக்கியுள்ளேன். நீங்கள் 100 புள்ளிகளைப் பெற்றுள்ளீர்கள்!`;
      speak(msg);
    } catch (e) {
      console.error(e);
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_name: userData.name || 'Anonymous',
          message: newMessage,
          type: 'user'
        })
      });
      setNewMessage('');
      fetchMessages();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* News Ticker */}
      <div className="bg-pink-600 text-white py-2 overflow-hidden sticky top-0 z-50">
        <div className="animate-marquee">
          {news.map(item => (
            <span key={item.id} className="mx-8 font-medium">
              • {item.title}
            </span>
          ))}
        </div>
      </div>

      {/* Header */}
      <header className="glass px-6 py-4 flex justify-between items-center sticky top-10 z-40">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 pink-gradient rounded-xl flex items-center justify-center text-white">
            <Sparkles size={24} />
          </div>
          <h1 className="text-2xl font-bold text-pink-600 font-serif italic">REPATH HER</h1>
        </div>
        
        <nav className="hidden md:flex items-center gap-6">
          <button onClick={() => setActiveSection('home')} className={`flex items-center gap-1 font-medium transition-colors ${activeSection === 'home' ? 'text-pink-600' : 'text-slate-600 hover:text-pink-400'}`}>
            <Home size={18} /> {language === 'en' ? 'Home' : 'முகப்பு'}
          </button>
          <button onClick={() => setActiveSection('pathfinder')} className={`flex items-center gap-1 font-medium transition-colors ${activeSection === 'pathfinder' ? 'text-pink-600' : 'text-slate-600 hover:text-pink-400'}`}>
            <MapPin size={18} /> {language === 'en' ? 'Pathfinder' : 'பாதை கண்டறிதல்'}
          </button>
          <button onClick={() => setActiveSection('resources')} className={`flex items-center gap-1 font-medium transition-colors ${activeSection === 'resources' ? 'text-pink-600' : 'text-slate-600 hover:text-pink-400'}`}>
            <BookOpen size={18} /> {language === 'en' ? 'Resources' : 'ஆதாரங்கள்'}
          </button>
          <button onClick={() => setActiveSection('legal')} className={`flex items-center gap-1 font-medium transition-colors ${activeSection === 'legal' ? 'text-pink-600' : 'text-slate-600 hover:text-pink-400'}`}>
            <Scale size={18} /> {language === 'en' ? 'Legal Rights' : 'சட்ட உரிமைகள்'}
          </button>
          <button onClick={() => setActiveSection('community')} className={`flex items-center gap-1 font-medium transition-colors ${activeSection === 'community' ? 'text-pink-600' : 'text-slate-600 hover:text-pink-400'}`}>
            <Users size={18} /> {language === 'en' ? 'Community' : 'சமூகம்'}
          </button>
        </nav>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-pink-100 px-3 py-1 rounded-full border border-pink-200">
            <Sparkles size={16} className="text-pink-600" />
            <span className="text-sm font-bold text-pink-700">{points} {language === 'en' ? 'Points' : 'புள்ளிகள்'}</span>
          </div>
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value as 'en' | 'ta')}
            className="bg-white border border-pink-200 rounded-lg px-2 py-1 text-sm font-medium text-pink-600 outline-none"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ்</option>
          </select>
          <button 
            onClick={() => setIsAiOpen(!isAiOpen)}
            className="w-10 h-10 rounded-full pink-gradient text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform relative"
            title={language === 'en' ? 'Voice Assistant' : 'குரல் உதவியாளர்'}
          >
            {isSpeaking ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-white/30 animate-ping" />
              </div>
            ) : isListening ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-red-400/30 animate-pulse" />
              </div>
            ) : null}
            <Mic size={20} />
          </button>
          {isLoggedIn && (
            <button 
              onClick={() => {
                setIsLoggedIn(false);
                setUserId(null);
                setUserData({ name: '', age: '', education: '', yearGap: '', interests: '', skills: '' });
                setIsUserSaved(false);
                setActiveSection('login');
              }}
              className="text-slate-600 hover:text-pink-600 transition-colors"
              title={language === 'en' ? 'Logout' : 'வெளியேறு'}
            >
              <LogOut size={20} />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {activeSection === 'login' && (
            <motion.div 
              key="login"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-md mx-auto mt-12"
            >
              <div className="glass rounded-3xl p-8 shadow-2xl">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 pink-gradient rounded-2xl flex items-center justify-center text-white mx-auto mb-4">
                    {authMode === 'login' ? <LogIn size={32} /> : <UserPlus size={32} />}
                  </div>
                  <h2 className="text-3xl font-bold text-slate-900 font-serif">
                    {authMode === 'login' ? (language === 'en' ? 'Welcome Back' : 'மீண்டும் வருக') : (language === 'en' ? 'Join Us' : 'எங்களுடன் இணையுங்கள்')}
                  </h2>
                  <p className="text-slate-500 mt-2">
                    {authMode === 'login' ? (language === 'en' ? 'Login to your account' : 'உங்கள் கணக்கில் உள்நுழையவும்') : (language === 'en' ? 'Create a new account' : 'புதிய கணக்கை உருவாக்கவும்')}
                  </p>
                </div>

                <form onSubmit={handleAuth} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Username' : 'பயனர் பெயர்'}</label>
                    <input 
                      required
                      type="text" 
                      value={authData.username}
                      onChange={e => setAuthData({...authData, username: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="username"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Password' : 'கடவுச்சொல்'}</label>
                    <input 
                      required
                      type="password" 
                      value={authData.password}
                      onChange={e => setAuthData({...authData, password: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="••••••••"
                    />
                  </div>

                  {authError && <p className="text-red-500 text-sm text-center font-medium">{authError}</p>}

                  <button type="submit" className="w-full pink-gradient text-white py-4 rounded-2xl font-bold text-lg shadow-xl hover:scale-105 transition-transform">
                    {authMode === 'login' ? (language === 'en' ? 'Login' : 'உள்நுழை') : (language === 'en' ? 'Sign Up' : 'பதிவு செய்')}
                  </button>
                </form>

                <div className="mt-8 text-center">
                  <button 
                    onClick={() => {
                      setAuthMode(authMode === 'login' ? 'signup' : 'login');
                      setAuthError('');
                    }}
                    className="text-pink-600 font-bold hover:underline"
                  >
                    {authMode === 'login' ? (language === 'en' ? "Don't have an account? Sign Up" : "கணக்கு இல்லையா? பதிவு செய்") : (language === 'en' ? "Already have an account? Login" : "ஏற்கனவே கணக்கு உள்ளதா? உள்நுழை")}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto"
            >
              <div className="text-center mb-12">
                <h2 className="text-5xl font-bold text-slate-900 mb-4 font-serif">
                  {language === 'en' ? 'Your Career Rebirth Starts Here' : 'உங்கள் தொழில் மறுபிறப்பு இங்கே தொடங்குகிறது'}
                </h2>
                <p className="text-xl text-slate-600 max-w-2xl mx-auto">
                  {language === 'en' 
                    ? 'Empowering women to bridge the gap and return to the workforce with confidence and clarity.' 
                    : 'பெண்கள் இடைவெளியைக் குறைத்து நம்பிக்கையுடனும் தெளிவுடனும் மீண்டும் பணியிடத்திற்குத் திரும்ப அதிகாரம் அளித்தல்.'}
                </p>
              </div>

              <div className="glass rounded-3xl p-8 shadow-2xl">
                <h3 className="text-2xl font-bold text-pink-600 mb-6 flex items-center gap-2">
                  <Sparkles /> {language === 'en' ? 'Tell us about yourself' : 'உங்களைப் பற்றி எங்களிடம் கூறுங்கள்'}
                </h3>
                <form onSubmit={handleUserSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Full Name' : 'முழு பெயர்'}</label>
                    <input 
                      required
                      type="text" 
                      value={userData.name}
                      onChange={e => setUserData({...userData, name: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Age' : 'வயது'}</label>
                    <input 
                      required
                      type="number" 
                      value={userData.age}
                      onChange={e => setUserData({...userData, age: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="28"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Educational Status' : 'கல்வி நிலை'}</label>
                    <input 
                      required
                      type="text" 
                      value={userData.education}
                      onChange={e => setUserData({...userData, education: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="B.Tech Computer Science"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Career Gap (Years)' : 'தொழில் இடைவெளி (ஆண்டுகள்)'}</label>
                    <input 
                      required
                      type="number" 
                      value={userData.yearGap}
                      onChange={e => setUserData({...userData, yearGap: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="3"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Career Interests' : 'தொழில் ஆர்வங்கள்'}</label>
                    <textarea 
                      required
                      value={userData.interests}
                      onChange={e => setUserData({...userData, interests: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors h-24"
                      placeholder="Digital Marketing, Content Writing..."
                    ></textarea>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-semibold text-slate-700">{language === 'en' ? 'Existing Skills' : 'தற்போதுள்ள திறன்கள்'}</label>
                    <input 
                      required
                      type="text" 
                      value={userData.skills}
                      onChange={e => setUserData({...userData, skills: e.target.value})}
                      className="w-full bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 outline-none focus:border-pink-400 transition-colors"
                      placeholder="Python, Communication, Design..."
                    />
                  </div>
                  <div className="md:col-span-2 flex justify-center mt-4">
                    <button type="submit" className="pink-gradient text-white px-12 py-4 rounded-2xl font-bold text-lg shadow-xl hover:scale-105 transition-transform flex items-center gap-2">
                      {language === 'en' ? 'Start My Journey' : 'எனது பயணத்தைத் தொடங்குங்கள்'} <ChevronRight />
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {activeSection === 'pathfinder' && (
            <motion.div 
              key="pathfinder"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto"
            >
              {!roadmap ? (
                <div className="glass rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[600px]">
                  <div className="pink-gradient p-6 text-white flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <MapPin />
                      <h3 className="text-xl font-bold">{language === 'en' ? 'Personalized Career Pathfinder' : 'தனிப்பயனாக்கப்பட்ட தொழில் பாதை'}</h3>
                    </div>
                    <button 
                      onClick={generateRoadmapFromChat}
                      disabled={isGenerating || pathfinderMessages.length < 3}
                      className={`px-6 py-2 rounded-xl font-bold text-sm shadow-lg transition-all ${isGenerating || pathfinderMessages.length < 3 ? 'bg-white/20 text-white/50 cursor-not-allowed' : 'bg-white text-pink-600 hover:scale-105'}`}
                    >
                      {isGenerating ? (language === 'en' ? 'Generating...' : 'உருவாக்குகிறது...') : (language === 'en' ? 'Create Roadmap' : 'பாதையை உருவாக்கு')}
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-white/50">
                    {pathfinderMessages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === 'ai' ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${msg.role === 'ai' ? 'bg-white border border-pink-100 text-slate-800 rounded-tl-none' : 'pink-gradient text-white rounded-tr-none'}`}>
                          <p className="text-xs font-bold mb-1 opacity-70 uppercase tracking-wider">{msg.role === 'ai' ? 'Pathfinder AI' : userData.name || 'You'}</p>
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    ))}
                    {isGenerating && (
                      <div className="flex justify-start">
                        <div className="bg-white border border-pink-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                          <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                          <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-white border-t border-pink-100 flex gap-2">
                    <input 
                      type="text" 
                      value={pathfinderInput}
                      onChange={e => setPathfinderInput(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && handlePathfinderSubmit()}
                      placeholder={language === 'en' ? 'Tell me about your interests, skills, or constraints...' : 'உங்கள் ஆர்வங்கள், திறன்கள் அல்லது கட்டுப்பாடுகள் பற்றி என்னிடம் கூறுங்கள்...'}
                      className="flex-1 bg-pink-50 border border-pink-100 rounded-xl px-4 py-2 outline-none focus:border-pink-400"
                    />
                    <button 
                      onClick={togglePathfinderListening}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${isPathfinderListening ? 'bg-red-500 text-white animate-pulse' : 'bg-pink-100 text-pink-600'}`}
                    >
                      {isPathfinderListening ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    <button 
                      onClick={() => handlePathfinderSubmit()}
                      className="w-12 h-12 pink-gradient text-white rounded-xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="glass rounded-3xl p-8 shadow-xl">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h3 className="text-3xl font-bold text-slate-900 font-serif">{roadmap.domain}</h3>
                        <p className="text-pink-600 font-medium">{language === 'en' ? 'Suggested Career Path' : 'பரிந்துரைக்கப்பட்ட தொழில் பாதை'}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-4xl font-black text-pink-600">{roadmap.eligibility_percentage}%</div>
                        <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">{language === 'en' ? 'Eligibility Score' : 'தகுதி மதிப்பெண்'}</p>
                      </div>
                    </div>
                    
                    <div className="bg-pink-50 rounded-2xl p-6 mb-8 border border-pink-100">
                      <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2"><Sparkles size={18} /> {language === 'en' ? 'AI Analysis' : 'AI பகுப்பாய்வு'}</h4>
                      <p className="text-slate-600 italic">"{roadmap.eligibility_explanation}"</p>
                    </div>

                    <div className="space-y-6">
                      <h4 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="text-pink-600" /> {language === 'en' ? 'Your Roadmap' : 'உங்கள் பாதை'}
                      </h4>
                      <div className="relative pl-8 space-y-8 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-pink-200">
                        {roadmap.roadmap.map((step, i) => (
                          <div key={i} className="relative">
                            <div className="absolute -left-8 top-1 w-6 h-6 rounded-full pink-gradient text-white flex items-center justify-center text-xs font-bold">
                              {i + 1}
                            </div>
                            <h5 className="font-bold text-slate-800">{step.step}</h5>
                            <p className="text-slate-600 text-sm">{step.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-10 flex gap-4">
                      <button 
                        onClick={() => speak(roadmap.roadmap.map(s => `${s.step}: ${s.description}`).join('. '))}
                        className="flex-1 bg-slate-900 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                      >
                        <Volume2 size={20} /> {language === 'en' ? 'Listen to Roadmap' : 'பாதையைக் கேளுங்கள்'}
                      </button>
                      <button 
                        onClick={() => setActiveSection('legal')}
                        className="flex-1 pink-gradient text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:scale-105 transition-transform"
                      >
                        <Scale size={20} /> {language === 'en' ? 'Check Legal Rights' : 'சட்ட உரிமைகளைச் சரிபார்க்கவும்'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeSection === 'resources' && (
            <motion.div 
              key="resources"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              {[
                { title: 'Digital Marketing Masterclass', provider: 'Google', type: 'Free', link: 'https://grow.google' },
                { title: 'Data Analytics Professional', provider: 'Coursera', type: 'Paid', link: 'https://coursera.org' },
                { title: 'Web Development Bootcamp', provider: 'Udemy', type: 'Paid', link: 'https://udemy.com' },
                { title: 'Soft Skills for Leadership', provider: 'LinkedIn Learning', type: 'Free', link: 'https://linkedin.com/learning' },
                { title: 'Entrepreneurship for Women', provider: 'MSME India', type: 'Govt', link: 'https://msme.gov.in' },
                { title: 'AI & Machine Learning', provider: 'IBM', type: 'Free', link: 'https://ibm.com/training' }
              ].map((course, i) => (
                <div key={i} className="glass rounded-2xl p-6 hover:shadow-2xl transition-all group">
                  <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center text-pink-600 mb-4 group-hover:pink-gradient group-hover:text-white transition-colors">
                    <BookOpen size={24} />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900 mb-1">{course.title}</h4>
                  <p className="text-slate-500 text-sm mb-4">{course.provider} • <span className="text-pink-600 font-semibold">{course.type}</span></p>
                  <a href={course.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-pink-600 font-bold hover:gap-3 transition-all">
                    {language === 'en' ? 'View Course' : 'படிப்பைக் காண்க'} <ChevronRight size={16} />
                  </a>
                </div>
              ))}
            </motion.div>
          )}

          {activeSection === 'legal' && (
            <motion.div 
              key="legal"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto"
            >
              <div className="glass rounded-3xl p-8 shadow-xl mb-8">
                <h3 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2 font-serif">
                  <Scale className="text-pink-600" /> {language === 'en' ? 'Legal Rights & Government Schemes' : 'சட்ட உரிமைகள் மற்றும் அரசு திட்டங்கள்'}
                </h3>
                
                <form onSubmit={handleLegalSearch} className="mb-8 flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-pink-400" size={20} />
                    <input 
                      type="text" 
                      value={legalSearchQuery}
                      onChange={e => setLegalSearchQuery(e.target.value)}
                      placeholder={language === 'en' ? 'Search laws by domain (e.g. IT, Healthcare, Education)...' : 'துறை வாரியாக சட்டங்களைத் தேடுங்கள் (எ.கா. தகவல் தொழில்நுட்பம், மருத்துவம்)...'}
                      className="w-full bg-pink-50 border border-pink-100 rounded-2xl pl-12 pr-4 py-3 outline-none focus:border-pink-400 transition-colors"
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={isLegalSearching}
                    className="pink-gradient text-white px-8 py-3 rounded-2xl font-bold shadow-lg hover:scale-105 transition-transform disabled:opacity-50"
                  >
                    {isLegalSearching ? (language === 'en' ? 'Searching...' : 'தேடுகிறது...') : (language === 'en' ? 'Search' : 'தேடு')}
                  </button>
                </form>

                {(searchResults || roadmap) ? (
                  <div className="space-y-8">
                    <div className="p-4 bg-pink-50 rounded-xl border border-pink-100">
                      <p className="text-sm font-bold text-pink-600 uppercase mb-1">{language === 'en' ? 'Current Domain' : 'தற்போதைய துறை'}</p>
                      <p className="text-xl font-bold text-slate-800">{searchResults ? legalSearchQuery : roadmap?.domain}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-4">
                        <h4 className="font-bold text-slate-900 flex items-center gap-2"><Award size={18} className="text-pink-600" /> {language === 'en' ? 'Relevant Laws' : 'தொடர்புடைய சட்டங்கள்'}</h4>
                        <ul className="space-y-2">
                          {(searchResults?.laws || roadmap?.legal_context?.laws)?.map((law, i) => (
                            <li key={i} className="bg-white p-3 rounded-lg border border-slate-100 text-sm text-slate-600 flex items-start gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-pink-400 mt-1.5 shrink-0"></div>
                              {law}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-4">
                        <h4 className="font-bold text-slate-900 flex items-center gap-2"><Scale size={18} className="text-pink-600" /> {language === 'en' ? 'Legislative Acts' : 'சட்டமன்ற நடவடிக்கைகள்'}</h4>
                        <ul className="space-y-2">
                          {(searchResults?.acts || roadmap?.legal_context?.acts)?.map((act, i) => (
                            <li key={i} className="bg-white p-3 rounded-lg border border-slate-100 text-sm text-slate-600 flex items-start gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-pink-400 mt-1.5 shrink-0"></div>
                              {act}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-4">
                        <h4 className="font-bold text-slate-900 flex items-center gap-2"><Sparkles size={18} className="text-pink-600" /> {language === 'en' ? 'Government Schemes' : 'அரசு திட்டங்கள்'}</h4>
                        <ul className="space-y-2">
                          {(searchResults?.schemes || roadmap?.legal_context?.schemes)?.map((scheme, i) => (
                            <li key={i} className="bg-white p-3 rounded-lg border border-slate-100 text-sm text-slate-600 flex items-start gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-pink-400 mt-1.5 shrink-0"></div>
                              {scheme}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-slate-500 italic">{language === 'en' ? 'Search for a domain or complete the Pathfinder section to see laws.' : 'சட்டங்களைக் காண ஒரு துறையைத் தேடுங்கள் அல்லது பாதை கண்டறிதல் பகுதியை முடிக்கவும்.'}</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeSection === 'community' && (
            <motion.div 
              key="community"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto h-[600px] flex flex-col glass rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="pink-gradient p-6 text-white flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold">{language === 'en' ? 'Sisterhood Community' : 'சகோதரத்துவ சமூகம்'}</h3>
                  <p className="text-pink-100 text-sm">{language === 'en' ? 'Connect with mentors and peers' : 'ஆசிரியர்கள் மற்றும் சகாக்களுடன் இணையுங்கள்'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      if (points >= 200) {
                        addPoints(-200);
                        const msg = language === 'en' 
                          ? "Mentoring session unlocked! A mentor will contact you shortly." 
                          : "ஆலோசனை அமர்வு திறக்கப்பட்டது! ஒரு வழிகாட்டி விரைவில் உங்களைத் தொடர்புகொள்வார்.";
                        speak(msg);
                      } else {
                        const msg = language === 'en' 
                          ? "You need 200 points for a live mentoring session." 
                          : "நேரடி ஆலோசனை அமர்வுக்கு உங்களுக்கு 200 புள்ளிகள் தேவை.";
                        speak(msg);
                      }
                    }}
                    className="bg-white text-pink-600 px-3 py-1 rounded-lg text-xs font-bold shadow-sm hover:bg-pink-50 transition-colors"
                  >
                    {language === 'en' ? 'Redeem Mentoring (200 pts)' : 'ஆலோசனையைப் பெறுங்கள் (200 பு)'}
                  </button>
                  <Users size={24} />
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-white/50">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex flex-col ${msg.type === 'mentor' ? 'items-start' : 'items-end'}`}>
                    <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${msg.type === 'mentor' ? 'bg-slate-900 text-white rounded-tl-none' : 'bg-pink-100 text-slate-800 rounded-tr-none'}`}>
                      <p className="text-xs font-bold mb-1 opacity-70 uppercase tracking-wider">{msg.user_name} {msg.type === 'mentor' && '• Mentor'}</p>
                      <p>{msg.message}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-white border-t border-pink-100 flex gap-2">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                  placeholder={language === 'en' ? 'Type your message...' : 'உங்கள் செய்தியைத் தட்டச்சு செய்க...'}
                  className="flex-1 bg-pink-50 border border-pink-100 rounded-xl px-4 py-2 outline-none focus:border-pink-400"
                />
                <button 
                  onClick={handleSendMessage}
                  className="w-12 h-12 pink-gradient text-white rounded-xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                >
                  <Send size={20} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Voice Assistant Drawer */}
      <AnimatePresence>
        {isAiOpen && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed right-0 top-0 bottom-0 w-full md:w-96 glass z-[60] shadow-2xl flex flex-col border-l border-pink-200"
          >
            <div className="pink-gradient p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Mic className={isListening ? 'animate-pulse' : ''} />
                <h3 className="font-bold text-lg">{language === 'en' ? 'Voice Assistant' : 'குரல் உதவியாளர்'}</h3>
              </div>
              <button onClick={() => setIsAiOpen(false)} className="hover:bg-white/20 p-1 rounded-lg">
                <ChevronRight className="rotate-180" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center space-y-8">
              <div className="relative w-48 h-48 flex items-center justify-center">
                {/* Visual Wave Animation */}
                {(isListening || isSpeaking) && (
                  <>
                    <motion.div 
                      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0.2, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute inset-0 rounded-full bg-pink-200"
                    />
                    <motion.div 
                      animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.1, 0.3] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
                      className="absolute inset-0 rounded-full bg-pink-300"
                    />
                  </>
                )}
                <div className={`w-32 h-32 rounded-full pink-gradient flex items-center justify-center text-white shadow-2xl z-10 transition-all ${isListening ? 'scale-110' : ''}`}>
                  {isSpeaking ? <Volume2 size={48} className="animate-bounce" /> : <Mic size={48} />}
                </div>
              </div>

              <div className="text-center px-6">
                <h4 className="text-xl font-bold text-slate-900 mb-2">
                  {isListening ? (language === 'en' ? 'Listening...' : 'கேட்கிறது...') : 
                   isSpeaking ? (language === 'en' ? 'Speaking...' : 'பேசுகிறது...') :
                   (language === 'en' ? 'How can I help you?' : 'நான் உங்களுக்கு எப்படி உதவ முடியும்?')}
                </h4>
                <p className="text-slate-500 text-sm">
                  {aiMessages.length > 0 ? aiMessages[aiMessages.length - 1].text : 
                   (language === 'en' ? 'Ask me about your career, laws, or points!' : 'உங்கள் தொழில், சட்டங்கள் அல்லது புள்ளிகள் பற்றி என்னிடம் கேளுங்கள்!')}
                </p>
              </div>

              {aiMessages.length > 0 && (
                <div className="w-full px-4">
                  <div className="bg-pink-50 rounded-2xl p-4 border border-pink-100 max-h-32 overflow-y-auto">
                    <p className="text-xs font-bold text-pink-600 uppercase mb-2">{language === 'en' ? 'Recent Conversation' : 'சமீபத்திய உரையாடல்'}</p>
                    {aiMessages.slice(-3).map((msg, i) => (
                      <p key={i} className={`text-xs mb-1 ${msg.role === 'ai' ? 'text-slate-800 font-medium' : 'text-slate-500'}`}>
                        <span className="font-bold">{msg.role === 'ai' ? 'AI: ' : 'You: '}</span>{msg.text}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t border-pink-100 space-y-4">
              <div className="flex flex-col gap-4">
                <button 
                  onClick={toggleListening}
                  className={`w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all shadow-xl ${isListening ? 'bg-red-500 text-white animate-pulse' : 'pink-gradient text-white hover:scale-105'}`}
                >
                  {isListening ? <MicOff size={24} /> : <Mic size={24} />}
                  {isListening ? (language === 'en' ? 'Stop Listening' : 'கேட்பதை நிறுத்து') : (language === 'en' ? 'Start Talking' : 'பேசத் தொடங்கு')}
                </button>
                
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={aiInput}
                    onChange={e => setAiInput(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleAiSubmit()}
                    placeholder={language === 'en' ? 'Or type your question...' : 'அல்லது உங்கள் கேள்வியைத் தட்டச்சு செய்க...'}
                    className="flex-1 bg-pink-50 border border-pink-100 rounded-xl px-4 py-3 text-sm outline-none focus:border-pink-400"
                  />
                  <button 
                    onClick={() => handleAiSubmit()}
                    className="w-12 h-12 pink-gradient text-white rounded-xl flex items-center justify-center shadow-md shrink-0"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-400">
                {language === 'en' ? 'Voice Assistant supports English & Tamil' : 'குரல் உதவியாளர் ஆங்கிலம் மற்றும் தமிழை ஆதரிக்கிறது'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12 px-6">
        <div className="container mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <h4 className="text-xl font-bold font-serif italic text-pink-400">REPATH HER</h4>
            <p className="text-slate-400 text-sm">
              {language === 'en' 
                ? 'Building bridges for women to return to their professional dreams.' 
                : 'பெண்கள் தங்கள் தொழில்முறை கனவுகளுக்குத் திரும்புவதற்கான பாலங்களை உருவாக்குதல்.'}
            </p>
          </div>
          <div>
            <h5 className="font-bold mb-4">{language === 'en' ? 'Quick Links' : 'விரைவான இணைப்புகள்'}</h5>
            <ul className="space-y-2 text-slate-400 text-sm">
              <li><button onClick={() => setActiveSection('home')}>{language === 'en' ? 'Home' : 'முகப்பு'}</button></li>
              <li><button onClick={() => setActiveSection('pathfinder')}>{language === 'en' ? 'Pathfinder' : 'பாதை கண்டறிதல்'}</button></li>
              <li><button onClick={() => setActiveSection('legal')}>{language === 'en' ? 'Legal Rights' : 'சட்ட உரிமைகள்'}</button></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold mb-4">{language === 'en' ? 'Support' : 'ஆதரவு'}</h5>
            <ul className="space-y-2 text-slate-400 text-sm">
              <li>{language === 'en' ? 'Help Center' : 'உதவி மையம்'}</li>
              <li>{language === 'en' ? 'Contact Us' : 'எங்களைத் தொடர்பு கொள்ளுங்கள்'}</li>
              <li>{language === 'en' ? 'Privacy Policy' : 'தனியுரிமைக் கொள்கை'}</li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold mb-4">{language === 'en' ? 'Newsletter' : 'செய்திமடல்'}</h5>
            <div className="flex gap-2">
              <input type="email" placeholder="Email" className="bg-slate-800 border-none rounded-lg px-3 py-2 text-sm w-full" />
              <button className="bg-pink-600 px-4 py-2 rounded-lg text-sm font-bold">Join</button>
            </div>
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-slate-800 text-center text-slate-500 text-xs">
          © 2026 REPATH HER. {language === 'en' ? 'All rights reserved.' : 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.'}
        </div>
      </footer>
    </div>
  );
}
