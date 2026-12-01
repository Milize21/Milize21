import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("sky");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf6d7ae, 8, 28);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 80);
camera.position.set(0, 1.4, 8);

scene.add(new THREE.HemisphereLight(0xfff1d2, 0x8c6239, 1.15));
const sunLight = new THREE.DirectionalLight(0xffc56a, 1.4);
sunLight.position.set(-4, 4, 2);
scene.add(sunLight);

const sun = new THREE.Mesh(
  new THREE.SphereGeometry(1.15, 40, 40),
  new THREE.MeshBasicMaterial({ color: 0xffd56a })
);
sun.position.set(-3.2, 2.4, -6);
scene.add(sun);
const glow = new THREE.Mesh(
  new THREE.SphereGeometry(1.7, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: 0.28 })
);
glow.position.copy(sun.position);
scene.add(glow);

function hill(x, z, radius, color) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 18),
    new THREE.MeshStandardMaterial({ color, roughness: 1 })
  );
  mesh.position.set(x, -radius * 0.72, z);
  mesh.scale.y = 0.45;
  scene.add(mesh);
}
hill(-6, -4, 4.2, 0x6b4a32);
hill(5.5, -5, 5, 0x8c6239);
hill(0.4, -7, 6.5, 0x5c4030);

const dustCount = 700;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i += 1) {
  dustPos[i * 3] = (Math.random() - 0.5) * 22;
  dustPos[i * 3 + 1] = Math.random() * 8;
  dustPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
}
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(
  dustGeo,
  new THREE.PointsMaterial({ color: 0xfff6df, size: 0.035, transparent: true, opacity: 0.85 })
);
scene.add(dust);

const pointer = { x: 0, y: 0 };
window.addEventListener("pointermove", (event) => {
  pointer.x = event.clientX / window.innerWidth - 0.5;
  pointer.y = event.clientY / window.innerHeight - 0.5;
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  const stageWidth = stageCanvas.clientWidth || width;
  const stageHeight = stageCanvas.clientHeight || 420;
  stageCamera.aspect = stageWidth / stageHeight;
  stageCamera.updateProjectionMatrix();
  stageRenderer.setSize(stageWidth, stageHeight, false);
}
window.addEventListener("resize", resize);

const clock = new THREE.Clock();
const stageCanvas = document.getElementById("stage");
const stageRenderer = new THREE.WebGLRenderer({ canvas: stageCanvas, antialias: true, alpha: true });
stageRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
stageRenderer.outputColorSpace = THREE.SRGBColorSpace;
const stageScene = new THREE.Scene();
const stageCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
stageCamera.position.set(0, 1.1, 6.2);
stageScene.add(new THREE.HemisphereLight(0xfff4e0, 0x6b4a32, 1.3));
const stageKey = new THREE.DirectionalLight(0xffd27a, 2.2);
stageKey.position.set(3, 5, 4);
stageScene.add(stageKey);
const loaded = [];
const gltfLoader = new GLTFLoader();

function fitModel(root, targetSize, position) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  root.scale.multiplyScalar(targetSize / maxDim);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.x += position.x - center.x;
  root.position.z += position.z - center.z;
  root.position.y += position.y - fitted.min.y;
  stageScene.add(root);
  loaded.push(root);
}

function modelUrl(path) {
  return new URL(path, window.location.href).href;
}

gltfLoader.load(modelUrl("models/desktop_pc/scene.gltf"), (gltf) => {
  fitModel(gltf.scene, 2.5, new THREE.Vector3(1.7, -0.9, 0));
});
gltfLoader.load(modelUrl("models/planet/scene.gltf"), (gltf) => {
  fitModel(gltf.scene, 1.7, new THREE.Vector3(-2.1, 0.15, -0.4));
});
resize();

function frame() {
  requestAnimationFrame(frame);
  const t = clock.getElapsedTime();
  if (!reduced) {
    sun.position.y = 2.25 + Math.sin(t * 0.25) * 0.15;
    glow.position.copy(sun.position);
    dust.rotation.y = t * 0.02;
    camera.position.x += (pointer.x * 1.4 - camera.position.x) * 0.04;
    camera.position.y += (1.4 + pointer.y * -0.4 - camera.position.y) * 0.04;
  }
  camera.lookAt(0, 1.1, 0);
  renderer.render(scene, camera);
  if (!reduced) {
    loaded.forEach((model, index) => {
      model.rotation.y += index === 0 ? 0.004 : 0.003;
    });
  }
  stageCamera.lookAt(0, 0.2, 0);
  stageRenderer.render(stageScene, stageCamera);
}
frame();

