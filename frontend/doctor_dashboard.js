// Doctor Dashboard - Fetch and display patient list with adherence statistics

document.addEventListener('DOMContentLoaded', async function() {
    const token = localStorage.getItem('token');
    const doctorName = localStorage.getItem('user_name');
    
    if (!token) {
        window.location.href = 'doctor_login.html';
        return;
    }
    
    // Update doctor name in header
    const doctorNameElements = document.querySelectorAll('[data-doctor-name]');
    doctorNameElements.forEach(el => {
        el.textContent = doctorName || 'Doctor';
    });
    
    // Fetch and display patients list
    await fetchPatientsList();
    
    // Set up high risk filter
    const highRiskFilter = document.getElementById('high-risk-filter');
    if (highRiskFilter) {
        highRiskFilter.addEventListener('change', function() {
            filterPatientsList(this.checked);
        });
    }
    
    // Set up logout button
    const logoutBtn = document.querySelector('[data-logout-btn]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('token');
            localStorage.removeItem('user_email');
            localStorage.removeItem('user_name');
            localStorage.removeItem('user_role');
            window.location.href = 'doctor_login.html';
        });
    }
});

async function fetchPatientsList() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch('http://127.0.0.1:8000/doctor/patients', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem('token');
                window.location.href = 'doctor_login.html';
                return;
            }
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        displayPatientsList(data);
        
    } catch (error) {
        console.error('Error fetching patients:', error);
        const patientsContainer = document.querySelector('[data-patients-container]');
        if (patientsContainer) {
            patientsContainer.innerHTML = '<p style="padding: 1rem; color: var(--text-secondary);">Failed to load patients list.</p>';
        }
    }
}

function displayPatientsList(data) {
    const patientsContainer = document.querySelector('[data-patients-container]');
    
    if (!patientsContainer) return;
    
    const patients = data.patients || [];
    
    if (patients.length === 0) {
        patientsContainer.innerHTML = '<p style="padding: 1rem; color: var(--text-secondary);">No patients found.</p>';
        updateDashboardStats([]);
        return;
    }
    
    // Calculate and update dashboard statistics
    updateDashboardStats(patients);
    
    // Render patients table
    const tableHTML = `
        <table class="table">
            <thead>
                <tr>
                    <th>Patient Name</th>
                    <th>Email</th>
                    <th>Predictions</th>
                    <th>Adherence Rate</th>
                    <th>Avg Risk Score</th>
                    <th>Last Prediction</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${patients.map((patient) => {
                    const adhRate = calculateAdherenceRate(patient.predictions || []);
                    const lastPred = (patient.predictions && patient.predictions[0]) ? 
                        formatDate(patient.predictions[0].timestamp) : 'N/A';
                    const avgRisk = calculateAverageRisk(patient.predictions || []);
                    const riskColor = avgRisk > 60 ? 'var(--risk-high)' : avgRisk > 40 ? 'var(--risk-medium)' : 'var(--risk-low)';
                    
                    return `
                    <tr>
                        <td><strong>${patient.name || 'Unknown'}</strong></td>
                        <td style="font-size: 0.875rem;">${patient.email || 'N/A'}</td>
                        <td style="text-align: center;"><strong>${(patient.predictions || []).length}</strong></td>
                        <td>
                            <span style="font-weight: 600;">${adhRate}%</span>
                        </td>
                        <td>
                            <span style="font-weight: 600; color: ${riskColor};">${avgRisk}%</span>
                        </td>
                        <td style="font-size: 0.875rem;">${lastPred}</td>
                        <td>
                            <button class="btn btn-primary btn-sm" onclick="viewPatientPredictions('${patient.email}')">
                                View History
                            </button>
                        </td>
                    </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    patientsContainer.innerHTML = tableHTML;
    
    // Store patients for filtering
    window.allPatients = patients;
    window.currentFilteredPatients = patients;
}

