import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { Badge } from "./ui/badge";
import { Loader2, Sparkles, BookOpen, Scale, Hash } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";

export interface TopicWeight {
  id: string;
  name: string;
  weightage: number;
  marks: number;
  questionsCount: number;
}

interface TopicWeightageEditorProps {
  topics: TopicWeight[];
  onTopicsChange: (topics: TopicWeight[]) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  totalMarks: number;
  onTotalMarksChange: (marks: number) => void;
}

export function TopicWeightageEditor({
  topics,
  onTopicsChange,
  onGenerate,
  isGenerating,
  totalMarks,
  onTotalMarksChange,
}: TopicWeightageEditorProps) {
  const totalWeightage = topics.reduce((sum, t) => sum + t.weightage, 0);
  const totalQuestions = topics.reduce((sum, t) => sum + t.questionsCount, 0);

  const handleWeightageChange = (id: string, value: number) => {
    const updated = topics.map((t) =>
      t.id === id
        ? {
            ...t,
            weightage: value,
            marks: Math.round((value / 100) * totalMarks),
          }
        : t
    );
    onTopicsChange(updated);
  };

  const handleQuestionsChange = (id: string, value: number) => {
    const updated = topics.map((t) =>
      t.id === id ? { ...t, questionsCount: Math.max(0, value) } : t
    );
    onTopicsChange(updated);
  };

  const handleMarksChange = (id: string, value: number) => {
    const updated = topics.map((t) =>
      t.id === id
        ? {
            ...t,
            marks: Math.max(0, value),
            weightage: Math.round((value / totalMarks) * 100),
          }
        : t
    );
    onTopicsChange(updated);
  };

  const distributeEvenly = () => {
    const evenWeight = Math.floor(100 / topics.length);
    const remainder = 100 - evenWeight * topics.length;
    const updated = topics.map((t, i) => ({
      ...t,
      weightage: evenWeight + (i < remainder ? 1 : 0),
      marks: Math.round(((evenWeight + (i < remainder ? 1 : 0)) / 100) * totalMarks),
      questionsCount: Math.max(1, Math.round(totalQuestions / topics.length)),
    }));
    onTopicsChange(updated);
  };

  return (
    <Card className="p-6 shadow-soft">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Assign Topic Weightage</h3>
        </div>
        <Button variant="outline" size="sm" onClick={distributeEvenly}>
          Distribute Evenly
        </Button>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="total-marks">Total Marks</Label>
          <Input
            id="total-marks"
            type="number"
            min={1}
            value={totalMarks}
            onChange={(e) => onTotalMarksChange(parseInt(e.target.value) || 100)}
          />
        </div>
        <div className="flex items-end">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Total Weightage</p>
            <Badge
              variant={totalWeightage === 100 ? "default" : "destructive"}
              className="text-sm"
            >
              {totalWeightage}%
            </Badge>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[300px] pr-4">
        <div className="space-y-4">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className="p-4 border rounded-lg bg-muted/30 space-y-3"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <span className="font-medium">{topic.name}</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs flex items-center gap-1">
                    <Scale className="h-3 w-3" /> Weightage
                  </Label>
                  <div className="flex items-center gap-2">
                    <Slider
                      value={[topic.weightage]}
                      onValueChange={([v]) => handleWeightageChange(topic.id, v)}
                      max={100}
                      step={1}
                      className="flex-1"
                    />
                    <span className="text-sm font-medium w-10 text-right">
                      {topic.weightage}%
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs flex items-center gap-1">
                    <Hash className="h-3 w-3" /> Marks
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={topic.marks}
                    onChange={(e) =>
                      handleMarksChange(topic.id, parseInt(e.target.value) || 0)
                    }
                    className="h-8"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Questions
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={topic.questionsCount}
                    onChange={(e) =>
                      handleQuestionsChange(topic.id, parseInt(e.target.value) || 0)
                    }
                    className="h-8"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <div className="mt-4 pt-4 border-t">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm text-muted-foreground">
            Total: {totalQuestions} questions, {totalMarks} marks
          </div>
          {totalWeightage !== 100 && (
            <p className="text-sm text-destructive">
              Weightage must equal 100%
            </p>
          )}
        </div>
        <Button
          onClick={onGenerate}
          disabled={isGenerating || totalWeightage !== 100 || totalQuestions === 0}
          className="w-full bg-gradient-primary"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Generating Questions & Answers...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate Questions with Answers
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
