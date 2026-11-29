export interface CopilotConfig { agentUrl: string; }
export const defaultCopilotConfig: CopilotConfig = {agentUrl: ''};

// A link launches Microsoft's authenticated agent host. It is never an API key,
// anonymous embed URL, token endpoint, or assertion that authentication exists.
export function validateCopilotConfig(input: unknown, siteUrl: string): CopilotConfig {
  const value = input as Partial<CopilotConfig> | null;
  if (!value || typeof value.agentUrl !== 'string') throw new Error('Enter a published agent link.');
  const raw = value.agentUrl.trim();
  if (!raw) return {...defaultCopilotConfig};
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error('Use a complete HTTPS agent link.'); }
  const site = new URL(siteUrl);
  const allowed = url.origin === site.origin || ['m365.cloud.microsoft', 'm365copilot.com', 'copilot.microsoft.com'].includes(url.hostname);
  if (url.protocol !== 'https:' || url.username || url.password || !allowed || url.port) {
    throw new Error('Use an HTTPS link on this SharePoint tenant or a Microsoft 365 Copilot agent host.');
  }
  let containsCredential = false;
  url.searchParams.forEach((_value, key) => {if (/token|secret|password|api.?key|authorization|code/i.test(key)) containsCredential = true;});
  if (containsCredential || /token|secret|password|api.?key|authorization|code=/i.test(url.hash)) {
    throw new Error('Use the agent sharing link, without credentials or authentication tokens.');
  }
  return {agentUrl: url.href};
}