const starfield = document.getElementById("starfield");
for (let i = 0; i < 80; i += 1) {
  const star = document.createElement("span");
  star.className = "star";
  star.style.left = `${Math.random() * 100}%`;
  star.style.top = `${Math.random() * 100}%`;
  const size = Math.random() * 2 + 1;
  star.style.width = `${size}px`;
  star.style.height = `${size}px`;
  star.style.opacity = String(Math.random() * 0.5 + 0.3);
  starfield.append(star);
}
for (let i = 0; i < 4; i += 1) {
  const shot = document.createElement("span");
  shot.className = "shoot";
  shot.style.left = `${20 + Math.random() * 70}%`;
  shot.style.top = `${Math.random() * 30}%`;
  shot.style.animationDelay = `${Math.random() * 5}s`;
  starfield.append(shot);
}

const roles = ["Full Stack Developer", "IT Project Manager", "Applied AI", "Work smart. Ship calm."];
const roleNode = document.getElementById("role");
let roleIndex = 0;
let charIndex = 0;
let deleting = false;
function typeRole() {
  const word = roles[roleIndex];
  charIndex += deleting ? -1 : 1;
  roleNode.textContent = word.slice(0, charIndex);
  let delay = deleting ? 42 : 78;
  if (!deleting && charIndex === word.length) {
    delay = 1400;
    deleting = true;
  } else if (deleting && charIndex === 0) {
    deleting = false;
    roleIndex = (roleIndex + 1) % roles.length;
    delay = 280;
  }
  window.setTimeout(typeRole, reduced ? 1200 : delay);
}
typeRole();

const bar = document.getElementById("progress");
window.addEventListener("scroll", () => {
  const height = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = `${height > 0 ? (window.scrollY / height) * 100 : 0}%`;
}, { passive: true });

const menu = document.getElementById("menu");
const links = document.getElementById("links");
menu.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  document.body.classList.toggle("nav-open", open);
  menu.setAttribute("aria-expanded", String(open));
});
links.addEventListener("click", (event) => {
  if (event.target.tagName === "A") {
    links.classList.remove("open");
    document.body.classList.remove("nav-open");
  }
});

const projects = [
  ["YKZ POS", "A production point-of-sale system for Yorukaze, written in TypeScript.", "https://github.com/Milize21/YKZ-POS", "TypeScript"],
  ["NomaX JP Learn", "Japanese study from kana through JLPT N3, with English and Indonesian UI.", "https://github.com/Milize21/JpLearning", "C#"],
  ["Paradise Group Web", "A multi-tenant CMS plus three company sites.", "https://github.com/Milize21/Paradise_group_web", "TypeScript"],
  ["Kerta", "Official portfolio site for Kertanegara Esports.", "https://github.com/Milize21/Kerta", "TypeScript"],
  ["Paradise AI", "A self-hosted AI platform for an internal team.", "https://github.com/Milize21/Paradise_AI_PRJ", "Python"],
  ["Task Tracker", "Work management for Paradise operations.", "https://github.com/Milize21/Paradise-task-tracker", "TypeScript"],
  ["Inventory Paradise", "Stock records for Paradise Perkasa.", "https://github.com/Milize21/Paradise_Inventory-_Management_Systems", "PHP"],
  ["BIA BINUS", "Sentiment analysis of the Prabowo–Gibran inauguration.", "https://github.com/Milize21/BIA_BINUS", "Python"]
];
const grid = document.getElementById("projects");
projects.forEach(([title, copy, href, tag], index) => {
  const card = document.createElement("article");
  card.className = "project";
  card.style.animationDelay = `${index * 0.05}s`;
  const heading = document.createElement("h3");
  heading.textContent = title;
  const text = document.createElement("p");
  text.textContent = copy;
  const meta = document.createElement("span");
  meta.className = "chip";
  meta.textContent = tag;
  const link = document.createElement("a");
  link.className = "more";
  link.href = href;
  link.textContent = "Open repo";
  card.append(heading, text, meta, document.createTextNode(" "), link);
  grid.append(card);
});

const screen = document.getElementById("screen");
const form = document.getElementById("form");
const input = document.getElementById("cmd");
const history = [];
let historyAt = -1;
const game = { mode: null, secret: 0, left: 0, step: 0, score: 0 };
const quiz = [
  { q: "What time of day is this portfolio?", choices: ["midnight neon", "senja, golden hour", "noon office white"], answer: 1 },
  { q: "What is Qyra building right now?", choices: ["an FMCG operations platform", "a ramen chain", "an airline"], answer: 0 },
  { q: "How far does NomaX JP Learn go?", choices: ["JLPT N5 only", "JLPT N3", "JLPT N1 plus a sword"], answer: 1 }
];
const fortunes = [
  ["Great luck", "Finish one real ticket before opening a new idea."],
  ["Good luck", "The bug is small. The meeting can be shorter."],
  ["Luck", "A calm afternoon beats a loud all-nighter."],
  ["Small luck", "Write the note down. Future you is busy."],
  ["Bad luck", "Do not force-push at sunset. Read the diff first."]
];

