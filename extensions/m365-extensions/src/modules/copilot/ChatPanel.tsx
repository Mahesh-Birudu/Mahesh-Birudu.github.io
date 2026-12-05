import * as React from 'react';
import {Icon} from '@fluentui/react/lib/Icon';
import {initializeIcons} from '@fluentui/react/lib/Icons';
import {AgentChatSession, AgentReply} from './chatTypes';

initializeIcons(undefined, {disableWarnings: true});

interface Message {id: string; role: 'user' | 'assistant'; text: string;}
interface Props {createSession?: () => AgentChatSession;userName?:string;}

// Render text as React nodes, never HTML from a model. Only HTTPS source links
// are clickable; scripts, data URLs and credential-bearing URLs remain text.
export function answerText(text: string): React.ReactNode[] {
  const result: React.ReactNode[] = []; const pattern = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
  let offset = 0; let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    result.push(text.slice(offset, match.index));
    let safe = false;
    try {const url = new URL(match[2]); safe = !url.username && !url.password;} catch { /* Leave malformed links as text. */ }
    result.push(safe ? <a key={match.index} href={match[2]} target="_blank" rel="noopener noreferrer">{match[1]}</a> : match[0]);
    offset = match.index + match[0].length;
  }
  result.push(text.slice(offset)); return result;
}

export const ChatPanel: React.FC<Props> = ({createSession,userName}) => {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [draft, setDraft] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const session = React.useRef<AgentChatSession>();
  const request = React.useRef<AbortController>();
  const nextId = React.useRef(0);
  const log = React.useRef<HTMLDivElement>(null);
  const composer = React.useRef<HTMLTextAreaElement>(null);
  React.useLayoutEffect(() => {if (composer.current) {composer.current.style.height = 'auto'; composer.current.style.height = Math.min(96, composer.current.scrollHeight) + 'px';}}, [draft]);
  React.useEffect(() => () => {request.current?.abort(); request.current = undefined; session.current?.reset();}, []);
  React.useEffect(() => {if (log.current) log.current.scrollTop = log.current.scrollHeight;}, [messages, busy, error]);

  const send = async (question: string): Promise<void> => {
    const text = question.trim(); if (!text || request.current || !createSession) return;
    const controller = new AbortController(); request.current = controller;
    const turn = String(++nextId.current); let received = false;
    setDraft(''); setError(''); setBusy(true);
    setMessages(value => [...value, {id: turn + '-user', role: 'user', text}]);
    const timer = window.setTimeout(() => controller.abort(), 90000);
    try {
      if (!session.current) session.current = createSession();
      await session.current.send(text, (reply: AgentReply) => {
        if (controller.signal.aborted || !reply.text.trim()) return;
        received = true;
        const id = turn + '-' + (reply.id || String(++nextId.current));
        setMessages(value => value.some(item => item.id === id)
          ? value.map(item => item.id === id ? {...item, text: reply.text} : item)
          : [...value, {id, role: 'assistant', text: reply.text}]);
      }, controller.signal);
      if (!received && !controller.signal.aborted) setError('The agent did not return an answer. Please try a new chat.');
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to reach the assistant. Try again later.');
    } finally {
      window.clearTimeout(timer);
      if (request.current === controller) {
        request.current = undefined; setBusy(false);
        if (controller.signal.aborted) {session.current?.reset(); setError('The request was stopped or timed out. Start a new chat before sending again.');}
      }
    }
  };
  return <div className="ds-chat">
    <div className="ds-chat-toolbar"><span><Icon iconName="Lock" aria-hidden="true"/>Work account</span><button type="button" disabled={busy} onClick={() => {session.current?.reset();setMessages([]);setError('');setDraft('');}}><Icon iconName="Add" aria-hidden="true"/>New chat</button></div>
    <div className="ds-chat-log" ref={log} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions text">
      {!messages.length && <div className="ds-chat-welcome"><h3>{userName?'Hi '+userName.trim().split(/\s+/)[0]+', how can I help today?':'How can I help today?'}</h3><p>Find a policy, resource or colleague.</p><div className="ds-chat-suggestions">{['Find our leave policy', 'Get IT support', 'Help for new starters'].map(text => <button key={text} type="button" disabled={!createSession} onClick={() => {void send(text);}}>{text}</button>)}</div></div>}
      {messages.map(message => <div className={'ds-chat-message ds-chat-message-' + message.role} key={message.id}><strong>{message.role === 'user' ? 'You' : 'Dev Stories'}</strong><div>{answerText(message.text)}</div></div>)}
      {busy && <div className="ds-chat-status" role="status">The assistant is responding…</div>}
      {error && <div className="ds-chat-error" role="alert">{error}</div>}
      {!createSession && <div className="ds-chat-status">Authenticated chat is not configured in this preview.</div>}
    </div>
    <form className="ds-chat-composer" onSubmit={event => {event.preventDefault();void send(draft);}}>
      <label htmlFor="ds-chat-question" className="ds-chat-sr-only">Message Dev Stories assistant</label>
      <textarea ref={composer} id="ds-chat-question" rows={1} maxLength={8000} value={draft} disabled={!createSession || busy} placeholder="Ask Dev Stories…" onChange={event => setDraft(event.target.value)} onKeyDown={event => {if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {event.preventDefault();void send(draft);}}}/>
      {!draft.trim() && <span className="ds-chat-empty-icon" aria-hidden="true"><Icon iconName="Chat"/></span>}
      {!!draft.trim() && <button type="submit" disabled={!createSession || busy || !draft.trim()} aria-label="Send message" title="Send message"><Icon iconName="Up" aria-hidden="true"/></button>}
    </form>
    <p className="ds-chat-footer"><Icon iconName="Info" aria-hidden="true"/>AI can make mistakes. Check sources.</p>
  </div>;
};
