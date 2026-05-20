// =======================
// EVRP DATA
// =======================

const TAXONOMY = [
  // ROOT
   {
    id: "EVRP",
    parent: null,
    label: "EVRP",
    description: "Electric Vehicle Routing Problem."
  },
  // LEVEL 0
  {
    id: "BM",
    parent: "EVRP",
    label: "Base Model",
    description: "Core business model elements of the Vehicle Routing Problem (VRP)."
  },
  {
    id: "BC",
    label: "Base Constraints",
    parent: "EVRP",
    description: "Fundamental constraints that restrict or govern feasible vehicle routing solutions."
  },
  {
    id: "EC",
    label: "EVRP Constraints",
    parent: "EVRP",
    description: "Constraints specific to electric vehicle routing problems."
  },
  {
    id: "ECM",
    label: "Energy Consumption Model",
    parent: "EVRP",
    description: "Model elements of how the energy is consumed during executio of route."
  },
  {
    id: "ECH",
    parent: "EVRP",
    label: "Energy Charging Model",
    description: "Models and assumptions related to charging electric vehicles."
  },
  {
    id: "EP",
    label: "Energy Pricing Model",
    parent: "EVRP",
    description: "Models describing how electrical energy is priced and valued within EV routing."
  },
  {
    id: "O",
    parent: "EVRP",
    label: "Objectives",
    description: "Optimization goals used in EVRP and VRP formulations."
  },
  {
    id: "SM",
    parent: "EVRP",
    label: "Solution Methods",
    description: "Methods and approaches used to solve the EVRP."
  },

  // LEVEL 1 OF BASE MODEL
  {
    id: "BM1",
    parent: "BM",
    label: "Heterogeneous Fleet",
    description: "The vehicle fleet consists of vehicles with different characteristics."
  },
  {
    id: "BM2",
    parent: "BM",
    label: "Multi-Depot",
    description: "Vehicles may start and end their routes at different depots."
  },
  {
    id: "BM3",
    parent: "BM",
    label: "Visit Model",
    description: "Defines customer service and visit types. This is a mandatory VRP element."
  },
  {
    id: "BM4",
    parent: "BM",
    label: "Multi-Trip",
    description: "A vehicle can perform multiple trips within a single day."
  },
  {
    id: "BM5",
    parent: "BM",
    label: "Multi-Visit",
    description: "Customers can be visited more than once, for example when delivering partial demand."
  },
  {
    id: "BM6",
    parent: "BM",
    label: "Multi-Day",
    description: "Route planning spans multiple days."
  },
  {
    id: "BM7",
    parent: "BM",
    label: "Vehicle Model",
    description: "The vehicle model captures individual vehicle properties. This is a mandatory VRP element."
  },
  {
    id: "BM8",
    parent: "BM",
    label: "Cost Model",
    description: "Defines how total routing costs are calculated."
  },
  {
    id: "BM9",
    parent: "BM",
    label: "Time-Dependent",
    description: "Distance and travel time matrices depend on time."
  },

  // LEVEL 2 — VISIT MODEL
  {
    id: "BM31",
    parent: "BM3",
    label: "Delivery",
    description: "Delivers goods or services to customers."
  },
  {
    id: "BM32",
    parent: "BM3",
    label: "Pickup",
    description: "Collects goods or cargo from customers."
  },
  {
    id: "BM33",
    parent: "BM3",
    label: "Warehouse / Landfill",
    description: "A non-customer stop where loading or unloading is performed."
  },
  {
    id: "BM34",
    parent: "BM3",
    label: "Transfer",
    description: "Goods can be temporarily stored and collected during another visit."
  },
  {
    id: "BM35",
    parent: "BM3",
    label: "Dynamic",
    description: "New visits can arise dynamically during execution."
  },
  {
    id: "BM36",
    parent: "BM3",
    label: "Alternative Location",
    description: "A customer can be served at an alternative location."
  },
  {
    id: "BM37",
    parent: "BM3",
    label: "Connected Visits",
    description: "Visits must occur simultaneously, for example requiring multiple staff members."
  },

  // LEVEL 2 — VEHICLE MODEL
  {
    id: "BM71",
    parent: "BM7",
    label: "Fuel Type",
    description: "The vehicle energy source, such as electric or diesel."
  },
  {
    id: "BM72",
    parent: "BM7",
    label: "Depot Assignment",
    description: "The depot to which the vehicle is assigned."
  },
  {
    id: "BM73",
    parent: "BM7",
    label: "Capacity",
    description: "Maximum cargo capacity the vehicle can transport."
  },
  {
    id: "BM74",
    parent: "BM7",
    label: "Compliance",
    description: "Compliance with legal and environmental regulations."
  },
  {
    id: "BM75",
    parent: "BM7",
    label: "Weight",
    description: "Weight of the vehicle and its cargo."
  },
  {
    id: "BM76",
    parent: "BM7",
    label: "Departure Time",
    description: "The departure time of the vehicle."
  },

  // LEVEL 2 — COST MODEL
  {
    id: "BM81",
    parent: "BM8",
    label: "Distance Cost",
    description: "Costs incurred based on distance traveled."
  },
  {
    id: "BM82",
    parent: "BM8",
    label: "Hourly Wage",
    description: "Time-related costs, such as driver wages."
  },
  {
    id: "BM83",
    parent: "BM8",
    label: "Waiting Cost",
    description: "Costs incurred when a vehicle waits outside a depot."
  },
  {
    id: "BM84",
    parent: "BM8",
    label: "Usage Cost",
    description: "Fixed costs incurred by activating or using a vehicle."
  },
  {
    id: "BM85",
    parent: "BM8",
    label: "Visit Cost",
    description: "Costs or profits associated with serving a specific customer."
  },
  // BASE CONSTRAINTS
  {
    id: "BC1",
    label: "Return Policy",
    parent: "BC",
    description: "Rules defining whether and how vehicles must return to depots."
  },
  {
    id: "BC11",
    label: "Open",
    parent: "BC1",
    description: "Vehicles are not required to start or end their routes at a depot."
  },
  {
    id: "BC12",
    label: "Depot Return",
    parent: "BC1",
    description: "Vehicles must return to their starting depot at the end of the route."
  },

  {
    id: "BC2",
    label: "Time Windows",
    parent: "BC",
    description: "Service must be performed within specified time intervals."
  },

  {
    id: "BC3",
    label: "Capacity",
    parent: "BC",
    description: "Vehicle load must not exceed its capacity limits."
  },

  {
    id: "BC4",
    label: "Priorities",
    parent: "BC",
    description: "Rules defining customer, delivery, or service priorities."
  },

  {
    id: "BC5",
    label: "Compliance",
    parent: "BC",
    description: "Operational or legal compliance constraints, such as vehicle-cargo compatibility."
  },

  {
    id: "BC6",
    label: "Accessibility",
    parent: "BC",
    description: "Constraints related to customer or location accessibility, typically known before routing."
  },
  {
    id: "BC61",
    label: "Road Side",
    parent: "BC6",
    description: "Constraints related to road side or driving direction."
  },
  {
    id: "BC62",
    label: "U-Turn",
    parent: "BC6",
    description: "Restrictions on U-turn or turning maneuvers."
  },
  {
    id: "BC63",
    label: "Zones",
    parent: "BC6",
    description: "Restricted-access or toll zones."
  },

  {
    id: "BC7",
    label: "Trip Constraints",
    parent: "BC",
    description: "Quantitative constraints applied to entire routes, often used when requirements are hard to formalize."
  },
  {
    id: "BC71",
    label: "Max Number",
    parent: "BC7",
    description: "Maximum allowed number of trips."
  },
  {
    id: "BC72",
    label: "Max Cargo",
    parent: "BC7",
    description: "Maximum cargo volume or load per trip."
  },
  {
    id: "BC73",
    label: "Max Distance",
    parent: "BC7",
    description: "Maximum allowed route distance."
  },
  {
    id: "BC74",
    label: "Max Time",
    parent: "BC7",
    description: "Maximum allowed route duration."
  },
  // EVRP CONSTRAINTS
  {
    id: "EC1",
    label: "Energy Feasibility",
    parent: "EC",
    description: "Energy feasibility defines whether a route can be completed given energy availability and consumption."
  },
  {
    id: "EC11",
    label: "Minimum End-of-Route SoC",
    parent: "EC1",
    description: "Minimum required battery state of charge at the end of a route."
  },
  {
    id: "EC12",
    label: "Non-negative State of Charge",
    parent: "EC1",
    description: "The battery state of charge must never drop below zero during the route."
  },
  {
    id: "EC2",
    label: "Charging Station Limits",
    parent: "EC",
    description: "Constraints related to the capacity and technical limitations of charging stations."
  },
  {
    id: "EC21",
    label: "Charging Slots",
    parent: "EC2",
    description: "Maximum number of electric vehicles that can be charged simultaneously at a charging station."
  },
  {
    id: "EC22",
    label: "Technical Compliance",
    parent: "EC2",
    description: "Technical constraints related to plug type, charging power, or vehicle–charger compatibility."
  },
  {
    id: "EC3",
    label: "Maximum Number of Charges per Trip",
    parent: "EC",
    description: "Maximum number of charging operations allowed during a single route or trip."
  },
  // ENERGY CONSUMPTION MODEL
  {
    id: "ECM1",
    parent: "ECM",
    label: "SoC Representation",
    description: "Representation of the battery State of Charge (SoC)."
  },
  {
    id: "ECM2",
    parent: "ECM",
    label: "Driving Consumption Model",
    description: "Energy consumption model during vehicle movement."
  },
  {
    id: "ECM3",
    parent: "ECM",
    label: "Visit Consumption Model",
    description: "Energy consumed at a service or visit location."
  },
  {
    id: "ECM4",
    parent: "ECM",
    label: "Battery Capacity",
    description: "Maximum energy storage capacity of the battery in kWh."
  },
  {
    id: "ECM5",
    parent: "ECM",
    label: "Battery Degradation",
    description: "Reduced battery capacity due to aging and wear."
  },

  // =========================
  // Level 3
  // =========================
  {
    id: "ECM11",
    parent: "ECM1",
    label: "Continuous",
    description: "Continuous representation of battery energy levels."
  },
  {
    id: "ECM12",
    parent: "ECM1",
    label: "Discrete",
    description: "Discrete State of Charge levels."
  },

  {
    id: "ECM21",
    parent: "ECM2",
    label: "Constant",
    description: "Constant energy consumption rate in kWh per kilometer."
  },
  {
    id: "ECM22",
    parent: "ECM2",
    label: "Physics-Based",
    description: "Energy consumption model based on physical parameters."
  },
  {
    id: "ECM23",
    parent: "ECM2",
    label: "Data-Driven",
    description: "Empirical or machine-learning-based energy estimation."
  },

  // =========================
  // Level 4 (Physics-Based details)
  // =========================
  {
    id: "ECM221",
    parent: "ECM22",
    label: "Speed",
    description: "Energy consumption depends on the speed profile."
  },
  {
    id: "ECM222",
    parent: "ECM22",
    label: "Topography",
    description: "Energy consumption depends on terrain elevation changes."
  },
  {
    id: "ECM223",
    parent: "ECM22",
    label: "Weather",
    description: "Energy consumption influenced by temperature and wind."
  },
  {
    id: "ECM224",
    parent: "ECM22",
    label: "Load",
    description: "Energy consumption influenced by vehicle and cargo weight."
  },
  // ENERGY CHARGING MODEL
  // ─────────────────────────────
  // Charging Type
  {
    id: "ECH1",
    parent: "ECH",
    label: "Charging Type",
    description: "Type of charging used by electric vehicles."
  },
  {
    id: "ECH13",
    parent: "ECH1",
    label: "Battery Swap",
    description: "Battery is swapped instead of being charged."
  },
  {
    id: "ECH14",
    parent: "ECH1",
    label: "No Charging",
    description: "Vehicles are not charged during routes; assumed to be charged overnight at the depot."
  },
  {
    id: "ECH15",
    parent: "ECH1",
    label: "Charging Station",
    description: "Charging occurs at dedicated charging stations."
  },

  // ─────────────────────────────
  // Charging Policy
  {
    id: "ECH2",
    parent: "ECH",
    label: "Charging Policy",
    description: "Rules defining how charging is performed."
  },
  {
    id: "ECH21",
    parent: "ECH2",
    label: "Full Charging",
    description: "Vehicle is always charged to 100%."
  },
  {
    id: "ECH22",
    parent: "ECH2",
    label: "Partial Charging",
    description: "Vehicle is charged only partially."
  },

  // ─────────────────────────────
  // Charging Curve
  {
    id: "ECH3",
    parent: "ECH",
    label: "Charging Curve",
    description: "Shape of the charging power over time."
  },
  {
    id: "ECH31",
    parent: "ECH3",
    label: "Linear",
    description: "Constant charging speed over time."
  },
  {
    id: "ECH32",
    parent: "ECH3",
    label: "Non-linear",
    description: "Realistic charging curve with decreasing charging speed."
  },

  // ─────────────────────────────
  // Station Specific Properties
  {
    id: "ECH4",
    parent: "ECH",
    label: "Station Specific",
    description: "Characteristics specific to charging stations."
  },
  {
    id: "ECH41",
    parent: "ECH4",
    label: "Simultaneous Slots (Capacity)",
    description: "Maximum number of electric vehicles that can be charged simultaneously."
  },
  {
    id: "ECH42",
    parent: "ECH4",
    label: "Waiting Time Model",
    description: "Model for waiting time before charging starts."
  },
  {
    id: "ECH43",
    parent: "ECH4",
    label: "Charging Power",
    description: "Available range of charging power."
  },
  {
    id: "ECH44",
    parent: "ECH4",
    label: "On the Road Charging",
    description: "Charging occurs while driving."
  },
  {
    id: "ECH45",
    parent: "ECH4",
    label: "Mobile Charging",
    description: "Charging is provided by a mobile charging station."
  },
  {
    id: "ECH46",
    parent: "ECH4",
    label: "Depot Charging Only",
    description: "Charging is allowed only at depots."
  },

  // ─────────────────────────────
  // Station Visit Model
  {
    id: "ECH5",
    parent: "ECH",
    label: "Station Visit Model",
    description: "Modeling of how charging stations are visited."
  },
  {
    id: "ECH51",
    parent: "ECH5",
    label: "Replicated",
    description: "Charging stations are replicated for each visit."
  },
  {
    id: "ECH52",
    parent: "ECH5",
    label: "Path-based",
    description: "Paths between visits include optional charging opportunities."
  },
  {
    id: "ECH53",
    parent: "ECH5",
    label: "Detour",
    description: "Vehicle detours to the nearest charging station when unable to reach the next visit."
  },
  // ENERGY PRICING MODEL
  {
    id: "EP1",
    label: "Uniform Price",
    parent: "EP",
    description: "A fixed electricity price applied uniformly across the entire route."
  },
  {
    id: "EP2",
    label: "Station Dependent Price",
    parent: "EP",
    description: "Each charging station has its own electricity tariff."
  },
  {
    id: "EP3",
    label: "Time Varying Price",
    parent: "EP",
    description: "Electricity price varies depending on the time of day."
  },
  {
    id: "EP4",
    label: "Energy Valuation",
    parent: "EP",
    description: "Economic valuation of the remaining energy stored in the battery."
  },
  // OBJECTIVES
  {
    id: "O1",
    parent: "O",
    label: "Minimize Cost",
    description: "Minimize total operational cost."
  },
  {
    id: "O2",
    parent: "O",
    label: "Maximize Profit",
    description: "Maximize total profit."
  },
  {
    id: "O3",
    parent: "O",
    label: "Minimize Emissions",
    description: "Minimize CO₂ and other pollutant emissions."
  },
  {
    id: "O4",
    parent: "O",
    label: "Minimize Energy Consumption",
    description: "Minimize total energy consumption."
  },
  {
    id: "O5",
    parent: "O",
    label: "Minimize Distance",
    description: "Minimize total traveled distance."
  },
  {
    id: "O6",
    parent: "O",
    label: "Minimize Time",
    description: "Minimize total travel or operation time."
  },
  {
    id: "O7",
    parent: "O",
    label: "Maximize Customer Satisfaction",
    description: "Maximize customer satisfaction, for example by minimizing time window violations."
  },
  {
    id: "O8",
    parent: "O",
    label: "Minimize Vehicles",
    description: "Minimize the number of vehicles used."
  },
    // =======================
  // SOLUTION METHODS – EXTENDED (EN)
  // =======================

  // LEVEL 1
  {
    id: "SM1",
    parent: "SM",
    label: "Exact",
    description: "Exact methods that guarantee finding an optimal solution or prove that no optimal solution exists."
  },
  {
    id: "SM2",
    parent: "SM",
    label: "Approximate",
    description: "Approximate methods that do not guarantee optimality but provide high-quality solutions with lower computational cost."
  },
  {
    id: "SM3",
    parent: "SM",
    label: "Helpers",
    description: "Additional strategies or mechanisms integrated into other methods to improve search efficiency."
  },

  // =======================
  // EXACT METHODS
  // =======================
  {
    id: "SM11",
    parent: "SM1",
    label: "Branch & Bound",
    description: "Systematic exploration of a search tree with bound calculations to prune non-promising subproblems and guarantee optimality."
  },
  {
    id: "SM12",
    parent: "SM1",
    label: "Branch & Price",
    description: "An extension of branch-and-bound with column generation, where variables are generated dynamically by solving a pricing subproblem."
  },
  {
    id: "SM13",
    parent: "SM1",
    label: "Dynamic Programming",
    description: "A method that decomposes a problem into subproblems and exploits the principle of optimal substructure, often used in route generation (e.g., labeling algorithms)."
  },
  {
    id: "SM14",
    parent: "SM1",
    label: "Decomposition Methods",
    description: "Approaches where the problem is divided into interrelated subproblems, such as using Lagrangian relaxation or Benders decomposition."
  },
  {
    id: "SM15",
    parent: "SM1",
    label: "Constraint Programming",
    description: "A declarative approach where the problem is modeled with variables and constraints, and solutions are found through systematic constraint propagation and branching."
  },

  // =======================
  // APPROXIMATE METHODS
  // =======================

  {
    id: "SM21",
    parent: "SM2",
    label: "Metaheuristics",
    description: "General search strategies (e.g., ALNS, Tabu Search, GA) that balance intensification and diversification."
  },
  {
    id: "SM22",
    parent: "SM2",
    label: "Learning-based",
    description: "Data- or experience-driven methods where the algorithm learns to improve decisions (e.g., reinforcement learning or neural networks)."
  },
  {
    id: "SM23",
    parent: "SM2",
    label: "Classical Heuristics",
    description: "Simple, problem-specific heuristics such as savings or insertion algorithms that quickly construct feasible solutions."
  },

  // =======================
  // HELPERS
  // =======================

  {
    id: "SM31",
    parent: "SM3",
    label: "Adaptive",
    description: "Mechanisms that dynamically adjust parameters or operator selection depending on algorithm performance."
  },
  {
    id: "SM32",
    parent: "SM3",
    label: "Strategic Oscillation",
    description: "A strategy where the search deliberately oscillates between different regimes (e.g., feasible and infeasible solutions) to enhance global exploration."
  },

  // =======================
  // METAHEURISTICS – LEVEL 3+
  // =======================

  {
    id: "SM211",
    parent: "SM21",
    label: "Trajectory-based",
    description: "Methods that evolve a single solution over time, gradually moving through the solution space."
  },
  {
    id: "SM212",
    parent: "SM21",
    label: "Population-based",
    description: "Methods that maintain multiple candidate solutions simultaneously and evolve them in parallel."
  },
  {
    id: "SM213",
    parent: "SM21",
    label: "Multi-start",
    description: "Methods that repeatedly start local search from different initial solutions."
  },

  // Trajectory-based
  { id: "SM2111", parent: "SM211", label: "Hill Climbing", description: "A simple local search method that iteratively moves to the best available neighboring solution until a local optimum is reached." },
  { id: "SM2112", parent: "SM211", label: "Tabu Search", description: "An extension of local search with a memory mechanism that forbids recently performed moves to avoid cycling." },
  { id: "SM2113", parent: "SM211", label: "Iterated Local Search", description: "Repeated application of local search with controlled perturbations to move between local optima." },
  { id: "SM2114", parent: "SM211", label: "Simulated Annealing", description: "A stochastic method that accepts worsening solutions with temperature-controlled probability to escape local optima." },
  { id: "SM2115", parent: "SM211", label: "LAHC", description: "Late Acceptance Hill Climbing accepts a solution by comparing it to an earlier (not current) solution, allowing controlled deteriorations." },
  { id: "SM2116", parent: "SM211", label: "Variable Neighbourhood Search", description: "Systematically changes the neighborhood structure to escape local optima and expand the search in a structured way." },
  { id: "SM2117", parent: "SM211", label: "Large Neighbourhood Search", description: "A metaheuristic that iteratively improves a solution by partially destroying and repairing it, effectively exploring very large neighborhoods." },

  // Population-based
  { id: "SM2121", parent: "SM212", label: "Genetic Algorithm", description: "An evolutionary-inspired method using selection, crossover, and mutation within a population." },
  { id: "SM2122", parent: "SM212", label: "Memetic Algorithm", description: "A genetic algorithm enhanced with additional local improvement applied to some or all individuals." },
  { id: "SM2123", parent: "SM212", label: "Ant Colony Optimization", description: "A swarm-inspired method where multiple agents construct solutions using pheromone-based feedback." },
  { id: "SM2124", parent: "SM212", label: "Artificial Bee Colony", description: "A population-based method with employed, onlooker, and scout bees balancing intensification and diversification." },

  // Multi-start
  { id: "SM2131", parent: "SM213", label: "GRASP", description: "Greedy Randomized Adaptive Search Procedure – repeatedly runs local search from different randomized starting solutions." },

  // =======================
  // LEARNING-BASED
  // =======================

  { id: "SM221", parent: "SM22", label: "Reinforcement Learning", description: "An approach where an agent learns optimal actions by interacting with an environment and receiving rewards." },
  { id: "SM2211", parent: "SM221", label: "Q-learning", description: "A reinforcement learning method that learns a Q-value function for optimal action selection." },
  { id: "SM222", parent: "SM22", label: "Routing Policies", description: "Policies that define the decision-making function in the routing process depending on the system state." },
  { id: "SM223", parent: "SM22", label: "End-to-end", description: "Neural network or reinforcement learning-based methods that directly generate routes or decision sequences from input data." },

  // =======================
  // CLASSICAL HEURISTICS
  // =======================

  { id: "SM231", parent: "SM23", label: "Constructive", description: "Methods that build a solution incrementally from an empty or partial solution." },
  { id: "SM2311", parent: "SM231", label: "Nearest Neighbour", description: "Selects the closest unvisited customer at each step." },
  { id: "SM2312", parent: "SM231", label: "Clarke-Wright Savings", description: "Savings algorithm that merges routes based on cost savings." },
  { id: "SM2313", parent: "SM231", label: "Insertion", description: "Inserts customers at the position with minimal additional cost or maximum regret." },

  { id: "SM232", parent: "SM23", label: "Improvement", description: "Methods that improve an existing solution using local moves." },
  { id: "SM2321", parent: "SM232", label: "Relocate", description: "Moves a customer or segment to another position within the same or a different route." },
  { id: "SM2322", parent: "SM232", label: "k-Opt", description: "Removes k edges and restructures route segments to reduce cost." },
  { id: "SM2323", parent: "SM232", label: "Or-Opt", description: "Moves a consecutive block of customers to another position while preserving internal order." }
];