function say(text) {
  String(text).split("\n").forEach((line) => {
    const row = document.createElement("p");
    row.textContent = line;
    screen.append(row);
  });
  screen.scrollTop = screen.scrollHeight;
}
function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
function playHand(word) {
  const map = { rock: "rock", paper: "paper", scissors: "scissors" };
  const you = map[word];
  if (!you) return "Use: janken rock | paper | scissors";
  const cpu = pick(["rock", "paper", "scissors"]);
  const win = (you === "rock" && cpu === "scissors") || (you === "scissors" && cpu === "paper") || (you === "paper" && cpu === "rock");
  const verdict = you === cpu ? "Draw. The sun stays where it is." : win ? "You win. The light gets a little warmer." : "Qyra wins. It was Math.random, wearing a sunset.";
  return `You: ${you}\nQyra: ${cpu}\n${verdict}`;
}
function startGuess() {
  game.mode = "guess";
  game.secret = 1 + Math.floor(Math.random() * 9);
  game.left = 3;
  return "A number from 1 to 9 is hidden. Three guesses. Type the number.";
}
function takeGuess(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 9) return "Use a whole number from 1 to 9.";
  game.left -= 1;
  if (n === game.secret) { game.mode = null; return `Correct. It was ${game.secret}.`; }
  if (game.left === 0) { const secret = game.secret; game.mode = null; return `Out of guesses. It was ${secret}.`; }
  return `${n < game.secret ? "Too low." : "Too high."} Left: ${game.left}.`;
}
function askQuiz() {
  const item = quiz[game.step];
  return `${item.q}\n${item.choices.map((choice, i) => `${i + 1}. ${choice}`).join("\n")}\nType 1, 2, or 3.`;
}
function startQuiz() { game.mode = "quiz"; game.step = 0; game.score = 0; return askQuiz(); }
function takeQuiz(raw) {
  const n = Number(raw);
  if (![1, 2, 3].includes(n)) return "Answer with 1, 2, or 3.";
  const item = quiz[game.step];
  const good = n - 1 === item.answer;
  if (good) game.score += 1;
  const note = good ? "Correct." : `Not that one. It was: ${item.choices[item.answer]}.`;
  game.step += 1;
  if (game.step >= quiz.length) {
    const score = game.score;
    game.mode = null;
    return `${note}\nScore ${score}/${quiz.length}.`;
  }
  return `${note}\n\n${askQuiz()}`;
}
function helpText() {
  return ["help", "whoami", "skills", "projects", "contact", "social", "omikuji", "janken rock | paper | scissors", "guess", "quiz", "tea", "clear"].join("\n");
}
function answer(line) {
  const lower = line.trim().toLowerCase();
  if (!lower) return "";
  if (game.mode === "guess" && /^\d+$/.test(lower)) return takeGuess(lower);
  if (game.mode === "quiz" && /^[123]$/.test(lower)) return takeQuiz(lower);
  const [cmd, ...rest] = lower.split(/\s+/);
  switch (cmd) {
    case "help": return helpText();
    case "whoami": return "Qyra\nFull stack developer and IT project manager.\nWork smart: a real system, used by real people.";
    case "skills": return "C#, .NET, Node, PHP, Vue, React, Next, TypeScript, Flutter, Python, SQL, Docker.";
    case "work":
    case "projects": return projects.map(([title]) => title).join("\n");
    case "contact": return "Email: bintangeko2120@gmail.com";
    case "social": return "GitHub: https://github.com/Milize21";
    case "omikuji": { const slip = pick(fortunes); return `${slip[0]}\n${slip[1]}`; }
    case "janken": return playHand(rest.join(" "));
    case "guess": return startGuess();
    case "quiz": return startQuiz();
    case "tea": return "Tea, poured. One task after this, then the light can go.";
    case "sudo": return "Qyra declines. Root is not part of a calm evening.";
    case "clear": screen.replaceChildren(); return "";
    case "milize":
    case "milize21": return "The name on this page is Qyra. The GitHub login stays, so the profile does not move.";
    default: return `Unknown command: ${cmd}\nType help.`;
  }
}
function run(line) {
  if (line.trim()) {
    history.push(line);
    historyAt = history.length;
    say(`qyra@senja:~$ ${line}`);
  }
  const out = answer(line);
  if (out) say(out);
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const line = input.value;
  input.value = "";
  run(line);
});
input.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp" && historyAt > 0) {
    historyAt -= 1;
    input.value = history[historyAt] || "";
  } else if (event.key === "ArrowDown") {
    historyAt = Math.min(history.length, historyAt + 1);
    input.value = history[historyAt] || "";
  }
});
document.getElementById("quick").addEventListener("click", (event) => {
  const command = event.target.dataset.cmd;
  if (!command) return;
  run(command);
  input.focus();
});
say("Senja terminal is open.\nType help.");
