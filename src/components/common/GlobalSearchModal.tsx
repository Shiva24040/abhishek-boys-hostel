'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, User, Home, X, ArrowRight, Loader2 } from 'lucide-react';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  type: 'STUDENT' | 'ROOM';
  link: string;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ students: SearchResult[]; rooms: SearchResult[] }>({
    students: [],
    rooms: [],
  });
  const router = useRouter();

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults({ students: [], rooms: [] });
      return;
    }

    if (query.trim().length < 2) {
      setResults({ students: [], rooms: [] });
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (data.success) {
          setResults(data.results);
        }
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleSelect = (link: string) => {
    onClose();
    router.push(link);
  };

  const hasResults = results.students.length > 0 || results.rooms.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20 bg-slate-950/65 backdrop-blur-md animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full max-w-xl glass-modal rounded-3xl overflow-hidden flex flex-col z-10">
        <div className="flex items-center px-5 border-b glass-divider glass-inset">
          <Search className="w-5 h-5 text-blue-400 mr-3 shrink-0" />
          <input
            type="text"
            placeholder="Search students, rooms, beds, phone numbers..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full py-4 text-sm bg-transparent border-0 focus:ring-0 focus:outline-none glass-text placeholder:text-slate-400"
            autoFocus
          />
          {loading ? (
            <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
          ) : query ? (
            <button onClick={() => setQuery('')} className="p-1.5 glass-pill rounded-lg">
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold glass-pill rounded-md"
            >
              ESC
            </button>
          )}
        </div>

        <div className="p-3 max-h-[60vh] overflow-y-auto">
          {query.trim().length >= 2 && !loading && !hasResults && (
            <div className="p-8 text-center glass-muted text-sm">
              No matching students or rooms found for &quot;{query}&quot;
            </div>
          )}

          {query.trim().length < 2 && (
            <div className="p-6 text-center glass-muted text-xs">
              Type at least 2 characters to search across residents, room numbers, and contact details.
            </div>
          )}

          {results.students.length > 0 && (
            <div className="mb-3">
              <div className="px-3 py-1.5 text-[11px] font-bold glass-muted uppercase tracking-wider">
                Residents
              </div>
              <div className="space-y-1.5">
                {results.students.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.link)}
                    className="w-full flex items-center justify-between p-3 rounded-2xl glass-inset hover:border-blue-400/40 transition text-left group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full glass-tint-blue flex items-center justify-center font-bold text-sm">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-bold glass-text group-hover:text-blue-400 transition">
                          {item.title}
                        </div>
                        <div className="text-xs glass-muted">{item.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full glass-pill font-semibold">
                        {item.badge}
                      </span>
                      <ArrowRight className="w-4 h-4 glass-muted group-hover:text-blue-400 transition" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.rooms.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[11px] font-bold glass-muted uppercase tracking-wider">
                Hostel Rooms
              </div>
              <div className="space-y-1.5">
                {results.rooms.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.link)}
                    className="w-full flex items-center justify-between p-3 rounded-2xl glass-inset hover:border-emerald-400/40 transition text-left group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full glass-tint-emerald flex items-center justify-center font-bold text-sm">
                        <Home className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-bold glass-text group-hover:text-emerald-400 transition">
                          {item.title}
                        </div>
                        <div className="text-xs glass-muted">{item.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full glass-tint-emerald font-semibold">
                        {item.badge}
                      </span>
                      <ArrowRight className="w-4 h-4 glass-muted group-hover:text-emerald-400 transition" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
