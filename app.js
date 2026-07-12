// EcoSphere: ESG Management & Gamification Platform Core Logic
let currentPanel = 'dashboard';
let currentSubTabs = {
  env: 'transactions',
  soc: 'csr',
  gov: 'policies',
  gam: 'challenges'
};
let currentReportSubView = 'prebuilt';
let activeChart = null;

// Database helper
function getDB() {
  const data = localStorage.getItem("ecosphere_db");
  return data ? JSON.parse(data) : null;
}

function saveDB(db) {
  localStorage.setItem("ecosphere_db", JSON.stringify(db));
}

// Toast utility
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  else if (type === 'warning') iconName = 'alert-triangle';
  else if (type === 'danger') iconName = 'alert-circle';
  else if (type === 'gam') iconName = 'trophy';
  
  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  lucide.createIcons();
  
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Add CSS fadeOut animation dynamically
const style = document.createElement('style');
style.innerHTML = `@keyframes fadeOut { from { opacity: 1; transform: translateX(0); } to { opacity: 0; transform: translateX(100%); } }`;
document.head.appendChild(style);

// Panel Routing
function switchPanel(panelId) {
  currentPanel = panelId;
  
  // Update sidebar active state
  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.classList.remove('active');
  });
  
  const targetItem = Array.from(document.querySelectorAll('.sidebar-item')).find(item => {
    return item.getAttribute('onclick').includes(panelId);
  });
  if (targetItem) targetItem.classList.add('active');
  
  // Show active panel
  document.querySelectorAll('.content-panel').forEach(panel => {
    panel.classList.remove('active');
  });
  document.getElementById(`${panelId}-panel`).classList.add('active');
  
  // Update Header Title
  const titles = {
    dashboard: 'ESG Performance Dashboard',
    operations: 'ERP Operations Simulator',
    environmental: 'Environmental Sustainability',
    social: 'Social & CSR Initiatives',
    governance: 'Governance & Compliance',
    gamification: 'Gamification & Employee Hub',
    reports: 'Reports & Analytics',
    settings: 'Settings & Administration'
  };
  document.getElementById('viewport-title').textContent = titles[panelId] || 'EcoSphere';
  
  // Render specific view
  renderCurrentView();
}

// Subtab Switching
function switchSubTab(module, tabName) {
  currentSubTabs[module] = tabName;
  
  // Update active button styling
  const buttons = document.querySelectorAll(`.tab-${module}`);
  buttons.forEach(btn => btn.classList.remove('active'));
  
  const targetBtn = Array.from(buttons).find(btn => btn.getAttribute('onclick').includes(tabName));
  if (targetBtn) targetBtn.classList.add('active');
  
  // Show active subtab content
  const tabContents = document.querySelectorAll(`#${module} .tab-content, #${module}-panel .tab-content`);
  tabContents.forEach(content => content.classList.remove('active'));
  
  const targetContent = document.getElementById(`${module}-${tabName}-tab`);
  if (targetContent) targetContent.classList.add('active');
  
  renderCurrentView();
}

// Switch between prebuilt reports and custom report builder
function switchReportTab(subView) {
  currentReportSubView = subView;
  const buttons = document.querySelectorAll('#reports-panel .tab-btn');
  buttons.forEach(btn => btn.classList.remove('active'));
  
  const targetBtn = Array.from(buttons).find(btn => btn.getAttribute('onclick').includes(subView));
  if (targetBtn) targetBtn.classList.add('active');
  
  if (subView === 'prebuilt') {
    document.getElementById('reports-prebuilt').style.display = 'grid';
    document.getElementById('reports-builder').style.display = 'none';
  } else {
    document.getElementById('reports-prebuilt').style.display = 'none';
    document.getElementById('reports-builder').style.display = 'grid';
    populateBuilderDropdowns();
  }
}

// Identity Role changes
function handleUserChange(val) {
  const db = getDB();
  db.currentUser = val;
  saveDB(db);
  
  showToast(`Switched identity to: ${val === 'Admin' ? 'Administrator' : val}`, 'info');
  updateHeaderStats();
  renderCurrentView();
}

// Update stats in the top header
function updateHeaderStats() {
  const db = getDB();
  const select = document.getElementById('role-select');
  
  // Repopulate user options if empty
  if (select.options.length <= 1) {
    select.innerHTML = '<option value="Admin">Administrator (Manager)</option>';
    db.users.forEach(u => {
      const opt = document.createElement('option');
      opt.value = u.name;
      opt.textContent = `Employee: ${u.name} (${u.department})`;
      select.appendChild(opt);
    });
  }
  select.value = db.currentUser;
  
  const statsContainer = document.getElementById('user-stats-container');
  if (db.currentUser === 'Admin') {
    statsContainer.innerHTML = '';
  } else {
    const user = db.users.find(u => u.name === db.currentUser) || { xp: 0, points: 0 };
    statsContainer.innerHTML = `
      <div class="header-badge">
        <i data-lucide="shield" style="width: 16px; height: 16px;"></i>
        <span>${user.xp} XP</span>
      </div>
      <div class="header-badge points-badge">
        <i data-lucide="heart" style="width: 16px; height: 16px;"></i>
        <span>${user.points} Points</span>
      </div>
    `;
    lucide.createIcons();
  }
  
  // Update bell notification count
  const unreadNotifs = db.notifications.filter(n => !n.read).length;
  document.getElementById('notification-count').textContent = unreadNotifs;
}

// Toggle Notification Panel
function toggleNotifications() {
  const dropdown = document.getElementById('notification-dropdown');
  const isVisible = dropdown.style.display === 'flex';
  dropdown.style.display = isVisible ? 'none' : 'flex';
  if (!isVisible) {
    renderNotificationsList();
  }
}

// Render Notifications
function renderNotificationsList() {
  const db = getDB();
  const list = document.getElementById('notification-list');
  list.innerHTML = '';
  
  if (db.notifications.length === 0) {
    list.innerHTML = '<li class="notification-item" style="text-align: center; color: var(--text-muted);">No notifications</li>';
    return;
  }
  
  // Sort descending
  const sorted = [...db.notifications].reverse();
  sorted.forEach(notif => {
    const li = document.createElement('li');
    li.className = `notification-item ${notif.read ? '' : 'unread'} ${notif.type === 'warning' ? 'warning' : ''}`;
    li.innerHTML = `
      <div>${notif.text}</div>
      <span class="notification-item-time">${notif.date}</span>
    `;
    // Mark as read when opened
    li.onclick = () => {
      notif.read = true;
      const index = db.notifications.findIndex(n => n.id === notif.id);
      if (index !== -1) db.notifications[index].read = true;
      saveDB(db);
      updateHeaderStats();
      li.classList.remove('unread');
    };
    list.appendChild(li);
  });
}

function clearNotifications() {
  const db = getDB();
  db.notifications = [];
  saveDB(db);
  showToast("Notifications cleared", 'info');
  updateHeaderStats();
  renderNotificationsList();
}

function pushNotification(text, type = 'system') {
  const db = getDB();
  const now = new Date();
  const timeStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  
  const id = db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id)) + 1 : 1;
  db.notifications.push({ id, text, type, date: timeStr, read: false });
  saveDB(db);
  updateHeaderStats();
  showToast(text, type === 'warning' ? 'danger' : (type === 'badge' ? 'gam' : 'success'));
}

// Modal Helpers
function openModal(type) {
  // Populate dropdowns in modals if necessary
  const db = getDB();
  
  if (type === 'erp') {
    // Populate departments
    const deptSelect = document.getElementById('erp-dept');
    deptSelect.innerHTML = '';
    db.departments.filter(d => d.status === 'Active').forEach(d => {
      deptSelect.innerHTML += `<option value="${d.name}">${d.name}</option>`;
    });
    // Populate factors based on default type Purchase
    handleERPTypeChange('Purchase');
    
    // Set date field to today
    document.getElementById('erp-date').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'carbon') {
    const deptSelect = document.getElementById('carb-dept');
    deptSelect.innerHTML = '';
    db.departments.filter(d => d.status === 'Active').forEach(d => {
      deptSelect.innerHTML += `<option value="${d.name}">${d.name}</option>`;
    });
    document.getElementById('carb-date').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'goal') {
    const deptSelect = document.getElementById('goal-dept');
    deptSelect.innerHTML = '';
    db.departments.filter(d => d.status === 'Active').forEach(d => {
      deptSelect.innerHTML += `<option value="${d.name}">${d.name}</option>`;
    });
    document.getElementById('goal-deadline').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'csr') {
    const catSelect = document.getElementById('csr-cat');
    catSelect.innerHTML = '';
    db.categories.filter(c => c.type === 'CSR Activity' && c.status === 'Active').forEach(c => {
      catSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
    });
    document.getElementById('csr-date').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'compliance') {
    const auditSelect = document.getElementById('comp-audit');
    auditSelect.innerHTML = '';
    db.audits.forEach(a => {
      auditSelect.innerHTML += `<option value="${a.title}">${a.title} (${a.department})</option>`;
    });
    
    const ownerSelect = document.getElementById('comp-owner');
    ownerSelect.innerHTML = '';
    db.users.forEach(u => {
      ownerSelect.innerHTML += `<option value="${u.name}">${u.name} (${u.department})</option>`;
    });
    document.getElementById('comp-due').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'challenge') {
    const catSelect = document.getElementById('chal-cat');
    catSelect.innerHTML = '';
    db.categories.filter(c => c.type === 'Challenge' && c.status === 'Active').forEach(c => {
      catSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
    });
    document.getElementById('chal-due').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'audit') {
    const deptSelect = document.getElementById('aud-dept');
    deptSelect.innerHTML = '';
    db.departments.filter(d => d.status === 'Active').forEach(d => {
      deptSelect.innerHTML += `<option value="${d.name}">${d.name}</option>`;
    });
    document.getElementById('aud-date').value = new Date().toISOString().split('T')[0];
  }
  
  else if (type === 'department') {
    const headSelect = document.getElementById('dept-head');
    headSelect.innerHTML = '';
    db.users.forEach(u => {
      headSelect.innerHTML += `<option value="${u.name}">${u.name}</option>`;
    });
    
    const parentSelect = document.getElementById('dept-parent');
    parentSelect.innerHTML = '<option value="None">None</option>';
    db.departments.forEach(d => {
      parentSelect.innerHTML += `<option value="${d.name}">${d.name}</option>`;
    });
  }
  
  document.getElementById(`modal-${type}`).style.display = 'flex';
}

function closeModal(type) {
  document.getElementById(`modal-${type}`).style.display = 'none';
}

// Listen for clicks outside modal container to close
window.onclick = function(event) {
  if (event.target.className === 'modal-overlay') {
    event.target.style.display = 'none';
  }
  const dropdown = document.getElementById('notification-dropdown');
  const bell = document.querySelector('.notification-bell');
  if (dropdown && dropdown.style.display === 'flex' && !dropdown.contains(event.target) && !bell.contains(event.target)) {
    dropdown.style.display = 'none';
  }
};

