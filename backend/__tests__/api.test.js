const request = require("supertest");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_jwt_secret_for_jest_supertest";
process.env.NODE_ENV = "test";

// Prevent live MongoDB Atlas connection during isolated API tests
jest.mock("../config/dbConfig", () => jest.fn());
jest.mock("../middleware/requireDb", () => (_req, _res, next) => next());

const app = require("../server");
const User = require("../models/User");
const LoginHistory = require("../models/LoginHistory");
const { generateAccessToken } = require("../utils/generateToken");

describe("Pulsework Backend API (Jest + Supertest)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Health & Fallback Routes", () => {
    it("GET / returns 200 and service status", async () => {
      const res = await request(app).get("/");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "ok",
        service: "pulseworks-backend",
      });
    });

    it("GET /api/health returns 200 and database status", async () => {
      const res = await request(app).get("/api/health");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "ok",
        database: "pulseworksDB",
      });
    });

    it("returns 404 JSON for unknown routes", async () => {
      const res = await request(app).get("/api/does-not-exist");
      expect(res.status).toBe(404);
      expect(res.body.message).toContain("Route not found");
    });
  });

  describe("CORS Policy", () => {
    it("allows requests from http://localhost:5173", async () => {
      const res = await request(app)
        .get("/api/health")
        .set("Origin", "http://localhost:5173");

      expect(res.status).toBe(200);
      expect(res.headers["access-control-allow-origin"]).toBe(
        "http://localhost:5173"
      );
    });

    it("blocks requests from an untrusted origin with 403", async () => {
      const res = await request(app)
        .get("/api/health")
        .set("Origin", "https://evil-site.example.com");

      expect(res.status).toBe(403);
    });
  });

  describe("Auth Endpoints (/api/auth)", () => {
    it("POST /api/auth/register returns 400 for invalid input", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "A",
        email: "not-an-email",
        password: "123",
      });

      expect(res.status).toBe(400);
    });

    it("POST /api/auth/login returns 400 for missing/invalid fields", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "bad-email",
        password: "",
      });

      expect(res.status).toBe(400);
    });

    it("POST /api/auth/login returns 401 when user does not exist", async () => {
      jest.spyOn(User, "findOne").mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      jest.spyOn(LoginHistory, "create").mockResolvedValue({});

      const res = await request(app).post("/api/auth/login").send({
        email: "nobody@example.com",
        password: "Password1!",
      });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe("Invalid email or password");
    });

    it("GET /api/auth/me returns 401 without an auth token", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).toBe(401);
    });
  });

  describe("Protected & RBAC Routes", () => {
    it("GET /api/tasks returns 401 when unauthenticated", async () => {
      const res = await request(app).get("/api/tasks");
      expect(res.status).toBe(401);
    });

    it("GET /api/projects returns 401 when unauthenticated", async () => {
      const res = await request(app).get("/api/projects");
      expect(res.status).toBe(401);
    });

    it("GET /api/admin/users returns 403 for a standard user role", async () => {
      const mockUser = {
        _id: "507f1f77bcf86cd799439022",
        name: "Regular User",
        email: "user@example.com",
        role: "user",
        isActive: true,
      };

      jest.spyOn(User, "findById").mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const token = generateAccessToken(mockUser._id, "user", "test-session");

      const res = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });

  describe("In-Memory Employees Route (/api/employees)", () => {
    it("GET /api/employees returns 200 with employee list", async () => {
      const res = await request(app).get("/api/employees");
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(3);
    });

    it("POST /api/employees creates and DELETE /api/employees/:id removes an employee", async () => {
      const createRes = await request(app).post("/api/employees").send({
        name: "Test Engineer",
        email: "test.engineer@pulsework.ai",
        role: "QA",
      });

      expect(createRes.status).toBe(201);
      expect(createRes.body.email).toBe("test.engineer@pulsework.ai");

      const createdId = createRes.body.id;

      const getRes = await request(app).get(`/api/employees/${createdId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.name).toBe("Test Engineer");

      const delRes = await request(app).delete(`/api/employees/${createdId}`);
      expect(delRes.status).toBe(200);
    });

    it("GET /api/employees/99999 returns 404 for missing employee", async () => {
      const res = await request(app).get("/api/employees/99999");
      expect(res.status).toBe(404);
    });
  });
});
