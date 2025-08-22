// js/forms.js

// Example: Handle personality form submission (from create.html)
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("personalityForm"); // make sure your form has this ID
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      try {
        const response = await fetch("/api/forms/save", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });

        const result = await response.json();
        if (result.success) {
          alert("Form saved successfully!");
        } else {
          alert("Failed to save form.");
        }
      } catch (error) {
        console.error("Error submitting form:", error);
        alert("Something went wrong.");
      }
    });
  }
});