// Dynamic changes in ERP Logger type
function handleERPTypeChange(type) {
  const db = getDB();
  const factorSelect = document.getElementById('erp-factor-link');
  factorSelect.innerHTML = '';
  
  // Filter factors matching the type (roughly map type to factor category)
  let matchingFactors = [];
  if (type === 'Purchase') {
    matchingFactors = db.emissionFactors.filter(f => f.category === 'Utility' || f.category === 'Waste');
  } else if (type === 'Manufacturing') {
    matchingFactors = db.emissionFactors.filter(f => f.category === 'Fleet/Fuel' || f.category === 'Utility');
  } else if (type === 'Expense') {
    matchingFactors = db.emissionFactors.filter(f => f.category === 'Business Travel' || f.category === 'Waste');
  } else if (type === 'Fleet') {
    matchingFactors = db.emissionFactors.filter(f => f.category === 'Fleet/Fuel');
  }
  
  if (matchingFactors.length === 0) {
    matchingFactors = db.emissionFactors;
  }
  
  matchingFactors.forEach(f => {
    factorSelect.innerHTML += `<option value="${f.name}">${f.name} (${f.factor} kg CO2e/${f.unit})</option>`;
  });
}

// -------------------------------------------------------------
// Score Calculations & Business Logics
// -------------------------------------------------------------

function calculateDepartmentScores(db) {
  const depts = db.departments;
  const weights = db.config.weights;
  
  // For each department, calculate ESG Scores
  const deptScores = depts.map(dept => {
    // 1. Environmental Score
    // Goals Assigned to Department
    const deptGoals = db.environmentalGoals.filter(g => g.department === dept.name && g.status === 'Active');
    let goalsPerformance = 80; // default if no goals
    if (deptGoals.length > 0) {
      const sumProgress = deptGoals.reduce((sum, g) => {
        const progress = Math.min(100, Math.max(0, (g.currentValue / g.targetValue) * 100));
        return sum + progress;
      }, 0);
      goalsPerformance = sumProgress / deptGoals.length;
    }
    
    // Carbon Footprint performance (lower is better, relative to other departments)
    const deptEmissions = db.carbonTransactions
      .filter(t => t.department === dept.name)
      .reduce((sum, t) => sum + t.calculatedEmission, 0);
      
    const totalEmissions = db.carbonTransactions.reduce((sum, t) => sum + t.calculatedEmission, 0);
    let carbonPerformance = 100;
    if (totalEmissions > 0) {
      // Deduct score based on department share of total carbon emissions
      carbonPerformance = Math.max(0, 100 - (deptEmissions / totalEmissions) * 60);
    }
    
    const envScore = Math.min(100, Math.max(0, Math.round(goalsPerformance * 0.6 + carbonPerformance * 0.4)));
    
    // 2. Social Score
    // CSR Activities participation of employees in this department
    const deptEmployees = db.users.filter(u => u.department === dept.name).map(u => u.name);
    let socialScore = 50; // base score if no users
    if (deptEmployees.length > 0) {
      const approvedParticipations = db.employeeParticipations.filter(p => 
        deptEmployees.includes(p.employee) && p.approvalStatus === 'Approved'
      ).length;
      
      // Calculate participation rate: approved participations / employee count
      const participationRate = (approvedParticipations / deptEmployees.length) * 100;
      socialScore = Math.min(100, Math.round(participationRate + 50));
    }
    
    // 3. Governance Score
    // Policy acknowledgements rate
    let ackRate = 100;
    if (deptEmployees.length > 0 && db.policies.length > 0) {
      const totalPossibleAcks = deptEmployees.length * db.policies.filter(p => p.status === 'Active').length;
      const actualAcks = db.policyAcknowledgements.filter(a => 
        deptEmployees.includes(a.employee) && a.status === 'Acknowledged'
      ).length;
      ackRate = totalPossibleAcks > 0 ? (actualAcks / totalPossibleAcks) * 100 : 100;
    }
    
    // Compliance open issues deduction
    const openIssues = db.complianceIssues.filter(i => 
      i.status === 'Open' && deptEmployees.includes(i.owner)
    ).length;
    const compliancePerformance = Math.max(0, 100 - (openIssues * 15));
    
    const govScore = Math.min(100, Math.max(0, Math.round(ackRate * 0.7 + compliancePerformance * 0.3)));
    
    // Total Weighted Score
    const totalScore = Math.round((envScore * weights.Environmental + socialScore * weights.Social + govScore * weights.Governance) / 100);
    
    return {
      department: dept.name,
      envScore,
      socialScore,
      govScore,
      totalScore,
      headCount: dept.employeeCount,
      head: dept.head
    };
  });
  
  return deptScores;
}

function calculateOverallESGScore(db, deptScores) {
  const totalEmployees = deptScores.reduce((sum, d) => sum + d.headCount, 0);
  if (totalEmployees === 0) return 0;
  
  const sumWeightedScores = deptScores.reduce((sum, d) => sum + (d.totalScore * d.headCount), 0);
  return Math.round(sumWeightedScores / totalEmployees);
}

// -------------------------------------------------------------
// Render Functions
// -------------------------------------------------------------

function renderCurrentView() {
  // Update header widgets
  updateHeaderStats();
  
  // Show/Hide Admin elements globally based on current user
  const db = getDB();
  const isAdmin = db.currentUser === 'Admin';
  
  document.querySelectorAll('.admin-only').forEach(el => {
    el.style.display = isAdmin ? 'inline-flex' : 'none';
  });
  
  // Call view renderer
  if (currentPanel === 'dashboard') renderDashboardView();
  else if (currentPanel === 'operations') renderOperationsView();
  else if (currentPanel === 'environmental') renderEnvironmentalView();
  else if (currentPanel === 'social') renderSocialView();
  else if (currentPanel === 'governance') renderGovernanceView();
  else if (currentPanel === 'gamification') renderGamificationView();
  else if (currentPanel === 'reports') renderReportsView();
  else if (currentPanel === 'settings') renderSettingsView();
}

// 1. DASHBOARD VIEW
function renderDashboardView() {
  const db = getDB();
  const deptScores = calculateDepartmentScores(db);
  const overallScore = calculateOverallESGScore(db, deptScores);
  
  // Set card scores
  document.getElementById('dash-esg-score').textContent = overallScore;
  
  // Average segment scores
  const avgEnv = Math.round(deptScores.reduce((sum, d) => sum + d.envScore, 0) / deptScores.length) || 0;
  const avgSoc = Math.round(deptScores.reduce((sum, d) => sum + d.socialScore, 0) / deptScores.length) || 0;
  const avgGov = Math.round(deptScores.reduce((sum, d) => sum + d.govScore, 0) / deptScores.length) || 0;
  
  document.getElementById('dash-env-score').textContent = avgEnv;
  document.getElementById('dash-soc-score').textContent = avgSoc;
  document.getElementById('dash-gov-score').textContent = avgGov;
  
  // Render scorecard table
  const tbody = document.getElementById('dept-scorecard-table');
  tbody.innerHTML = '';
  deptScores.forEach(d => {
    tbody.innerHTML += `
      <tr>
        <td><strong>${d.department}</strong></td>
        <td><span class="score-env" style="font-weight:600;">${d.envScore}</span></td>
        <td><span class="score-soc" style="font-weight:600;">${d.socialScore}</span></td>
        <td><span class="score-gov" style="font-weight:600;">${d.govScore}</span></td>
        <td><strong>${d.totalScore}</strong></td>
        <td>${d.head}</td>
        <td>${d.headCount}</td>
      </tr>
    `;
  });
  
  // Render Leaderboard widget
  const leaderBoard = document.getElementById('dashboard-leaderboard');
  leaderBoard.innerHTML = '';
  
  // Rank users by XP descending
  const sortedUsers = [...db.users].sort((a, b) => b.xp - a.xp).slice(0, 5);
  sortedUsers.forEach((u, i) => {
    const rankClass = i === 0 ? 'rank-1' : (i === 1 ? 'rank-2' : (i === 2 ? 'rank-3' : ''));
    leaderBoard.innerHTML += `
      <div class="leaderboard-row">
        <div class="leaderboard-left">
          <div class="leaderboard-rank ${rankClass}">${i + 1}</div>
          <div>
            <div class="leaderboard-name">${u.name}</div>
            <div class="leaderboard-dept">${u.department}</div>
          </div>
        </div>
        <div class="leaderboard-right">${u.xp} XP</div>
      </div>
    `;
  });
  
  // Dynamic AI Insights text based on lowest average score segment
  const minVal = Math.min(avgEnv, avgSoc, avgGov);
  let insightText = "";
  if (minVal === avgEnv) {
    insightText = "<strong>EMERALD ADVISORY</strong>: Environmental scores are lagging. Carbon transaction analysis indicates Scope 1 fleet fuel emissions represent 53% of operational footprints. <em>Action: Try activating more energy-saving challenges, or configure stricter emission factors for transport.</em>";
  } else if (minVal === avgSoc) {
    insightText = "<strong>SKY ADVISORY</strong>: Social rating is down due to a lack of active CSR activity participations. <em>Action: Coordinate new community mentorship events, or switch to Employee View to log participation records and upload proof.</em>";
  } else {
    insightText = "<strong>INDIGO ADVISORY</strong>: Governance score requires attention. 2 compliance audits are currently in progress, and outstanding policy acknowledgements remain in Sales and HR. <em>Action: Dispatch automated acknowledgement alerts to pending employees.</em>";
  }
  document.getElementById('dashboard-ai-insights').innerHTML = insightText;
  
  // Load Chart.js Visualization
  renderDashboardChart(deptScores);
}

function renderDashboardChart(deptScores) {
  const ctx = document.getElementById('dashboardChart').getContext('2d');
  
  // Destroy existing chart to avoid overlay issues
  if (activeChart) {
    activeChart.destroy();
  }
  
  const labels = deptScores.map(d => d.department);
  const envData = deptScores.map(d => d.envScore);
  const socData = deptScores.map(d => d.socialScore);
  const govData = deptScores.map(d => d.govScore);
  const totalData = deptScores.map(d => d.totalScore);
  
  activeChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Environmental',
          data: envData,
          backgroundColor: 'rgba(16, 185, 129, 0.75)',
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'Social',
          data: socData,
          backgroundColor: 'rgba(14, 165, 233, 0.75)',
          borderColor: '#0ea5e9',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'Governance',
          data: govData,
          backgroundColor: 'rgba(99, 102, 241, 0.75)',
          borderColor: '#6366f1',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'Total ESG Score',
          data: totalData,
          type: 'line',
          borderColor: '#f59e0b',
          backgroundColor: 'transparent',
          borderWidth: 3,
          pointBackgroundColor: '#f59e0b',
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#f3f4f6', font: { family: 'Outfit', size: 12 } }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#9ca3af', font: { family: 'Outfit' } }
        },
        y: {
          min: 0,
          max: 100,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#9ca3af', font: { family: 'Outfit' } }
        }
      }
    }
  });
}

// 2. OPERATIONS SIMULATOR VIEW
function renderOperationsView() {
  const db = getDB();
  const tbody = document.getElementById('erp-transactions-table');
  tbody.innerHTML = '';
  
  db.erpOperations.forEach(op => {
    // Find matching carbon transaction
    const linkedCarb = db.carbonTransactions.find(c => c.sourceRecord === op.id);
    const statusText = linkedCarb 
      ? `<span class="badge-label badge-active"><i data-lucide="check"></i> Calculated: ${linkedCarb.calculatedEmission} kg CO2e</span>`
      : `<span class="badge-label badge-draft">No Emission Logged</span>`;
      
    tbody.innerHTML += `
      <tr>
        <td><strong>${op.id}</strong></td>
        <td><span class="badge-label badge-pending">${op.type}</span></td>
        <td>${op.details}</td>
        <td>${op.value}</td>
        <td>${op.unit}</td>
        <td>${op.factorLink}</td>
        <td>${op.department}</td>
        <td>${op.date}</td>
        <td>${statusText}</td>
      </tr>
    `;
  });
  lucide.createIcons();
}

