// ── DOM Elements ──
const chatBox         = document.getElementById('chatBox');
const replyInput      = document.getElementById('replyText');
const remoteTextInput = document.getElementById('remoteText');
const muteBtn         = document.getElementById('muteBtn');
const listenBtn       = document.getElementById('listenBtn');
const statusBadge     = document.getElementById('statusBadge');
const globalMuteDot   = document.getElementById('globalMuteDot');
const globalListenDot = document.getElementById('globalListenDot');
const globalSpeakDot  = document.getElementById('globalSpeakDot');
const remoteListenDot = document.getElementById('remoteListenDot');
const remoteSpeakDot  = document.getElementById('remoteSpeakDot');
const callModeToggle  = document.getElementById('callModeToggle');
const remoteStartBtn  = document.getElementById('remoteStartBtn');
const langSelect      = document.getElementById('langSelect');
const voiceSelect     = document.getElementById('voiceSelect');
const speedControl    = document.getElementById('speedControl');
const pitchControl    = document.getElementById('pitchControl');
const profileSelect   = document.getElementById('profileSelect');
const waveAnim        = document.getElementById('waveAnim');
const clockEl         = document.getElementById('clockEl');
const translateToggle = document.getElementById('translateToggle');
const muteInfo        = document.getElementById('muteInfo');

// ── State Management ──
let isSelfMuted = false;
let isDeafMode  = false; 
let lastSentence = '';
let voices = [];
let isListening = false;

// ── Comprehensive 100+ Language List ──
const languagesList = {
  "af": "Afrikaans", "sq": "Albanian", "am": "Amharic", "ar": "Arabic", "hy": "Armenian", "az": "Azerbaijani", "eu": "Basque", "be": "Belarusian", "bn": "Bengali", "bs": "Bosnian", "bg": "Bulgarian", "ca": "Catalan", "ceb": "Cebuano", "ny": "Chichewa", "zh-CN": "Chinese (Simplified)", "zh-TW": "Chinese (Traditional)", "co": "Corsican", "hr": "Croatian", "cs": "Czech", "da": "Danish", "nl": "Dutch", "en-US": "English (US)", "eo": "Esperanto", "et": "Estonian", "tl": "Filipino", "fi": "Finnish", "fr-FR": "French (Français)", "fy": "Frisian", "gl": "Galician", "ka": "Georgian", "de-DE": "German (Deutsch)", "el": "Greek", "gu": "Gujarati", "ht": "Haitian Creole", "ha": "Hausa", "haw": "Hawaiian", "iw": "Hebrew", "hi-IN": "Hindi (हिन्दी)", "hmn": "Hmong", "hu": "Hungarian", "is": "Icelandic", "ig": "Igbo", "id": "Indonesian", "ga": "Irish", "it": "Italian", "ja-JP": "Japanese (日本語)", "jw": "Javanese", "kn": "Kannada", "kk": "Kazakh", "km": "Khmer", "rw": "Kinyarwanda", "ko": "Korean", "ku": "Kurdish", "ky": "Kyrgyz", "lo": "Lao", "la": "Latin", "lv": "Latvian", "lt": "Lithuanian", "lb": "Luxembourgish", "mk": "Macedonian", "mg": "Malagasy", "ms": "Malay", "ml": "Malayalam", "mt": "Maltese", "mi": "Maori", "mr": "Marathi", "mn": "Mongolian", "my": "Myanmar (Burmese)", "ne": "Nepali", "no": "Norwegian", "or": "Odia (Oriya)", "ps": "Pashto", "fa": "Persian", "pl": "Polish", "pt": "Portuguese", "pa": "Punjabi", "ro": "Romanian", "ru": "Russian", "sm": "Samoan", "gd": "Scots Gaelic", "sr": "Serbian", "st": "Sesotho", "sn": "Shona", "sd": "Sindhi", "si": "Sinhala", "sk": "Slovak", "sl": "Slovenian", "so": "Somali", "es-ES": "Spanish (Español)", "su": "Sundanese", "sw": "Swahili", "sv": "Swedish", "tg": "Tajik", "ta-IN": "Tamil (தமிழ்)", "tt": "Tatar", "te": "Telugu", "th": "Thai", "tr": "Turkish", "tk": "Turkmen", "uk": "Ukrainian", "ur": "Urdu", "ug": "Uyghur", "uz": "Uzbek", "vi": "Vietnamese", "cy": "Welsh", "xh": "Xhosa", "yi": "Yiddish", "yo": "Yoruba", "zu": "Zulu"
};

