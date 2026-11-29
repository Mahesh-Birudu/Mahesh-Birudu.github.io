import {AgentChatSession, AgentReply} from './chatTypes';

// Browser-native implementation of the official Agents SDK conversation protocol.
// Protocol reference: microsoft/Agents-for-js, agents-copilotstudio-client.
// No token, transcript, or conversation ID is persisted in browser storage.
const connection = 'https://defaultc494bf0b41074675bf1af5ecd654a7.d3.environment.api.powerplatform.com/copilotstudio/agenticruntime/3p/dataverse-backed/authenticated/bots/crcea_devstoriesintranetassistant_Rh2VfX/conversations?api-version=2022-03-01-preview';

interface Activity {type?: string; id?: string; text?: string; conversation?: {id?: string};}
export class CopilotSdkSession implements AgentChatSession {
  private conversationId = '';
  public constructor(private readonly getToken: () => Promise<string>, private readonly request: typeof fetch = (input, init) => fetch(input, init)) {}
  public reset(): void {this.conversationId = '';}
  public async send(question: string, receive: (reply: AgentReply) => void, signal: AbortSignal): Promise<void> {
    let token: string;
    try {token = await this.getToken();} catch {
      throw new Error('Your work account could not connect. Ask an administrator to approve the SharePoint Power Platform API permission, then sign in again.');
    }
    if (signal.aborted) throw new Error('Request cancelled.');
    try {
      if (!this.conversationId) {
        await this.stream(connection, {emitStartConversationEvent: false, locale: 'en-US'}, token, signal, () => undefined);
        if (!this.conversationId) throw new Error('The agent did not start a conversation. Check agent access and Copilot capacity with your administrator.');
      }
      const url = new URL(connection);
      url.pathname += '/' + encodeURIComponent(this.conversationId);
      await this.stream(url.href, {activity: {type: 'message', text: question, conversation: {id: this.conversationId}}}, token, signal, receive);
    } catch (error) {this.reset(); throw error;}
  }
  private async stream(url: string, body: unknown, token: string, signal: AbortSignal, receive: (reply: AgentReply) => void): Promise<void> {
    const response = await this.request(url, {
      method: 'POST', headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'text/event-stream'},
      body: JSON.stringify(body), signal, credentials: 'omit', redirect: 'error'
    });
    if (!response.ok) {
      const diagnostic = await serviceDiagnostic(response);
      if (response.status === 401 || response.status === 403) throw new Error('Your work account is not authorized to chat with this agent. Ask your administrator to check agent sharing and the Power Platform API permission.' + diagnostic);
      if (response.status === 402 || response.status === 429) throw new Error('The agent has no available capacity or is busy. Ask your administrator to check Copilot credits, then try again later.' + diagnostic);
      throw new Error('The agent is unavailable (HTTP ' + response.status + '). Please try again later.' + diagnostic);
    }
    const id = response.headers.get('x-ms-conversationid');
    if (id) this.conversationId = id;
    if (!response.headers.get('content-type')?.includes('text/event-stream') || !response.body) throw new Error('The agent returned an unsupported response.');
    const reader = response.body.getReader(); const decoder = new TextDecoder();
    let buffer = ''; let ended = false;
    const consume = (frame: string): void => {
      let event = ''; const data: string[] = [];
      frame.split('\n').forEach(line => {
        const colon = line.indexOf(':'); const key = colon < 0 ? line : line.slice(0, colon);
        const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
        if (key === 'event') event = value;
        if (key === 'data') data.push(value);
      });
      if (event === 'end') {ended = true; return;}
      if (event !== 'activity' || !data.length) return;
      const activity = JSON.parse(data.join('\n')) as Activity;
      if (activity.conversation?.id) this.conversationId = activity.conversation.id;
      if (activity.type === 'message' && typeof activity.text === 'string') receive({id: activity.id, text: activity.text});
      if (activity.type === 'error') throw new Error('The agent could not complete the request. Ask your administrator to check agent access and Copilot capacity.');
    };
    try {
      while (!ended) {
        const chunk = await reader.read();
        buffer += decoder.decode(chunk.value, {stream: !chunk.done});
        let match: RegExpExecArray | null;
        while ((match = /\r?\n\r?\n/.exec(buffer)) !== null) {
          consume(buffer.slice(0, match.index).replace(/\r\n/g, '\n'));
          buffer = buffer.slice(match.index + match[0].length);
          if (ended) break;
        }
        if (buffer.length > 2000000) throw new Error('The agent response is too large.');
        if (chunk.done) {if (buffer.trim()) consume(buffer.replace(/\r\n/g, '\n')); break;}
      }
    } finally {await reader.cancel().catch(() => undefined); reader.releaseLock();}
  }
}


// Only structured service diagnostics are exposed; never headers or bearer tokens.
export async function serviceDiagnostic(response: Response): Promise<string> {
  let detail = '';
  try {
    const body = await response.json() as {error?: {code?: unknown; message?: unknown}; code?: unknown; message?: unknown};
    const error = body.error || body;
    const code = typeof error.code === 'string' ? error.code.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 100) : '';
    const message = typeof error.message === 'string' ? error.message
      .replace(/Bearer\s+\S+/gi, '[redacted]')
      .replace(/[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{10,}/g, '[redacted]')
      .replace(/[\r\n\t]/g, ' ').slice(0, 500) : '';
    detail = [code, message].filter(Boolean).join(': ');
  } catch { /* Never expose unstructured bodies or a JSON parser error. */ }
  return ' (HTTP ' + response.status + (detail ? '; ' + detail : '') + ')';
}