// 3. ENVIRONMENTAL VIEW
function renderEnvironmentalView() {
  const db = getDB();
  const tab = currentSubTabs.env;
  
  if (tab === 'transactions') {
    const tbody = document.getElementById('carbon-transactions-table');
    tbody.innerHTML = '';
    // Sort descending by date
    const sortedTrans = [...db.carbonTransactions].sort((a,b) => new Date(b.date) - new Date(a.date));
    sortedTrans.forEach(t => {
      tbody.innerHTML += `
        <tr>
          <td>${t.date}</td>
          <td><strong>${t.sourceRecord}</strong></td>
          <td>${t.sourceType}</td>
          <td>${t.quantity}</td>
          <td><span class="score-env" style="font-weight:600;">${t.calculatedEmission}</span></td>
          <td>${t.department}</td>
        </tr>
      `;
    });
  } 
  
  else if (tab === 'factors') {
    const tbody = document.getElementById('factors-table');
    tbody.innerHTML = '';
    db.emissionFactors.forEach(f => {
      tbody.innerHTML += `
        <tr>
          <td><strong>${f.name}</strong></td>
          <td>${f.category}</td>
          <td>${f.factor}</td>
          <td>${f.unit}</td>
          <td>${f.description}</td>
          <td><span class="badge-label badge-active">${f.status}</span></td>
        </tr>
      `;
    });
  } 
  
  else if (tab === 'products') {
    const tbody = document.getElementById('products-table');
    tbody.innerHTML = '';
    db.products.forEach(p => {
      const recColor = p.recyclable === 'Yes' ? 'color-env' : 'color-danger';
      tbody.innerHTML += `
        <tr>
          <td><strong>${p.name}</strong></td>
          <td>${p.footprint}</td>
          <td><span style="color: var(--${recColor}); font-weight:600;">${p.recyclable}</span></td>
          <td><span class="badge-label badge-pending">${p.supplierRating}</span></td>
          <td><span class="badge-label badge-active">${p.status}</span></td>
        </tr>
      `;
    });
  } 
  
  else if (tab === 'goals') {
    const tbody = document.getElementById('goals-table');
    tbody.innerHTML = '';
    db.environmentalGoals.forEach((g, index) => {
      const progress = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
      tbody.innerHTML += `
        <tr>
          <td><strong>${g.title}</strong></td>
          <td>${g.category}</td>
          <td>${g.targetValue} ${g.unit}</td>
          <td>${g.currentValue} ${g.unit}</td>
          <td>
            <div style="display:flex; align-items:center; gap: 8px;">
              <div style="flex-grow:1; background-color: var(--bg-tertiary); height: 8px; border-radius:4px; overflow:hidden;">
                <div style="width: ${progress}%; background: var(--color-env-grad); height: 100%;"></div>
              </div>
              <span style="font-size:0.75rem; font-weight:600;">${progress}%</span>
            </div>
          </td>
          <td>${g.deadline}</td>
          <td>${g.department}</td>
          <td>
            ${db.currentUser === 'Admin' ? `
              <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.75rem;" onclick="logGoalProgress(${index})">
                Update
              </button>
            ` : `<span class="badge-label badge-active">${g.status}</span>`}
          </td>
        </tr>
      `;
    });
  }
}

// Render goal progress dialog
function logGoalProgress(idx) {
  const db = getDB();
  const goal = db.environmentalGoals[idx];
  const newVal = prompt(`Update progress for goal "${goal.title}":\nCurrent Value: ${goal.currentValue} ${goal.unit}\nEnter new value:`, goal.currentValue);
  if (newVal !== null && !isNaN(newVal)) {
    goal.currentValue = parseFloat(newVal);
    saveDB(db);
    showToast(`Updated goal: ${goal.title}`, 'success');
    renderCurrentView();
  }
}

// 4. SOCIAL VIEW
function renderSocialView() {
  const db = getDB();
  const tab = currentSubTabs.soc;
  const isAdmin = db.currentUser === 'Admin';
  
  if (tab === 'csr') {
    const tbody = document.getElementById('csr-activities-table');
    tbody.innerHTML = '';
    db.csrActivities.forEach(csr => {
      // Find if current user has joined
      const joined = db.employeeParticipations.find(p => p.activity === csr.title && p.employee === db.currentUser);
      let actionBtn = '';
      
      if (!isAdmin) {
        if (!joined) {
          actionBtn = `<button class="btn btn-soc" style="padding:6px 12px; font-size:0.75rem;" onclick="joinCSR('${csr.title}')">Join Activity</button>`;
        } else if (joined.approvalStatus === 'Pending') {
          // If proof is needed and not uploaded, allow submitting proof
          if (db.config.settings.evidenceReq && !joined.proof) {
            actionBtn = `<button class="btn btn-gam" style="padding:6px 12px; font-size:0.75rem;" onclick="openProofModal('csr', '${csr.title}')">Submit Proof</button>`;
          } else {
            actionBtn = `<span class="badge-label badge-pending">Submitted (Pending Approval)</span>`;
          }
        } else {
          actionBtn = `<span class="badge-label badge-active">Joined (${joined.approvalStatus})</span>`;
        }
      } else {
        // Admin
        actionBtn = `<span style="font-size:0.8rem; color:var(--text-muted);">Managed by HR</span>`;
      }
      
      tbody.innerHTML += `
        <tr>
          <td><strong>${csr.title}</strong></td>
          <td>${csr.description}</td>
          <td>${csr.category}</td>
          <td>${csr.date}</td>
          <td>${csr.organizer}</td>
          <td><span style="color:var(--color-soc); font-weight:600;">+${csr.pointsOffered} Pts</span></td>
          <td><span class="badge-label ${csr.status === 'Completed' ? 'badge-active' : 'badge-pending'}">${csr.status}</span></td>
          <td>${actionBtn}</td>
        </tr>
      `;
    });
  } 
  
  else if (tab === 'participation') {
    const tbody = document.getElementById('csr-participations-table');
    tbody.innerHTML = '';
    db.employeeParticipations.forEach((p, index) => {
      let actionCell = '';
      if (isAdmin && p.approvalStatus === 'Pending') {
        actionCell = `
          <button class="btn btn-primary" style="padding: 4px 8px; font-size: 0.7rem;" onclick="approveParticipation('csr', ${index}, true)">Approve</button>
          <button class="btn btn-danger" style="padding: 4px 8px; font-size: 0.7rem;" onclick="approveParticipation('csr', ${index}, false)">Reject</button>
        `;
      } else {
        actionCell = `<span style="font-size:0.8rem; color:var(--text-muted);">${p.approvalStatus === 'Approved' ? 'Processed' : 'No Action'}</span>`;
      }
      
      tbody.innerHTML += `
        <tr>
          <td><strong>${p.employee}</strong></td>
          <td>${p.activity}</td>
          <td>${p.proof ? `<span style="color:var(--color-soc); text-decoration:underline; cursor:pointer;" onclick="alert('Viewing Proof File: ' + '${p.proof}')"><i data-lucide="file-text" style="width:14px; height:14px; display:inline-block; vertical-align:middle; margin-right:4px;"></i>${p.proof}</span>` : '<em>No proof uploaded</em>'}</td>
          <td>${p.completionDate || '--'}</td>
          <td>${p.pointsEarned ? `+${p.pointsEarned}` : '--'}</td>
          <td><span class="badge-label ${p.approvalStatus === 'Approved' ? 'badge-active' : (p.approvalStatus === 'Pending' ? 'badge-pending' : 'badge-archived')}">${p.approvalStatus}</span></td>
          <td>${actionCell}</td>
        </tr>
      `;
    });
    lucide.createIcons();
  }
}

// Join a CSR activity (for employees)
function joinCSR(title) {
  const db = getDB();
  const csr = db.csrActivities.find(c => c.title === title);
  
  // Create participation record
  db.employeeParticipations.push({
    employee: db.currentUser,
    activity: title,
    proof: "",
    approvalStatus: "Pending",
    pointsEarned: 0,
    completionDate: new Date().toISOString().split('T')[0]
  });
  
  saveDB(db);
  pushNotification(`You joined CSR Activity: ${title}. ${db.config.settings.evidenceReq ? 'Please upload evidence proof.' : ''}`, 'system');
  renderCurrentView();
}

// 5. GOVERNANCE VIEW
function renderGovernanceView() {
  const db = getDB();
  const tab = currentSubTabs.gov;
  const isAdmin = db.currentUser === 'Admin';
  
  if (tab === 'policies') {
    const tbody = document.getElementById('policies-table');
    tbody.innerHTML = '';
    db.policies.forEach(pol => {
      let actionCell = '';
      if (!isAdmin) {
        const acked = db.policyAcknowledgements.find(a => a.policy === pol.title && a.employee === db.currentUser);
        if (!acked || acked.status === 'Pending') {
          actionCell = `<button class="btn btn-gov" style="padding: 6px 12px; font-size: 0.75rem;" onclick="acknowledgePolicy('${pol.title}')">Acknowledge</button>`;
        } else {
          actionCell = `<span class="badge-label badge-active"><i data-lucide="check"></i> Acknowledged</span>`;
        }
      } else {
        actionCell = `<span style="font-size:0.8rem; color:var(--text-muted);">Active Version</span>`;
      }
      
      tbody.innerHTML += `
        <tr>
          <td><strong>${pol.title}</strong></td>
          <td>${pol.description}</td>
          <td><span class="badge-label badge-pending">${pol.module}</span></td>
          <td>${pol.version}</td>
          <td><span class="badge-label badge-active">${pol.status}</span></td>
          <td>${actionCell}</td>
        </tr>
      `;
    });
    lucide.createIcons();
  } 
  
  else if (tab === 'acknowledgements') {
    const tbody = document.getElementById('acknowledgements-table');
    tbody.innerHTML = '';
    db.policyAcknowledgements.forEach(a => {
      tbody.innerHTML += `
        <tr>
          <td><strong>${a.employee}</strong></td>
          <td>${a.policy}</td>
          <td>${a.acknowledgedDate || '--'}</td>
          <td><span class="badge-label ${a.status === 'Acknowledged' ? 'badge-active' : 'badge-pending'}">${a.status}</span></td>
        </tr>
      `;
    });
  } 
  
  else if (tab === 'audits') {
    const tbody = document.getElementById('audits-table');
    tbody.innerHTML = '';
    db.audits.forEach(aud => {
      tbody.innerHTML += `
        <tr>
          <td><strong>${aud.title}</strong></td>
          <td>${aud.auditor}</td>
          <td>${aud.date}</td>
          <td>${aud.department}</td>
          <td><span class="badge-label badge-pending">${aud.scope}</span></td>
          <td><span class="badge-label badge-active">${aud.status}</span></td>
        </tr>
      `;
    });
  } 
  
  else if (tab === 'compliance') {
    const tbody = document.getElementById('compliance-table');
    tbody.innerHTML = '';
    const today = new Date();
    
    db.complianceIssues.forEach((issue, index) => {
      const isOverdue = issue.status === 'Open' && new Date(issue.dueDate) < today;
      let statusBadge = '';
      
      if (issue.status === 'Resolved') {
        statusBadge = `<span class="badge-label badge-resolved">Resolved</span>`;
      } else if (isOverdue) {
        statusBadge = `<span class="badge-label badge-overdue"><i data-lucide="clock"></i> OVERDUE</span>`;
      } else {
        statusBadge = `<span class="badge-label badge-open">Open</span>`;
      }
      
      let actionCell = '';
      if (issue.status === 'Open') {
        actionCell = `
          <button class="btn btn-soc" style="padding: 4px 8px; font-size: 0.7rem; margin-right: 4px;" onclick="openAIAdvisor('${issue.id}')">
            <i data-lucide="sparkles" style="width:12px; height:12px; display:inline-block; vertical-align:middle; margin-right:2px;"></i> AI Plan
          </button>
        `;
        if (isAdmin) {
          actionCell += `
            <button class="btn btn-primary" style="padding: 4px 8px; font-size: 0.7rem;" onclick="resolveComplianceIssue(${index})">
              Resolve
            </button>
          `;
        }
      } else {
        actionCell = `<span style="font-size:0.8rem; color:var(--text-muted);">Resolved</span>`;
      }
      
      tbody.innerHTML += `
        <tr>
          <td><strong>${issue.id}</strong></td>
          <td>${issue.audit}</td>
          <td><span style="font-weight:600; color:${issue.severity === 'High' ? 'var(--color-danger)' : (issue.severity === 'Medium' ? 'var(--color-warning)' : 'var(--color-soc)')}">${issue.severity}</span></td>
          <td>${issue.description}</td>
          <td>${issue.owner}</td>
          <td class="${isOverdue ? 'color-danger' : ''}" style="font-weight:${isOverdue ? '600' : 'normal'};">${issue.dueDate}</td>
          <td>${statusBadge}</td>
          <td>${actionCell}</td>
        </tr>
      `;
    });
    lucide.createIcons();
  }
}