function setupExtendedLanguageDropdown() {
  const defaultLangs = ["en-US", "es-ES", "hi-IN", "ta-IN", "fr-FR", "de-DE", "zh-CN", "ja-JP"];
  for (let code in languagesList) {
    if (!defaultLangs.includes(code)) {
      let opt = document.createElement('option');
      opt.value = code;
      opt.textContent = languagesList[code];
      langSelect.appendChild(opt);
    }
  }
}
setupExtendedLanguageDropdown();

// ── Clock Execution ──
setInterval(() => clockEl.textContent = new Date().toLocaleTimeString(), 1000);
clockEl.textContent = new Date().toLocaleTimeString();

// ── Web Speech Voice Engine Mapping ──
function loadVoices() {
  voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  voiceSelect.innerHTML = '';
  if (voices.length === 0) {
    const o = document.createElement('option');
    o.textContent = 'Loading system vocal modules…'; voiceSelect.appendChild(o);
    return;
  }
  voices.forEach((v, i) => {
    const o = document.createElement('option');
    o.value = i;
    o.textContent = `${v.name} (${v.lang})`;
    voiceSelect.appendChild(o);
  });
}
if (typeof speechSynthesis !== 'undefined' && speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = loadVoices;
}
loadVoices();
setTimeout(loadVoices, 800);

// ── Integrated Live Translation Router ──
async function translateText(text, langCode) {
  if (langCode.startsWith('en') || !translateToggle.checked) return text;
  
  const cleanTargetLang = langCode.split('-')[0];
  setStatus('translating');
  
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${cleanTargetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    const data = await res.json();
    let translatedResult = "";
    if (data && data[0]) {
      data[0].forEach(row => { if (row[0]) translatedResult += row[0]; });
    }
    return translatedResult.trim() || text;
  } catch (e) {
    console.warn('Vocal Translation Network routing exception:', e);
    return text;
  }
}

// ── Status Visual Indicators ──
function setStatus(state) {
  statusBadge.className = 'badge ' + state;
  const labels = { idle:'Idle', listening:'Listening…', speaking:'Speaking…', muted:'Self Muted', translating:'Translating…' };
  statusBadge.textContent = labels[state] || state;

  globalListenDot.className = 'dot' + (state === 'listening' ? ' active-green' : '');
  globalSpeakDot.className  = 'dot' + (state === 'speaking'  ? ' active-blue'  : '');
  globalMuteDot.className   = 'dot' + (state === 'muted'     ? ' active-red'   : '');

  if (state === 'listening' || state === 'speaking') {
    waveAnim.classList.remove('wave-hidden');
    waveAnim.querySelectorAll('span').forEach(s =>
      s.style.background = state === 'listening' ? 'var(--green)' : 'var(--blue)'
    );
  } else {
    waveAnim.classList.add('wave-hidden');
  }
}

// ── Messaging UI Renderer ──
function addMessage(text, side, who, translatedText) {
  if (!text) return;
  if (side === 'system') {
    const b = document.createElement('div');
    b.className = 'bubble system'; b.textContent = text;
    chatBox.appendChild(b); chatBox.scrollTop = chatBox.scrollHeight; return;
  }
  const row = document.createElement('div');
  row.className = 'msg-row ' + side;

  const whoEl = document.createElement('div');
  whoEl.className = 'msg-who'; whoEl.textContent = who;

  const bubble = document.createElement('div');
  bubble.className = 'bubble ' + side; bubble.textContent = text;

  const meta = document.createElement('div');
  meta.className = 'bubble-meta'; meta.textContent = new Date().toLocaleTimeString();

  row.appendChild(whoEl); row.appendChild(bubble); row.appendChild(meta);

  if (translatedText && translatedText !== text) {
    const tLabel = document.createElement('div');
    tLabel.className = 'translated-label';
    const prettyLang = languagesList[langSelect.value] || langSelect.value;
    tLabel.textContent = '🌐 ' + prettyLang + ': ' + translatedText;
    row.appendChild(tLabel);
  }

  chatBox.appendChild(row); chatBox.scrollTop = chatBox.scrollHeight;
}

