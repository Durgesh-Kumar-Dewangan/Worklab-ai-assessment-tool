import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  User, Mail, MapPin, Award, TrendingUp, Code, 
  FileText, Target, Sparkles, Calendar, Trophy, Loader2 
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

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
  hosted_exams?: {
    title: string;
  };
}

interface Suggestion {
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
}

export default function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [labWorks, setLabWorks] = useState<LabWork[]>([]);
  const [examSessions, setExamSessions] = useState<ExamSession[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);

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
        .select(`
          id,
          score,
          submitted_at,
          hosted_exam_id,
          hosted_exams (title)
        `)
        .eq("student_user_id", user.id)
        .order("submitted_at", { ascending: false });

      if (sessionsError) throw sessionsError;
      setExamSessions(sessionsData || []);

      // Generate AI suggestions
      await generateSuggestions(labWorksData || [], sessionsData || []);
    } catch (error: any) {
      console.error("Error loading profile data:", error);
      toast.error("Failed to load profile data");
    } finally {
      setIsLoading(false);
    }
  };

  const generateSuggestions = async (works: LabWork[], sessions: ExamSession[]) => {
    setIsLoadingSuggestions(true);
    try {
      const completedSessions = sessions.filter(s => s.score !== null);
      const averageScore = completedSessions.length > 0
        ? completedSessions.reduce((acc, s) => acc + (s.score || 0), 0) / completedSessions.length
        : 0;

      const recentActivity = works.length > 0 || sessions.length > 0
        ? "Active learner"
        : "Getting started";

      const { data, error } = await supabase.functions.invoke("profile-suggestions", {
        body: {
          userData: {
            averageScore: averageScore.toFixed(1),
            totalExams: completedSessions.length,
            labWorksCount: works.length,
            recentActivity,
          },
        },
      });

      if (error) throw error;
      setSuggestions(data.suggestions || []);
    } catch (error: any) {
      console.error("Error generating suggestions:", error);
      if (error.message?.includes("429")) {
        toast.error("Rate limit exceeded. Please try again later.");
      } else if (error.message?.includes("402")) {
        toast.error("AI suggestions unavailable. Please contact support.");
      }
    } finally {
      setIsLoadingSuggestions(false);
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-destructive";
      case "medium": return "bg-accent";
      case "low": return "bg-secondary";
      default: return "bg-muted";
    }
  };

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

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8 relative">
        <div className="absolute inset-0 bg-gradient-hero opacity-10 blur-3xl -z-10" />
        <Card className="border-primary/20 shadow-glow">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <Avatar className="h-24 w-24 border-4 border-primary/20">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="bg-gradient-primary text-primary-foreground text-2xl">
                  {profile.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h1 className="text-3xl font-bold gradient-text mb-2">
                  {profile.full_name || "Anonymous User"}
                </h1>
                {profile.bio && (
                  <p className="text-muted-foreground mb-4">{profile.bio}</p>
                )}
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  {profile.location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {profile.location}
                    </div>
                  )}
                  {profile.institute_enrollment && (
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      {profile.institute_enrollment}
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Joined {format(new Date(profile.created_at), "MMM yyyy")}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="hover:shadow-glow transition-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Average Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold gradient-text">{stats.averageScore}%</div>
            <Progress value={parseFloat(stats.averageScore)} className="mt-2" />
          </CardContent>
        </Card>

        <Card className="hover:shadow-glow transition-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4 text-secondary" />
              Exams Taken
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalExams}</div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-glow transition-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Code className="h-4 w-4 text-accent" />
              Lab Works
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLabWorks}</div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-glow transition-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Trophy className="h-4 w-4 text-success" />
              Total Likes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLikes}</div>
          </CardContent>
        </Card>
      </div>

      {/* AI Suggestions */}
      <Card className="mb-8 border-primary/20 shadow-glow">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-accent/5">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI-Powered Performance Suggestions
          </CardTitle>
          <CardDescription>
            Personalized recommendations to enhance your learning
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {isLoadingSuggestions ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : suggestions.length > 0 ? (
            <div className="space-y-4">
              {suggestions.map((suggestion, index) => (
                <div
                  key={index}
                  className="p-4 rounded-lg bg-gradient-to-r from-card to-card/50 border border-primary/10 hover:border-primary/30 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <Badge className={`${getPriorityColor(suggestion.priority)} mt-1`}>
                      {suggestion.priority}
                    </Badge>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{suggestion.title}</h4>
                      <p className="text-sm text-muted-foreground">{suggestion.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              No suggestions available yet. Complete more exams and share lab works to get personalized insights!
            </p>
          )}
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs defaultValue="lab-works" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="lab-works">Lab Works</TabsTrigger>
          <TabsTrigger value="exams">Exam History</TabsTrigger>
        </TabsList>

        <TabsContent value="lab-works">
          {labWorks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Code className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No lab works shared yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {labWorks.map((work) => (
                <Card key={work.id} className="hover:shadow-glow hover:border-primary/40 transition-all">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{work.title}</CardTitle>
                      <Badge variant="outline" className="bg-gradient-primary text-primary-foreground border-0">
                        {work.language}
                      </Badge>
                    </div>
                    <CardDescription>
                      {format(new Date(work.created_at), "MMM dd, yyyy")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Trophy className="h-4 w-4" />
                      {work.likes_count} likes
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="exams">
          {examSessions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No exams taken yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {examSessions.map((session) => (
                <Card key={session.id} className="hover:shadow-medium transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {session.hosted_exams?.title || "Exam"}
                        </CardTitle>
                        <CardDescription>
                          {session.submitted_at
                            ? format(new Date(session.submitted_at), "MMM dd, yyyy 'at' HH:mm")
                            : "In progress"}
                        </CardDescription>
                      </div>
                      {session.score !== null && (
                        <div className="text-right">
                          <div className="text-2xl font-bold gradient-text">
                            {session.score}%
                          </div>
                          <Progress value={session.score} className="w-20 mt-1" />
                        </div>
                      )}
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