// Acknowledge governance policy
function acknowledgePolicy(title) {
  const db = getDB();
  // Find or create acknowledgment
  let ack = db.policyAcknowledgements.find(a => a.policy === title && a.employee === db.currentUser);
  if (!ack) {
    ack = { employee: db.currentUser, policy: title, acknowledgedDate: "", status: "Pending" };
    db.policyAcknowledgements.push(ack);
  }
  
  ack.status = 'Acknowledged';
  ack.acknowledgedDate = new Date().toISOString().split('T')[0];
  
  saveDB(db);
  pushNotification(`You acknowledged policy: ${title}`, 'success');
  
  // Trigger Badge Check
  checkBadgesAward(db, db.currentUser);
  
  renderCurrentView();
}

// Admin resolve compliance issue
function resolveComplianceIssue(idx) {
  const db = getDB();
  const issue = db.complianceIssues[idx];
  issue.status = 'Resolved';
  saveDB(db);
  showToast(`Compliance issue ${issue.id} marked as Resolved.`, 'success');
  renderCurrentView();
}

// 6. GAMIFICATION VIEW
function renderGamificationView() {
  const db = getDB();
  const tab = currentSubTabs.gam;
  const isAdmin = db.currentUser === 'Admin';
  
  if (tab === 'challenges') {
    const grid = document.getElementById('challenges-grid');
    grid.innerHTML = '';
    
    // Filter active or draft depending on user role
    const filteredChal = isAdmin 
      ? db.challenges 
      : db.challenges.filter(c => c.status === 'Active');
      
    if (filteredChal.length === 0) {
      grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No challenges available.</div>';
      return;
    }
    
    filteredChal.forEach(c => {
      // Check user participation status
      const joined = db.challengeParticipations.find(p => p.challenge === c.title && p.employee === db.currentUser);
      
      let actionHtml = '';
      if (!isAdmin) {
        if (!joined) {
          actionHtml = `<button class="btn btn-gam" style="width:100%;" onclick="joinChallenge('${c.title}')">Accept Challenge</button>`;
        } else if (joined.approvalStatus === 'Pending') {
          if (c.evidenceRequired === 'Yes' && !joined.proof) {
            actionHtml = `<button class="btn btn-soc" style="width:100%;" onclick="openProofModal('challenge', '${c.title}')">Submit Proof</button>`;
          } else {
            actionHtml = `<button class="btn btn-secondary" style="width:100%;" disabled>Under Review</button>`;
          }
        } else if (joined.approvalStatus === 'Approved') {
          actionHtml = `<div class="badge-label badge-active" style="width:100%; justify-content:center;"><i data-lucide="check"></i> Completed (+${c.xp} XP)</div>`;
        }
      } else {
        // Admin - display state workflow buttons
        actionHtml = `<div style="display:flex; flex-direction:column; gap:6px; width:100%;">`;
        if (c.status === 'Draft') {
          actionHtml += `<button class="btn btn-primary" onclick="setChallengeStatus('${c.title}', 'Active')">Publish (Activate)</button>`;
        } else if (c.status === 'Active') {
          actionHtml += `<button class="btn btn-secondary" onclick="setChallengeStatus('${c.title}', 'Archived')">Archive</button>`;
        } else if (c.status === 'Under Review') {
          actionHtml += `<button class="btn btn-gam" onclick="reviewChallengeParticipation('${c.title}')">Review Submissions</button>`;
        }
        actionHtml += `</div>`;
      }
      
      grid.innerHTML += `
        <div class="card challenge-card card-gam">
          <div>
            <div class="challenge-header">
              <span class="challenge-xp-badge">+${c.xp} XP</span>
              <span class="challenge-difficulty">${c.difficulty}</span>
              <span class="badge-label ${c.status === 'Active' ? 'badge-active' : (c.status === 'Draft' ? 'badge-draft' : 'badge-archived')}" style="margin-left:auto;">${c.status}</span>
            </div>
            <div class="challenge-body">
              <div class="challenge-title">${c.title}</div>
              <div class="challenge-desc">${c.description}</div>
            </div>
          </div>
          <div class="challenge-meta">
            <div>Category: <strong>${c.category}</strong></div>
            <div style="margin-top: 4px;">Deadline: <strong>${c.due || c.deadline}</strong></div>
            <div style="margin-top: 4px;">Evidence Required: <strong>${c.evidenceRequired}</strong></div>
          </div>
          <div class="challenge-footer">
            ${actionHtml}
          </div>
        </div>
      `;
    });
    lucide.createIcons();
  } 
  
  else if (tab === 'badges') {
    const grid = document.getElementById('badges-grid');
    grid.innerHTML = '';
    
    // Check locked status against current employee
    const userObj = db.users.find(u => u.name === db.currentUser);
    const userBadges = userObj ? userObj.badges : [];
    
    db.badges.forEach(b => {
      const isLocked = db.currentUser !== 'Admin' && !userBadges.includes(b.name);
      
      grid.innerHTML += `
        <div class="badge-card ${isLocked ? 'locked' : ''}">
          <div class="badge-icon-wrapper">
            <i data-lucide="${b.icon || 'award'}"></i>
          </div>
          <div class="badge-name">${b.name}</div>
          <div class="badge-desc">${b.description}</div>
          <div style="font-size:0.65rem; color:var(--color-gam); margin-top:8px; font-weight:600;">Rule: ${b.unlockRule}</div>
        </div>
      `;
    });
    lucide.createIcons();
  } 
  
  else if (tab === 'rewards') {
    const grid = document.getElementById('rewards-grid');
    grid.innerHTML = '';
    
    const userObj = db.users.find(u => u.name === db.currentUser) || { points: 0 };
    
    db.rewards.forEach(r => {
      let actionBtn = '';
      if (!isAdmin) {
        const canAfford = userObj.points >= r.pointsRequired;
        const inStock = r.stock > 0;
        
        actionBtn = `
          <button class="btn btn-soc" style="width: 100%; margin-top: 14px;" 
            ${(!canAfford || !inStock) ? 'disabled' : ''} 
            onclick="redeemReward('${r.name}')">
            ${!inStock ? 'Out of Stock' : (canAfford ? 'Redeem Item' : 'Insufficient Points')}
          </button>
        `;
      } else {
        actionBtn = `<span style="font-size:0.75rem; color:var(--text-muted); display:block; margin-top:14px; text-align:center;">Managed by Admin</span>`;
      }
      
      grid.innerHTML += `
        <div class="card reward-card card-soc">
          <div>
            <div class="reward-points">${r.pointsRequired} Pts</div>
            <h3 style="font-size: 1.05rem; margin-bottom: 6px;">${r.name}</h3>
            <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.35;">${r.description}</p>
          </div>
          <div class="reward-stock">
            <span>Stock: <strong>${r.stock}</strong> available</span>
            <span class="badge-label badge-active">${r.status}</span>
          </div>
          ${actionBtn}
        </div>
      `;
    });
  } 
  
  else if (tab === 'leaderboards') {
    // Detailed rankings lists
    const empTbody = document.getElementById('employee-leaderboard-full');
    empTbody.innerHTML = '';
    const sortedUsers = [...db.users].sort((a,b) => b.xp - a.xp);
    sortedUsers.forEach((u, i) => {
      empTbody.innerHTML += `
        <tr>
          <td><strong>#${i + 1}</strong></td>
          <td><strong>${u.name}</strong></td>
          <td>${u.department}</td>
          <td><span style="color:var(--color-gam); font-weight:600;">${u.xp} XP</span></td>
        </tr>
      `;
    });
    
    const deptTbody = document.getElementById('dept-leaderboard-full');
    deptTbody.innerHTML = '';
    const deptScores = calculateDepartmentScores(db);
    const sortedDepts = [...deptScores].sort((a,b) => b.totalScore - a.totalScore);
    sortedDepts.forEach((d, i) => {
      deptTbody.innerHTML += `
        <tr>
          <td><strong>#${i + 1}</strong></td>
          <td><strong>${d.department}</strong></td>
          <td><span style="color:var(--color-env); font-weight:600;">${d.totalScore}</span></td>
        </tr>
      `;
    });
  }
}

// Join sustainability challenge
function joinChallenge(title) {
  const db = getDB();
  db.challengeParticipations.push({
    challenge: title,
    employee: db.currentUser,
    progress: 0,
    proof: "",
    approvalStatus: "Pending",
    xpAwarded: 0
  });
  saveDB(db);
  pushNotification(`You accepted challenge: ${title}. Complete criteria and upload proof.`, 'system');
  renderCurrentView();
}

// Set challenge lifecycle status (Admin)
function setChallengeStatus(title, status) {
  const db = getDB();
  const chal = db.challenges.find(c => c.title === title);
  if (chal) {
    chal.status = status;
    saveDB(db);
    showToast(`Challenge "${title}" status set to ${status}.`, 'success');
    renderCurrentView();
  }
}

