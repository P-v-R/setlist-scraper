"use client";
import { useState, useEffect } from "react";
import axios from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export default function Home() {
  const [selectedSetlist, setSelectedSetlist] = useState(null);
  const [prefetchingCount, setPrefetchingCount] = useState(0);
  const queryClient = useQueryClient();

  // Query for the main setlists page
  const { data, isLoading, _error } = useQuery({
    queryKey: ["concerts"],
    queryFn: () =>
      scrapeWebsite(
        "https://www.setlist.fm/setlists/grateful-dead-bd6ad4a.html?page=2"
      ),
  });

  // Query for individual setlist - only runs when a setlist is selected
  const {
    data: setlistData,
    isLoading: setlistLoading,
    error: setlistError,
  } = useQuery({
    queryKey: ["setlist", selectedSetlist?.link],
    queryFn: () =>
      scrapeWebsite(`https://www.setlist.fm/${selectedSetlist.link}`),
    enabled: !!selectedSetlist, // Only run when selectedSetlist exists
  });

  // Prefetch all setlists when main data loads
  useEffect(() => {
    if (data?.data?.setlists && !isLoading) {
      const totalSetlists = data.data.setlists.length;
      console.log(`Prefetching ${totalSetlists} setlists...`);

      setPrefetchingCount(totalSetlists);

      data.data.setlists.forEach((setlist, index) => {
        // Add a small delay between requests to avoid overwhelming the server
        setTimeout(async () => {
          try {
            await queryClient.prefetchQuery({
              queryKey: ["setlist", setlist.link],
              queryFn: () =>
                scrapeWebsite(`https://www.setlist.fm/${setlist.link}`),
              staleTime: 10 * 60 * 1000, // Cache for 10 minutes
            });
            setPrefetchingCount((prev) => prev - 1);
          } catch (error) {
            console.error(`Failed to prefetch ${setlist.title}:`, error);
            setPrefetchingCount((prev) => prev - 1);
          }
        }, index * 200); // 200ms delay between each prefetch
      });
    }
  }, [data, isLoading, queryClient]);

  async function scrapeWebsite(url) {
    const response = await axios.post("/api/scrape", { url });
    return response.data;
  }

  return (
    <div className="font-sans min-h-screen bg-gray-50 p-8">
      <main className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Concert Setlist Explorer
          </h1>
          <p className="text-gray-600">
            Discover and explore live music setlists
          </p>
        </div>

        {/* Prefetching Status */}
        {prefetchingCount > 0 && (
          <div className="mb-6 p-4 bg-white border border-blue-100 rounded-xl shadow-sm">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-200 border-t-blue-500"></div>
              <span className="text-blue-700 font-medium">
                Loading setlists... {prefetchingCount} remaining
              </span>
            </div>
          </div>
        )}

        {prefetchingCount === 0 && data?.data?.setlists && (
          <div className="mb-6 p-4 bg-white border border-green-100 rounded-xl shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-green-500 text-xl">✓</span>
              <span className="text-green-700 font-medium">
                All setlists loaded! Click any show below for instant results.
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Setlist Browser */}
          <div className="space-y-4">
            {data?.data && !isLoading && (
              <div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-6">
                  Recent Shows
                </h2>
                <div className="space-y-3">
                  {data?.data?.setlists.map((setlist, index) => (
                    <div
                      key={index}
                      className={`bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer ${
                        selectedSetlist?.link === setlist.link
                          ? "border-blue-200 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => setSelectedSetlist(setlist)}
                    >
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                        {setlist.date}
                      </div>
                      <div className="text-gray-800 font-medium hover:text-blue-600 transition-colors">
                        {setlist.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Setlist Details */}
          <div className="space-y-4">
            {!selectedSetlist && (
              <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
                <div className="text-gray-400 mb-4">
                  <svg
                    className="mx-auto h-12 w-12"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-600 mb-2">
                  Select a Show
                </h3>
                <p className="text-sm text-gray-500">
                  Choose a setlist from the left to view the songs performed
                </p>
              </div>
            )}

            {selectedSetlist && setlistLoading && (
              <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-200 border-t-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading setlist...</p>
              </div>
            )}

            {selectedSetlist && setlistData?.data?.song && (
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-gray-200">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-bold text-gray-800 mb-1">
                        {selectedSetlist.title}
                      </h2>
                      <p className="text-sm text-gray-600">
                        {selectedSetlist.date}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedSetlist(null)}
                      className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-white/50 transition-colors"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-700">Setlist</h3>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {setlistData.data.song.length} songs
                    </span>
                  </div>

                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {setlistData.data.song.map((song, index) => (
                      <div
                        key={index}
                        className="flex items-center p-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <span className="text-xs font-medium text-gray-400 bg-gray-100 w-8 h-8 rounded-full flex items-center justify-center mr-3">
                          {index + 1}
                        </span>
                        <span className="text-gray-800 font-medium">
                          {song}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
