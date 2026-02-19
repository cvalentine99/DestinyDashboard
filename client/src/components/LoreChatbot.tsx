import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { MessageSquare, X, Send, Loader2, Sparkles, BookOpen, RefreshCw, ChevronDown } from "lucide-react";
import { Streamdown } from "streamdown";
import { nanoid } from "nanoid";

// Ghost icon SVG - Destiny 2 style
const GhostIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="currentColor">
    <circle cx="50" cy="50" r="35" />
    <circle cx="50" cy="50" r="25" fill="oklch(0.12 0.02 250)" />
    <circle cx="50" cy="50" r="15" />
    <path d="M50 15 L55 30 L50 25 L45 30 Z" />
    <path d="M85 50 L70 55 L75 50 L70 45 Z" />
    <path d="M50 85 L45 70 L50 75 L55 70 Z" />
    <path d="M15 50 L30 45 L25 50 L30 55 Z" />
  </svg>
);

// Animated Ghost icon for loading
const AnimatedGhostIcon = () => (
  <div className="relative">
    <GhostIcon className="w-5 h-5 animate-pulse" />
    <div className="absolute inset-0 animate-ping opacity-30">
      <GhostIcon className="w-5 h-5" />
    </div>
  </div>
);

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: { title: string; category: string }[];
  timestamp?: Date;
}

// Suggested questions for quick access
const suggestedQuestions = [
  "Who is the Witness?",
  "Tell me about Gjallarhorn",
  "What are the Books of Sorrow?",
  "Who is Saint-14?",
  "What is the Vault of Glass?",
  "Tell me about the Traveler",
  "Who are The Nine?",
  "What is Stasis?",
];

