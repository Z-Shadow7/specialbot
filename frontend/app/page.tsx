'use client'

import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
  Send, Plus, Trash2, MessageSquare,
  Zap, ChevronRight, ImageIcon, Paperclip, X, Sparkles
} from 'lucide-react'

const BASE = 'http://127.0.0.1:8000'

// ─── Fox Icon ─────────────────────────────────────────────────────────────────
function FoxIcon({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
      <path d="M4 6L10 14H6L14 22C14 22 12 28 16 28C20 28 18 22 18 22L26 14H22L28 6L20 10L16 4L12 10L4 6Z" fill="currentColor" opacity="0.9" />
      <circle cx="13" cy="18" r="1.5" fill="#1a1a2e" />
      <circle cx="19" cy="18" r="1.5" fill="#1a1a2e" />
    </svg>
  )
}

// ─── Typing Dots ──────────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="typing-dots">
      <span /><span /><span />
    </div>
  )
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function MessageBubble({ msg, index }: { msg: any; index: number }) {
  const isUser = msg.role === 'user'
  const [imgLoaded, setImgLoaded] = useState(false)

  return (
    <div
      className={`message-row ${isUser ? 'user-row' : 'bot-row'}`}
      style={{ animationDelay: `${index * 0.04}s` }}
    >
      {!isUser && (
        <div className="avatar bot-avatar">
          <FoxIcon size={16} className="fox-icon" />
        </div>
      )}

      <div className={`bubble ${isUser ? 'user-bubble' : 'bot-bubble'}`}>
        {/* User-attached image preview */}
        {msg.imagePreview && (
          <img src={msg.imagePreview} alt="attachment" className="msg-attachment" />
        )}

        {/* AI-generated image */}
        {msg.generatedImage && (
          <div className="generated-img-wrap">
            {!imgLoaded && <div className="img-skeleton" />}
            <img
              src={msg.generatedImage}
              alt="generated"
              className="generated-img"
              style={{ display: imgLoaded ? 'block' : 'none' }}
              onLoad={() => setImgLoaded(true)}
            />
            {imgLoaded && (
              <a
                href={msg.generatedImage}
                download
                target="_blank"
                rel="noreferrer"
                className="img-download-btn"
              >
                Download
              </a>
            )}
          </div>
        )}

        {/* Text */}
        {msg.content && <p>{msg.content}</p>}
      </div>

      {isUser && (
        <div className="avatar user-avatar">
          <span>S</span>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SpecialBotUI() {
  const [message, setMessage]             = useState('')
  const [sessionId, setSessionId]         = useState('')
  const [chatSessions, setChatSessions]   = useState<any[]>([])
  const [messages, setMessages]           = useState<any[]>([])
  const [loading, setLoading]             = useState(false)
  const [sidebarOpen, setSidebarOpen]     = useState(true)
  const [mode, setMode]                   = useState<'chat' | 'image'>('chat')
  const [attachedFile, setAttachedFile]   = useState<File | null>(null)
  const [attachPreview, setAttachPreview] = useState<string | null>(null)

  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLInputElement>(null)
  const fileRef   = useRef<HTMLInputElement>(null)

  // ── Init ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const savedId    = localStorage.getItem('kitsune_session_id')
    const savedChats = JSON.parse(localStorage.getItem('kitsune_chats') || '[]')
    setChatSessions(savedChats)
    if (savedId) {
      setSessionId(savedId)
      const existing = savedChats.find((c: any) => c.id === savedId)
      if (existing) setMessages(existing.messages)
    } else {
      const newId = crypto.randomUUID()
      localStorage.setItem('kitsune_session_id', newId)
      setSessionId(newId)
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // ── Chat persistence ──────────────────────────────────────────────────────
  const saveChat = (msgs: any[], overrideTitle?: string) => {
    const updated       = [...chatSessions]
    const idx           = updated.findIndex((c: any) => c.id === sessionId)
    const existingTitle = idx >= 0 ? updated[idx].title : null
    const isPlaceholder = !existingTitle || existingTitle === 'New Chat'
    // Keep an existing real title; only set/override for new chats or when AI title arrives
    const title = overrideTitle ?? (isPlaceholder ? 'New Chat' : existingTitle)
    const data  = { id: sessionId, title, ts: Date.now(), messages: msgs }
    if (idx >= 0) updated[idx] = data
    else updated.unshift(data)
    setChatSessions(updated)
    localStorage.setItem('kitsune_chats', JSON.stringify(updated))
  }

  const createNewChat = () => {
    const newId = crypto.randomUUID()
    setSessionId(newId)
    setMessages([])
    clearAttachment()
    localStorage.setItem('kitsune_session_id', newId)
  }

  const loadChat = (chat: any) => {
    setSessionId(chat.id)
    setMessages(chat.messages)
    localStorage.setItem('kitsune_session_id', chat.id)
  }

  const deleteChat = (id: string) => {
    const filtered = chatSessions.filter((c: any) => c.id !== id)
    setChatSessions(filtered)
    localStorage.setItem('kitsune_chats', JSON.stringify(filtered))
    if (id === sessionId) createNewChat()
  }

  // ── File attachment ───────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAttachedFile(file)
    const reader = new FileReader()
    reader.onload = () => setAttachPreview(reader.result as string)
    reader.readAsDataURL(file)
    setMode('image')
  }

  const clearAttachment = () => {
    setAttachedFile(null)
    setAttachPreview(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  // ── Submit dispatcher ─────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || loading) return
    if (mode === 'image') await sendImageRequest()
    else await sendChatMessage()
  }

  // ── Chat with streaming ───────────────────────────────────────────────────
  const sendChatMessage = async () => {
    const cur      = message
    const isFirst  = messages.length === 0
    const withUser = [...messages, { role: 'user', content: cur }]
    setMessages(withUser)
    saveChat(withUser)
    setMessage('')
    setLoading(true)

    try {
      // Fire AI title in parallel — first message only, never again
      const titlePromise = isFirst
        ? axios.post(`${BASE}/title`, { message: cur }).catch(() => null)
        : Promise.resolve(null)

      // Streaming chat
      const res = await fetch(`${BASE}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: cur, session_id: sessionId }),
      })

      if (!res.ok || !res.body) throw new Error('Stream failed')

      const reader      = res.body.getReader()
      const decoder     = new TextDecoder()
      let   accumulated = ''

      // Insert empty bot bubble immediately so streaming appears live
      setMessages([...withUser, { role: 'assistant', content: '' }])
      setLoading(false)

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        for (const line of chunk.split('\n')) {
          if (line.startsWith('data: ')) {
            const token = line.slice(6)
            if (token === '[DONE]') break
            accumulated += token
            setMessages([...withUser, { role: 'assistant', content: accumulated }])
          }
        }
      }

      const withBot  = [...withUser, { role: 'assistant', content: accumulated }]
      const titleRes = await titlePromise
      const aiTitle  = isFirst ? (titleRes?.data?.title ?? undefined) : undefined
      saveChat(withBot, aiTitle)

    } catch (err) {
      console.error(err)
      setLoading(false)
    } finally {
      inputRef.current?.focus()
    }
  }

  // ── Image generation / editing ────────────────────────────────────────────
  const sendImageRequest = async () => {
    const prompt   = message
    const preview  = attachPreview
    const file     = attachedFile
    const withUser = [
      ...messages,
      { role: 'user', content: prompt, imagePreview: preview ?? undefined },
    ]
    setMessages(withUser)
    saveChat(withUser)
    setMessage('')
    clearAttachment()
    setLoading(true)

    try {
      let imageUrl = ''

      if (file) {
        // Edit existing image
        const formData = new FormData()
        formData.append('prompt', prompt)
        formData.append('file', file)
        const res = await axios.post(`${BASE}/edit-image`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        imageUrl = res.data.image
      } else {
        // Generate new image
        const res = await axios.post(`${BASE}/generate-image`, { prompt })
        imageUrl  = res.data.image
      }

      const withBot = [...withUser, { role: 'assistant', content: '', generatedImage: imageUrl }]
      setMessages(withBot)
      saveChat(withBot)

    } catch (err) {
      console.error(err)
      const withErr = [...withUser, { role: 'assistant', content: 'Failed to generate image. Please try again.' }]
      setMessages(withErr)
      saveChat(withErr)
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const placeholder =
    mode === 'image'
      ? attachedFile ? 'Describe the edit you want…' : 'Describe an image to generate…'
      : 'Ask Kitsune anything…'

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg:        #080810;
          --surface:   #0f0f1a;
          --panel:     #12121f;
          --border:    rgba(255,255,255,0.07);
          --border-hi: rgba(255,255,255,0.14);
          --accent:    #e8501a;
          --accent2:   #f5813a;
          --fox:       #ff6b35;
          --text:      #f0ede8;
          --muted:     #6b6878;
          --user-bg:   #1c1c30;
          --bot-bg:    #111120;
          --r:         16px;
        }

        html, body, #root { height: 100%; background: var(--bg); font-family: 'DM Sans', sans-serif; color: var(--text); }
        .layout { display: flex; height: 100vh; overflow: hidden; background: var(--bg); }

        /* ── Sidebar ── */
        .sidebar {
          width: 268px; flex-shrink: 0;
          display: flex; flex-direction: column;
          background: var(--panel); border-right: 1px solid var(--border);
          transition: width 0.3s ease, opacity 0.3s ease;
          overflow: hidden; z-index: 10;
        }
        .sidebar.closed { width: 0; opacity: 0; pointer-events: none; }

        @media (max-width: 640px) {
          .sidebar { position: fixed; top: 0; left: 0; bottom: 0; width: 80vw; max-width: 300px; box-shadow: 4px 0 32px rgba(0,0,0,0.6); }
          .sidebar.closed { width: 0; opacity: 0; }
        }
        .sidebar-backdrop { display: none; }
        @media (max-width: 640px) {
          .sidebar-backdrop { display: block; position: fixed; inset: 0; background: rgba(0,0,0,0.55); z-index: 9; animation: fadeIn 0.2s ease; }
        }

        .sidebar-head { padding: 28px 20px 20px; border-bottom: 1px solid var(--border); }
        .brand { display: flex; align-items: center; gap: 12px; }
        .brand-icon {
          width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0;
          background: linear-gradient(135deg, var(--accent), var(--accent2));
          display: flex; align-items: center; justify-content: center;
          color: white; box-shadow: 0 0 24px rgba(232,80,26,0.35);
        }
        .brand-name { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: var(--text); }
        .brand-sub  { font-size: 11px; color: var(--fox); letter-spacing: 0.08em; text-transform: uppercase; font-weight: 500; margin-top: 1px; }

        .new-chat-btn {
          margin: 16px; padding: 11px 16px; border-radius: 10px;
          border: 1px solid var(--border-hi); background: transparent; color: var(--text);
          font-family: 'DM Sans', sans-serif; font-size: 13.5px; font-weight: 500;
          cursor: pointer; display: flex; align-items: center; gap: 8px;
          transition: background 0.15s; white-space: nowrap;
        }
        .new-chat-btn:hover { background: rgba(255,255,255,0.05); }
        .new-chat-btn svg { color: var(--accent); }

        .chat-list { flex: 1; overflow-y: auto; padding: 8px 10px; scrollbar-width: thin; scrollbar-color: var(--border) transparent; }
        .chat-list-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); font-weight: 600; padding: 8px 8px 6px; }
        .chat-item { display: flex; align-items: center; gap: 8px; padding: 9px 10px; border-radius: 9px; cursor: pointer; transition: background 0.12s; }
        .chat-item:hover { background: rgba(255,255,255,0.05); }
        .chat-item.active { background: rgba(232,80,26,0.12); }
        .chat-item-icon { color: var(--muted); flex-shrink: 0; }
        .chat-item.active .chat-item-icon { color: var(--accent); }
        .chat-item-title { flex: 1; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text); opacity: 0.8; }
        .chat-item.active .chat-item-title { opacity: 1; }
        .chat-del-btn { background: none; border: none; padding: 2px; cursor: pointer; color: var(--muted); opacity: 0; transition: opacity 0.15s, color 0.15s; display: flex; }
        .chat-item:hover .chat-del-btn { opacity: 1; }
        .chat-del-btn:hover { color: #e05; }

        .sidebar-foot { padding: 14px 16px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 8px; }
        .status-dot   { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 8px #22c55e; }
        .status-label { font-size: 12px; color: var(--muted); }

        /* ── Main ── */
        .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; }
        .main::before {
          content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 0;
          background:
            radial-gradient(ellipse 60% 40% at 70% 0%, rgba(232,80,26,0.06) 0%, transparent 70%),
            radial-gradient(ellipse 50% 50% at 20% 100%, rgba(232,80,26,0.04) 0%, transparent 70%);
        }

        /* ── Topbar ── */
        .topbar {
          position: relative; z-index: 2;
          padding: 12px 14px; border-bottom: 1px solid var(--border);
          display: flex; align-items: center; gap: 10px;
          background: rgba(8,8,16,0.7); backdrop-filter: blur(20px);
        }
        @media (min-width: 641px) { .topbar { padding: 16px 24px; gap: 14px; } }
        .toggle-btn {
          width: 34px; height: 34px; border-radius: 8px;
          border: 1px solid var(--border-hi); background: transparent; color: var(--muted);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: color 0.15s, background 0.15s; flex-shrink: 0;
        }
        .toggle-btn:hover { color: var(--text); background: rgba(255,255,255,0.05); }
        .topbar-title { font-family: 'Syne', sans-serif; font-size: 17px; font-weight: 700; letter-spacing: -0.3px; }
        .topbar-sub   { font-size: 12px; color: var(--muted); margin-top: 1px; }
        .topbar-badge {
          margin-left: auto; padding: 4px 10px; border-radius: 20px;
          background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.2);
          color: #4ade80; font-size: 12px; font-weight: 500;
          display: flex; align-items: center; gap: 6px; white-space: nowrap; flex-shrink: 0;
        }
        .badge-label { display: none; }
        @media (min-width: 400px) { .badge-label { display: inline; } }

        /* ── Messages ── */
        .messages-area {
          flex: 1; overflow-y: auto; padding: 16px 12px;
          display: flex; flex-direction: column; gap: 16px;
          position: relative; z-index: 1;
          scrollbar-width: thin; scrollbar-color: var(--border) transparent;
        }
        @media (min-width: 641px) { .messages-area { padding: 32px 24px; gap: 20px; } }

        .empty-state { margin: auto; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0; animation: fadeUp 0.6s ease both; }
        .empty-fox {
          width: 80px; height: 80px; border-radius: 24px; margin-bottom: 24px; color: var(--fox);
          background: linear-gradient(135deg, rgba(232,80,26,0.2), rgba(245,129,58,0.1));
          border: 1px solid rgba(232,80,26,0.25);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 0 40px rgba(232,80,26,0.15);
        }
        .empty-title { font-family: 'Syne', sans-serif; font-size: 30px; font-weight: 800; letter-spacing: -1px; margin-bottom: 10px; }
        .empty-title span { color: var(--accent); }
        .empty-sub { color: var(--muted); font-size: 15px; line-height: 1.6; max-width: 380px; }
        .chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 28px; }
        .chip {
          padding: 8px 16px; border-radius: 20px; border: 1px solid var(--border-hi);
          background: var(--surface); font-size: 13px; color: var(--muted);
          cursor: pointer; transition: all 0.15s; display: flex; align-items: center; gap: 6px;
        }
        .chip:hover { border-color: var(--accent); color: var(--text); background: rgba(232,80,26,0.08); }
        .chip svg { color: var(--accent); }

        .message-row { display: flex; align-items: flex-end; gap: 10px; animation: fadeUp 0.3s ease both; }
        .user-row { flex-direction: row-reverse; }
        .bot-row  { flex-direction: row; }
        .avatar { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; }
        .bot-avatar  { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: white; box-shadow: 0 0 12px rgba(232,80,26,0.3); }
        .user-avatar { background: var(--user-bg); border: 1px solid var(--border-hi); color: var(--muted); font-family: 'Syne', sans-serif; }
        .fox-icon {}

        .bubble { max-width: min(85%, 640px); border-radius: 18px; padding: 11px 14px; line-height: 1.65; font-size: 14px; word-break: break-word; }
        @media (min-width: 641px) { .bubble { max-width: min(72%, 640px); font-size: 14.5px; padding: 12px 16px; } }
        .user-bubble { background: linear-gradient(135deg, #1e1e35, #1a1a2e); border: 1px solid rgba(255,255,255,0.09); border-bottom-right-radius: 4px; color: var(--text); }
        .bot-bubble  { background: var(--bot-bg); border: 1px solid var(--border); border-bottom-left-radius: 4px; color: var(--text); }

        /* images in bubbles */
        .msg-attachment { width: 100%; max-width: 260px; border-radius: 10px; margin-bottom: 8px; display: block; border: 1px solid var(--border-hi); }
        .generated-img-wrap { position: relative; display: inline-block; width: 100%; }
        .img-skeleton { width: 100%; aspect-ratio: 1; border-radius: 12px; background: linear-gradient(90deg, var(--surface) 25%, rgba(255,255,255,0.04) 50%, var(--surface) 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        .generated-img { width: 100%; max-width: 380px; border-radius: 12px; display: block; border: 1px solid var(--border-hi); }
        .img-download-btn { display: inline-block; margin-top: 8px; padding: 5px 14px; border-radius: 8px; font-size: 12px; background: rgba(232,80,26,0.15); border: 1px solid rgba(232,80,26,0.3); color: var(--accent); text-decoration: none; transition: background 0.15s; }
        .img-download-btn:hover { background: rgba(232,80,26,0.25); }

        /* typing */
        .typing-bubble { display: flex; align-items: flex-end; gap: 10px; animation: fadeUp 0.3s ease both; }
        .typing-dots { display: flex; gap: 5px; align-items: center; padding: 4px 0; }
        .typing-dots span { width: 7px; height: 7px; border-radius: 50%; background: var(--muted); animation: bounce 1.2s ease infinite; }
        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }

        /* ── Input area ── */
        .input-area {
          position: relative; z-index: 2; padding: 12px 12px 14px;
          border-top: 1px solid var(--border);
          background: rgba(8,8,16,0.8); backdrop-filter: blur(20px);
        }
        @media (min-width: 641px) { .input-area { padding: 16px 24px 20px; } }

        /* toolbar */
        .input-toolbar { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; }
        .divider-v { width: 1px; height: 18px; background: var(--border-hi); margin: 0 4px; }

        .mode-toggle { display: flex; gap: 4px; background: var(--surface); border: 1px solid var(--border-hi); border-radius: 10px; padding: 3px; }
        .mode-btn {
          padding: 5px 12px; border-radius: 7px; border: none; background: transparent; color: var(--muted);
          font-family: 'DM Sans', sans-serif; font-size: 12px; font-weight: 500;
          cursor: pointer; transition: all 0.15s; display: flex; align-items: center; gap: 5px; white-space: nowrap;
        }
        .mode-btn.active { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: white; }
        .mode-btn:not(.active):hover { color: var(--text); background: rgba(255,255,255,0.05); }

        .icon-btn {
          width: 34px; height: 34px; border-radius: 8px; border: none; background: transparent; color: var(--muted);
          display: flex; align-items: center; justify-content: center; cursor: pointer; transition: color 0.15s, background 0.15s; flex-shrink: 0;
        }
        .icon-btn:hover { color: var(--text); background: rgba(255,255,255,0.06); }
        .icon-btn.active { color: var(--accent); }

        /* attachment preview */
        .attach-preview { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; padding: 8px 12px; background: var(--surface); border: 1px solid var(--border-hi); border-radius: 10px; }
        .attach-thumb { width: 40px; height: 40px; border-radius: 6px; object-fit: cover; }
        .attach-name  { flex: 1; font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .attach-clear { background: none; border: none; color: var(--muted); cursor: pointer; padding: 2px; display: flex; transition: color 0.15s; }
        .attach-clear:hover { color: #e05; }

        .input-row {
          display: flex; align-items: center; gap: 10px;
          background: var(--surface); border: 1px solid var(--border-hi);
          border-radius: 14px; padding: 6px 6px 6px 18px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input-row:focus-within { border-color: rgba(232,80,26,0.5); box-shadow: 0 0 0 3px rgba(232,80,26,0.08); }
        .input-row.image-mode-active { border-color: rgba(232,80,26,0.3); padding-left: 12px; }

        .chat-input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 15px; line-height: 1.5; caret-color: var(--accent); }
        .chat-input::placeholder { color: var(--muted); }

        .send-btn {
          width: 40px; height: 40px; border-radius: 10px; border: none;
          background: linear-gradient(135deg, var(--accent), var(--accent2));
          color: white; display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: opacity 0.15s, transform 0.1s; flex-shrink: 0;
        }
        .send-btn:hover:not(:disabled) { opacity: 0.88; transform: scale(1.04); }
        .send-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .input-hint { font-size: 11.5px; color: var(--muted); text-align: center; margin-top: 10px; }
        .input-hint kbd { font-family: inherit; padding: 1px 5px; border-radius: 4px; background: rgba(255,255,255,0.07); border: 1px solid var(--border-hi); font-size: 10px; }

        @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeUp  { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce  { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-5px); } }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
      `}</style>

      <div className="layout">
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
        )}

        {/* ── Sidebar ── */}
        <aside className={`sidebar ${sidebarOpen ? '' : 'closed'}`}>
          <div className="sidebar-head">
            <div className="brand">
              <div className="brand-icon">
                <FoxIcon size={22} />
              </div>
              <div>
                <div className="brand-name">Kitsune</div>
                <div className="brand-sub">Your helpful fox 🦊</div>
              </div>
            </div>
          </div>

          <button className="new-chat-btn" onClick={createNewChat}>
            <Plus size={15} /> New conversation
          </button>

          <div className="chat-list">
            {chatSessions.length > 0 && (
              <div className="chat-list-label">Recent</div>
            )}
            {chatSessions.map((chat: any) => (
              <div
                key={chat.id}
                className={`chat-item ${chat.id === sessionId ? 'active' : ''}`}
                onClick={() => loadChat(chat)}
              >
                <MessageSquare size={13} className="chat-item-icon" />
                <span className="chat-item-title">{chat.title}</span>
                <button
                  className="chat-del-btn"
                  onClick={(e) => { e.stopPropagation(); deleteChat(chat.id) }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <div className="sidebar-foot">
            <div className="status-dot" />
            <span className="status-label">Semantic memory active</span>
          </div>
        </aside>

        {/* ── Main ── */}
        <main className="main">
          {/* Topbar */}
          <div className="topbar">
            <button className="toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <ChevronRight size={16} style={{ transform: sidebarOpen ? 'rotate(180deg)' : '', transition: 'transform 0.3s' }} />
            </button>
            <div>
              <div className="topbar-title">AI Assistant</div>
              <div className="topbar-sub">Groq · FAISS · Supabase</div>
            </div>
            <div className="topbar-badge">
              <Zap size={11} /> <span className="badge-label">Online</span>
            </div>
          </div>

          {/* Messages */}
          <div className="messages-area">
            {messages.length === 0 && (
              <div className="empty-state">
                <div className="empty-fox">
                  <FoxIcon size={38} />
                </div>
                <h1 className="empty-title">Hello, <span>Shadow</span> 👋</h1>
                <p className="empty-sub">
                  Kitsune remembers everything. Chat, generate images, or edit photos — all in one place.
                </p>
                <div className="chips">
                  {[
                    'Summarize our last chat',
                    'Help me write code',
                    'Generate a fox in neon city',
                    'Plan my day',
                  ].map((s) => (
                    <button key={s} className="chip" onClick={() => setMessage(s)}>
                      <ChevronRight size={12} /> {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} index={i} />
            ))}

            {loading && (
              <div className="typing-bubble">
                <div className="avatar bot-avatar">
                  <FoxIcon size={16} />
                </div>
                <div className="bubble bot-bubble">
                  {mode === 'image'
                    ? <span style={{ fontSize: 13, color: 'var(--muted)' }}>Generating image…</span>
                    : <TypingDots />
                  }
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="input-area">

            {/* Mode toggle + paperclip */}
            <div className="input-toolbar">
              <div className="mode-toggle">
                <button
                  type="button"
                  className={`mode-btn ${mode === 'chat' ? 'active' : ''}`}
                  onClick={() => { setMode('chat'); clearAttachment() }}
                >
                  <MessageSquare size={12} /> Chat
                </button>
                <button
                  type="button"
                  className={`mode-btn ${mode === 'image' ? 'active' : ''}`}
                  onClick={() => setMode('image')}
                >
                  <Sparkles size={12} /> Image
                </button>
              </div>

              {mode === 'image' && (
                <>
                  <div className="divider-v" />
                  <button
                    type="button"
                    className={`icon-btn ${attachedFile ? 'active' : ''}`}
                    onClick={() => fileRef.current?.click()}
                    title="Attach image to edit"
                  >
                    <Paperclip size={15} />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                </>
              )}
            </div>

            {/* Attachment preview */}
            {attachPreview && (
              <div className="attach-preview">
                <img src={attachPreview} alt="preview" className="attach-thumb" />
                <span className="attach-name">{attachedFile?.name}</span>
                <button type="button" className="attach-clear" onClick={clearAttachment}>
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Input row */}
            <form onSubmit={handleSubmit}>
              <div className={`input-row ${mode === 'image' ? 'image-mode-active' : ''}`}>
                {mode === 'image' && (
                  <ImageIcon size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                )}
                <input
                  ref={inputRef}
                  className="chat-input"
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={placeholder}
                  autoFocus
                />
                <button
                  className="send-btn"
                  type="submit"
                  disabled={loading || !message.trim()}
                >
                  <Send size={16} />
                </button>
              </div>
            </form>

            <p className="input-hint">
              Press <kbd>Enter</kbd> to send ·{' '}
              {mode === 'image'
                ? attachedFile ? 'Edit mode — image attached' : 'Image generation mode'
                : 'Memory powered by FAISS & Supabase'
              }
            </p>
          </div>
        </main>
      </div>
    </>
  )
}