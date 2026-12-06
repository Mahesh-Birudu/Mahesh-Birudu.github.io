export interface PreviewSessionEvent {
  ownerId: string;
  active: boolean;
}

const PREVIEW_SESSION_EVENT_NAME = "chiruflix:preview-session:v1";

export function publishPreviewSession(event: PreviewSessionEvent): void {
  window.dispatchEvent(
    new CustomEvent<PreviewSessionEvent>(PREVIEW_SESSION_EVENT_NAME, { detail: event })
  );
}

export function subscribeToPreviewSessions(
  listener: (event: PreviewSessionEvent) => void
): () => void {
  const handleEvent = (event: Event): void => {
    const detail: unknown = (event as CustomEvent<unknown>).detail;
    if (!detail || typeof detail !== "object") {
      return;
    }

    const data = detail as Record<string, unknown>;
    if (typeof data.ownerId !== "string" || typeof data.active !== "boolean") {
      return;
    }

    listener({ ownerId: data.ownerId, active: data.active });
  };

  window.addEventListener(PREVIEW_SESSION_EVENT_NAME, handleEvent);
  return () => window.removeEventListener(PREVIEW_SESSION_EVENT_NAME, handleEvent);
}
