import React, { useState, useEffect, useRef } from "react";
import { 
  Search, BookOpen, Film, Music, Gamepad2, Image as ImageIcon, 
  Layers, Download, ExternalLink, Play, Pause, ChevronLeft, 
  ChevronRight, ArrowRight, Loader2, X, Sparkles, FolderOpen,
  Volume2, Eye, Calendar, CalendarDays, FileText
} from "lucide-react";
import { ArchiveItem, MetadataResponse, ArchiveFile } from "../types";

// Curated collections for instant exploration
const SUGGESTIONS = [
  { label: "Vintage Arcade DOS Games", query: '"oregon trail" OR "prince of persia" OR "pacman" OR "msdos_library"', type: "software", icon: Gamepad2, color: "hover:bg-emerald-50 hover:text-emerald-850 border-emerald-200" },
  { label: "Old Time Radio Sci-Fi", query: '"dimension x" OR "minus one" OR "sci-fi radio"', type: "audio", icon: Music, color: "hover:bg-purple-50 hover:text-purple-850 border-purple-200" },
  { label: "Classic Silent Cinema", query: '"charlie chaplin" OR "buster keaton" OR "nosferatu"', type: "movies", icon: Film, color: "hover:bg-indigo-50 hover:text-indigo-850 border-indigo-200" },
  { label: "Apollo Missions Audio", query: 'nasa AND (apollo OR "space mission" OR lunar)', type: "audio", icon: RadioSymbol, color: "hover:bg-blue-50 hover:text-blue-850 border-blue-200" },
  { label: "Pioneering Sci-Fi Texts", query: '"h.g. wells" OR "jules verne" OR "science fiction"', type: "texts", icon: BookOpen, color: "hover:bg-amber-50 hover:text-amber-850 border-amber-200" },
  { label: "Historical Map Prints", query: 'vintage AND (maps OR cartography OR "world map")', type: "image", icon: ImageIcon, color: "hover:bg-rose-50 hover:text-rose-850 border-rose-200" }
];

function RadioSymbol(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
      <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
      <circle cx="12" cy="12" r="2" />
      <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
      <path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1" />
    </svg>
  );
}

const getCleanDescription = (desc: any): string => {
  if (!desc) return "";
  let text = "";
  if (Array.isArray(desc)) {
    text = desc.map(item => (typeof item === "string" ? item : JSON.stringify(item))).join(" ");
  } else if (typeof desc === "object") {
    text = JSON.stringify(desc);
  } else {
    text = String(desc);
  }
  return text.replace(/<[^>]*>?/gm, '').trim();
};

interface ArchiveSearchProps {
  initialQuery?: string;
  initialMediatype?: string;
  onSelectQueryTrigger: number; // A way to let parent trigger external queries
}

