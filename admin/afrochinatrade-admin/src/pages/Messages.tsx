import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle, Send } from 'lucide-react'
import { api, session } from '@/lib/api'
import { ago, label } from '@/lib/format'
import { useAction, useLoad } from '@/lib/hooks'
import { Avatar, Empty, Head, Problem, Rows, Tabs } from '@/ui/kit'

type View = 'all' | 'unread' | 'quote_request'

export default function Messages() {
  const { threadId } = useParams()
  const nav = useNavigate()
  const [view, setView] = useState<View>('all')
  const threads = useLoad(() => api.get('/messages/threads', { limit: 50 }), [])

  // Check for new messages every 20 seconds while this page is open.
  useEffect(() => {
    const t = setInterval(() => threads.reload(true), 20_000)
    return () => clearInterval(t)
  }, [threads.reload])

  const all: any[] = (threads.data as any[]) || []
  const rows = useMemo(() => all.filter((t) => (view === 'all' ? true : view === 'unread' ? t.unreadCount > 0 : t.threadType === 'quote_request')), [all, view])
  const unread = all.filter((t) => t.unreadCount > 0).length

  return (
    <>
      <Head title="Messages" note={unread ? `${unread} ${unread === 1 ? 'conversation has' : 'conversations have'} messages you haven’t read.` : 'You’re up to date with every customer conversation.'} />
      {threads.error ? (
        <Problem message={threads.error} retry={() => threads.reload()} />
      ) : (
        <div className={`inbox ${threadId ? 'reading' : ''}`}>
          <div className="threads">
            <div style={{ padding: 10, borderBottom: '1px solid var(--rule)' }}>
              <Tabs
                value={view}
                onChange={setView}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'unread', label: 'Unread', count: unread || undefined },
                  { value: 'quote_request', label: 'Quotes' },
                ]}
              />
            </div>
            {threads.loading && !threads.data ? (
              <Rows />
            ) : rows.length === 0 ? (
              <Empty title={view === 'unread' ? 'Nothing unread' : 'No conversations'} icon={<MessageCircle size={28} />}>
                Customers start chats from a product page or the help screen.
              </Empty>
            ) : (
              rows.map((t) => (
                <button key={t.threadId} className={`thread ${t.threadId === threadId ? 'on' : ''} ${t.unreadCount ? 'unread' : ''}`} onClick={() => nav(`/messages/${t.threadId}`)}>
                  <Avatar name={t.customerName} />
                  <div style={{ minWidth: 0 }}>
                    <b className="clip" style={{ display: 'block' }}>{t.customerName}</b>
                    {t.productName && <small className="clip" style={{ display: 'block' }}>{t.threadType === 'quote_request' ? 'Quote: ' : 'About: '}{t.productName}</small>}
                    <p className="clip">{t.lastMessage}</p>
                  </div>
                  <div style={{ display: 'grid', justifyItems: 'end', gap: 6 }}>
                    <small>{ago(t.lastMessageAt).replace(' ago', '')}</small>
                    {t.unreadCount > 0 && <span className="dot-count">{t.unreadCount}</span>}
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="convo">
            {threadId ? (
              <Conversation key={threadId} threadId={threadId} onSent={() => threads.reload(true)} />
            ) : (
              <Empty title="Pick a conversation" icon={<MessageCircle size={30} />}>Replies go straight to the customer’s app as a notification.</Empty>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function Conversation({ threadId, onSent }: { threadId: string; onSent: () => void }) {
  const chat = useLoad(() => api.get(`/messages/threads/${threadId}`, { limit: 100 }), [threadId])
  const [text, setText] = useState('')
  const { busy, run } = useAction()
  const end = useRef<HTMLDivElement>(null)
  const thread = chat.data?.thread
  const messages: any[] = chat.data?.messages || []

  useEffect(() => {
    const t = setInterval(() => chat.reload(true), 15_000)
    return () => clearInterval(t)
  }, [chat.reload])

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
    if (session.isDemo()) return
    messages.filter((m) => !m.isRead && m.senderRole === 'customer').forEach((m) => api.patch(`/messages/${m.id}/read`))
    if (messages.some((m) => !m.isRead && m.senderRole === 'customer')) onSent()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length])

  async function send(e?: React.FormEvent) {
    e?.preventDefault()
    const body = text.trim()
    if (!body) return
    const res = await run(() => api.post('/messages', { threadId, text: body }))
    if (res.ok) {
      setText('')
      chat.setData({ thread, messages: [...messages, res.data?.message ?? res.data] })
      onSent()
    }
  }

  if (chat.error) return <div style={{ padding: 20 }}><Problem message={chat.error} retry={() => chat.reload()} /></div>
  if (!chat.data) return <Rows />

  return (
    <>
      <div className="convo-head">
        <Link to="/messages" className="btn quiet sm icon" aria-label="Back to conversations">
          <ArrowLeft size={16} />
        </Link>
        <Avatar name={thread?.customerName} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <b>{thread?.customerName}</b>
          <div className="small faint">{label(thread?.threadType)}</div>
        </div>
        {thread?.customerId && (
          <Link className="btn sm" to={`/customers/${typeof thread.customerId === 'object' ? thread.customerId.id : thread.customerId}`}>
            View customer
          </Link>
        )}
      </div>
      <div className="convo-body">
        {thread?.productName && (
          <div className="product-ref">
            {thread.productImage && <img className="thumb" src={thread.productImage} alt="" />}
            <span>
              Asking about <b>{thread.productName}</b>
            </span>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.senderRole === 'admin' ? 'us' : 'them'}`}>
            {m.text}
            <small>
              {m.senderRole === 'admin' ? m.senderName || 'Store team' : ''} {ago(m.createdAt)}
            </small>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="composer" onSubmit={send}>
        <textarea
          className="textarea"
          placeholder={`Reply to ${thread?.customerName?.split(' ')[0] || 'customer'}…`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          aria-label="Reply"
        />
        <button className="btn primary" disabled={busy || !text.trim()}>
          <Send size={15} /> Send
        </button>
      </form>
    </>
  )
}
