import * as React from 'react';
import {createPortal} from 'react-dom';
import {Icon} from '@fluentui/react/lib/Icon';
import {CopilotConfig} from './config';
import {AssistantLogo} from './AssistantLogo';
import {ChatPanel} from './ChatPanel';
import {AgentChatSession} from './chatTypes';

interface Props {
  config: CopilotConfig;
  siteUrl: string;
  userName?: string;
  onSave?: (value: CopilotConfig) => Promise<void>;
  createSession?: () => AgentChatSession;
}

export const CopilotLauncher: React.FC<Props> = ({createSession,userName}) => {
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDialogElement>(null);
  const close = (): void => {setOpen(false); trigger.current?.focus();};
  React.useEffect(() => {if (!open || !panel.current) return; const el=panel.current; el.showModal(); const overflow=document.body.style.overflow; document.body.style.overflow='hidden'; return ()=>{el.close();document.body.style.overflow=overflow;trigger.current?.focus();};}, [open]);
  return <div className="ds-copilot">
    {open && createPortal(<dialog id="ds-copilot-panel" className="ds-copilot-panel ds-copilot-chat-panel" aria-labelledby="ds-copilot-title" tabIndex={-1} ref={panel}
      onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===panel.current)close();}} onKeyDown={event => {if (event.key === 'Escape') {event.stopPropagation();close();}}}>
      <header className="ds-copilot-heading"><span className="ds-copilot-mark"><AssistantLogo idPrefix="heading"/></span><div className="ds-copilot-heading-text"><h2 id="ds-copilot-title">Ask Dev Stories</h2></div><button type="button" aria-label="Close assistant" title="Close" onClick={close}><Icon iconName="ChromeClose" aria-hidden="true"/></button></header>
      <ChatPanel createSession={createSession} userName={userName}/>
    </dialog>,document.body)}
    <button type="button" className="ds-copilot-trigger" ref={trigger} title={open ? 'Minimize Dev Stories assistant' : 'Open Dev Stories assistant'} aria-label={open ? 'Minimize Dev Stories assistant' : 'Open Dev Stories assistant'} aria-expanded={open} aria-controls={open ? 'ds-copilot-panel' : undefined} onClick={() => open ? close() : setOpen(true)}><AssistantLogo idPrefix="launcher"/></button>
  </div>;
};
