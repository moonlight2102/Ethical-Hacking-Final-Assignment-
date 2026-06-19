export type UserRole = "student" | "teacher" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  avatarUrl?: string;
  schoolName?: string;
  joinedAt: string;
  isPremium?: boolean;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  description: string;
  category: string;
  level: string; // Dynamic e.g. Form 1, Form 2, Form 3, SPM (Malaysian Secondary format)
  duration: string;
  lessonsCount: number;
  rating: number;
  studentsCount: number;
  price: number; // in MYR
  thumbnail: string;
  materials?: string[]; // list of titles of learning materials
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: string;
  progress: number; // 0 to 100
}

export interface Review {
  id: string;
  courseId: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
  referenceId: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  user: string;
  ip: string;
  severity: "info" | "warning" | "danger";
}
