import React, { useState, useEffect, useCallback, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, signOut } from 'firebase/auth';
import { 
  getFirestore, collection, addDoc, onSnapshot, serverTimestamp, doc, updateDoc, deleteDoc, query, orderBy, limit, getDocs, setDoc 
} from 'firebase/firestore';
import { 
  Layout, PenTool, Calendar, Settings, Sparkles, Image as ImageIcon, 
  Download, Copy, CheckCircle, Zap, Database, Briefcase, Plus, Loader2, Save, Wand2, 
  MessageSquare, Heart, ArrowRight, Monitor, Link as LinkIcon, Building2, Rocket, 
  Clock, LogOut, Globe, MapPin, Search, BrainCircuit, Send, FileText, 
  Upload, Trash2, Activity, X, AlertCircle, RefreshCw, Layers, Grid, 
  MoreHorizontal, ChevronRight, Palette, Share2, Power, Terminal, Play, Check, Users
} from 'lucide-react';

// --- 1. CONFIGURATION ---
const readEnv = (key, fallback = "") => {
  try {
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env[key]) return import.meta.env[key];
  } catch {}
  if (typeof process !== "undefined" && process.env && process.env[key]) return process.env[key];
  if (typeof window !== "undefined" && window[key]) return window[key];
  return fallback;
};

const safeJsonParse = (value, fallback) => {
  try { return JSON.parse(value); } catch { return fallback; }
};

const fallbackFirebaseConfig = {
  apiKey: "AIzaSyCH9uA55ESLhktVjkIeT6VqtTV_8-_RC4Q",
  authDomain: "workstudio-supermega.firebaseapp.com",
  projectId: "workstudio-supermega",
  storageBucket: "workstudio-supermega.firebasestorage.app",
  messagingSenderId: "560294565694",
  appId: "1:560294565694:web:af012b41cbd08514dcbe6f",
  measurementId: "G-HB8Z74JZGT"
};

const firebaseConfig = typeof __firebase_config !== "undefined"
  ? safeJsonParse(__firebase_config, fallbackFirebaseConfig)
  : {
      apiKey: readEnv("VITE_FIREBASE_API_KEY", readEnv("REACT_APP_FIREBASE_API_KEY", fallbackFirebaseConfig.apiKey)),
      authDomain: readEnv("VITE_FIREBASE_AUTH_DOMAIN", readEnv("REACT_APP_FIREBASE_AUTH_DOMAIN", fallbackFirebaseConfig.authDomain)),
      projectId: readEnv("VITE_FIREBASE_PROJECT_ID", readEnv("REACT_APP_FIREBASE_PROJECT_ID", fallbackFirebaseConfig.projectId)),
      storageBucket: readEnv("VITE_FIREBASE_STORAGE_BUCKET", readEnv("REACT_APP_FIREBASE_STORAGE_BUCKET", fallbackFirebaseConfig.storageBucket)),
      messagingSenderId: readEnv("VITE_FIREBASE_MESSAGING_SENDER_ID", readEnv("REACT_APP_FIREBASE_MESSAGING_SENDER_ID", fallbackFirebaseConfig.messagingSenderId)),
      appId: readEnv("VITE_FIREBASE_APP_ID", readEnv("REACT_APP_FIREBASE_APP_ID", fallbackFirebaseConfig.appId)),
      measurementId: readEnv("VITE_FIREBASE_MEASUREMENT_ID", readEnv("REACT_APP_FIREBASE_MEASUREMENT_ID", fallbackFirebaseConfig.measurementId))
    };

const apiKey = readEnv("VITE_GEMINI_API_KEY", readEnv("REACT_APP_GEMINI_API_KEY", ""));
const useFunctions = readEnv("VITE_USE_FUNCTIONS", readEnv("REACT_APP_USE_FUNCTIONS", "false")).toLowerCase() === "true";

// Initialize Services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'workstudio-production-v1'; 

