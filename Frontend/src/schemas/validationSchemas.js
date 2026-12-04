import { z } from "zod";

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Task title must be at least 2 characters.")
    .max(150, "Task title cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Add a short task description.")
    .max(2000, "Description cannot exceed 2000 characters."),
  assignedTo: z
    .string()
    .trim()
    .min(1, "Enter the assigned employee or user.")
    .max(100, "Assignee name cannot exceed 100 characters."),
  priority: z.enum(["Low", "Medium", "High"]),
  dueDate: z.string().min(1, "Choose a due date."),
  status: z.enum(["Pending", "In Progress", "Completed"]),
});

export const employeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Employee name must be at least 2 characters.")
    .max(100, "Employee name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Employee email is required.")
    .email("Enter a valid email address."),
  role: z.string().trim().max(60, "Role cannot exceed 60 characters.").optional(),
});

export const createUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(100, "Full name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["Admin", "Manager", "Member", "Employee"]),
});

export const updateUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Full name must be at least 3 characters.")
    .max(100, "Full name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z
    .string()
    .refine(
      (val) => !val || val.length >= 8,
      "Password must be at least 8 characters."
    )
    .optional(),
  role: z.enum(["Admin", "Manager", "Member", "Employee"]),
});

const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;

export const fileUploadSchema = z.object({
  file: z
    .custom(
      (val) => typeof FileList !== "undefined" && val instanceof FileList && val.length > 0,
      "Please select a file."
    )
    .refine(
      (files) => files[0]?.size <= MAX_FILE_SIZE_BYTES,
      "File size must not exceed 2 MB."
    )
    .refine(
      (files) => ALLOWED_FILE_TYPES.includes(files[0]?.type),
      "Only JPG, JPEG, PNG and PDF files are allowed."
    ),
});
