// ======================================
// SELECT HTML ELEMENTS
// ======================================

const holes = document.querySelectorAll(".hole");
const faces = document.querySelectorAll(".face");

const scoreDisplay = document.getElementById("score");
const highScoreDisplay = document.getElementById("high-score");
const timerDisplay = document.getElementById("timer");
const timerBar = document.getElementById("timer-bar");

const startButton = document.getElementById("start-button");
const soundButton = document.getElementById("sound-button");
const difficultySelect = document.getElementById("difficulty");
const finalMessage = document.getElementById("final-message");

// ======================================
// GAME VARIABLES
// ======================================

let score = 0;
let timeLeft = 30;
let gameActive = false;
let soundEnabled = true;
let countdown;
let popInterval;
let lastHole = -1;
let difficulty = difficultySelect.value;
let audioContext;
let highScore = 0;

// Difficulty speeds in milliseconds

const difficultySettings = {
  easy: 1200,
  medium: 800,
  hard: 450,
};

// ======================================
// HIGH SCORE SYSTEM
// ======================================

// Load the high score for each difficulty

function loadHighScore() {
  highScore = Number(localStorage.getItem(`facebomp-${difficulty}`)) || 0;

  highScoreDisplay.textContent = highScore;
}

// Save a new high score

function updateHighScore() {
  if (score > highScore) {
    highScore = score;

    localStorage.setItem(`facebomp-${difficulty}`, highScore);

    highScoreDisplay.textContent = highScore;
  }
}

loadHighScore();

// Change difficulty

difficultySelect.addEventListener("change", function () {
  difficulty = difficultySelect.value;
  loadHighScore();
});

// ======================================
// SOUND EFFECTS
// ======================================

// Generate arcade sounds without audio files

function playTone(frequency, duration, type = "sine", delay = 0) {
  if (!soundEnabled) return;

  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = audioContext.currentTime + delay;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gain.gain.setValueAtTime(0.12, startTime);

    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  } catch (error) {
    console.log("Audio unavailable:", error);
  }
}

// Successful hit sound

function hitSound() {
  playTone(600, 0.1, "triangle");
  playTone(1000, 0.12, "triangle", 0.06);
}

// Game start sound

function startSound() {
  playTone(400, 0.15, "square");
  playTone(600, 0.15, "square", 0.15);
  playTone(800, 0.2, "square", 0.3);
}

// Countdown warning sound

function warningSound() {
  playTone(450, 0.15, "square");
}

// Game over sound

function gameOverSound() {
  playTone(700, 0.2, "triangle");
  playTone(500, 0.2, "triangle", 0.2);
  playTone(300, 0.4, "triangle", 0.4);
}

// Toggle sound on and off

soundButton.addEventListener("click", function () {
  soundEnabled = !soundEnabled;

  soundButton.textContent = soundEnabled ? "Sound: ON" : "Sound: OFF";

  if (soundEnabled) {
    playTone(700, 0.1);
  }
});

// ======================================
// RANDOM POPPING FACE
// ======================================

function popFace() {
  if (!gameActive) return;

  // Hide all previous faces

  holes.forEach((hole) => {
    hole.classList.remove("active", "hit");
    hole.dataset.hit = "false";
  });

  let randomHole;

  // Prevent the same hole appearing twice in a row

  do {
    randomHole = Math.floor(Math.random() * holes.length);
  } while (randomHole === lastHole);

  lastHole = randomHole;

  holes[randomHole].classList.add("active");
}

// ======================================
// FLOATING POINT ANIMATION
// ======================================

function showFloatingPoint(hole) {
  const point = document.createElement("span");

  point.classList.add("floating-point");
  point.textContent = "+1";

  hole.appendChild(point);

  setTimeout(function () {
    point.remove();
  }, 600);
}

// ======================================
// HANDLE PLAYER CLICKS
// ======================================

faces.forEach((face) => {
  face.addEventListener("click", function () {
    const hole = face.parentElement;

    // Only award points for an active,
    // previously unclicked face

    if (
      !gameActive ||
      !hole.classList.contains("active") ||
      hole.dataset.hit === "true"
    ) {
      return;
    }

    hole.dataset.hit = "true";

    // Increase the score

    score++;
    scoreDisplay.textContent = score;

    // Update high score

    updateHighScore();

    // Play sound and animations

    hitSound();
    showFloatingPoint(hole);

    hole.classList.add("hit");

    // Hide the face after its hit animation

    setTimeout(function () {
      if (hole.dataset.hit === "true") {
        hole.classList.remove("active", "hit");
      }
    }, 250);
  });
});

// ======================================
// UPDATE COUNTDOWN TIMER
// ======================================

function updateTimer() {
  timerDisplay.textContent = timeLeft;

  const percentage = (timeLeft / 30) * 100;

  timerBar.style.width = `${percentage}%`;

  // Activate warning during final five seconds

  if (timeLeft <= 5 && timeLeft > 0) {
    timerDisplay.classList.add("warning");
    timerBar.classList.add("warning");

    warningSound();
  }
}

// ======================================
// START GAME
// ======================================

function startGame() {
  if (gameActive) return;

  difficulty = difficultySelect.value;

  score = 0;
  timeLeft = 30;
  lastHole = -1;
  gameActive = true;

  scoreDisplay.textContent = score;
  timerDisplay.textContent = timeLeft;

  finalMessage.textContent = "";
  finalMessage.classList.remove("show");

  timerDisplay.classList.remove("warning");
  timerBar.classList.remove("warning");

  timerBar.style.width = "100%";

  startButton.disabled = true;
  startButton.textContent = "Game Running...";

  difficultySelect.disabled = true;

  holes.forEach((hole) => {
    hole.classList.remove("active", "hit");
    hole.dataset.hit = "false";
  });

  loadHighScore();

  startSound();

  popFace();

  // Set speed based on selected difficulty

  popInterval = setInterval(popFace, difficultySettings[difficulty]);

  // Begin countdown

  countdown = setInterval(function () {
    timeLeft--;

    updateTimer();

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

// ======================================
// END GAME
// ======================================

function endGame() {
  gameActive = false;

  clearInterval(countdown);
  clearInterval(popInterval);

  holes.forEach((hole) => {
    hole.classList.remove("active", "hit");
    hole.dataset.hit = "false";
  });

  timerDisplay.classList.remove("warning");

  gameOverSound();

  finalMessage.textContent = `Game Over! Final Score: ${score} | High Score: ${highScore}`;

  finalMessage.classList.add("show");

  startButton.disabled = false;
  startButton.textContent = "Play Again";

  difficultySelect.disabled = false;
}

// ======================================
// START BUTTON EVENT
// ======================================

startButton.addEventListener("click", startGame);