// --- 2. AI INTELLIGENCE CORE ---
const AIKernel = {
  async execute(task, context, language, visualContext = null) {
    if (!useFunctions && !apiKey) throw new Error("Missing API key");
    const langInstruction = language === 'Burmese' 
      ? "CRITICAL: OUTPUT IN BURMESE (MYANMAR UNICODE). Use natural, appetizing, and engaging marketing language." 
      : `Output in ${language}.`;

    const systemPrompt = `
      SYSTEM: Workspace OS Core.
      MODE: Commercial Content Generation.
      ${langInstruction}
      
      CONTEXTUAL DATA (The Brain):
      ${context.slice(0, 15000)}
      
      VISUAL CONTEXT (Current Image):
      ${visualContext || "No image provided."}
      
      TASK: ${task}
      
      OUTPUT FORMAT: JSON only.
      SCHEMA: { "headline": "string", "body": "string", "hashtags": "string", "image_prompt": "string (english)", "strategy_note": "string (english)" }
    `;

    try {
      const payload = {
        contents: [{ parts: [{ text: "Execute." }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: { responseMimeType: "application/json" }
      };

      const res = await fetch(
        useFunctions ? '/api/generate' : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      );

      const data = await res.json();
      const text = useFunctions ? data?.text : data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Empty response");
      return JSON.parse(text);
    } catch (e) { throw new Error(e.message || "AI Busy"); }
  },

  async analyzeImage(base64) {
    if (!useFunctions && !apiKey) return "API key missing.";
    const base64Data = base64.split(',')[1];
    try {
      const payload = {
        contents: [{ role: "user", parts: [
          { text: "Analyze this image for marketing. Describe subject, lighting, colors, and text." },
          { inlineData: { mimeType: "image/jpeg", data: base64Data } }
        ]}]
      };

      const res = await fetch(
        useFunctions ? '/api/analyze' : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      );
      const data = await res.json();
      return useFunctions ? data?.text : data.candidates[0].content.parts[0].text;
    } catch (e) { return "Visual analysis failed."; }
  },

  async generateImage(prompt) {
    if (!useFunctions && !apiKey) return null;
    try {
      const payload = { instances: [{ prompt: prompt + ", 8k resolution, professional photography" }], parameters: { sampleCount: 1, aspectRatio: "1:1" } };
      const res = await fetch(
        useFunctions ? '/api/image' : `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:predict?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      );
      const data = await res.json();
      const base64 = useFunctions ? data?.base64 : data?.predictions?.[0]?.bytesBase64Encoded;
      if (!base64) return null;
      return `data:image/png;base64,${base64}`;
    } catch (e) { return null; }
  }
};

// --- 3. UTILITIES ---
const generateCode = () => Math.random().toString(36).substring(2, 7).toUpperCase();
const formatDate = (date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date);
const convertFile = (file) => new Promise((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => resolve(null);
  reader.readAsDataURL(file);
});

// --- 4. UI COMPONENTS ---

const Notification = ({ data, onClose }) => {
  if (!data) return null;
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [data]);
  return (
    <div className={`fixed top-6 right-6 z-[9999] px-5 py-3 rounded-lg shadow-2xl backdrop-blur-md animate-in slide-in-from-right-10 flex items-center gap-3 border-l-4 ${data.type === 'error' ? 'bg-white border-red-600 text-slate-800' : 'bg-slate-900 border-emerald-500 text-white'}`}>
      {data.type === 'success' ? <CheckCircle size={18} className="text-emerald-500"/> : <AlertCircle size={18} className="text-red-500"/>}
      <span className="text-sm font-medium">{data.message}</span>
    </div>
  );
};

// --- 5. MAIN MODULES ---

// --- ADMIN DASHBOARD (AGENCY VIEW) ---
const AdminPanel = ({ user, onSelectClient, onLogout, notify }) => {
  const [clients, setClients] = useState([]);
  const [view, setView] = useState('list');
  const [formData, setFormData] = useState({ name: '', industry: '', location: 'Yangon', language: 'English', description: '' });
  const [loading, setLoading] = useState(false);
  const [loadingClients, setLoadingClients] = useState(true);

  useEffect(() => {
    // SECURITY NOTE: In a real app, use 'agency' collection with security rules. Using 'public' here for ease of initial deployment testing.
    const unsub = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'clients'), (snap) => {
      setClients(
        snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      );
      setLoadingClients(false);
    });
    return () => unsub();
  }, []);

  const createClient = async () => {
    if (!formData.name) return notify({type:'error', message:'Name Required'});
    setLoading(true);
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'clients'), {
        ...formData,
        inviteCode: generateCode(),
        createdAt: serverTimestamp(),
        knowledgeBase: formData.description,
        assets: [],
        nodes: []
      });
      notify({type:'success', message:'Workspace Deployed'});
      setView('list'); setFormData({ name: '', industry: '', location: 'Yangon', language: 'English', description: '' });
    } catch(e) { notify({type:'error', message:'Failed to create'}); }
    finally { setLoading(false); }
  };

  const deleteClient = async (id, e) => {
    e.stopPropagation();
    if(confirm('Delete workspace?')) {
        try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'clients', id));
          notify({type:'success', message:'Deleted'});
        } catch {
          notify({type:'error', message:'Delete failed'});
        }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">
      <div className="w-64 bg-slate-900 text-white flex flex-col p-6 hidden md:flex">
         <div className="flex items-center gap-2 font-bold text-xl mb-10"><Grid className="text-emerald-400"/> WorkStudio</div>
         <div className="space-y-2 flex-1">
            <button onClick={() => setView('list')} className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 ${view === 'list' ? 'bg-white/10' : 'hover:bg-white/5'}`}><Users size={18}/> Clients</button>
            <button onClick={() => setView('create')} className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 ${view === 'create' ? 'bg-white/10' : 'hover:bg-white/5'}`}><Plus size={18}/> Deploy</button>
         </div>
         <button onClick={onLogout} className="flex items-center gap-3 text-white/50 hover:text-white"><LogOut size={18}/> Logout</button>
      </div>
      
      <div className="flex-1 p-8 overflow-y-auto">
         {view === 'list' ? (
           <div className="max-w-5xl mx-auto">
             <div className="flex justify-between items-center mb-8">
               <h1 className="text-3xl font-bold">Agency Command</h1>
               <button onClick={() => setView('create')} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-emerald-700 transition-colors"><Plus size={18}/> New Client</button>
             </div>
             <div className="grid md:grid-cols-3 gap-6">
                {loadingClients && [0,1,2].map((i) => (
                  <div key={`sk-${i}`} className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg mb-6"></div>
                    <div className="h-4 bg-slate-100 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-slate-100 rounded w-1/2 mb-6"></div>
                    <div className="h-10 bg-slate-100 rounded"></div>
                  </div>
                ))}
                {!loadingClients && clients.length === 0 && (
                  <div className="col-span-full bg-white border border-slate-200 rounded-xl p-8 text-center">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center mx-auto mb-4"><Users size={20}/></div>
                    <h3 className="font-bold text-lg mb-2">No clients yet</h3>
                    <p className="text-sm text-slate-500 mb-6">Deploy your first workspace to get started.</p>
                    <button onClick={() => setView('create')} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-emerald-700">New Client</button>
                  </div>
                )}
                {!loadingClients && clients.map(c => (
                  <div key={c.id} onClick={() => onSelectClient(c)} className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-lg transition-all cursor-pointer group hover:border-emerald-500 relative">
                     <button onClick={(e) => deleteClient(c.id, e)} className="absolute top-4 right-4 text-slate-300 hover:text-red-500"><Trash2 size={16}/></button>
                     <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-xl font-bold text-slate-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">{c.name[0]}</div>
                     </div>
                     <h3 className="font-bold text-lg truncate mb-1">{c.name}</h3>
                     <p className="text-sm text-slate-500 mb-6">{c.industry || 'Business'} - {c.location}</p>
                     <div className="bg-slate-50 border border-slate-100 p-3 rounded-lg flex justify-between items-center">
                        <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold">Access Code</p>
                            <code className="font-mono font-bold text-slate-700">{c.inviteCode}</code>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(c.inviteCode); notify({type:'success',message:'Copied'}); }} className="text-slate-400 hover:text-emerald-600"><Copy size={16}/></button>
                     </div>
                  </div>
                ))}
             </div>
           </div>
         ) : (
           <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-2xl font-bold mb-6">Deploy New Workspace</h2>
              <div className="space-y-4">
                 <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-2">Business Name</label><input className="w-full p-3 border rounded-lg" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}/></div>
                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-2">Industry</label><input className="w-full p-3 border rounded-lg" value={formData.industry} onChange={e => setFormData({...formData, industry: e.target.value})}/></div>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-2">Location</label><input className="w-full p-3 border rounded-lg" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})}/></div>
                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-2">Primary Language</label><select className="w-full p-3 border rounded-lg bg-white" value={formData.language} onChange={e => setFormData({...formData, language: e.target.value})}><option>English</option><option>Burmese</option><option>Spanish</option></select></div>
                 </div>
                 <div><label className="block text-xs font-bold text-slate-500 uppercase mb-2">Initial Context</label><textarea className="w-full p-3 border rounded-lg h-32" placeholder="Paste About Us, Menu, Services..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}/></div>
                 <button onClick={createClient} disabled={loading} className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold hover:bg-slate-800 disabled:opacity-50">{loading ? 'Deploying...' : 'Initialize Workspace'}</button>
              </div>
           </div>
         )}
      </div>
    </div>
  );
};

// --- CLIENT WORKSPACE (PRODUCT VIEW) ---
const ClientWorkspace = ({ client, goBack, notify }) => {
  const [view, setView] = useState('studio');
  const [data, setData] = useState(client);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'clients', client.id), (doc) => {
      if(doc.exists()) setData({ id: doc.id, ...doc.data() });
    });
    return () => unsub();
  }, [client.id]);

  const MenuBtn = ({ id, icon: Icon, label }) => (
    <button onClick={() => setView(id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all mb-1 ${view === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}>
      <Icon size={18} /> <span className="font-medium text-sm">{label}</span>
    </button>
  );

  return (
    <div className="h-screen flex bg-white font-sans text-slate-900 overflow-hidden">
      <div className="w-64 bg-slate-50 border-r border-slate-200 flex flex-col hidden md:flex">
         <div className="p-6 mb-2">
            <div className="flex items-center gap-3 mb-1 cursor-pointer" onClick={goBack}>
               <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold">{data.name[0]}</div>
               <div className="flex-1 min-w-0"><h3 className="font-bold text-sm truncate">{data.name}</h3></div>
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-400 pl-11"><span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> Online</div>
         </div>
         <nav className="flex-1 px-3">
            <MenuBtn id="studio" icon={PenTool} label="Creator Studio" />
            <MenuBtn id="brain" icon={BrainCircuit} label="Knowledge Base" />
            <MenuBtn id="assets" icon={ImageIcon} label="Asset Library" />
            <MenuBtn id="settings" icon={Settings} label="Settings" />
         </nav>
      </div>
      
      <div className="flex-1 flex flex-col overflow-hidden">
         <div className="md:hidden h-14 border-b border-slate-200 flex items-center justify-between px-4">
            <span className="font-bold truncate">{data.name}</span>
            <button onClick={goBack}><LogOut size={20}/></button>
         </div>

         <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50/50">
            {view === 'studio' && <StudioModule client={data} notify={notify} />}
            {view === 'brain' && <BrainModule client={data} notify={notify} />}
            {view === 'assets' && <AssetsModule client={data} notify={notify} />}
            {view === 'settings' && <SettingsModule client={data} notify={notify} />}
         </main>

         <div className="md:hidden bg-white border-t border-slate-200 p-2 flex justify-around">
            <button onClick={() => setView('studio')} className={`p-2 rounded ${view==='studio'?'text-emerald-600':'text-slate-400'}`}><PenTool/></button>
            <button onClick={() => setView('brain')} className={`p-2 rounded ${view==='brain'?'text-emerald-600':'text-slate-400'}`}><BrainCircuit/></button>
            <button onClick={() => setView('assets')} className={`p-2 rounded ${view==='assets'?'text-emerald-600':'text-slate-400'}`}><ImageIcon/></button>
         </div>
      </div>
    </div>
  );
};

// --- CLIENT SUB-MODULES ---

const StudioModule = ({ client, notify }) => {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState(null); 
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [lang, setLang] = useState(client.language || "English");
  const apiReady = useFunctions || Boolean(apiKey);

  const handleImage = async (e) => {
    const file = e.target.files[0];
    if (file) {
       const b64 = await convertFile(file);
       if (b64) {
         setImage(b64);
         notify({type:'success', message:'Image Attached'});
       } else {
         notify({type:'error', message:'Image read failed'});
       }
    }
  };

  const generate = async () => {
    if (!apiReady) return notify({type:'error', message:'Missing API key'});
    if (!prompt && !image) return notify({type:'error', message:'Enter text or upload image'});
    setLoading(true);
    try {
      let visualContext = "";
      if (image) {
         visualContext = await AIKernel.analyzeImage(image);
      }
      const output = await AIKernel.execute("Create Social Post", prompt, lang, visualContext);
      
      // Auto-generate image if none provided
      if (!image && output.image_prompt) {
         output.generatedImage = await AIKernel.generateImage(output.image_prompt);
      } else {
         output.generatedImage = image; 
      }
      
      setResult(output);
      
      // Save Draft
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'posts'), {
          ...output, clientId: client.id, createdAt: serverTimestamp(), type: 'draft'
      });

    } catch (e) {
      notify({type:'error', message: e.message || 'Generation Failed'});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto h-full flex flex-col lg:flex-row gap-6">
       <div className="flex-1 flex flex-col gap-4">
          <div><h2 className="text-2xl font-bold text-slate-900">Creator Studio</h2><p className="text-slate-500">Design content with AI.</p></div>
          {!apiReady && !useFunctions && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
              Missing API key. Set `VITE_GEMINI_API_KEY` (or `REACT_APP_GEMINI_API_KEY`) to enable generation.
            </div>
          )}
          
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex-1 flex flex-col">
             <div className="flex gap-4 mb-4">
                <div className="flex-1">
                   <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Output Language</label>
                   <select className="w-full p-2 border rounded-lg text-sm" value={lang} onChange={e => setLang(e.target.value)}>
                      <option>English</option><option>Burmese</option><option>Spanish</option>
                   </select>
                </div>
                <div>
                   <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Visual Input</label>
                   <label className="flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer hover:bg-slate-50 text-sm">
                      <ImageIcon size={16}/> {image ? "Change" : "Upload"}
                      <input type="file" className="hidden" accept="image/*" onChange={handleImage}/>
                   </label>
                </div>
             </div>
             
             {image && (
               <div className="mb-4 relative w-24 h-24 rounded-lg overflow-hidden group">
                  <img src={image} className="w-full h-full object-cover"/>
                  <button onClick={() => setImage(null)} className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100"><X size={12}/></button>
               </div>
             )}

             <textarea 
               className="flex-1 w-full resize-none outline-none text-lg text-slate-700 placeholder:text-slate-300"
               placeholder="Describe your post idea... (e.g. 'Promote our new spicy noodles')"
               value={prompt} onChange={e => setPrompt(e.target.value)}
             />
             
             <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button onClick={generate} disabled={loading || !apiReady} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50">
                   {loading ? <Loader2 className="animate-spin"/> : <Sparkles size={18}/>} Generate
                </button>
             </div>
          </div>
       </div>

       {result && (
         <div className="w-full lg:w-[400px] bg-slate-100 rounded-xl flex items-center justify-center p-6 animate-in slide-in-from-right-10">
            <div className="bg-white w-full rounded-xl shadow-lg overflow-hidden border border-slate-200">
               <div className="p-3 border-b flex items-center gap-2">
                  <div className="w-8 h-8 bg-emerald-600 rounded-full text-white flex items-center justify-center font-bold text-xs">{client.name[0]}</div>
                  <span className="font-bold text-sm">{client.name}</span>
               </div>
               <div className="aspect-square bg-slate-50 relative">
                  {result.generatedImage && <img src={result.generatedImage} className="w-full h-full object-cover"/>}
               </div>
               <div className="p-4 space-y-2">
                  <h4 className="font-bold text-sm">{result.headline}</h4>
                  <p className="text-xs text-slate-600 whitespace-pre-wrap">{result.body}</p>
                  <p className="text-xs text-blue-600">{result.hashtags}</p>
               </div>
            </div>
         </div>
       )}
    </div>
  );
};

const BrainModule = ({ client, notify }) => {
  const [text, setText] = useState(client.knowledgeBase || "");
  const [uploading, setUploading] = useState(false);

  const save = async () => {
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'clients', client.id), { knowledgeBase: text });
      notify({type:'success', message:'Memory Updated'});
    } catch {
      notify({type:'error', message:'Save failed'});
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if(!file) return;
    setUploading(true);
    
    try {
      if (file.type.startsWith('image/')) {
          const b64 = await convertFile(file);
          if (!b64) throw new Error("Image read failed");
          const analysis = await AIKernel.analyzeImage(b64);
          setText(prev => prev + `\n\n[IMAGE ANALYSIS: ${file.name}]\n${analysis}`);
      } else {
          const reader = new FileReader();
          reader.onload = () => setText(prev => prev + `\n\n[FILE: ${file.name}]\n${reader.result}`);
          reader.readAsText(file);
      }
      notify({type:'success', message:'File Ingested'});
    } catch {
      notify({type:'error', message:'Upload failed'});
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-4">
       <div className="flex justify-between items-end">
          <div><h2 className="text-2xl font-bold text-slate-900">Knowledge Base</h2><p className="text-slate-500">Train your AI with business context.</p></div>
          <div className="flex gap-2">
             <label className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-lg font-bold cursor-pointer hover:bg-slate-50 flex items-center gap-2">
                 {uploading ? <Loader2 className="animate-spin" size={16}/> : <Upload size={16}/>} Upload
                 <input type="file" className="hidden" onChange={handleUpload}/>
             </label>
             <button onClick={save} className="bg-slate-900 text-white px-6 py-2 rounded-lg font-bold hover:bg-slate-800">Save Changes</button>
          </div>
       </div>
       <div className="flex-1 bg-white border border-slate-200 rounded-xl p-1 relative">
          <textarea 
            className="w-full h-full p-6 outline-none resize-none text-slate-700 font-mono text-sm leading-relaxed" 
            value={text} 
            onChange={e => setText(e.target.value)} 
            placeholder="Paste your menu, brand guidelines, or business story here..."
          />
       </div>
    </div>
  );
};

const AssetsModule = ({ client }) => (
  <div>
     <h2 className="text-2xl font-bold text-slate-900 mb-6">Asset Library</h2>
     <div className="grid grid-cols-4 gap-4">
        {client.assets?.map((a, i) => (
           <div key={i} className="aspect-square bg-slate-100 rounded-lg overflow-hidden border border-slate-200 relative group">
              <img src={a.url} className="w-full h-full object-cover"/>
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                 <button className="text-white p-2 bg-white/20 backdrop-blur rounded-full"><Download/></button>
              </div>
           </div>
        ))}
        <div className="aspect-square border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center text-slate-400">
           <span className="text-xs">Generated images appear here</span>
        </div>
     </div>
  </div>
);

const SettingsModule = ({ client, notify }) => {
  const [data, setData] = useState(client);
  const save = async () => {
     try {
       await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'clients', client.id), data);
       notify({type:'success', message:'Saved'});
     } catch {
       notify({type:'error', message:'Save failed'});
     }
  };
  return (
    <div className="max-w-2xl mx-auto py-10">
       <h2 className="text-2xl font-bold text-slate-900 mb-6">Settings</h2>
       <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <div><label className="text-xs font-bold text-slate-500 uppercase">Brand Name</label><input className="w-full p-2 border rounded-lg mt-1" value={data.name} onChange={e => setData({...data, name: e.target.value})}/></div>
          <div className="grid grid-cols-2 gap-4">
             <div><label className="text-xs font-bold text-slate-500 uppercase">Industry</label><input className="w-full p-2 border rounded-lg mt-1" value={data.industry} onChange={e => setData({...data, industry: e.target.value})}/></div>
             <div><label className="text-xs font-bold text-slate-500 uppercase">Location</label><input className="w-full p-2 border rounded-lg mt-1" value={data.location} onChange={e => setData({...data, location: e.target.value})}/></div>
          </div>
          <div><label className="text-xs font-bold text-slate-500 uppercase">System Language</label><select className="w-full p-2 border rounded-lg mt-1 bg-white" value={data.language} onChange={e => setData({...data, language: e.target.value})}><option>English</option><option>Burmese</option></select></div>
          <button onClick={save} className="bg-slate-900 text-white px-6 py-2 rounded-lg font-bold w-full">Save Changes</button>
       </div>
    </div>
  );
};

// --- AUTH GATE ---
const AuthGate = () => {
  const [code, setCode] = useState("");
  const [view, setView] = useState("landing"); // landing, agency, client

  const login = async (role) => {
    // Basic anonymous auth to access Firestore
    await signInAnonymously(auth);

    if (role === 'client') {
       // Check Invite Code
       const snap = await getDocs(collection(db, 'artifacts', appId, 'public', 'data', 'clients'));
       const c = snap.docs.map(d => ({id:d.id, ...d.data()})).find(k => k.inviteCode === code.trim().toUpperCase());
       if(c) { localStorage.setItem('ws_client', c.id); window.location.reload(); }
       else alert('Invalid Code');
    }
  };

  if (view === 'landing') return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
       <div className="w-20 h-20 bg-emerald-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-emerald-600/20 mb-8"><Grid size={40}/></div>
       <h1 className="text-4xl font-bold text-slate-900 mb-4">Workspace OS</h1>
       <p className="text-slate-500 text-lg mb-10 max-w-md mx-auto">Enterprise Content Operating System.</p>
       <div className="flex gap-4 w-full max-w-md">
          <button onClick={() => setView('agency')} className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50">Agency Admin</button>
          <button onClick={() => setView('client')} className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800">Client Portal</button>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
       <div className="w-full max-w-md bg-white p-10 rounded-2xl shadow-xl border border-slate-200 relative">
          <button onClick={() => setView('landing')} className="absolute top-6 left-6 text-slate-400 hover:text-slate-600"><ArrowRight className="rotate-180"/></button>
          <div className="text-center mb-8 mt-4">
             <h2 className="text-2xl font-bold text-slate-900">{view === 'agency' ? 'Agency Access' : 'Client Access'}</h2>
             <p className="text-slate-500">Secure Environment</p>
          </div>
          <div className="space-y-4">
             {view === 'agency' ? (
                <button onClick={() => login('admin')} className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors">Enter Dashboard</button>
             ) : (
                <>
                    <input value={code} onChange={e => setCode(e.target.value)} className="w-full p-3 text-center border border-slate-200 rounded-xl mb-3 outline-none focus:border-slate-900 tracking-widest font-mono uppercase" placeholder="ACCESS CODE"/>
                    <button onClick={() => login('client')} className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors">Enter Workspace</button>
                </>
             )}
          </div>
       </div>
    </div>
  );
};

// --- APP ROOT ---
const App = () => {
  const [user, setUser] = useState(null);
  const [client, setClient] = useState(null);
  const [notif, setNotif] = useState(null);

  const notify = (d) => { setNotif(d); };

  useEffect(() => {
    // Auto-auth to allow Firestore access
    signInAnonymously(auth);
    let unsubClient = null;
    const unsubAuth = onAuthStateChanged(auth, u => {
      setUser(u);
      if (unsubClient) { unsubClient(); unsubClient = null; }
      const cid = localStorage.getItem('ws_client');
      if (cid && u) {
        unsubClient = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'clients', cid), s => {
          if (s.exists()) setClient({id: s.id, ...s.data()});
          else { localStorage.removeItem('ws_client'); setClient(null); }
        });
      }
    });
    return () => { if (unsubClient) unsubClient(); unsubAuth(); };
  }, []);

  if(!user) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="animate-spin text-slate-400"/></div>;
  
  if(client) return <><ClientWorkspace client={client} goBack={() => { localStorage.removeItem('ws_client'); setClient(null); }} notify={notify}/><Notification data={notif} onClose={() => setNotif(null)}/></>;
  
  return <><AdminPanel user={user} onSelectClient={c => { localStorage.setItem('ws_client', c.id); window.location.reload(); }} onLogout={() => signOut(auth)} notify={notify}/><Notification data={notif} onClose={() => setNotif(null)}/></>;
};

export default App;