function updateDashboardStats(patients) {
    // Find or create stats cards
    const statCards = document.querySelectorAll('.grid.grid-4.mb-4');
    if (statCards.length === 0) return;
    
    const statsContainer = statCards[0];
    
    let totalPatients = patients.length;
    let highRisk = 0;
    let mediumRisk = 0;
    let lowRisk = 0;
    
    patients.forEach(patient => {
        const predictions = patient.predictions || [];
        if (predictions.length > 0) {
            const avgRisk = calculateAverageRisk(predictions);
            if (avgRisk > 60) {
                highRisk++;
            } else if (avgRisk > 40) {
                mediumRisk++;
            } else {
                lowRisk++;
            }
        }
    });
    
    // Update stat cards
    const cards = statsContainer.querySelectorAll('.card');
    if (cards.length >= 4) {
        cards[0].innerHTML = `
            <div style="font-size: 2rem; font-weight: 700; color: var(--primary);">${totalPatients}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">Total Patients</div>
        `;
        cards[1].innerHTML = `
            <div style="font-size: 2rem; font-weight: 700; color: var(--risk-high);">${highRisk}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">High Risk</div>
        `;
        cards[2].innerHTML = `
            <div style="font-size: 2rem; font-weight: 700; color: var(--risk-medium);">${mediumRisk}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">Medium Risk</div>
        `;
        cards[3].innerHTML = `
            <div style="font-size: 2rem; font-weight: 700; color: var(--risk-low);">${lowRisk}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">Low Risk</div>
        `;
    }
}

function filterPatientsList(showHighRiskOnly) {
    if (!window.allPatients) return;
    
    let filtered = window.allPatients;
    
    if (showHighRiskOnly) {
        filtered = window.allPatients.filter(patient => {
            const avgRisk = calculateAverageRisk(patient.predictions || []);
            return avgRisk > 60;
        });
    }
    
    window.currentFilteredPatients = filtered;
    
    // Re-render table with filtered data
    const patientsContainer = document.querySelector('[data-patients-container]');
    const tableHTML = `
        <table class="table">
            <thead>
                <tr>
                    <th>Patient Name</th>
                    <th>Email</th>
                    <th>Predictions</th>
                    <th>Adherence Rate</th>
                    <th>Avg Risk Score</th>
                    <th>Last Prediction</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${filtered.map((patient) => {
                    const adhRate = calculateAdherenceRate(patient.predictions || []);
                    const lastPred = (patient.predictions && patient.predictions[0]) ? 
                        formatDate(patient.predictions[0].timestamp) : 'N/A';
                    const avgRisk = calculateAverageRisk(patient.predictions || []);
                    const riskColor = avgRisk > 60 ? 'var(--risk-high)' : avgRisk > 40 ? 'var(--risk-medium)' : 'var(--risk-low)';
                    
                    return `
                    <tr>
                        <td><strong>${patient.name || 'Unknown'}</strong></td>
                        <td style="font-size: 0.875rem;">${patient.email || 'N/A'}</td>
                        <td style="text-align: center;"><strong>${(patient.predictions || []).length}</strong></td>
                        <td>
                            <span style="font-weight: 600;">${adhRate}%</span>
                        </td>
                        <td>
                            <span style="font-weight: 600; color: ${riskColor};">${avgRisk}%</span>
                        </td>
                        <td style="font-size: 0.875rem;">${lastPred}</td>
                        <td>
                            <button class="btn btn-primary btn-sm" onclick="viewPatientPredictions('${patient.email}')">
                                View History
                            </button>
                        </td>
                    </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    patientsContainer.innerHTML = tableHTML;
}

function calculateAdherenceRate(predictions) {
    if (!predictions || predictions.length === 0) return 0;
    const adherent = predictions.filter(p => p.prediction === 1).length;
    return Math.round((adherent / predictions.length) * 100);
}

function calculateAverageRisk(predictions) {
    if (!predictions || predictions.length === 0) return 0;
    const avgProb = predictions.reduce((sum, p) => sum + (p.probability || 0), 0) / predictions.length;
    return Math.round(avgProb * 100);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: '2-digit',
            month: 'short',
            day: 'numeric'
        });
    } catch (e) {
        return 'N/A';
    }
}

function viewPatientPredictions(patientEmail) {
    localStorage.setItem('selectedPatientEmail', patientEmail);
    // Find patient data and show their predictions
    if (window.allPatients) {
        const patient = window.allPatients.find(p => p.email === patientEmail);
        if (patient && patient.predictions && patient.predictions.length > 0) {
            localStorage.setItem('selectedPrediction', JSON.stringify(patient.predictions[0]));
            window.location.href = 'patient_explanation.html';
        }
    }
}