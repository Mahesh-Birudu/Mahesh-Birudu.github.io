import * as React from 'react';
import { ProfileProvider, presenceDisplay } from '../models/Profile';
export function usePresence(userId: string | undefined, provider: ProfileProvider) {
  const [display, setDisplay] = React.useState(presenceDisplay());
  React.useEffect(() => {
    const abort=new AbortController();
    let active = true; let timer: number | undefined;
    const update=(next:ReturnType<typeof presenceDisplay>):void=>setDisplay(previous=>previous.state===next.state&&previous.label===next.label?previous:next);
    update(presenceDisplay());
    if (!userId || !provider.getPresence) return;
    const refresh = async (): Promise<void> => {
      if (document.visibilityState !== 'hidden') {
        let next = presenceDisplay();
        try { next = presenceDisplay(await provider.getPresence!(userId,abort.signal)); } catch { /* Unknown is never offline. */ }
        if (!active) return;
        update(next);
      }
      if (active) timer = window.setTimeout(() => { void refresh(); }, 60000);
    };
    void refresh();
    return () => { active = false; abort.abort(); window.clearTimeout(timer); };
  }, [userId, provider]);
  return display;
}
