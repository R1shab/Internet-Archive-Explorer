import React, { useState } from "react";
import { 
  Layers, Search, Clock, Sparkles, BookOpen, Film, Music, Gamepad2, 
  HelpCircle, ShieldAlert, Library, ScrollText, Github, Globe
} from "lucide-react";
import ArchiveSearch from "./components/ArchiveSearch";
import WaybackMachine from "./components/WaybackMachine";
import AILibrarian from "./components/AILibrarian";

export default function App() {
  const [activeTab, setActiveTab] = useState<"search" | "wayback" | "librarian">("search");
  
  // States to bridge search queries from the AI assistant
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMediatype, setSearchMediatype] = useState("all");
  const [selectQueryTrigger, setSelectQueryTrigger] = useState(0);

  // Trigger from librarian
  const handleExecuteSearch = (query: string, mediatype: string = "all") => {
    setSearchQuery(query);
    setSearchMediatype(mediatype);
    setSelectQueryTrigger(prev => prev + 1);
    setActiveTab("search");
  };

  return (
    <div id="application_root" className="min-h-screen bg-[#FCFBF7] text-[#1A1A1A] pb-16 transition-colors duration-200">
      
      {/* Editorial Decorative Top Border */}
      <div className="h-1.5 bg-[#1A1A1A] w-full"></div>

      {/* Visual Navigation Header: Editorial Newspaper Masthead */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 border-b-2 border-[#1A1A1A]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          
          {/* Brand/Logo & Slogan */}
          <div className="space-y-2 max-w-lg">
            <span className="editorial-tag text-[10px] md:text-xs opacity-80 block tracking-widest text-[#1A1A1A]">
              ✦ Universal Access to All Knowledge ✦
            </span>
            <div className="flex items-center gap-3">
              <Library className="w-8 h-8 text-[#1A1A1A] shrink-0" />
              <h1 className="font-serif text-3xl md:text-5xl font-extrabold tracking-tight text-[#1A1A1A] uppercase leading-none">
                The Archive
              </h1>
            </div>
            <p className="font-serif italic text-xs text-stone-600 mt-1 select-none">
              A curated gateway to explore centuries of digital cultural heritage.
            </p>
          </div>

          {/* Historical Est and Collections Badge */}
          <div className="text-left md:text-right space-y-2 shrink-0">
            <span className="font-serif italic text-sm md:text-base text-stone-700 block">
              EST. 1996 &mdash; San Francisco, CA
            </span>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold select-none font-sans justify-start md:justify-end">
              <span className="editorial-tag text-[10px] opacity-60">Books</span>
              <span className="text-stone-300">•</span>
              <span className="editorial-tag text-[10px] opacity-60">Video</span>
              <span className="text-stone-300">•</span>
              <span className="editorial-tag text-[10px] opacity-60">Audio</span>
              <span className="text-stone-300">•</span>
              <span className="editorial-tag text-[10px] opacity-60">Software</span>
            </div>
          </div>

        </div>

        {/* Tab Selection Row formatted as vintage publication categories */}
        <div className="mt-8 pt-4 border-t border-stone-200 flex flex-col md:flex-row justify-between items-center gap-4">
          <nav className="flex flex-wrap items-center gap-1 bg-[#F4F1EA] p-1 border border-[#1A1A1A]/80 shadow-xs">
            {[
              { id: "search", label: "Media Search", icon: Search, desc: "Explore files & play audio" },
              { id: "wayback", label: "Wayback Tracker", icon: Clock, desc: "Track historical websites" },
              { id: "librarian", label: "AI Curator Chat", icon: Sparkles, desc: "Interactive curation assistant" }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-bold transition-all duration-150 cursor-pointer ${
                    isActive 
                      ? "bg-[#1A1A1A] text-[#FCFBF7] shadow-sm"
                      : "bg-transparent text-[#1A1A1A] hover:bg-white/80"
                  }`}
                  title={tab.desc}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="editorial-tag text-[10.5px]">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <span className="text-[10px] uppercase font-mono text-stone-400">
            Current catalog search granularity index: 24 items / page
          </span>
        </div>
      </header>

      {/* Main Pages Frame */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 shrink-0">
        
        {/* Search View */}
        {activeTab === "search" && (
          <div className="space-y-6">
            <div className="space-y-1.5 pl-1 border-l-3 border-[#1A1A1A] py-1">
              <h2 className="font-serif text-xl md:text-3xl font-bold tracking-tight text-[#1A1A1A]">
                Explore Public Domain Collections
              </h2>
              <p className="text-xs text-stone-500 leading-relaxed font-sans max-w-2xl">
                 Access and download millions of free books, movie soundtracks, concert tapes, older arcade console software, and historical metadata repositories compiled worldwide.
              </p>
            </div>
            
            <ArchiveSearch 
              initialQuery={searchQuery} 
              initialMediatype={searchMediatype} 
              onSelectQueryTrigger={selectQueryTrigger}
            />
          </div>
        )}

        {/* Wayback machine View */}
        {activeTab === "wayback" && (
          <WaybackMachine />
        )}

        {/* Librarian chat companion View */}
        {activeTab === "librarian" && (
          <AILibrarian onExecuteSearch={handleExecuteSearch} />
        )}

      </main>

      {/* Humble Elegant Footer (No telemetry clutter or credit lines) */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24 pt-8 border-t-2 border-[#1A1A1A] text-center space-y-3 shrink-0">
        <p className="editorial-tag text-xs text-[#1A1A1A] tracking-wider">
          THE INTERNET ARCHIVE EXPLORER &bull; AN INFORMATIONAL PRESERVATION PORTAL
        </p>
        <p className="font-serif italic text-stone-500 text-xs leading-relaxed max-w-xl mx-auto">
          This explorer connects directly with archive.org's advanced JSON search query indexes and Wayback availability registries. All loaded materials, media tracks, books, and vintage archives are curated from public domain domains.
        </p>
      </footer>

    </div>
  );
}