// ── TTS Text To Speech Processor ──
async function readAloud(text, isRemote) {
  if (!('speechSynthesis' in window)) return text;
  if (isDeafMode) return text;
  if (isSelfMuted && !isRemote) return text;

  const langCode = langSelect.value;
  let textToSpeak = text;

  if (translateToggle.checked) {
    textToSpeak = await translateText(text, langCode);
  }

  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(textToSpeak);
  utterance.lang  = langCode;
  utterance.rate  = parseFloat(speedControl.value) || 1;
  utterance.pitch = parseFloat(pitchControl.value) || 1;

  const targetBase = langCode.split('-')[0];
  const matchedVoice = voices.find(v => v.lang.startsWith(targetBase) || v.lang.includes(targetBase));
  
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  } else {
    const idx = parseInt(voiceSelect.value);
    if (!isNaN(idx) && voices[idx]) utterance.voice = voices[idx];
  }

  utterance.onstart = () => setStatus('speaking');
  utterance.onend   = () => setStatus(isSelfMuted ? 'muted' : (isListening ? 'listening' : 'idle'));
  speechSynthesis.speak(utterance);
  
  return textToSpeak;
}

// ── Local Web Audio Tracking ──
const Recog = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
try { recognition = new Recog(); recognition.continuous = true; recognition.interimResults = false; }
catch(e) { recognition = null; }

if (recognition) {
  recognition.onresult = async e => {
    const text = e.results[e.results.length-1][0].transcript.trim();
    lastSentence = text;
    const processedTranslation = await readAloud(text, false);
    addMessage(text, 'user', 'Caller (mic)', processedTranslation !== text ? processedTranslation : null);
  };
  recognition.onstart = () => { isListening = true; setStatus('listening'); listenBtn.innerHTML = '⏹ Stop Listening'; listenBtn.className = 'btn danger'; };
  recognition.onend   = () => { isListening = false; setStatus(isSelfMuted ? 'muted' : 'idle'); listenBtn.innerHTML = '<span>🎤</span> Start Listening'; listenBtn.className = 'btn primary'; };
  recognition.onerror = e => console.warn('Local recognition tracking error', e);
}

// ── Remote Track Setup ──
let remoteRecognition;
try { remoteRecognition = new Recog(); remoteRecognition.continuous = true; remoteRecognition.interimResults = false; }
catch(e) { remoteRecognition = null; }

if (remoteRecognition) {
  remoteRecognition.onresult = async e => {
    const text = e.results[e.results.length-1][0].transcript.trim();
    const processedTranslation = await readAloud(text, true);
    addMessage(text, 'other', 'Remote (mic)', processedTranslation !== text ? processedTranslation : null);
    remoteSpeakDot.className = 'dot active-blue';
    setTimeout(() => remoteSpeakDot.className = 'dot', 1000);
  };
  remoteRecognition.onstart = () => { remoteListenDot.className = 'dot active-green'; remoteStartBtn.textContent = '● Listening…'; };
  remoteRecognition.onend   = () => { remoteListenDot.className = 'dot'; remoteStartBtn.textContent = '▶ Start Remote Mic'; };
}

function startListening() {
  if (!recognition) { addMessage('SpeechRecognition setup failed or not supported in this browser environment.', 'system'); return; }
  if (isListening) { recognition.stop(); }
  else { recognition.lang = 'en-US'; try { recognition.start(); } catch(e) { recognition.stop(); } }
}

function handleCallModeToggle() {
  remoteStartBtn.disabled = !callModeToggle.checked;
  if(!callModeToggle.checked) stopRemoteListening();
}

function startRemoteListening() {
  if (!remoteRecognition) { addMessage('Remote pipeline microphone interface tracking is currently unavailable.', 'system'); return; }
  remoteRecognition.lang = 'en-US';
  try { remoteRecognition.start(); } catch(e) { console.warn(e); }
}
function stopRemoteListening() { try { remoteRecognition && remoteRecognition.stop(); } catch(e) {} }

