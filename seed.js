// EcoSphere Seed Data
// Initializes localStorage with default ESG schema and mockup data if not already present.

const DEFAULT_ESG_DB = {
  users: [
    { name: "Freida Rodrigues", department: "Engineering", xp: 450, points: 450, badges: ["Carbon Crusader"], rewards: [] },
    { name: "Alex Chen", department: "Operations", xp: 820, points: 520, badges: ["Carbon Crusader", "Eco Warrior"], rewards: ["Sustainable Coffee Mug"] },
    { name: "Sarah Jenkins", department: "Sales", xp: 120, points: 120, badges: [], rewards: [] },
    { name: "David Kim", department: "HR", xp: 600, points: 400, badges: ["CSR Champion"], rewards: ["Tree Planted in Your Name"] },
    { name: "Emma Watson", department: "Finance", xp: 50, points: 50, badges: [], rewards: [] }
  ],
  departments: [
    { name: "Operations", code: "OPS", head: "Alex Chen", parent: "None", employeeCount: 12, status: "Active" },
    { name: "Sales", code: "SLS", head: "Sarah Jenkins", parent: "None", employeeCount: 8, status: "Active" },
    { name: "Engineering", code: "ENG", head: "Freida Rodrigues", parent: "None", employeeCount: 15, status: "Active" },
    { name: "HR", code: "HRD", head: "David Kim", parent: "None", employeeCount: 4, status: "Active" },
    { name: "Finance", code: "FIN", head: "Emma Watson", parent: "None", employeeCount: 5, status: "Active" }
  ],
  categories: [
    { name: "Environmental Conservation", type: "CSR Activity", status: "Active" },
    { name: "Social Support", type: "CSR Activity", status: "Active" },
    { name: "Education & Mentoring", type: "CSR Activity", status: "Active" },
    { name: "Health & Safety", type: "CSR Activity", status: "Active" },
    { name: "Waste Reduction", type: "Challenge", status: "Active" },
    { name: "Energy Saving", type: "Challenge", status: "Active" },
    { name: "Sustainable Commute", type: "Challenge", status: "Active" },
    { name: "Health & Wellness", type: "Challenge", status: "Active" }
  ],
  emissionFactors: [
    { name: "Electricity", category: "Utility", factor: 0.45, unit: "kWh", description: "Grid electricity carbon emissions", status: "Active" },
    { name: "Diesel Fuel", category: "Fleet/Fuel", factor: 2.68, unit: "L", description: "Diesel engine fuel combustion", status: "Active" },
    { name: "Petrol Fuel", category: "Fleet/Fuel", factor: 2.31, unit: "L", description: "Petrol engine fuel combustion", status: "Active" },
    { name: "Flight (Short Haul)", category: "Business Travel", factor: 0.15, unit: "km", description: "Flights under 1500km passenger-emissions", status: "Active" },
    { name: "Flight (Long Haul)", category: "Business Travel", factor: 0.11, unit: "km", description: "Flights over 1500km passenger-emissions", status: "Active" },
    { name: "Natural Gas", category: "Utility", factor: 1.88, unit: "m3", description: "Natural gas building heating", status: "Active" },
    { name: "Paper Waste", category: "Waste", factor: 0.95, unit: "kg", description: "Landfilled paper waste processing", status: "Active" }
  ],
  products: [
    { name: "Eco-Solar Panel V2", footprint: 120.0, unit: "kg CO2e", recyclable: "Yes", supplierRating: "A+", status: "Active" },
    { name: "Ergonomic Bamboo Desk", footprint: 35.0, unit: "kg CO2e", recyclable: "Yes", supplierRating: "A", status: "Active" },
    { name: "Recycled Steel Cabinet", footprint: 85.0, unit: "kg CO2e", recyclable: "Yes", supplierRating: "B+", status: "Active" },
    { name: "Standard Plastic Chair", footprint: 55.0, unit: "kg CO2e", recyclable: "No", supplierRating: "C", status: "Active" }
  ],
  environmentalGoals: [
    { title: "Reduce Scope 1 & 2 Carbon Emissions", category: "Emissions", targetValue: 10000, currentValue: 7769, unit: "kg CO2e", deadline: "2026-12-31", status: "Active", department: "Operations" },
    { title: "Achieve 80% Renewable Electricity", category: "Energy", targetValue: 80, currentValue: 55, unit: "%", deadline: "2026-10-31", status: "Active", department: "Engineering" },
    { title: "Divert 90% Waste from Landfills", category: "Waste", targetValue: 90, currentValue: 72, unit: "%", deadline: "2026-09-30", status: "Active", department: "Operations" }
  ],
  policies: [
    { title: "Sustainable Procurement Policy", description: "Establishes guidelines for buying recyclable and low-carbon products. Mandates supplier ESG rating of B or higher.", module: "Governance", version: "V1.2", status: "Active" },
    { title: "Zero Single-Use Plastic Policy", description: "Bans single-use plastic cups, cutlery, and water bottles within all office premises.", module: "Environmental", version: "V2.0", status: "Active" },
    { title: "Diversity and Equal Opportunity Policy", description: "Commitment to creating a diverse workplace. Outlines procedures for equitable hiring, training, and promotion.", module: "Social", version: "V1.0", status: "Active" },
    { title: "Anti-Bribery and Corruption Code", description: "Details governance policies on gifts, hospitality, and compliance with anti-bribery regulations.", module: "Governance", version: "V3.1", status: "Active" }
  ],
  badges: [
    { name: "Carbon Crusader", description: "Complete carbon reduction challenges.", unlockRule: "Complete 2 challenges", icon: "leaf" },
    { name: "Eco Warrior", description: "Accumulate 500 or more XP.", unlockRule: "Accumulate 500 XP", icon: "shield" },
    { name: "Compliance Scholar", description: "Acknowledge 3 or more governance policies.", unlockRule: "Acknowledge 3 policies", icon: "bookmark" },
    { name: "CSR Champion", description: "Participate in 2 or more CSR activities.", unlockRule: "Participate in 2 CSR activities", icon: "heart" }
  ],
  rewards: [
    { name: "Sustainable Coffee Mug", description: "A premium reusable thermal flask made from organic bamboo fiber.", pointsRequired: 150, stock: 25, status: "Active" },
    { name: "Tree Planted in Your Name", description: "We will plant a native tree in your name with a digital certificate and GPS coordinates.", pointsRequired: 200, stock: 999, status: "Active" },
    { name: "Gym Membership Discount Voucher", description: "Get a 50% discount on a monthly membership at partner fitness centers.", pointsRequired: 400, stock: 10, status: "Active" },
    { name: "Extra Half Day Paid Leave", description: "Redeem for an additional half day off. Requires manager approval.", pointsRequired: 600, stock: 5, status: "Active" }
  ],
  challenges: [
    { title: "Paperless Month Challenge", category: "Waste Reduction", description: "Reduce paper printing by 90% across the department. Log your weekly digital alternatives.", xp: 150, difficulty: "Medium", evidenceRequired: "Yes", deadline: "2026-07-31", status: "Active" },
    { title: "Bike to Work Week", category: "Sustainable Commute", description: "Commute to work by bicycle, walking, or public transport for 5 consecutive days. Upload travel log/photos.", xp: 250, difficulty: "Hard", evidenceRequired: "Yes", deadline: "2026-08-15", status: "Active" },
    { title: "Lights Out After 6 PM", category: "Energy Saving", description: "Ensure all screens, monitors, and lights are shut off if you are the last to leave or when leaving at 6 PM.", xp: 80, difficulty: "Easy", evidenceRequired: "No", deadline: "2026-07-25", status: "Active" },
    { title: "Meatless Mondays Initiative", category: "Sustainable Commute", description: "Eat plant-based meals on Mondays for a month to lower your personal carbon footprint.", xp: 100, difficulty: "Easy", evidenceRequired: "Yes", deadline: "2026-08-30", status: "Draft" }
  ],
  csrActivities: [
    { title: "Community Clean-up Drive", description: "Clean up the local beach/park. Gloves and bags will be provided.", category: "Environmental Conservation", date: "2026-07-10", organizer: "HR Department", pointsOffered: 100, status: "Completed" },
    { title: "Youth Mentorship Program", description: "Provide career mentoring and basic IT skills to local high schoolers.", category: "Education & Mentoring", date: "2026-07-20", organizer: "Engineering Department", pointsOffered: 150, status: "Upcoming" },
    { title: "Blood Donation Camp", description: "Quarterly blood drive organized in cooperation with the local hospital.", category: "Health & Safety", date: "2026-07-22", organizer: "HR Department", pointsOffered: 100, status: "Upcoming" }
  ],
  employeeParticipations: [
    { employee: "Alex Chen", activity: "Community Clean-up Drive", proof: "beach_cleanup_alex.jpg", approvalStatus: "Approved", pointsEarned: 100, completionDate: "2026-07-10" },
    { employee: "David Kim", activity: "Community Clean-up Drive", proof: "park_clean_david.jpg", approvalStatus: "Approved", pointsEarned: 100, completionDate: "2026-07-10" },
    { employee: "Freida Rodrigues", activity: "Community Clean-up Drive", proof: "cleanup_freida.png", approvalStatus: "Pending", pointsEarned: 100, completionDate: "2026-07-12" }
  ],
  challengeParticipations: [
    { challenge: "Lights Out After 6 PM", employee: "Alex Chen", progress: 100, proof: "", approvalStatus: "Approved", xpAwarded: 80 },
    { challenge: "Bike to Work Week", employee: "David Kim", progress: 60, proof: "strava_log.png", approvalStatus: "Pending", xpAwarded: 0 },
    { challenge: "Paperless Month Challenge", employee: "Alex Chen", progress: 100, proof: "invoice_count.pdf", approvalStatus: "Approved", xpAwarded: 150 }
  ],
  policyAcknowledgements: [
    { employee: "Freida Rodrigues", policy: "Sustainable Procurement Policy", acknowledgedDate: "2026-07-05", status: "Acknowledged" },
    { employee: "Freida Rodrigues", policy: "Zero Single-Use Plastic Policy", acknowledgedDate: "2026-07-06", status: "Acknowledged" },
    { employee: "Alex Chen", policy: "Sustainable Procurement Policy", acknowledgedDate: "2026-07-04", status: "Acknowledged" },
    { employee: "Alex Chen", policy: "Diversity and Equal Opportunity Policy", acknowledgedDate: "2026-07-08", status: "Acknowledged" },
    { employee: "Sarah Jenkins", policy: "Zero Single-Use Plastic Policy", acknowledgedDate: "", status: "Pending" },
    { employee: "David Kim", policy: "Anti-Bribery and Corruption Code", acknowledgedDate: "", status: "Pending" }
  ],
  audits: [
    { title: "Q2 Environmental & Waste Audit", auditor: "GreenLife Auditing Services", date: "2026-06-15", department: "Operations", scope: "Environmental", status: "Closed" },
    { title: "Governance & Ethics Compliance Check", auditor: "EsgCompliance Corp", date: "2026-07-01", department: "Finance", scope: "Governance", status: "In Progress" },
    { title: "Social Safety & Equality Audit", auditor: "Workplace Fairness Assoc", date: "2026-07-10", department: "HR", scope: "Social", status: "Draft" }
  ],
  complianceIssues: [
    { id: "CI-001", audit: "Q2 Environmental & Waste Audit", severity: "Medium", description: "Electronic waste stored in operations warehouse is not labeled or segregated.", owner: "Alex Chen", dueDate: "2026-07-01", status: "Open" }, // OVERDUE
    { id: "CI-002", audit: "Q2 Environmental & Waste Audit", severity: "High", description: "Inadequate documentation for hazardous battery recycling shipment.", owner: "Alex Chen", dueDate: "2026-06-30", status: "Resolved" },
    { id: "CI-003", audit: "Governance & Ethics Compliance Check", severity: "Low", description: "Governance policies handbook has not been acknowledged by sales employees.", owner: "Sarah Jenkins", dueDate: "2026-07-25", status: "Open" }
  ],
  carbonTransactions: [
    { date: "2026-07-01", sourceRecord: "PO-2026-001", sourceType: "Purchase", quantity: 5000, unit: "kWh", calculatedEmission: 2250.0, department: "Engineering" },
    { date: "2026-07-03", sourceRecord: "MFG-2026-102", sourceType: "Manufacturing", quantity: 1500, unit: "L", calculatedEmission: 4020.0, department: "Operations" },
    { date: "2026-07-05", sourceRecord: "EXP-2026-042", sourceType: "Expense", quantity: 2800, unit: "km", calculatedEmission: 308.0, department: "Sales" },
    { date: "2026-07-08", sourceRecord: "FLEET-2026-088", sourceType: "Fleet", quantity: 450, unit: "L", calculatedEmission: 1206.0, department: "Operations" },
    { date: "2026-07-10", sourceRecord: "PO-2026-005", sourceType: "Purchase", quantity: 300, unit: "kg", calculatedEmission: 285.0, department: "Engineering" }
  ],
  // Simulated ERP records (so users can create Purchases/Manufacturing etc. and see auto emissions in action)
  erpOperations: [
    { id: "PO-2026-001", type: "Purchase", details: "Electricity consumption bill Q2", value: 5000, unit: "kWh", date: "2026-07-01", factorLink: "Electricity", department: "Engineering" },
    { id: "MFG-2026-102", type: "Manufacturing", details: "Assembly floor backup generator run", value: 1500, unit: "L", date: "2026-07-03", factorLink: "Diesel Fuel", department: "Operations" },
    { id: "EXP-2026-042", type: "Expense", details: "Tech Summit business flight (Sarah J)", value: 2800, unit: "km", date: "2026-07-05", factorLink: "Flight (Long Haul)", department: "Sales" },
    { id: "FLEET-2026-088", type: "Fleet", details: "Delivery truck refuel", value: 450, unit: "L", date: "2026-07-08", factorLink: "Diesel Fuel", department: "Operations" },
    { id: "PO-2026-005", type: "Purchase", details: "Office printing paper restock", value: 300, unit: "kg", date: "2026-07-10", factorLink: "Paper Waste", department: "Engineering" }
  ],
  notifications: [
    { id: 1, text: "Welcome to EcoSphere! Switch to Employee View in the header to earn XP.", type: "system", date: "2026-07-12 10:00", read: false },
    { id: 2, text: "Compliance issue CI-001 is OVERDUE (Due: 2026-07-01). Assigned to Alex Chen.", type: "warning", date: "2026-07-12 11:30", read: false }
  ],
  config: {
    weights: { Environmental: 40, Social: 30, Governance: 30 },
    settings: { autoEmission: true, evidenceReq: true, badgeAuto: true },
    notifications: { complianceRaised: true, approvals: true, policyReminder: true, badgeUnlocked: true }
  },
  currentUser: "Freida Rodrigues" // default initial user
};

// Seed function
function initDatabase() {
  if (!localStorage.getItem("ecosphere_db")) {
    localStorage.setItem("ecosphere_db", JSON.stringify(DEFAULT_ESG_DB));
    console.log("EcoSphere database seeded successfully.");
  } else {
    console.log("EcoSphere database already exists. Loading session.");
  }
}

initDatabase();
