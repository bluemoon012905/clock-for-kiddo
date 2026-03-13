const START_MINUTES = 0;
const MINUTES_PER_DAY = 24 * 60;
const TEST_QUESTION_COUNT = 10;

const screens = {
  menu: document.getElementById("screen-menu"),
  exploration: document.getElementById("screen-exploration"),
  problem: document.getElementById("screen-problem"),
  test: document.getElementById("screen-test"),
};

const appTitle = document.getElementById("app-title");
const navigationButtons = document.querySelectorAll("[data-go-screen]");

const explorationClock = createClock(document.getElementById("exploration-clock"), {
  timeDisplay: document.getElementById("exploration-time"),
});
const problemClock = createClock(document.getElementById("problem-clock"));
const testClock = createClock(document.getElementById("test-clock"));

const explorationButtons = document.querySelectorAll("[data-exploration-minutes]");
const explorationResetButton = document.getElementById("exploration-reset");

const problemForm = document.getElementById("problem-form");
const problemHourInput = document.getElementById("problem-hour");
const problemMinuteInput = document.getElementById("problem-minute");
const problemFeedback = document.getElementById("problem-feedback");
const problemNextButton = document.getElementById("problem-next");

const testQuiz = document.getElementById("test-quiz");
const testForm = document.getElementById("test-form");
const testHourInput = document.getElementById("test-hour");
const testMinuteInput = document.getElementById("test-minute");
const testFeedback = document.getElementById("test-feedback");
const testProgress = document.getElementById("test-progress");
const testTimer = document.getElementById("test-timer");
const testResults = document.getElementById("test-results");
const testAccuracy = document.getElementById("test-accuracy");
const testTotalTime = document.getElementById("test-total-time");
const testSummary = document.getElementById("test-summary");
const testReview = document.getElementById("test-review");
const testRestartButton = document.getElementById("test-restart");

let activeScreen = "menu";
let explorationMinutes = START_MINUTES;
let problemMinutes = randomMinutes();
let testMinutes = randomMinutes();
let testQuestionIndex = 0;
let testCorrectCount = 0;
let testStartTime = 0;
let testElapsedMs = 0;
let testTimerId = null;
let testHistory = [];