const PAPERS = [
  {
    id: "P-2022-Erdem",
    authors: "Mehmet Erdem, Çağrı Koç, Eda Yucel",
    title: "The electric home health care routing and scheduling problem with time windows and fast chargers",
    year: 2022
  },
  {
    id: "P-2022-Jia",
    authors: "Ya-Hui Jia, Yi Mei, Mengjie Zhang",
    title: "Confidence-based ant colony optimization for capacitated EVRP with different encoding",
    year: 2022
  },
  {
    id: "P-2022-Sadati",
    authors: "Mir Ehsan Hesam Sadati, Vahid Akbari, Bülent Çatay",
    title: "EVRP with flexible deliveries",
    year: 2022
  },
  {
    id: "P-2021-Xiao",
    authors: "Yiyong Xiao, Yue Zhang, Ikou Kaku, Rui Kang, Xing Pan",
    title: "EVRP: systematic review and new comprehensive model with nonlinear recharging & consumption",
    year: 2021
  },
  {
    id: "P-2015-Goeke",
    authors: "Dominik Goeke, Michael Schneider",
    title: "Routing a mixed fleet of electric and conventional vehicles",
    year: 2015
  },
  {
    id: "P-2014-Schneider",
    authors: "Michael Schneider, Andreas Stenger, Dominik Goeke",
    title: "EV-VRP with time windows and recharging stations",
    year: 2014
  },
  { id: "P-2023-Agrali", authors: "Cansu Agrali, Seokcheon Lee", title: "The multi-depot pickup and delivery problem with capacitated electric vehicles, transfers, and time windows", year: 2023 },
  { id: "P-2023-Amiri", authors: "Afsane Amiri, Hossein Zolfagharinia, Saman Hassanzadeh Amin", title: "A robust multi-objective routing problem for heavy-duty electric trucks with uncertain energy consumption", year: 2023 },
  { id: "P-2023-Bezzi", authors: "Dario Bezzi, Alberto Ceselli, Giovanni Righini", title: "A route-based algorithm for the electric vehicle routing problem with multiple technologies", year: 2023 },
  { id: "P-2023-Catay", authors: "Bülent Çatay, Ihsan Sadati", title: "An improved matheuristic for EVRP with time windows and synchronized mobile charging / battery swapping", year: 2023 },
  { id: "P-2023-Dong", authors: "Jinting Dong, Hongfeng Wang, Shuzhu Zhang", title: "Dynamic EVRP considering mid-route recharging and new demand arrival (memetic algorithm)", year: 2023 },
  { id: "P-2023-Fan", authors: "Lijun Fan, Changshi Liu, Bo Dai, Junyu Li, Zhang Wu, Yuting Guo", title: "EVRP considering energy differences of charging stations", year: 2023 },
  { id: "P-2023-Comert", authors: "Serap Ercan Comert, Harun Resit Yazgan", title: "A new approach based on hybrid ant colony optimization-artificial bee colony algorithm for multi-objective electric vehicle routing problems", year: 2023 },
  { id: "P-2023-Ma", authors: "Bingshan Ma, Dawei Hu, Yin Wang, Qian Sun, Linwei He, Xiqiong Chen", title: "Time-dependent VRP with departure time and speed optimization for shared autonomous EV service", year: 2023 },
  { id: "P-2023-Ren", authors: "Xiao-Xue Ren, Hou-Ming Fan, Ming-Xin Bao, Hao Fan", title: "Time-dependent EVRP with drone and synchronized mobile battery swapping", year: 2023 },
  { id: "P-2023-Wang1", authors: "Weiquan Wang, Jingyi Zhao", title: "Partial linear recharging strategy for the electric fleet size and mix vehicle routing problem with time windows and recharging stations", year: 2023 },
  { id: "P-2023-Wang2", authors: "Xin Wang, Yijing Liang, Xiangbo Tang, Xiyan Jiang", title: "A multi-compartment electric vehicle routing problem with time windows and temperature and humidity settings for perishable product delivery", year: 2023 },
  { id: "P-2023-Wang3", authors: "Yong Wang, Jingxin Zhou, Yaoyao Sun, Jianxin Fan, Zheng Wang, Haizhong Wang", title: "Collaborative multidepot electric vehicle routing problem with time windows and shared charging stations", year: 2023 },
  { id: "P-2023-Xiao", authors: "Jianhua Xiao, Jingguo Du, Zhiguang Cao, Xingyi Zhang, Yunyun Niu", title: "Diversity-enhanced memetic algorithm for EVRP with time windows and mixed backhauls", year: 2023 },
  { id: "P-2023-Yao", authors: "Canqi Yao, Shibo Chen, Mauro Salazar, Zaiyue Yang", title: "Joint routing & charging problem with incentive-aware customers and spatio-temporal charging prices", year: 2023 },

  { id: "P-2024-Akbari", authors: "Vahid Akbari, Bülent Çatay, Ihsan Sadati", title: "Route optimization of battery electric vehicles using dynamic charging on electrified roads", year: 2024 },
  { id: "P-2024-Duman", authors: "Ece Naz Duman, Duygu Taş, Bülent Çatay", title: "A bidirectional branch-and-price algorithm with pulse procedure for EVRP with flexible deliveries", year: 2024 },
  { id: "P-2024-Fan", authors: "Lijun Fan", title: "Two-stage hybrid ant colony algorithm for multi-depot half-open time-dependent EVRP", year: 2024 },
  { id: "P-2024-Islim", authors: "Raci Berk Islim, Bülent Çatay", title: "An effective matheuristic approach for solving the electric traveling salesperson problem with time windows and battery degradation", year: 2024 },
  { id: "P-2024-Longhitano", authors: "Pedro Dias Longhitano, Christophe Berenguer, Benjamin Echard", title: "Joint electric vehicle routing and battery health management integrating an explicit state of charge model", year: 2024 },
  { id: "P-2024-Ma", authors: "Hongguang Ma, Rongchao Yang, Xiang Li", title: "Delivery routing for a mixed fleet of conventional and electric vehicles with road restrictions", year: 2024 },
  { id: "P-2024-Pena", authors: "David Peña, Bernabe Dorronsoro, Patricia Ruiz", title: "Sustainable waste collection optimization using EV", year: 2024 },
  { id: "P-2024-Qian", authors: "Bin Qian, Fei-Long Feng, Nai-Kang Yu, Rong Hu, Yu-Wang Chen", title: "An alternating direction multiplier method with variable neighborhood search for electric vehicle routing problem with time windows and battery swapping stations", year: 2024 },

  { id: "P-2024-Rodriguez", authors: "Erick Rodríguez-Esparza, Antonio D. Masegosa, Diego Oliva, Enrique Onieva", title: "A new Hyper-heuristic based on Adaptive Simulated Annealing and Reinforcement Learning for the Capacitated Electric Vehicle Routing Problem", year: 2024 },
  { id: "P-2024-Souza", authors: "Andre L. S. Souza, Marcella Papini, Puca H. V. Penna, Marcone J. F. Souza", title: "A flexible variable neighbourhood search algorithm for different variants of the Electric Vehicle Routing Problem", year: 2024 },
  { id: "P-2024-Woo", authors: "Soomin Woo, Eric Yongkeun Choi, Scott J. Moura, Francesco Borrelli", title: "Saving energy with eco-friendly routing of an EV fleet", year: 2024 },
  { id: "P-2024-Xia", authors: "Xiaoyun Xia, Helin Zhuang, Zijia Wang, Zefeng Chen", title: "Two-stage heuristic algorithm with pseudo node-based model for electric vehicle routing problem", year: 2024 },
  { id: "P-2024-Xiao", authors: "Jianhua Xiao, Xiaoyang Liu, Tao Liu, Na Li, Antonio Martínez-Sykora", title: "EVRP with synchronized mobile partial recharging and non-strict waiting strategy", year: 2024 },
  { id: "P-2024-Xiong", authors: "Hao Xiong, Yumiao Xu, Huili Yan, Haoying Guo, Chen Zhang", title: "Optimizing electric vehicle routing under traffic congestion: A comprehensive energy consumption model considering drivetrain losses", year: 2024 },
  { id: "P-2024-Zhou1", authors: "Saiqi Zhou, Dezhi Zhang, Bin Ji, Shaoyu Zhou, Shuangyan Li, Likun Zhou", title: "A MILP model and heuristic method for the time-dependent electric vehicle routing and scheduling problem with time windows", year: 2024 },
  { id: "P-2024-Zhou2", authors: "Saiqi Zhou, Dezhi Zhang, Wen Yuan, Zhenjie Wang, Likun Zhou, Michael G. H. Bell", title: "Pickup and delivery problem with electric vehicles and time windows considering queues", year: 2024 },

  { id: "P-2025-Moradi", authors: "Nima Moradi, Niloufar Mirzavand Boroujeni", title: "Prize-collecting Electric Vehicle routing model for parcel delivery problem", year: 2025 },
  { id: "P-2025-Ouyang", authors: "Kechen Ouyang, David Z. W. Wang", title: "Optimal operation strategies for freight transport with electric vehicles considering wireless charging lanes", year: 2025 },
  { id: "P-2025-Yang", authors: "Senyan Yang, Ruiyan Zhang, Ying Ma, Xingquan Zuo", title: "Adaptive large neighborhood search incorporating mixed-integer linear programming for electric vehicle routing problem with mobile charging and nonlinear battery degradation", year: 2025 },
  { id: "P-2025-Xie", authors: "Yue Xie, Kai-Fung Chu, Albert Y.S. Lam, Fumiya Iida", title: "A multi-objective evolutionary algorithm with constraint-compliant initialization for energy transport and urban logistics in Electric Vehicle Routing", year: 2025 },
  { id: "P-2025-Xu", authors: "Rui Xu, Bowen Song, Wei Xiao, Xing Fan", title: "A biased randomised GRASP for the electric vehicle routing problem with heterogeneous supplemental infrastructures", year: 2025 },
  { id: "P-2025-Li", authors: "Junyu Li, Changshi Liu, Kunxiang Yi, Lijun Fan, Zhang Wu", title: "An adaptive NSGA-Ⅱ for electric vehicle routing problem with charging/discharging based on time-of-use electricity pricing and diverse charging stations", year: 2025 },
  { id: "P-2025-Meyer", authors: "Anne Meyer, Timo Gschwind, Boris Amberg, Dominik Colling", title: "Exact algorithms for routing electric autonomous mobile robots in intralogistics", year: 2025 },
  { id: "P-2025-Zhao", authors: "Jingyi Zhao, Haoxiang Yang, Yang Liu", title: "Large Neighborhood Search and Bitmask Dynamic Programming for Wireless Mobile Charging Electric Vehicle Routing Problems in Medical Transportation", year: 2025 },

  { id: "P-2025-Milinovic1", authors: "Ivan Milinović, Leon Stjepan Uroić, Marko Đurasević", title: "Trilevel Memetic Algorithm for the Electric Vehicle Routing Problem", year: 2025 },
  { id: "P-2025-Tran", authors: "Tran Trung Duc, Vu Duc Minh, Nguyen Ngoc Doanh, Pham Gia Nguyen, Laurent El Ghaoui, Ha Minh Hoang", title: "Electric Vehicle Routing Problem with Time Windows and Station-based or Route-based Charging Options", year: 2025 },
  { id: "P-2025-Hui", authors: "Hui Wang, Xufeng Zhang, Xiaoyu Zhang, Zhenhuan Ding, Chaoxu Mu", title: "TSS GAZ PTP: Towards Improving Gumbel AlphaZero with Two-stage Self-play for Multi-constrained Electric Vehicle Routing Problems", year: 2025 },
  { id: "P-2025-GilGala", authors: "Francisco J. Gil-Gala, Marko Durasević, Domagoj Jakobović, Ramiro Varela", title: "Genetic programming with surrogate evaluation for the electric vehicle routing problem", year: 2025 },
  { id: "P-2025-Zhao2", authors: "Jingyi Zhao, Zirong Zeng, Yang Liu", title: "Electric vehicle routing problem considering traffic conditions and real‑time loads", year: 2025 },
  { id: "P-2025-Milinovic2", authors: "Ivan Milinović, Marko Đurasević", title: "Automated Design of Routing Policies for the Dynamic Electric Vehicle Routing Problem with Genetic Programming", year: 2025 },
  { id: "P-2025-Yildiz", authors: "Özge Aslan Yildiz, Inci Sariçiçek, Ahmet Yazici", title: "A Reinforcement Learning-Based Solution for the Capacitated Electric Vehicle Routing Problem from the Last-Mile Delivery Perspective", year: 2025 }



];


