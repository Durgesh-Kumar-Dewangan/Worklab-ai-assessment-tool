import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  User, BookOpen, GraduationCap, Clock, ArrowLeft,
  Calendar, Users, ChevronRight, Loader2, Home, FileText,
  Award, Settings, LogOut, Bell, FileCheck
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { EditAcademicProfileDialog } from "@/components/EditAcademicProfileDialog";

interface ProfileData {
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  institute_enrollment: string | null;
  created_at: string;
}

interface LabWork {
  id: string;
  title: string;
  language: string;
  likes_count: number;
  created_at: string;
}

interface ExamSession {
  id: string;
  score: number | null;
  hosted_exam_id: string;
  submitted_at: string | null;
}

export default function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [labWorks, setLabWorks] = useState<LabWork[]>([]);
  const [examSessions, setExamSessions] = useState<ExamSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState("Dashboard");

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Please sign in to view your profile");
        navigate("/auth");
        return;
      }

      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load lab works
      const { data: labWorksData, error: labWorksError } = await supabase
        .from("lab_works")
        .select("id, title, language, likes_count, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (labWorksError) throw labWorksError;
      setLabWorks(labWorksData || []);

      // Load exam sessions
      const { data: sessionsData, error: sessionsError } = await supabase
        .from("student_exam_sessions")
        .select("id, score, submitted_at, hosted_exam_id")
        .eq("student_user_id", user.id)
        .order("submitted_at", { ascending: false });

      if (sessionsError) throw sessionsError;
      setExamSessions(sessionsData || []);
    } catch (error: any) {
      console.error("Error loading profile data:", error);
      toast.error("Failed to load profile data");
    } finally {
      setIsLoading(false);
    }
  };

  const calculateStats = () => {
    const completedSessions = examSessions.filter(s => s.score !== null);
    const averageScore = completedSessions.length > 0
      ? completedSessions.reduce((acc, s) => acc + (s.score || 0), 0) / completedSessions.length
      : 0;

    const totalLikes = labWorks.reduce((acc, w) => acc + w.likes_count, 0);

    return {
      averageScore: averageScore.toFixed(1),
      totalExams: completedSessions.length,
      totalLabWorks: labWorks.length,
      totalLikes,
    };
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const menuItems = [
    { icon: Home, label: "Dashboard", active: true },
    { icon: BookOpen, label: "Kursus" },
    { icon: FileText, label: "Tugas" },
    { icon: Calendar, label: "Jadwal" },
    { icon: Award, label: "Sertifikat" },
    { icon: Users, label: "Pengajar" },
    { icon: Settings, label: "Pengaturan" },
  ];

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Profile not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stats = calculateStats();
  const studyProgress = Math.round((stats.totalExams / (stats.totalExams + 5)) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 via-orange-50 to-pink-50">
      {/* Back Button */}
      <div className="p-4">
        <Button 
          variant="ghost" 
          onClick={() => navigate("/")}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      <div className="flex gap-6 p-6 max-w-[1400px] mx-auto">
        {/* Left Sidebar */}
        <div className="w-64 shrink-0">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-900 text-white border-0 overflow-hidden">
            <CardContent className="p-6">
              {/* Logo */}
              <div className="text-center mb-8">
                <div className="text-sm font-medium mb-1">ILS INDONESIA</div>
                <div className="text-xs opacity-70">LEARNING SYSTEM</div>
              </div>

              {/* Profile */}
              <div className="text-center mb-8">
                <Avatar className="h-20 w-20 mx-auto mb-3 border-4 border-white/20">
                  <AvatarImage src={profile?.avatar_url || undefined} />
                  <AvatarFallback className="bg-orange-500 text-white text-xl">
                    {profile?.full_name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <h3 className="font-semibold mb-1">{profile?.full_name || "User"}</h3>
                <p className="text-xs opacity-70 mb-1">Mahasiswa Informatika</p>
                <p className="text-xs opacity-70">{profile?.institute_enrollment || "No enrollment"}</p>
                
                {/* Edit Profile Button */}
                <div className="mt-4">
                  <EditAcademicProfileDialog 
                    profile={profile} 
                    onProfileUpdated={loadProfileData}
                  />
                </div>
              </div>

              {/* Menu Items */}
              <div className="space-y-1 mb-8">
                <div className="text-xs opacity-70 mb-2 px-3">MENU UTAMA</div>
                {menuItems.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => setActiveMenu(item.label)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                      activeMenu === item.label
                        ? "bg-white/10 text-white"
                        : "text-white/70 hover:bg-white/5"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span className="text-sm">{item.label}</span>
                  </button>
                ))}
              </div>

              {/* Logout */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-white/70 hover:bg-white/5 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="text-sm">Keluar</span>
              </button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Soft Skill */}
            <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-700">Soft Skill</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-xs text-slate-600">Kemampuan Adaptasi</div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Sosial</span>
                    </div>
                    <Progress value={75} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Budaya</span>
                    </div>
                    <Progress value={60} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Teknologi</span>
                    </div>
                    <Progress value={85} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bidang Minat */}
            <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-700">Bidang Minat</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Desaign</span>
                    </div>
                    <Progress value={70} className="h-2 bg-orange-200" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Programmer</span>
                    </div>
                    <Progress value={90} className="h-2 bg-orange-200" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Analisis</span>
                    </div>
                    <Progress value={65} className="h-2 bg-orange-200" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Waktu Belajar */}
            <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-700">Waktu Belajar</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-600 mb-1">Progress belajar</div>
                  <div className="text-2xl font-bold text-orange-600">{studyProgress}%</div>
                  <div className="text-xs text-slate-500 mt-1">Sangat baik</div>
                </div>
                <div className="relative w-20 h-20">
                  <svg className="w-20 h-20 transform -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      stroke="#fed7aa"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      stroke="#fb923c"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${studyProgress * 2} 200`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-bold text-orange-600">{studyProgress}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Sedang Berlangsung */}
            <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-700">Sedang Berlangsung</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {labWorks.slice(0, 2).map((work) => (
                  <div key={work.id} className="flex items-center justify-between p-2 rounded bg-slate-50">
                    <div className="flex-1">
                      <div className="text-xs font-medium text-slate-700">{work.title}</div>
                      <div className="text-xs text-slate-500">{work.language}</div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                ))}
                {labWorks.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">Tidak ada lab work</p>
                )}
              </CardContent>
            </Card>

            {/* Riwayat Pengajar */}
            <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-700">Riwayat Pengajar</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded bg-slate-50">
                  <div className="flex-1">
                    <div className="text-xs font-medium text-slate-700">Kursus Matematika</div>
                    <div className="text-xs text-slate-500">Senin, 09.00 - 11.00 wib</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-slate-50">
                  <div className="flex-1">
                    <div className="text-xs font-medium text-slate-700">Pemrograman Web</div>
                    <div className="text-xs text-slate-500">Rabu, 13.00 - 15.00 wib</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </CardContent>
            </Card>

            {/* Branyak Pengajar */}
            <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-700">Branyak Pengajar</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex flex-col items-center">
                      <Avatar className="h-12 w-12 mb-1">
                        <AvatarFallback className="bg-orange-200 text-orange-700 text-xs">
                          T{i}
                        </AvatarFallback>
                      </Avatar>
                      <div className="text-xs text-center text-slate-600">Teacher</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Presensi Calendar */}
            <Card className="col-span-2 bg-white/80 backdrop-blur border-0 shadow-lg">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-slate-700">Presensi</CardTitle>
                  <div className="flex gap-4 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-green-500"></div>
                      <span className="text-slate-600">Hadir</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-orange-500"></div>
                      <span className="text-slate-600">Izin</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-red-500"></div>
                      <span className="text-slate-600">Alfa</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center text-xs text-slate-500">Calendar view coming soon</div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="w-72 shrink-0 space-y-4">
          {/* Profile Info Card */}
          <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
            <CardContent className="p-6 text-center">
              <Avatar className="h-20 w-20 mx-auto mb-3">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-orange-500 text-white text-2xl">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <h3 className="font-semibold text-slate-800 mb-1">{profile?.full_name || "User"}</h3>
              <p className="text-xs text-slate-600 mb-4">{profile?.institute_enrollment}</p>
              
              <div className="space-y-2 text-left">
                <div className="flex items-start gap-2 text-xs">
                  <Calendar className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-slate-700">01 Desember 2024</div>
                    <div className="text-slate-500">Ujian Akhir Semester</div>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-xs">
                  <Clock className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-slate-700">Senin, 08.00 - 10.00</div>
                    <div className="text-slate-500">Kursus Pemrograman</div>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-xs">
                  <FileCheck className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-slate-700">2 Assignment for this Day Upcoming</div>
                    <div className="text-slate-500">Tugas yang belum selesai</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Trending Topics */}
          <Card className="bg-white/80 backdrop-blur border-0 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-700">Trending Topics</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-2">
              <p className="leading-relaxed">
                Curabitur gravida arcu ac tortor dignissim convallis aenean et tortor...
              </p>
              <Button variant="link" className="text-xs p-0 h-auto text-orange-600">
                Read More
              </Button>
            </CardContent>
          </Card>

          {/* Vital Murdi Card */}
          <Card className="bg-gradient-to-br from-slate-800 to-slate-900 text-white border-0 shadow-xl overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-start gap-3 mb-3">
                <Avatar className="h-12 w-12 border-2 border-white/20">
                  <AvatarFallback className="bg-orange-500 text-white">VM</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h4 className="font-semibold mb-0.5">Vital Murdi</h4>
                  <p className="text-xs opacity-70">Pengajar Informatika</p>
                </div>
                <Bell className="h-4 w-4 opacity-70" />
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                Selamat datang di dashboard pembelajaran. Tetap semangat dalam belajar dan terus kembangkan skill Anda!
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
