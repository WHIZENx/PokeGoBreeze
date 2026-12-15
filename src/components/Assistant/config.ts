export const assistantPath = '/ai-assistance';

function getAssistantUrl() {
  try {
    const url = new URL(process.env.REACT_APP_AGENT_API_URL?.trim() ?? '');
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol === 'https:' || (local && url.protocol === 'http:')) && !url.username && !url.password) {
      return new URL('/api/v1/chat', url.origin).href;
    }
  } catch {
    return undefined;
  }
}

export const assistantUrl = getAssistantUrl();
