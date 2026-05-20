// Sample EVRP data subset for tempData.js

const TAXONOMY = [
  { id: "EVRP", parent: null, label: "EVRP", description: "Electric vehicle routing problem root." },
  { id: "BM", parent: "EVRP", label: "Base Model", description: "Core model elements." },
  { id: "BC", parent: "EVRP", label: "Base Constraints", description: "Basic routing constraints." },
  { id: "EC", parent: "EVRP", label: "EVRP Constraints", description: "Electric vehicle-specific constraints." },
  { id: "SM", parent: "EVRP", label: "Solution Methods", description: "Methods used to solve EVRP." },
  { id: "BM3", parent: "BM", label: "Visit Model", description: "Customer visit types." },
  { id: "BM7", parent: "BM", label: "Vehicle Model", description: "Vehicle properties and capacities." },
  { id: "BM31", parent: "BM3", label: "Delivery", description: "Delivery-type visits." },
  { id: "BM71", parent: "BM7", label: "Fuel Type", description: "Vehicle energy source." },
  { id: "SM1", parent: "SM", label: "Genetic Algorithm", description: "Population-based search method." }
];

const PAPERS = [
  { id: "P-001", authors: "A. Smith, B. Jones", title: "EVRP with delivery and charging", year: 2022 },
  { id: "P-002", authors: "C. Patel, D. Nguyen", title: "Multi-depot electric vehicle routing", year: 2023 },
  { id: "P-003", authors: "E. Kim", title: "Time windows in EVRP", year: 2021 },
  { id: "P-004", authors: "F. Lopez", title: "Heterogeneous fleet planning for EVs", year: 2024 },
  { id: "P-005", authors: "G. Rossi", title: "Battery-aware route optimization", year: 2023 },
  { id: "P-006", authors: "H. Zhang", title: "Dynamic charging strategies for EV fleets", year: 2024 },
  { id: "P-007", authors: "I. Chen", title: "Cost-based objectives for EVRP", year: 2022 },
  { id: "P-008", authors: "J. Martin", title: "Electric vehicle scheduling with fast chargers", year: 2025 },
  { id: "P-009", authors: "K. Singh", title: "Mixed delivery and pickup EV routing", year: 2024 },
  { id: "P-010", authors: "L. Garcia", title: "Robust EV route planning", year: 2025 }
];

const REQUIREMENTS = [
  { id: "VS-001", group: "General", description: "The system shall optimize route planning." },
  { id: "VS-002", group: "General", description: "The system shall minimize total travel cost." },
  { id: "LS-001", group: "Logistics Scenarios", description: "The system shall support delivery scenarios." },
  { id: "LS-002", group: "Logistics Scenarios", description: "The system shall support pickup scenarios." },
  { id: "OK-001", group: "Optimization", description: "The system shall minimize driving distance." },
  { id: "OK-002", group: "Optimization", description: "The system shall minimize energy consumption." },
  { id: "P-001", group: "Orders", description: "Each order shall include a service location." },
  { id: "P-002", group: "Orders", description: "Each order shall specify required demand." },
  { id: "P-003", group: "Orders", description: "Each order shall include time window constraints." },
  { id: "P-004", group: "Orders", description: "Each order shall specify service duration." }
];

const PAPER_TAXONOMY = [
  { paper_id: "P-001", taxonomy_id: "BM31" },
  { paper_id: "P-001", taxonomy_id: "BM71" },
  { paper_id: "P-001", taxonomy_id: "SM1" },
  { paper_id: "P-002", taxonomy_id: "BM7" },
  { paper_id: "P-002", taxonomy_id: "BC" },
  { paper_id: "P-003", taxonomy_id: "EC" },
  { paper_id: "P-004", taxonomy_id: "BM3" },
  { paper_id: "P-005", taxonomy_id: "BM31" },
  { paper_id: "P-006", taxonomy_id: "EC" },
  { paper_id: "P-007", taxonomy_id: "SM1" }
];

const REQUIREMENT_TAXONOMY = [
  { reqId: "VS-001", taxonomyId: "BM" },
  { reqId: "VS-002", taxonomyId: "BC" },
  { reqId: "LS-001", taxonomyId: "BM31" },
  { reqId: "LS-002", taxonomyId: "BM3" },
  { reqId: "OK-001", taxonomyId: "BM71" },
  { reqId: "OK-002", taxonomyId: "EC" },
  { reqId: "P-001", taxonomyId: "BM31" },
  { reqId: "P-002", taxonomyId: "BM71" },
  { reqId: "P-003", taxonomyId: "EC" },
  { reqId: "P-004", taxonomyId: "BC" }
];
