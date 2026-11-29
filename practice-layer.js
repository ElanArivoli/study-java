(() => {
  "use strict";

  const cardSelector = "article.question, details.question-card, details.topic-panel";
  const cards = Array.from(document.querySelectorAll(cardSelector))
    .filter(card => card.querySelector(".interview-answer"));
  if (!cards.length) return;

  const pageKey = (window.location.pathname.split("/").pop() || "page").toLowerCase();
  const storageKey = "java-interview-prep:practice:v1:" + pageKey;
  let states = {};
  let filterMode = "all";

  try {
    states = JSON.parse(window.localStorage.getItem(storageKey) || "{}") || {};
  } catch (_) {
    states = {};
  }

  function titleOf(card) {
    const node = card.querySelector(".panel-title, .question-title, h2, h3");
    return node ? node.textContent.trim() : "Interview question";
  }

  function idOf(card, index) {
    if (card.id) return card.id;
    const slug = titleOf(card).toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    return "panel-" + index + "-" + slug;
  }

  function makeButton(label, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "practice-button" + (className ? " " + className : "");
    button.textContent = label;
    return button;
  }

  function buildFollowups(title) {
    const normalized = title.toLowerCase();
    if (/\b(difference|differences|compare|versus| vs\.? )\b/.test(normalized)) {
      return [
        "Which trade-off matters most when choosing between these options?",
        "What requirement or workload could make the other option a better fit?"
      ];
    }
    if (/\b(code|program|implement|write|find|algorithm|query|output)\b/.test(normalized)) {
      return [
        "What constraints and edge cases would you clarify before coding?",
        "How would you dry-run and test the solution, and explain its time and space cost?"
      ];
    }
    return [
      "Where would you use this in a real application, and why?",
      "What limitation, failure mode, or trade-off would you mention in a follow-up?"
    ];
  }

  function ensureAnswerGate(card) {
    const answer = card.querySelector(".interview-answer");
    if (!answer || answer.closest(".practice-answer")) return;
    const body = answer.parentElement;
    const gate = document.createElement("details");
    gate.className = "practice-answer practice-answer-gate";
    const summary = document.createElement("summary");
    summary.textContent = "Reveal interview answer";
    gate.appendChild(summary);

    const extras = [];
    let sibling = answer.nextElementSibling;
    while (sibling && sibling.matches(".supporting-notes, .answer-details")) {
      extras.push(sibling);
      sibling = sibling.nextElementSibling;
    }
    body.insertBefore(gate, answer);
    gate.appendChild(answer);
    extras.forEach(extra => gate.appendChild(extra));
  }

  function addTimer(tools) {
    const timerBox = document.createElement("div");
    timerBox.className = "practice-tools__timer";
    const start = makeButton("Start 60s");
    const reset = makeButton("Reset");
    const display = document.createElement("span");
    display.className = "practice-timer-display";
    display.setAttribute("aria-live", "polite");
    display.textContent = "1:00";
    start.setAttribute("aria-label", "Start or pause a 60 second answer timer");
    reset.setAttribute("aria-label", "Reset the answer timer to 60 seconds");
    timerBox.append(start, display, reset);

    let remaining = 60;
    let interval = null;
    const paint = () => {
      const minutes = Math.floor(remaining / 60);
      const seconds = String(remaining % 60).padStart(2, "0");
      display.textContent = minutes + ":" + seconds;
      start.textContent = interval ? "Pause" : (remaining === 60 ? "Start 60s" : (remaining === 0 ? "Done" : "Resume"));
    };

    start.addEventListener("click", () => {
      if (interval) {
        window.clearInterval(interval);
        interval = null;
        paint();
        return;
      }
      if (remaining === 0) remaining = 60;
      interval = window.setInterval(() => {
        remaining = Math.max(0, remaining - 1);
        if (remaining === 0) {
          window.clearInterval(interval);
          interval = null;
        }
        paint();
      }, 1000);
      paint();
    });

    reset.addEventListener("click", () => {
      if (interval) window.clearInterval(interval);
      interval = null;
      remaining = 60;
      paint();
    });

    tools.appendChild(timerBox);
  }

  const dashboard = document.createElement("section");
  dashboard.className = "practice-dashboard";
  dashboard.setAttribute("aria-label", "Interview practice progress");
  dashboard.innerHTML =
    '<div><h2 class="practice-dashboard__title">Interview practice</h2>' +
    '<p class="practice-dashboard__description">Answer aloud before revealing the sample. Mark each question Ready or Review to build a revision list.</p></div>' +
    '<div class="practice-dashboard__stats">' +
    '<span class="practice-stat"><strong data-ready-count>0</strong> Ready</span>' +
    '<span class="practice-stat"><strong data-review-count>0</strong> Review</span>' +
    '<span class="practice-stat"><strong data-unmarked-count>0</strong> Unmarked</span></div>' +
    '<div class="practice-dashboard__bar"><progress max="' + cards.length + '" value="0" aria-label="Ready questions"></progress>' +
    '<span class="practice-dashboard__hint" data-progress-copy></span></div>' +
    '<div class="practice-dashboard__actions"><button type="button" class="practice-button" data-filter="all" aria-pressed="true">Show all</button>' +
    '<button type="button" class="practice-button" data-filter="review" aria-pressed="false">Review only</button>' +
    '<span class="practice-dashboard__hint" aria-live="polite" data-filter-status></span></div>';

  const hero = document.querySelector(".hero");
  const main = document.querySelector("main");
  if (hero) hero.insertAdjacentElement("afterend", dashboard);
  else if (main) main.insertBefore(dashboard, main.firstChild);
  else document.body.insertBefore(dashboard, document.body.firstChild);

  const readyCount = dashboard.querySelector("[data-ready-count]");
  const reviewCount = dashboard.querySelector("[data-review-count]");
  const unmarkedCount = dashboard.querySelector("[data-unmarked-count]");
  const progress = dashboard.querySelector("progress");
  const progressCopy = dashboard.querySelector("[data-progress-copy]");
  const filterStatus = dashboard.querySelector("[data-filter-status]");

  function persist() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(states));
    } catch (_) {
      // The controls still work for this page view if local-file storage is blocked.
    }
  }

  function updateDashboard() {
    let ready = 0;
    let review = 0;
    cards.forEach(card => {
      const state = states[card.dataset.practiceId];
      if (state === "ready") ready++;
      else if (state === "review") review++;
      card.classList.toggle("practice-hidden", filterMode === "review" && state !== "review");
    });
    const marked = ready + review;
    readyCount.textContent = String(ready);
    reviewCount.textContent = String(review);
    unmarkedCount.textContent = String(cards.length - marked);
    progress.value = ready;
    progressCopy.textContent = ready + " of " + cards.length + " marked Ready";
    filterStatus.textContent = filterMode === "review" && review === 0
      ? "No questions are marked Review yet."
      : (filterMode === "review" ? "Showing " + review + " questions to revisit." : "");
  }

  cards.forEach((card, index) => {
    const practiceId = idOf(card, index);
    card.dataset.practiceId = practiceId;
    ensureAnswerGate(card);

    const tools = document.createElement("div");
    tools.className = "practice-tools";
    tools.setAttribute("aria-label", "Practice controls for " + titleOf(card));

    const top = document.createElement("div");
    top.className = "practice-tools__top";
    const label = document.createElement("div");
    label.className = "practice-tools__label";
    const strong = document.createElement("strong");
    strong.textContent = "Practice before revealing";
    const hint = document.createElement("span");
    hint.textContent = "Say your answer out loud, then compare.";
    label.append(strong, hint);
    top.appendChild(label);
    addTimer(top);
    tools.appendChild(top);

    const rating = document.createElement("div");
    rating.className = "practice-tools__rating";
    const ratingLabel = document.createElement("span");
    ratingLabel.className = "practice-tools__rating-label";
    ratingLabel.textContent = "Self-check";
    const readyButton = makeButton("Ready");
    const reviewButton = makeButton("Review", "practice-button--review");
    const statusText = document.createElement("span");
    statusText.className = "practice-tools__status";
    statusText.setAttribute("aria-live", "polite");
    rating.append(ratingLabel, readyButton, reviewButton, statusText);
    tools.appendChild(rating);

    function renderState() {
      const state = states[practiceId] || "";
      readyButton.setAttribute("aria-pressed", String(state === "ready"));
      reviewButton.setAttribute("aria-pressed", String(state === "review"));
      statusText.dataset.state = state;
      statusText.textContent = state === "ready" ? "Saved as Ready" : (state === "review" ? "Saved for review" : "Not marked");
    }

    function setState(next) {
      if (states[practiceId] === next) delete states[practiceId];
      else states[practiceId] = next;
      persist();
      renderState();
      updateDashboard();
    }

    readyButton.addEventListener("click", () => setState("ready"));
    reviewButton.addEventListener("click", () => setState("review"));
    renderState();

    const followups = document.createElement("details");
    followups.className = "practice-followups";
    const followupSummary = document.createElement("summary");
    followupSummary.textContent = "Practice interviewer follow-ups";
    const list = document.createElement("ol");
    buildFollowups(titleOf(card)).forEach(prompt => {
      const item = document.createElement("li");
      item.textContent = prompt;
      list.appendChild(item);
    });
    followups.append(followupSummary, list);
    tools.appendChild(followups);

    const body = card.querySelector(".panel-body, .answer-content");
    if (body) {
      body.insertBefore(tools, body.firstChild);
    } else {
      const heading = card.querySelector("h2, h3");
      if (heading) heading.insertAdjacentElement("afterend", tools);
      else card.insertBefore(tools, card.firstChild);
    }
  });

  dashboard.querySelectorAll("[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
      filterMode = button.dataset.filter;
      dashboard.querySelectorAll("[data-filter]").forEach(item =>
        item.setAttribute("aria-pressed", String(item === button))
      );
      updateDashboard();
    });
  });

  updateDashboard();
})();