// Review submissions for challenge (Admin popup helper)
function reviewChallengeParticipation(title) {
  const db = getDB();
  const participations = db.challengeParticipations.filter(p => p.challenge === title && p.approvalStatus === 'Pending');
  
  if (participations.length === 0) {
    alert("No pending completions to approve for this challenge.");
    return;
  }
  
  // Quick approve dialog for simplicity
  const p = participations[0];
  const accept = confirm(`Pending submission for "${title}" by ${p.employee}.\nProof attached: ${p.proof || 'None'}\n\nApprove this completion and award XP?`);
  
  const idx = db.challengeParticipations.findIndex(cp => cp.challenge === title && cp.employee === p.employee);
  if (idx !== -1) {
    approveParticipation('challenge', idx, accept);
  }
}

// Redeem Reward catalog items
function redeemReward(name) {
  const db = getDB();
  const user = db.users.find(u => u.name === db.currentUser);
  const reward = db.rewards.find(r => r.name === name);
  
  if (!user || !reward) return;
  if (reward.stock <= 0) {
    showToast("Reward out of stock!", 'danger');
    return;
  }
  if (user.points < reward.pointsRequired) {
    showToast("Insufficient points!", 'danger');
    return;
  }
  
  // Deduct points, decrease stock
  user.points -= reward.pointsRequired;
  reward.stock -= 1;
  user.rewards.push(name);
  
  saveDB(db);
  pushNotification(`Redeemed Reward: ${name}! Deducted ${reward.pointsRequired} points.`, 'success');
  renderCurrentView();
}

// 7. REPORTS VIEW
function renderReportsView() {
  // Filters populate when tab changes, but we ensure selectors have standard values
  // Subview toggle handles sub-render
}

function populateBuilderDropdowns() {
  const db = getDB();
  
  // Departments
  const deptSelect = document.getElementById('rep-filter-dept');
  deptSelect.innerHTML = '<option value="All">All Departments</option>';
  db.departments.forEach(d => {
    deptSelect.innerHTML += `<option value="${d.name}">${d.name}</option>`;
  });
  
  // Categories
  const catSelect = document.getElementById('rep-filter-category');
  catSelect.innerHTML = '<option value="All">All Categories</option>';
  db.categories.forEach(c => {
    catSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });
  
  // Employees
  const empSelect = document.getElementById('rep-filter-employee');
  empSelect.innerHTML = '<option value="All">All Employees</option>';
  db.users.forEach(u => {
    empSelect.innerHTML += `<option value="${u.name}">${u.name}</option>`;
  });
  
  // Challenges
  const chalSelect = document.getElementById('rep-filter-challenge');
  chalSelect.innerHTML = '<option value="All">All Challenges</option>';
  db.challenges.forEach(c => {
    chalSelect.innerHTML += `<option value="${c.title}">${c.title}</option>`;
  });
}

// Generate Prebuilt Standard reports
function generatePrebuiltReport(type) {
  switchReportTab('builder'); // Navigate to builder page to show printed layout
  
  const db = getDB();
  const printTitle = document.getElementById('report-print-title');
  const printMeta = document.getElementById('report-print-meta');
  const previewArea = document.getElementById('report-rendered-content');
  
  const now = new Date().toISOString().split('T')[0];
  printMeta.textContent = `Generated: ${now} | Standard Prebuilt Template`;
  
  if (type === 'environmental') {
    printTitle.textContent = "EcoSphere Environmental Performance Report";
    
    const carbonTotal = db.carbonTransactions.reduce((sum, t) => sum + t.calculatedEmission, 0);
    const goalsCount = db.environmentalGoals.length;
    
    let html = `
      <div style="margin-bottom: 24px;">
        <h4 style="color:var(--color-env); margin-bottom: 8px;">1. Executive Summary</h4>
        <p style="font-size:0.9rem; line-height: 1.4;">This report details scope emissions generated from corporate ERP operations alongside departmental sustainability goals. Total Carbon footprint logged is <strong>${carbonTotal} kg CO2e</strong> across <strong>${db.carbonTransactions.length} operations</strong>.</p>
      </div>
      
      <div style="margin-bottom: 24px;">
        <h4 style="color:var(--color-env); margin-bottom: 8px;">2. Carbon Operations Breakdown</h4>
        <table style="width:100%; font-size:0.8rem; margin-top:8px;">
          <thead>
            <tr><th>Date</th><th>Record ID</th><th>Source Module</th><th>Emission (kg CO2e)</th><th>Department</th></tr>
          </thead>
          <tbody>
    `;
    db.carbonTransactions.forEach(t => {
      html += `<tr><td>${t.date}</td><td>${t.sourceRecord}</td><td>${t.sourceType}</td><td>${t.calculatedEmission}</td><td>${t.department}</td></tr>`;
    });
    html += `
          </tbody>
        </table>
      </div>
      
      <div>
        <h4 style="color:var(--color-env); margin-bottom: 8px;">3. Sustainability Goal Tracking</h4>
        <table style="width:100%; font-size:0.8rem; margin-top:8px;">
          <thead>
            <tr><th>Goal Target</th><th>Target Value</th><th>Current Value</th><th>Deadline</th><th>Department</th></tr>
          </thead>
          <tbody>
    `;
    db.environmentalGoals.forEach(g => {
      html += `<tr><td>${g.title}</td><td>${g.targetValue} ${g.unit}</td><td>${g.currentValue} ${g.unit}</td><td>${g.deadline}</td><td>${g.department}</td></tr>`;
    });
    html += `</tbody></table></div>`;
    
    previewArea.innerHTML = html;
  }
  
  else if (type === 'social') {
    printTitle.textContent = "EcoSphere Social Responsibility (CSR) Report";
    const approvedCount = db.employeeParticipations.filter(p => p.approvalStatus === 'Approved').length;
    
    let html = `
      <div style="margin-bottom: 24px;">
        <h4 style="color:var(--color-soc); margin-bottom: 8px;">1. CSR Activities Performance</h4>
        <p style="font-size:0.9rem; line-height:1.4;">Tracks employee participations, volunteer hours, and diversity rates. Total processed completions: <strong>${approvedCount} activities</strong>.</p>
      </div>
      <table style="width:100%; font-size:0.8rem;">
        <thead>
          <tr><th>Employee</th><th>CSR Activity</th><th>Completion Date</th><th>Points Earned</th><th>Status</th></tr>
        </thead>
        <tbody>
    `;
    db.employeeParticipations.forEach(p => {
      html += `<tr><td>${p.employee}</td><td>${p.activity}</td><td>${p.completionDate || '--'}</td><td>+${p.pointsEarned} Pts</td><td>${p.approvalStatus}</td></tr>`;
    });
    html += `</tbody></table>`;
    previewArea.innerHTML = html;
  }
  
  else if (type === 'governance') {
    printTitle.textContent = "EcoSphere Governance Policy & Audits Report";
    const totalAcks = db.policyAcknowledgements.filter(a => a.status === 'Acknowledged').length;
    
    let html = `
      <div style="margin-bottom: 24px;">
        <h4 style="color:var(--color-gov); margin-bottom: 8px;">1. Policy Compliance Acknowledgements</h4>
        <p style="font-size:0.9rem;">Governance audit records and acknowledgement tracking logs. Total acknowledgements logged: <strong>${totalAcks}</strong>.</p>
      </div>
      
      <div style="margin-bottom: 24px;">
        <h4 style="color:var(--color-gov); margin-bottom: 8px;">2. Active Policies</h4>
        <table style="width:100%; font-size:0.8rem;">
          <thead>
            <tr><th>Title</th><th>Module</th><th>Version</th><th>Status</th></tr>
          </thead>
          <tbody>
    `;
    db.policies.forEach(p => {
      html += `<tr><td>${p.title}</td><td>${p.module}</td><td>${p.version}</td><td>${p.status}</td></tr>`;
    });
    html += `
          </tbody>
        </table>
      </div>
      
      <div>
        <h4 style="color:var(--color-gov); margin-bottom: 8px;">3. Audit Investigations & Compliance Issues</h4>
        <table style="width:100%; font-size:0.8rem;">
          <thead>
            <tr><th>Issue ID</th><th>Audit Ref</th><th>Severity</th><th>Owner</th><th>Due Date</th><th>Status</th></tr>
          </thead>
          <tbody>
    `;
    db.complianceIssues.forEach(c => {
      html += `<tr><td>${c.id}</td><td>${c.audit}</td><td>${c.severity}</td><td>${c.owner}</td><td>${c.dueDate}</td><td>${c.status}</td></tr>`;
    });
    html += `</tbody></table></div>`;
    previewArea.innerHTML = html;
  }
  
  else if (type === 'summary') {
    printTitle.textContent = "EcoSphere Consolidated ESG Summary Report";
    const deptScores = calculateDepartmentScores(db);
    const overallScore = calculateOverallESGScore(db, deptScores);
    
    let html = `
      <div style="display:flex; justify-content:space-around; margin-bottom:30px; border-bottom:1px solid var(--border-color); padding-bottom:20px;">
        <div style="text-align:center;">
          <h3 style="font-size:2rem; color:var(--color-gam);">${overallScore}</h3>
          <span style="font-size:0.8rem; color:var(--text-muted);">Overall ESG Rating</span>
        </div>
      </div>
      
      <h4 style="margin-bottom:12px;">Departmental ESG Score Breakdown</h4>
      <table style="width:100%; font-size:0.8rem;">
        <thead>
          <tr><th>Department</th><th>Env Score</th><th>Social Score</th><th>Gov Score</th><th>Total ESG Score</th></tr>
        </thead>
        <tbody>
    `;
    deptScores.forEach(d => {
      html += `<tr><td><strong>${d.department}</strong></td><td>${d.envScore}</td><td>${d.socialScore}</td><td>${d.govScore}</td><td><strong>${d.totalScore}</strong></td></tr>`;
    });
    html += `</tbody></table>`;
    previewArea.innerHTML = html;
  }
}

