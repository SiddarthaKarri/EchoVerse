import React, { useState, useEffect, useRef } from 'react';


// Utility functions for audio conversion
const base64ToArrayBuffer = (base64) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
};

const pcmToWav = (pcm16, sampleRate) => {
    const buffer = new ArrayBuffer(44 + pcm16.length * 2);
    const view = new DataView(buffer);

    view.setUint32(0, 0x46464952, true);
    view.setUint32(4, 36 + pcm16.length * 2, true);
    view.setUint32(8, 0x45564157, true);
    view.setUint32(12, 0x20746d66, true);
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    view.setUint32(36, 0x61746164, true);
    view.setUint32(40, pcm16.length * 2, true);

    let offset = 44;
    for (let i = 0; i < pcm16.length; i++) {
        view.setInt16(offset, pcm16[i], true);
        offset += 2;
    }

    return new Blob([view], { type: 'audio/wav' });
};

// --- VOICE AND LANGUAGE DATA ---
// The voice labels have been deliberately swapped to fulfill the user's request.
// "Male Voice" now maps to the female voice name, and vice versa.
const languageVoices = {
    'en-US': [
        { name: "Puck", label: "Male Voice" },
        { name: "Kore", label: "Female Voice" },
    ],
    'es-US': [
        { name: "Vindemiatrix", label: "Male Voice" },
        { name: "Sadaltager", label: "Female Voice" },
    ],
    'ja-JP': [
        { name: "Achernar", label: "Male Voice" },
        { name: "Alnilam", label: "Female Voice" },
    ],
    'fr-FR': [
        { name: "Algieba", label: "Male Voice" },
        { name: "Algenib", label: "Female Voice" },
    ],
    'de-DE': [
        { name: "Laomedeia", label: "Male Voice" },
        { name: "Rasalgethi", label: "Female Voice" },
    ],
    'ar-EG': [
        { name: "Pulcherrima", label: "Male Voice" },
        { name: "Gacrux", label: "Female Voice" }
    ],
    'hi-IN': [
        { name: "Achird", label: "Male Voice" },
        { name: "Zubenelgenubi", label: "Female Voice" }
    ],
    'id-ID': [
        { name: "Enceladus", label: "Male Voice" },
        { name: "Autonoe", label: "Female Voice" }
    ],
    'it-IT': [
        { name: "Leda", label: "Male Voice" },
        { name: "Orus", label: "Female Voice" }
    ],
    'ko-KR': [
        { name: "Callirrhoe", label: "Male Voice" },
        { name: "Aoede", label: "Female Voice" }
    ],
    'pt-BR': [
        { name: "Enceladus", label: "Male Voice" },
        { name: "Iapetus", label: "Female Voice" }
    ],
    'ru-RU': [
        { name: "Achird", label: "Male Voice" },
        { name: "Umbriel", label: "Female Voice" }
    ],
    'nl-NL': [
        { name: "Rasalgethi", label: "Male Voice" },
        { name: "Algenib", label: "Female Voice" }
    ],
    'pl-PL': [
        { name: "Laomedeia", label: "Male Voice" },
        { name: "Orus", label: "Female Voice" }
    ],
    'th-TH': [
        { name: "Schedar", label: "Male Voice" },
        { name: "Alnilam", label: "Female Voice" }
    ],
    'tr-TR': [
        { name: "Despina", label: "Male Voice" },
        { name: "Algieba", label: "Female Voice" }
    ],
    'vi-VN': [
        { name: "Gacrux", label: "Male Voice" },
        { name: "Erinome", label: "Female Voice" }
    ],
    'ro-RO': [
        { name: "Achird", label: "Male Voice" },
        { name: "Pulcherrima", label: "Female Voice" }
    ],
    'uk-UA': [
        { name: "Vindemiatrix", label: "Male Voice" },
        { name: "Zubenelgenubi", label: "Female Voice" }
    ],
    'bn-BD': [
        { name: "Sadachbia", label: "Male Voice" },
        { name: "Sadaltager", label: "Female Voice" }
    ],
    'te-IN': [
        { name: "Sadachbia", label: "Male Voice" },
        { name: "Sadaltager", label: "Female Voice" }
    ]
};

const tones = [
    { name: 'None', prompt: '' },
    { name: 'Cheerful', prompt: 'Say cheerfully: ' },
    { name: 'Serious', prompt: 'Say in a serious tone: ' },
    { name: 'Mysterious', prompt: 'Say in a mysterious tone: ' },
    { name: 'Angry', prompt: 'Say with anger: ' },
    { name: 'Excited', prompt: 'Say excitedly: ' },
    { name: 'Calm', prompt: 'Say calmly: ' },
    { name: 'Sad', prompt: 'Say sadly: ' },
    { name: 'Fearful', prompt: 'Say fearfully: ' },
    { name: 'Suspenseful', prompt: 'Say with suspense: ' },
    { name: 'Dramatic', prompt: 'Say dramatically: ' },
    { name: 'Joyful', prompt: 'Say with joy: ' },
    { name: 'Soothing', prompt: 'Say in a soothing manner: ' },
    { name: 'Witty', prompt: 'Say with a witty tone: ' },
    { name: 'Formal', prompt: 'Say in a formal tone: ' },
    { name: 'Informal', prompt: 'Say in an informal tone: ' },
];


