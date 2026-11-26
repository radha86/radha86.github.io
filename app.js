const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(resolve => setTimeout(resolve, reducedMotion ? 0 : ms));

/* ---------- Light / dark theme (follows the system until the visitor chooses) ---------- */
const themeToggle = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const prefersDark = matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => root.dataset.theme || (prefersDark.matches ? 'dark' : 'light');

function syncThemeUi() {
  const theme = currentTheme();
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  themeMeta.setAttribute('content', theme === 'dark' ? '#160f1f' : '#fdf7fb');
}

themeToggle.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.theme = next; syncThemeUi(); };
  try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
  themeToggle.classList.remove('is-switching');
  void themeToggle.offsetWidth; // restart the icon animation
  themeToggle.classList.add('is-switching');
  // Where supported, the new theme opens as a circle from the button.
  if (document.startViewTransition && !reducedMotion) {
    const box = themeToggle.getBoundingClientRect();
    root.style.setProperty('--vt-x', (box.left + box.width / 2) + 'px');
    root.style.setProperty('--vt-y', (box.top + box.height / 2) + 'px');
    document.startViewTransition(apply);
  } else {
    apply();
  }
});
prefersDark.addEventListener('change', syncThemeUi);
syncThemeUi();

/* ---------- Chapter dock: highlight the chapter in view ---------- */
const dockLinks = [...document.querySelectorAll('.dock a')];
if ('IntersectionObserver' in window) {
  const chapterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    dockLinks.forEach(link => link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(section => chapterObserver.observe(section));
}

/* ==========================================================================
   00 · Ask: a tiny keyword retriever over resume "chunks".
   Suggested questions have hand-written answers; anything typed is answered
   with the best-matching chunk. Nothing is generated.
   ========================================================================== */
const chunks = [
  { id: 'cognizant', go: '#training-log', label: 'Cognizant', text: 'Programmer Analyst Trainee at Cognizant Technology since April 2026, working on the Corbion (Purac) project with SAP.', keys: ['cognizant', 'sap', 'current', 'currently', 'now', 'today', 'job', 'corbion', 'purac', 'trainee', 'present', 'company', 'role', 'working'] },
  { id: 'cognizant-training', go: '#training-log', label: 'Cognizant training', text: 'At Cognizant she completed training in Python, SQL and SAP.', keys: ['training', 'python', 'sql', 'sap', 'cognizant'] },
  { id: 'target', go: '#training-log', label: 'Target', text: 'Software Developer Apprentice at Target Corporation (Aug 2025 to Feb 2026), working on Java, Spring Boot and Apache Kafka services for real-time data processing, APIs and message-driven architectures.', keys: ['target', 'java', 'spring boot', 'spring', 'kafka', 'backend', 'api', 'apis', 'apprentice', 'apprenticeship', 'real-time', 'microservices', 'message', 'services'] },
  { id: 'target-team', go: '#training-log', label: 'Target team', text: 'At Target she worked in the Order Management Team (GOM-Core Commerce) with Git and Jira, using Agile and CI/CD practices.', keys: ['git', 'jira', 'agile', 'ci/cd', 'cicd', 'team', 'order', 'commerce'] },
  { id: 'cloudfabrix', go: '#training-log', label: 'Cloud Fabrix', text: 'SDE Intern at Cloud Fabrix (Nov 2024 to Jan 2025): built a CPU-optimized RAG-based LLM bot that answers dashboard queries and generates structured JSON UI configurations.', keys: ['rag', 'llm', 'bot', 'chatbot', 'cloud fabrix', 'fabrix', 'intern', 'internship', 'ai', 'json', 'genai', 'generative'] },
  { id: 'cloudfabrix-tuning', go: '#training-log', label: 'Retrieval tuning', text: 'She fine-tuned retrieval pipelines to reduce hallucinations and improve accuracy using Python, PyTorch, Hugging Face and LangChain.', keys: ['pytorch', 'hugging face', 'huggingface', 'langchain', 'hallucination', 'hallucinations', 'retrieval', 'fine-tuned', 'python'] },
  { id: 'rooman', go: '#training-log', label: 'Rooman', text: 'AI & ML Engineer Intern at Rooman Technologies (Sep 2024 to Mar 2025): built an ensemble model for diabetes prediction with 99% accuracy, on projects in collaboration with IBM.', keys: ['ml', 'machine learning', 'ai', 'diabetes', 'model', 'models', 'ibm', 'rooman', 'accuracy', 'ensemble', 'data science'] },
  { id: 'paper', go: '#paper', label: 'Paper', text: 'She published “Medical RAG Based on Meditron LLM” in IRJMETS in June 2025.', keys: ['paper', 'research', 'publication', 'published', 'publish', 'journal', 'irjmets', 'meditron', 'medical'] },
  { id: 'meditron', go: '#experiments', label: 'Medical RAG project', text: 'Her Medical RAG project uses Meditron LLM with vector search, LangChain, FastAPI, PostgreSQL and embedding models for clinical decision support.', keys: ['medical', 'rag', 'meditron', 'fastapi', 'postgresql', 'postgres', 'langchain', 'vector', 'embedding', 'healthcare', 'project'] },
  { id: 'events', go: '#experiments', label: 'Event Management', text: 'She built an Event Management System with Java, Spring Boot, Kafka, TypeScript and PostgreSQL, with CI/CD and JUnit testing.', keys: ['event', 'events', 'kafka', 'java', 'spring boot', 'typescript', 'postgresql', 'junit', 'testing', 'project', 'backend'] },
  { id: 'banking', go: '#experiments', label: 'Core Banking', text: 'She built a Core Banking System for accounts, transactions and loans using HTML, CSS, JavaScript and MySQL.', keys: ['banking', 'bank', 'mysql', 'javascript', 'html', 'css', 'loan', 'loans', 'project', 'web'] },
  { id: 'emotion', go: '#playground', label: 'Emotion recognition', text: 'Her Image Recognition with Emotions project detects happiness, sadness, anger and surprise from faces using deep learning, DeepFace and OpenCV.', keys: ['image', 'emotion', 'emotions', 'deepface', 'opencv', 'deep learning', 'vision', 'face', 'faces', 'project'] },
  { id: 'fraud', go: '#experiments', label: 'Fraud detection', text: 'Her Credit Card Fraud Detection model reached 95% accuracy in identifying fraudulent transactions.', keys: ['fraud', 'credit card', 'classification', 'accuracy', 'project', 'ml', 'machine learning'] },
  { id: 'education', go: '#paper', label: 'Education', text: 'B.E. (Honours) in Computer Science and Engineering from Poojya Doddappa Appa College of Engineering, Kalaburagi (2021 to 2025), with a 9.20 CGPA.', keys: ['study', 'studied', 'education', 'college', 'degree', 'university', 'cgpa', 'gpa', 'engineering', 'graduate', 'graduated', 'school', 'be', 'b.e'] },
  { id: 'certs', go: '#paper', label: 'Certifications', text: 'Certifications: Azure AI Training (Honeywell & ICT Academy), Data Analytics with Python (NPTEL), AI & Data Science (Infosys Springboard) and JavaScript (Pearson).', keys: ['certification', 'certifications', 'certificate', 'certified', 'azure', 'nptel', 'infosys', 'pearson', 'course', 'courses'] },
  { id: 'skills', go: '#skills', label: 'Skills', text: 'Her skills include Python, Java, Spring, Hibernate, JPA, REST APIs, SQL, MySQL, PostgreSQL, MongoDB, SAP, Git, Gradle, Maven and Jira.', keys: ['skills', 'skill', 'stack', 'know', 'tools', 'database', 'databases', 'mongodb', 'hibernate', 'jpa', 'gradle', 'maven', 'languages', 'tech'] },
  { id: 'contact', go: '#contact', label: 'Contact', text: 'Email: radhasangshetty67@gmail.com. She is also on LinkedIn (radha-sangshetty) and GitHub (radha86).', keys: ['contact', 'email', 'mail', 'reach', 'hire', 'hiring', 'linkedin', 'github', 'talk', 'connect'] },
  { id: 'location', go: '#model-card', label: 'Location', text: 'She is based in Bengaluru, India.', keys: ['where', 'location', 'based', 'city', 'bengaluru', 'bangalore', 'india', 'live', 'lives'] }
];

const intents = {
  now: {
    question: 'What is she working on now?',
    answer: 'Right now Radha is a Programmer Analyst Trainee at Cognizant in Bengaluru. She finished training in Python, SQL and SAP, and works on the Corbion (Purac) project using SAP.',
    sources: ['cognizant', 'cognizant-training', 'location']
  },
  ai: {
    question: 'Show me her AI work',
    answer: 'Quite a lot! She published a paper on a medical RAG system built with Meditron LLM, built a RAG-based LLM bot at Cloud Fabrix, and trained models for diabetes prediction (99% accuracy) and fraud detection (95% accuracy).',
    sources: ['paper', 'cloudfabrix', 'rooman']
  },
  backend: {
    question: 'Has she built backend systems?',
    answer: 'Yes. At Target she worked on Java, Spring Boot and Apache Kafka services for real-time data processing, including APIs and message-driven architectures. She also built an event management system with Kafka and PostgreSQL.',
    sources: ['target', 'events', 'target-team']
  },
  study: {
    question: 'Where did she study?',
    answer: 'She has a B.E. (Honours) in Computer Science and Engineering from Poojya Doddappa Appa College of Engineering, Kalaburagi (2021 to 2025), with a 9.20 CGPA. She also holds four certifications.',
    sources: ['education', 'certs', 'paper']
  },
  contact: {
    question: 'How do I contact her?',
    answer: 'Email works best: radhasangshetty67@gmail.com. She is also on LinkedIn and GitHub, linked in the last chapter.',
    sources: ['contact', 'location', 'cognizant']
  }
};

const chunkById = Object.fromEntries(chunks.map(chunk => [chunk.id, chunk]));
document.querySelector('.chunk-count').textContent = chunks.length;

// Score each chunk by how many of its keywords appear in the question.
function retrieve(question) {
  const text = ' ' + question.toLowerCase().replace(/[^a-z0-9./+ -]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const words = new Set(text.trim().split(' ').map(word => word.replace(/[.?!,]+$/, '')));
  return chunks
    .map(chunk => {
      let score = 0;
      chunk.keys.forEach(key => {
        if (key.includes(' ')) { if (text.includes(' ' + key + ' ') || text.includes(key)) score += 2; }
        else if (words.has(key) || words.has(key + 's')) score += 1;
      });
      return { chunk, score };
    })
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(result => result.chunk);
}

const chat = document.getElementById('chat');
const consoleState = document.querySelector('.console-state');
const steps = [...document.querySelectorAll('.pipeline li')];
const heroBuddy = document.querySelector('.console .buddy');
const askForm = document.getElementById('ask-form');
const askInput = document.getElementById('ask-input');
const askControls = [...document.querySelectorAll('.suggest, .ask-btn')];
let busy = false;

function addMessage(kind, text) {
  const message = document.createElement('p');
  message.className = 'msg msg-' + kind;
  message.textContent = text;
  chat.appendChild(message);
  // Keep the chat short.
  while (chat.children.length > 7) chat.firstElementChild.remove();
  chat.scrollTop = chat.scrollHeight;
  return message;
}

function setStep(index) {
  steps.forEach((step, i) => {
    step.classList.toggle('is-done', i < index);
    step.classList.toggle('is-active', i === index);
  });
}

async function typeInto(element, text) {
  if (reducedMotion) { element.textContent = text; return; }
  element.textContent = '';
  const caret = document.createElement('span');
  caret.className = 'typing-caret';
  element.appendChild(caret);
  for (let i = 0; i < text.length; i += 2) {
    caret.before(text.slice(i, i + 2));
    chat.scrollTop = chat.scrollHeight;
    await wait(14);
  }
  caret.remove();
}

async function ask(question, intentKey) {
  if (busy || !question.trim()) return;
  busy = true;
  askControls.forEach(control => { control.disabled = true; });
  consoleState.dataset.state = 'busy';
  consoleState.textContent = 'searching…';
  heroBuddy.dataset.mood = 'thinking';

  addMessage('user', question);
  const intent = intentKey ? intents[intentKey] : null;
  const found = intent ? intent.sources.map(id => chunkById[id]) : retrieve(question);

  setStep(0); await wait(450);
  setStep(1); await wait(750);
  setStep(2); await wait(500);
  setStep(3);

  const reply = addMessage('bot', '');
  let answer;
  if (intent) answer = intent.answer;
  else if (found.length) answer = 'Here’s what her resume says: ' + found[0].text;
  else answer = 'I couldn’t find that in her resume. Try asking about her work, projects, skills, paper or education.';
  await typeInto(reply, answer);

  if (found.length) {
    const sources = document.createElement('span');
    sources.className = 'sources';
    sources.innerHTML = '<span>retrieved from</span>';
    found.forEach(chunk => {
      const link = document.createElement('a');
      link.href = chunk.go;
      link.textContent = chunk.label;
      sources.appendChild(link);
    });
    reply.appendChild(sources);
    chat.scrollTop = chat.scrollHeight;
  }

  setStep(4);
  heroBuddy.dataset.mood = found.length ? 'happy' : 'sad';
  consoleState.dataset.state = 'idle';
  consoleState.textContent = found.length ? 'answered' : 'no match';
  askControls.forEach(control => { control.disabled = false; });
  busy = false;
}

document.querySelectorAll('.suggest').forEach(button => button.addEventListener('click', () => ask(button.textContent, button.dataset.intent)));
askForm.addEventListener('submit', event => {
  event.preventDefault();
  const question = askInput.value;
  askInput.value = '';
  ask(question);
});

/* ---------- 03 · Flip cards ---------- */
document.querySelectorAll('.flip').forEach(card => card.addEventListener('click', () => {
  card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true'));
}));

/* ---------- 04 · Playground moods ---------- */
const stage = document.querySelector('.stage');
const bigBuddy = document.querySelector('.buddy-big');
const moodButtons = [...document.querySelectorAll('.mood')];
const moodReadout = document.querySelector('.mood-readout b');
const scanMood = document.querySelector('.scan-mood');

moodButtons.forEach(button => button.addEventListener('click', async () => {
  const mood = button.dataset.mood;
  moodButtons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  stage.classList.remove('is-scanning');
  void stage.offsetWidth; // restart the scan animation
  stage.classList.add('is-scanning');
  scanMood.textContent = 'scanning…';
  bigBuddy.dataset.mood = mood;
  await wait(800);
  moodReadout.textContent = mood;
  scanMood.textContent = mood;
}));

/* ---------- 05 · Skills: hover a skill to light up its neighbours ---------- */
const space = document.querySelector('.space');
space.querySelectorAll('.cluster li').forEach(skill => {
  const cluster = skill.closest('.cluster');
  const on = () => { space.classList.add('is-focus'); cluster.classList.add('is-hot'); skill.classList.add('is-hot'); };
  const off = () => { space.classList.remove('is-focus'); cluster.classList.remove('is-hot'); skill.classList.remove('is-hot'); };
  skill.addEventListener('pointerenter', on);
  skill.addEventListener('pointerleave', off);
  skill.addEventListener('focus', on);
  skill.addEventListener('blur', off);
});

/* ---------- 06 · Certificates: tap to fan out on touch screens ---------- */
const certStack = document.querySelector('.cert-stack');
certStack.addEventListener('click', () => certStack.classList.toggle('is-open'));

/* ---------- 07 · Copy email ---------- */
const copyButton = document.querySelector('.copy-email');
copyButton.addEventListener('click', async () => {
  let copied = false;
  try {
    await navigator.clipboard.writeText(copyButton.dataset.email);
    copied = true;
  } catch (e) {
    // Clipboard blocked: select the visible address so it can be copied by hand.
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('.email-text'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  copyButton.textContent = copied ? 'copied ✓' : 'selected';
  setTimeout(() => { copyButton.textContent = 'copy'; }, 2000);
});

/* ---------- Scroll: progress bar and the training bar ---------- */
const progressBar = document.querySelector('.progress-bar');
const epochs = [...document.querySelectorAll('.epoch')];
const epochList = document.querySelector('.epochs');
const trainFill = document.querySelector('.train-track i');
const trainCount = document.querySelector('.train-count b');
let scrollPending = false;

function onScroll() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.setProperty('--progress', (distance > 0 ? Math.min(100, scrollY / distance * 100) : 0) + '%');

  if (!reducedMotion) {
    const box = epochList.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight * 0.7 - box.top) / box.height));
    trainFill.style.setProperty('--train', (progress * 100).toFixed(1) + '%');
  }
  const seen = epochs.filter(epoch => epoch.getBoundingClientRect().top < innerHeight * 0.7).length;
  trainCount.textContent = reducedMotion ? epochs.length : seen;
  scrollPending = false;
}
window.addEventListener('scroll', () => {
  if (!scrollPending) { scrollPending = true; requestAnimationFrame(onScroll); }
}, { passive: true });
window.addEventListener('resize', onScroll);
onScroll();

