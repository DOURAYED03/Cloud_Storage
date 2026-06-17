import React, { useState, useEffect, useRef, useMemo } from "react";
import { useApp } from "../context/AppContext";
import { AppLayout } from "../components/layout/AppLayout";
import { useLanguage } from "../context/LanguageContext";
import { Send } from "lucide-react";
import { useLocation } from "react-router-dom";

const PAGE_TITLES: Record<string, { title: string; subtitle?: string }> = {
  "/admin/dashboard": { title: "Dashboard", subtitle: "Overview & Analytics" },
  "/admin/users": { title: "User Management", subtitle: "Manage team members and roles" },
  "/admin/folders": { title: "Folder Explorer", subtitle: "Browse and organize folders" },
  "/admin/files": { title: "All Files", subtitle: "Manage all uploaded files" },
  "/admin/permissions": { title: "Permissions", subtitle: "Role-based access control" },
  "/admin/logs": { title: "Activity Logs", subtitle: "Security audit trail" },
  "/admin/settings": { title: "Settings", subtitle: "System configuration" },
  "/employee/dashboard": { title: "My Dashboard", subtitle: "Your workspace" },
  "/client/portal": { title: "Client Portal", subtitle: "Shared documents" },
};

interface ChatMessage {
  id: string;
  fromId: number | undefined;
  fromName: string;
  fromRole: string;
  text: string;
  timestamp: number;
}

const CHAT_STORAGE_KEY = "global_chat_messages";

export const ChatPage = () => {
  const { currentUser } = useApp();
  const { t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const pageInfo = useMemo(() => PAGE_TITLES[location.pathname], [location.pathname]);

  const loadMessages = () => {
    const stored = localStorage.getItem(CHAT_STORAGE_KEY);
    if (stored) {
      try {
        setMessages(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse chat messages", e);
      }
    }
  };

  useEffect(() => {
    loadMessages();
    
    // Listen for storage events to sync messages across tabs (simulating websockets)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === CHAT_STORAGE_KEY) {
        loadMessages();
      }
    };
    
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      fromId: currentUser?.id,
      fromName: currentUser?.name || "Unknown User",
      fromRole: currentUser?.role || "user",
      text: input.trim(),
      timestamp: Date.now(),
    };

    const updatedMessages = [...messages, newMsg];
    setMessages(updatedMessages);
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(updatedMessages));
    setInput("");
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6 p-6 h-full flex flex-col">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t("page.chat.title")}</h1>
            <p className="text-gray-500 dark:text-gray-400">{t("page.chat.subtitle")}</p>
          </div>
          {currentUser && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white bg-gray-600 text-sm font-medium">
                {currentUser.name.split(" ").map(n => n[0]).join('').slice(0,2)}
              </div>
              <span className="text-sm text-gray-700 dark:text-gray-300">{currentUser.name}</span>
            </div>
          )}
        </div>

        <div className="flex-1 bg-card border border-border/50 shadow-sm rounded-2xl flex flex-col overflow-hidden relative backdrop-blur-xl">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground flex-col gap-3">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <Send size={24} className="text-muted-foreground opacity-50" />
                </div>
                <p>{t("chat_no_messages")}</p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isMe = msg.fromId === currentUser?.id;
                const showHeader = index === 0 || messages[index - 1].fromId !== msg.fromId || (msg.timestamp - messages[index - 1].timestamp > 300000);
                
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    {showHeader && (
                      <div className={`flex items-baseline gap-2 mb-1.5 px-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--foreground)" }}>
                          {isMe ? t("chat_you") : msg.fromName}
                        </span>
                        {!isMe && (
                          <span 
                            className="px-2 py-0.5 rounded-full capitalize"
                            style={{ fontSize: "10px", background: "var(--cs-blue-light)", color: "var(--cs-blue)", fontWeight: 600 }}
                          >
                            {t("role." + msg.fromRole)}
                          </span>
                        )}
                        <span style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>
                          {formatTime(msg.timestamp)}
                        </span>
                      </div>
                    )}
                    
                    <div 
                      className={`px-4 py-2.5 max-w-[85%] md:max-w-[70%] break-words shadow-sm ${
                        isMe 
                          ? 'text-white rounded-2xl rounded-tr-sm' 
                          : 'bg-muted text-foreground rounded-2xl rounded-tl-sm border border-border/50'
                      }`}
                      style={{
                        background: isMe ? "var(--cs-blue)" : undefined,
                        fontSize: "14px",
                        lineHeight: 1.5
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-card border-t border-border/50">
            <form onSubmit={handleSend} className="flex gap-3 max-w-4xl mx-auto">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("chat_type_message_placeholder")}
                className="flex-1 bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary transition-colors shadow-sm"
                style={{ fontSize: "14px" }}
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="text-white rounded-xl px-6 py-3 flex items-center justify-center transition-opacity disabled:opacity-50 shadow-sm"
                style={{ background: "var(--cs-blue)" }}
              >
                <Send size={18} className="md:mr-2" />
                <span className="hidden md:inline" style={{ fontWeight: 500, fontSize: "14px" }}>{t("chat_send")}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
