// Patient Explanation Page - Display SHAP feature contributions and risk analysis

document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "patient_login.html";
        return;
    }

    // Get prediction from localStorage (set by medication_entry.js or doctor_dashboard.js)
    const stored = localStorage.getItem("selectedPrediction");
    
    if (!stored) {
        // Try to fetch latest prediction from backend
        await fetchLatestPrediction();
    } else {
        const prediction = JSON.parse(stored);
        hydrateExplanationPage(prediction);
    }

    // Back button handler
    const backBtn = document.querySelector('[data-back-btn]');
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            window.history.back();
        });
    }
});

async function fetchLatestPrediction() {
    const token = localStorage.getItem("token");
    
    try {
        const response = await fetch("http://127.0.0.1:8000/patient/history", {
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) throw new Error("Failed to fetch history");

        const data = await response.json();
        const predictions = data.predictions || [];

        if (predictions.length === 0) {
            showNoDataMessage();
            return;
        }

        // Use the most recent prediction
        hydrateExplanationPage(predictions[0]);
    } catch (error) {
        console.error("Error fetching prediction:", error);
        showNoDataMessage();
    }
}

function showNoDataMessage() {
    const container = document.querySelector('[data-explanation-container]');
    if (container) {
        container.innerHTML = `
            <div class="card" style="text-align: center; padding: 3rem;">
                <h2>No Predictions Found</h2>
                <p style="color: var(--text-secondary); margin: 1rem 0;">
                    You haven't made any predictions yet. Start by entering your medication details.
                </p>
                <a href="medication_entry.html" class="btn btn-primary">Enter Medication Details</a>
            </div>
        `;
    }
}

function hydrateExplanationPage(prediction) {
    if (!prediction) {
        showNoDataMessage();
        return;
    }

    const features = prediction.features || {};

    // Patient Summary
    hydratePatientSummary(prediction);

    // Risk Score
    hydrateRiskScore(prediction);

    // SHAP Explanation
    hydrateShapExplanation(prediction.explanation || []);

    // Features Container
    hydrateTopFactors(prediction.explanation || []);
}

/* =========================
   PATIENT SUMMARY
========================= */
function hydratePatientSummary(pred) {
    const features = pred.features || {};

    const nameEl = document.getElementById("patientName");
    const ageEl = document.getElementById("patientAge");
    const genderEl = document.getElementById("patientGender");
    const diseaseEl = document.getElementById("patientDisease");
    const costEl = document.getElementById("patientCost");
    const avatarEl = document.getElementById("patientAvatar");

    if (nameEl) nameEl.innerText = features.name || "Patient";
    if (ageEl) ageEl.innerText = features.age || "N/A";
    if (genderEl) genderEl.innerText = features.GENDER || "N/A";
    if (diseaseEl) diseaseEl.innerText = features.DISEASE || "N/A";
    if (costEl) costEl.innerText = "₹" + (features.TOTALCOST || "N/A");
    if (avatarEl) {
        const initials = ((features.name || "Patient").split(" ").map(n => n[0]).join("")).toUpperCase();
        avatarEl.innerText = initials || "P";
        avatarEl.style.background = `linear-gradient(135deg, #3b82f6, #8b5cf6)`;
        avatarEl.style.color = "white";
        avatarEl.style.display = "flex";
        avatarEl.style.alignItems = "center";
        avatarEl.style.justifyContent = "center";
    }
}

/* =========================
   RISK SCORE
========================= */
function hydrateRiskScore(pred) {
    const percent = Math.round((pred.probability || 0) * 100);
    
    let label = "Low Risk";
    let riskClass = "low";

    if (percent >= 70) {
        label = "High Risk";
        riskClass = "high";
    } else if (percent >= 40) {
        label = "Medium Risk";
        riskClass = "medium";
    }

    const valueEl = document.getElementById("riskValue");
    const labelEl = document.getElementById("riskLabel");
    const badgeEl = document.getElementById("riskBadge");
    const textEl = document.getElementById("riskText");
    const circleEl = document.getElementById("riskCircle");

    if (valueEl) valueEl.innerText = `${percent}%`;
    if (labelEl) labelEl.innerText = label;
    if (badgeEl) {
        badgeEl.innerText = label;
        badgeEl.className = `badge badge-${riskClass}`;
    }

    if (textEl) {
        if (riskClass === "high") {
            textEl.innerText = "High probability of non-adherence. Immediate intervention recommended. Consider patient education and follow-up.";
        } else if (riskClass === "medium") {
            textEl.innerText = "Moderate risk detected. Monitor medication adherence closely and provide supportive interventions.";
        } else {
            textEl.innerText = "Patient shows good medication adherence patterns. Continue current management approach.";
        }
    }

    // Update circular progress
    if (circleEl) {
        circleEl.className = `risk-indicator-progress ${riskClass}`;
        const strokeDasharray = circleEl.getAttribute("stroke-dasharray") || 377;
        const strokeDashoffset = strokeDasharray - (percent / 100) * strokeDasharray;
        circleEl.setAttribute("stroke-dashoffset", strokeDashoffset);
    }
}

/* =========================
   SHAP EXPLANATION
========================= */
function hydrateShapExplanation(shapExplanation) {
    const container = document.querySelector("[data-shap-container]");
    
    if (!container) return;

    if (!shapExplanation || shapExplanation.length === 0) {
        container.innerHTML = `
            <p style="padding: 1rem; color: var(--text-secondary); text-align: center;">
                No feature importance data available.
            </p>
        `;
        return;
    }

    // Sort by absolute impact and take top 8
    const topShaps = shapExplanation
        .sort((a, b) => Math.abs(b.impact || 0) - Math.abs(a.impact || 0))
        .slice(0, 8);

    // Find max impact for scaling
    const maxImpact = Math.max(...topShaps.map(s => Math.abs(s.impact || 0)));

    container.innerHTML = topShaps
        .map((s, idx) => {
            const impact = Math.abs(s.impact || 0);
            const percentage = maxImpact > 0 ? Math.round((impact / maxImpact) * 100) : 0;
            const featureName = formatFeatureName(s.feature || s.name || `Feature ${idx + 1}`);
            const direction = (s.impact || 0) > 0 ? "increases" : "decreases";

            return `
                <div class="explanation-bar" style="margin-bottom: 1rem;">
                    <div class="explanation-bar-header">
                        <div>
                            <span class="explanation-bar-label" style="font-weight: 600;">${featureName}</span>
                            <p style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.25rem;">
                                ${direction} non-adherence risk
                            </p>
                        </div>
                        <span class="explanation-bar-value" style="font-weight: 700;">${percentage}%</span>
                    </div>
                    <div class="explanation-bar-track">
                        <div class="explanation-bar-fill primary" style="width: ${percentage}%; background: ${percentage > 70 ? '#ef4444' : percentage > 40 ? '#f97316' : '#10b981'};"></div>
                    </div>
                </div>
            `;
        })
        .join("");
}

/* =========================
   TOP CONTRIBUTING FACTORS
========================= */
function hydrateTopFactors(shapExplanation) {
    const container = document.querySelector("[data-features-container]");
    
    if (!container) return;

    if (!shapExplanation || shapExplanation.length === 0) {
        container.innerHTML = `
            <p style="padding: 1rem; color: var(--text-secondary);">
                No factor data available.
            </p>
        `;
        return;
    }

    // Get top 3 factors
    const topFactors = shapExplanation
        .sort((a, b) => Math.abs(b.impact || 0) - Math.abs(a.impact || 0))
        .slice(0, 3);

    container.innerHTML = topFactors
        .map((f, idx) => {
            const impact = Math.abs(f.impact || 0);
            const featureName = formatFeatureName(f.feature || f.name || `Factor ${idx + 1}`);
            const severity = impact > 0.3 ? "High" : impact > 0.15 ? "Medium" : "Low";
            const severityColor = severity === "High" ? "#ef4444" : severity === "Medium" ? "#f97316" : "#10b981";

            return `
                <div style="padding: 1rem; border-left: 4px solid ${severityColor}; margin-bottom: 1rem; background: #f9fafb; border-radius: 0.375rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                        <strong style="font-size: 0.95rem;">${featureName}</strong>
                        <span style="background: ${severityColor}; color: white; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600;">
                            ${severity} Impact
                        </span>
                    </div>
                    <p style="font-size: 0.875rem; color: var(--text-secondary); margin: 0;">
                        This factor has a ${severity.toLowerCase()} impact on the adherence prediction.
                        ${impact > 0.3 ? 'Priority intervention needed.' : 'Monitor closely.'}
                    </p>
                </div>
            `;
        })
        .join("");
}

/* =========================
   HELPERS
========================= */
function formatFeatureName(name) {
    return (name || "")
        .replace(/_/g, " ")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .split(" ")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
}