export default function ArchiveSearch({ initialQuery = "", initialMediatype = "all", onSelectQueryTrigger }: ArchiveSearchProps) {
  const [query, setQuery] = useState(initialQuery || "national history");
  const [mediatype, setMediatype] = useState(initialMediatype || "all");
  const [sort, setSort] = useState<string>("relevance");
  
  const [results, setResults] = useState<ArchiveItem[]>([]);
  const [numFound, setNumFound] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detail Modal state
  const [selectedItem, setSelectedItem] = useState<ArchiveItem | null>(null);
  const [metadata, setMetadata] = useState<MetadataResponse | null>(null);
  const [isMetaLoading, setIsMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);

  // Playlist/Media player state
  const [audioPlaylist, setAudioPlaylist] = useState<ArchiveFile[]>([]);
  const [currentAudioIndex, setCurrentAudioIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Trigger search from parent (curator chat)
  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setMediatype(initialMediatype);
      setPage(1);
      performSearch(initialQuery, initialMediatype, 1, sort);
    }
  }, [onSelectQueryTrigger]);

  // Initial load
  useEffect(() => {
    performSearch(query, mediatype, page, sort);
  }, []);

  const performSearch = async (kw: string, type: string, pageNum: number, sortVal?: string) => {
    if (!kw.trim()) return;
    setIsLoading(true);
    setError(null);
    const activeSort = sortVal !== undefined ? sortVal : sort;
    try {
      const rows = 24;
      const res = await fetch(`/api/archive/search?q=${encodeURIComponent(kw)}&mediatype=${type}&rows=${rows}&page=${pageNum}&sort=${activeSort}`);
      if (!res.ok) {
        throw new Error("Search server returned an error.");
      }
      const data = await res.json();
      if (data && data.response) {
        setResults(data.response.docs || []);
        setNumFound(data.response.numFound || 0);
      } else {
        setResults([]);
        setNumFound(0);
      }
    } catch (err: any) {
      console.error(err);
      setError("Unable to retrieve catalog entries. Please try an alternative query.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    performSearch(query, mediatype, 1, sort);
  };

  const handleMediatypeChange = (type: string) => {
    setMediatype(type);
    setPage(1);
    performSearch(query, type, 1, sort);
  };

  const handleSortChange = (newSort: string) => {
    setSort(newSort);
    setPage(1);
    performSearch(query, mediatype, 1, newSort);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    performSearch(query, mediatype, newPage, sort);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Inspect item metadata and files list
  const handleInspectItem = async (item: ArchiveItem) => {
    setSelectedItem(item);
    setIsMetaLoading(true);
    setMetadata(null);
    setMetaError(null);
    setAudioPlaylist([]);
    setCurrentAudioIndex(-1);
    setIsPlaying(false);

    try {
      const res = await fetch(`/api/archive/metadata/${encodeURIComponent(item.identifier)}`);
      if (!res.ok) {
        throw new Error("Could not retrieve file inventory.");
      }
      const data: MetadataResponse = await res.json();
      setMetadata(data);

      // Extract raw audio tracks
      if (data.files) {
        const audioTracks = data.files.filter(f => {
          const extension = f.name.toLowerCase().split('.').pop() || '';
          return ["mp3", "ogg", "wav", "flac"].includes(extension);
        });
        setAudioPlaylist(audioTracks);
        if (audioTracks.length > 0) {
          setCurrentAudioIndex(0);
        }
      }
    } catch (err: any) {
      console.error(err);
      setMetaError("Failed to fetch extended file listings.");
    } finally {
      setIsMetaLoading(false);
    }
  };

  // Click direct suggestion
  const handleSuggestionClick = (suggestQuery: string, suggestType: string) => {
    setQuery(suggestQuery);
    setMediatype(suggestType);
    setPage(1);
    performSearch(suggestQuery, suggestType, 1);
  };

  // Audio actions
  const selectTrack = (index: number) => {
    setCurrentAudioIndex(index);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(err => console.log("Play failed: ", err));
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(err => {
          console.warn("Autoplay was interrupted: ", err);
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [currentAudioIndex]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const formatAudioTime = (time: number) => {
    if (isNaN(time)) return "00:00";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Media badges
  const getBadgeStyle = (type: string) => {
    switch (type) {
      case "texts": return "bg-amber-50 text-amber-800 border-amber-200/50";
      case "movies":
      case "video": return "bg-indigo-50 text-indigo-800 border-indigo-200/50";
      case "audio": return "bg-purple-50 text-purple-800 border-purple-200/50";
      case "software": return "bg-emerald-50 text-emerald-800 border-emerald-200/50";
      case "image": return "bg-rose-50 text-rose-800 border-rose-200/50";
      default: return "bg-stone-50 text-stone-800 border-stone-200/50";
    }
  };

  const getBadgeIcon = (type: string) => {
    switch (type) {
      case "texts": return <BookOpen className="w-3.5 h-3.5" />;
      case "movies":
      case "video": return <Film className="w-3.5 h-3.5" />;
      case "audio": return <Music className="w-3.5 h-3.5" />;
      case "software": return <Gamepad2 className="w-3.5 h-3.5" />;
      case "image": return <ImageIcon className="w-3.5 h-3.5" />;
      default: return <Layers className="w-3.5 h-3.5" />;
    }
  };

  // Find first playable video format (if any)
  const getPlayableVideo = (files: ArchiveFile[]) => {
    return files.find(f => f.name.toLowerCase().endsWith(".mp4") || f.name.toLowerCase().endsWith(".webm"));
  };

  // Find downloadable files list
  const getDownloadableFiles = (files: ArchiveFile[]) => {
    return files.filter(f => {
      const ext = f.name.toLowerCase().split('.').pop() || '';
      return ["pdf", "epub", "mp3", "mp4", "zip", "iso", "jpg", "png", "txt"].includes(ext);
    }).slice(0, 15); // limit to 15 for simplicity
  };

  return (
    <div className="space-y-8 animate-fade-in text-[#1A1A1A]">
      {/* Search Input Box - Sharp Editorial Frame */}
      <div className="bg-[#FCFBF7] rounded-none border-2 border-[#1A1A1A] p-6 md:p-8 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500 w-5 h-5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search historical media, books, games, concerts, records..."
              className="w-full pl-12 pr-4 py-4 bg-[#FCFBF7] text-[#1A1A1A] rounded-none border border-[#1A1A1A] focus:border-[#1A1A1A] focus:ring-1 focus:ring-[#1A1A1A] transition-all font-serif italic text-lg outline-hidden"
              id="global_archive_search"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 bg-[#1A1A1A] hover:bg-stone-800 text-[#FCFBF7] rounded-none font-bold text-xs uppercase tracking-wider transition-all duration-150 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search Catalog"}
            </button>
          </div>

          {/* Quick filter row with letterpress tags */}
          <div className="flex flex-wrap gap-2 pt-3 border-t border-[#1A1A1A]/10">
            <span className="editorial-tag text-[11px] text-stone-500 py-1.5 cursor-default uppercase font-bold pr-2">Filter Catalog:</span>
            {[
              { id: "all", label: "All Formats", icon: Layers },
              { id: "texts", label: "Books & Texts", icon: BookOpen },
              { id: "audio", label: "Concerts & Audio", icon: Music },
              { id: "movies", label: "Videos & Cinema", icon: Film },
              { id: "software", label: "Retro Software", icon: Gamepad2 },
              { id: "image", label: "Images", icon: ImageIcon }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = mediatype === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleMediatypeChange(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer rounded-none uppercase ${
                    isActive 
                      ? "bg-[#1A1A1A] text-[#FCFBF7] border-[#1A1A1A] shadow-sm"
                      : "bg-[#F4F1EA] hover:bg-white text-stone-700 border-stone-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="editorial-tag text-[10px]">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Editorial Sort Filter Row */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#1A1A1A]/10">
            <span className="editorial-tag text-[11px] text-stone-500 py-1.5 cursor-default uppercase font-bold pr-2">Rank Order &bull; Sort:</span>
            {[
              { id: "relevance", label: "Relevance Score" },
              { id: "downloads", label: "Most Viewed" },
              { id: "date", label: "Recently Added" },
              { id: "title", label: "Title (A-Z)" }
            ].map(item => {
              const isActive = sort === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSortChange(item.id)}
                  className={`px-3 py-1.5 text-xs font-serif italic border transition-all cursor-pointer rounded-none ${
                    isActive 
                      ? "bg-[#1A1A1A] text-[#FCFBF7] border-[#1A1A1A] font-bold"
                      : "bg-[#FCFBF7] hover:bg-[#F4F1EA] hover:border-[#1A1A1A] text-[#1A1A1A] border-stone-300"
                  }`}
                >
                  <span className="text-[10.5px]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </form>
      </div>

      {/* Suggested Explorations Grid */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 uppercase tracking-wider pl-1">
          <Sparkles className="w-3.5 h-3.5 text-[#1A1A1A]" />
          <span className="editorial-tag text-[10.5px]">Curated Historical Anthologies &bull; Librarian Picks</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SUGGESTIONS.map((suggest) => {
            const Icon = suggest.icon;
            return (
              <button
                key={suggest.label}
                onClick={() => handleSuggestionClick(suggest.query, suggest.type)}
                className="flex items-center gap-3.5 p-4 text-left bg-[#FCFBF7] border-2 border-[#1A1A1A] rounded-none transition-all duration-150 shadow-sm hover:bg-[#E8E4DF]/50 group cursor-pointer"
              >
                <div className="p-2.5 border border-[#1A1A1A] bg-[#F4F1EA] rounded-none shrink-0 group-hover:bg-[#1A1A1A] group-hover:text-[#FCFBF7] transition-colors">
                  <Icon className="w-4.5 h-4.5 text-stone-850 group-hover:text-[#FCFBF7]" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-serif text-sm font-extrabold text-[#1A1A1A] line-clamp-1 group-hover:underline">{suggest.label}</h4>
                  <p className="editorial-tag text-[9px] text-stone-500 mt-0.5 uppercase tracking-wider">CATALOG: {suggest.type}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#1A1A1A] ml-auto transition-transform group-hover:translate-x-1 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading state / Errors */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-20 bg-[#FCFBF7] border-2 border-[#1A1A1A]">
          <Loader2 className="w-10 h-10 text-[#1A1A1A] animate-spin" />
          <p className="text-sm font-extrabold text-stone-700 mt-4 font-serif italic">consulting archival databases, please stand by...</p>
        </div>
      )}

      {error && !isLoading && (
        <div className="p-6 bg-[#FCFBF7] text-[#1A1A1A] border-2 border-[#1A1A1A] text-center">
          <p className="text-sm font-bold font-serif">{error}</p>
          <button
            onClick={() => performSearch(query, mediatype, page)}
            className="mt-3 text-xs bg-[#1A1A1A] hover:bg-stone-800 text-[#FCFBF7] font-bold px-4 py-2 uppercase tracking-wide cursor-pointer transition-all"
          >
            Retry Search
          </button>
        </div>
      )}

      {/* Empty Results */}
      {!isLoading && !error && results.length === 0 && (
        <div className="text-center py-20 bg-[#FCFBF7] border-2 border-[#1A1A1A]">
          <Layers className="w-12 h-12 text-[#1A1A1A]/40 mx-auto" />
          <h3 className="font-serif text-xl font-bold text-[#1A1A1A] mt-4">Uncharted Territory</h3>
          <p className="text-stone-500 text-sm mt-1.5 max-w-md mx-auto font-serif italic">No archive artifacts fit this specific search criteria. Please explore alternative terms or clear filters.</p>
        </div>
      )}

      {/* Results grid */}
      {!isLoading && !error && results.length > 0 && (
        <div className="space-y-6">
          <div className="flex justify-between items-center px-1 border-b border-[#1A1A1A]/10 pb-2">
            <span className="editorial-tag text-[10px] text-stone-600 font-bold uppercase tracking-widest">
              Retrieved {numFound.toLocaleString()} historical items &bull; Page {page} of {Math.ceil(numFound / 24) || 1}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((item) => {
              const displayTitle = item.title || "Untitled Document";
              const author = item.creator || "Anonymous Preserver";
              const dateVal = item.year || "Undated";
              const count = item.downloads || 0;

              return (
                <div
                  key={item.identifier}
                  onClick={() => handleInspectItem(item)}
                  className="group flex flex-col justify-between bg-[#FCFBF7] border-2 border-[#1A1A1A] overflow-hidden transition-all duration-200 hover:shadow-md cursor-pointer animate-fade-in"
                >
                  <div className="p-4 space-y-3.5">
                    {/* Badge */}
                    <div className="flex items-center justify-between">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-none text-[9px] font-bold border ${getBadgeStyle(item.mediatype)} uppercase`}>
                        {getBadgeIcon(item.mediatype)}
                        <span className="editorial-tag text-[8px]">{item.mediatype}</span>
                      </span>
                      {dateVal && (
                        <span className="text-[10px] uppercase font-mono text-stone-500 font-semibold flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-stone-400" />
                          <span>{dateVal}</span>
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-sm font-extrabold font-serif text-[#1A1A1A] leading-snug">
                        <span className="line-clamp-2 group-hover:underline">
                          {displayTitle}
                        </span>
                      </h3>
                      <p className="text-xs text-stone-500 truncate font-serif italic">by {author}</p>
                    </div>

                    {item.description && getCleanDescription(item.description) && (
                      <p className="text-[11px] text-stone-605 line-clamp-3 leading-relaxed font-sans">
                        {getCleanDescription(item.description)}
                      </p>
                    )}
                  </div>

                  {/* Card bottom details */}
                  <div className="px-4 py-2.5 bg-[#F4F1EA] border-t border-[#1A1A1A] flex justify-between items-center text-[10px] font-semibold text-stone-600">
                    <span className="flex items-center gap-1.5 text-stone-800 bg-[#E8E4DF] px-2 py-0.5">
                      <Download className="w-3.5 h-3.5 text-[#1A1A1A]" />
                      <span>{count.toLocaleString()} views</span>
                    </span>
                    <span className="font-bold text-[#1A1A1A] uppercase tracking-wider editorial-tag text-[9px] flex items-center gap-0.5 shrink-0">
                      <span>Inspect</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Simple Pagination Buttons */}
          <div className="flex items-center justify-center gap-3 pt-6 border-t-2 border-[#1A1A1A]">
            <button
              onClick={() => handlePageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              className="flex items-center gap-1 px-4 py-2 text-xs font-bold bg-[#FCFBF7] text-[#1A1A1A] border border-[#1A1A1A] rounded-none transition hover:bg-[#F4F1EA] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm uppercase tracking-wide"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back Page</span>
            </button>
            <span className="text-xs font-bold font-mono text-[#1A1A1A] bg-[#E8E4DF] px-3 py-1 border border-[#1A1A1A]">PAGE {page}</span>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page * 24 >= numFound}
              className="flex items-center gap-1 px-4 py-2 text-xs font-bold bg-[#FCFBF7] text-[#1A1A1A] border border-[#1A1A1A] rounded-none transition hover:bg-[#F4F1EA] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm uppercase tracking-wide"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Immersive Inspection Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-[#1A1A1A]/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#FCFBF7] border-2 border-[#1A1A1A] rounded-none max-w-4xl w-full h-[85vh] flex flex-col shadow-2xl relative overflow-hidden animate-fade-in text-[#1A1A1A]">
            {/* Header */}
            <div className="p-6 border-b-2 border-[#1A1A1A] bg-[#F4F1EA] flex justify-between items-start shrink-0">
              <div className="space-y-1.5 max-w-[85%]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none text-[9px] font-bold border ${getBadgeStyle(selectedItem.mediatype)} uppercase`}>
                    {getBadgeIcon(selectedItem.mediatype)}
                    <span className="editorial-tag text-[8px]">{selectedItem.mediatype}</span>
                  </span>
                  <span className="text-xs font-mono text-stone-500 font-semibold">&bull; Catalog Index: {selectedItem.identifier}</span>
                </div>
                <h2 className="font-serif text-xl md:text-2xl font-black tracking-tight text-[#1A1A1A] leading-tight">
                  {selectedItem.title}
                </h2>
                {selectedItem.creator && (
                  <p className="text-xs font-serif italic text-stone-655">
                    Original Curator / Creator: <span className="underline font-bold text-[#1A1A1A]">{selectedItem.creator}</span>
                  </p>
                )}
              </div>
              <button
                onClick={() => {
                  setSelectedItem(null);
                  setIsPlaying(false);
                }}
                className="p-1 px-2 border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FCFBF7] transition cursor-pointer text-[#1A1A1A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Scroll Container */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
              {/* Layout: Sidebar & Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Visual / Media Playing Slot */}
                <div className="md:col-span-1 space-y-4">
                  <div className="aspect-[4/5] bg-white rounded-none border border-[#1A1A1A] flex flex-col items-center justify-center p-6 text-center select-none shadow-sm relative overflow-hidden">
                    {/* Generates a stylized decorative book/tape cover placeholder */}
                    <div className="absolute inset-x-0 top-0 h-1.5 bg-[#1A1A1A]" />
                    <div className="w-12 h-12 rounded-none border border-[#1A1A1A] bg-[#F4F1EA] flex items-center justify-center shadow-xs text-stone-700 mb-3">
                      {getBadgeIcon(selectedItem.mediatype)}
                    </div>
                    <div className="font-serif text-xs font-black px-2 line-clamp-3 text-stone-850 leading-snug">{selectedItem.title}</div>
                    <span className="font-serif italic text-[11px] text-stone-500 mt-2 block">&mdash; Vintage Registry &mdash;</span>
                    {metadata?.created && (
                      <div className="text-[9px] font-mono text-stone-500 mt-6 block uppercase tracking-wider">
                        registered: {new Date(metadata.created * 1000).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {/* Outbound Link */}
                  <a
                    href={`https://archive.org/details/${selectedItem.identifier}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs bg-[#1A1A1A] hover:bg-stone-800 text-[#FCFBF7] font-bold rounded-none uppercase tracking-wider transition shadow-sm text-center"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View original page ↗</span>
                  </a>
                </div>

                {/* Extended Text Details */}
                <div className="md:col-span-2 space-y-4 font-sans">
                  <h3 className="editorial-tag text-[10px] text-stone-550 uppercase tracking-widest">Archival Synopsis</h3>
                  <div className="bg-[#F4F1EA]/60 rounded-none border border-[#1A1A1A]/40 p-5 shadow-2xs">
                    <p className="text-xs text-stone-750 font-serif italic leading-relaxed max-height-[150px] overflow-y-auto whitespace-pre-wrap">
                      {getCleanDescription(selectedItem.description) || "No summary was registered for this artifact, but you can explore its raw assets and files list catalog below."}
                    </p>
                  </div>
                  
                  {selectedItem.subject && (
                    <div className="space-y-1.5">
                      <h4 className="editorial-tag text-[10px] text-stone-550 uppercase tracking-widest">Subject Classifications</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(Array.isArray(selectedItem.subject) ? selectedItem.subject : String(selectedItem.subject).split(',')).slice(0, 8).map((keyword, i) => (
                          <span key={i} className="text-[11px] px-2.5 py-1 bg-white text-[#1A1A1A] rounded-none border border-[#1A1A1A] font-serif italic">
                            {keyword.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Dynamic Player Module (Plays directly inside modal!) */}
              {isMetaLoading ? (
                <div className="flex justify-center items-center py-10 gap-3 border-t border-[#1A1A1A]/10">
                  <Loader2 className="w-4 h-4 text-[#1A1A1A] animate-spin" />
                  <span className="text-xs font-serif italic text-stone-550">Unpacking file listings registry...</span>
                </div>
              ) : metaError ? (
                <div className="p-4 bg-amber-50 border border-[#1A1A1A]/35 text-amber-950 text-xs rounded-none text-center font-serif">
                  {metaError}
                </div>
              ) : (
                <div className="space-y-6 pt-6 border-t border-stone-200">
                  
                  {/* Inline Audio player */}
                  {audioPlaylist.length > 0 && (
                    <div className="bg-[#FCFBF7] border border-[#1A1A1A] p-5 md:p-6 space-y-4">
                      <div className="flex justify-between items-center pb-2 border-b border-[#1A1A1A]/10">
                        <div className="flex items-center gap-2">
                          <Volume2 className="w-4 h-4 text-[#1A1A1A] shrink-0" />
                          <span className="editorial-tag text-[10.5px] font-black tracking-wider text-[#1A1A1A]">Archive Playlist Console</span>
                        </div>
                        <span className="text-[10px] font-mono text-stone-550 font-bold uppercase">
                          Playing format: {audioPlaylist[currentAudioIndex]?.format}
                        </span>
                      </div>

                      {/* Controls Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-[#F4F1EA] border border-[#1A1A1A]">
                        <div className="min-w-0">
                          <p className="editorial-tag text-[9px] text-[#1A1A1A]/70 uppercase tracking-widest">Current Track:</p>
                          <p className="text-sm font-semibold text-[#1A1A1A] truncate mt-1">
                            {audioPlaylist[currentAudioIndex]?.title || audioPlaylist[currentAudioIndex]?.name}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          {/* Audio element wrapper */}
                          <audio
                            ref={audioRef}
                            src={metadata ? `https://archive.org/download/${selectedItem.identifier}/${encodeURIComponent(audioPlaylist[currentAudioIndex]?.name)}` : ""}
                            onTimeUpdate={handleTimeUpdate}
                            onLoadedMetadata={handleLoadedMetadata}
                            onEnded={() => {
                              if (currentAudioIndex + 1 < audioPlaylist.length) {
                                setCurrentAudioIndex(currentAudioIndex + 1);
                              } else {
                                setIsPlaying(false);
                              }
                            }}
                          />
                          <button
                            onClick={togglePlay}
                            className="w-11 h-11 flex items-center justify-center bg-[#1A1A1A] hover:bg-stone-850 cursor-pointer rounded-none text-[#FCFBF7] transition focus:outline-hidden"
                          >
                            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-[#FCFBF7] translate-x-0.5" />}
                          </button>
                          <div className="text-right select-none font-mono text-xs text-[#1A1A1A] font-bold">
                            <span>{formatAudioTime(currentTime)}</span>
                            <span className="text-stone-400 mx-1">/</span>
                            <span>{formatAudioTime(duration)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Timeline Slider */}
                      <div className="space-y-1.5 h-1">
                        <div 
                          className="w-full bg-[#E8E4DF] h-2 border border-[#1A1A1A] relative cursor-pointer"
                          onClick={(e) => {
                            if (!audioRef.current || !duration) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const clickX = e.clientX - rect.left;
                            const width = rect.width;
                            const clickRatio = clickX / width;
                            audioRef.current.currentTime = clickRatio * duration;
                          }}
                        >
                          <div 
                            className="bg-[#1A1A1A] h-full transition-all"
                            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Scrollable Track list */}
                      <div className="space-y-1 mt-4 max-h-[160px] overflow-y-auto pr-1">
                        {audioPlaylist.map((track, index) => {
                          const isCurrent = index === currentAudioIndex;
                          const extension = track.name.split('.').pop() || '';
                          const trackName = track.title || track.name;

                          return (
                            <button
                              key={track.name}
                              onClick={() => selectTrack(index)}
                              className={`w-full flex items-center justify-between text-left p-2.5 px-3 text-xs rounded-none border transition-all cursor-pointer ${
                                isCurrent 
                                  ? "bg-[#E8E4DF] text-[#1A1A1A] border-[#1A1A1A] font-bold" 
                                  : "hover:bg-[#F4F1EA] text-[#1A1A1A]/80 border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-mono text-stone-500 w-4 shrink-0">{(index + 1).toString().padStart(2, "0")}</span>
                                <p className="truncate font-medium font-serif italic">{trackName}</p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="font-mono text-[9px] text-[#1A1A1A] px-1.5 py-0.5 rounded bg-[#F4F1EA] border border-stone-250 uppercase">{extension}</span>
                                {track.size && (
                                  <span className="font-mono text-[9px] text-stone-500">
                                    {(Number(track.size) / 1024 / 1024).toFixed(1)} MB
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Inline Video Player */}
                  {metadata && getPlayableVideo(metadata.files) && (
                    <div className="bg-[#FCFBF7] border-2 border-[#1A1A1A] p-5 md:p-6 space-y-4 shadow-sm">
                      <div className="flex items-center gap-2.5 pb-2 border-b border-[#1A1A1A]/10">
                        <Film className="w-4 h-4 text-[#1A1A1A] shrink-0" />
                        <span className="editorial-tag text-[10px] font-bold tracking-wider text-[#1A1A1A]">Archive Video Projection Screen</span>
                      </div>

                      <div className="bg-black rounded-none aspect-video overflow-hidden border-2 border-[#1A1A1A]">
                        <video
                          src={`https://archive.org/download/${selectedItem.identifier}/${encodeURIComponent(getPlayableVideo(metadata.files)!.name)}`}
                          controls
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <p className="text-xs text-stone-550 italic font-mono text-center mt-2">
                        Playing: {getPlayableVideo(metadata.files)!.name} ({getPlayableVideo(metadata.files)!.format})
                      </p>
                    </div>
                  )}                  {/* General Files Inventory and Downloads */}
                  {metadata && metadata.files && (
                    <div className="space-y-3 font-sans">
                      <div className="flex items-center gap-2">
                        <FolderOpen className="w-4 h-4 text-stone-605" />
                        <span className="editorial-tag text-[10px] font-black text-[#1A1A1A] tracking-wider">Indexed Formats & Asset Downloads</span>
                      </div>
                      <div className="bg-white rounded-none border-2 border-[#1A1A1A] divide-y divide-[#1A1A1A]/15 overflow-hidden shadow-xs">
                        {getDownloadableFiles(metadata.files).map((file) => {
                          const ext = file.name.split('.').pop() || '';
                          const fileUrl = `https://archive.org/download/${selectedItem.identifier}/${encodeURIComponent(file.name)}`;
                          const isDoc = ["pdf", "epub", "txt", "html"].includes(ext);

                          return (
                            <div key={file.name} className="flex justify-between items-center p-3 text-xs text-stone-800 hover:bg-[#F4F1EA]/50 transition">
                              <div className="flex items-center gap-2.5 min-w-0 pr-4">
                                <FileText className="w-4 h-4 text-stone-400 shrink-0" />
                                <span className="truncate font-medium text-stone-900 font-serif italic" title={file.name}>{file.name}</span>
                                <span className="text-[9px] font-mono text-stone-500 uppercase bg-[#F4F1EA] border border-stone-250 px-1 shrink-0">{ext}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {isDoc && (
                                  <a
                                    href={fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-stone-50 text-[#1A1A1A] border border-[#1A1A1A] uppercase text-[9px] font-black transition-all"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span className="editorial-tag">Read</span>
                                  </a>
                                )}
                                <a
                                  href={fileUrl}
                                  className="flex items-center gap-1 px-3 py-1 bg-[#1A1A1A] hover:bg-stone-850 text-[#FCFBF7] border border-[#1A1A1A] uppercase text-[9px] font-black transition"
                                  download
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span className="editorial-tag">Download</span>
                                </a>
                              </div>
                            </div>
                          );
                        })}
                        {metadata.files.length > 15 && (
                          <div className="p-3 text-stone-500 text-[10px] font-serif uppercase tracking-wider bg-[#F4F1EA]/75 italic text-center">
                            Note: Originally compiled {metadata.files.length} formats. Learn and explore details on Archive.org.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#F4F1EA] border-t-2 border-[#1A1A1A] flex justify-end gap-3 shrink-0">
              <button
                onClick={() => {
                  setSelectedItem(null);
                  setIsPlaying(false);
                }}
                className="px-6 py-2.5 text-xs font-bold hover:bg-stone-800 bg-[#1A1A1A] border-2 border-[#1A1A1A] text-[#FCFBF7] rounded-none transition cursor-pointer uppercase tracking-wider"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