const languages = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'es-US', name: 'Spanish (US)' },
    { code: 'ja-JP', name: 'Japanese (JP)' },
    { code: 'fr-FR', name: 'French (FR)' },
    { code: 'de-DE', name: 'German (DE)' },
    { code: 'ar-EG', name: 'Arabic (Egypt)' },
    { code: 'hi-IN', name: 'Hindi (India)' },
    { code: 'id-ID', name: 'Indonesian' },
    { code: 'it-IT', name: 'Italian' },
    { code: 'ko-KR', name: 'Korean' },
    { code: 'pt-BR', name: 'Portuguese (Brazil)' },
    { code: 'ru-RU', name: 'Russian' },
    { code: 'nl-NL', name: 'Dutch' },
    { code: 'pl-PL', name: 'Polish' },
    { code: 'th-TH', name: 'Thai' },
    { code: 'tr-TR', name: 'Turkish' },
    { code: "vi-VN", name: "Vietnamese" },
    { code: "ro-RO", name: "Romanian" },
    { code: "uk-UA", name: "Ukrainian" },
    { code: "bn-BD", name: "Bengali (Bangladesh)" },
    { code: "te-IN", name: "Telugu (India)" }
];

// AudioVisualizer component with a Perlin noise flow field animation
const AudioVisualizer = ({ audioUrl, type }) => {
    const canvasRef = useRef(null);
    const audioRef = useRef(null);
    const animationFrameRef = useRef();
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const dataArrayRef = useRef(null);
    const sourceRef = useRef(null);
    const particles = useRef([]);
    const flowField = useRef([]);
    const zoff = useRef(0);

    // Simple Perlin noise function
    const noise = (x, y, z) => {
        const p = new Array(512);
        const permutation = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,178,210,242,214,244,196,161,200,104,113,92,174,189,208,251,216,132,19,218,245,183,184,85,93,64,152,192,236,180,185,212,109,68,141,9,79,83,211,217,162,179,150,67,115,44,107,176,143,24,129,229,191,249,100,159,10,213,20,111,188,206,204,182,101,130,227,167,45,123,84,18,171,114,207,24,14,215,70,209,166,55,108,181,80,238,136,154,61,221,12,187,14,145,193,126,112,246,119,105,47,12,175,250,147,1,106,78,134,228,165,8,46,202,248,16,116,21,4,195,124,158,110,133,139,223,73,186,220,97,235,224,135,172,168,198,157,170,163,16,81,118,232,38,14,199,25,18,127,15,22,230,138,4,156,66,243,76,241,74,226,144,222,253,239,155,134,146,117,169,5,125,254,122,72,135,1,173,171,71,205,10,153,231,102,14,39,128,49,15,1,255];
        for (let i = 0; i < 256; i++) {
            p[i] = p[i + 256] = permutation[i];
        }

        const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
        const lerp = (t, a, b) => a + t * (b - a);
        const grad = (hash, x, y, z) => {
            const h = hash & 15;
            const u = h < 8 ? x : y;
            const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
            return ((h&1) === 0 ? u : -u) + ((h&2) === 0 ? v : -v);
        };

        x = x % 256;
        y = y % 256;
        z = z % 256;

        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;
        const Z = Math.floor(z) & 255;
        x -= Math.floor(x);
        y -= Math.floor(y);
        z -= Math.floor(z);
        const u = fade(x);
        const v = fade(y);
        const w = fade(z);
        const A = p[X] + Y;
        const AA = p[A] + Z;
        const AB = p[A + 1] + Z;
        const B = p[X + 1] + Y;
        const BA = p[B] + Z;
        const BB = p[B + 1] + Z;

        return lerp(w, lerp(v, lerp(u, grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z)),
                                         lerp(u, grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z))),
                                 lerp(v, lerp(u, grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1)),
                                         lerp(u, grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1))));
    };

    useEffect(() => {
        if (!audioUrl || type === 'comparison') return;

        const audio = audioRef.current;
        const canvas = canvasRef.current;
        if (!audio || !canvas) return;

        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            analyserRef.current = audioContextRef.current.createAnalyser();
            sourceRef.current = audioContextRef.current.createMediaElementSource(audio);
            sourceRef.current.connect(analyserRef.current);
            analyserRef.current.connect(audioContextRef.current.destination);
            analyserRef.current.fftSize = 1024;
            const bufferLength = analyserRef.current.frequencyBinCount;
            dataArrayRef.current = new Uint8Array(bufferLength);
        }

        const ctx = canvas.getContext('2d');
        const resizeCanvas = () => {
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
        };

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        const numParticles = 2000;
        const particleColors = ['#8B5CF6', '#EC4899', '#3B82F6', '#14B8A6']; // Purple, Pink, Blue, Teal

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.color = particleColors[Math.floor(Math.random() * particleColors.length)];
                this.history = [];
            }
            update(audioLevel) {
                const x = this.x / 100;
                const y = this.y / 100;
                const angle = noise(x, y, zoff.current) * Math.PI * 4;
                const speed = 1 + audioLevel * 10;
                this.x += Math.cos(angle) * speed;
                this.y += Math.sin(angle) * speed;

                this.history.push({x: this.x, y: this.y});
                if (this.history.length > 5) {
                    this.history.shift();
                }
            }
            draw() {
                ctx.beginPath();
                ctx.strokeStyle = this.color;
                ctx.lineWidth = 1;
                ctx.moveTo(this.history[0].x, this.history[0].y);
                for(let i = 1; i < this.history.length; i++) {
                    ctx.lineTo(this.history[i].x, this.history[i].y);
                }
                ctx.stroke();
            }
        }

        const setupParticles = () => {
            particles.current = [];
            for(let i = 0; i < numParticles; i++) {
                particles.current.push(new Particle());
            }
        };

        setupParticles();

        const animate = () => {
            analyserRef.current.getByteFrequencyData(dataArrayRef.current);
            let avgFrequency = dataArrayRef.current.reduce((sum, value) => sum + value, 0) / dataArrayRef.current.length;
            let audioLevel = avgFrequency / 256;

            ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            for (const particle of particles.current) {
                particle.update(audioLevel);
                particle.draw();
                
                if (particle.x < 0 || particle.x > canvas.width || particle.y < 0 || particle.y > canvas.height) {
                    particle.x = Math.random() * canvas.width;
                    particle.y = Math.random() * canvas.height;
                    particle.history = [];
                }
            }

            zoff.current += 0.001 * audioLevel;
            animationFrameRef.current = requestAnimationFrame(animate);
        };

        const handlePlay = () => {
            if (audioContextRef.current.state === 'suspended') {
                audioContextRef.current.resume();
            }
            animate();
        };

        const handlePause = () => {
            cancelAnimationFrame(animationFrameRef.current);
        };

        audio.addEventListener('play', handlePlay);
        audio.addEventListener('pause', handlePause);
        audio.addEventListener('ended', handlePause);

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            audio.removeEventListener('play', handlePlay);
            audio.removeEventListener('pause', handlePause);
            audio.removeEventListener('ended', handlePause);
            cancelAnimationFrame(animationFrameRef.current);
        };
    }, [audioUrl, type]);

    return (
        <div className="flex flex-col items-center">
            <h3 className="text-xl font-semibold mb-4 text-gray-200">Your Audiobook is ready!</h3>
            <div className="relative w-full md:w-3/4 rounded-xl shadow-lg bg-gray-800 p-4 overflow-hidden">
                <canvas ref={canvasRef} className="w-full h-48"></canvas>
                <audio
                    ref={audioRef}
                    controls
                    className="w-full mt-4 rounded-xl shadow-lg"
                    src={audioUrl}
                >
                    Your browser does not support the audio element.
                </audio>
            </div>
        </div>
    );
};


