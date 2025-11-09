import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  ArrowLeft, Loader2, Edit, Save, X, MapPin, Link as LinkIcon,
  BookOpen, Award, TrendingUp, User as UserIcon
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { ProgressCircle } from "@/components/ProgressCircle";

interface ProfileData {
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  institute_enrollment: string | null;
  website: string | null;
  introduction: string | null;
  social_media_id: string | null;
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
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedProfile, setEditedProfile] = useState<ProfileData | null>(null);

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
      setProfile(profileData as any);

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

  const handleEdit = () => {
    setEditedProfile(profile);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setEditedProfile(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!editedProfile) return;

    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: editedProfile.full_name,
          bio: editedProfile.bio,
          location: editedProfile.location,
          website: editedProfile.website,
          introduction: editedProfile.introduction,
          institute_enrollment: editedProfile.institute_enrollment,
          social_media_id: editedProfile.social_media_id,
        } as any)
        .eq("user_id", user.id);

      if (error) throw error;

      setProfile(editedProfile);
      setIsEditing(false);
      toast.success("Profile updated successfully!");
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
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
  const studyProgress = Math.min(Math.round((stats.totalExams / 10) * 100), 100);
  const averageScore = parseFloat(stats.averageScore);

  const displayProfile = isEditing ? editedProfile : profile;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 max-w-6xl">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              onClick={() => navigate("/")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
            
            {!isEditing ? (
              <Button onClick={handleEdit} variant="outline" className="gap-2">
                <Edit className="h-4 w-4" />
                Edit Profile
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button 
                  onClick={handleCancel} 
                  variant="outline" 
                  disabled={isSaving}
                  className="gap-2"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleSave} 
                  disabled={isSaving}
                  className="gap-2"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid gap-6">
          {/* Profile Header Card */}
          <Card>
            <CardContent className="p-8">
              <div className="flex items-start gap-8">
                <Avatar className="h-32 w-32 border-4 border-primary/20">
                  <AvatarImage src={displayProfile?.avatar_url || undefined} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-4xl">
                    {displayProfile?.full_name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 space-y-4">
                  {isEditing ? (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="full_name">Full Name</Label>
                        <Input
                          id="full_name"
                          value={editedProfile?.full_name || ""}
                          onChange={(e) => setEditedProfile({ ...editedProfile!, full_name: e.target.value })}
                          placeholder="Enter your full name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="bio">Bio</Label>
                        <Input
                          id="bio"
                          value={editedProfile?.bio || ""}
                          onChange={(e) => setEditedProfile({ ...editedProfile!, bio: e.target.value })}
                          placeholder="Short bio about yourself"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="location">Location</Label>
                          <Input
                            id="location"
                            value={editedProfile?.location || ""}
                            onChange={(e) => setEditedProfile({ ...editedProfile!, location: e.target.value })}
                            placeholder="City, Country"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="website">Website</Label>
                          <Input
                            id="website"
                            value={editedProfile?.website || ""}
                            onChange={(e) => setEditedProfile({ ...editedProfile!, website: e.target.value })}
                            placeholder="https://yourwebsite.com"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="enrollment">Enrollment ID</Label>
                          <Input
                            id="enrollment"
                            value={editedProfile?.institute_enrollment || ""}
                            onChange={(e) => setEditedProfile({ ...editedProfile!, institute_enrollment: e.target.value })}
                            placeholder="Your enrollment number"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="social_media">Social Media Handle</Label>
                          <Input
                            id="social_media"
                            value={editedProfile?.social_media_id || ""}
                            onChange={(e) => setEditedProfile({ ...editedProfile!, social_media_id: e.target.value })}
                            placeholder="@username"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <h1 className="text-3xl font-bold mb-2">{displayProfile?.full_name || "User"}</h1>
                        <p className="text-muted-foreground mb-4">{displayProfile?.bio || "No bio yet"}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          {displayProfile?.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {displayProfile.location}
                            </div>
                          )}
                          {displayProfile?.institute_enrollment && (
                            <div className="flex items-center gap-2">
                              <UserIcon className="h-4 w-4" />
                              ID: {displayProfile.institute_enrollment}
                            </div>
                          )}
                          {displayProfile?.social_media_id && (
                            <div className="flex items-center gap-2">
                              <UserIcon className="h-4 w-4" />
                              {displayProfile.social_media_id}
                            </div>
                          )}
                          {displayProfile?.website && (
                            <div className="flex items-center gap-2">
                              <LinkIcon className="h-4 w-4" />
                              <a href={displayProfile.website} target="_blank" rel="noopener noreferrer" className="hover:underline text-primary">
                                Website
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  Total Exams
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.totalExams}</div>
                <p className="text-sm text-muted-foreground mt-1">Completed assessments</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Average Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.averageScore}%</div>
                <p className="text-sm text-muted-foreground mt-1">Across all exams</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Lab Works
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.totalLabWorks}</div>
                <p className="text-sm text-muted-foreground mt-1">
                  {stats.totalLikes} total likes
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Progress Tracking */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Study Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <ProgressCircle 
                  percentage={studyProgress} 
                  label="Learning Progress"
                  size={140}
                  strokeWidth={14}
                />
                <div className="mt-4 text-sm text-muted-foreground">
                  Based on {stats.totalExams} completed exams
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Performance Score</CardTitle>
              </CardHeader>
              <CardContent>
                <ProgressCircle 
                  percentage={Math.round(averageScore)} 
                  label="Average Performance"
                  size={140}
                  strokeWidth={14}
                />
                <div className="mt-4 text-sm text-muted-foreground">
                  Average score across all assessments
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Academic Information */}
          {isEditing && (
            <Card>
              <CardHeader>
                <CardTitle>Academic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="introduction">Introduction & Academic Background</Label>
                  <textarea
                    id="introduction"
                    value={editedProfile?.introduction || ""}
                    onChange={(e) => setEditedProfile({ ...editedProfile!, introduction: e.target.value })}
                    placeholder="Describe your academic background, interests, and goals..."
                    className="w-full min-h-[120px] px-3 py-2 text-sm border rounded-md resize-y"
                    rows={6}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {!isEditing && displayProfile?.introduction && (
            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {displayProfile.introduction}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Recent Lab Works */}
          {labWorks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Lab Works</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {labWorks.slice(0, 5).map((work) => (
                    <div 
                      key={work.id} 
                      className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div>
                        <div className="font-medium">{work.title}</div>
                        <div className="text-sm text-muted-foreground">{work.language}</div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {work.likes_count} likes
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
