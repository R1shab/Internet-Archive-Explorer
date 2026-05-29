import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Loader2, Search, ArrowRight, User, HelpCircle } from "lucide-react";
import { ChatMessage } from "../types";

interface AILibrarianProps {
  onExecuteSearch: (query: string, mediatype?: string) => void;
}

export default function AILibrarian({ onExecuteSearch }: AILibrarianProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: "Welcome, fellow preservationist! I am your AI Curator and Librarian. Together, we can unlock the millions of books, audio records, home videos, software, and images stored in the Internet Archive.\n\nTell me what you are interested in (e.g. \"*scary stories from the 1940s*\", \"*old space telemetry*\", \"*early jazz or blues*\", \"*vintage arcade software*\") and I'll explain their history and generate direct search links for you!",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText("");
    setIsLoading(true);

    try {
      // Map history to server format
      const chatHistory = messages.map(msg => ({
        role: msg.role,
        text: msg.text
      }));

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userMessage.text,
          chatHistory: chatHistory
        })
      });

      if (!res.ok) {
        throw new Error("Failed to get response from AI Librarian");
      }

      const data = await res.json();
      
      const responseMessage: ChatMessage = {
        id: `model-${Date.now()}`,
        role: "model",
        text: data.text,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, responseMessage]);
    } catch (err: any) {
      console.error(err);
      setMessages(prev => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "model",
          text: "I apologize, but I encountered an error connecting to the archive catalog. Please double-check your connection and try again.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Help suggestions
  const suggestions = [
    "Find classic 1950s sci-fi movies",
    "Show me early MS-DOS strategy games",
    "Recommend rare ghost stories and Gothic books",
    "Introduce old synthesizer recordings"
  ];

  // Regexp matching [Label](execute-search:query) or similar
  const renderMessageContent = (text: string) => {
    const parts = [];
    // Regex matches [Label](execute-search:query) or [Label](execute-search:query:mediatype)
    const regex = /\[([^\[\]]+)\]\(execute-search:([^)]+)\)/g;
    
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const matchIndex = match.index;
      
      // Push literal text before link
      if (matchIndex > lastIndex) {
        parts.push(<span key={`text-${lastIndex}`} className="whitespace-pre-wrap">{text.substring(lastIndex, matchIndex)}</span>);
      }

      const label = match[1];
      const searchTarget = match[2];
      
      // Support nested mediatype separator if written as "query:mediatype" or just "query"
      let query = searchTarget;
      let mediatype = "all";
      if (searchTarget.includes(":")) {
        const colonIndex = searchTarget.indexOf(":");
        query = searchTarget.substring(0, colonIndex);
        mediatype = searchTarget.substring(colonIndex + 1);
      }

      parts.push(
        <button
          key={`btn-${matchIndex}`}
          onClick={() => onExecuteSearch(query, mediatype)}
          className="inline-flex items-center gap-1.5 px-3 py-1 my-1 mx-1 text-sm bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-medium rounded-full transition-all duration-150 transform hover:-translate-y-0.5 active:translate-y-0 shadow-xs cursor-pointer group"
          title={`Search for "${query}"`}
        >
          <Search className="w-3.5 h-3.5 text-amber-700" />
          <span>{label}</span>
          <ArrowRight className="w-3 h-3 text-amber-600 transition-transform group-hover:translate-x-0.5" />
        </button>
      );

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(<span key={`text-${lastIndex}`} className="whitespace-pre-wrap">{text.substring(lastIndex)}</span>);
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <div id="ai_librarian_container" className="flex flex-col h-[calc(100vh-12rem)] md:h-[calc(100vh-10rem)] max-w-4xl mx-auto rounded-2xl border border-stone-200 bg-white shadow-xs overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="px-6 py-4 border-b border-stone-100 bg-stone-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-bold text-stone-900 leading-none">AI Archive Curator</h2>
            <p className="text-xs text-stone-500 mt-1">preservation expert & catalog guide</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-full font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
          <span>Curator Active</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {messages.map((message) => {
          const isModel = message.role === "model";
          return (
            <div
              key={message.id}
              className={`flex gap-3 max-w-[85%] ${isModel ? "self-start" : "ml-auto flex-row-reverse"}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 select-none ${
                isModel ? "bg-amber-100 text-amber-800" : "bg-stone-800 text-stone-100"
              }`}>
                {isModel ? <Sparkles className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className="space-y-1">
                <div className={`px-4 py-3 rounded-2xl text-stone-800 leading-relaxed ${
                  isModel 
                    ? "bg-stone-50 rounded-tl-sm border border-stone-100/60 font-sans" 
                    : "bg-stone-100 rounded-tr-sm font-sans"
                }`}>
                  {renderMessageContent(message.text)}
                </div>
                <div className={`text-[10px] text-stone-400 font-mono ${isModel ? "pl-1" : "text-right pr-1"}`}>
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}
        {isLoading && (
          <div className="flex gap-3 max-w-[85%] self-start animate-pulse">
            <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-700 shrink-0">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="px-4 py-3 rounded-2xl bg-stone-50 rounded-tl-sm border border-stone-100/60 text-stone-500 text-sm flex items-center gap-2">
              <span>Examining catalog archives...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Suggestions Helper */}
      {messages.length === 1 && (
        <div className="px-6 py-3 bg-stone-50/50 border-t border-stone-100">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-600 mb-2">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Try asking me prompts like:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => setInputText(s)}
                className="text-xs px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 rounded-lg transition-all duration-150 cursor-pointer shadow-2xs hover:border-stone-300"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Footer Input */}
      <form onSubmit={handleSend} className="p-4 bg-white border-t border-stone-100 flex items-center gap-3">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask the Curator (e.g. Find 1920s jazz concerts or retro console software)..."
          className="flex-1 px-4 py-3 bg-stone-50 focus:bg-white text-stone-800 text-sm rounded-xl border border-stone-200 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all duration-200 outline-hidden"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className="p-3 bg-amber-800 hover:bg-amber-900 focus:ring-2 focus:ring-amber-500/20 text-white rounded-xl transition-all duration-150 shrink-0 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
        >
          <Send className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </form>
    </div>
  );
}
