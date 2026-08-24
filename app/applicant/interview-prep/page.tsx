"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { 
  MessageSquare, 
  Play, 
  Mic, 
  Video,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  BookOpen,
  Target,
  Users,
  Briefcase
} from "lucide-react"

const interviewCategories = [
  {
    id: "behavioral",
    title: "Behavioral Questions",
    description: "Practice STAR method responses for common behavioral questions",
    icon: Users,
    questions: 25,
    duration: "30 min"
  },
  {
    id: "technical",
    title: "Technical Interview",
    description: "Role-specific technical questions and problem-solving",
    icon: Target,
    questions: 30,
    duration: "45 min"
  },
  {
    id: "situational",
    title: "Situational Questions",
    description: "How you would handle specific workplace scenarios",
    icon: Briefcase,
    questions: 20,
    duration: "25 min"
  },
  {
    id: "general",
    title: "General Questions",
    description: "Common interview questions like 'Tell me about yourself'",
    icon: MessageSquare,
    questions: 15,
    duration: "20 min"
  }
]

const practiceQuestions = [
  {
    category: "Behavioral",
    question: "Tell me about a time when you had to deal with a difficult team member.",
    tips: ["Use the STAR method", "Focus on resolution", "Highlight what you learned"]
  },
  {
    category: "Technical",
    question: "Describe a challenging project you worked on and how you approached it.",
    tips: ["Be specific about technologies", "Explain your decision-making", "Discuss outcomes"]
  },
  {
    category: "Situational",
    question: "How would you handle a situation where you disagree with your manager?",
    tips: ["Show professionalism", "Focus on communication", "Demonstrate flexibility"]
  },
  {
    category: "General",
    question: "What are your greatest strengths and weaknesses?",
    tips: ["Be honest but strategic", "Show self-awareness", "Mention improvement efforts"]
  }
]

export default function InterviewPrepPage() {
  const router = useRouter()
  const { currentUser } = useUser()
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [userAnswer, setUserAnswer] = useState("")
  const [showFeedback, setShowFeedback] = useState(false)
  const [isRecording, setIsRecording] = useState(false)

  useEffect(() => {
  }, [currentUser, router])

  const handleStartPractice = (categoryId: string) => {
    setSelectedCategory(categoryId)
    setCurrentQuestion(0)
    setUserAnswer("")
    setShowFeedback(false)
  }

  const handleSubmitAnswer = () => {
    setShowFeedback(true)
  }

  const handleNextQuestion = () => {
    setCurrentQuestion(prev => (prev + 1) % practiceQuestions.length)
    setUserAnswer("")
    setShowFeedback(false)
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader type="applicant" />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Interview Prep</h1>
          <p className="text-muted-foreground">
            Practice with AI-powered mock interviews and improve your interview skills
          </p>
        </div>

        {!selectedCategory ? (
          <>
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">0</p>
                  <p className="text-sm text-muted-foreground">Sessions Completed</p>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">0</p>
                  <p className="text-sm text-muted-foreground">Questions Practiced</p>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">-</p>
                  <p className="text-sm text-muted-foreground">Avg. Score</p>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">0h</p>
                  <p className="text-sm text-muted-foreground">Total Practice Time</p>
                </CardContent>
              </Card>
            </div>

            {/* Interview Categories */}
            <h2 className="text-xl font-semibold text-foreground mb-4">Choose Practice Category</h2>
            <div className="grid md:grid-cols-2 gap-4 mb-8">
              {interviewCategories.map((category) => {
                const Icon = category.icon
                return (
                  <Card 
                    key={category.id} 
                    className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer"
                    onClick={() => handleStartPractice(category.id)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Icon className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground mb-1">{category.title}</h3>
                          <p className="text-sm text-muted-foreground mb-3">{category.description}</p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <BookOpen className="w-3 h-3" />
                              {category.questions} questions
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {category.duration}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Mock Interview */}
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center">
                      <Video className="w-7 h-7 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-1">Full Mock Interview</h3>
                      <p className="text-sm text-muted-foreground">
                        Experience a complete interview simulation with AI feedback
                      </p>
                    </div>
                  </div>
                  <Button className="gap-2">
                    <Play className="w-4 h-4" />
                    Start Mock Interview
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          /* Practice Session */
          <div className="max-w-3xl mx-auto">
            <Button 
              variant="ghost" 
              className="mb-6"
              onClick={() => setSelectedCategory(null)}
            >
              Back to Categories
            </Button>

            <Card className="bg-card border-border mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardDescription>Question {currentQuestion + 1} of {practiceQuestions.length}</CardDescription>
                    <CardTitle className="text-foreground mt-2">
                      {practiceQuestions[currentQuestion].question}
                    </CardTitle>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                    {practiceQuestions[currentQuestion].category}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-secondary/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      Tips for answering
                    </h4>
                    <ul className="space-y-1">
                      {practiceQuestions[currentQuestion].tips.map((tip, index) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-primary" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Your Answer</label>
                    <Textarea
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      placeholder="Type your answer here or use voice recording..."
                      className="bg-input border-border text-foreground min-h-[150px]"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <Button 
                      variant="outline" 
                      className="gap-2"
                      onClick={() => setIsRecording(!isRecording)}
                    >
                      <Mic className={`w-4 h-4 ${isRecording ? "text-destructive" : ""}`} />
                      {isRecording ? "Stop Recording" : "Voice Answer"}
                    </Button>
                    
                    {!showFeedback ? (
                      <Button 
                        onClick={handleSubmitAnswer}
                        disabled={!userAnswer.trim()}
                        className="flex-1"
                      >
                        Submit Answer
                      </Button>
                    ) : (
                      <Button 
                        onClick={handleNextQuestion}
                        className="flex-1 gap-2"
                      >
                        Next Question <ArrowRight className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {showFeedback && (
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" />
                    AI Feedback
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 bg-success/10 rounded-lg">
                      <CheckCircle2 className="w-8 h-8 text-success" />
                      <div>
                        <p className="font-medium text-foreground">Good structure!</p>
                        <p className="text-sm text-muted-foreground">
                          Your answer shows a clear understanding of the question.
                        </p>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium text-foreground mb-2">Suggestions for improvement:</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li className="flex items-start gap-2">
                          <span className="text-primary">1.</span>
                          Consider adding more specific examples from your experience.
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-primary">2.</span>
                          Quantify your achievements where possible.
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-primary">3.</span>
                          End with a strong conclusion that ties back to the role.
                        </li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
