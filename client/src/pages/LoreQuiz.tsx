import { useState, useEffect, useCallback } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { trpc } from "@/lib/trpc";
import { 
  Brain, 
  Trophy, 
  Star, 
  Zap, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Play,
  RotateCcw,
  Award,
  Target,
  Flame,
  Crown,
  BookOpen,
  Sparkles,
  ChevronRight,
  Calendar,
  Users,
  Medal,
  Search,
  ExternalLink,
  X
} from "lucide-react";

// Ghost avatar component
function GhostAvatar({ size = "md", speaking = false }: { size?: "sm" | "md" | "lg"; speaking?: boolean }) {
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12",
    lg: "w-16 h-16"
  };
  
  return (
    <div className={`${sizeClasses[size]} relative`}>
      <div className={`absolute inset-0 bg-cyan-500/30 rounded-full ${speaking ? 'animate-ping' : ''}`} />
      <div className="relative w-full h-full bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/30">
        <div className="w-2/3 h-2/3 bg-white/90 rounded-full flex items-center justify-center">
          <div className="w-1/2 h-1/2 bg-cyan-500 rounded-full" />
        </div>
      </div>
    </div>
  );
}

// Rank badge component
function RankBadge({ rank }: { rank: string }) {
  const rankColors: Record<string, string> = {
    "Kinderguardian": "bg-gray-500",
    "Lightbearer": "bg-green-500",
    "Risen": "bg-blue-500",
    "Guardian": "bg-purple-500",
    "Veteran": "bg-yellow-500",
    "Lore Scholar": "bg-orange-500",
    "Chronicler": "bg-red-500",
    "Lore Master": "bg-gradient-to-r from-yellow-400 via-red-500 to-purple-500",
  };
  
  return (
    <Badge className={`${rankColors[rank] || 'bg-gray-500'} text-white px-3 py-1`}>
      <Crown className="w-3 h-3 mr-1" />
      {rank}
    </Badge>
  );
}

// Difficulty selector
function DifficultySelector({ 
  value, 
  onChange 
}: { 
  value: "acolyte" | "knight" | "wizard"; 
  onChange: (v: "acolyte" | "knight" | "wizard") => void;
}) {
  const difficulties = [
    { id: "acolyte" as const, name: "Acolyte", desc: "Easy questions, more time", color: "text-green-400", points: "10 pts/question" },
    { id: "knight" as const, name: "Knight", desc: "Moderate difficulty", color: "text-yellow-400", points: "20 pts/question" },
    { id: "wizard" as const, name: "Wizard", desc: "Expert lore knowledge", color: "text-red-400", points: "30 pts/question" },
  ];
  
  return (
    <div className="grid grid-cols-3 gap-3">
      {difficulties.map(d => (
        <button
          key={d.id}
          onClick={() => onChange(d.id)}
          className={`p-4 rounded-lg border-2 transition-all ${
            value === d.id 
              ? 'border-cyan-500 bg-cyan-500/10' 
              : 'border-white/10 hover:border-white/30 bg-white/5'
          }`}
        >
          <div className={`font-bold ${d.color}`}>{d.name}</div>
          <div className="text-xs text-white/60 mt-1">{d.desc}</div>
          <div className="text-xs text-cyan-400 mt-2">{d.points}</div>
        </button>
      ))}
    </div>
  );
}

