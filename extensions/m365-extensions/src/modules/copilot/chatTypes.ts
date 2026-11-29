export interface AgentReply { id?: string; text: string; }
export interface AgentChatSession {
  send(question: string, receive: (reply: AgentReply) => void, signal: AbortSignal): Promise<void>;
  reset(): void;
}
