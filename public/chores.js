const CHORES_API = "/api/chores";
const MEMBERS_API = "/api/members";

const form = document.getElementById("add-chore-form");
const nameInput = document.getElementById("chore-name");
const assignedToSelect = document.getElementById("assigned-to");
const choresContainer = document.getElementById("chores-container");

let membersMap = {};

async function fetchMembers() {
  try {
    const response = await fetch(MEMBERS_API);
    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to fetch members");
    }

    membersMap = {};
    result.data.forEach((member) => {
      membersMap[member.id] = member.name;
    });

    populateMemberDropdown(result.data);
  } catch (error) {
    console.error("Error fetching members:", error);
  }
}

function populateMemberDropdown(members) {
  assignedToSelect.innerHTML = '<option value="">Select member</option>';

  if (!members || members.length === 0) {
    assignedToSelect.innerHTML = '<option value="">No members available</option>';
    assignedToSelect.disabled = true;
    return;
  }

  assignedToSelect.disabled = false;
  members
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((member) => {
      const option = document.createElement("option");
      option.value = member.id;
      option.textContent = member.name;
      assignedToSelect.appendChild(option);
    });
}

async function fetchChores() {
  try {
    const response = await fetch(CHORES_API);
    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to fetch chores");
    }

    renderChores(result.data);
  } catch (error) {
    choresContainer.innerHTML = `<p class="error">Error: ${error.message}</p>`;
  }
}

function renderChores(chores) {
  if (!chores || chores.length === 0) {
    choresContainer.innerHTML = '<p class="empty">No chores yet. Add one above!</p>';
    return;
  }

  const sortedChores = [...chores].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  choresContainer.innerHTML = sortedChores
    .map(
      (chore) => `
      <div class="chore-item" data-id="${chore.id}">
        <div class="chore-info">
          <span class="chore-name">${escapeHtml(chore.name)}</span>
          <span class="chore-assigned">Assigned to: ${escapeHtml(membersMap[chore.assignedTo] || "Unknown")}</span>
        </div>
        <button class="delete-btn" onclick="deleteChore('${chore.id}')">Delete</button>
      </div>
    `
    )
    .join("");
}

async function addChore(name, assignedTo) {
  try {
    const response = await fetch(CHORES_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, assignedTo }),
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to add chore");
    }

    return result.data;
  } catch (error) {
    alert(`Error adding chore: ${error.message}`);
    throw error;
  }
}

async function deleteChore(id) {
  if (!confirm("Are you sure you want to remove this chore?")) {
    return;
  }

  const button = document.querySelector(`[data-id="${id}"] .delete-btn`);
  if (button) {
    button.disabled = true;
    button.textContent = "Deleting...";
  }

  try {
    const response = await fetch(`${CHORES_API}/${id}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to delete chore");
    }

    await fetchChores();
  } catch (error) {
    alert(`Error deleting chore: ${error.message}`);
    if (button) {
      button.disabled = false;
      button.textContent = "Delete";
    }
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const assignedTo = assignedToSelect.value;

  if (!name || !assignedTo) return;

  const submitBtn = form.querySelector("button");
  submitBtn.disabled = true;
  submitBtn.textContent = "Adding...";

  try {
    await addChore(name, assignedTo);
    nameInput.value = "";
    assignedToSelect.value = "";
    await fetchChores();
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Add Chore";
  }
});

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function init() {
  await fetchMembers();
  await fetchChores();
}

init();
