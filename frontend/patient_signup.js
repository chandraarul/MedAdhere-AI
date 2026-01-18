// patient_signup.js
const patientSignup = async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // Validation
  if (!name || !email || !password) {
    alert("All fields are required");
    return;
  }

  if (password !== confirmPassword) {
    alert("Passwords do not match");
    return;
  }

  if (password.length < 6) {
    alert("Password must be at least 6 characters");
    return;
  }

  try {
    const response = await fetch("http://127.0.0.1:8000/auth/patient/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password
      })
    });

    const data = await response.json();

    if (response.ok) {
      alert("Account created successfully! Redirecting to login...");
      setTimeout(() => {
        window.location.href = "patient_login.html";
      }, 500);
    } else {
      alert(data.detail || data.msg || "Signup failed. Please try again.");
    }
  } catch (error) {
    console.error("Signup error:", error);
    alert("Network error. Please check your connection and try again.");
  }
};

document.getElementById("signupForm").addEventListener("submit", patientSignup);
