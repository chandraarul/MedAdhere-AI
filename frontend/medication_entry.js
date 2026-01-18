// medication_entry.js

// Tab switching
document.querySelectorAll('.tab-button').forEach(button => {
  button.addEventListener('click', () => {
    const tabName = button.getAttribute('data-tab');
    
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.style.display = 'none';
    });
    
    // Show selected tab
    document.getElementById(tabName).style.display = 'block';
    
    // Update button styling
    document.querySelectorAll('.tab-button').forEach(btn => {
      btn.style.color = '#999';
      btn.style.borderBottom = 'none';
    });
    button.style.color = '#000';
    button.style.borderBottom = '2px solid #3b82f6';
  });
});

// Form submission
const medicationSubmit = async (e) => {
  e.preventDefault();

  const token = localStorage.getItem("token");
  if (!token) {
    alert("Please login first");
    window.location.href = "patient_login.html";
    return;
  }

  const age = parseInt(document.getElementById("age").value);
  const gender = document.querySelector('input[name="gender"]:checked').value;
  const disease = document.getElementById("disease").value;
  const totalcost = parseFloat(document.getElementById("cost").value);
  const observed_days = parseInt(document.getElementById("observed_days").value);

  try {
    const response = await fetch("http://127.0.0.1:8000/predict/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        age,
        GENDER: gender,
        DISEASE: disease,
        TOTALCOST: totalcost,
        observed_days
      })
    });

    const data = await response.json();

    if (response.ok) {
      // Store prediction result
      localStorage.setItem("prediction_result", JSON.stringify(data));
      localStorage.setItem("selectedPrediction", JSON.stringify({
        features: { age, GENDER: gender, DISEASE: disease, TOTALCOST: totalcost, observed_days },
        prediction: data.prediction.prediction,
        probability: data.prediction.probability,
        explanation: data.explanation,
        temporal: data.temporal
      }));
      alert("Prediction successful! Redirecting...");
      window.location.href = "patient_explanation.html";
    } else {
      alert(data.detail || "Prediction failed");
    }
  } catch (error) {
    console.error("Error:", error);
    alert("Network error. Please try again.");
  }
};

document.getElementById("medicationForm").addEventListener("submit", medicationSubmit);

// CSV Upload with validation
const csvSubmit = async (e) => {
  e.preventDefault();
  
  const token = localStorage.getItem("token");
  if (!token) {
    alert("Please login first");
    window.location.href = "patient_login.html";
    return;
  }

  const fileInput = document.getElementById("csvFile");
  const file = fileInput.files[0];
  
  if (!file) {
    alert("Please select a CSV file");
    return;
  }

  // Validate file type
  if (!file.name.endsWith('.csv')) {
    alert("Please select a valid CSV file");
    return;
  }

  // Validate file size (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    alert("CSV file is too large (max 10MB)");
    return;
  }

  // Validate file is not empty
  if (file.size === 0) {
    alert("CSV file is empty");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch("http://127.0.0.1:8000/predict/csv", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();

    if (response.ok && data.success) {
      const resultsDiv = document.getElementById("csvResults");
      resultsDiv.innerHTML = `
        <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 0.5rem; padding: 1.5rem;">
          <h3 style="color: #22c55e; margin-bottom: 1rem;">✅ Processing Complete</h3>
          <p><strong>Records Processed:</strong> ${data.records_processed}</p>
          <p><strong>File:</strong> ${data.filename}</p>
          <p style="margin-top: 1rem;">Results stored in your prediction history.</p>
        </div>
      `;
      resultsDiv.style.display = 'block';
      fileInput.value = '';
      setTimeout(() => {
        window.location.href = "patient_dashboard.html";
      }, 2000);
    } else {
      alert("Error: " + (data.detail || data.error || "Unknown error"));
    }
  } catch (error) {
    console.error("CSV Upload error:", error);
    alert("Upload failed: " + error.message);
  }
};

document.getElementById("csvForm").addEventListener("submit", csvSubmit);

// PDF Upload with validation
const pdfSubmit = async (e) => {
  e.preventDefault();
  
  const token = localStorage.getItem("token");
  if (!token) {
    alert("Please login first");
    window.location.href = "patient_login.html";
    return;
  }

  const fileInput = document.getElementById("pdfFile");
  const file = fileInput.files[0];
  
  if (!file) {
    alert("Please select a PDF file");
    return;
  }

  // Validate file type
  if (!file.name.endsWith('.pdf')) {
    alert("Please select a valid PDF file");
    return;
  }

  // Validate file size (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    alert("PDF file is too large (max 10MB)");
    return;
  }

  // Validate file is not empty
  if (file.size === 0) {
    alert("PDF file is empty");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch("http://127.0.0.1:8000/predict/pdf", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();

    if (response.ok && data.success) {
      const resultsDiv = document.getElementById("pdfResults");
      resultsDiv.innerHTML = `
        <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 0.5rem; padding: 1.5rem;">
          <h3 style="color: #22c55e; margin-bottom: 1rem;">✅ Prediction Complete</h3>
          <p><strong>Extracted Features:</strong></p>
          <pre style="background: #fff; padding: 1rem; border-radius: 0.25rem; overflow-x: auto;">${JSON.stringify(data.extracted_features, null, 2)}</pre>
          <p><strong>Prediction:</strong> ${data.prediction.prediction === 1 ? '🔴 High Risk' : '🟢 Low Risk'}</p>
          <p><strong>Confidence:</strong> ${(data.prediction.probability * 100).toFixed(1)}%</p>
        </div>
      `;
      resultsDiv.style.display = 'block';
      fileInput.value = '';
    } else {
      alert("Error: " + (data.detail || data.error || "Unknown error"));
    }
  } catch (error) {
    console.error("PDF Upload error:", error);
    alert("Upload failed: " + error.message);
  }
};

document.getElementById("pdfForm").addEventListener("submit", pdfSubmit);

