import * as React from 'react';
import {Icon} from '@fluentui/react/lib/Icon';
import {CopilotConfig} from './config';
import {AssistantLogo} from './AssistantLogo';
import {ChatPanel} from './ChatPanel';
import {AgentChatSession} from './chatTypes';

interface Props {
  config: CopilotConfig;
  siteUrl: string;
  onSave?: (value: CopilotConfig) => Promise<void>;
  createSession?: () => AgentChatSession;
}

export const CopilotLauncher: React.FC<Props> = ({createSession}) => {
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLElement>(null);
  const close = (): void => {setOpen(false); trigger.current?.focus();};
  React.useEffect(() => {if (open) panel.current?.focus();}, [open]);
  return <div className="ds-copilot">
    {open && <section id="ds-copilot-panel" className="ds-copilot-panel ds-copilot-chat-panel" role="dialog" aria-modal="false" aria-labelledby="ds-copilot-title" tabIndex={-1} ref={panel}
      onKeyDown={event => {if (event.key === 'Escape') {event.stopPropagation();close();}}}>
      <header className="ds-copilot-heading"><span className="ds-copilot-mark"><AssistantLogo idPrefix="heading"/></span><div className="ds-copilot-heading-text"><h2 id="ds-copilot-title">Dev Stories assistant</h2><span>Intranet assistant</span></div><button type="button" aria-label="Close assistant" title="Close" onClick={close}><Icon iconName="ChromeClose" aria-hidden="true"/></button></header>
      <ChatPanel createSession={createSession}/>
    </section>}
    <button type="button" className="ds-copilot-trigger" ref={trigger} title={open ? 'Minimize Dev Stories assistant' : 'Open Dev Stories assistant'} aria-label={open ? 'Minimize Dev Stories assistant' : 'Open Dev Stories assistant'} aria-expanded={open} aria-controls={open ? 'ds-copilot-panel' : undefined} onClick={() => open ? close() : setOpen(true)}><AssistantLogo idPrefix="launcher"/></button>
  </div>;
};