// Question display component
function QuestionCard({ 
  question, 
  questionNumber, 
  totalQuestions,
  onAnswer,
  timeLeft,
  answered,
  selectedAnswer,
  isCorrect
}: { 
  question: {
    id: string;
    loreEntryId: string;
    category: string;
    type: "multiple_choice" | "true_false" | "fill_blank";
    question: string;
    options: string[];
    correctAnswer: string;
    points: number;
    hint?: string;
  };
  questionNumber: number;
  totalQuestions: number;
  onAnswer: (answer: string) => void;
  timeLeft: number;
  answered: boolean;
  selectedAnswer: string | null;
  isCorrect: boolean | null;
}) {
  const getCategoryIcon = (cat: string) => {
    const icons: Record<string, React.ReactNode> = {
      "The Traveler": <Sparkles className="w-4 h-4" />,
      "Guardians": <Target className="w-4 h-4" />,
      "Weapons": <Zap className="w-4 h-4" />,
      "Raids": <Trophy className="w-4 h-4" />,
      "Characters": <Star className="w-4 h-4" />,
    };
    return icons[cat] || <BookOpen className="w-4 h-4" />;
  };
  
  return (
    <Card className="bg-black/40 border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between mb-4">
          <Badge variant="outline" className="text-cyan-400 border-cyan-400/30">
            {getCategoryIcon(question.category)}
            <span className="ml-1">{question.category}</span>
          </Badge>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-yellow-400 border-yellow-400/30">
              <Star className="w-3 h-3 mr-1" />
              {question.points} pts
            </Badge>
            <div className={`flex items-center gap-1 ${timeLeft <= 10 ? 'text-red-400' : 'text-white/60'}`}>
              <Clock className="w-4 h-4" />
              <span className="font-mono">{timeLeft}s</span>
            </div>
          </div>
        </div>
        <div className="text-sm text-white/40 mb-2">
          Question {questionNumber} of {totalQuestions}
        </div>
        <Progress value={(questionNumber / totalQuestions) * 100} className="h-1 mb-4" />
        <CardTitle className="text-xl text-white leading-relaxed">
          {question.question}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {question.options.map((option, idx) => {
            const isSelected = selectedAnswer === option;
            const isCorrectAnswer = option === question.correctAnswer;
            
            let buttonClass = "w-full p-4 text-left rounded-lg border-2 transition-all ";
            
            if (answered) {
              if (isCorrectAnswer) {
                buttonClass += "border-green-500 bg-green-500/20 text-green-400";
              } else if (isSelected && !isCorrectAnswer) {
                buttonClass += "border-red-500 bg-red-500/20 text-red-400";
              } else {
                buttonClass += "border-white/10 bg-white/5 text-white/40";
              }
            } else {
              buttonClass += isSelected 
                ? "border-cyan-500 bg-cyan-500/10 text-white" 
                : "border-white/10 bg-white/5 text-white hover:border-white/30";
            }
            
            return (
              <button
                key={idx}
                onClick={() => !answered && onAnswer(option)}
                disabled={answered}
                className={buttonClass}
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{option}</span>
                  {answered && isCorrectAnswer && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                  {answered && isSelected && !isCorrectAnswer && <XCircle className="w-5 h-5 text-red-400" />}
                </div>
              </button>
            );
          })}
        </div>
        
        {answered && question.hint && (
          <div className="mt-4 p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
            <div className="flex items-start gap-3">
              <GhostAvatar size="sm" />
              <div>
                <div className="text-sm text-cyan-400 font-medium">Ghost says:</div>
                <div className="text-white/80 text-sm mt-1">{question.hint}</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Results screen
function QuizResults({ 
  results, 
  onPlayAgain,
  onViewLeaderboard
}: { 
  results: {
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    accuracy: string;
    ghostCommentary: string;
    newRank: string;
    totalScore: number;
    streak: number;
  };
  onPlayAgain: () => void;
  onViewLeaderboard: () => void;
}) {
  const getGrade = (accuracy: number) => {
    if (accuracy >= 90) return { grade: "S", color: "text-yellow-400", glow: "shadow-yellow-500/50" };
    if (accuracy >= 80) return { grade: "A", color: "text-green-400", glow: "shadow-green-500/50" };
    if (accuracy >= 70) return { grade: "B", color: "text-cyan-400", glow: "shadow-cyan-500/50" };
    if (accuracy >= 60) return { grade: "C", color: "text-purple-400", glow: "shadow-purple-500/50" };
    if (accuracy >= 50) return { grade: "D", color: "text-orange-400", glow: "shadow-orange-500/50" };
    return { grade: "F", color: "text-red-400", glow: "shadow-red-500/50" };
  };
  
  const accuracy = parseFloat(results.accuracy);
  const { grade, color, glow } = getGrade(accuracy);
  
  return (
    <Card className="bg-black/40 border-white/10">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-6">
          <GhostAvatar size="lg" speaking />
        </div>
        <CardTitle className="text-3xl text-white mb-2">Quiz Complete!</CardTitle>
        <CardDescription className="text-white/60">{results.ghostCommentary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Grade display */}
        <div className="flex justify-center">
          <div className={`w-32 h-32 rounded-full bg-black/60 border-4 ${color} flex items-center justify-center shadow-lg ${glow}`}>
            <span className={`text-6xl font-bold ${color}`}>{grade}</span>
          </div>
        </div>
        
        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-lg p-4 text-center">
            <div className="text-3xl font-bold text-cyan-400">{results.score}</div>
            <div className="text-sm text-white/60">Points Earned</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4 text-center">
            <div className="text-3xl font-bold text-green-400">{results.correctAnswers}/{results.totalQuestions}</div>
            <div className="text-sm text-white/60">Correct Answers</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4 text-center">
            <div className="text-3xl font-bold text-yellow-400">{results.accuracy}%</div>
            <div className="text-sm text-white/60">Accuracy</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4 text-center">
            <div className="text-3xl font-bold text-purple-400">{results.totalScore}</div>
            <div className="text-sm text-white/60">Total Score</div>
          </div>
        </div>
        
        {/* Rank and streak */}
        <div className="flex items-center justify-center gap-4">
          <RankBadge rank={results.newRank} />
          {results.streak > 0 && (
            <Badge className="bg-orange-500 text-white">
              <Flame className="w-3 h-3 mr-1" />
              {results.streak} Perfect Streak
            </Badge>
          )}
        </div>
        
        {/* Actions */}
        <div className="flex gap-3">
          <Button onClick={onPlayAgain} className="flex-1 bg-cyan-600 hover:bg-cyan-700">
            <RotateCcw className="w-4 h-4 mr-2" />
            Play Again
          </Button>
          <Button onClick={onViewLeaderboard} variant="outline" className="flex-1">
            <Trophy className="w-4 h-4 mr-2" />
            Leaderboard
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Leaderboard component
function Leaderboard() {
  const { data: leaderboard, isLoading } = trpc.quiz.getLeaderboard.useQuery({ limit: 10 });
  
  if (isLoading) {
    return (
      <Card className="bg-black/40 border-white/10">
        <CardContent className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full mx-auto" />
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="bg-black/40 border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Trophy className="w-5 h-5 text-yellow-400" />
          Lore Masters Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {leaderboard?.map((entry, idx) => (
            <div 
              key={entry.id}
              className={`flex items-center gap-4 p-3 rounded-lg ${
                idx === 0 ? 'bg-yellow-500/10 border border-yellow-500/30' :
                idx === 1 ? 'bg-gray-400/10 border border-gray-400/30' :
                idx === 2 ? 'bg-orange-500/10 border border-orange-500/30' :
                'bg-white/5'
              }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                idx === 0 ? 'bg-yellow-500 text-black' :
                idx === 1 ? 'bg-gray-400 text-black' :
                idx === 2 ? 'bg-orange-500 text-black' :
                'bg-white/10 text-white'
              }`}>
                {idx + 1}
              </div>
              <div className="flex-1">
                <div className="font-medium text-white">{entry.userName}</div>
                <div className="text-xs text-white/60">{entry.rank}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-cyan-400">{entry.totalScore.toLocaleString()}</div>
                <div className="text-xs text-white/60">{entry.accuracy}% accuracy</div>
              </div>
            </div>
          ))}
          
          {(!leaderboard || leaderboard.length === 0) && (
            <div className="text-center py-8 text-white/60">
              No scores yet. Be the first to play!
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Stats component
function PlayerStats() {
  const { data: stats, isLoading } = trpc.quiz.getStats.useQuery();
  
  if (isLoading || !stats) {
    return (
      <Card className="bg-black/40 border-white/10">
        <CardContent className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full mx-auto" />
        </CardContent>
      </Card>
    );
  }
  
  const accuracy = stats.totalQuestions > 0 
    ? ((stats.totalCorrect / stats.totalQuestions) * 100).toFixed(1) 
    : "0.0";
  
  return (
    <Card className="bg-black/40 border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-white">
            <Award className="w-5 h-5 text-purple-400" />
            Your Stats
          </CardTitle>
          <RankBadge rank={stats.rank} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-2xl font-bold text-cyan-400">{stats.totalScore.toLocaleString()}</div>
            <div className="text-xs text-white/60">Total Score</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-2xl font-bold text-green-400">{stats.totalQuizzes}</div>
            <div className="text-xs text-white/60">Quizzes Completed</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-2xl font-bold text-yellow-400">{accuracy}%</div>
            <div className="text-xs text-white/60">Accuracy</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-2xl font-bold text-orange-400">{stats.longestStreak}</div>
            <div className="text-xs text-white/60">Best Streak</div>
          </div>
        </div>
        
        {stats.highestScore > 0 && (
          <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-purple-400" />
              <span className="text-white/80">Personal Best: <span className="text-purple-400 font-bold">{stats.highestScore}</span> points</span>
            </div>
          </div>
        )}
        
        {/* Difficulty breakdown */}
        <div className="mt-4 space-y-2">
          <div className="text-sm text-white/60 mb-2">Difficulty Breakdown</div>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-green-400 border-green-400/30">
              Acolyte: {stats.acolyteQuizzes}
            </Badge>
            <Badge variant="outline" className="text-yellow-400 border-yellow-400/30">
              Knight: {stats.knightQuizzes}
            </Badge>
            <Badge variant="outline" className="text-red-400 border-red-400/30">
              Wizard: {stats.wizardQuizzes}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Daily Challenge Component
function DailyChallenge({ onViewLoreEntry }: { onViewLoreEntry: (id: string) => void }) {
  const [gameState, setGameState] = useState<"ready" | "playing" | "results">("ready");
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalTimeSpent, setTotalTimeSpent] = useState(0);
  const [submitResult, setSubmitResult] = useState<any>(null);
  
  const { data: challenge, isLoading, refetch } = trpc.quiz.getDailyChallenge.useQuery();
  const { data: leaderboard } = trpc.quiz.getDailyChallengeLeaderboard.useQuery({ limit: 10 });
  const submitChallenge = trpc.quiz.submitDailyChallenge.useMutation();
  
  // Timer effect
  useEffect(() => {
    if (gameState !== "playing" || answered || !challenge) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleAnswer("");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [gameState, answered, currentQuestionIdx]);
  
  const handleStart = () => {
    if (challenge?.alreadyCompleted) return;
    setGameState("playing");
    setCurrentQuestionIdx(0);
    setTimeLeft(challenge?.timeLimit || 30);
    setScore(0);
    setCorrectCount(0);
    setTotalTimeSpent(0);
  };
  
  const handleAnswer = async (answer: string) => {
    if (answered || !challenge) return;
    
    setSelectedAnswer(answer);
    setAnswered(true);
    
    const question = challenge.questions[currentQuestionIdx];
    const correct = answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
    setIsCorrect(correct);
    
    const timeSpent = (challenge.timeLimit || 30) - timeLeft;
    setTotalTimeSpent(prev => prev + timeSpent);
    
    if (correct) {
      setScore(prev => prev + question.points);
      setCorrectCount(prev => prev + 1);
    }
    
    // Auto-advance after 2 seconds
    setTimeout(() => {
      if (currentQuestionIdx < challenge.questions.length - 1) {
        setCurrentQuestionIdx(prev => prev + 1);
        setTimeLeft(challenge.timeLimit || 30);
        setSelectedAnswer(null);
        setAnswered(false);
        setIsCorrect(null);
      } else {
        handleComplete();
      }
    }, 2000);
  };
  
  const handleComplete = async () => {
    if (!challenge) return;
    
    const finalScore = score + (isCorrect ? challenge.questions[currentQuestionIdx]?.points || 0 : 0);
    const finalCorrect = correctCount + (isCorrect ? 1 : 0);
    
    try {
      const result = await submitChallenge.mutateAsync({
        score: finalScore,
        correctAnswers: finalCorrect,
        totalQuestions: challenge.questions.length,
        timeSpent: totalTimeSpent,
      });
      setSubmitResult(result);
      setGameState("results");
      refetch();
    } catch (error) {
      console.error("Failed to submit daily challenge:", error);
      setGameState("results");
    }
  };
  
  if (isLoading) {
    return (
      <Card className="bg-black/40 border-white/10">
        <CardContent className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full mx-auto" />
        </CardContent>
      </Card>
    );
  }
  
  if (!challenge) return null;
  
  return (
    <div className="space-y-6">
      {/* Daily Challenge Card */}
      {gameState === "ready" && (
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-white">
                <Calendar className="w-5 h-5 text-yellow-400" />
                Daily Challenge
              </CardTitle>
              <Badge className="bg-yellow-500 text-black">
                {challenge.date}
              </Badge>
            </div>
            <CardDescription className="text-white/60">
              Same questions for all Guardians. Compete for the top spot!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {challenge.alreadyCompleted ? (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-medium">Completed Today!</span>
                </div>
                <div className="mt-2 text-white/60">
                  Score: <span className="text-cyan-400 font-bold">{challenge.previousScore}</span> | 
                  Correct: <span className="text-green-400">{challenge.previousCorrect}/{challenge.questions.length}</span>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-2xl font-bold text-cyan-400">{challenge.questions.length}</div>
                    <div className="text-xs text-white/60">Questions</div>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-2xl font-bold text-yellow-400 capitalize">{challenge.difficulty}</div>
                    <div className="text-xs text-white/60">Difficulty</div>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-2xl font-bold text-purple-400">{challenge.timeLimit}s</div>
                    <div className="text-xs text-white/60">Per Question</div>
                  </div>
                </div>
                <Button onClick={handleStart} className="w-full bg-yellow-600 hover:bg-yellow-700 h-12">
                  <Play className="w-5 h-5 mr-2" />
                  Start Daily Challenge
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}
      
      {/* Playing state */}
      {gameState === "playing" && challenge.questions[currentQuestionIdx] && (
        <div className="max-w-2xl mx-auto">
          <div className="mb-4 flex items-center justify-between">
            <Badge className="bg-yellow-500 text-black">
              <Calendar className="w-3 h-3 mr-1" />
              Daily Challenge
            </Badge>
            <Badge variant="outline" className="text-cyan-400 border-cyan-400/30">
              Score: {score}
            </Badge>
          </div>
          <QuestionCard
            question={{
              ...challenge.questions[currentQuestionIdx],
              options: challenge.questions[currentQuestionIdx].options || []
            }}
            questionNumber={currentQuestionIdx + 1}
            totalQuestions={challenge.questions.length}
            onAnswer={handleAnswer}
            timeLeft={timeLeft}
            answered={answered}
            selectedAnswer={selectedAnswer}
            isCorrect={isCorrect}
          />
          {answered && (
            <div className="mt-4 text-center">
              <button
                onClick={() => onViewLoreEntry(challenge.questions[currentQuestionIdx].loreEntryId)}
                className="text-cyan-400 hover:text-cyan-300 text-sm flex items-center gap-1 mx-auto"
              >
                <BookOpen className="w-4 h-4" />
                View Lore Entry
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Results state */}
      {gameState === "results" && (
        <Card className="bg-black/40 border-white/10 max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <GhostAvatar size="lg" speaking />
            </div>
            <CardTitle className="text-2xl text-white">Daily Challenge Complete!</CardTitle>
            {submitResult && (
              <CardDescription className="text-white/60">{submitResult.ghostCommentary}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-lg p-4 text-center">
                <div className="text-3xl font-bold text-cyan-400">{score}</div>
                <div className="text-sm text-white/60">Points</div>
              </div>
              <div className="bg-white/5 rounded-lg p-4 text-center">
                <div className="text-3xl font-bold text-green-400">{correctCount}/{challenge.questions.length}</div>
                <div className="text-sm text-white/60">Correct</div>
              </div>
            </div>
            
            {submitResult && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center gap-2">
                  <Medal className="w-5 h-5 text-yellow-400" />
                  <span className="text-white">Rank: <span className="text-yellow-400 font-bold">#{submitResult.rank}</span></span>
                  <span className="text-white/60">of {submitResult.totalParticipants}</span>
                </div>
              </div>
            )}
            
            <Button onClick={() => setGameState("ready")} variant="outline" className="w-full">
              View Leaderboard
            </Button>
          </CardContent>
        </Card>
      )}
      
      {/* Daily Leaderboard */}
      {gameState === "ready" && (
        <Card className="bg-black/40 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Trophy className="w-5 h-5 text-yellow-400" />
              Today's Leaderboard
              {leaderboard && (
                <Badge variant="outline" className="ml-2 text-white/60">
                  <Users className="w-3 h-3 mr-1" />
                  {leaderboard.totalParticipants} participants
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {leaderboard?.leaderboard.map((entry, idx) => (
                <div 
                  key={entry.id}
                  className={`flex items-center gap-4 p-3 rounded-lg ${
                    idx === 0 ? 'bg-yellow-500/10 border border-yellow-500/30' :
                    idx === 1 ? 'bg-gray-400/10 border border-gray-400/30' :
                    idx === 2 ? 'bg-orange-500/10 border border-orange-500/30' :
                    'bg-white/5'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                    idx === 0 ? 'bg-yellow-500 text-black' :
                    idx === 1 ? 'bg-gray-400 text-black' :
                    idx === 2 ? 'bg-orange-500 text-black' :
                    'bg-white/10 text-white'
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-white">{entry.userName}</div>
                    <div className="text-xs text-white/60">{entry.correctAnswers}/10 correct</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-cyan-400">{entry.score}</div>
                    <div className="text-xs text-white/60">{entry.timeSpent}s</div>
                  </div>
                </div>
              ))}
              
              {(!leaderboard?.leaderboard || leaderboard.leaderboard.length === 0) && (
                <div className="text-center py-8 text-white/60">
                  No completions yet today. Be the first!
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Lore Entry Modal Component
function LoreEntryModal({ 
  entryId, 
  isOpen, 
  onClose 
}: { 
  entryId: string | null; 
  isOpen: boolean; 
  onClose: () => void;
}) {
  const { data: entry, isLoading } = trpc.quiz.getLoreEntry.useQuery(
    { id: entryId || "" },
    { enabled: !!entryId && isOpen }
  );
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-white/10 max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            {isLoading ? "Loading..." : entry?.title || "Lore Entry"}
          </DialogTitle>
          {entry && (
            <Badge variant="outline" className="w-fit text-cyan-400 border-cyan-400/30">
              {entry.category}
            </Badge>
          )}
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full" />
            </div>
          ) : entry ? (
            <div className="space-y-4">
              <p className="text-white/80 leading-relaxed whitespace-pre-wrap">{entry.content}</p>
              {(entry as any).keywords && (entry as any).keywords.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <div className="text-sm text-white/40 mb-2">Related Topics</div>
                  <div className="flex flex-wrap gap-2">
                    {((entry as any).keywords as string[]).map((keyword: string, idx: number) => (
                      <Badge key={idx} variant="outline" className="text-white/60 border-white/20">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-white/60">
              Lore entry not found
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Lore Library Browser Component
function LoreLibrary({ onViewEntry }: { onViewEntry: (id: string) => void }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  const { data: categories } = trpc.quiz.getLoreCategories.useQuery();
  const { data: entries, isLoading } = trpc.quiz.getAllLoreEntries.useQuery({
    category: selectedCategory || undefined,
    limit: 500,
  });
  
  const filteredEntries = entries?.filter(entry =>
    searchQuery === "" ||
    entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.content.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  
  return (
    <div className="space-y-4">
      {/* Search and filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <Input
            placeholder="Search lore entries..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/5 border-white/10"
          />
        </div>
        <Select value={selectedCategory || "all"} onValueChange={v => setSelectedCategory(v === "all" ? null : v)}>
          <SelectTrigger className="w-48 bg-white/5 border-white/10">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories?.map(cat => (
              <SelectItem key={cat.name} value={cat.name}>
                {cat.name} ({cat.count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {/* Results count */}
      <div className="text-sm text-white/60">
        {filteredEntries.length} entries found
      </div>
      
      {/* Entries grid */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredEntries.slice(0, 50).map(entry => (
            <button
              key={entry.id}
              onClick={() => onViewEntry(entry.id)}
              className="text-left p-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/30 rounded-lg transition-all group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white group-hover:text-cyan-400 transition-colors">
                    {entry.title}
                  </div>
                  <div className="text-sm text-white/60 line-clamp-2 mt-1">
                    {entry.content.substring(0, 150)}...
                  </div>
                </div>
                <Badge variant="outline" className="text-white/40 border-white/20 shrink-0">
                  {entry.category}
                </Badge>
              </div>
            </button>
          ))}
          
          {filteredEntries.length > 50 && (
            <div className="text-center py-4 text-white/60">
              Showing first 50 results. Refine your search to see more.
            </div>
          )}
          
          {filteredEntries.length === 0 && (
            <div className="text-center py-8 text-white/60">
              No entries found matching your search.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Main Quiz Page
export default function LoreQuiz() {
  const [activeTab, setActiveTab] = useState("play");
  const [gameState, setGameState] = useState<"setup" | "playing" | "results">("setup");
  const [difficulty, setDifficulty] = useState<"acolyte" | "knight" | "wizard">("acolyte");
  const [questionCount, setQuestionCount] = useState(10);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [questions, setQuestions] = useState<any[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [results, setResults] = useState<any>(null);
  
  // Lore modal state
  const [showLoreModal, setShowLoreModal] = useState(false);
  const [selectedLoreEntryId, setSelectedLoreEntryId] = useState<string | null>(null);
  
  const handleViewLoreEntry = (id: string) => {
    setSelectedLoreEntryId(id);
    setShowLoreModal(true);
  };
  
  const startQuiz = trpc.quiz.startQuiz.useMutation();
  const submitAnswer = trpc.quiz.submitAnswer.useMutation();
  const completeQuiz = trpc.quiz.completeQuiz.useMutation();
  
  // Timer effect
  useEffect(() => {
    if (gameState !== "playing" || answered) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Time's up - auto submit wrong answer
          handleAnswer("");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [gameState, answered, currentQuestionIdx]);
  
  const getTimeLimit = useCallback(() => {
    switch (difficulty) {
      case "acolyte": return 45;
      case "knight": return 30;
      case "wizard": return 20;
    }
  }, [difficulty]);
  
  const handleStartQuiz = async () => {
    try {
      const result = await startQuiz.mutateAsync({
        difficulty,
        questionCount,
      });
      
      setSessionId(result.sessionId);
      setQuestions(result.questions);
      setCurrentQuestionIdx(0);
      setTimeLeft(getTimeLimit());
      setGameState("playing");
      setSelectedAnswer(null);
      setAnswered(false);
      setIsCorrect(null);
    } catch (error) {
      console.error("Failed to start quiz:", error);
    }
  };
  
  const handleAnswer = async (answer: string) => {
    if (answered || !sessionId) return;
    
    setSelectedAnswer(answer);
    setAnswered(true);
    
    const question = questions[currentQuestionIdx];
    const correct = answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
    setIsCorrect(correct);
    
    try {
      await submitAnswer.mutateAsync({
        sessionId,
        questionNumber: currentQuestionIdx + 1,
        loreEntryId: question.loreEntryId,
        category: question.category,
        questionType: question.type,
        questionText: question.question,
        correctAnswer: question.correctAnswer,
        userAnswer: answer,
        points: question.points,
        timeSpent: getTimeLimit() - timeLeft,
      });
    } catch (error) {
      console.error("Failed to submit answer:", error);
    }
    
    // Auto-advance after 2 seconds
    setTimeout(() => {
      if (currentQuestionIdx < questions.length - 1) {
        setCurrentQuestionIdx(prev => prev + 1);
        setTimeLeft(getTimeLimit());
        setSelectedAnswer(null);
        setAnswered(false);
        setIsCorrect(null);
      } else {
        handleCompleteQuiz();
      }
    }, 2000);
  };
  
  const handleCompleteQuiz = async () => {
    if (!sessionId) return;
    
    try {
      const result = await completeQuiz.mutateAsync({
        sessionId,
      });
      
      setResults(result);
      setGameState("results");
    } catch (error) {
      console.error("Failed to complete quiz:", error);
    }
  };
  
  const handlePlayAgain = () => {
    setGameState("setup");
    setQuestions([]);
    setSessionId(null);
    setResults(null);
    setCurrentQuestionIdx(0);
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Brain className="w-8 h-8 text-cyan-400" />
              Lore Quiz
            </h1>
            <p className="text-white/60 mt-1">Test your knowledge of Destiny's rich lore</p>
          </div>
          <div className="flex items-center gap-3">
            <GhostAvatar speaking={gameState === "playing"} />
          </div>
        </div>
        
        {/* Lore Entry Modal */}
        <LoreEntryModal
          entryId={selectedLoreEntryId}
          isOpen={showLoreModal}
          onClose={() => { setShowLoreModal(false); setSelectedLoreEntryId(null); }}
        />
        
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-black/40 border border-white/10">
            <TabsTrigger value="play" className="data-[state=active]:bg-cyan-600">
              <Play className="w-4 h-4 mr-2" />
              Play
            </TabsTrigger>
            <TabsTrigger value="daily" className="data-[state=active]:bg-yellow-600">
              <Calendar className="w-4 h-4 mr-2" />
              Daily
            </TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-cyan-600">
              <Award className="w-4 h-4 mr-2" />
              Stats
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="data-[state=active]:bg-cyan-600">
              <Trophy className="w-4 h-4 mr-2" />
              Leaderboard
            </TabsTrigger>
            <TabsTrigger value="library" className="data-[state=active]:bg-purple-600">
              <BookOpen className="w-4 h-4 mr-2" />
              Library
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="play" className="mt-6">
            {gameState === "setup" && (
              <Card className="bg-black/40 border-white/10 max-w-2xl mx-auto">
                <CardHeader className="text-center">
                  <div className="flex justify-center mb-4">
                    <GhostAvatar size="lg" />
                  </div>
                  <CardTitle className="text-2xl text-white">Ready to test your lore knowledge, Guardian?</CardTitle>
                  <CardDescription className="text-white/60">
                    Choose your difficulty and question count to begin
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="text-sm text-white/60 mb-2 block">Difficulty</label>
                    <DifficultySelector value={difficulty} onChange={setDifficulty} />
                  </div>
                  
                  <div>
                    <label className="text-sm text-white/60 mb-2 block">Number of Questions</label>
                    <Select value={questionCount.toString()} onValueChange={v => setQuestionCount(parseInt(v))}>
                      <SelectTrigger className="bg-white/5 border-white/10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 Questions (Quick)</SelectItem>
                        <SelectItem value="10">10 Questions (Standard)</SelectItem>
                        <SelectItem value="15">15 Questions (Extended)</SelectItem>
                        <SelectItem value="25">25 Questions (Marathon)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Button 
                    onClick={handleStartQuiz} 
                    className="w-full bg-cyan-600 hover:bg-cyan-700 h-12 text-lg"
                    disabled={startQuiz.isPending}
                  >
                    {startQuiz.isPending ? (
                      <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <>
                        <Play className="w-5 h-5 mr-2" />
                        Start Quiz
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
            
            {gameState === "playing" && questions[currentQuestionIdx] && (
              <div className="max-w-2xl mx-auto">
                <QuestionCard
                  question={questions[currentQuestionIdx]}
                  questionNumber={currentQuestionIdx + 1}
                  totalQuestions={questions.length}
                  onAnswer={handleAnswer}
                  timeLeft={timeLeft}
                  answered={answered}
                  selectedAnswer={selectedAnswer}
                  isCorrect={isCorrect}
                />
              </div>
            )}
            
            {gameState === "results" && results && (
              <div className="max-w-2xl mx-auto">
                <QuizResults
                  results={results}
                  onPlayAgain={handlePlayAgain}
                  onViewLeaderboard={() => setActiveTab("leaderboard")}
                />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="stats" className="mt-6">
            <div className="max-w-2xl mx-auto">
              <PlayerStats />
            </div>
          </TabsContent>
          
          <TabsContent value="leaderboard" className="mt-6">
            <div className="max-w-2xl mx-auto">
              <Leaderboard />
            </div>
          </TabsContent>
          
          <TabsContent value="daily" className="mt-6">
            <div className="max-w-3xl mx-auto">
              <DailyChallenge onViewLoreEntry={handleViewLoreEntry} />
            </div>
          </TabsContent>
          
          <TabsContent value="library" className="mt-6">
            <div className="max-w-4xl mx-auto">
              <Card className="bg-black/40 border-white/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <BookOpen className="w-5 h-5 text-purple-400" />
                    Lore Library
                  </CardTitle>
                  <CardDescription className="text-white/60">
                    Browse all 206 lore entries in the Ghost's knowledge base
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <LoreLibrary onViewEntry={handleViewLoreEntry} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