const REQUIREMENTS = [
  // General
  { id: "VS-001", group: "General", parent: "O",     description: "The system shall provide automatic logistics route planning and optimization" },
  { id: "VS-002", group: "General", parent: "O",     description: "The system shall maximize delivery efficiency" },
  { id: "VS-003", group: "General", parent: "O1",    description: "The system shall reduce operational costs" },
  { id: "VS-004", group: "General", parent: "BC2",   description: "The system shall ensure timely order fulfillment" },
  { id: "VS-005", group: "General", parent: "BM1",   description: "The system shall ensure robustness by providing alternative plans if an electric vehicle is unavailable (e.g., in maintenance)" },
  { id: "VS-006", group: "General", parent: "BM6",   description: "The system shall support multi-day planning (3+ days with a single charge)" },

  // Logistics Scenarios
  { id: "LS-001", group: "Logistics Scenarios", parent: "BM3",  description: "The system shall support a simple customer service scenario (vehicles visit customers)" },
  { id: "LS-002", group: "Logistics Scenarios", parent: "BM32", description: "The system shall support collection scenarios (vehicles collect materials from customers)" },
  { id: "LS-003", group: "Logistics Scenarios", parent: "BM31", description: "The system shall support delivery scenarios (vehicles deliver materials to customers)" },
  { id: "LS-004", group: "Logistics Scenarios", parent: "BM3",  description: "The system shall support combined scenarios (simultaneous collection and delivery)" },
  { id: "LS-005", group: "Logistics Scenarios", parent: "BM33", description: "The system shall ensure that collected materials are delivered to a warehouse after collection" },
  { id: "LS-006", group: "Logistics Scenarios", parent: "BM33", description: "The system shall ensure material loading at the warehouse before delivery" },
  { id: "LS-007", group: "Logistics Scenarios", parent: "BC12", description: "The system shall ensure vehicle return to the depot" },
  { id: "LS-008", group: "Logistics Scenarios", parent: "BM4",  description: "The system shall support multiple-route scenarios within one working day (e.g., multiple trips to base/landfill/warehouse)" },

  // Optimization
  { id: "OK-001", group: "Optimization", parent: "O7",  description: "The system shall support optimization by score (maximize total route evaluation)" },
  { id: "OK-002", group: "Optimization", parent: "O5",  description: "The system shall support optimization by distance (minimize total distance)" },
  { id: "OK-003", group: "Optimization", parent: "O1",  description: "The system shall support optimization by cost" },
  { id: "OK-004", group: "Optimization", parent: "O3",  description: "The system shall support optimization by CO₂ savings" },

  // Orders
  { id: "P-001", group: "Orders", parent: "BM3",  description: "Each order shall specify an exact GPS location (longitude, latitude)" },
  { id: "P-002", group: "Orders", parent: "BM73", description: "Each order shall specify the number of product units (quantity/volume)" },
  { id: "P-003", group: "Orders", parent: "BC2",  description: "Each order shall define one or more availability time windows (hh:mm:ss–hh:mm:ss)" },
  { id: "P-004", group: "Orders", parent: "BM3",  description: "Each order shall specify the required service time duration (hh:mm:ss)" },
  { id: "P-005", group: "Orders", parent: "BC63", description: "Each order shall be assigned a regional affiliation (zone)" },
  { id: "P-006", group: "Orders", parent: "BC4",  description: "Each order shall define a priority level (higher value = higher priority)" },
  { id: "P-007", group: "Orders", parent: "O2",   description: "Each order shall specify the expected revenue for service execution" },
  { id: "P-008", group: "Orders", parent: "BM74", description: "Each order shall define the product or material type" },
  { id: "P-009", group: "Orders", parent: "BM3",  description: "Each order shall define the service type (delivery, collection, or both)" },
  { id: "P-010", group: "Orders", parent: "ECM3", description: "Each order shall define the energy consumption required for its execution" },

  // Order Access
  { id: "P-011", group: "Order Access", parent: "BC61", description: "The system shall support a requirement for the vehicle to approach the customer from the same side of the road" },
  { id: "P-012", group: "Order Access", parent: "BC61", description: "The system shall support a requirement allowing the vehicle to approach from either side of the road" },
  { id: "P-013", group: "Order Access", parent: "BC62", description: "The system shall support a requirement prohibiting U-turns when leaving the customer location" },
  { id: "P-014", group: "Order Access", parent: "BC6",  description: "The system shall respect special access conditions defined for each order" },

  // Warehouses
  { id: "N-001", group: "Warehouses", parent: "BM33", description: "The warehouse must specify exact GPS coordinates (longitude, latitude)." },
  { id: "N-002", group: "Warehouses", parent: "BC2",  description: "The warehouse must define working hours (availability period) in hh:mm:ss-hh:mm:ss format." },
  { id: "N-003", group: "Warehouses", parent: "BM33", description: "The warehouse must specify standard loading/unloading time in hh:mm:ss format." },
  { id: "N-004", group: "Warehouses", parent: "BM73", description: "The warehouse must define maximum storage capacity." },
  { id: "N-005", group: "Warehouses", parent: "BM74", description: "The warehouse must specify handled product/material types." },
  { id: "N-006", group: "Warehouses", parent: "BC63", description: "The warehouse must be assigned a regional affiliation (zone/zones from 0 to 63)." },
  { id: "N-007", group: "Warehouses", parent: "BC6",  description: "The warehouse must specify vehicle access conditions (road side usage)." },

  // Depots
  { id: "ST-001", group: "Depots", parent: "BM72", description: "The depot must specify exact GPS coordinates (longitude, latitude)." },
  { id: "ST-002", group: "Depots", parent: "BC2",  description: "The depot must define working hours (availability period) in hh:mm:ss-hh:mm:ss format." },
  { id: "ST-003", group: "Depots", parent: "BM72", description: "The depot must specify vehicle preparation time before departure in hh:mm:ss format." },
  { id: "ST-004", group: "Depots", parent: "BM72", description: "The depot must specify time required for task completion/vehicle parking in hh:mm:ss format." },

  // Vehicles – General
  { id: "T-001", group: "Vehicles – General", parent: "BM71", description: "The vehicle must specify fuel type." },
  { id: "T-002", group: "Vehicles – General", parent: "BM72", description: "The vehicle must specify starting depot/base location." },
  { id: "T-003", group: "Vehicles – General", parent: "BM72", description: "The vehicle must specify ending depot/base location." },
  { id: "T-004", group: "Vehicles – General", parent: "BC74", description: "The vehicle must specify maximum working day duration in hh:mm:ss format." },
  { id: "T-005", group: "Vehicles – General", parent: "BM73", description: "The vehicle must specify capacity (maximum transportable amount)." },
  { id: "T-006", group: "Vehicles – General", parent: "BC63", description: "The vehicle must specify regional restrictions (allowed operating zones)." },
  { id: "T-007", group: "Vehicles – General", parent: "BM73", description: "The vehicle must specify cargo compartment configuration for different materials." },
  { id: "T-008", group: "Vehicles – General", parent: "BM75", description: "The vehicle must specify weight (for route planning)." },

  // Vehicles – Constraints
  { id: "T-010", group: "Vehicles – Constraints", parent: "BC71", description: "The system must support a maximum number of customers served by a single vehicle." },
  { id: "T-011", group: "Vehicles – Constraints", parent: "BC72", description: "The system must support a maximum transported quantity per trip." },
  { id: "T-012", group: "Vehicles – Constraints", parent: "BC63", description: "The system must respect vehicle zonal restrictions." },
  { id: "T-013", group: "Vehicles – Constraints", parent: "BC73", description: "The system must support a maximum distance limit per vehicle per driving loop." },
  { id: "T-014", group: "Vehicles – Constraints", parent: "BC73", description: "The system must support a maximum total distance limit per vehicle." },

  // Vehicles – Work & Rest Time
  { id: "T-015", group: "Vehicles – Work & Rest Time", parent: "BC2",  description: "The vehicle must specify mandatory rest time interval in hh:mm:ss-hh:mm:ss format." },
  { id: "T-016", group: "Vehicles – Work & Rest Time", parent: "BC2",  description: "The vehicle must specify rest duration in hh:mm:ss format." },
  { id: "T-017", group: "Vehicles – Work & Rest Time", parent: "BC2",  description: "The system must automatically include rest periods in the route." },
  { id: "T-018", group: "Vehicles – Work & Rest Time", parent: "ECH2", description: "The system must specify whether the break occurs at a base/landfill (parallel charging available)." },

  // Vehicles – Costs
  { id: "T-019", group: "Vehicles – Costs", parent: "BM81", description: "The vehicle must specify cost per driven kilometer." },
  { id: "T-020", group: "Vehicles – Costs", parent: "BM82", description: "The vehicle must specify hourly rate for active working time." },
  { id: "T-021", group: "Vehicles – Costs", parent: "BM83", description: "The vehicle must specify idle/waiting cost." },
  { id: "T-022", group: "Vehicles – Costs", parent: "BM83", description: "The vehicle must specify waiting cost at depot/base." },
  { id: "T-023", group: "Vehicles – Costs", parent: "BM84", description: "The vehicle must specify fixed cost for being included in the solution." },

  // Electric Vehicles
  { id: "T-024", group: "Electric Vehicles", parent: "ECM4",  description: "The electric vehicle must specify usable (actual) battery capacity in kWh." },
  { id: "T-025", group: "Electric Vehicles", parent: "ECM21", description: "The electric vehicle must specify driving energy consumption in Wh/km." },
  { id: "T-026", group: "Electric Vehicles", parent: "ECM3",  description: "The electric vehicle must specify idle energy consumption in Wh/hour." },
  { id: "T-027", group: "Electric Vehicles", parent: "ECM3",  description: "The electric vehicle must specify base energy consumption independent of driving/idle state." },
  { id: "T-028", group: "Electric Vehicles", parent: "ECH43", description: "The electric vehicle must specify available charging port types and quantities." },
  { id: "T-029", group: "Electric Vehicles", parent: "EC1",   description: "The system must monitor battery charge level throughout the route." },
  { id: "T-030", group: "Electric Vehicles", parent: "ECH15", description: "The system must automatically include charging stops when required." },
  { id: "T-031", group: "Electric Vehicles", parent: "ECH22", description: "The system must support optimal charging level strategy (e.g., 90% instead of 100%)." },
  { id: "T-032", group: "Electric Vehicles", parent: "ECH2",  description: "The system must adapt EV charging to rest periods." },
  { id: "T-033", group: "Electric Vehicles", parent: "ECM21", description: "Linear energy level calculation must be used." },
  { id: "T-034", group: "Electric Vehicles", parent: "ECH31", description: "Linear charging model must be used." },
  { id: "T-035", group: "Electric Vehicles", parent: "ECM5",  description: "The electric vehicle must specify actual battery State of Health (SoH) percentage." },
  { id: "T-036", group: "Electric Vehicles", parent: "ECM5",  description: "The electric vehicle must specify historical degradation (kWh loss per year)." },
  { id: "T-037", group: "Electric Vehicles", parent: "ECM223",description: "The system must consider seasonal impact on driving range (winter/summer) if data is available." },
  { id: "T-039", group: "Electric Vehicles", parent: "ECM222",description: "The system must consider elevation gain/loss and its impact on energy consumption." },

  // Charging Infrastructure / Charging Locations
  { id: "U-001", group: "Charging Infrastructure / Charging Locations", parent: "ECH15", description: "The charging location must specify exact GPS coordinates (longitude, latitude)." },
  { id: "U-002", group: "Charging Infrastructure / Charging Locations", parent: "ECH41", description: "The charging location must specify the number of chargers available simultaneously." },
  { id: "U-003", group: "Charging Infrastructure / Charging Locations", parent: "ECH43", description: "The charging location must specify the available charging port types." },
  { id: "U-004", group: "Charging Infrastructure / Charging Locations", parent: "ECH43", description: "Each charging port must specify the port type (CCS, CHAdeMO, Type2, Wall)." },
  { id: "U-005", group: "Charging Infrastructure / Charging Locations", parent: "ECH43", description: "Each charging port must specify the maximum power in kW. Charging is linear." },
  { id: "U-006", group: "Charging Infrastructure / Charging Locations", parent: "BC2",   description: "The charging location must specify working hours (availability period) in hh:mm:ss-hh:mm:ss format." },
  { id: "U-007", group: "Charging Infrastructure / Charging Locations", parent: "ECH15", description: "The charging location must specify additional connection and disconnection time in hh:mm:ss format." },

  // Charging Infrastructure / Charging Costs
  { id: "U-009", group: "Charging Infrastructure / Charging Costs", parent: "EP1",  description: "Each charging port must specify a fixed price per kWh." },
  { id: "U-010", group: "Charging Infrastructure / Charging Costs", parent: "EP3",  description: "The system must support dynamic charging pricing based on time of day." },
  { id: "U-011", group: "Charging Infrastructure / Charging Costs", parent: "EP3",  description: "Dynamic pricing must specify the time period in hh:mm:ss-hh:mm:ss format." },
  { id: "U-012", group: "Charging Infrastructure / Charging Costs", parent: "EP3",  description: "Dynamic pricing must specify the price per kWh for the given time period." },
  { id: "U-013", group: "Charging Infrastructure / Charging Costs", parent: "EP2",  description: "The system must optimize charging costs by selecting the cheapest charging locations." },
  { id: "U-014", group: "Charging Infrastructure / Charging Costs", parent: "EP3",  description: "The system must optimize charging costs by selecting the cheapest charging time when dynamic pricing is available." },
  { id: "U-015", group: "Charging Infrastructure / Charging Costs", parent: "ECH43",description: "The system must minimize charging time by selecting an appropriate charging power." },

  // Solution Output
  { id: "R-001", group: "Solution Output", parent: "O5",  description: "The system must return the total route length in meters for all used vehicles." },
  { id: "R-002", group: "Solution Output", parent: "BM1", description: "The system must return the list of used vehicles." },
  { id: "R-003", group: "Solution Output", parent: "BM1", description: "Each vehicle must have its identifier/name specified." },
  { id: "R-004", group: "Solution Output", parent: "O5",  description: "Each vehicle must have the distance traveled in meters specified." },
  { id: "R-005", group: "Solution Output", parent: "BM76",description: "Each vehicle must have the route start time specified (yyyy-mm-dd hh:mm:ss)." },
  { id: "R-006", group: "Solution Output", parent: "BM3", description: "Each vehicle must return the sequence of visits." },
  { id: "R-007", group: "Solution Output", parent: "EC1", description: "Each ETL must return the predicted battery level at the end of the route (%)." },
  { id: "R-008", group: "Solution Output", parent: "BM6", description: "Each ETL must return the number of days it can operate with the current battery level." },
  { id: "R-009", group: "Solution Output", parent: "O1",  description: "Each ETL must return a fuel/electricity cost comparison (EUR diesel vs ETL)." },
  { id: "R-010", group: "Solution Output", parent: "O3",  description: "Each ETL must return CO2 savings compared to diesel (kg CO2)." },
  { id: "R-011", group: "Solution Output", parent: "BM3", description: "Each vehicle must provide a detailed task list." },
  { id: "R-012", group: "Solution Output", parent: "BM3", description: "Each task must have a task name specified." },
  { id: "R-013", group: "Solution Output", parent: "BC2", description: "Each task must have an arrival time specified (yyyy-mm-dd hh:mm:ss)." },
  { id: "R-014", group: "Solution Output", parent: "BC2", description: "Each task must have a departure time specified (yyyy-mm-dd hh:mm:ss)." },
  { id: "R-015", group: "Solution Output", parent: "BM3", description: "Each task must have the service time specified (hh:mm:ss)." },
  { id: "R-016", group: "Solution Output", parent: "BM3", description: "Each task must have the travel time from the previous task specified (hh:mm:ss)." },
  { id: "R-017", group: "Solution Output", parent: "BM3", description: "Each task must have the total time (service + travel) specified (hh:mm:ss)." },
  { id: "R-018", group: "Solution Output", parent: "O5",  description: "Each task must have the travel distance from the previous task in meters." },
  { id: "R-019", group: "Solution Output", parent: "BM3", description: "Each task must provide the precise driving route geometry (list of GPS coordinates)." },
  { id: "R-020", group: "Solution Output", parent: "BC2", description: "The system must specify the route end time for each vehicle." },
  { id: "R-021", group: "Solution Output", parent: "EC1", description: "Each task must specify the predicted battery level (%)." },
  { id: "R-022", group: "Solution Output", parent: "ECM2",description: "Each task must specify energy consumption (kWh)." },

  // Business Rules
  { id: "BN-001", group: "Business Rules", parent: "BC4",  description: "The system must include higher priority orders first in the route." },
  { id: "BN-002", group: "Business Rules", parent: "O2",   description: "The system must consider revenue when deciding order inclusion." },
  { id: "BN-003", group: "Business Rules", parent: "BC2",  description: "The system must respect all specified time windows (orders, warehouses, depots)." },
  { id: "BN-004", group: "Business Rules", parent: "BC3",  description: "The system must respect vehicle capacity limits." },
  { id: "BN-005", group: "Business Rules", parent: "BC74", description: "The system must respect vehicle working time limits." },
  { id: "BN-006", group: "Business Rules", parent: "BC63", description: "The system must respect zonal restrictions (vehicles, orders, warehouses)." },
  { id: "BN-007", group: "Business Rules", parent: "BM74", description: "The system must respect material type matching with vehicle configuration." },
  { id: "BN-008", group: "Business Rules", parent: "BM73", description: "The system must respect warehouse capacity limits." },
  { id: "BN-009", group: "Business Rules", parent: "BM75", description: "The system must respect ETL weight limits (e.g., 27t)." },
  { id: "BN-010", group: "Business Rules", parent: "EC11", description: "The system must respect minimum battery level at the end of the route (e.g., 20%)." },
  { id: "BN-011", group: "Business Rules", parent: "O1",   description: "The system should aim to minimize total costs." },
  { id: "BN-012", group: "Business Rules", parent: "O5",   description: "The system should aim to minimize total route length." },
  { id: "BN-013", group: "Business Rules", parent: "O2",   description: "The system should aim to maximize revenue." },
  { id: "BN-014", group: "Business Rules", parent: "O6",   description: "The system should aim to minimize the number of vehicles used." },
  { id: "BN-015", group: "Business Rules", parent: "O7",   description: "The system should aim to maximize 'in service time' (productive time vs travel)." },
  { id: "BN-016", group: "Business Rules", parent: "EC1",  description: "The system must monitor battery charge level over the entire route." },
  { id: "BN-017", group: "Business Rules", parent: "ECH15",description: "The system must automatically include charging stops if battery level is insufficient." },
  { id: "BN-018", group: "Business Rules", parent: "EP2",  description: "The system must optimize charging costs by selecting between available charging stations." },
  { id: "BN-019", group: "Business Rules", parent: "ECM2", description: "The system must consider energy consumption in driving, idle, and at locations." },
  { id: "BN-020", group: "Business Rules", parent: "ECM223",description: "The system must consider increased energy consumption during winter (heating)." },
  { id: "BN-021", group: "Business Rules", parent: "ECM222",description: "The system must optimize the route according to terrain (containers up/downhill)." },
  { id: "BN-022", group: "Business Rules", parent: "BM6",  description: "The system must support multi-day range strategy (e.g., 3 days with one charge)." },
  { id: "BN-023", group: "Business Rules", parent: "ECH22",description: "The system must optimize charging level (up to 90%, not 100%, battery protection)." },

  // Success Criteria
  { id: "VK-001", group: "Success Criteria", parent: "BC5", description: "The system must find a solution that respects all hard constraints." },
  { id: "VK-002", group: "Success Criteria", parent: "O",   description: "The system must optimize the selected criterion (cost or score)." },
  { id: "VK-003", group: "Success Criteria", parent: "BC5", description: "The system must ensure a realistically feasible route plan." },
  { id: "VK-004", group: "Success Criteria", parent: "O",   description: "The system must provide clear and detailed information about the planned route." },
  { id: "VK-005", group: "Success Criteria", parent: "BC5", description: "The system must return a detailed error report if a solution cannot be found." },
  { id: "VK-006", group: "Success Criteria", parent: "BM1", description: "The system must ensure robustness - if one ETL is unavailable, an alternative plan is provided." },
];

