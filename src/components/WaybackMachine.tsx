import React, { useState, useEffect } from "react";
import { 
  Clock, Search, CalendarDays, ExternalLink, ArrowRight, Loader2, 
  HelpCircle, AlertCircle, History, Sparkles, LayoutGrid, ChevronRight,
  Info
} from "lucide-react";
import { WaybackSnapshot } from "../types";

// Famous legendary starting coordinates for easy tracking
const CLASSIC_URLS = [
  { label: "Apple (1996)", url: "apple.com", desc: "First modern Apple site layout" },
  { label: "Google (1998)", url: "google.com", desc: "Minimalist search engine debut" },
  { label: "Space Jam Movie (1996)", url: "spacejam.com", desc: "Immortalized unaltered classic movie site" },
  { label: "Nintendo (1996)", url: "nintendo.com", desc: "N64 launch-era retro game announcements" },
  { label: "Sega (1996)", url: "sega.com", desc: "Sega Saturn & retro sonic gaming hub" },
  { label: "AltaVista (1996)", url: "altavista.com", desc: "Pioneering web crawler engine portal" }
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function WaybackMachine() {
  const [targetUrl, setTargetUrl] = useState("apple.com");
  const [currentUrl, setCurrentUrl] = useState("apple.com");
  const [isLoading, setIsLoading] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  // CDX Data lists
  const [snapshots, setSnapshots] = useState<WaybackSnapshot[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number | null>(null);

  // Directly check current availability
  const [currentSnapshot, setCurrentSnapshot] = useState<any | null>(null);

  useEffect(() => {
    fetchWebArchives(currentUrl);
  }, []);

  const fetchWebArchives = async (url: string) => {
    if (!url.trim()) return;

    // Standardize URL input a bit
    let cleanUrl = url.trim().toLowerCase();
    cleanUrl = cleanUrl.replace(/^(https?:\/\/)?(www\.)?/, '');

    setCurrentUrl(cleanUrl);
    setTargetUrl(cleanUrl);
    setIsLoading(true);
    setCheckError(null);
    setSnapshots([]);
    setYears([]);
    setSelectedYear(null);
    setSelectedMonthIndex(null);
    setCurrentSnapshot(null);

    try {
      // 1. Fetch current availability
      const availRes = await fetch(`/api/wayback/available?url=${encodeURIComponent(cleanUrl)}`);
      if (availRes.ok) {
        const availData = await availRes.json();
        if (availData.archived_snapshots?.closest) {
          setCurrentSnapshot(availData.archived_snapshots.closest);
        }
      }

      // 2. Fetch CDX snapshots timeline index
      const timelineRes = await fetch(`/api/wayback/cdx?url=${encodeURIComponent(cleanUrl)}`);
      if (!timelineRes.ok) {
        throw new Error("Unable to check CDX history");
      }
      
      const rawCdx = await timelineRes.json();
      
      if (Array.isArray(rawCdx) && rawCdx.length > 1) {
        // CDX output headers: [["timestamp","original","mimetype","statuscode","digest"]]
        const [headers, ...rows] = rawCdx;
        const timestampIdx = headers.indexOf("timestamp");
        const originalIdx = headers.indexOf("original");
        const mimetypeIdx = headers.indexOf("mimetype");
        const statuscodeIdx = headers.indexOf("statuscode");
        const digestIdx = headers.indexOf("digest");

        // Parse to structured rows
        const parsedSnapshots: WaybackSnapshot[] = rows.map((row: string[]) => ({
          timestamp: row[timestampIdx],
          original: row[originalIdx],
          mimetype: row[mimetypeIdx],
          statuscode: row[statuscodeIdx],
          digest: row[digestIdx]
        }));

        setSnapshots(parsedSnapshots);

        // Group years
        const extractedYears = Array.from(
          new Set(parsedSnapshots.map(s => parseInt(s.timestamp.substring(0, 4))))
        ).sort((a, b) => a - b);

        setYears(extractedYears);
        if (extractedYears.length > 0) {
          // Pre-select earliest year to showcase vintage snapshots!
          setSelectedYear(extractedYears[0]);
          setSelectedMonthIndex(0); // Jan
        }
      } else {
        setCheckError("Could not retrieve a robust timeline history for this domain.");
      }
    } catch (err: any) {
      console.error(err);
      setCheckError("An error occurred trying to query Wayback Machine archives.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchWebArchives(targetUrl);
  };

  // Get snapshots filtered by currently selected year and month
  const getFilteredSnapshots = () => {
    if (selectedYear === null || selectedMonthIndex === null) return [];
    return snapshots.filter(s => {
      const yr = parseInt(s.timestamp.substring(0, 4));
      const mo = parseInt(s.timestamp.substring(4, 6)) - 1; // 0-indexed month
      return yr === selectedYear && mo === selectedMonthIndex;
    });
  };

  // Pre-calculate count for each month of selectedYear
  const getMonthlyCounts = () => {
    const counts = Array(12).fill(0);
    if (selectedYear === null) return counts;

    snapshots.forEach(s => {
      const yr = parseInt(s.timestamp.substring(0, 4));
      if (yr === selectedYear) {
        const mo = parseInt(s.timestamp.substring(4, 6)) - 1;
        if (mo >= 0 && mo < 12) counts[mo]++;
      }
    });

    return counts;
  };

  const monthlyCounts = getMonthlyCounts();
  const activeFilteredSnapshots = getFilteredSnapshots();

  // Color mapping based on snapshot heat-map intensity
  const getHeatMapStyle = (count: number, isSelected: boolean) => {
    if (isSelected) {
      return "bg-amber-800 text-white border-amber-900 ring-2 ring-amber-500/20";
    }
    if (count === 0) {
      return "bg-stone-50 border-stone-100 text-stone-300 hover:bg-stone-100 cursor-not-allowed";
    }
    if (count < 5) return "bg-amber-50 hover:bg-amber-100/80 border-amber-200 text-amber-800 cursor-pointer shadow-3xs";
    if (count < 15) return "bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-900 cursor-pointer shadow-3xs";
    return "bg-amber-200 hover:bg-amber-300 border-amber-400 text-amber-950 font-bold cursor-pointer shadow-2xs";
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-6 md:p-8 shadow-2xs">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-serif text-lg font-extrabold text-stone-900">Wayback Machine Archive Tracker</h3>
            <p className="text-xs text-stone-500 leading-relaxed font-sans max-w-2xl">
              Take a website's journey back through time! Enter any domain (e.g. <span className="font-mono text-amber-805 font-bold">yahoo.com</span>, <span className="font-mono text-amber-850 font-bold">wikipedia.org</span>, or <span className="font-mono text-amber-850 font-bold">geocities.com</span>) to explore its historical calendar layouts and open vintage snapshots.
            </p>
          </div>
          
          <div className="relative">
            <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="Enter domain url (e.g. geocities.com, microsoft.com)..."
              className="w-full pl-12 pr-4 py-4 bg-stone-50 focus:bg-white text-stone-800 rounded-xl border border-stone-250 focus:border-amber-600 focus:ring-1 focus:ring-amber-600 transition-all font-sans outline-hidden"
              id="wayback_domain_search"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 px-5 py-2 bg-amber-850 hover:bg-stone-850 text-white rounded-lg font-medium text-sm transition-all duration-150 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              style={{ backgroundColor: '#78350f' }}
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Time Travel"}
            </button>
          </div>
        </form>
      </div>

      {/* Classic Starting Points */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500 uppercase tracking-wider pl-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" />
          <span>Legendary Vintage Starting Coordinates</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CLASSIC_URLS.map((item) => (
            <button
              key={item.url}
              onClick={() => fetchWebArchives(item.url)}
              className="p-3 bg-white hover:bg-stone-50 border border-stone-200 hover:border-amber-300 rounded-xl transition shadow-2xs hover:shadow-xs text-left cursor-pointer group"
            >
              <div className="flex justify-between items-start gap-1">
                <span className="text-xs font-bold text-stone-850 group-hover:text-amber-805 font-mono line-clamp-1">{item.url}</span>
                <span className="text-[9px] font-mono font-bold text-amber-700 bg-amber-50 px-1.5 rounded uppercase">vintage</span>
              </div>
              <p className="text-[10px] text-stone-500 line-clamp-1 italic mt-1 leading-none">{item.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-stone-200/50">
          <Loader2 className="w-10 h-10 text-amber-800 animate-spin" />
          <p className="text-sm font-medium text-stone-500 mt-4 font-serif italic">reweaving timelines for {currentUrl}...</p>
        </div>
      )}

      {/* Results Section */}
      {!isLoading && (
        <div className="space-y-8">
          {checkError && (
            <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 text-orange-900 rounded-xl text-xs leading-relaxed shadow-3xs max-w-xl mx-auto">
              <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Wayback CDX limitations</p>
                <p className="mt-0.5">{checkError}</p>
              </div>
            </div>
          )}

          {/* Availability Block */}
          {currentSnapshot && (
            <div className="bg-emerald-50 text-emerald-950 border border-emerald-150 p-4 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 shadow-3xs">
              <div className="flex gap-3 items-start sm:items-center">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800 shrink-0">
                  <History className="w-4 h-4" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs">
                     Wayback machine reports an active snapshot of <span className="font-bold font-mono text-stone-800">{currentUrl}</span>.
                  </p>
                  <p className="text-[10px] font-mono text-emerald-700 uppercase tracking-wide">
                     Closest Snapshot: {new Date(
                       currentSnapshot.timestamp.replace(
                         /^(\d{4})(\d{2})(\d{2})(\d{1,2})?(\d{2})?(\d{2})?$/,
                         "$1-$2-$3"
                       )
                     ).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <a
                href={currentSnapshot.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition shrink-0 shadow-sm"
              >
                <span>Launch Closest ↗</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Heat map calendar index */}
          {years.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 md:p-8 space-y-8">
              
              {/* Year Select Hub */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-stone-500" />
                    <h4 className="text-xs uppercase font-mono tracking-wider font-bold text-stone-450">Select Archival Year</h4>
                  </div>
                  <span className="text-[10px] font-mono text-stone-400">Total available snapshots: {snapshots.length.toLocaleString()}</span>
                </div>
                
                {/* Scrollable years track */}
                <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-none">
                  {years.map(yr => (
                    <button
                      key={yr}
                      onClick={() => {
                        setSelectedYear(yr);
                        setSelectedMonthIndex(0); // auto select January on year switch
                      }}
                      className={`px-4 py-2 text-xs font-bold rounded-lg border transition cursor-pointer shrink-0 ${
                        selectedYear === yr
                          ? "bg-amber-800 border-amber-900 text-white shadow-xs"
                          : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Monthly grid */}
              {selectedYear !== null && (
                <div className="space-y-6 pt-6 border-t border-stone-100">
                  <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold font-serif text-stone-900">
                        Monthly Snapshot Heat Calendar: {selectedYear}
                      </h4>
                      <p className="text-xs text-stone-450 mt-1">
                        Select an active highlighted month to explore individual snapshots.
                      </p>
                    </div>
                    {/* Tiny Legend */}
                    <div className="flex items-center gap-2 select-none">
                      <span className="text-[10px] font-mono text-stone-400">Legend:</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-400 rounded">0</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 rounded">1-4</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 bg-amber-100 border border-amber-300 text-amber-900 rounded">5-14</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 bg-amber-200 border border-amber-400 text-amber-950 font-bold rounded">15+</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
                    {MONTHS.map((moName, index) => {
                      const count = monthlyCounts[index];
                      const isSelected = selectedMonthIndex === index;
                      const hasItems = count > 0;

                      return (
                        <button
                          key={moName}
                          disabled={!hasItems}
                          onClick={() => setSelectedMonthIndex(index)}
                          className={`flex flex-col justify-between text-left p-4.5 rounded-xl border transition-all ${getHeatMapStyle(count, isSelected)}`}
                        >
                          <span className="text-xs font-semibold">{moName}</span>
                          <span className="text-lg font-extrabold tracking-tight mt-3 font-mono">
                            {count} <span className="text-[9px] font-normal tracking-none block uppercase font-sans mt-0.5 text-stone-450">snapshots</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Individual snapshots links */}
              {selectedYear !== null && selectedMonthIndex !== null && (
                <div className="space-y-4 pt-6 border-t border-stone-100">
                  <div className="flex justify-between items-center px-1">
                    <h4 className="text-xs uppercase font-mono tracking-wider font-bold text-stone-450">
                       Snapshots for {MONTHS[selectedMonthIndex]}, {selectedYear} ({activeFilteredSnapshots.length})
                    </h4>
                  </div>

                  {activeFilteredSnapshots.length > 0 ? (
                    <div className="bg-stone-50 rounded-xl border border-stone-200 max-h-[300px] overflow-y-auto divide-y divide-stone-200/60 shadow-3xs">
                      {activeFilteredSnapshots.map((item, index) => {
                        const dateStr = item.timestamp.replace(
                          /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/,
                          "$1-$2-$3 $4:$5:$6"
                        );
                        // Make direct capture link
                        const waybackUrl = `https://web.archive.org/web/${item.timestamp}/${item.original}`;

                        return (
                          <div key={index} className="flex justify-between items-center p-3 hover:bg-stone-100 transition text-xs">
                            <div className="flex items-center gap-3">
                              <span className="w-5 h-5 rounded bg-amber-100 border border-amber-200 text-amber-900 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                                {index + 1}
                              </span>
                              <div className="space-y-0.5">
                                <p className="font-mono text-stone-800 font-semibold">{dateStr}</p>
                                {item.mimetype && (
                                  <p className="text-[10px] text-stone-400 font-mono uppercase">
                                     mime: {item.mimetype} {item.statuscode ? `• code: ${item.statuscode}` : ""}
                                  </p>
                                )}
                              </div>
                            </div>
                            <a
                              href={waybackUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-amber-50 text-amber-805 border border-stone-250 hover:border-amber-300 rounded-lg font-semibold transition"
                            >
                              <span>Launch Archive ↗</span>
                              <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-stone-400 italic text-xs bg-stone-50 rounded-xl border border-stone-100 flex items-center justify-center gap-2">
                      <Info className="w-4 h-4 text-stone-300" />
                      <span>Select an highlighted month on the heat calendar grid above to recall snapshot listings.</span>
                    </div>
                  )}

                </div>
              )}

            </div>
          )}

        </div>
      )}

    </div>
  );
}
