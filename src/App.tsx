import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  Search, 
  User, 
  Shield, 
  Award, 
  CreditCard, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  FileText, 
  Send, 
  Settings, 
  Info, 
  LogOut,
  RefreshCw,
  Clock,
  Sparkles,
  ExternalLink,
  Lock,
  ChevronRight,
  BookMarked
} from "lucide-react";
import { User as UserType, Course, Review, Enrollment, PaymentRecord, AuditLog } from "./types";

export default function App() {
  // Current session states
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  // Authentication panel state matching logins
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Registration state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState<"student" | "teacher" | "admin">("student");
  const [regSchool, setRegSchool] = useState("");

  // Error/Success state managers
  const [authError, setAuthError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Courses state
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sqlWitnessQuery, setSqlWitnessQuery] = useState("");
  const [isSqlBypassed, setIsSqlBypassed] = useState(false);

  // Selected Course details view
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [activeCourseReviews, setActiveCourseReviews] = useState<Review[]>([]);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewRating, setReviewRating] = useState(5);

  // Teacher dashboard input state
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseDesc, setNewCourseDesc] = useState("");
  const [newCoursePrice, setNewCoursePrice] = useState("49");
  const [newCourseLevel, setNewCourseLevel] = useState("Form 5");
  const [newCourseCat, setNewCourseCat] = useState("Mathematics");
  const [newCourseDuration, setNewCourseDuration] = useState("10 Hours");
  const [uploadFilename, setUploadFilename] = useState("");

  // Checkout modal/page states
  const [checkoutCourse, setCheckoutCourse] = useState<Course | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"fpx" | "card">("fpx");
  const [fpxBank, setFpxBank] = useState("Maybank2u");
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCVV, setCardCVV] = useState("");

  // Admin Dashboard States
  const [adminStats, setAdminStats] = useState<any>(null);
  const [adminUsers, setAdminUsers] = useState<UserType[]>([]);
  const [adminLogs, setAdminLogs] = useState<AuditLog[]>([]);

  // Lab Sandbox Inspector States
  const [idorSearchId, setIdorSearchId] = useState("1");
  const [idorFetchedUser, setIdorFetchedUser] = useState<any>(null);
  const [idorFetchedPayments, setIdorFetchedPayments] = useState<any[]>([]);
  const [idorFetchedEnrollments, setIdorFetchedEnrollments] = useState<any[]>([]);
  const [idorMsg, setIdorMsg] = useState("");
  const [leakedDebugData, setLeakedDebugData] = useState<any>(null);

  // Fetch courses list
  const fetchCourses = async (searchStr = "") => {
    try {
      const response = await fetch(`/api/courses?search=${encodeURIComponent(searchStr)}`);
      const data = await response.json();
      if (data.courses) {
        setCourses(data.courses);
      }
      if (data.isSqlInjectionWitness) {
        setIsSqlBypassed(true);
        setSqlWitnessQuery(data.simulatedQuery || "");
      } else {
        setIsSqlBypassed(false);
      }
    } catch (err) {
      console.error("Error fetching courses catalog", err);
    }
  };

  // On load, fetch course lists
  useEffect(() => {
    fetchCourses();
  }, []);

  // Poll Admin Statistics if role is Admin
  const fetchAdminStats = async () => {
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) {
        headers["Authorization"] = `Bearer ${sessionToken}`;
      }
      const res = await fetch("/api/admin/status", { headers });
      if (res.ok) {
        const data = await res.json();
        setAdminStats(data.metrics);
        setAdminUsers(data.users);
        setAdminLogs(data.logs);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (currentUser?.role === "admin") {
      fetchAdminStats();
    }
  }, [currentUser]);

  // Auth Submit Actions
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSuccessMsg("");
    setIsSqlBypassed(false);
    setSqlWitnessQuery("");

    try {
      const cleanEmail = loginEmail.trim();
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password: loginPassword })
      });
      const data = await res.json();
      
      if (data.success) {
        setCurrentUser(data.user);
        setSessionToken(data.token);
        setSuccessMsg(`Welcome back, ${data.user.name}! Connected with ${data.user.role.toUpperCase()} privileges.`);
        
        // Match specific SQL Injection Alert indicators
        if (data.sqlInjectionWitness) {
          setIsSqlBypassed(true);
          setSqlWitnessQuery(data.simulatedQuery);
        }
        
        // Also fetch profile information using IDOR query for initial lookup sync
        handleIdorFetch(data.user.id);
      } else {
        setAuthError(data.message || "Login authentication failed!");
      }
    } catch (err) {
      setAuthError("Network server authentication offline.");
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSuccessMsg("");

    try {
      const cleanEmail = regEmail.trim();
      const reqPayload = {
        name: regName.trim(),
        email: cleanEmail,
        password: regPassword,
        role: regRole,
        schoolName: regSchool.trim()
      };
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reqPayload)
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg("Registration successful! You may log in now with your student or faculty record.");
        setAuthMode("login");
        setLoginEmail(regEmail);
        setLoginPassword(regPassword);
      } else {
        setAuthError(data.message || "Failed to submit student registry credentials.");
      }
    } catch (err) {
      setAuthError("Could not transmit student record parameters.");
    }
  };

  // Reset database state command
  const resetDatabaseState = async () => {
    if (window.confirm("Restore MyEduConnect platform baseline data? All custom input reviews and accounts will be reset.")) {
      try {
        const headers: Record<string, string> = {};
        if (sessionToken) {
          headers["Authorization"] = `Bearer ${sessionToken}`;
        }
        const res = await fetch("/api/admin/reset", { method: "POST", headers });
        const data = await res.json();
        alert(data.message);
        // Clean session
        setCurrentUser(null);
        setSessionToken(null);
        fetchCourses();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Direct mock environment lookup to check vulnerable configuration
  const fetchLeakedDebugData = async () => {
    try {
      const res = await fetch("/api/debug-env-leaked-endpoint-secret-configs");
      const data = await res.json();
      setLeakedDebugData(data);
    } catch (err) {
      console.error(err);
    }
  };

  // SQL vulnerability search activator
  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      fetchCourses(searchTerm);
    }
  };

  // IDOR Vulnerable Lookup
  const handleIdorFetch = async (targetId: string) => {
    try {
      setIdorMsg("");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (sessionToken) {
        headers["Authorization"] = `Bearer ${sessionToken}`;
      }
      const res = await fetch(`/api/user/${targetId}`, { headers });
      const data = await res.json();
      if (res.ok) {
        setIdorFetchedUser(data.user);
        setIdorFetchedPayments(data.payments || []);
        setIdorFetchedEnrollments(data.enrollments || []);
        setIdorMsg(data.idorVulnerabilityNotice || "Fetched!");
      } else {
        setIdorFetchedUser(null);
        setIdorFetchedPayments([]);
        setIdorFetchedEnrollments([]);
        setIdorMsg(data.message || "Target User ID mapping not found.");
      }
    } catch (err) {
      setIdorMsg("IDOR data mapping error occurred.");
    }
  };

  // IDOR Profile update
  const handleIdorProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idorFetchedUser) return;
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (sessionToken) {
        headers["Authorization"] = `Bearer ${sessionToken}`;
      }
      const res = await fetch(`/api/user/${idorFetchedUser.id}/update`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: idorFetchedUser.name,
          schoolName: idorFetchedUser.schoolName,
          isPremium: idorFetchedUser.isPremium
        })
      });
      const data = await res.json();
      if (res.ok) {
        // Update current user if it is the same ID
        if (currentUser && currentUser.id === idorFetchedUser.id) {
          setCurrentUser(data.user);
        }
        alert("Profile update completed! (Vulnerable Raw HTML values allowed and updated strictly on target numeric ID)");
        // Refresh local IDOR list
        handleIdorFetch(idorFetchedUser.id);
      } else {
        alert(data.message || "Failed to update profile (Session / IDOR check failed).");
      }
    } catch (err) {
      alert("Error updating database record.");
    }
  };

  // Open course details & fetch current reviews
  const handleViewCourseDetails = async (course: Course) => {
    setSelectedCourse(course);
    setReviewComment("");
    try {
      const res = await fetch(`/api/courses/${course.id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveCourseReviews(data.reviews || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Enroll in Class Flow
  const handleEnrollClass = async (course: Course) => {
    if (!currentUser) {
      alert("Sila log masuk (Please login) before enrolling in Malaysian Secondary syllabi classes.");
      return;
    }

    if (course.price > 0 && !currentUser.isPremium) {
      // Directs to subscribing checkout flow modal
      setCheckoutCourse(course);
      return;
    }

    // Free enrollment or premium user joins
    try {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: currentUser.id, courseId: course.id })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Tahniah! You have successfully enrolled in: ${course.title}. View materials under your updated profile.`);
        // Sync local IDOR mapping to display enrolled courses
        handleIdorFetch(currentUser.id);
        fetchCourses();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Checkout submission
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !checkoutCourse) return;

    try {
      const res = await fetch("/api/payment/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          cardName: cardHolder,
          cardNumber,
          fpxBank,
          paymentMethod,
          amount: checkoutCourse.price
        })
      });
      const data = await res.json();
      if (data.success) {
        // Grant premium to user
        const updatedUser = { ...currentUser, isPremium: true };
        setCurrentUser(updatedUser);
        
        alert(`${data.message}\n\nTransaction ID: ${data.referenceId}`);
        setCheckoutCourse(null);
        
        // Sync database stats and enroll in course
        await handleEnrollClass(checkoutCourse);
      }
    } catch (err) {
      alert("Mock Checkout API request failed.");
    }
  };

  // Submission of XSS Review
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;

    try {
      const res = await fetch(`/api/courses/${selectedCourse.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: currentUser ? currentUser.name : "Mohd Haziq (Guest Student)",
          rating: reviewRating,
          comment: reviewComment // Raw unsanitized XSS input payload
        })
      });
      if (res.ok) {
        setReviewComment("");
        // Reload details
        handleViewCourseDetails(selectedCourse);
        if (currentUser) {
          handleIdorFetch(currentUser.id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add course syllabus as teacher
  const handleCreateCourseByTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle || !newCourseDesc) {
      alert("Course title and descriptions cannot be empty.");
      return;
    }
    try {
      const res = await fetch("/api/courses/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newCourseTitle,
          instructor: currentUser ? currentUser.name : "Cikgu Rosnah",
          description: newCourseDesc,
          category: newCourseCat,
          level: newCourseLevel,
          duration: newCourseDuration,
          price: Number(newCoursePrice) || 0,
          thumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80"
        })
      });
      if (res.ok) {
        alert("New KSSM Class Course Syllabus published successfully!");
        setNewCourseTitle("");
        setNewCourseDesc("");
        fetchCourses();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Syllabus resource material upload simulator
  const handleTeacherUploadSim = async (courseId: string) => {
    if (!uploadFilename) {
      alert("Please enter a mock document resource filename.");
      return;
    }
    try {
      const res = await fetch(`/api/courses/${courseId}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: uploadFilename })
      });
      if (res.ok) {
        alert("Resource file uploaded to digital school library path metadata!");
        setUploadFilename("");
        fetchCourses();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Log out function
  const handleLogout = () => {
    setCurrentUser(null);
    setSessionToken(null);
    setIdorFetchedUser(null);
    setIdorFetchedPayments([]);
    setIdorFetchedEnrollments([]);
    setSuccessMsg("Logged out safely from Malaysian EduConnect platform.");
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Dynamic Malaysia KSSM Header alert */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-xs px-4 py-2.5 border-b border-indigo-950 text-center flex flex-col md:flex-row items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-2 mx-auto md:mx-0">
          <span className="bg-blue-500 text-white font-bold px-2 py-0.5 rounded text-[10px]">MY KSSM</span>
          <span>Malaysian MOE Curriculum Integrated Platform • SMK Digital Framework Portal</span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-50 shadow-lg backdrop-blur bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <BookBookmarkLogo />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white hover:text-blue-400 transition-colors cursor-pointer">
                MyEduConnect
              </h1>
              <p className="text-[10px] tracking-wide text-slate-400 uppercase font-semibold">SMK K KSSM Online Hub</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-1 text-xs text-slate-400 bg-slate-900 py-1.5 px-3 rounded-full border border-slate-800">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              <span>MoE Secondary Support • Malaysian Curriculum Standard</span>
            </div>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5 justify-end">
                    {currentUser.isPremium && (
                      <span className="bg-gradient-to-r from-amber-500 to-yellow-600 text-[9px] font-sans text-slate-950 font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" />
                        PREMIUM
                      </span>
                    )}
                    <span>{currentUser.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex justify-end gap-1 uppercase">
                    <span className="px-1 bg-slate-900 border border-slate-800 rounded font-bold text-blue-400">{currentUser.role}</span>
                    <span>{currentUser.schoolName || "SMK Students"}</span>
                  </div>
                </div>
                
                <button 
                  onClick={handleLogout}
                  className="bg-slate-800 hover:bg-red-950 p-2 rounded-lg text-slate-400 hover:text-red-400 transition-all cursor-pointer"
                  title="Sign Out (Log Keluar)"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button 
                  onClick={() => { setAuthMode("login"); setAuthError(""); setSuccessMsg(""); }}
                  className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2 px-4 rounded transition cursor-pointer"
                >
                  Student / Teacher Log Masuk
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {/* Registration/Login Overlay Banner if needed */}
        {authError && (
          <div className="bg-red-950/60 border border-red-500/30 p-4 rounded-xl text-red-200 text-xs flex items-start gap-2 animate-fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <div>
              <p className="font-bold">Sistem Ralat (System error feedback):</p>
              <p>{authError}</p>
            </div>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-950/60 border border-emerald-500/30 p-4 rounded-xl text-emerald-200 text-xs flex items-start gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <div>
              <p className="font-bold">Mesej Berjaya (Success outcome):</p>
              <p>{successMsg}</p>
            </div>
          </div>
        )}

        {/* 1. AUTHENTICATION SCREENS (Shown when no user is logged in) */}
        {!currentUser && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-slate-950 p-6 rounded-2xl border border-slate-800">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <span className="bg-blue-900/50 text-blue-400 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest border border-blue-800/40">
                  SMK Digital EdTech Platform Prototype
                </span>
                <h2 className="text-3xl font-extrabold tracking-tight text-white lg:text-4xl text-left">
                  Elevate Your Malaysian Secondary School Learning Outcomes
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed text-left">
                  MyEduConnect provides state-of-the-art interactive class resources mapped strictly according to the Standard Curriculum for Secondary Schools (KSSM). Connect with elite Malaysian teachers, complete coursework modules, and monitor your SPM preparation progress seamlessly.
                </p>
              </div>

              {/* Unique Features Bento list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-850">
                  <div className="text-blue-500 mb-1.5"><Award className="w-5 h-5" /></div>
                  <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-0.5">Verified SPM Instructors</h4>
                  <p className="text-[11px] text-slate-400">Class materials curated by experienced government school educators specializing in Sejarah, English, and Bio.</p>
                </div>
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-850">
                  <div className="text-amber-500 mb-1.5"><Sparkles className="w-5 h-5" /></div>
                  <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-0.5">Flexible FPX Payments</h4>
                  <p className="text-[11px] text-slate-400">Secure FPX student billing mockup support to access premium Form 4-5 core syllabus materials.</p>
                </div>
              </div>

              {/* Quick Login Helper Badges for Lab Audits */}
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-805 space-y-2">
                <div className="text-amber-400 font-bold uppercase tracking-wider text-[11px]">Prototype Credentials Lab Check:</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[10px]">
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <strong className="text-blue-400 block uppercase">Student Role</strong>
                    <span>Email: <code className="text-amber-300">danial@gmail.com</code></span>
                    <span className="block text-slate-500 font-mono">Password: student123</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <strong className="text-blue-400 block uppercase">Teacher Role</strong>
                    <span>Email: <code className="text-amber-300 font-bold">cikgu.normah@myedu.edu.my</code></span>
                    <span className="block text-slate-500 font-mono">Password: teacher321</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <strong className="text-blue-400 block uppercase">Administrator</strong>
                    <span>Email: <code className="text-amber-300">admin@myeduconnect.com.my</code></span>
                    <span className="block text-slate-500 font-mono">Password: adminisbest</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Authentication Form Box */}
            <div className="lg:col-span-5 bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl space-y-6">
              <div className="flex border-b border-slate-850">
                <button
                  onClick={() => { setAuthMode("login"); setAuthError(""); setSuccessMsg(""); }}
                  className={`flex-1 pb-3 text-center text-xs font-bold uppercase tracking-widest ${
                    authMode === "login" 
                      ? "text-blue-500 border-b-2 border-blue-500 font-bold" 
                      : "text-slate-400 hover:text-slate-300 font-normal"
                  }`}
                >
                  Log Masuk (Login)
                </button>
                <button
                  onClick={() => { setAuthMode("register"); setAuthError(""); setSuccessMsg(""); }}
                  className={`flex-1 pb-3 text-center text-xs font-bold uppercase tracking-widest ${
                    authMode === "register" 
                      ? "text-blue-500 border-b-2 border-blue-500 font-bold" 
                      : "text-slate-400 hover:text-slate-300 font-normal"
                  }`}
                >
                  Daftar Penuh (Register)
                </button>
              </div>

              {authMode === "login" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                      School Email Address
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. danial@gmail.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                        Security Phrase/Password
                      </label>
                      <span className="text-[10px] text-slate-500 underline uppercase hover:text-slate-400 cursor-help">Weak Store Demo</span>
                    </div>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded text-xs uppercase tracking-widest transition-all mt-6 cursor-pointer"
                  >
                    Authenticate Account Session
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                      Full Legal Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mohd Danial bin Azhar"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. student@gmail.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                      Plaintext / Weak Password
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Plain password directly saved to database"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                      Sekolah Name (School Name)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. SMK Victoria, SMK TTDI"
                      value={regSchool}
                      onChange={(e) => setRegSchool(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                      System Role Access Privilege
                    </label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-750 rounded px-3 py-2 text-slate-100 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="student">Student (Pelajar) - Browse and Enroll</option>
                      <option value="teacher">Teacher (Guru) - Publish and Edit syllabus</option>
                      <option value="admin">Admin - MoE System Operations Status & DB reset</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded text-xs uppercase tracking-widest transition-all mt-6 cursor-pointer"
                  >
                    Commit User Account
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* 2. MAIN HUB INTERFACE FOR AUTHENTICATED USERS */}
        {currentUser && (
          <div className="space-y-8">
            
            {/* Quick action bar */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex flex-wrap gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="p-1 px-3.5 text-xs bg-blue-950 border border-blue-900 rounded-full text-blue-300 font-mono capitalize">
                  Current Role: {currentUser.role}
                </span>
                <span className="text-slate-400 text-xs hidden md:inline">
                  Welcome to school portal dashboard hub. Browse below:
                </span>
              </div>
              <div className="flex gap-2">
                <a 
                  href="#courses-section" 
                  className="bg-slate-800 hover:bg-slate-750 text-slate-100 border border-slate-700 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Syllabus Catalog Dashboard
                </a>
                
                {currentUser.role === "teacher" && (
                  <a 
                    href="#teacher-section" 
                    className="bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Teacher Portal Panel
                  </a>
                )}

                {currentUser.role === "admin" && (
                  <a 
                    href="#admin-section" 
                    className="bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Admin Operational Control
                  </a>
                )}
                
                <a 
                  href="#profile-section" 
                  className="bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Personal Student Profile
                </a>
              </div>
            </div>

            {/* A. Dynamic Level Course Section with SQL Injection Mock Search */}
            <section id="courses-section" className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="text-left">
                  <h3 className="text-2xl font-bold tracking-tight text-white">Malaysian KSSM Course Syllabus Portfolio</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Filter subjects based on Form, subject description tags and search terms.</p>
                </div>

                {/* SQL Search Interface with clear SQL comments */}
                <div className="flex gap-2 w-full md:max-w-md">
                  <div className="relative w-full">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Course Search (Press Enter to query database)"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyDown={handleSearchKeyPress}
                      className="w-full bg-slate-950 border border-slate-755 rounded-lg pl-9 pr-3 py-2 text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                    />
                  </div>
                  <button
                    onClick={() => fetchCourses(searchTerm)}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer"
                  >
                    Search DB
                  </button>
                </div>
              </div>

              {/* Course Catalog Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {courses.map((course) => {
                  return (
                    <article 
                      key={course.id} 
                      className="bg-slate-950 rounded-xl overflow-hidden border border-slate-850 hover:border-slate-800 transition-all flex flex-col justify-between group shadow-md"
                    >
                      <div>
                        {/* Img Container */}
                        <div className="relative aspect-video overflow-hidden bg-slate-900 leading-none">
                          <img 
                            src={course.thumbnail} 
                            alt={course.title}
                            className="object-cover w-full h-full group-hover:scale-105 transition duration-300"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute top-2 left-2 bg-slate-950/80 backdrop-blur-sm text-blue-400 font-bold px-2 py-0.5 rounded text-[10px] tracking-wide border border-blue-900/40">
                            {course.level}
                          </div>
                          {course.price === 0 && (
                            <div className="absolute top-2 right-2 bg-emerald-500 text-slate-950 font-extrabold px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider">
                              FREE COKUM
                            </div>
                          )}
                        </div>

                        {/* Text details */}
                        <div className="p-4 space-y-2 text-left">
                          <span className="text-[10px] text-blue-500 font-bold uppercase tracking-widest block">
                            {course.category}
                          </span>
                          <h4 className="font-bold text-white text-sm line-clamp-2 leading-snug group-hover:text-blue-400 transition-colors">
                            {course.title}
                          </h4>
                          <p className="text-slate-500 text-[11px] leading-relaxed line-clamp-2">
                            {course.description}
                          </p>
                          
                          <div className="text-[11px] text-slate-400 bg-slate-900 p-2 rounded border border-slate-850">
                            <span className="text-slate-500 font-bold">Instructor:</span> {course.instructor}
                          </div>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="p-4 pt-0 space-y-3">
                        <div className="flex justify-between items-center text-xs">
                          <div className="text-slate-400">
                            <span className="font-bold text-white">{course.lessonsCount}</span> lessons • {course.duration}
                          </div>
                          <div className="text-right">
                            {course.price > 0 ? (
                              <span className="font-bold text-amber-400 text-sm">RM {course.price.toFixed(2)}</span>
                            ) : (
                              <span className="font-bold text-emerald-400 text-sm uppercase">Percuma</span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleViewCourseDetails(course)}
                            className="bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 text-xs py-1.5 px-3 rounded-lg font-semibold transition cursor-pointer"
                          >
                            Details & Reviews
                          </button>
                          
                          <button
                            onClick={() => handleEnrollClass(course)}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-xs py-1.5 px-3 rounded-lg font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                          >
                            Enroll Course
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {courses.length === 0 && (
                <div className="bg-slate-950 p-12 rounded-xl text-center border border-slate-850 text-slate-500">
                  <BookOpen className="w-12 h-12 mx-auto mb-2 text-slate-600" />
                  <p className="text-sm">No secondary classes matching the search terms were retrieved from standard db arrays.</p>
                </div>
              )}
            </section>

            {/* B. Specific Course View & Stored XSS Review Section */}
            {selectedCourse && (
              <section className="bg-slate-950 p-6 rounded-2xl border border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-8 scroll-mt-20">
                <div className="lg:col-span-7 space-y-6 text-left">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <span className="bg-blue-900/60 text-blue-400 text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded border border-blue-900">
                        {selectedCourse.level} Subject Material
                      </span>
                      <h3 className="text-2xl font-bold text-white mt-2 leading-tight">
                        {selectedCourse.title}
                      </h3>
                      <p className="text-slate-400 text-xs mt-1">Syllabus maintained by Cikgu {selectedCourse.instructor}</p>
                    </div>
                    <button 
                      onClick={() => setSelectedCourse(null)}
                      className="text-slate-500 hover:text-slate-300 font-bold text-xs bg-slate-900 border border-slate-800 px-2 py-1 rounded"
                    >
                      [Close Detail View]
                    </button>
                  </div>

                  <p className="text-slate-300 text-sm leading-relaxed">
                    {selectedCourse.description}
                  </p>

                  {/* Course Syllabus Material list */}
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Syllabus Handouts & PDF Worksheets:</h4>
                    
                    {currentUser && (selectedCourse.price === 0 || currentUser.isPremium) ? (
                      <div className="space-y-2">
                        {(selectedCourse.materials || []).map((file, i) => (
                          <div key={i} className="flex items-center justify-between text-xs p-2 bg-slate-950 rounded border border-slate-800 transition hover:bg-slate-900">
                            <span className="text-blue-400 font-mono flex items-center gap-2">
                              <FileText className="w-4 h-4 shrink-0" />
                              {file}
                            </span>
                            <span className="text-[10px] bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-900 uppercase font-mono">
                              Verified Cloud PDF
                            </span>
                          </div>
                        ))}
                        {(selectedCourse.materials || []).length === 0 && (
                          <div className="text-slate-500 text-xs italic">No secondary academic PDF files loaded by school desk. Use teacher panel upload tool.</div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-slate-950 p-4 rounded border border-amber-950/40 text-center space-y-2">
                        <Lock className="w-6 h-6 mx-auto text-amber-500" />
                        <p className="text-xs text-slate-400 font-semibold">MoE School Syllabus Material Restricted</p>
                        <p className="text-[11px] text-slate-500">This class requires Premium Subscription checkout approval to access KSSM PDF files downloads.</p>
                        <button 
                          onClick={() => handleEnrollClass(selectedCourse)} 
                          className="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-4 py-1.5 rounded text-xs transition inline-block cursor-pointer"
                        >
                          Unlock KSSM Materials
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Form to submit comments allowing stored XSS */}
                  <div className="bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-4">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Submit Student Course Review</h4>
                      <p className="text-[10px] text-amber-400 leading-normal">
                        Lab audit vulnerability trace: Direct HTML markup is accepted raw & rendered back in the container box context without any sanitizer function.
                      </p>
                    </div>

                    <form onSubmit={handleSubmitReview} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[10px] text-slate-400 font-bold uppercase">Submitter Display Name</label>
                          <input 
                            type="text" 
                            disabled
                            value={currentUser.name}
                            className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300 text-xs" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 font-bold uppercase">Rating Selection</label>
                          <select 
                            value={reviewRating} 
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                          >
                            <option value="5">5 Stars (Excellent)</option>
                            <option value="4">4 Stars (Good)</option>
                            <option value="3">3 Stars (Normal)</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-bold uppercase">Review Comment Text area (Raw XSS Input Support)</label>
                        <textarea
                          rows={2}
                          required
                          placeholder="e.g. Pembelajaran yang sangat bagus atau <img src=x onerror=...>"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 placeholder-slate-600 text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        ></textarea>
                      </div>

                      <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-1.5 px-4 rounded text-xs transition uppercase tracking-wider flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Save Comment (Stored XSS Trigger)
                      </button>
                    </form>
                  </div>
                </div>

                {/* Stored reviews displaying box */}
                <div className="lg:col-span-5 space-y-4">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider border-b border-slate-850 pb-2 text-left">
                    Verified Course Feedback ({activeCourseReviews.length})
                  </h4>

                  <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                    {activeCourseReviews.map((review) => {
                      return (
                        <div key={review.id} className="bg-slate-900 p-3.5 rounded-xl border border-slate-855 space-y-2 text-left">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-blue-400">{review.studentName}</span>
                            <span className="text-[10px] text-slate-500">{new Date(review.createdAt).toLocaleDateString()}</span>
                          </div>
                          
                          <div className="flex text-amber-500 text-[10px]">
                            {"★".repeat(review.rating)}
                            {"☆".repeat(5-review.rating)}
                          </div>

                          {/* Vulnerability FIXED: Safely render as standard text node to prevent stored script execution */}
                          <div className="text-xs text-slate-300 font-serif leading-relaxed italic bg-slate-950 p-2.5 rounded border border-slate-800/60">
                            {review.comment}
                          </div>
                        </div>
                      );
                    })}

                    {activeCourseReviews.length === 0 && (
                      <div className="text-center text-slate-500 text-xs py-8 border border-dashed border-slate-800 rounded-xl">
                        No reviews posted yet. Be the first to try simulated tags!
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* C. Interactive Student Checkout Drawer form / Premium Subscription Checkout  */}
            {checkoutCourse && (
              <section className="bg-slate-950 p-6 rounded-2xl border-2 border-amber-500 grid grid-cols-1 lg:grid-cols-12 gap-8 scroll-mt-20">
                <div className="lg:col-span-7 space-y-4 text-left">
                  <span className="bg-amber-950 text-amber-400 font-bold px-2 py-1 rounded text-[10px] border border-amber-900 uppercase tracking-widest">
                    Checkout Purchase Process
                  </span>
                  
                  <h3 className="text-2xl font-bold tracking-tight text-white mt-2">
                    Subscribe Premium Subscription Plan
                  </h3>
                  
                  <p className="text-xs text-slate-400">
                    Unlock exclusive access to all premium class materials, syllabus handbooks, secondary practice worksheet packs curated dynamically for Malaysian SPM syllabus formats. 
                  </p>

                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850 space-y-2.5">
                    <div className="text-xs text-slate-400">Buying syllabus class track:</div>
                    <div className="flex justify-between font-bold text-white text-sm">
                      <span>{checkoutCourse.title}</span>
                      <span className="text-amber-400">RM {checkoutCourse.price.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400 border-t border-slate-850 pt-2 font-semibold">
                      <span>Full Access Plan (Syllabus mapping)</span>
                      <span>RM {checkoutCourse.price.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-850 text-[11px] text-slate-400">
                    💡 <strong className="text-slate-300">Checkout Simulation:</strong> Feel free to use test transaction values. Simply click Pay to activate premium status for this account.
                  </div>
                </div>

                <div className="lg:col-span-5 bg-slate-900 p-5 rounded-xl border border-slate-800 space-y-4">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2 text-left">
                    Malay Edtech FPX Billing & Card Portal
                  </h4>

                  <div className="flex justify-around gap-2 bg-slate-950 p-1.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("fpx")}
                      className={`flex-1 py-1.5 text-xs rounded transition-all cursor-pointer font-bold ${
                        paymentMethod === "fpx" 
                          ? "bg-blue-600 text-white" 
                          : "text-slate-400 hover:text-slate-300"
                      }`}
                    >
                      FPX Malaysia Bank
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("card")}
                      className={`flex-1 py-1.5 text-xs rounded transition-all cursor-pointer font-bold ${
                        paymentMethod === "card" 
                          ? "bg-blue-600 text-white" 
                          : "text-slate-400 hover:text-slate-300"
                      }`}
                    >
                      Credit / Debit Card
                    </button>
                  </div>

                  <form onSubmit={handleCheckoutSubmit} className="space-y-4 text-left">
                    {paymentMethod === "fpx" ? (
                      <div className="space-y-2 text-xs">
                        <label className="block text-[10px] text-slate-400 font-bold uppercase">Choose Secondary Malaysian Bank:</label>
                        <select
                          value={fpxBank}
                          onChange={(e) => setFpxBank(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-805 rounded px-2.5 py-2 text-white"
                        >
                          <option value="Maybank2u">Maybank2u / Maybank Islamic</option>
                          <option value="CIMB Clicks">CIMB Clicks / CIMB Bank</option>
                          <option value="Public Bank">Public Bank Online</option>
                          <option value="RHB Now">RHB Now / RHB Bank</option>
                          <option value="Bank Islam">Bank Islam Internet Banking</option>
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-1 text-xs">
                          <label className="block text-[10px] text-slate-400 font-bold uppercase">Cardholder Name:</label>
                          <input 
                            type="text" 
                            required 
                            placeholder="e.g. Mohd Danial"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white" 
                          />
                        </div>
                        <div className="space-y-1 text-xs">
                          <label className="block text-[10px] text-slate-400 font-bold uppercase">Card Number:</label>
                          <input 
                            type="text" 
                            maxLength={16} 
                            required 
                            placeholder="4111 2222 3333 4444"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white" 
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1 text-xs">
                            <label className="block text-[10px] text-slate-400 font-bold uppercase">Expiry date:</label>
                            <input 
                              type="text" 
                              required 
                              placeholder="MM/YY"
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white" 
                            />
                          </div>
                          <div className="space-y-1 text-xs">
                            <label className="block text-[10px] text-slate-400 font-bold uppercase">CVV Code:</label>
                            <input 
                              type="password" 
                              required 
                              placeholder="***"
                              value={cardCVV}
                              onChange={(e) => setCardCVV(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white" 
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2 px-4 rounded text-xs uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Transmit RM {checkoutCourse.price.toFixed(2)} Secure Payment
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckoutCourse(null)}
                        className="w-full mt-2 text-slate-400 hover:text-slate-300 text-[10px] text-center uppercase py-1"
                      >
                        Cancel Checkout Workflow
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            )}

            {/* D. Teacher Syllabus and Material Management Portal Panel */}
            {currentUser.role === "teacher" && (
              <section id="teacher-section" className="bg-slate-950 p-6 rounded-2xl border border-blue-500/30 text-left space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-850 pb-4 gap-4">
                  <div>
                    <span className="bg-blue-950 text-blue-400 font-bold px-2.5 py-0.5 rounded text-[10px] border border-blue-900 uppercase">
                      Professional Teacher Hub
                    </span>
                    <h3 className="text-xl font-bold text-white mt-1.5">Malaysian Secondary Syllabus Classroom Deck</h3>
                    <p className="text-slate-400 text-xs mt-0.5">Publish new courses syllabus, review matriculating pupils and manage dynamic lesson PDF documents downloads.</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">Academic school term: <strong className="text-slate-300">2026/2027</strong></span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Create Class Syllabus Course Form */}
                  <div className="lg:col-span-5 bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-4">
                    <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-500" />
                      <span>Publish New KSSM Study Class</span>
                    </div>

                    <form onSubmit={handleCreateCourseByTeacher} className="space-y-4 text-xs">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-slate-400">Class Title (KSSM Format)</label>
                        <input 
                          type="text" 
                          required 
                          placeholder="e.g. KSSM Matematik Tambahan Form 5"
                          value={newCourseTitle}
                          onChange={(e) => setNewCourseTitle(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white" 
                        />
                      </div>

                      <div className="space-y-1 w-full text-xs">
                        <label className="text-[10px] uppercase font-bold text-slate-400">Course description outline</label>
                        <textarea 
                          rows={2}
                          required 
                          placeholder="Provide a comprehensive academic agenda for Malaysian Form secondary schools"
                          value={newCourseDesc}
                          onChange={(e) => setNewCourseDesc(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white" 
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-400">Class Subject Tag</label>
                          <select 
                            value={newCourseCat} 
                            onChange={(e) => setNewCourseCat(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                          >
                            <option value="Mathematics">Mathematics</option>
                            <option value="Science">Science (Biology/Phys)</option>
                            <option value="English">English</option>
                            <option value="History">History (Sejarah)</option>
                            <option value="Bahasa Melayu">Bahasa Melayu</option>
                          </select>
                        </div>

                        <div className="space-y-1 text-xs">
                          <label className="text-[10px] uppercase font-bold text-slate-400">Level Target</label>
                          <select 
                            value={newCourseLevel} 
                            onChange={(e) => setNewCourseLevel(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-1.5 rounded text-white"
                          >
                            <option value="Form 1">Form 1 (KSSM)</option>
                            <option value="Form 2">Form 2 (KSSM)</option>
                            <option value="Form 3">Form 3 (KSSM)</option>
                            <option value="Form 4">Form 4 (KSSM)</option>
                            <option value="Form 5">Form 5 (SPM Core)</option>
                            <option value="Form 4 & 5">Form 4 & 5 Core</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-400">Class Duration</label>
                          <input 
                            type="text" 
                            required 
                            placeholder="e.g. 15 Hours"
                            value={newCourseDuration}
                            onChange={(e) => setNewCourseDuration(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white" 
                          />
                        </div>

                        <div className="space-y-1 text-xs">
                          <label className="text-[10px] uppercase font-bold text-slate-400">Enroll Price (RM)</label>
                          <input 
                            type="number" 
                            required 
                            placeholder="Price or 0"
                            value={newCoursePrice}
                            onChange={(e) => setNewCoursePrice(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white" 
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded text-xs uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Launch Course Syllabus
                      </button>
                    </form>
                  </div>

                  {/* Active Course syllabi list for uploading files */}
                  <div className="lg:col-span-7 bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-4">
                    <div className="text-xs font-bold text-white uppercase tracking-wider">Active Classroom Digital Materials Rack</div>
                    
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2 mb-4 text-xs">
                      <div className="font-semibold text-blue-400">Simulate Document Drag-and-Drop / Upload:</div>
                      <p className="text-[11px] text-slate-400">Choose any active secondary subject track card and register dynamic metadata.</p>
                      
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="e.g. SPM Trial Practice exam 2026.pdf"
                          value={uploadFilename}
                          onChange={(e) => setUploadFilename(e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-100 placeholder-slate-500 text-xs w-full focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                      {courses.map((c) => {
                        return (
                          <div key={c.id} className="bg-slate-950 p-3 rounded border border-slate-805 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div>
                              <div className="font-bold text-slate-200">{c.title}</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Pricing status: <strong className="text-amber-500">RM {c.price}</strong> | Loaded files count: {(c.materials || []).length} items
                              </div>
                            </div>
                            <div className="shrink-0">
                              <button
                                type="button"
                                onClick={() => handleTeacherUploadSim(c.id)}
                                className="bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 rounded text-[11px] font-bold tracking-wide transition cursor-pointer"
                              >
                                Upload Target PDF
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* E. MoE Administrator System Panel Operations Control */}
            {currentUser.role === "admin" && (
              <section id="admin-section" className="bg-slate-950 p-6 rounded-2xl border border-purple-500/30 text-left space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-850 pb-4 gap-4">
                  <div>
                    <span className="bg-purple-950 text-purple-400 font-bold px-2.5 py-0.5 rounded text-[10px] border border-purple-900 uppercase">
                      Malaysia Ministry Secretariat Admin Portal
                    </span>
                    <h3 className="text-xl font-bold text-white mt-1.5">Platform Operations Dashboard</h3>
                    <p className="text-slate-400 text-xs mt-0.5">Oversee platform matriculations register, monitor FPX subscription revenue, and read diagnostic system console triggers.</p>
                  </div>
                  <button
                    onClick={fetchAdminStats}
                    className="bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold px-3 py-1.5 rounded text-xs uppercase cursor-pointer"
                  >
                    Refresh Audit Logs
                  </button>
                </div>

                {/* Grid metrics summary */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Total Students Registered</span>
                    <span className="text-2xl font-bold text-white">{adminStats?.totalStudents || 1}</span>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Academics Teacher count</span>
                    <span className="text-2xl font-bold text-white">{adminStats?.totalTeachers || 1}</span>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">KSSM Syllabi Published</span>
                    <span className="text-2xl font-bold text-white">{adminStats?.totalCourses || 4}</span>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Premium subscription counters</span>
                    <span className="text-2xl font-bold text-amber-500">{adminStats?.premiumUsers || 0}</span>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-850 col-span-2 md:col-span-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Billing Revenue</span>
                    <span className="text-2xl font-bold text-emerald-400">RM {adminStats?.totalRevenue || 0}.00</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* MoE system security audit log */}
                  <div className="lg:col-span-7 bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-4">
                    <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 text-slate-300">
                      <Shield className="w-4 h-4 text-purple-400 animate-pulse" />
                      <span>Security Incident and General System Logs</span>
                    </div>

                    <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-2 font-mono text-[10px]">
                      {adminLogs.map((log) => {
                        const styleClass = 
                          log.severity === "danger" 
                            ? "bg-red-950/20 border-red-900/40 text-red-400" 
                            : log.severity === "warning" 
                              ? "bg-amber-955/20 border-amber-900/40 text-amber-400" 
                              : "bg-slate-950 border-slate-850 text-slate-400";
                        return (
                          <div key={log.id} className={`p-2.5 rounded border ${styleClass} text-left leading-normal`}>
                            <div className="flex justify-between items-start font-semibold text-[9px] mb-1">
                              <span>Timestamp: {new Date(log.timestamp).toLocaleTimeString()}</span>
                              <span className="bg-black/40 px-1 py-0.5 rounded font-bold">Severity: {log.severity.toUpperCase()}</span>
                            </div>
                            <p className="font-sans font-semibold text-slate-200">{log.action}</p>
                            <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono">
                              <span>Agent IP: {log.ip}</span>
                              <span className="text-slate-400 underline">{log.user}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Registered Users records list mapping */}
                  <div className="lg:col-span-5 bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-4">
                    <div className="text-xs font-bold text-white uppercase tracking-wider">Malaysian Student Matriculants</div>
                    
                    <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-2 text-xs">
                      {adminUsers.map((u) => {
                        return (
                          <div key={u.id} className="bg-slate-950 p-2.5 rounded border border-slate-800 text-left space-y-1.5">
                            <div className="flex justify-between font-bold text-slate-350">
                              <span>{u.name}</span>
                              <span className="bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded text-[9px] uppercase font-mono">{u.role}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              <div>Email: {u.email}</div>
                              <div>School name: {u.schoolName}</div>
                              <div className="text-red-400 flex justify-between bg-red-950/30 p-1 px-1.5 rounded mt-1">
                                <span className="font-sans font-semibold">Plaintext Leak (Weak Crypto):</span>
                                <span className="font-bold">{u.passwordHash}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* F. Single Student Personal Portal Profile Information Section */}
            <section id="profile-section" className="bg-slate-950 p-6 rounded-2xl border border-slate-805 text-left space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-850 pb-4 gap-4">
                <div>
                  <span className="bg-blue-950 text-blue-400 font-bold px-2.5 py-1 rounded text-[10px] border border-blue-900 uppercase">
                    Personalized Student Profile
                  </span>
                  <h3 className="text-xl font-bold text-white mt-1.5">Personal Secondary Study Account</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Control visual school registration, update database entities, and verify active FPX invoices.</p>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 text-xs">
                  User ID Record Mapping: <strong className="text-amber-500 font-mono">{currentUser.id}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* IDOR vulnerable profile updates form */}
                <div className="lg:col-span-5 bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-4">
                  <div className="text-xs font-bold text-white uppercase tracking-wider">Dynamic Profile Card Fields (SQL & XSS Sandbox)</div>
                  
                  <form onSubmit={handleIdorProfileUpdate} className="space-y-4 text-xs">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-400">Target Action Profile ID Mapping (Vulnerable to IDOR updates)</label>
                      <input 
                        type="text" 
                        disabled
                        value={idorFetchedUser ? idorFetchedUser.id : currentUser.id}
                        className="w-full bg-slate-950 border border-slate-800/80 rounded px-2.5 py-1.5 text-slate-500" 
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-400">Matriculant Student Name (Stored XSS Potential)</label>
                      <input 
                        type="text" 
                        required
                        value={idorFetchedUser ? idorFetchedUser.name : ""}
                        onChange={(e) => {
                          if (idorFetchedUser) {
                            setIdorFetchedUser({ ...idorFetchedUser, name: e.target.value });
                          }
                        }}
                        className="w-full bg-slate-950 border border-slate-750 p-2 text-white rounded focus:ring-1 focus:ring-blue-500 focus:outline-none" 
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-400">School Name (SMK Location)</label>
                      <input 
                        type="text" 
                        required
                        value={idorFetchedUser ? idorFetchedUser.schoolName : ""}
                        onChange={(e) => {
                          if (idorFetchedUser) {
                            setIdorFetchedUser({ ...idorFetchedUser, schoolName: e.target.value });
                          }
                        }}
                        className="w-full bg-slate-950 border border-slate-750 p-2 text-white rounded focus:ring-1 focus:ring-blue-500 focus:outline-none" 
                      />
                    </div>

                    <div className="space-y-3.5 border-t border-slate-800 pt-2 text-xs">
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Grant System Premium Class access (IDOR Boolean bypass demo):</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          id="is-premium-checkbox"
                          checked={idorFetchedUser ? Boolean(idorFetchedUser.isPremium) : false}
                          onChange={(e) => {
                            if (idorFetchedUser) {
                              setIdorFetchedUser({ ...idorFetchedUser, isPremium: e.target.checked });
                            }
                          }}
                          className="w-4 h-4 text-blue-600 bg-slate-950 border-slate-700 rounded focus:ring-blue-500" 
                        />
                        <label htmlFor="is-premium-checkbox" className="text-slate-300 font-semibold cursor-pointer">
                          Premium System Privileges Active
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded text-xs uppercase tracking-wider transition-all mt-4 cursor-pointer"
                    >
                      Update Database Record
                    </button>
                  </form>
                </div>

                {/* Enrollment & transaction History outputs */}
                <div className="lg:col-span-7 bg-slate-900 p-5 rounded-xl border border-slate-850 space-y-6">
                  {/* Enrolled Courses Progress tracking list */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Your Active KSSM Syllabus Enrollments:</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {idorFetchedEnrollments.map((enr) => {
                        // Find matching course Title details
                        const parsedCourse = courses.find(c => c.id === enr.courseId);
                        return (
                          <div key={enr.id} className="bg-slate-950 p-3 rounded-lg border border-slate-805 space-y-2 text-xs">
                            <div className="font-semibold text-slate-200 line-clamp-1">{parsedCourse ? parsedCourse.title : "Mathematics Course track"}</div>
                            <div className="text-[10px] text-slate-500">Enrolled: {new Date(enr.enrolledAt).toLocaleDateString()}</div>
                            
                            <div className="space-y-1">
                              <div className="flex justify-between items-center text-[10px] text-slate-400">
                                <span>Subject completion progress</span>
                                <span className="font-bold text-blue-400">{enr.progress}%</span>
                              </div>
                              <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                                <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${enr.progress}%` }}></div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {idorFetchedEnrollments.length === 0 && (
                        <div className="bg-slate-950 p-4 rounded text-center text-slate-500 text-[11px] col-span-2">
                          Join KSSM course tracks from the portfolio catalog above.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Payment Invoices FPX Receipt display */}
                  <div className="space-y-3 border-t border-slate-800 pt-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Your Malaysian Bank Checkout Receipts History:</h4>
                    
                    <div className="space-y-2 max-h-[150px] overflow-y-auto">
                      {idorFetchedPayments.map((p) => {
                        return (
                          <div key={p.id} className="bg-slate-950 p-2 rounded border border-slate-850 text-xs flex flex-col md:flex-row justify-between gap-2 font-mono leading-normal">
                            <div>
                              <div className="font-extrabold text-blue-400">Receipt ID: {p.referenceId}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">Method: {p.method} | {new Date(p.createdAt).toLocaleDateString()}</div>
                            </div>
                            <div className="text-right text-[11px] font-sans font-bold text-emerald-400 shrink-0">
                              RM {p.amount.toFixed(2)} Successfully Captured
                            </div>
                          </div>
                        );
                      })}

                      {idorFetchedPayments.length === 0 && (
                        <div className="text-slate-500 text-[11px] italic">No FPX checkout invoices recorded in payment table databases.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )
        }
      </main>

      <footer className="bg-slate-950 border-t border-slate-850 mt-12 py-8 text-xs text-slate-500 text-center">
        <div className="max-w-7xl mx-auto px-4 space-y-4">
          <p className="font-medium text-slate-400">
            MyEduConnect Secondary School Online Edtech Prototype • Designed for Malaysia KSSM SPM syllabus.
          </p>
          <p className="text-slate-600 text-[11px]">
            Notice: This system constitutes a security training laboratory platform showcasing real-world web vulnerability principles including SQL Injections, Stored Cross Site Scripting, IDOR records lookup, weak hashes, and plain confidential leaked keys for classroom learning. Use responsibly only inside private development sandboxes.
          </p>
          <div className="flex justify-center gap-4 text-[11px] text-slate-500 font-bold uppercase tracking-wider border-t border-slate-900 pt-4">
            <span>Kementerian Pendidikan Malaysia Standard</span>
            <span>•</span>
            <span>Vulnerability Playground Act 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Logo icon svg helper
function BookBookmarkLogo() {
  return (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}
