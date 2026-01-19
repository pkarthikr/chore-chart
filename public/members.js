const API_BASE = "/api/members";

const form = document.getElementById("add-member-form");
const nameInput = document.getElementById("member-name");
const membersContainer = document.getElementById("members-container");

async function fetchMembers() {
  try {
    const response = await fetch(API_BASE);
    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to fetch members");
    }

    renderMembers(result.data);
  } catch (error) {
    membersContainer.innerHTML = `<p class="error">Error: ${error.message}</p>`;
  }
}

function renderMembers(members) {
  if (!members || members.length === 0) {
    membersContainer.innerHTML = '<p class="empty">No members yet. Add someone above!</p>';
    return;
  }

  const sortedMembers = [...members].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  membersContainer.innerHTML = sortedMembers
    .map(
      (member) => `
      <div class="member-item" data-id="${member.id}">
        <div class="member-info">
          <span class="member-name">${escapeHtml(member.name)}</span>
          <span class="member-date">Added ${formatDate(member.createdAt)}</span>
        </div>
        <button class="delete-btn" onclick="deleteMember('${member.id}')">Delete</button>
      </div>
    `
    )
    .join("");
}

async function addMember(name) {
  try {
    const response = await fetch(API_BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to add member");
    }

    return result.data;
  } catch (error) {
    alert(`Error adding member: ${error.message}`);
    throw error;
  }
}

async function deleteMember(id) {
  if (!confirm("Are you sure you want to remove this member?")) {
    return;
  }

  const button = document.querySelector(`[data-id="${id}"] .delete-btn`);
  if (button) {
    button.disabled = true;
    button.textContent = "Deleting...";
  }

  try {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to delete member");
    }

    await fetchMembers();
  } catch (error) {
    alert(`Error deleting member: ${error.message}`);
    if (button) {
      button.disabled = false;
      button.textContent = "Delete";
    }
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  if (!name) return;

  const submitBtn = form.querySelector("button");
  submitBtn.disabled = true;
  submitBtn.textContent = "Adding...";

  try {
    await addMember(name);
    nameInput.value = "";
    await fetchMembers();
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Add Member";
  }
});

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

fetchMembers();