export default function LoreChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sessionId] = useState(() => nanoid());
  const [showSuggestions, setShowSuggestions] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { isAuthenticated } = useAuth();
  
  const chatMutation = trpc.lore.chat.useMutation({
    onSuccess: (data) => {
      setMessages(prev => [...prev, {
        id: nanoid(),
        role: "assistant",
        content: data.message,
        sources: data.sources,
        timestamp: new Date(),
      }]);
      setShowSuggestions(false);
    },
    onError: () => {
      setMessages(prev => [...prev, {
        id: nanoid(),
        role: "assistant",
        content: "I'm having trouble accessing my memory banks, Guardian. The Darkness may be interfering with my connection. Please try again.",
        timestamp: new Date(),
      }]);
    },
  });

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages, chatMutation.isPending]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSend = (messageText?: string) => {
    const text = messageText || input.trim();
    if (!text || chatMutation.isPending) return;
    
    const userMessage: Message = {
      id: nanoid(),
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    chatMutation.mutate({ message: text, sessionId });
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setShowSuggestions(true);
  };

  const handleSuggestedQuestion = (question: string) => {
    handleSend(question);
  };

  // Welcome message
  const welcomeMessage = `Greetings, Guardian. I am your Ghost, keeper of Destiny's vast lore and history.

I have access to **80+ lore entries** covering:

• **The Traveler**, Light, and Guardian classes
• **The Darkness**, the Witness, and their Disciples
• **Enemy races**: Hive, Fallen, Vex, Cabal, Taken
• **Raids & Dungeons**: Vault of Glass, King's Fall, Last Wish
• **Exotic weapons**: Gjallarhorn, Thorn, Ace of Spades
• **Key characters**: Zavala, Ikora, Cayde-6, Eris Morn
• **Subclasses**: Solar, Arc, Void, Stasis, Strand, Prismatic

What would you like to know, Guardian?`;

  return (
    <>
      {/* Chat Toggle Button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg transition-all duration-300 hover:scale-110 ${
          isOpen 
            ? "bg-destructive hover:bg-destructive/90" 
            : "bg-primary hover:bg-primary/90"
        }`}
        style={{
          boxShadow: isOpen 
            ? "0 0 25px oklch(0.55 0.22 25 / 0.5)" 
            : "0 0 25px oklch(0.72 0.15 185 / 0.5)",
        }}
        aria-label={isOpen ? "Close chat" : "Open Ghost lore assistant"}
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <GhostIcon />
        )}
      </Button>

      {/* Notification badge when closed */}
      {!isOpen && (
        <div className="fixed bottom-[4.5rem] right-6 z-50 pointer-events-none">
          <Badge 
            variant="secondary" 
            className="bg-secondary/90 text-secondary-foreground text-xs animate-bounce"
          >
            Ask Ghost
          </Badge>
        </div>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <Card 
          className="fixed bottom-24 right-6 z-50 w-[400px] max-w-[calc(100vw-3rem)] shadow-2xl border-primary/30 overflow-hidden"
          style={{
            background: "linear-gradient(145deg, oklch(0.14 0.02 250) 0%, oklch(0.10 0.02 250) 100%)",
            boxShadow: "0 0 50px oklch(0.72 0.15 185 / 0.25), inset 0 1px 0 oklch(1 0 0 / 0.05)",
            maxHeight: "min(600px, calc(100vh - 8rem))",
          }}
        >
          {/* Header */}
          <CardHeader className="pb-3 border-b border-primary/20 bg-gradient-to-r from-primary/10 to-transparent">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary ring-2 ring-primary/30">
                    <GhostIcon className="w-6 h-6" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                </div>
                <div>
                  <span className="text-lg font-bold bg-gradient-to-r from-primary to-cyan-400 bg-clip-text text-transparent">
                    Ghost
                  </span>
                  <span className="text-xs text-muted-foreground block tracking-widest uppercase">
                    Lore Assistant
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    onClick={handleClearChat}
                    title="Clear chat"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => setIsOpen(false)}
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          
          <CardContent className="p-0 flex flex-col" style={{ height: "calc(min(600px, calc(100vh - 8rem)) - 80px)" }}>
            {/* Messages Area */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              {/* Welcome Message */}
              {messages.length === 0 && (
                <div className="mb-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                      <GhostIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 bg-gradient-to-br from-muted/60 to-muted/30 rounded-lg rounded-tl-none p-3 text-sm border border-border/50">
                      <Streamdown>{welcomeMessage}</Streamdown>
                    </div>
                  </div>
                </div>
              )}

              {/* Suggested Questions */}
              {messages.length === 0 && showSuggestions && (
                <div className="mb-4 pl-11">
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    Quick questions:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestedQuestions.slice(0, 4).map((question) => (
                      <Button
                        key={question}
                        variant="outline"
                        size="sm"
                        className="text-xs h-7 bg-background/50 hover:bg-primary/20 hover:border-primary/50 transition-colors"
                        onClick={() => handleSuggestedQuestion(question)}
                        disabled={chatMutation.isPending}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              {messages.map((message) => (
                <div key={message.id} className="mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className={`flex items-start gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      message.role === "user" 
                        ? "bg-secondary/30 text-secondary ring-1 ring-secondary/30" 
                        : "bg-primary/20 text-primary ring-1 ring-primary/30"
                    }`}>
                      {message.role === "user" ? (
                        <Sparkles className="h-4 w-4" />
                      ) : (
                        <GhostIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className={`flex-1 rounded-lg p-3 text-sm ${
                      message.role === "user" 
                        ? "bg-secondary/20 text-foreground rounded-tr-none border border-secondary/20" 
                        : "bg-gradient-to-br from-muted/60 to-muted/30 rounded-tl-none border border-border/50"
                    }`}>
                      <Streamdown>{message.content}</Streamdown>
                      
                      {/* Sources */}
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-border/30">
                          <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                            <BookOpen className="h-3 w-3" />
                            Sources:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {message.sources.map((source, idx) => (
                              <Badge 
                                key={idx} 
                                variant="outline" 
                                className="text-xs bg-background/50 border-primary/30"
                              >
                                {source.title}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Loading indicator */}
              {chatMutation.isPending && (
                <div className="flex items-start gap-3 mb-4 animate-in fade-in duration-200">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary ring-1 ring-primary/30">
                    <AnimatedGhostIcon />
                  </div>
                  <div className="flex-1 bg-gradient-to-br from-muted/60 to-muted/30 rounded-lg rounded-tl-none p-3 border border-border/50">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="animate-pulse">Searching the Ishtar Collective archives...</span>
                    </div>
                  </div>
                </div>
              )}
            </ScrollArea>

            {/* Input Area */}
            <div className="p-4 border-t border-border/50 bg-gradient-to-t from-background/50 to-transparent">
              {isAuthenticated ? (
                <div className="flex gap-2">
                  <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about Destiny lore..."
                    className="flex-1 bg-background/80 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                    disabled={chatMutation.isPending}
                  />
                  <Button 
                    onClick={() => handleSend()} 
                    disabled={!input.trim() || chatMutation.isPending}
                    className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="text-center py-2">
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <span>Sign in to chat with Ghost</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
