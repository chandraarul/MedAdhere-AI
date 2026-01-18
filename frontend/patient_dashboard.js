// Patient Dashboard - Fetch and display prediction history with charts and statistics

document.addEventListener('DOMContentLoaded', async function () {
    const token = localStorage.getItem('token');
    const patientName = localStorage.getItem('user_name');

    if (!token) {
        window.location.href = 'patient_login.html';
        return;
    }

    // Update patient name everywhere
    document.querySelectorAll('[data-patient-name]').forEach(el => {
        el.textContent = patientName || 'Patient';
    });

    // Fetch and display all data
    await fetchPatientStats();
    await fetchPredictionHistory();

    // Logout button handler
    const logoutBtn = document.querySelector('[data-logout-btn]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('user_name');
            localStorage.removeItem('user_email');
            localStorage.removeItem('role');
            window.location.href = 'patient_login.html';
        });
    }
});

async function fetchPatientStats() {
    const token = localStorage.getItem('token');

    try {
        const response = await fetch('http://127.0.0.1:8000/patient/stats', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Failed to fetch stats');

        const data = await response.json();
        displayStatistics(data);
    } catch (err) {
        console.error('Error fetching stats:', err);
        // Display placeholder stats if fetch fails
        document.querySelector('[data-stats-container]').innerHTML = `
            <div class="card" style="text-align: center;">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">0</div>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">Total Predictions</div>
            </div>
            <div class="card" style="text-align: center;">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--risk-high);">0</div>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">High Risk</div>
            </div>
            <div class="card" style="text-align: center;">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--risk-medium);">0</div>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">Medium Risk</div>
            </div>
            <div class="card" style="text-align: center;">
                <div style="font-size: 1.5rem; font-weight: 700; color: var(--risk-low);">0</div>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">Low Risk</div>
            </div>
        `;
    }
}

function displayStatistics(stats) {
    const container = document.querySelector('[data-stats-container]');
    
    const highRisk = stats.high_risk_count || 0;
    const mediumRisk = stats.total_predictions - highRisk - (stats.low_risk_count || 0);
    const lowRisk = stats.low_risk_count || 0;

    container.innerHTML = `
        <div class="card" style="text-align: center;">
            <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${stats.total_predictions || 0}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">Total Predictions</div>
        </div>
        <div class="card" style="text-align: center;">
            <div style="font-size: 1.5rem; font-weight: 700; color: var(--risk-high);">${highRisk}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">High Risk</div>
        </div>
        <div class="card" style="text-align: center;">
            <div style="font-size: 1.5rem; font-weight: 700; color: var(--risk-medium);">${mediumRisk}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">Medium Risk</div>
        </div>
        <div class="card" style="text-align: center;">
            <div style="font-size: 1.5rem; font-weight: 700; color: var(--risk-low);">${lowRisk}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">Low Risk</div>
        </div>
    `;
}

async function fetchPredictionHistory() {
    const token = localStorage.getItem('token');

    try {
        const response = await fetch('http://127.0.0.1:8000/patient/history', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Unauthorized');

        const data = await response.json();
        displayPredictionHistory(data);
        renderTrendChart(data.predictions || []);
        updateRiskIndicator(data.predictions || []);

    } catch (err) {
        console.error('Error fetching history:', err);
        const container = document.querySelector('[data-history-container]');
        if (container) {
            container.innerHTML = '<p style="padding: 1rem; color: var(--text-secondary);">No predictions yet. Start by entering your medication details.</p>';
        }
    }
}

function displayPredictionHistory(data) {
    const container = document.querySelector('[data-history-container]');
    const predictions = data.predictions || [];

    if (!predictions.length) {
        container.innerHTML = '<p style="padding: 1rem; color: var(--text-secondary);">No prediction history yet.</p>';
        return;
    }

    const tableHtml = `
        <table class="table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Prediction</th>
                    <th>Risk Score</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${predictions.slice(0, 10).map((p, i) => `
                    <tr>
                        <td style="font-size: 0.875rem;">${formatDate(p.timestamp)}</td>
                        <td><span class="badge" style="font-size: 0.75rem; background: #e0e7ff; color: #4338ca;">${p.input_type || 'form'}</span></td>
                        <td>${p.prediction === 1 ? '🔴 <strong>High Risk</strong>' : '🟢 <strong>Low Risk</strong>'}</td>
                        <td style="font-weight: 600; color: ${p.prediction === 1 ? 'var(--risk-high)' : 'var(--risk-low)'}">${(p.probability * 100).toFixed(1)}%</td>
                        <td><button class="btn btn-primary btn-sm" onclick="viewPredictionDetails(${i})">Details</button></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    container.innerHTML = tableHtml;
    
    // Store predictions for detail view
    window.allPredictions = predictions;
}

function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function viewPredictionDetails(index) {
    if (window.allPredictions && window.allPredictions[index]) {
        const prediction = window.allPredictions[index];
        localStorage.setItem('selectedPrediction', JSON.stringify(prediction));
        window.location.href = 'patient_explanation.html';
    }
}

function renderTrendChart(predictions) {
    const ctx = document.getElementById('adherenceTrendChart');
    if (!ctx) return;

    if (predictions.length === 0) {
        ctx.parentElement.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">No data to display</p>';
        return;
    }

    // Get last 6 predictions
    const sorted = predictions
        .slice()
        .reverse()
        .slice(0, 6)
        .reverse();

    const labels = sorted.map(p => {
        const date = new Date(p.timestamp);
        return (date.getMonth() + 1) + '/' + date.getDate();
    });

    const values = sorted.map(p =>
        Math.round((1 - p.probability) * 100)
    );

    // Destroy existing chart if any
    if (window.trendChartInstance) {
        window.trendChartInstance.destroy();
    }

    window.trendChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Adherence Score (%)',
                data: values,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            }
        }
    });
}

function updateRiskIndicator(predictions) {
    if (!predictions.length) {
        // Display default risk indicator
        const circle = document.querySelector('.risk-indicator-progress');
        const label = document.querySelector('.risk-indicator-label');
        const value = document.querySelector('.risk-indicator-value');
        
        if (circle) circle.className = 'risk-indicator-progress low';
        if (label) label.textContent = 'No Data';
        if (value) value.textContent = '--';
        return;
    }

    const latest = predictions[0];
    const risk = Math.round(latest.probability * 100);

    const value = document.querySelector('.risk-indicator-value');
    const label = document.querySelector('.risk-indicator-label');
    const circle = document.querySelector('.risk-indicator-progress');
    const badge = document.querySelector('.badge');

    if (value) value.textContent = `${risk}%`;

    let riskLevel = 'Low Risk';
    let riskClass = 'low';

    if (risk >= 70) {
        riskLevel = 'High Risk';
        riskClass = 'high';
    } else if (risk >= 40) {
        riskLevel = 'Medium Risk';
        riskClass = 'medium';
    }

    if (label) label.textContent = riskLevel;
    
    if (circle) {
        circle.className = `risk-indicator-progress ${riskClass}`;
        // Update stroke dashoffset for SVG circle
        const strokeDasharray = circle.getAttribute('stroke-dasharray') || 377;
        const strokeDashoffset = strokeDasharray - (risk / 100) * strokeDasharray;
        circle.setAttribute('stroke-dashoffset', strokeDashoffset);
    }

    if (badge) {
        badge.className = `badge badge-${riskClass}`;
        badge.textContent = riskLevel;
    }
}