// Custom Report Generator Filter Engine
function executeCustomReport() {
  const db = getDB();
  const moduleFilter = document.getElementById('rep-filter-module').value;
  const deptFilter = document.getElementById('rep-filter-dept').value;
  const catFilter = document.getElementById('rep-filter-category').value;
  const empFilter = document.getElementById('rep-filter-employee').value;
  const chalFilter = document.getElementById('rep-filter-challenge').value;
  const startFilter = document.getElementById('rep-filter-start').value;
  const endFilter = document.getElementById('rep-filter-end').value;
  
  const printTitle = document.getElementById('report-print-title');
  const printMeta = document.getElementById('report-print-meta');
  const previewArea = document.getElementById('report-rendered-content');
  
  printTitle.textContent = "EcoSphere Custom Filtered ESG Report";
  
  let metaParts = [];
  if (moduleFilter !== 'All') metaParts.push(`Module: ${moduleFilter}`);
  if (deptFilter !== 'All') metaParts.push(`Dept: ${deptFilter}`);
  if (catFilter !== 'All') metaParts.push(`Category: ${catFilter}`);
  if (empFilter !== 'All') metaParts.push(`Employee: ${empFilter}`);
  if (chalFilter !== 'All') metaParts.push(`Challenge: ${chalFilter}`);
  if (startFilter || endFilter) metaParts.push(`Dates: ${startFilter || 'Start'} to ${endFilter || 'End'}`);
  
  printMeta.textContent = metaParts.length > 0 ? metaParts.join(' | ') : 'All Data Logs';
  
  // Custom builder aggregates multiple lists based on filter module
  let html = `
    <div style="font-size:0.85rem; line-height:1.45;">
      <h4 style="margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:6px; color:var(--color-soc);">Filtered ESG Records</h4>
  `;
  
  let recordsFound = false;
  
  // 1. Carbon Transactions (Environmental)
  if (moduleFilter === 'All' || moduleFilter === 'Environmental') {
    let trans = db.carbonTransactions;
    if (deptFilter !== 'All') trans = trans.filter(t => t.department === deptFilter);
    if (startFilter) trans = trans.filter(t => new Date(t.date) >= new Date(startFilter));
    if (endFilter) trans = trans.filter(t => new Date(t.date) <= new Date(endFilter));
    if (catFilter !== 'All') {
      trans = trans.filter(t => {
        const erp = db.erpOperations.find(op => op.id === t.sourceRecord);
        if (erp) {
          const factor = db.emissionFactors.find(f => f.name === erp.factorLink);
          if (factor && (factor.category === catFilter || factor.name === catFilter)) return true;
        }
        return false;
      });
    }
    
    if (trans.length > 0) {
      recordsFound = true;
      html += `
        <div style="margin-bottom:20px;">
          <h5 style="color:var(--color-env); margin-bottom:6px;">Carbon Transactions</h5>
          <table style="width:100%; font-size:0.75rem;">
            <thead>
              <tr><th>Date</th><th>Record ID</th><th>Module</th><th>Qty Description</th><th>Calculated (kg CO2e)</th><th>Department</th></tr>
            </thead>
            <tbody>
      `;
      trans.forEach(t => {
        html += `<tr><td>${t.date}</td><td>${t.sourceRecord}</td><td>${t.sourceType}</td><td>${t.quantity}</td><td>${t.calculatedEmission}</td><td>${t.department}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
  }
  
  // 2. CSR & Employee Participations (Social)
  if (moduleFilter === 'All' || moduleFilter === 'Social') {
    let participations = db.employeeParticipations;
    if (empFilter !== 'All') participations = participations.filter(p => p.employee === empFilter);
    if (deptFilter !== 'All') {
      const deptEmployees = db.users.filter(u => u.department === deptFilter).map(u => u.name);
      participations = participations.filter(p => deptEmployees.includes(p.employee));
    }
    if (catFilter !== 'All') {
      participations = participations.filter(p => {
        const activity = db.csrActivities.find(act => act.title === p.activity);
        return activity && activity.category === catFilter;
      });
    }
    if (startFilter) participations = participations.filter(p => new Date(p.completionDate) >= new Date(startFilter));
    if (endFilter) participations = participations.filter(p => new Date(p.completionDate) <= new Date(endFilter));
    
    if (participations.length > 0) {
      recordsFound = true;
      html += `
        <div style="margin-bottom:20px;">
          <h5 style="color:var(--color-soc); margin-bottom:6px;">CSR Participation Logs</h5>
          <table style="width:100%; font-size:0.75rem;">
            <thead>
              <tr><th>Employee</th><th>CSR Activity</th><th>Completion Date</th><th>Points Earned</th><th>Approval</th></tr>
            </thead>
            <tbody>
      `;
      participations.forEach(p => {
        html += `<tr><td>${p.employee}</td><td>${p.activity}</td><td>${p.completionDate || '--'}</td><td>+${p.pointsEarned} Pts</td><td>${p.approvalStatus}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
  }
  
  // 3. Challenge Completions (Social/Gamification)
  if (moduleFilter === 'All' || moduleFilter === 'Social') {
    let challenges = db.challengeParticipations;
    if (chalFilter !== 'All') challenges = challenges.filter(c => c.challenge === chalFilter);
    if (empFilter !== 'All') challenges = challenges.filter(c => c.employee === empFilter);
    if (deptFilter !== 'All') {
      const deptEmployees = db.users.filter(u => u.department === deptFilter).map(u => u.name);
      challenges = challenges.filter(c => deptEmployees.includes(c.employee));
    }
    if (catFilter !== 'All') {
      challenges = challenges.filter(c => {
        const chal = db.challenges.find(ch => ch.title === c.challenge);
        return chal && chal.category === catFilter;
      });
    }
    
    if (challenges.length > 0) {
      recordsFound = true;
      html += `
        <div style="margin-bottom:20px;">
          <h5 style="color:var(--color-gam); margin-bottom:6px;">Challenge Completions</h5>
          <table style="width:100%; font-size:0.75rem;">
            <thead>
              <tr><th>Employee</th><th>Challenge</th><th>Progress</th><th>Proof</th><th>XP Earned</th><th>Approval</th></tr>
            </thead>
            <tbody>
      `;
      challenges.forEach(c => {
        html += `<tr><td>${c.employee}</td><td>${c.challenge}</td><td>${c.progress}%</td><td>${c.proof || 'None'}</td><td>${c.xpAwarded} XP</td><td>${c.approvalStatus}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
  }
  
  // 4. Policy Acknowledgements & Compliance (Governance)
  if (moduleFilter === 'All' || moduleFilter === 'Governance') {
    let compliance = db.complianceIssues;
    if (empFilter !== 'All') compliance = compliance.filter(c => c.owner === empFilter);
    if (deptFilter !== 'All') {
      const deptEmployees = db.users.filter(u => u.department === deptFilter).map(u => u.name);
      compliance = compliance.filter(c => deptEmployees.includes(c.owner));
    }
    
    if (compliance.length > 0) {
      recordsFound = true;
      html += `
        <div style="margin-bottom:20px;">
          <h5 style="color:var(--color-gov); margin-bottom:6px;">Compliance Tracker</h5>
          <table style="width:100%; font-size:0.75rem;">
            <thead>
              <tr><th>Issue ID</th><th>Audit</th><th>Severity</th><th>Description</th><th>Owner</th><th>Due Date</th><th>Status</th></tr>
            </thead>
            <tbody>
      `;
      compliance.forEach(c => {
        html += `<tr><td>${c.id}</td><td>${c.audit}</td><td>${c.severity}</td><td>${c.description}</td><td>${c.owner}</td><td>${c.dueDate}</td><td>${c.status}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
  }
  
  if (!recordsFound) {
    html += `
      <div style="text-align: center; padding: 40px 0; color: var(--text-muted);">
        <i data-lucide="info" style="width: 32px; height: 32px; margin-bottom: 8px;"></i>
        <p>No records found matching the active filter criteria.</p>
      </div>
    `;
  }
  
  html += '</div>';
  previewArea.innerHTML = html;
  lucide.createIcons();
}

// Export custom reports
function exportReport(format) {
  const contentEl = document.getElementById('report-rendered-content');
  if (contentEl.innerText.includes("Select filters and click")) {
    alert("Please generate a report first.");
    return;
  }
  
  if (format === 'pdf') {
    window.print();
  } 
  
  else if (format === 'csv' || format === 'excel') {
    // Generate CSV string from tables rendered inside the preview area
    let csvContent = "data:text/csv;charset=utf-8,";
    const tables = contentEl.querySelectorAll('table');
    
    if (tables.length === 0) {
      alert("No data table to export.");
      return;
    }
    
    tables.forEach((table, tableIdx) => {
      // Table Title
      const h5 = table.previousElementSibling;
      if (h5) {
        csvContent += `"${h5.innerText}"\n`;
      }
      
      const rows = table.querySelectorAll('tr');
      rows.forEach(row => {
        const cols = row.querySelectorAll('th, td');
        const rowData = Array.from(cols).map(c => `"${c.innerText.replace(/"/g, '""')}"`).join(",");
        csvContent += rowData + "\n";
      });
      csvContent += "\n";
    });
    
    // Download Link trigger
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `EcoSphere_ESG_Report_${format === 'excel' ? 'excel.csv' : 'export.csv'}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`Report downloaded successfully as ${format.toUpperCase()}`, 'success');
  }
}

// 8. SETTINGS VIEW
function renderSettingsView() {
  const db = getDB();
  const weights = db.config.weights;
  const settings = db.config.settings;
  const notifications = db.config.notifications;
  
  // Set slider inputs
  document.getElementById('weight-env').value = weights.Environmental;
  document.getElementById('weight-env-val').textContent = weights.Environmental;
  
  document.getElementById('weight-soc').value = weights.Social;
  document.getElementById('weight-soc-val').textContent = weights.Social;
  
  document.getElementById('weight-gov').value = weights.Governance;
  document.getElementById('weight-gov-val').textContent = weights.Governance;
  
  // Business rules toggles
  document.getElementById('toggle-auto-emission').checked = settings.autoEmission;
  document.getElementById('toggle-evidence-req').checked = settings.evidenceReq;
  document.getElementById('toggle-badge-auto').checked = settings.badgeAuto;
  
  // Notifications toggles
  document.getElementById('notif-compliance').checked = notifications.complianceRaised;
  document.getElementById('notif-approvals').checked = notifications.approvals;
  document.getElementById('notif-policy').checked = notifications.policyReminder;
  document.getElementById('notif-badge').checked = notifications.badgeUnlocked;
  
  // Render departments manager list
  const deptTbody = document.getElementById('settings-depts-table');
  deptTbody.innerHTML = '';
  db.departments.forEach(d => {
    deptTbody.innerHTML += `
      <tr>
        <td><strong>${d.name}</strong></td>
        <td>${d.code}</td>
        <td>${d.head}</td>
        <td>${d.employeeCount}</td>
      </tr>
    `;
  });
  
  // Render categories list
  const catTbody = document.getElementById('settings-categories-table');
  catTbody.innerHTML = '';
  db.categories.forEach(c => {
    catTbody.innerHTML += `
      <tr>
        <td><strong>${c.name}</strong></td>
        <td>${c.type}</td>
        <td><span class="badge-label ${c.status === 'Active' ? 'badge-active' : 'badge-archived'}">${c.status}</span></td>
      </tr>
    `;
  });
}

function updateWeightsUI() {
  const env = parseInt(document.getElementById('weight-env').value);
  const soc = parseInt(document.getElementById('weight-soc').value);
  const gov = parseInt(document.getElementById('weight-gov').value);
  
  document.getElementById('weight-env-val').textContent = env;
  document.getElementById('weight-soc-val').textContent = soc;
  document.getElementById('weight-gov-val').textContent = gov;
  
  const sum = env + soc + gov;
  const errorEl = document.getElementById('weights-error');
  if (sum !== 100) {
    errorEl.style.display = 'block';
    errorEl.textContent = `Weights sum up to ${sum}%. Must sum to 100%.`;
  } else {
    errorEl.style.display = 'none';
  }
}

function saveESGWeights() {
  const env = parseInt(document.getElementById('weight-env').value);
  const soc = parseInt(document.getElementById('weight-soc').value);
  const gov = parseInt(document.getElementById('weight-gov').value);
  
  if (env + soc + gov !== 100) {
    alert("Weightings must sum exactly to 100%.");
    return;
  }
  
  const db = getDB();
  db.config.weights.Environmental = env;
  db.config.weights.Social = soc;
  db.config.weights.Governance = gov;
  saveDB(db);
  
  showToast("ESG weights updated successfully", 'success');
  renderCurrentView();
}

function saveBusinessToggles() {
  const db = getDB();
  db.config.settings.autoEmission = document.getElementById('toggle-auto-emission').checked;
  db.config.settings.evidenceReq = document.getElementById('toggle-evidence-req').checked;
  db.config.settings.badgeAuto = document.getElementById('toggle-badge-auto').checked;
  saveDB(db);
  showToast("Business logic rules updated", 'success');
  renderCurrentView();
}

function saveNotificationSettings() {
  const db = getDB();
  db.config.notifications.complianceRaised = document.getElementById('notif-compliance').checked;
  db.config.notifications.approvals = document.getElementById('notif-approvals').checked;
  db.config.notifications.policyReminder = document.getElementById('notif-policy').checked;
  db.config.notifications.badgeUnlocked = document.getElementById('notif-badge').checked;
  saveDB(db);
  showToast("Notification routing preferences saved", 'success');
}

// -------------------------------------------------------------
// Transaction Event Submissions Handlers
// -------------------------------------------------------------

// Log simulated ERP operations record
function handleERPLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const type = document.getElementById('erp-type').value;
  const details = document.getElementById('erp-details').value;
  const value = parseFloat(document.getElementById('erp-value').value);
  const factorName = document.getElementById('erp-factor-link').value;
  const dept = document.getElementById('erp-dept').value;
  const date = document.getElementById('erp-date').value;
  
  // Calculate unique ID (PO-100, MFG-101, etc.)
  const prefix = type === 'Purchase' ? 'PO' : (type === 'Manufacturing' ? 'MFG' : (type === 'Expense' ? 'EXP' : 'FLEET'));
  const count = db.erpOperations.filter(op => op.type === type).length + 100;
  const opId = `${prefix}-2026-${count}`;
  
  // Create ERP record
  const newOp = {
    id: opId,
    type,
    details,
    value,
    unit: db.emissionFactors.find(f => f.name === factorName).unit,
    date,
    factorLink: factorName,
    department: dept
  };
  
  db.erpOperations.push(newOp);
  
  // Auto Emissions Calculation check
  if (db.config.settings.autoEmission) {
    const factorObj = db.emissionFactors.find(f => f.name === factorName);
    const calculatedEmission = Math.round(value * factorObj.factor * 100) / 100;
    
    db.carbonTransactions.push({
      date: date,
      sourceRecord: opId,
      sourceType: type,
      quantity: `${value} ${factorObj.unit} ${factorObj.name.toLowerCase()}`,
      calculatedEmission,
      department: dept
    });
    
    showToast(`ERP logged. Generated Carbon Transaction: +${calculatedEmission} kg CO2e`, 'success');
  } else {
    showToast(`ERP logged. Auto Emission is disabled.`, 'warning');
  }
  
  saveDB(db);
  closeModal('erp');
  renderCurrentView();
}

// Manual Carbon Transaction Logger
function handleManualCarbonLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const id = document.getElementById('carb-record').value;
  const type = document.getElementById('carb-source-type').value;
  const qty = document.getElementById('carb-qty').value;
  const emission = parseFloat(document.getElementById('carb-emission').value);
  const dept = document.getElementById('carb-dept').value;
  const date = document.getElementById('carb-date').value;
  
  db.carbonTransactions.push({
    date,
    sourceRecord: id,
    sourceType: type,
    quantity: qty,
    calculatedEmission: emission,
    department: dept
  });
  
  saveDB(db);
  showToast("Manual carbon footprint transaction logged", 'success');
  closeModal('carbon');
  renderCurrentView();
}

// Add New Emission Factor
function handleFactorLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const name = document.getElementById('fact-name').value;
  const category = document.getElementById('fact-cat').value;
  const multiplier = parseFloat(document.getElementById('fact-multiplier').value);
  const unit = document.getElementById('fact-unit').value;
  const description = document.getElementById('fact-desc').value;
  
  db.emissionFactors.push({
    name,
    category,
    factor: multiplier,
    unit,
    description,
    status: "Active"
  });
  
  saveDB(db);
  showToast(`Emission factor "${name}" created.`, 'success');
  closeModal('factor');
  renderCurrentView();
}

// Add Product Profile
function handleProductLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const name = document.getElementById('prod-name').value;
  const footprint = parseFloat(document.getElementById('prod-footprint').value);
  const recyclable = document.getElementById('prod-recyclable').value;
  const supplierRating = document.getElementById('prod-supplier').value;
  
  db.products.push({
    name,
    footprint,
    unit: "kg CO2e",
    recyclable,
    supplierRating,
    status: "Active"
  });
  
  saveDB(db);
  showToast(`Product profile "${name}" saved.`, 'success');
  closeModal('product');
  renderCurrentView();
}

// Create Sustainability Goal
function handleGoalLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const title = document.getElementById('goal-title').value;
  const category = document.getElementById('goal-cat').value;
  const target = parseFloat(document.getElementById('goal-target').value);
  const current = parseFloat(document.getElementById('goal-current').value);
  const unit = document.getElementById('goal-unit').value;
  const dept = document.getElementById('goal-dept').value;
  const deadline = document.getElementById('goal-deadline').value;
  
  db.environmentalGoals.push({
    title,
    category,
    targetValue: target,
    currentValue: current,
    unit,
    deadline,
    department: dept,
    status: "Active"
  });
  
  saveDB(db);
  showToast(`Goal "${title}" established.`, 'success');
  closeModal('goal');
  renderCurrentView();
}

// Plan CSR activity
function handleCSRLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const title = document.getElementById('csr-title').value;
  const description = document.getElementById('csr-desc').value;
  const category = document.getElementById('csr-cat').value;
  const points = parseInt(document.getElementById('csr-pts').value);
  const organizer = document.getElementById('csr-organizer').value;
  const date = document.getElementById('csr-date').value;
  
  db.csrActivities.push({
    title,
    description,
    category,
    date,
    organizer,
    pointsOffered: points,
    status: "Upcoming"
  });
  
  saveDB(db);
  showToast(`CSR Event "${title}" created.`, 'success');
  closeModal('csr');
  renderCurrentView();
}

// Publish Governance Policy
function handlePolicyLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const title = document.getElementById('pol-title').value;
  const description = document.getElementById('pol-desc').value;
  const module = document.getElementById('pol-module').value;
  const version = document.getElementById('pol-version').value;
  
  db.policies.push({
    title,
    description,
    module,
    version,
    status: "Active"
  });
  
  // Add pending acknowledgements for all users
  db.users.forEach(u => {
    db.policyAcknowledgements.push({
      employee: u.name,
      policy: title,
      acknowledgedDate: "",
      status: "Pending"
    });
  });
  
  saveDB(db);
  showToast(`Policy "${title}" published. Pending reader compliance acknowledgements.`, 'success');
  closeModal('policy');
  
  if (db.config.notifications.policyReminder) {
    pushNotification(`New Corporate Policy published: "${title}". Please read and acknowledge.`, 'warning');
  }
  
  renderCurrentView();
}

// Log compliance audit
function handleAuditLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const title = document.getElementById('aud-title').value;
  const auditor = document.getElementById('aud-auditor').value;
  const dept = document.getElementById('aud-dept').value;
  const scope = document.getElementById('aud-scope').value;
  const date = document.getElementById('aud-date').value;
  const status = document.getElementById('aud-status').value;
  
  db.audits.push({
    title,
    auditor,
    date,
    department: dept,
    scope,
    status
  });
  
  saveDB(db);
  showToast(`Audit "${title}" recorded.`, 'success');
  closeModal('audit');
  renderCurrentView();
}

// Raise compliance issue
function handleComplianceLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const audit = document.getElementById('comp-audit').value;
  const desc = document.getElementById('comp-desc').value;
  const severity = document.getElementById('comp-severity').value;
  const owner = document.getElementById('comp-owner').value;
  const due = document.getElementById('comp-due').value;
  
  const id = `CI-0${db.complianceIssues.length + 1}`;
  
  db.complianceIssues.push({
    id,
    audit,
    severity,
    description: desc,
    owner,
    dueDate: due,
    status: "Open"
  });
  
  saveDB(db);
  showToast(`Compliance issue ${id} raised.`, 'danger');
  closeModal('compliance');
  
  if (db.config.notifications.complianceRaised) {
    pushNotification(`Compliance issue ${id} raised. Owner: ${owner}. Severity: ${severity}`, 'warning');
  }
  
  renderCurrentView();
}

// Create Challenge
function handleChallengeLog(event) {
  event.preventDefault();
  const db = getDB();
  
  const title = document.getElementById('chal-title').value;
  const desc = document.getElementById('chal-desc').value;
  const category = document.getElementById('chal-cat').value;
  const xp = parseInt(document.getElementById('chal-xp').value);
  const difficulty = document.getElementById('chal-difficulty').value;
  const evidence = document.getElementById('chal-evidence').value;
  const due = document.getElementById('chal-due').value;
  
  db.challenges.push({
    title,
    category,
    description: desc,
    xp,
    difficulty,
    evidenceRequired: evidence,
    deadline: due,
    status: "Draft"
  });
  
  saveDB(db);
  showToast(`Challenge "${title}" saved as draft.`, 'success');
  closeModal('challenge');
  renderCurrentView();
}

// Save master department
function handleDepartmentAdd(event) {
  event.preventDefault();
  const db = getDB();
  
  const name = document.getElementById('dept-name').value;
  const code = document.getElementById('dept-code').value;
  const head = document.getElementById('dept-head').value;
  const parent = document.getElementById('dept-parent').value;
  const count = parseInt(document.getElementById('dept-count').value);
  
  // Validate duplicate code
  if (db.departments.some(d => d.code.toUpperCase() === code.toUpperCase())) {
    alert("Department code must be unique.");
    return;
  }
  
  db.departments.push({
    name,
    code: code.toUpperCase(),
    head,
    parent,
    employeeCount: count,
    status: "Active"
  });
  
  saveDB(db);
  showToast(`Department "${name}" registered.`, 'success');
  closeModal('department');
  renderCurrentView();
}

// Save shared category
function handleCategoryAdd(event) {
  event.preventDefault();
  const db = getDB();
  
  const name = document.getElementById('cat-name').value;
  const type = document.getElementById('cat-type').value;
  
  db.categories.push({
    name,
    type,
    status: "Active"
  });
  
  saveDB(db);
  showToast(`Category "${name}" added to master list.`, 'success');
  closeModal('category');
  renderCurrentView();
}

// -------------------------------------------------------------
// Proof submission workflow
// -------------------------------------------------------------

function openProofModal(type, title) {
  document.getElementById('proof-target-type').value = type;
  document.getElementById('proof-target-title').value = title;
  
  document.getElementById('proof-modal-title').textContent = type === 'challenge' 
    ? 'Submit Challenge Proof' 
    : 'Submit CSR Completion Proof';
    
  document.getElementById('proof-modal-instruction').textContent = `Please select a simulated file to upload as evidence of completing "${title}".`;
  
  // Reset fields
  document.getElementById('proof-file-select').value = '';
  document.getElementById('upload-status-text').textContent = 'Click to select mock file...';
  
  openModal('submit-proof');
}

function triggerMockFileUpload() {
  alert("Simulated file selection: Please select an option from the dropdown menu to simulate uploading a file.");
}

function updateMockFileSelection(filename) {
  const textEl = document.getElementById('upload-status-text');
  if (filename) {
    textEl.innerHTML = `<strong style="color:var(--color-success)">${filename}</strong> selected`;
  } else {
    textEl.textContent = 'Click to select mock file...';
  }
}

// Handle proof completion
function handleProofSubmit(event) {
  event.preventDefault();
  const db = getDB();
  
  const type = document.getElementById('proof-target-type').value;
  const title = document.getElementById('proof-target-title').value;
  const filename = document.getElementById('proof-file-select').value;
  
  if (db.config.settings.evidenceReq && !filename) {
    alert("Evidence proof is required. Please select a mock file to simulate proof upload.");
    return;
  }
  
  if (type === 'challenge') {
    const p = db.challengeParticipations.find(cp => cp.challenge === title && cp.employee === db.currentUser);
    if (p) {
      p.proof = filename;
      p.progress = 100;
      p.approvalStatus = "Pending"; // Waiting for admin approval
    }
    showToast("Challenge proof submitted for review.", 'success');
  } 
  
  else if (type === 'csr') {
    const p = db.employeeParticipations.find(cp => cp.activity === title && cp.employee === db.currentUser);
    if (p) {
      p.proof = filename;
      p.approvalStatus = "Pending";
    }
    showToast("CSR completion proof submitted for review.", 'success');
  }
  
  saveDB(db);
  closeModal('submit-proof');
  renderCurrentView();
}

// Admin approvals
function approveParticipation(type, idx, approved) {
  const db = getDB();
  
  if (type === 'challenge') {
    const p = db.challengeParticipations[idx];
    const chal = db.challenges.find(c => c.title === p.challenge);
    
    if (approved) {
      p.approvalStatus = "Approved";
      p.xpAwarded = chal.xp;
      
      // Add XP to employee
      const user = db.users.find(u => u.name === p.employee);
      if (user) {
        user.xp += chal.xp;
        user.points += chal.xp; // Points are redeemable currencies
      }
      
      showToast(`Challenge completion approved. Awarded ${chal.xp} XP to ${p.employee}.`, 'success');
      
      if (db.config.notifications.approvals) {
        pushNotification(`Challenge completion approved for ${p.employee}. Awarded ${chal.xp} XP.`, 'system');
      }
      
      // Auto Badge Check
      checkBadgesAward(db, p.employee);
    } else {
      p.approvalStatus = "Rejected";
      showToast(`Participation rejected.`, 'danger');
    }
  } 
  
  else if (type === 'csr') {
    const p = db.employeeParticipations[idx];
    const csr = db.csrActivities.find(c => c.title === p.activity);
    
    if (approved) {
      p.approvalStatus = "Approved";
      p.pointsEarned = csr.pointsOffered;
      
      const user = db.users.find(u => u.name === p.employee);
      if (user) {
        user.points += csr.pointsOffered;
        user.xp += csr.pointsOffered; // also adds to XP
      }
      
      showToast(`CSR Activity approved. Awarded ${csr.pointsOffered} Points to ${p.employee}.`, 'success');
      
      if (db.config.notifications.approvals) {
        pushNotification(`CSR participation approved for ${p.employee}. Awarded ${csr.pointsOffered} points.`, 'system');
      }
      
      checkBadgesAward(db, p.employee);
    } else {
      p.approvalStatus = "Rejected";
      showToast("CSR participation rejected.", 'danger');
    }
  }
  
  saveDB(db);
  renderCurrentView();
}

// -------------------------------------------------------------
// Badge Auto-Awards Check engine
// -------------------------------------------------------------
function checkBadgesAward(db, employeeName) {
  if (!db.config.settings.badgeAuto) return; // toggle off
  
  const user = db.users.find(u => u.name === employeeName);
  if (!user) return;
  
  // Calculate stats
  const completedChallengesCount = db.challengeParticipations.filter(p => 
    p.employee === employeeName && p.approvalStatus === 'Approved'
  ).length;
  
  const completedCSRsCount = db.employeeParticipations.filter(p => 
    p.employee === employeeName && p.approvalStatus === 'Approved'
  ).length;
  
  const acknowledgedPoliciesCount = db.policyAcknowledgements.filter(p => 
    p.employee === employeeName && p.status === 'Acknowledged'
  ).length;
  
  // 1. Carbon Crusader: Complete 2 challenges
  if (completedChallengesCount >= 2 && !user.badges.includes("Carbon Crusader")) {
    user.badges.push("Carbon Crusader");
    pushNotification(`${employeeName} unlocked badge: Carbon Crusader!`, 'badge');
  }
  
  // 2. Eco Warrior: Accumulate 500 XP
  if (user.xp >= 500 && !user.badges.includes("Eco Warrior")) {
    user.badges.push("Eco Warrior");
    pushNotification(`${employeeName} unlocked badge: Eco Warrior!`, 'badge');
  }
  
  // 3. Compliance Scholar: Acknowledge 3 policies
  if (acknowledgedPoliciesCount >= 3 && !user.badges.includes("Compliance Scholar")) {
    user.badges.push("Compliance Scholar");
    pushNotification(`${employeeName} unlocked badge: Compliance Scholar!`, 'badge');
  }
  
  // 4. CSR Champion: Participate in 2 CSR activities
  if (completedCSRsCount >= 2 && !user.badges.includes("CSR Champion")) {
    user.badges.push("CSR Champion");
    pushNotification(`${employeeName} unlocked badge: CSR Champion!`, 'badge');
  }
}

// -------------------------------------------------------------
// Initializers on Page Load
// -------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  // If database isn't initialized yet, seed it
  if (typeof initDatabase === "function") {
    initDatabase();
  }
  
  // Initialize Header stats & Dropdown
  updateHeaderStats();
  
  // Draw dashboard on load
  renderCurrentView();
  
  // Setup Lucide Icons
  lucide.createIcons();
  
  // Schedule a check for overdue compliance issues to trigger alerts
  checkOverdueComplianceIssues();
});

// Checks if any open compliance issue has passed its due date and flags it
function checkOverdueComplianceIssues() {
  const db = getDB();
  let updated = false;
  const today = new Date();
  
  db.complianceIssues.forEach(issue => {
    if (issue.status === 'Open' && new Date(issue.dueDate) < today) {
      // Find if we already triggered notification for this issue
      const notifText = `Compliance issue ${issue.id} is OVERDUE (Due: ${issue.dueDate}). Assigned to ${issue.owner}.`;
      const alreadyTriggered = db.notifications.some(n => n.text === notifText);
      
      if (!alreadyTriggered && db.config.notifications.complianceRaised) {
        db.notifications.push({
          id: db.notifications.length + 1,
          text: notifText,
          type: 'warning',
          date: today.toISOString().split('T')[0] + ' 12:00',
          read: false
        });
        updated = true;
      }
    }
  });
  
  if (updated) {
    saveDB(db);
    updateHeaderStats();
  }
}

// Gemini ESG AI Advisor Corrective Action generator
function openAIAdvisor(issueId) {
  const db = getDB();
  const issue = db.complianceIssues.find(i => i.id === issueId);
  if (!issue) return;

  const contentEl = document.getElementById('ai-advisor-content');
  const applyBtn = document.getElementById('ai-advisor-apply-btn');
  const hiddenInput = document.getElementById('ai-advisor-issue-id');

  hiddenInput.value = issueId;
  
  // Custom response advice based on the issue details
  let analysis = "";
  let actions = [];
  let impact = "";
  
  if (issueId === 'CI-001') {
    analysis = "<strong>Issue Analysis</strong>: Electronic waste (e-waste) stored in operations is not segregated. This breaches waste disposal policies and environmental regulations (WEEE/RoHS). Neglecting this risks hazardous leakages (lead, mercury) and corporate governance failure.";
    actions = [
      "Secure e-waste collection bins labeled explicitly 'Hazardous Waste - Recyclable E-Waste' inside the Operations storage floor by Friday.",
      "Conduct a 15-minute briefing session on electronic waste handling for the operations staff.",
      "Liaise with licensed recycling partner (CleanEarth Solutions) to arrange pick-up and secure standard disposal receipts."
    ];
    impact = "<strong>Projected Impact</strong>: Carbon Abatement: ~180 kg CO2e diverted. ESG Score Gain: +6 Environmental Points, +4 Governance Points. Cost: $0 (contracted vendor).";
  } else if (issueId === 'CI-003') {
    analysis = "<strong>Issue Analysis</strong>: Lagging employee compliance acknowledgements on Corporate Codes/Ethical Guidelines. Standard business conduct frameworks mandate 100% awareness rate to pass external audits (ISO 37001).";
    actions = [
      "Send automated reminders via the platform notification channel directly to the outstanding Sales department team members.",
      "Include a brief overview of policy updates during the weekly Sales sync on Monday.",
      "Acknowledge completions by offering 20 XP to employees who sign off by the end of the week."
    ];
    impact = "<strong>Projected Impact</strong>: Audit Readiness: 100% pass probability. ESG Score Gain: +12 Governance Points. Employee Engagement: +20 XP rewards.";
  } else {
    analysis = `<strong>Issue Analysis</strong>: Compliance issue raised under audit "${issue.audit}". A severity of ${issue.severity} requires corrective containment within the designated department.`;
    actions = [
      `Appoint department resource under the guidance of ${issue.owner} to lead the containment task.`,
      "Draft a resolution procedure and complete the actions within 7 business days.",
      "File evidence documents in the Governance module for audit review."
    ];
    impact = "<strong>Projected Impact</strong>: Escalation Risk: Minimized. ESG Score Gain: +5 Governance Points.";
  }

  let htmlContent = `
    <div style="background: rgba(14, 165, 233, 0.05); border: 1px solid rgba(14, 165, 233, 0.15); padding: 16px; border-radius: var(--border-radius-md); margin-bottom: 16px;">
      <p style="color:var(--text-main); font-size:0.85rem; line-height: 1.55;">${analysis}</p>
    </div>
    <h5 style="margin-bottom: 8px; color:var(--color-soc);">Recommended Corrective Actions</h5>
    <ul style="padding-left: 20px; margin-bottom: 16px; font-size:0.85rem; line-height: 1.6;">
  `;
  
  actions.forEach(act => {
    htmlContent += `<li style="margin-bottom: 6px;">${act}</li>`;
  });
  
  htmlContent += `
    </ul>
    <div style="background: rgba(16, 185, 129, 0.05); border: 1px solid rgba(16, 185, 129, 0.15); padding: 14px; border-radius: var(--border-radius-md); font-size: 0.8rem; line-height: 1.45; color: var(--color-env);">
      ${impact}
    </div>
  `;

  contentEl.innerHTML = htmlContent;
  
  // Show apply button only for admins
  const isAdmin = db.currentUser === 'Admin';
  applyBtn.style.display = (isAdmin && issue.status === 'Open') ? 'inline-flex' : 'none';

  openModal('ai-advisor');
}

function applyAICorrectiveAction() {
  const db = getDB();
  const issueId = document.getElementById('ai-advisor-issue-id').value;
  
  const issueIdx = db.complianceIssues.findIndex(i => i.id === issueId);
  if (issueIdx !== -1) {
    db.complianceIssues[issueIdx].status = 'Resolved';
    saveDB(db);
    pushNotification(`Gemini ESG AI Plan applied. Compliance issue ${issueId} resolved.`, 'success');
    closeModal('ai-advisor');
    renderCurrentView();
  }
}