// --- MAIN APP COMPONENT LOGIC ---
const MainApp = ({ userId, onSignOut }) => {
    const [script, setScript] = useState('');
    const [originalScript, setOriginalScript] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState(languages[0].code);
    const [selectedVoice, setSelectedVoice] = useState(languageVoices[languages[0].code][0].name);
    const [selectedTone, setSelectedTone] = useState(tones[0].prompt);
    const [audioUrl, setAudioUrl] = useState(null);
    const [originalAudioUrl, setOriginalAudioUrl] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingOriginalAudio, setIsLoadingOriginalAudio] = useState(false);
    const [isLoadingModifiedAudio, setIsLoadingModifiedAudio] = useState(false);
    const [error, setError] = useState(null);
    const [isProcessingFile, setIsProcessingFile] = useState(false);
    const [summary, setSummary] = useState('');
    const [isSummarizing, setIsSummarizing] = useState(false);
    const [continuation, setContinuation] = useState('');
    const [isContinuing, setIsContinuing] = useState(false);
    const [allHistory, setAllHistory] = useState(() => {
        try {
            const data = localStorage.getItem(`history_${userId}`);
            return data ? JSON.parse(data) : [];
        } catch {
            return [];
        }
    });
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [historyFilter, setHistoryFilter] = useState('All');
    
    // API key is an empty string and will be handled by the platform.
    const API_KEY = "AIzaSyAwQkQ1WyDo-R1SdUqurMRdf6xEOdrLNEQ";

    // Function to handle API calls with exponential backoff
    const callApiWithBackoff = async (apiCall, maxRetries = 5, delay = 1000) => {
        for (let i = 0; i < maxRetries; i++) {
            try {
                return await apiCall();
            } catch (err) {
                if (i === maxRetries - 1) {
                    throw err;
                }
                await new Promise(resolve => setTimeout(resolve, delay * (2 ** i)));
            }
        }
    };
    
    // Function to translate text to the selected language
    const translateText = async (text, targetLanguageCode) => {
        const prompt = `Translate the following text to ${targetLanguageCode}: ${text}`;
        const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
        const payload = { contents: chatHistory };
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;

        const response = await callApiWithBackoff(async () => {
            const res = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`API error: ${res.status}`);
            return res.json();
        });

        const translatedText = response.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!translatedText) {
            throw new Error('Failed to translate text. Please try again.');
        }
        return translatedText;
    };
    
    // Function to save history to localStorage
    const saveToHistory = (historyItem) => {
        if (!userId) return;
        const newItem = {
            ...historyItem,
            id: Date.now() + Math.random().toString(36).slice(2),
            timestamp: { seconds: Math.floor(Date.now() / 1000) }
        };
        setAllHistory(prev => {
            const updated = [newItem, ...prev];
            localStorage.setItem(`history_${userId}`, JSON.stringify(updated));
            return updated;
        });
    };

    // Function to delete all history from localStorage
    const handleDeleteHistory = () => {
        if (!userId) return;
        localStorage.removeItem(`history_${userId}`);
        setAllHistory([]);
    };
    
    const generateAudio = async (text, tone, language, voice) => {
        const ttsPrompt = tone + text;
        const payload = {
            contents: [{
                parts: [{ text: ttsPrompt }]
            }],
            generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voice }
                    }
                }
            },
            model: "gemini-2.5-flash-preview-tts"
        };
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${API_KEY}`;

        const response = await callApiWithBackoff(async () => {
            const res = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`API error: ${res.status}`);
            return res.json();
        });

        const part = response?.candidates?.[0]?.content?.parts?.[0];
        const audioData = part?.inlineData?.data;
        const mimeType = part?.inlineData?.mimeType;

        if (audioData && mimeType && mimeType.startsWith("audio/")) {
            const sampleRateMatch = mimeType.match(/rate=(\d+)/);
            const sampleRate = sampleRateMatch ? parseInt(sampleRateMatch[1], 10) : 16000;
            const pcmData = base64ToArrayBuffer(audioData);
            const pcm16 = new Int16Array(pcmData);
            const wavBlob = pcmToWav(pcm16, sampleRate);
            return URL.createObjectURL(wavBlob);
        } else {
            throw new Error('Failed to generate audio. The API response was not in the expected format.');
        }
    };
    
    // useEffect to reload history if userId changes
    useEffect(() => {
        setIsHistoryLoading(true);
        try {
            const data = localStorage.getItem(`history_${userId}`);
            setAllHistory(data ? JSON.parse(data) : []);
        } catch {
            setAllHistory([]);
        }
        setIsHistoryLoading(false);
    }, [userId]);


    useEffect(() => {
        const voicesForLanguage = languageVoices[selectedLanguage];
        if (voicesForLanguage && voicesForLanguage.length > 0) {
            setSelectedVoice(voicesForLanguage[0].name);
        }
    }, [selectedLanguage]);

    
    const handleGenerateSampleScript = async () => {
        setIsLoading(true);
        setAudioUrl(null);
        setOriginalAudioUrl(null);
        setError(null);
        setOriginalScript('');
        setSummary('');
        setContinuation('');

        try {
            const prompt = `Write a short, engaging script for the first chapter of a fantasy audiobook in ${languages.find(lang => lang.code === selectedLanguage).name}. The story should be about a mysterious forest and a lost traveler. Keep it under 200 words.`;
            const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
            const payload = { contents: chatHistory };
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;

            const response = await callApiWithBackoff(async () => {
                const res = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error(`API error: ${res.status}`);
                return res.json();
            });

            const text = response.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
                setScript(text);
            } else {
                setError('Failed to generate a sample script. Please try again.');
            }
        } catch (err) {
            console.error('Error generating sample script:', err);
            setError('An error occurred while generating the sample script. Please check the console for details.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateAudiobook = async () => {
        if (!script) {
            setError('Please enter a script to generate an audiobook.');
            return;
        }

        setIsLoading(true);
        setAudioUrl(null);
        setOriginalAudioUrl(null);
        setError(null);
        setOriginalScript(''); // Clear original script for this action
        setSummary('');
        setContinuation('');

        try {
            // Step 1: Translate the script to the selected language
            const translatedScript = await translateText(script, selectedLanguage);
            setScript(translatedScript); // Update the script in the UI with the translated text
            
            const newAudioUrl = await generateAudio(translatedScript, selectedTone, selectedLanguage, selectedVoice);
            setAudioUrl(newAudioUrl);

            // Save to history
            saveToHistory({
                script: translatedScript,
                language: selectedLanguage,
                voice: selectedVoice,
                type: 'Generate Audiobook'
            });
        } catch (err) {
            console.error('Error generating audiobook:', err);
            setError('An error occurred while generating the audiobook. Please check the console for details.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileChange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        setIsProcessingFile(true);
        setScript('');
        setError(null);
        
        try {
            const extractedText = await processFile(file);
            setScript(extractedText);
            setOriginalScript(extractedText);
            setSummary('');
            setContinuation('');
        } catch (err) {
            setError('Failed to process the file. Please try a different file.');
            console.error(err);
        } finally {
            setIsProcessingFile(false);
        }
    };

    const processFile = async (file) => {
        const fileType = file.type;
        const fileExtension = file.name.split('.').pop();
        if (fileType === 'application/pdf') {
            return extractTextFromPdf(file);
        } else if (fileExtension === 'docx' || fileExtension === 'pptx') {
            return extractTextFromOfficeFile(file);
        } else if (fileType === 'text/plain') {
            return extractTextFromTxt(file);
        } else {
            throw new Error('Unsupported file type.');
        }
    };
    
    const extractTextFromPdf = async (file) => {
        const pdf = await window.pdfjsLib.getDocument({ url: URL.createObjectURL(file) }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
        }
        return fullText;
    };

    const extractTextFromOfficeFile = async (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const arrayBuffer = e.target.result;
                const fileExtension = file.name.split('.').pop();
                if (fileExtension === 'docx') {
                    const zip = await window.JSZip.loadAsync(arrayBuffer);
                    const docXml = await zip.file("word/document.xml").async("string");
                    const parser = new DOMParser();
                    const xmlDoc = parser.parseFromString(docXml, "text/xml");
                    const paragraphs = xmlDoc.getElementsByTagName('w:p');
                    let text = '';
                    for (let i = 0; i < paragraphs.length; i++) {
                        const paragraphText = paragraphs[i].textContent;
                        text += paragraphText + '\n';
                    }
                    resolve(text);
                } else if (fileExtension === 'pptx') {
                    const zip = await window.JSZip.loadAsync(arrayBuffer);
                    const slideFiles = zip.file(/ppt\/slides\/slide\d+\.xml/);
                    let text = '';
                    for (const slideFile of slideFiles) {
                        const slideXml = await slideFile.async("string");
                        const parser = new DOMParser();
                        const xmlDoc = parser.parseFromString(slideXml, "text/xml");
                        const paragraphs = xmlDoc.getElementsByTagName('a:t');
                        for (let i = 0; i < paragraphs.length; i++) {
                            text += paragraphs[i].textContent + '\n';
                        }
                    }
                    resolve(text);
                }
            };
            reader.readAsArrayBuffer(file);
        });
    };

    const extractTextFromTxt = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                resolve(e.target.result);
            };
            reader.onerror = (e) => {
                reject(e);
            };
            reader.readAsText(file);
        });
    };
    
    const handleSummarizeText = async () => {
        if (!script) {
            setError('Please provide text to summarize.');
            return;
        }

        setIsSummarizing(true);
        setSummary('');
        setContinuation('');
        setAudioUrl(null);
        setOriginalAudioUrl(null);
        setError(null);
        const originalText = script;
        setOriginalScript(originalText);

        try {
            const prompt = `Summarize the following text: ${originalText}`;
            const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
            const payload = { contents: chatHistory };
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;

            const response = await callApiWithBackoff(async () => {
                const res = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error(`API error: ${res.status}`);
                return res.json();
            });

            const generatedSummary = response.candidates?.[0]?.content?.parts?.[0]?.text;
            if (generatedSummary) {
                setSummary(generatedSummary);
                // Clear any existing audio URLs
                setOriginalAudioUrl(null);
                setAudioUrl(null);

                // Save to history
                saveToHistory({
                    originalScript: originalText,
                    script: generatedSummary,
                    language: selectedLanguage,
                    voice: selectedVoice,
                    type: 'Summarize Text'
                });
            } else {
                setError('Failed to generate summary. Please try again.');
            }
        } catch (err) {
            console.error('Error summarizing text:', err);
            setError('An error occurred while summarizing the text. Please check the console for details.');
        } finally {
            setIsSummarizing(false);
        }
    };

    const handleContinueText = async () => {
        if (!script) {
            setError('Please provide a text to continue.');
            return;
        }

        setIsContinuing(true);
        setContinuation('');
        setSummary('');
        setAudioUrl(null);
        setOriginalAudioUrl(null);
        setError(null);
        const originalText = script;
        setOriginalScript(originalText);

        try {
            const prompt = `Continue the following story: ${originalText}`;
            const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
            const payload = { contents: chatHistory };
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;

            const response = await callApiWithBackoff(async () => {
                const res = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error(`API error: ${res.status}`);
                return res.json();
            });

            const generatedContinuation = response.candidates?.[0]?.content?.parts?.[0]?.text;
            if (generatedContinuation) {
                setContinuation(generatedContinuation);
                // Clear any existing audio URLs
                setOriginalAudioUrl(null);
                setAudioUrl(null);

                // Save to history
                saveToHistory({
                    originalScript: originalText,
                    script: generatedContinuation,
                    language: selectedLanguage,
                    voice: selectedVoice,
                    type: 'Continue Writing'
                });
            } else {
                setError('Failed to continue the text. Please try again.');
            }
        } catch (err) {
            console.error('Error continuing text:', err);
            setError('An error occurred while continuing the text. Please check the console for details.');
        } finally {
            setIsContinuing(false);
        }
    };
    
    const handleGenerateOriginalAudio = async () => {
        if (!originalScript) {
            setError('No original text available to generate audio.');
            return;
        }
        
        setIsLoadingOriginalAudio(true);
        setError(null);
        
        try {
            const originalAudio = await generateAudio(originalScript, tones[0].prompt, selectedLanguage, selectedVoice);
            setOriginalAudioUrl(originalAudio);
        } catch (err) {
            console.error('Error generating original audio:', err);
            setError('An error occurred while generating the original audio.');
        } finally {
            setIsLoadingOriginalAudio(false);
        }
    };
    
    const handleGenerateModifiedAudio = async () => {
        const modifiedText = summary || continuation;
        if (!modifiedText) {
            setError('No modified text available to generate audio.');
            return;
        }
        
        setIsLoadingModifiedAudio(true);
        setError(null);
        
        try {
            const modifiedAudio = await generateAudio(modifiedText, selectedTone, selectedLanguage, selectedVoice);
            setAudioUrl(modifiedAudio);
        } catch (err) {
            console.error('Error generating modified audio:', err);
            setError('An error occurred while generating the modified audio.');
        } finally {
            setIsLoadingModifiedAudio(false);
        }
    };
    
    const handleSignOut = () => {
        onSignOut();
    };

    const handleSwitchAccount = () => {
        onSignOut();
        // The parent App component will handle re-rendering the login page
    };
    
    // Filter the history data based on the selected filter
    const filteredHistory = historyFilter === 'All'
        ? allHistory
        : allHistory.filter(item => item.type === historyFilter);


    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-gray-100 p-4 md:p-8 flex items-center justify-center">
            {/* Load Tesseract.js, PDF.js, and JSZip libraries from CDN */}
            <script src='https://cdn.jsdelivr.net/npm/tesseract.js@4/dist/tesseract.min.js'></script>
            <script src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'></script>
            <script src="https://cdn.jsdelivr.net/npm/jszip/dist/jszip.min.js"></script>
            <script>
                {`pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';`}
            </script>
            <div className="w-full max-w-4xl bg-gray-900 rounded-2xl shadow-2xl p-6 md:p-10 border border-gray-700">
                <header className="flex justify-between items-center mb-6 relative">
                    <div className="flex-1 flex justify-start">
                        {/* Empty div for spacing on the left */}
                    </div>
                    <div className="text-center">
                        <h1 className="text-4xl md:text-5xl font-extrabold text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 font-sans">
                            EchoVerse
                        </h1>
                    </div>
                    <div className="relative flex-1 flex justify-end">
                        <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors z-20">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </button>
                        {isProfileMenuOpen && (
                            <div className="absolute top-full right-0 mt-2 py-2 w-40 bg-gray-800 rounded-md shadow-xl z-20">
                                <button onClick={handleSwitchAccount} className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700">
                                    Switch Account
                                </button>
                                <button onClick={handleSignOut} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-gray-700">
                                    Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                </header>

                <h2 className="text-xl md:text-2xl text-center text-gray-300 font-light mb-10">
                    An AI-Powered Audiobook Creation Tool
                </h2>

                <div className="space-y-6">
                    <div>
                        <label htmlFor="language-select" className="block text-lg font-medium text-gray-300 mb-2">
                            Choose a language:
                        </label>
                        <select
                            id="language-select"
                            className="w-full p-3 bg-gray-800 border-2 border-gray-700 rounded-xl text-gray-200 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 transition-all"
                            value={selectedLanguage}
                            onChange={(e) => setSelectedLanguage(e.target.value)}
                        >
                            {languages.map((lang) => (
                                <option key={lang.code} value={lang.code}>
                                    {lang.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="voice-select" className="block text-lg font-medium text-gray-300 mb-2">
                            Choose a voice:
                        </label>
                        <select
                            id="voice-select"
                            className="w-full p-3 bg-gray-800 border-2 border-gray-700 rounded-xl text-gray-200 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 transition-all"
                            value={selectedVoice}
                            onChange={(e) => setSelectedVoice(e.target.value)}
                        >
                            {languageVoices[selectedLanguage].map((voice) => (
                                <option key={voice.name} value={voice.name}>
                                    {voice.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="tone-select" className="block text-lg font-medium text-gray-300 mb-2">
                            Choose a Tone:
                        </label>
                        <select
                            id="tone-select"
                            className="w-full p-3 bg-gray-800 border-2 border-gray-700 rounded-xl text-gray-200 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 transition-all"
                            value={selectedTone}
                            onChange={(e) => setSelectedTone(e.target.value)}
                        >
                            {tones.map((tone) => (
                                <option key={tone.name} value={tone.prompt}>
                                    {tone.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="border-t border-gray-700 pt-6">
                        <h3 className="text-xl font-semibold text-gray-300 mb-4">
                            Upload a Document
                        </h3>
                        <div className="relative border-2 border-dashed border-gray-600 rounded-xl p-6 text-center hover:border-purple-500 transition-colors">
                            <input
                                type="file"
                                accept=".pdf, .docx, .pptx, .txt"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <p className="text-gray-400">
                                Drag and drop files here or <span className="text-purple-400 underline">browse</span>
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                                Supported formats: PDF, DOCX, PPTX, TXT
                            </p>
                            {isProcessingFile && (
                                <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-75 rounded-xl">
                                    <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <div className="border-t border-gray-700 pt-6">
                        <label htmlFor="script" className="block text-lg font-medium text-gray-300 mb-2">
                            Your Script:
                        </label>
                        <div className="relative">
                            <textarea
                                id="script"
                                className="w-full h-48 md:h-64 p-4 text-gray-200 bg-gray-800 border-2 border-gray-700 rounded-xl focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 transition-all resize-y"
                                value={script}
                                onChange={(e) => setScript(e.target.value)}
                                placeholder={`Start writing your story here. It will be translated to ${languages.find(lang => lang.code === selectedLanguage).name} for the audiobook.`}
                            ></textarea>
                            <button
                                onClick={handleGenerateSampleScript}
                                className="absolute bottom-4 right-4 bg-gray-700 text-gray-200 text-sm font-medium py-2 px-4 rounded-full hover:bg-gray-600 transition-colors"
                            >
                                Generate Sample Script
                            </button>
                        </div>
                    </div>
                    
                    <div className="flex flex-col md:flex-row md:justify-center md:items-center space-y-4 md:space-y-0 md:space-x-4 border-t border-gray-700 pt-6">
                        {/* Summarization Button */}
                        <button
                            onClick={handleSummarizeText}
                            disabled={isSummarizing}
                            className={`w-full md:w-auto px-6 py-4 font-bold text-lg rounded-full transition-all duration-300 whitespace-nowrap
                            ${isSummarizing
                                    ? 'bg-gray-600 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-600 hover:to-orange-700 transform hover:scale-105'
                                }`}
                        >
                            {isSummarizing ? (
                                <div className="flex items-center justify-center">
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Summarizing...
                                </div>
                            ) : 'Summarize Text'}
                        </button>
                        
                        {/* Continuation Button */}
                        <button
                            onClick={handleContinueText}
                            disabled={isContinuing}
                            className={`w-full md:w-auto px-6 py-4 font-bold text-lg rounded-full transition-all duration-300 whitespace-nowrap
                            ${isContinuing
                                    ? 'bg-gray-600 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-lime-500 to-green-600 hover:from-lime-600 hover:to-green-700 transform hover:scale-105'
                                }`}
                        >
                            {isContinuing ? (
                                <div className="flex items-center justify-center">
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Continuing...
                                </div>
                            ) : 'Continue Writing'}
                        </button>

                        {/* Generate Audiobook button */}
                        <button
                            onClick={handleGenerateAudiobook}
                            disabled={isLoading}
                            className={`w-full md:w-auto px-6 py-4 font-bold text-lg rounded-full transition-all duration-300 whitespace-nowrap
                            ${isLoading
                                    ? 'bg-gray-600 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 transform hover:scale-105'
                                }`}
                        >
                            {isLoading ? (
                                <div className="flex items-center justify-center">
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Generating...
                                </div>
                            ) : 'Generate Audiobook'}
                        </button>
                    </div>

                    {audioUrl && !summary && !continuation && (
                        <div className="mt-8 border-t border-gray-700 pt-6">
                            <AudioVisualizer audioUrl={audioUrl} type="main" />
                        </div>
                    )}

                    {(summary || continuation) && (
                        <div className="mt-8 border-t border-gray-700 pt-6">
                            <h3 className="text-xl font-semibold text-gray-300 mb-4">
                                Comparison
                            </h3>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="p-4 bg-gray-800 rounded-xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-gray-200 mb-2">Original Script</h4>
                                    <textarea
                                        readOnly
                                        className="w-full h-48 p-2 text-gray-300 bg-gray-900 rounded-lg resize-none border border-gray-700"
                                        value={originalScript}
                                    ></textarea>
                                </div>
                                <div className="p-4 bg-gray-800 rounded-xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-gray-200 mb-2">Modified Script</h4>
                                    <textarea
                                        readOnly
                                        className="w-full h-48 p-2 text-gray-300 bg-gray-900 rounded-lg resize-none border border-gray-700"
                                        value={summary || continuation}
                                    ></textarea>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {(summary || continuation) && (
                        <div className="mt-8 border-t border-gray-700 pt-6">
                            <h3 className="text-xl font-semibold text-gray-300 mb-4">
                                Generate Audio
                            </h3>
                            <div className="flex flex-col md:flex-row md:justify-center md:items-center space-y-4 md:space-y-0 md:space-x-4 mb-6">
                                <button
                                    onClick={handleGenerateOriginalAudio}
                                    disabled={isLoadingOriginalAudio}
                                    className={`w-full md:w-auto px-6 py-3 font-semibold text-lg rounded-full transition-all duration-300 whitespace-nowrap
                                    ${isLoadingOriginalAudio
                                            ? 'bg-gray-600 cursor-not-allowed'
                                            : 'bg-gradient-to-r from-green-500 to-teal-600 hover:from-green-600 hover:to-teal-700 transform hover:scale-105'
                                        }`}
                                >
                                    {isLoadingOriginalAudio ? 'Generating...' : 'Generate Original Audio'}
                                </button>
                                
                                <button
                                    onClick={handleGenerateModifiedAudio}
                                    disabled={isLoadingModifiedAudio}
                                    className={`w-full md:w-auto px-6 py-3 font-semibold text-lg rounded-full transition-all duration-300 whitespace-nowrap
                                    ${isLoadingModifiedAudio
                                            ? 'bg-gray-600 cursor-not-allowed'
                                            : 'bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 transform hover:scale-105'
                                        }`}
                                >
                                    {isLoadingModifiedAudio ? 'Generating...' : `Generate ${summary ? 'Summary' : 'Continuation'} Audio`}
                                </button>
                            </div>
                            
                            {(originalAudioUrl || audioUrl) && (
                                <div>
                                    <h4 className="text-lg font-semibold text-gray-300 mb-4">Generated Audio</h4>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {originalAudioUrl && (
                                            <div className="p-4 bg-gray-800 rounded-xl border border-gray-700">
                                                <h5 className="text-md font-semibold text-gray-200 mb-2">Original Audio</h5>
                                                <audio controls className="w-full mt-4 rounded-xl shadow-lg">
                                                    <source src={originalAudioUrl} type="audio/wav" />
                                                    Your browser does not support the audio element.
                                                </audio>
                                            </div>
                                        )}
                                        {audioUrl && (
                                            <div className="p-4 bg-gray-800 rounded-xl border border-gray-700">
                                                <h5 className="text-md font-semibold text-gray-200 mb-2">{summary ? 'Summary' : 'Continuation'} Audio</h5>
                                                <audio controls className="w-full mt-4 rounded-xl shadow-lg">
                                                    <source src={audioUrl} type="audio/wav" />
                                                    Your browser does not support the audio element.
                                                </audio>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-800 p-4 rounded-xl text-red-200 text-center font-medium">
                            {error}
                        </div>
                    )}

                    <div className="mt-8 border-t border-gray-700 pt-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold text-gray-300">
                                Audiobook History
                            </h3>
                            <div className="flex items-center space-x-2">
                                <label htmlFor="history-filter" className="text-sm font-medium text-gray-400">Filter:</label>
                                <select
                                    id="history-filter"
                                    className="p-1 bg-gray-800 border-2 border-gray-700 rounded-lg text-xs text-gray-200 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 w-40"
                                    value={historyFilter}
                                    onChange={(e) => setHistoryFilter(e.target.value)}
                                >
                                    <option value="All">All</option>
                                    <option value="Generate Audiobook">Generate Audiobook</option>
                                    <option value="Summarize Text">Summarize Text</option>
                                    <option value="Continue Writing">Continue Writing</option>
                                </select>
                                <button onClick={handleDeleteHistory} className="text-red-400 hover:text-red-300 transition-colors">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                </button>
                            </div>
                        </div>
                        {isHistoryLoading ? (
                            <div className="flex justify-center items-center h-24">
                                <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            </div>
                        ) : (
                            filteredHistory.length > 0 ? (
                                <ul className="space-y-4">
                                    {filteredHistory.map((item) => (
                                        <li key={item.id} className="p-4 bg-gray-800 rounded-xl border border-gray-700 hover:border-purple-500 transition-colors cursor-pointer"
                                            onClick={() => {
                                                setScript(item.script || item.originalScript);
                                                setOriginalScript(item.originalScript || item.script);
                                                setSummary(item.type === 'Summarize Text' ? item.script : '');
                                                setContinuation(item.type === 'Continue Writing' ? item.script : '');
                                            }}>
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-sm font-light text-gray-400">
                                                    {item.timestamp ? new Date(item.timestamp.seconds * 1000).toLocaleString() : 'Loading...'}
                                                </span>
                                                <span className="text-xs font-semibold text-purple-400">
                                                    {item.type}
                                                </span>
                                            </div>
                                            <p className="text-gray-300 line-clamp-2">{item.script}</p>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-500 text-center">No history found. Generate an audiobook to save it here!</p>
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Login Page Component
const LoginPage = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isRemembered, setIsRemembered] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        if (username.trim() === '' || password.trim() === '') {
            setError('Please enter both username and password.');
            setIsLoading(false);
            return;
        }

        try {
            // This is a simple demo login. In a real app, you would verify credentials with a backend.
            if (username === 'demo' && password === 'password') {
                const demoUserId = 'demo_user';
                onLogin(demoUserId, isRemembered);
            } else {
                setError('Invalid username or password. Use demo/password');
            }
        } catch (err) {
            console.error("Login failed:", err);
            setError('Login failed. An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleAnonymousLogin = () => {
        onLogin('guest_user', false);
    };

    const handleSignUp = () => {
        setError('Sign up functionality is not yet implemented in this demo.');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-gray-100 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-gray-900 rounded-2xl shadow-2xl p-8 border border-gray-700">
                <h1 className="text-3xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 mb-6 font-sans">
                    Welcome to EchoVerse
                </h1>
                <p className="text-center text-gray-400 mb-8">
                    Sign in to save and access your audiobook history.
                </p>
                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1" htmlFor="username">
                            Username
                        </label>
                        <input
                            type="text"
                            id="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full p-3 bg-gray-800 border border-gray-700 rounded-xl text-gray-200 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 transition-all"
                            placeholder="Enter username"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1" htmlFor="password">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full p-3 pr-10 bg-gray-800 border border-gray-700 rounded-xl text-gray-200 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50 transition-all"
                                placeholder="Enter password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showPassword ? "M15 12a3 3 0 11-6 0 3 3 0 016 0z" : "M13.875 18.845A2.99 2.99 0 0112 19.5a3 3 0 01-3-3m5.25-3.655a2.99 2.99 0 00-5.25 0m5.25-1.145a5.98 5.98 0 00-10.5 0M10.5 6a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"} />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showPassword ? "M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-.465 1.574-1.343 2.973-2.585 4.148M18 12a6 6 0 11-12 0 6 6 0 0112 0z" : "M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"} />
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="remember-me"
                                checked={isRemembered}
                                onChange={(e) => setIsRemembered(e.target.checked)}
                                className="h-4 w-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                            />
                            <label htmlFor="remember-me" className="ml-2 text-sm text-gray-400">
                                Remember me
                            </label>
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className={`w-full px-6 py-3 font-bold text-lg rounded-full transition-all duration-300
                        ${isLoading
                                ? 'bg-gray-600 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 transform hover:scale-105'
                            }`}
                    >
                        {isLoading ? 'Signing In...' : 'Sign In'}
                    </button>
                </form>
                {error && (
                    <div className="mt-4 p-3 text-sm bg-red-800 rounded-xl text-red-200 text-center">
                        {error}
                    </div>
                )}
                
                <div className="flex flex-col items-center mt-6 space-y-4">
                    <button onClick={handleSignUp} className="text-center text-sm font-medium text-purple-400 hover:text-purple-300 transition-colors">
                        New user? Sign up
                    </button>
                    <button onClick={handleAnonymousLogin} className="w-full text-center text-sm font-medium text-gray-400 hover:text-gray-300 transition-colors">
                        Try Without Sign In
                    </button>
                </div>
            </div>
        </div>
    );
};

// Main wrapper for authentication logic (no Firebase)
const App = () => {
    const [userId, setUserId] = useState(() => localStorage.getItem('userId'));
    const [isInitialized, setIsInitialized] = useState(true); // Always true, no async init

    // Simple sign-in function to be used by the LoginPage
    const handleLogin = (id, rememberMe) => {
        setUserId(id);
        if (rememberMe) {
            localStorage.setItem('userId', id);
        } else {
            localStorage.removeItem('userId');
        }
    };

    const handleSignOut = () => {
        setUserId(null);
        localStorage.removeItem('userId');
    };

    if (!isInitialized) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-gray-100 flex items-center justify-center p-4">
                <svg className="animate-spin h-10 w-10 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>
        );
    }

    // Pass localStorage-based history manager
    return userId ? <MainApp userId={userId} onSignOut={handleSignOut} /> : <LoginPage onLogin={handleLogin} />;
};

export default App;