/* ---------- Everything below is motion; skipped when the visitor prefers reduced motion ---------- */
if (!reducedMotion) {
  /* Scroll reveal, with groups arriving one after another. */
  if ('IntersectionObserver' in window) {
    document.querySelectorAll('.fact-strip, .flip-grid').forEach(group => {
      [...group.children].forEach((child, index) => {
        child.classList.add('reveal');
        child.style.setProperty('--d', (index * 0.08) + 's');
      });
    });
    // Clusters fly in from the centre of the space, like points settling after training.
    space.querySelectorAll('.cluster').forEach((cluster, index) => {
      cluster.style.setProperty('--d', (0.15 + index * 0.08) + 's');
      const left = parseFloat(cluster.style.getPropertyValue('--x')) || 0;
      const top = parseFloat(cluster.style.getPropertyValue('--y')) || 0;
      cluster.style.setProperty('--fx', (40 - left) * 6 + 'px');
      cluster.style.setProperty('--fy', (40 - top) * 4 + 'px');
    });
    document.body.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }), { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));
  }

  /* Vec's eyes follow the cursor (or the finger). */
  const buddies = [...document.querySelectorAll('.buddy')];
  let lookPending = false, lookX = 0, lookY = 0;
  const look = () => {
    buddies.forEach(buddy => {
      const box = buddy.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const dx = lookX - (box.left + box.width / 2);
      const dy = lookY - (box.top + box.height / 2);
      const length = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, length / 300) * 4;
      buddy.style.setProperty('--px', (dx / length * reach).toFixed(2) + 'px');
      buddy.style.setProperty('--py', (dy / length * reach).toFixed(2) + 'px');
    });
    lookPending = false;
  };
  window.addEventListener('pointermove', event => {
    lookX = event.clientX; lookY = event.clientY;
    if (!lookPending) { lookPending = true; requestAnimationFrame(look); }
  }, { passive: true });

  /* Clicks: a ripple inside buttons, and a burst of stars from the click point. */
  const rippleTargets = '.btn, .suggest, .mood, .dock a, .copy-email';
  const bigBurstTargets = '.btn, .suggest, .mood, .dock a, .theme-toggle, .brand, .flip, .buddy, .copy-email, .ask-btn';

  document.addEventListener('click', event => {
    const keyboard = event.detail === 0;
    const host = event.target.closest(rippleTargets);
    const originBox = (event.target.closest(bigBurstTargets) || event.target).getBoundingClientRect();
    const x = keyboard ? originBox.left + originBox.width / 2 : event.clientX;
    const y = keyboard ? originBox.top + originBox.height / 2 : event.clientY;

    if (host) {
      const box = host.getBoundingClientRect();
      const size = Math.max(box.width, box.height) * 2.2;
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.cssText = `width:${size}px;height:${size}px;left:${x - box.left - size / 2}px;top:${y - box.top - size / 2}px`;
      host.appendChild(ripple);
      setTimeout(() => ripple.remove(), 700);
    }

    const big = Boolean(event.target.closest(bigBurstTargets));
    const count = big ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const distance = (big ? 50 : 26) + Math.random() * (big ? 60 : 30);
      const star = document.createElement('span');
      star.className = 'star';
      star.textContent = '✦';
      star.style.cssText = `left:${x}px;top:${y}px;--size:${10 + Math.random() * (big ? 12 : 7)}px;--dx:${(Math.cos(angle) * distance).toFixed(1)}px;--dy:${(Math.sin(angle) * distance).toFixed(1)}px`;
      document.body.appendChild(star);
      setTimeout(() => star.remove(), 850);
    }
  });
}
