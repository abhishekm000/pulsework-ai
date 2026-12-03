// In-memory employee store for Task 8 Employee Management API
const employees = [
  {
    id: 1,
    name: "Alex Morgan",
    email: "alex.morgan@pulsework.ai",
    role: "Frontend Engineer",
  },
  {
    id: 2,
    name: "Sarah Wilson",
    email: "sarah.wilson@pulsework.ai",
    role: "QA Security Lead",
  },
  {
    id: 3,
    name: "John David",
    email: "john.david@pulsework.ai",
    role: "Backend Architect",
  },
];

let nextEmployeeId = 4;

const parseEmployeeId = (rawId) => {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

// GET all employees
const getEmployees = (_req, res) => {
  res.json(employees);
};

// GET employee by ID
const getEmployeeById = (req, res) => {
  const id = parseEmployeeId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid employee ID" });
  }

  const employee = employees.find((item) => item.id === id);
  if (!employee) {
    return res.status(404).json({ message: "Employee not found" });
  }

  return res.json(employee);
};

// POST create a new employee
const createEmployee = (req, res) => {
  const { name, email, role } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: "Name and email are required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const duplicate = employees.some(
    (item) => item.email.toLowerCase() === normalizedEmail
  );
  if (duplicate) {
    return res
      .status(409)
      .json({ message: "An employee with this email already exists" });
  }

  const newEmployee = {
    id: nextEmployeeId++,
    name: String(name).trim(),
    email: normalizedEmail,
    role: role ? String(role).trim() : "Member",
  };

  employees.push(newEmployee);
  return res.status(201).json(newEmployee);
};

// PUT update an employee
const updateEmployee = (req, res) => {
  const id = parseEmployeeId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid employee ID" });
  }

  const index = employees.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ message: "Employee not found" });
  }

  const { name, email, role } = req.body;
  if (!name || !email) {
    return res.status(400).json({ message: "Name and email are required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const duplicate = employees.some(
    (item) => item.id !== id && item.email.toLowerCase() === normalizedEmail
  );
  if (duplicate) {
    return res
      .status(409)
      .json({ message: "An employee with this email already exists" });
  }

  employees[index] = {
    ...employees[index],
    name: String(name).trim(),
    email: normalizedEmail,
    role: role ? String(role).trim() : employees[index].role,
  };

  return res.json(employees[index]);
};

// DELETE remove an employee
const deleteEmployee = (req, res) => {
  const id = parseEmployeeId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid employee ID" });
  }

  const index = employees.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ message: "Employee not found" });
  }

  const [deleted] = employees.splice(index, 1);
  return res.json(deleted);
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