// ── Input Message Execution ──
async function speakReply() {
  const text = replyInput.value.trim();
  if (!text) return;
  replyInput.value = '';
  const processedTranslation = await readAloud(text, false);
  addMessage(text, 'user', 'You', processedTranslation !== text ? processedTranslation : null);
  lastSentence = text;
}
function quickReply(msg) { replyInput.value = msg; speakReply(); }

async function sendRemoteTyped() {
  const text = remoteTextInput.value.trim();
  if (!text) return;
  remoteTextInput.value = '';
  const processedTranslation = await readAloud(text, true); 
  addMessage(text, 'other', 'Remote', processedTranslation !== text ? processedTranslation : null);
  remoteSpeakDot.className = 'dot active-blue';
  setTimeout(() => remoteSpeakDot.className = 'dot', 800);
}
function sendRemoteQuick(msg) { remoteTextInput.value = msg; sendRemoteTyped(); }

function replayLast() {
  if (lastSentence) readAloud(lastSentence, false);
  else addMessage('Nothing inside local cache line to replay yet.', 'system');
}

// ── Master Audio Flags ──
function toggleMute() {
  isSelfMuted = !isSelfMuted;
  if (isSelfMuted) {
    if('speechSynthesis' in window) window.speechSynthesis.cancel();
    muteBtn.innerHTML = '🔊 Unmute Self';
    muteBtn.className = 'btn success';
    muteInfo.classList.add('show');
    setStatus('muted');
  } else {
    muteBtn.innerHTML = '🔇 Mute Self';
    muteBtn.className = 'btn danger';
    muteInfo.classList.remove('show');
    setStatus(isListening ? 'listening' : 'idle');
  }
}

function toggleLargeText() { chatBox.classList.toggle('large-text'); }
function toggleTheme() { document.body.classList.toggle('light-mode'); }

function exportChat() {
  let out = 'VoiceBridge AI — Integrated Logs Export\n=======================================\n\n';
  chatBox.querySelectorAll('.msg-row').forEach(row => {
    const who = row.querySelector('.msg-who')?.textContent || '';
    const txt = row.querySelector('.bubble')?.textContent || '';
    const ts  = row.querySelector('.bubble-meta')?.textContent || '';
    const tr  = row.querySelector('.translated-label')?.textContent || '';
    if (txt) out += `[${ts}] ${who}: ${txt}${tr ? '\n  ' + tr : ''}\n`;
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([out], {type:'text/plain'}));
  a.download = 'voicebridge_translated_log_' + Date.now() + '.txt';
  a.click();
}

// ── Profile Presets Mapping ──
function applyProfile(profileType) {
  document.querySelectorAll('.profile-card').forEach(card => card.classList.remove('active'));
  profileSelect.value = profileType;
  
  const activeCard = document.getElementById('pc-' + profileType);
  if (activeCard) activeCard.classList.add('active');

  if (profileType === 'deaf') {
    isDeafMode = true;
    isSelfMuted = false;
    if (isListening) startListening(); 
    chatBox.classList.remove('large-text');
    addMessage('Deaf Profile Active: Speech generation muted. Output restricted to visual layout translation logs.', 'system');
  } 
  else if (profileType === 'mute') {
    isDeafMode = false;
    isSelfMuted = false;
    if (!isSelfMuted) toggleMute(); 
    chatBox.classList.remove('large-text');
    addMessage('Mute Profile Active: Outbound audio tracking disabled. Audio streams processed safely.', 'system');
  } 
  else if (profileType === 'vis') {
    isDeafMode = false;
    if (isSelfMuted) toggleMute();
    chatBox.classList.add('large-text');
    addMessage('Visual Accessibility Profile Active: Text scaling maximized. Audio updates fully on.', 'system');
  } 
  else {
    isDeafMode = false;
    isSelfMuted = true;
    toggleMute(); 
    chatBox.classList.remove('large-text');
    addMessage('Accessibility profiles cleared. Default settings restored.', 'system');
  }
}