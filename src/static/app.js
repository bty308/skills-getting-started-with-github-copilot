document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.length = 1;

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        participantsSection.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        if (details.participants.length === 0) {
          const emptyMessage = document.createElement("li");
          emptyMessage.className = "empty-participants";
          emptyMessage.textContent = "No participants yet";
          participantsList.appendChild(emptyMessage);
        } else {
          details.participants.forEach((participant) => {
            const participantItem = document.createElement("li");
            participantItem.className = "participant";

            const participantEmail = document.createElement("span");
            participantEmail.textContent = participant;
            participantItem.appendChild(participantEmail);

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "participant-remove";
            removeButton.textContent = "×";
            removeButton.setAttribute("aria-label", `Unregister ${participant} from ${name}`);
            removeButton.addEventListener("click", () => {
              activitiesList.querySelector(".participant-confirmation")?.remove();

              const confirmation = document.createElement("div");
              confirmation.className = "participant-confirmation";
              confirmation.setAttribute("role", "alertdialog");
              confirmation.setAttribute("aria-label", "Confirm unregistration");

              const prompt = document.createElement("p");
              prompt.textContent = `Unregister ${participant}?`;
              confirmation.appendChild(prompt);

              const actions = document.createElement("div");
              actions.className = "participant-confirmation-actions";

              const cancelButton = document.createElement("button");
              cancelButton.type = "button";
              cancelButton.textContent = "Cancel";
              cancelButton.addEventListener("click", () => {
                confirmation.remove();
                removeButton.focus();
              });
              actions.appendChild(cancelButton);

              const confirmButton = document.createElement("button");
              confirmButton.type = "button";
              confirmButton.className = "confirm-unregister";
              confirmButton.textContent = "Unregister";
              confirmButton.addEventListener("click", async () => {
                confirmButton.disabled = true;
                cancelButton.disabled = true;

                try {
                  const response = await fetch(
                    `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(participant)}`,
                    { method: "DELETE" }
                  );
                  const result = await response.json();

                  if (!response.ok) {
                    throw new Error(result.detail || "Failed to unregister participant.");
                  }

                  messageDiv.textContent = result.message;
                  messageDiv.className = "success";
                  messageDiv.classList.remove("hidden");
                  await fetchActivities();
                } catch (error) {
                  messageDiv.textContent = error.message || "Failed to unregister participant. Please try again.";
                  messageDiv.className = "error";
                  messageDiv.classList.remove("hidden");
                  confirmButton.disabled = false;
                  cancelButton.disabled = false;
                  console.error("Error unregistering participant:", error);
                }
              });
              actions.appendChild(confirmButton);

              confirmation.appendChild(actions);
              confirmation.addEventListener("keydown", (event) => {
                if (event.key === "Escape") {
                  confirmation.remove();
                  removeButton.focus();
                }
              });
              participantItem.appendChild(confirmation);
              cancelButton.focus();
            });

            participantItem.appendChild(removeButton);
            participantsList.appendChild(participantItem);
          });
        }

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
