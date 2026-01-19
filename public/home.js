const MEMBERS_API = "/api/members";
const CHORES_API = "/api/chores";
const COMPLETIONS_API = "/api/completions";

const trackerContainer = document.getElementById("tracker-container");
const currentMonthEl = document.getElementById("current-month");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");

let currentDate = new Date();
let members = [];
let chores = [];
let completions = [];

function getMonthDates(year, month) {
  const dates = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    dates.push(new Date(year, month, day));
  }
  return dates;
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMonthYear(date) {
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function isToday(date) {
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function isFuture(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const compareDate = new Date(date);
  compareDate.setHours(0, 0, 0, 0);
  return compareDate > today;
}

async function fetchMembers() {
  const response = await fetch(MEMBERS_API);
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data;
}

async function fetchChores() {
  const response = await fetch(CHORES_API);
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data;
}

async function fetchCompletions(startDate, endDate) {
  const response = await fetch(
    `${COMPLETIONS_API}?startDate=${startDate}&endDate=${endDate}`
  );
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data;
}

async function toggleCompletion(choreId, date) {
  const existing = completions.find(
    (c) => c.choreId === choreId && c.date === date
  );

  if (existing) {
    // Remove completion
    const response = await fetch(`${COMPLETIONS_API}/${choreId}/${date}`, {
      method: "DELETE",
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    completions = completions.filter(
      (c) => !(c.choreId === choreId && c.date === date)
    );
  } else {
    // Add completion
    const response = await fetch(COMPLETIONS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choreId, date }),
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    completions.push(result.data);
  }

  renderTracker();
}

function renderTracker() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const dates = getMonthDates(year, month);

  currentMonthEl.textContent = formatMonthYear(currentDate);

  // Disable next button if we're in current month
  const today = new Date();
  const isCurrentMonth =
    year === today.getFullYear() && month === today.getMonth();
  nextMonthBtn.disabled = isCurrentMonth;

  // Group chores by member
  const membersMap = {};
  members.forEach((m) => {
    membersMap[m.id] = m;
  });

  const choresByMember = {};
  chores.forEach((chore) => {
    if (!choresByMember[chore.assignedTo]) {
      choresByMember[chore.assignedTo] = [];
    }
    choresByMember[chore.assignedTo].push(chore);
  });

  // Build completion lookup
  const completionLookup = {};
  completions.forEach((c) => {
    completionLookup[`${c.choreId}-${c.date}`] = true;
  });

  if (chores.length === 0) {
    trackerContainer.innerHTML = `
      <p class="empty">No chores yet. <a href="chores.html">Add some chores</a> to get started!</p>
    `;
    return;
  }

  let html = '<div class="tracker-grid">';

  // Header row with dates
  html += '<div class="tracker-header">';
  html += '<div class="tracker-cell chore-label">Chore</div>';
  dates.forEach((date) => {
    const dayNum = date.getDate();
    const dayName = date.toLocaleDateString(undefined, { weekday: "short" });
    const todayClass = isToday(date) ? "today" : "";
    const futureClass = isFuture(date) ? "future" : "";
    html += `<div class="tracker-cell date-header ${todayClass} ${futureClass}">
      <span class="day-name">${dayName}</span>
      <span class="day-num">${dayNum}</span>
    </div>`;
  });
  html += "</div>";

  // Rows for each member's chores
  Object.keys(choresByMember).forEach((memberId) => {
    const member = membersMap[memberId];
    const memberChores = choresByMember[memberId];

    // Member header
    html += `<div class="member-section">
      <div class="member-header">${escapeHtml(member ? member.name : "Unknown")}</div>
    </div>`;

    // Chore rows
    memberChores.forEach((chore) => {
      html += '<div class="tracker-row">';
      html += `<div class="tracker-cell chore-label">${escapeHtml(chore.name)}</div>`;

      dates.forEach((date) => {
        const dateStr = formatDate(date);
        const isComplete = completionLookup[`${chore.id}-${dateStr}`];
        const future = isFuture(date);
        const todayClass = isToday(date) ? "today" : "";

        if (future) {
          html += `<div class="tracker-cell completion-cell future ${todayClass}">
            <span class="completion-dot disabled"></span>
          </div>`;
        } else {
          html += `<div class="tracker-cell completion-cell ${todayClass}"
            onclick="handleCellClick('${chore.id}', '${dateStr}')">
            <span class="completion-dot ${isComplete ? "complete" : ""}"></span>
          </div>`;
        }
      });

      html += "</div>";
    });
  });

  html += "</div>";
  trackerContainer.innerHTML = html;
}

async function handleCellClick(choreId, date) {
  try {
    await toggleCompletion(choreId, date);
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
}

// Make handleCellClick available globally
window.handleCellClick = handleCellClick;

async function loadData() {
  try {
    trackerContainer.innerHTML = '<p class="loading">Loading tracker...</p>';

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const startDate = formatDate(new Date(year, month, 1));
    const endDate = formatDate(new Date(year, month + 1, 0));

    [members, chores, completions] = await Promise.all([
      fetchMembers(),
      fetchChores(),
      fetchCompletions(startDate, endDate),
    ]);

    renderTracker();
  } catch (error) {
    trackerContainer.innerHTML = `<p class="error">Error: ${error.message}</p>`;
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

prevMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  loadData();
});

nextMonthBtn.addEventListener("click", () => {
  const today = new Date();
  const nextMonth = new Date(currentDate);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  // Only allow navigation up to current month
  if (
    nextMonth.getFullYear() < today.getFullYear() ||
    (nextMonth.getFullYear() === today.getFullYear() &&
      nextMonth.getMonth() <= today.getMonth())
  ) {
    currentDate = nextMonth;
    loadData();
  }
});

loadData();