const PAPER_TAXONOMY = [
  // --- Erdem et al. 2022 ---
  { paper_id: "P-2022-Erdem", taxonomy_id: "BM31" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BM37" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BM72" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BM81" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BM85" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BC12" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BC2" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "BC5" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "EC12" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "EC22" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "ECM11" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "ECM21" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "ECM4" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "ECH21" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "ECH31" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "ECH43" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "EP1" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "O1" },

  // --- Jia et al. 2022 ---
  { paper_id: "P-2022-Jia", taxonomy_id: "BM31" },
  { paper_id: "P-2022-Jia", taxonomy_id: "BM72" },
  { paper_id: "P-2022-Jia", taxonomy_id: "BM73" },
  { paper_id: "P-2022-Jia", taxonomy_id: "BC12" },
  { paper_id: "P-2022-Jia", taxonomy_id: "BC3" },
  { paper_id: "P-2022-Jia", taxonomy_id: "EC12" },
  { paper_id: "P-2022-Jia", taxonomy_id: "ECM11" },
  { paper_id: "P-2022-Jia", taxonomy_id: "ECM21" },
  { paper_id: "P-2022-Jia", taxonomy_id: "ECM4" },
  { paper_id: "P-2022-Jia", taxonomy_id: "ECH22" },
  { paper_id: "P-2022-Jia", taxonomy_id: "ECH31" },
  { paper_id: "P-2022-Jia", taxonomy_id: "ECH43" },
  { paper_id: "P-2022-Jia", taxonomy_id: "O5" },

  // --- Sadati et al. 2022 ---
  { paper_id: "P-2022-Sadati", taxonomy_id: "BM31" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "BM36" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "BM72" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "BM73" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "BC12" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "BC2" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "BC3" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "EC12" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "ECM2" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "ECM4" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "ECH31" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "ECH46" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "O5" },

  // --- Xiao et al. 2021 ---
  { paper_id: "P-2021-Xiao", taxonomy_id: "BM31" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BM72" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BM73" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BM81" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BM82" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BM84" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BC12" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BC2" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "BC3" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "EC11" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "EC12" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "ECH53" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "ECM11" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "ECM22" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "ECM4" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "ECH22" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "ECH32" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "EP1" },
  { paper_id: "P-2021-Xiao", taxonomy_id: "O1" },

  // --- Goeke & Schneider 2015 ---
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM1" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM31" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM71" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM72" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM73" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM75" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM81" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM82" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BM84" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BC12" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BC2" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "BC3" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "EC12" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "ECM11" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "ECM22" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "ECM4" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "ECM5" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "ECH31" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "O1" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "O5" },

  // --- Schneider et al. 2014 ---
  { paper_id: "P-2014-Schneider", taxonomy_id: "BM31" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "BM72" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "BM73" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "BC12" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "BC2" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "BC3" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "EC12" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "ECM11" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "ECM21" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "ECM4" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "ECH21" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "ECH31" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "O5" },

  // --- Agrali et al. 2023 ---
  { paper_id: "P-2023-Agrali", taxonomy_id: "BM2" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BM32" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BM34" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "O5" },

  // --- Amiri et al. 2023 ---
  { paper_id: "P-2023-Amiri", taxonomy_id: "BM32" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BM82" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "ECH42" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "O1" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "O7" },

  // --- Bezzi et al. 2023 ---
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BM32" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "BC74" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "ECH43" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "EP2" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "O1" },

  // --- Catay et al. 2023 ---
  { paper_id: "P-2023-Catay", taxonomy_id: "BM32" },
  { paper_id: "P-2023-Catay", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Catay", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Catay", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Catay", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Catay", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Catay", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Catay", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Catay", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Catay", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Catay", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Catay", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Catay", taxonomy_id: "ECH45" },
  { paper_id: "P-2023-Catay", taxonomy_id: "EP1" },
  { paper_id: "P-2023-Catay", taxonomy_id: "O1" },

  // --- Dong et al. 2023 ---
  { paper_id: "P-2023-Dong", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BM35" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BM75" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BM81" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Dong", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Dong", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Dong", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Dong", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Dong", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Dong", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Dong", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Dong", taxonomy_id: "O1" },
  { paper_id: "P-2023-Dong", taxonomy_id: "EP1" },

  // --- Fan et al. 2023 ---
  { paper_id: "P-2023-Fan", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BM81" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BM85" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Fan", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Fan", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Fan", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Fan", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Fan", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Fan", taxonomy_id: "ECH43" },
  { paper_id: "P-2023-Fan", taxonomy_id: "EP2" },
  { paper_id: "P-2023-Fan", taxonomy_id: "O1" },
  { paper_id: "P-2023-Fan", taxonomy_id: "O3" },

  // --- Comert et al. 2023 ---
  { paper_id: "P-2023-Comert", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Comert", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Comert", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Comert", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Comert", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Comert", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECH22" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Comert", taxonomy_id: "ECH43" },
  { paper_id: "P-2023-Comert", taxonomy_id: "EP1" },
  { paper_id: "P-2023-Comert", taxonomy_id: "O1" },
  { paper_id: "P-2023-Comert", taxonomy_id: "O4" },
  { paper_id: "P-2023-Comert", taxonomy_id: "O5" },
  { paper_id: "P-2023-Comert", taxonomy_id: "O8" },

  // --- Ma et al. 2023 ---
  { paper_id: "P-2023-Ma", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM32" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM76" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM81" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM82" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BM9" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Ma", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Ma", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Ma", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Ma", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Ma", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Ma", taxonomy_id: "ECH13" },
  { paper_id: "P-2023-Ma", taxonomy_id: "O1" },
  { paper_id: "P-2023-Ma", taxonomy_id: "EP1" },

  // --- Ren et al. 2023 ---
  { paper_id: "P-2023-Ren", taxonomy_id: "BM1" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BM82" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BM9" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Ren", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Ren", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Ren", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Ren", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Ren", taxonomy_id: "ECH13" },
  { paper_id: "P-2023-Ren", taxonomy_id: "ECH45" },
  { paper_id: "P-2023-Ren", taxonomy_id: "EP1" },
  { paper_id: "P-2023-Ren", taxonomy_id: "O1" },

  // --- Wang1 et al. 2023 ---
  { paper_id: "P-2023-Wang1", taxonomy_id: "BM1" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BM81" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "ECH22" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "O1" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "ECH52" },

  // --- Wang2 et al. 2023 ---
  { paper_id: "P-2023-Wang2", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BM5" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BM74" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "ECH22" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "O5" },

  // --- Wang3 et al. 2023 ---
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM2" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM33" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM34" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BM75" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "EC3" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "ECM22" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "ECH22" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "EP1" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "O1" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "O8" },

  // --- Xiao et al. 2023 ---
  { paper_id: "P-2023-Xiao", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BM32" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BM73" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BM75" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "BC3" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "O5" },

  // --- Yao et al. 2023 ---
  { paper_id: "P-2023-Yao", taxonomy_id: "BM31" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BM72" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BM81" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BM82" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BM84" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BM85" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BC12" },
  { paper_id: "P-2023-Yao", taxonomy_id: "BC2" },
  { paper_id: "P-2023-Yao", taxonomy_id: "EC12" },
  { paper_id: "P-2023-Yao", taxonomy_id: "ECM11" },
  { paper_id: "P-2023-Yao", taxonomy_id: "ECM21" },
  { paper_id: "P-2023-Yao", taxonomy_id: "ECM4" },
  { paper_id: "P-2023-Yao", taxonomy_id: "ECH21" },
  { paper_id: "P-2023-Yao", taxonomy_id: "ECH31" },
  { paper_id: "P-2023-Yao", taxonomy_id: "EP3" },
  { paper_id: "P-2023-Yao", taxonomy_id: "O1" },

  { paper_id: "P-2024-Akbari", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "ECH22" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "ECH44" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "EP1" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "O1" },

  // --- Duman et al. 2024 ---
  { paper_id: "P-2024-Duman", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Duman", taxonomy_id: "BM36" },
  { paper_id: "P-2024-Duman", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Duman", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Duman", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Duman", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Duman", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Duman", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Duman", taxonomy_id: "EC3" },
  { paper_id: "P-2024-Duman", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Duman", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Duman", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Duman", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Duman", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Duman", taxonomy_id: "O5" },

  // --- Fan 2024 ---
  { paper_id: "P-2024-Fan", taxonomy_id: "BM2" },
  { paper_id: "P-2024-Fan", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Fan", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Fan", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Fan", taxonomy_id: "BM9" },
  { paper_id: "P-2024-Fan", taxonomy_id: "BC11" },
  { paper_id: "P-2024-Fan", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Fan", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECM12" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECM22" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Fan", taxonomy_id: "ECH43" },
  { paper_id: "P-2024-Fan", taxonomy_id: "EP2" },
  { paper_id: "P-2024-Fan", taxonomy_id: "O1" },

  // --- Islim et al. 2024 ---
  { paper_id: "P-2024-Islim", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Islim", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Islim", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Islim", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Islim", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Islim", taxonomy_id: "EC3" },
  { paper_id: "P-2024-Islim", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Islim", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Islim", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Islim", taxonomy_id: "ECM5" },
  { paper_id: "P-2024-Islim", taxonomy_id: "ECH22" },
  { paper_id: "P-2024-Islim", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Islim", taxonomy_id: "O1" },
  { paper_id: "P-2024-Islim", taxonomy_id: "EP1" },

  // --- Longhitano et al. 2024 ---
  { paper_id: "P-2024-Longhitano", taxonomy_id: "BM32" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "ECM22" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "ECM5" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "ECH22" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "ECH32" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "EP1" },
  { paper_id: "P-2024-Longhitano", taxonomy_id: "O1" },

  // --- Ma et al. 2024 ---
  { paper_id: "P-2024-Ma", taxonomy_id: "BM1" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BM71" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BM84" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Ma", taxonomy_id: "BC63" },
  { paper_id: "P-2024-Ma", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Ma", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Ma", taxonomy_id: "ECM224" },
  { paper_id: "P-2024-Ma", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Ma", taxonomy_id: "ECH13" },
  { paper_id: "P-2024-Ma", taxonomy_id: "EP1" },
  { paper_id: "P-2024-Ma", taxonomy_id: "O1" },

  // --- Peña et al. 2024 ---
  { paper_id: "P-2024-Pena", taxonomy_id: "BM32" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BM33" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BM75" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Pena", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Pena", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Pena", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Pena", taxonomy_id: "ECM22" },
  { paper_id: "P-2024-Pena", taxonomy_id: "ECM3" },
  { paper_id: "P-2024-Pena", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Pena", taxonomy_id: "ECH14" },
  { paper_id: "P-2024-Pena", taxonomy_id: "O5" },

  // --- Qian et al. 2024 ---
  { paper_id: "P-2024-Qian", taxonomy_id: "BM32" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BM83" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Qian", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Qian", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Qian", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Qian", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Qian", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Qian", taxonomy_id: "ECH13" },
  { paper_id: "P-2024-Qian", taxonomy_id: "O1" },

  // --- Rodriguez et al. 2024 ---
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "BM32" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "O5" },

  // --- Souza et al. 2024 ---
  { paper_id: "P-2024-Souza", taxonomy_id: "BM32" },
  { paper_id: "P-2024-Souza", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Souza", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Souza", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Souza", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Souza", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Souza", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Souza", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Souza", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Souza", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Souza", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Souza", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Souza", taxonomy_id: "O5" },
  { paper_id: "P-2024-Souza", taxonomy_id: "ECH13" },

  // --- Woo et al. 2024 ---
  { paper_id: "P-2024-Woo", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Woo", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Woo", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Woo", taxonomy_id: "BM9" },
  { paper_id: "P-2024-Woo", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Woo", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Woo", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Woo", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Woo", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Woo", taxonomy_id: "ECM23" },
  { paper_id: "P-2024-Woo", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Woo", taxonomy_id: "ECH22" },
  { paper_id: "P-2024-Woo", taxonomy_id: "ECH32" },
  { paper_id: "P-2024-Woo", taxonomy_id: "ECH43" },
  { paper_id: "P-2024-Woo", taxonomy_id: "O5" },
  { paper_id: "P-2024-Woo", taxonomy_id: "O6" },

  // --- Xia et al. 2024 ---
  { paper_id: "P-2024-Xia", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Xia", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Xia", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Xia", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Xia", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Xia", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Xia", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Xia", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Xia", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Xia", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Xia", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Xia", taxonomy_id: "EP1" },
  { paper_id: "P-2024-Xia", taxonomy_id: "O1" },

  // --- Xiao et al. 2024 ---
  { paper_id: "P-2024-Xiao", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BM84" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "ECH22" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "ECH45" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "O1" },

  // --- Xiong et al. 2024 ---
  { paper_id: "P-2024-Xiong", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "BM75" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "BM9" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "ECM22" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "ECH14" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "O4" },

  // --- Zhou1 et al. 2024 ---
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM75" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM84" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BM9" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "ECM22" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "EP1" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "O1" },

  // --- Zhou2 et al. 2024 ---
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BM31" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BM32" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BM72" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BM73" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BM81" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BM83" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BC12" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BC2" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "BC3" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "EC12" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "ECM11" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "ECM21" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "ECM4" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "ECH21" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "ECH31" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "ECH41" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "O1" },

  // --- Moradi et al. 2025 ---
  { paper_id: "P-2025-Moradi", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BM81" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BM84" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BM85" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BC4" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "BC7" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "O1" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "O2" },

  // --- Ouyang et al. 2025 ---
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BM32" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BM81" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BM84" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "ECH44" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "EP1" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "O1" },

  // --- Yang et al. 2025 ---
  { paper_id: "P-2025-Yang", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BM81" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BM84" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Yang", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Yang", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECM5" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECH21" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Yang", taxonomy_id: "ECH45" },
  { paper_id: "P-2025-Yang", taxonomy_id: "O1" },

  // --- Xie et al. 2025 ---
  { paper_id: "P-2025-Xie", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Xie", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Xie", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Xie", taxonomy_id: "BM81" },
  { paper_id: "P-2025-Xie", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Xie", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Xie", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Xie", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Xie", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Xie", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Xie", taxonomy_id: "ECM3" },
  { paper_id: "P-2025-Xie", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Xie", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Xie", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Xie", taxonomy_id: "EP1" },
  { paper_id: "P-2025-Xie", taxonomy_id: "O1" },

  // --- Xu et al. 2025 ---
  { paper_id: "P-2025-Xu", taxonomy_id: "BM1" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BM81" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BM84" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Xu", taxonomy_id: "BC74" },
  { paper_id: "P-2025-Xu", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECH13" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Xu", taxonomy_id: "ECH43" },
  { paper_id: "P-2025-Xu", taxonomy_id: "EP2" },
  { paper_id: "P-2025-Xu", taxonomy_id: "O1" },

  // --- Li et al. 2025 ---
  { paper_id: "P-2025-Li", taxonomy_id: "BM1" },
  { paper_id: "P-2025-Li", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Li", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Li", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Li", taxonomy_id: "BM84" },
  { paper_id: "P-2025-Li", taxonomy_id: "BM82" },
  { paper_id: "P-2025-Li", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Li", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Li", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Li", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Li", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Li", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Li", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Li", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Li", taxonomy_id: "ECH43" },
  { paper_id: "P-2025-Li", taxonomy_id: "EP2" },
  { paper_id: "P-2025-Li", taxonomy_id: "EP3" },
  { paper_id: "P-2025-Li", taxonomy_id: "O1" },
  { paper_id: "P-2025-Li", taxonomy_id: "O2" },

  // --- Meyer et al. 2025 ---
  { paper_id: "P-2025-Meyer", taxonomy_id: "BM1" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "BM32" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "BC11" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "EC11" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECH13" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECH21" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "ECH43" },
  { paper_id: "P-2025-Meyer", taxonomy_id: "O6" },

  // --- Zhao et al. 2025 ---
  { paper_id: "P-2025-Zhao", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "BM81" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "BM84" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECH44" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "ECH45" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "O1" },

  // --- Milinović et al. 2025 (Trilevel Memetic Algorithm) ---
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECH21" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "ECH51" },
  { paper_id: "P-2025-Milinovic1", taxonomy_id: "O5" },

  // --- Tran et al. 2025 ---
  { paper_id: "P-2025-Tran", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Tran", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Tran", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Tran", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Tran", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Tran", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Tran", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Tran", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Tran", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Tran", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Tran", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Tran", taxonomy_id: "ECH22" },
  { paper_id: "P-2025-Tran", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Tran", taxonomy_id: "O1" },
  { paper_id: "P-2025-Tran", taxonomy_id: "O6" },
  { paper_id: "P-2025-Tran", taxonomy_id: "O8" },

  // --- Hui et al. 2025 ---
  { paper_id: "P-2025-Hui", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Hui", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Hui", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Hui", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Hui", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Hui", taxonomy_id: "BC74" },
  { paper_id: "P-2025-Hui", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Hui", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Hui", taxonomy_id: "ECM22" },
  { paper_id: "P-2025-Hui", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Hui", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Hui", taxonomy_id: "ECH21" },
  { paper_id: "P-2025-Hui", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Hui", taxonomy_id: "O5" },

  // --- Gil-Gala et al. 2025 ---
  { paper_id: "P-2025-GilGala", taxonomy_id: "BM31" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "BM72" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "BM73" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "BC12" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "BC2" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "BC3" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "ECH21" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "O8" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "O4" },

  // --- Zhao et al. 2025 (traffic & real-time loads) ---
  { paper_id: "P-2025-Zhao2", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "BM9" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "ECM22" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "ECM14" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "ECH14" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "O4" },

  // --- Milinović & Đurasević 2025 (Automated design of routing policies) ---
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BM35" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "ECH31" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "O8" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "O6" },

  // --- Yildiz et al. 2025 ---
  { paper_id: "P-2025-Yildiz", taxonomy_id: "BM31" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "BM72" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "BM73" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "BC12" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "BC2" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "BC3" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "EC12" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "ECM11" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "ECM21" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "ECM4" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "ECH15" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "ECH21" },
  { paper_id: "P-2025-Yildiz", taxonomy_id: "O5" },
    // =======================
  // SOLUTION METHOD MAPPINGS – 2022
  // =======================

  { paper_id: "P-2022-Erdem", taxonomy_id: "SM2117" },
  { paper_id: "P-2022-Erdem", taxonomy_id: "SM31" },

  { paper_id: "P-2022-Jia", taxonomy_id: "SM2123" },

  { paper_id: "P-2022-Sadati", taxonomy_id: "SM2116" },
  { paper_id: "P-2022-Sadati", taxonomy_id: "SM2112" },

  { paper_id: "P-2021-Xiao", taxonomy_id: "SM1" },

  { paper_id: "P-2015-Goeke", taxonomy_id: "SM2117" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "SM31" },
  { paper_id: "P-2015-Goeke", taxonomy_id: "SM2111" },

  { paper_id: "P-2014-Schneider", taxonomy_id: "SM2116" },
  { paper_id: "P-2014-Schneider", taxonomy_id: "SM2112" },

  // =======================
  // 2023
  // =======================

  { paper_id: "P-2023-Agrali", taxonomy_id: "SM2117" },
  { paper_id: "P-2023-Agrali", taxonomy_id: "SM2114" },

  { paper_id: "P-2023-Amiri", taxonomy_id: "SM2121" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "SM2117" },
  { paper_id: "P-2023-Amiri", taxonomy_id: "SM2114" },

  { paper_id: "P-2023-Bezzi", taxonomy_id: "SM12" },
  { paper_id: "P-2023-Bezzi", taxonomy_id: "SM13" },

  { paper_id: "P-2023-Catay", taxonomy_id: "SM2116" },
  { paper_id: "P-2023-Catay", taxonomy_id: "SM32" },
  { paper_id: "P-2023-Catay", taxonomy_id: "SM1" },

  { paper_id: "P-2023-Dong", taxonomy_id: "SM2122" },
  { paper_id: "P-2023-Dong", taxonomy_id: "SM31" },
  { paper_id: "P-2023-Dong", taxonomy_id: "SM211" },

  { paper_id: "P-2023-Fan", taxonomy_id: "SM2123" },

  { paper_id: "P-2023-Comert", taxonomy_id: "SM2123" },
  { paper_id: "P-2023-Comert", taxonomy_id: "SM211" },
  { paper_id: "P-2023-Comert", taxonomy_id: "SM2124" },

  { paper_id: "P-2023-Ma", taxonomy_id: "SM2313" },
  { paper_id: "P-2023-Ma", taxonomy_id: "SM2117" },
  { paper_id: "P-2023-Ma", taxonomy_id: "SM31" },

  { paper_id: "P-2023-Ren", taxonomy_id: "SM2117" },
  { paper_id: "P-2023-Ren", taxonomy_id: "SM2211" },
  { paper_id: "P-2023-Ren", taxonomy_id: "SM14" },

  { paper_id: "P-2023-Wang1", taxonomy_id: "SM2117" },
  { paper_id: "P-2023-Wang1", taxonomy_id: "SM2116" },

  { paper_id: "P-2023-Wang2", taxonomy_id: "SM2117" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "SM31" },
  { paper_id: "P-2023-Wang2", taxonomy_id: "SM2112" },

  { paper_id: "P-2023-Wang3", taxonomy_id: "SM2121" },
  { paper_id: "P-2023-Wang3", taxonomy_id: "SM2112" },

  { paper_id: "P-2023-Xiao", taxonomy_id: "SM2122" },
  { paper_id: "P-2023-Xiao", taxonomy_id: "SM2112" },

  { paper_id: "P-2023-Yao", taxonomy_id: "SM14" },
  { paper_id: "P-2023-Yao", taxonomy_id: "SM1" },

  // =======================
  // 2024
  // =======================

  { paper_id: "P-2024-Akbari", taxonomy_id: "SM1" },
  { paper_id: "P-2024-Akbari", taxonomy_id: "SM14" },

  { paper_id: "P-2024-Duman", taxonomy_id: "SM12" },

  { paper_id: "P-2024-Fan", taxonomy_id: "SM2123" },
  { paper_id: "P-2024-Fan", taxonomy_id: "SM22" },

  { paper_id: "P-2024-Islim", taxonomy_id: "SM2116" },
  { paper_id: "P-2024-Islim", taxonomy_id: "SM1" },

  { paper_id: "P-2024-Longhitano", taxonomy_id: "SM2121" },

  { paper_id: "P-2024-Ma", taxonomy_id: "SM2117" },
  { paper_id: "P-2024-Ma", taxonomy_id: "SM31" },

  { paper_id: "P-2024-Pena", taxonomy_id: "SM2121" },
  { paper_id: "P-2024-Pena", taxonomy_id: "SM2312" },
  { paper_id: "P-2024-Pena", taxonomy_id: "SM211" },

  { paper_id: "P-2024-Qian", taxonomy_id: "SM2116" },
  { paper_id: "P-2024-Qian", taxonomy_id: "SM14" },

  { paper_id: "P-2024-Rodriguez", taxonomy_id: "SM221" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "SM2114" },
  { paper_id: "P-2024-Rodriguez", taxonomy_id: "SM31" },

  { paper_id: "P-2024-Souza", taxonomy_id: "SM2116" },
  { paper_id: "P-2024-Souza", taxonomy_id: "SM31" },

  { paper_id: "P-2024-Woo", taxonomy_id: "SM2117" },
  { paper_id: "P-2024-Woo", taxonomy_id: "SM31" },
  { paper_id: "P-2024-Woo", taxonomy_id: "SM2114" },

  { paper_id: "P-2024-Xia", taxonomy_id: "SM2117" },

  { paper_id: "P-2024-Xiao", taxonomy_id: "SM13" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "SM2117" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "SM31" },
  { paper_id: "P-2024-Xiao", taxonomy_id: "SM2114" },

  { paper_id: "P-2024-Xiong", taxonomy_id: "SM2117" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "SM31" },
  { paper_id: "P-2024-Xiong", taxonomy_id: "SM2114" },

  { paper_id: "P-2024-Zhou1", taxonomy_id: "SM2116" },
  { paper_id: "P-2024-Zhou1", taxonomy_id: "SM1" },

  { paper_id: "P-2024-Zhou2", taxonomy_id: "SM2117" },
  { paper_id: "P-2024-Zhou2", taxonomy_id: "SM31" },

  // =======================
  // 2025
  // =======================

  { paper_id: "P-2025-Moradi", taxonomy_id: "SM2116" },
  { paper_id: "P-2025-Moradi", taxonomy_id: "SM2114" },

  { paper_id: "P-2025-Ouyang", taxonomy_id: "SM12" },
  { paper_id: "P-2025-Ouyang", taxonomy_id: "SM2117" },

  { paper_id: "P-2025-Yang", taxonomy_id: "SM2117" },
  { paper_id: "P-2025-Yang", taxonomy_id: "SM31" },
  { paper_id: "P-2025-Yang", taxonomy_id: "SM13" },
  { paper_id: "P-2025-Yang", taxonomy_id: "SM2112" },

  { paper_id: "P-2025-Xie", taxonomy_id: "SM2121" },

  { paper_id: "P-2025-Xu", taxonomy_id: "SM2131" },
  { paper_id: "P-2025-Xu", taxonomy_id: "SM2116" },

  { paper_id: "P-2025-Li", taxonomy_id: "SM2121" },
  { paper_id: "P-2025-Li", taxonomy_id: "SM31" },

  { paper_id: "P-2025-Meyer", taxonomy_id: "SM12" },

  { paper_id: "P-2025-Zhao", taxonomy_id: "SM13" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "SM2117" },
  { paper_id: "P-2025-Zhao", taxonomy_id: "SM211" },

  { paper_id: "P-2025-Milinovic1", taxonomy_id: "SM2122" },

  { paper_id: "P-2025-Tran", taxonomy_id: "SM1" },

  { paper_id: "P-2025-Hui", taxonomy_id: "SM221" },

  { paper_id: "P-2025-GilGala", taxonomy_id: "SM2121" },
  { paper_id: "P-2025-GilGala", taxonomy_id: "SM222" },

  { paper_id: "P-2025-Zhao2", taxonomy_id: "SM2117" },
  { paper_id: "P-2025-Zhao2", taxonomy_id: "SM211" },

  { paper_id: "P-2025-Milinovic2", taxonomy_id: "SM2121" },
  { paper_id: "P-2025-Milinovic2", taxonomy_id: "SM222" },

  { paper_id: "P-2025-Yildiz", taxonomy_id: "SM2211" }
];

const REQUIREMENT_TAXONOMY = [
  { reqId: "VS-004", taxonomyId: "BC2" },
  { reqId: "VS-006", taxonomyId: "BM6" },

  { reqId: "LS-001", taxonomyId: "BM3" },
  { reqId: "LS-002", taxonomyId: "BM32" },
  { reqId: "LS-003", taxonomyId: "BM31" },
  { reqId: "LS-004", taxonomyId: "BM31" },
  { reqId: "LS-004", taxonomyId: "BM32" },
  { reqId: "LS-005", taxonomyId: "BM33" },
  { reqId: "LS-006", taxonomyId: "BM33" },
  { reqId: "LS-007", taxonomyId: "BC2" },
  { reqId: "LS-008", taxonomyId: "BM4" },

  { reqId: "OK-001", taxonomyId: "O1" },
  { reqId: "OK-001", taxonomyId: "O2" },
  { reqId: "OK-001", taxonomyId: "O3" },
  { reqId: "OK-001", taxonomyId: "O4" },
  { reqId: "OK-001", taxonomyId: "O5" },
  { reqId: "OK-001", taxonomyId: "O6" },
  { reqId: "OK-001", taxonomyId: "O7" },
  { reqId: "OK-001", taxonomyId: "O8" },

  { reqId: "OK-002", taxonomyId: "O5" },
  { reqId: "OK-003", taxonomyId: "O1" },
  { reqId: "OK-004", taxonomyId: "O3" },

  { reqId: "P-002", taxonomyId: "BM73" },
  { reqId: "P-002", taxonomyId: "BC3" },
  { reqId: "P-003", taxonomyId: "BC2" },
  { reqId: "P-005", taxonomyId: "BC63" },
  { reqId: "P-006", taxonomyId: "BC4" },
  { reqId: "P-007", taxonomyId: "BM85" },
  { reqId: "P-008", taxonomyId: "BM74" },
  { reqId: "P-009", taxonomyId: "BM31" },
  { reqId: "P-009", taxonomyId: "BM32" },
  { reqId: "P-010", taxonomyId: "ECM3" },

  { reqId: "P-011", taxonomyId: "BC61" },
  { reqId: "P-012", taxonomyId: "BC61" },
  { reqId: "P-013", taxonomyId: "BC62" },
  { reqId: "P-014", taxonomyId: "BM74" },
  { reqId: "P-014", taxonomyId: "BC63" },
  
  { "reqId": "N-002", "taxonomyId": "BC2" },
    { "reqId": "N-006", "taxonomyId": "BC63" },
    { "reqId": "N-007", "taxonomyId": "BC61" },

    { "reqId": "ST-002", "taxonomyId": "BC2" },

    { "reqId": "T-001", "taxonomyId": "BM71" },
    { "reqId": "T-002", "taxonomyId": "BM72" },
    { "reqId": "T-002", "taxonomyId": "BM2" },
    { "reqId": "T-003", "taxonomyId": "BM72" },
    { "reqId": "T-003", "taxonomyId": "BM2" },
    { "reqId": "T-005", "taxonomyId": "BM73" },
    { "reqId": "T-006", "taxonomyId": "BC63" },
    { "reqId": "T-007", "taxonomyId": "BC5" },
    { "reqId": "T-008", "taxonomyId": "BM75" },

    { "reqId": "T-011", "taxonomyId": "BC72" },
    { "reqId": "T-012", "taxonomyId": "BC63" },
    { "reqId": "T-013", "taxonomyId": "BC73" },
    { "reqId": "T-014", "taxonomyId": "BC73" },
    { "reqId": "T-014", "taxonomyId": "BM4" },

    { "reqId": "T-019", "taxonomyId": "BM81" },
    { "reqId": "T-020", "taxonomyId": "BM82" },
    { "reqId": "T-021", "taxonomyId": "BM83" },
    { "reqId": "T-022", "taxonomyId": "BM83" },
    { "reqId": "T-023", "taxonomyId": "BM84" },

    { "reqId": "T-024", "taxonomyId": "ECM4" },
    { "reqId": "T-025", "taxonomyId": "ECM21" },
    { "reqId": "T-028", "taxonomyId": "ECH1" },
    { "reqId": "T-028", "taxonomyId": "EC22" },
    { "reqId": "T-029", "taxonomyId": "EC12" },
    { "reqId": "T-029", "taxonomyId": "ECM11" },
    { "reqId": "T-030", "taxonomyId": "ECH15" },
    { "reqId": "T-031", "taxonomyId": "ECH22" },
    { "reqId": "T-033", "taxonomyId": "ECM21" },
    { "reqId": "T-034", "taxonomyId": "ECH31" },
    { "reqId": "T-035", "taxonomyId": "ECM5" },
    { "reqId": "T-036", "taxonomyId": "ECM5" },
    { "reqId": "T-037", "taxonomyId": "ECM23" },
    { "reqId": "T-039", "taxonomyId": "ECM222" },

    { "reqId": "U-002", "taxonomyId": "ECH41" },
  { "reqId": "U-002", "taxonomyId": "EC21" },

  { "reqId": "U-003", "taxonomyId": "EC22" },
  { "reqId": "U-004", "taxonomyId": "EC22" },

  { "reqId": "U-005", "taxonomyId": "ECH43" },

  { "reqId": "U-006", "taxonomyId": "BC2" },

  { "reqId": "U-009", "taxonomyId": "EP2" },

  { "reqId": "U-010", "taxonomyId": "EP3" },
  { "reqId": "U-011", "taxonomyId": "EP3" },
  { "reqId": "U-012", "taxonomyId": "EP3" },

  { "reqId": "U-013", "taxonomyId": "O1" },
  { "reqId": "U-014", "taxonomyId": "O1" },
  { "reqId": "U-015", "taxonomyId": "O6" },
  {"reqId": "R-002", "taxonomyId": "BM7"},
    {"reqId": "R-005", "taxonomyId": "BM76"},
    {"reqId": "R-006", "taxonomyId": "BM3"},
    {"reqId": "R-007", "taxonomyId": "EC1"},
    {"reqId": "R-007", "taxonomyId": "ECM4"},
    {"reqId": "R-022", "taxonomyId": "ECM3"},
    {"reqId": "BN-001", "taxonomyId": "BC4"},
    {"reqId": "BN-002", "taxonomyId": "BM85"},
    {"reqId": "BN-003", "taxonomyId": "BC2"},
    {"reqId": "BN-004", "taxonomyId": "BC3"},
    {"reqId": "BN-005", "taxonomyId": "BC2"},
    {"reqId": "BN-006", "taxonomyId": "BC63"},
    {"reqId": "BN-007", "taxonomyId": "BC5"},
    {"reqId": "BN-008", "taxonomyId": "BC3"},
    {"reqId": "BN-010", "taxonomyId": "EC11"},
    {"reqId": "BN-011", "taxonomyId": "O1"},
    {"reqId": "BN-012", "taxonomyId": "O5"},
    {"reqId": "BN-013", "taxonomyId": "O2"},
    {"reqId": "BN-016", "taxonomyId": "EC12"},
    {"reqId": "BN-016", "taxonomyId": "ECM11"},
    {"reqId": "BN-017", "taxonomyId": "ECH15"},
    {"reqId": "BN-018", "taxonomyId": "EP2"},
    {"reqId": "BN-018", "taxonomyId": "O1"},
    {"reqId": "BN-019", "taxonomyId": "ECM2"},
    {"reqId": "BN-019", "taxonomyId": "ECM3"},
    {"reqId": "BN-021", "taxonomyId": "ECM223"},
    {"reqId": "BN-022", "taxonomyId": "BM6"},
    {"reqId": "BN-023", "taxonomyId": "ECH22"},
    {"reqId": "VK-001", "taxonomyId": "BC"},
    {"reqId": "VK-001", "taxonomyId": "EC"},
    {"reqId": "VK-002", "taxonomyId": "O1"}
];