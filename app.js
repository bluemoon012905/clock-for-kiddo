const START_MINUTES = 0;
const MINUTES_PER_DAY = 24 * 60;

const timeDisplay = document.getElementById("time-display");
const periodDisplay = document.getElementById("period-display");
const resetButton = document.getElementById("reset-button");
const incrementButtons = document.querySelectorAll("[data-minutes]");

let currentMinutes = START_MINUTES;

function formatTime(totalMinutes) {
  const normalizedMinutes = ((totalMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours24 = Math.floor(normalizedMinutes / 60);
  const minutes = normalizedMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;

  return {
    time: `${String(hours12)}:${String(minutes).padStart(2, "0")}`,
    period,
  };
}

function renderClock() {
  const formatted = formatTime(currentMinutes);
  timeDisplay.textContent = formatted.time;
  periodDisplay.textContent = formatted.period;
}

incrementButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentMinutes += Number(button.dataset.minutes);
    renderClock();
  });
});

resetButton.addEventListener("click", () => {
  currentMinutes = START_MINUTES;
  renderClock();
});

renderClock();
