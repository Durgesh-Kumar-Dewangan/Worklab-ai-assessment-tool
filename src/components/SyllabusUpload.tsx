import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Switch } from "./ui/switch";
import { Upload, Loader2, FileText, ChevronDown, ChevronUp, BookOpen, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { TopicWeightageEditor, TopicWeight } from "./TopicWeightageEditor";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";

interface SyllabusUploadProps {
  onSyllabusAnalyzed: (data: any) => void;
}

export function SyllabusUpload({ onSyllabusAnalyzed }: SyllabusUploadProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [subject, setSubject] = useState("");
  const [numQuestions, setNumQuestions] = useState("10");
  const [difficulty, setDifficulty] = useState("medium");
  const [provider, setProvider] = useState<"gemini" | "openai">("gemini");
  const [timeLimit, setTimeLimit] = useState("30");
  const [isLoading, setIsLoading] = useState(false);
  
  // Topic-based generation state
  const [useTopicWeightage, setUseTopicWeightage] = useState(false);
  const [extractedTopics, setExtractedTopics] = useState<TopicWeight[]>([]);
  const [isExtractingTopics, setIsExtractingTopics] = useState(false);
  const [totalMarks, setTotalMarks] = useState(100);
  const [fileContent, setFileContent] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const validTypes = [
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      
      if (!validTypes.includes(selectedFile.type)) {
        toast.error("Please upload a PDF, TXT, DOC, or DOCX file");
        return;
      }
      
      setFile(selectedFile);
      setExtractedTopics([]); // Reset topics when new file is selected
      toast.success("File selected successfully");
      
      // Pre-read file content
      if (selectedFile.type === "text/plain") {
        const content = await selectedFile.text();
        setFileContent(content);
      } else {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const base64 = ev.target?.result as string;
          setFileContent(base64.split(",")[1]);
        };
        reader.readAsDataURL(selectedFile);
      }
    }
  };

  const extractTopics = async () => {
    if (!file || !subject.trim()) {
      toast.error("Please upload a file and enter a subject");
      return;
    }

    setIsExtractingTopics(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-syllabus", {
        body: {
          fileContent,
          fileName: file.name,
          fileType: file.type,
          subject: subject.trim(),
          provider,
          mode: "extract-topics",
        },
      });

      if (error) throw error;

      if (data.topics && Array.isArray(data.topics)) {
        const topicsWithWeights: TopicWeight[] = data.topics.map((t: any, index: number) => ({
          id: t.id || String(index + 1),
          name: t.name,
          weightage: Math.floor(100 / data.topics.length),
          marks: Math.floor(totalMarks / data.topics.length),
          questionsCount: Math.max(1, Math.floor(parseInt(numQuestions) / data.topics.length)),
        }));
        
        setExtractedTopics(topicsWithWeights);
        toast.success(`Extracted ${topicsWithWeights.length} topics from syllabus`);
      } else {
        throw new Error("No topics found in syllabus");
      }
    } catch (error: any) {
      console.error("Error extracting topics:", error);
      toast.error(error.message || "Failed to extract topics");
    } finally {
      setIsExtractingTopics(false);
    }
  };

  const handleGenerateWithWeightage = async () => {
    if (extractedTopics.length === 0) {
      toast.error("Please extract topics first");
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-syllabus", {
        body: {
          fileContent,
          fileName: file?.name,
          fileType: file?.type,
          subject: subject.trim(),
          difficulty,
          provider,
          timeLimit: parseInt(timeLimit),
          mode: "generate-with-weightage",
          topicsWithWeightage: extractedTopics,
          totalMarks,
        },
      });

      if (error) throw error;

      toast.success("Questions and answers generated successfully!");
      onSyllabusAnalyzed(data);
    } catch (error: any) {
      console.error("Error generating with weightage:", error);
      toast.error(error.message || "Failed to generate questions");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      toast.error("Please upload a syllabus file");
      return;
    }

    if (!subject.trim()) {
      toast.error("Please enter a subject title");
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-syllabus", {
        body: {
          fileContent,
          fileName: file.name,
          fileType: file.type,
          subject: subject.trim(),
          numQuestions: parseInt(numQuestions),
          difficulty,
          provider,
          timeLimit: parseInt(timeLimit),
          mode: "analyze",
        },
      });

      if (error) throw error;

      toast.success("Syllabus analyzed successfully!");
      onSyllabusAnalyzed(data);
    } catch (error: any) {
      console.error("Error analyzing syllabus:", error);
      toast.error(error.message || "Failed to analyze syllabus");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <Card className="p-6 shadow-soft">
          <CollapsibleTrigger asChild>
            <div className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Upload Syllabus</h3>
              </div>
              <Button variant="ghost" size="sm">
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </div>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="mt-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject-title">Subject Title</Label>
                <Input
                  id="subject-title"
                  type="text"
                  placeholder="e.g., Mathematics, Physics, Computer Science"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="syllabus-file">Syllabus File</Label>
                <Input
                  id="syllabus-file"
                  type="file"
                  accept=".pdf,.txt,.doc,.docx"
                  onChange={handleFileChange}
                  className="cursor-pointer"
                />
                <p className="text-xs text-muted-foreground">
                  Accepted formats: PDF, TXT, DOC, DOCX
                </p>
                {file && (
                  <p className="text-sm text-primary font-medium">
                    Selected: {file.name}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ai-provider">AI Provider</Label>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${provider === "gemini" ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                      Gemini
                    </span>
                    <Switch
                      id="ai-provider"
                      checked={provider === "openai"}
                      onCheckedChange={(checked) => setProvider(checked ? "openai" : "gemini")}
                    />
                    <span className={`text-sm ${provider === "openai" ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                      ChatGPT
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="num-questions">Number of Questions</Label>
                  <Input
                    id="num-questions"
                    type="number"
                    min="1"
                    max="50"
                    value={numQuestions}
                    onChange={(e) => setNumQuestions(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="difficulty">Difficulty Level</Label>
                  <Select value={difficulty} onValueChange={setDifficulty}>
                    <SelectTrigger id="difficulty">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="time-limit">Time Limit (minutes)</Label>
                <Select value={timeLimit} onValueChange={setTimeLimit}>
                  <SelectTrigger id="time-limit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                    <SelectItem value="180">3 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Topic Weightage Toggle */}
              <div className="p-4 border rounded-lg bg-muted/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-primary" />
                    <Label htmlFor="use-weightage" className="font-medium">
                      Assign Topic Weightage
                    </Label>
                  </div>
                  <Switch
                    id="use-weightage"
                    checked={useTopicWeightage}
                    onCheckedChange={setUseTopicWeightage}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Extract topics from syllabus and assign custom weightage, marks, and question distribution
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                {useTopicWeightage ? (
                  <Button
                    onClick={extractTopics}
                    disabled={!file || !subject.trim() || isExtractingTopics}
                    className="flex-1"
                    variant="outline"
                    size="lg"
                  >
                    {isExtractingTopics ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Extracting Topics...
                      </>
                    ) : (
                      <>
                        <BookOpen className="mr-2 h-5 w-5" />
                        Extract Topics
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handleAnalyze}
                    disabled={!file || !subject.trim() || isLoading}
                    className="flex-1 bg-gradient-primary"
                    size="lg"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Analyzing Syllabus...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-5 w-5" />
                        Analyze & Generate Questions
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Topic Weightage Editor */}
      {useTopicWeightage && extractedTopics.length > 0 && (
        <TopicWeightageEditor
          topics={extractedTopics}
          onTopicsChange={setExtractedTopics}
          onGenerate={handleGenerateWithWeightage}
          isGenerating={isLoading}
          totalMarks={totalMarks}
          onTotalMarksChange={setTotalMarks}
        />
      )}
    </div>
  );
}
