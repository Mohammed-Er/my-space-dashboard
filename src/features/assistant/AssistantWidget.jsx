import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  History,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import {
  archiveConversation,
  deleteConversation,
  listConversations,
  listMessages,
  sendMessage,
} from '../../services/assistant';
import {
  STARTER_PROMPTS,
  formatAssistantError,
  summarizeContextSources,
} from './assistantUtils';

function SourceChip({ contextSummary }) {
  const [open, setOpen] = useState(false);
  const summary = summarizeContextSources(contextSummary);
  if (!summary.label) return null;

  return (
    <div className="ai-source-wrap">
      <button
        type="button"
        className="ai-source-toggle"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        <span>{summary.label}</span>
      </button>

      {open && (
        <div className="ai-source-details">
          {(summary.asOfDate || summary.timezone) && (
            <div className="ai-source-meta">
              As of {summary.asOfDate || '—'} ({summary.timezone || 'UTC'})
              {summary.mode ? ` · ${summary.mode} context` : ''}
            </div>
          )}
          {summary.details.map((row) => (
            <div key={row.domain} className="ai-source-row">
              <strong className="ai-source-domain">{row.domain}</strong>
              <span>
                {row.count} record{row.count === 1 ? '' : 's'}
                {row.extra ? ` (${row.extra})` : ''}
              </span>
            </div>
          ))}
          {summary.omitted.length > 0 && (
            <div className="ai-source-omitted">
              Excluded/empty: {summary.omitted.join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [loadingConvs, setLoadingConvs] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [hasLoadedConvs, setHasLoadedConvs] = useState(false);

  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [lastFailedMessage, setLastFailedMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const endRef = useRef(null);
  const inputRef = useRef(null);
  const tempIdRef = useRef(0);

  const loadConversations = useCallback(async () => {
    setLoadingConvs(true);
    const { data, error: err } = await listConversations();
    setLoadingConvs(false);
    setHasLoadedConvs(true);
    if (err) {
      setError(formatAssistantError(err));
      return;
    }
    setConversations(data);
  }, []);

  useEffect(() => {
    if (isOpen && !hasLoadedConvs) {
      const timer = setTimeout(() => {
        loadConversations();
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, hasLoadedConvs, loadConversations]);

  useEffect(() => {
    if (isOpen && !showHistory) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, isOpen, showHistory]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !deleteTarget) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, deleteTarget]);

  const handleSelectConversation = async (convId) => {
    setError('');
    setLastFailedMessage(null);
    setActiveConvId(convId);
    setShowHistory(false);
    setLoadingMsgs(true);
    const { data, error: err } = await listMessages(convId);
    setLoadingMsgs(false);
    if (err) {
      setError(formatAssistantError(err));
      setMessages([]);
      return;
    }
    setMessages(data);
  };

  const handleNewConversation = () => {
    setError('');
    setLastFailedMessage(null);
    setActiveConvId(null);
    setMessages([]);
    setShowHistory(false);
    inputRef.current?.focus();
  };

  const handleArchiveConversation = async (conv) => {
    setError('');
    const { error: err } = await archiveConversation(conv.id);
    if (err) {
      setError(formatAssistantError(err));
      return;
    }
    setConversations((prev) => prev.filter((item) => item.id !== conv.id));
    if (activeConvId === conv.id) {
      setActiveConvId(null);
      setMessages([]);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: err } = await deleteConversation(deleteTarget.id);
    setDeleting(false);
    if (err) {
      setError(formatAssistantError(err));
      return;
    }
    setConversations((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    if (activeConvId === deleteTarget.id) {
      setActiveConvId(null);
      setMessages([]);
    }
    setDeleteTarget(null);
  };

  const submitPrompt = async (textToSend) => {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed || sending) return;

    setError('');
    setLastFailedMessage(null);
    setSending(true);
    setDraft('');
    setShowHistory(false);

    tempIdRef.current += 1;
    const tempUserId = `temp-user-${tempIdRef.current}`;
    const tempUserMsg = {
      id: tempUserId,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    const { data, error: err } = await sendMessage({
      conversationId: activeConvId,
      message: trimmed,
    });
    setSending(false);

    if (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
      setError(formatAssistantError(err));
      setLastFailedMessage(trimmed);
      return;
    }

    const nextConvId = data?.conversationId ?? activeConvId;
    if (!activeConvId && nextConvId) {
      setActiveConvId(nextConvId);
      loadConversations();
    }

    tempIdRef.current += 1;
    const assistantMsg = data?.message ?? {
      id: `assistant-${tempIdRef.current}`,
      role: 'assistant',
      content: 'No response content returned.',
      context_summary: {},
    };
    setMessages((prev) => [...prev, assistantMsg]);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(draft);
    }
  };

  return (
    <div className="ai-widget-root">
      {!isOpen ? (
        <button
          type="button"
          className="ai-fab"
          onClick={() => setIsOpen(true)}
          aria-label="Open My Space AI Assistant"
          title="AI Assistant"
        >
          <Sparkles size={20} strokeWidth={2} />
        </button>
      ) : (
        <section
          className={`ai-panel${isExpanded ? ' expanded' : ''}`}
          role="dialog"
          aria-label="My Space AI Assistant"
        >
          <header className="ai-header">
            <div className="ai-header-title">
              <Sparkles size={16} className="ai-header-icon" />
              <span>Assistant</span>
            </div>

            <div className="ai-header-actions">
              <button
                type="button"
                className={`ai-hdr-btn${showHistory ? ' active' : ''}`}
                onClick={() => {
                  const next = !showHistory;
                  setShowHistory(next);
                  if (next) loadConversations();
                }}
                aria-label="Conversation history"
                title="History"
              >
                <History size={15} />
              </button>
              <button
                type="button"
                className="ai-hdr-btn"
                onClick={handleNewConversation}
                aria-label="New conversation"
                title="New conversation"
              >
                <Plus size={16} />
              </button>
              <button
                type="button"
                className="ai-hdr-btn ai-expand-btn"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-label={isExpanded ? 'Restore panel size' : 'Expand panel'}
                title={isExpanded ? 'Restore size' : 'Expand'}
              >
                {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                type="button"
                className="ai-hdr-btn"
                onClick={() => setIsOpen(false)}
                aria-label="Minimize assistant"
                title="Minimize"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                className="ai-hdr-btn"
                onClick={() => setIsOpen(false)}
                aria-label="Close assistant"
                title="Close"
              >
                <X size={15} />
              </button>
            </div>
          </header>

          {showHistory ? (
            <div className="ai-history">
              <div className="ai-history-head">
                <span>Conversations</span>
                <button type="button" className="text-link" onClick={handleNewConversation}>
                  + New
                </button>
              </div>

              {loadingConvs ? (
                <p className="ai-empty-hint">Loading conversations...</p>
              ) : conversations.length === 0 ? (
                <p className="ai-empty-hint">No conversations yet.</p>
              ) : (
                <div className="ai-conv-list">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`ai-conv-row${conv.id === activeConvId ? ' active' : ''}`}
                    >
                      <button
                        type="button"
                        className="ai-conv-select"
                        onClick={() => handleSelectConversation(conv.id)}
                      >
                        {conv.title}
                      </button>
                      <div className="ai-conv-actions">
                        <button
                          type="button"
                          className="row-icon-btn"
                          onClick={() => handleArchiveConversation(conv)}
                          aria-label={`Archive ${conv.title}`}
                          title="Archive"
                        >
                          <Archive size={13} />
                        </button>
                        <button
                          type="button"
                          className="row-icon-btn danger"
                          onClick={() => setDeleteTarget(conv)}
                          aria-label={`Delete ${conv.title}`}
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="ai-messages">
              {loadingMsgs ? (
                <p className="ai-empty-hint">Loading messages...</p>
              ) : messages.length === 0 ? (
                <div className="ai-empty">
                  <p className="ai-empty-title">How can I help today?</p>
                  <p className="ai-empty-hint">
                    Read-only answers grounded in your active tasks, projects, goals, habits,
                    opportunities, and skills. Private notes &amp; journal entries stay excluded.
                  </p>
                  <div className="ai-suggestions">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="ai-suggestion-chip"
                        disabled={sending}
                        onClick={() => submitPrompt(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`ai-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}
                  >
                    <div className="ai-bubble-content">{msg.content}</div>
                    {msg.role === 'assistant' && (
                      <SourceChip contextSummary={msg.context_summary} />
                    )}
                  </div>
                ))
              )}

              {sending && (
                <div className="ai-bubble assistant ai-typing" role="status" aria-live="polite">
                  Thinking...
                </div>
              )}

              {error && (
                <div className="error-box ai-error" role="alert">
                  <span>{error}</span>
                  {lastFailedMessage && (
                    <button
                      type="button"
                      className="btn ai-retry-btn"
                      onClick={() => submitPrompt(lastFailedMessage)}
                    >
                      <RotateCcw size={13} />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}
              <div ref={endRef} />
            </div>
          )}

          <form
            className="ai-composer"
            onSubmit={(event) => {
              event.preventDefault();
              submitPrompt(draft);
            }}
          >
            <textarea
              ref={inputRef}
              className="ai-input"
              rows={1}
              placeholder="Ask about your tasks, goals, or deadlines..."
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              aria-label="Message the AI assistant"
            />
            <button
              type="submit"
              className="ai-send-btn"
              disabled={sending || !draft.trim()}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete conversation"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" and all of its messages?`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
