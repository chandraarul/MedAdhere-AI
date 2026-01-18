// patient_login.js
const patientLogin = async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const response = await fetch("http://127.0.0.1:8000/auth/patient/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password
    })
  });

  const data = await response.json();

  if (response.status === 200) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("name", data.name);
    window.location.href = "patient_dashboard.html";
  } else {
    alert(data.detail || "Login failed");
  }
};

document.getElementById("loginForm").addEventListener("submit", patientLogin);