function normalizeMinutes(totalMinutes) {
  return ((totalMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

function formatTime(totalMinutes) {
  const normalizedMinutes = normalizeMinutes(totalMinutes);
  const hours24 = Math.floor(normalizedMinutes / 60);
  const minutes = normalizedMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;

  return {
    hours24,
    hours12,
    minutes,
    period,
    time: `${hours12}:${String(minutes).padStart(2, "0")}`,
  };
}

function createClock(container, options = {}) {
  container.innerHTML = "";

  for (let marker = 0; marker < 60; marker += 1) {
    const tick = document.createElement("span");
    tick.className = `marker ${marker % 5 === 0 ? "marker-major" : "marker-minor"}`;
    tick.style.transform = `translate(-50%, -50%) rotate(${marker * 6}deg) translateY(calc(var(--marker-distance) * -1))`;
    container.append(tick);
  }

  for (let hour = 1; hour <= 12; hour += 1) {
    const label = document.createElement("span");
    label.className = "clock-number";
    label.textContent = String(hour);
    label.style.transform = `translate(-50%, -50%) rotate(${hour * 30}deg) translateY(calc(var(--number-distance) * -1)) rotate(${-hour * 30}deg)`;
    container.append(label);
  }

  const hourHand = document.createElement("span");
  hourHand.className = "clock-hand hour-hand";

  const minuteHand = document.createElement("span");
  minuteHand.className = "clock-hand minute-hand";

  const center = document.createElement("span");
  center.className = "clock-center";

  container.append(hourHand, minuteHand, center);

  return {
    container,
    hourHand,
    minuteHand,
    timeDisplay: options.timeDisplay ?? null,
  };
}

function renderClock(clock, totalMinutes) {
  const formatted = formatTime(totalMinutes);
  const minuteRotation = formatted.minutes * 6;
  const hourRotation = (formatted.hours24 % 12) * 30 + formatted.minutes * 0.5;

  clock.hourHand.style.transform = `translate(-50%, -100%) rotate(${hourRotation}deg)`;
  clock.minuteHand.style.transform = `translate(-50%, -100%) rotate(${minuteRotation}deg)`;
  clock.container.setAttribute("aria-label", `${formatted.time} ${formatted.period}`);

  if (clock.timeDisplay) {
    clock.timeDisplay.textContent = formatted.time;
  }

}

function randomMinutes() {
  return Math.floor(Math.random() * MINUTES_PER_DAY);
}

function parseAnswer(hourInput, minuteInput) {
  const rawHour = Number(hourInput.value);
  const rawMinute = Number(minuteInput.value);

  if (!Number.isInteger(rawHour) || rawHour < 1 || rawHour > 12) {
    return { valid: false, message: "Enter an hour from 1 to 12." };
  }

  if (!Number.isInteger(rawMinute) || rawMinute < 0 || rawMinute > 59) {
    return { valid: false, message: "Enter a minute from 0 to 59." };
  }

  return {
    valid: true,
    hours12: rawHour,
    minutes: rawMinute,
  };
}

function clearAnswerForm(form) {
  form.reset();
}

function focusFirstField(input) {
  input.focus();
  input.select?.();
}

function updateTitle(screen) {
  const titles = {
    menu: "Choose how to practice telling time.",
    exploration: "Explore the clock minute by minute.",
    problem: "Read one clock and type the time.",
    test: "Finish 10 clock questions as accurately as you can.",
  };

  appTitle.textContent = titles[screen];
}

function showScreen(screen) {
  activeScreen = screen;
  updateTitle(screen);

  Object.entries(screens).forEach(([key, element]) => {
    const isActive = key === screen;
    element.hidden = !isActive;
    element.classList.toggle("is-active", isActive);
  });

  if (screen === "exploration") {
    renderExploration();
  }

  if (screen === "problem") {
    startProblem();
  }

  if (screen === "test") {
    startTest();
  } else {
    stopTestTimer();
  }
}

function renderExploration() {
  renderClock(explorationClock, explorationMinutes);
}

function startProblem() {
  problemMinutes = randomMinutes();
  renderClock(problemClock, problemMinutes);
  problemFeedback.textContent = "";
  problemFeedback.className = "feedback";
  clearAnswerForm(problemForm);
  focusFirstField(problemHourInput);
}

function showProblemFeedback(message, isCorrect) {
  problemFeedback.textContent = message;
  problemFeedback.className = `feedback ${isCorrect ? "is-correct" : "is-incorrect"}`;
}

function startTest() {
  testQuestionIndex = 0;
  testCorrectCount = 0;
  testElapsedMs = 0;
  testHistory = [];
  testStartTime = performance.now();
  testResults.hidden = true;
  testQuiz.hidden = false;
  testFeedback.textContent = "";
  testFeedback.className = "feedback";
  testReview.innerHTML = "";
  clearAnswerForm(testForm);
  updateTestQuestion();
  startTestTimer();
  focusFirstField(testHourInput);
}

function updateTestQuestion() {
  testMinutes = randomMinutes();
  renderClock(testClock, testMinutes);
  testProgress.textContent = `Question ${testQuestionIndex + 1} of ${TEST_QUESTION_COUNT}`;
  testFeedback.textContent = "";
  testFeedback.className = "feedback";
  clearAnswerForm(testForm);
}

function startTestTimer() {
  stopTestTimer();
  testTimerId = window.setInterval(() => {
    testElapsedMs = performance.now() - testStartTime;
    testTimer.textContent = `Time: ${formatSeconds(testElapsedMs)}s`;
  }, 100);
}

function stopTestTimer() {
  if (testTimerId) {
    window.clearInterval(testTimerId);
    testTimerId = null;
  }
}

function finishTest() {
  stopTestTimer();
  testElapsedMs = performance.now() - testStartTime;

  const accuracyValue = Math.round((testCorrectCount / TEST_QUESTION_COUNT) * 100);
  testAccuracy.textContent = `Accuracy: ${accuracyValue}%`;
  testTotalTime.textContent = `Time spent: ${formatSeconds(testElapsedMs)}s`;
  testSummary.textContent = `${testCorrectCount} out of ${TEST_QUESTION_COUNT} answers were correct.`;
  renderTestReview();
  testTimer.textContent = `Time: ${formatSeconds(testElapsedMs)}s`;
  testQuiz.hidden = true;
  testResults.hidden = false;
}

function renderTestReview() {
  testReview.innerHTML = testHistory.map((entry) => {
    const statusClass = entry.isCorrect ? "is-correct" : "is-incorrect";
    const statusLabel = entry.isCorrect ? "Correct" : "Incorrect";

    return `
      <article class="review-item ${statusClass}">
        <p class="review-question">Question ${entry.questionNumber}</p>
        <p class="review-line">Your answer: ${entry.answerText}</p>
        <p class="review-line">Correct answer: ${entry.correctText}</p>
        <p class="review-status">${statusLabel}</p>
      </article>
    `;
  }).join("");
}

function formatSeconds(milliseconds) {
  return (milliseconds / 1000).toFixed(1);
}

navigationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showScreen(button.dataset.goScreen);
  });
});

explorationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    explorationMinutes = normalizeMinutes(explorationMinutes + Number(button.dataset.explorationMinutes));
    renderExploration();
  });
});

explorationResetButton.addEventListener("click", () => {
  explorationMinutes = START_MINUTES;
  renderExploration();
});

problemForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const answer = parseAnswer(problemHourInput, problemMinuteInput);

  if (!answer.valid) {
    showProblemFeedback(answer.message, false);
    return;
  }

  const correctTime = formatTime(problemMinutes);
  const isCorrect = answer.hours12 === correctTime.hours12 && answer.minutes === correctTime.minutes;

  if (isCorrect) {
    showProblemFeedback(`Correct. The clock shows ${correctTime.time}.`, true);
  } else {
    showProblemFeedback(`Not quite. The clock shows ${correctTime.time}.`, false);
  }
});

problemNextButton.addEventListener("click", () => {
  startProblem();
});

testForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const answer = parseAnswer(testHourInput, testMinuteInput);

  if (!answer.valid) {
    testFeedback.textContent = answer.message;
    testFeedback.className = "feedback is-incorrect";
    return;
  }

  const correctTime = formatTime(testMinutes);
  const isCorrect = answer.hours12 === correctTime.hours12 && answer.minutes === correctTime.minutes;
  const answerText = `${answer.hours12}:${String(answer.minutes).padStart(2, "0")}`;

  testHistory.push({
    questionNumber: testQuestionIndex + 1,
    answerText,
    correctText: correctTime.time,
    isCorrect,
  });

  if (isCorrect) {
    testCorrectCount += 1;
  }

  testQuestionIndex += 1;

  if (testQuestionIndex >= TEST_QUESTION_COUNT) {
    finishTest();
    return;
  }

  updateTestQuestion();
  focusFirstField(testHourInput);
});

testRestartButton.addEventListener("click", () => {
  startTest();
});

renderExploration();
