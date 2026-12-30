import { useEffect, useRef, useState } from 'react';
import { Stage } from '../engine/stage';
import { Home } from './Home';
import { Lesson } from './Lesson';
import { Sidebar } from './Sidebar';
import { byId, useProgress } from './store';

interface Route { page: 'home' | 'lesson'; id: string; step: number; }
const parse = (): Route => {
  const [, page, id, step] = location.hash.split('/');
  if (page === 'lesson' && byId.has(id)) return { page: 'lesson', id, step: Math.max(0, (parseInt(step, 10) || 1) - 1) };
  return { page: 'home', id: '', step: 0 };
};

const words = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** `without3d` holds the reason when the scenes have failed and the page runs on words alone. */
export function App({ without3d = '' }: { without3d?: string }) {
  const [route, setRoute] = useState(parse);
  const [menu, setMenu] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [trouble, setTrouble] = useState(without3d);
  const host = useRef<HTMLDivElement>(null);
  const { theme } = useProgress();

  useEffect(() => {
    const f = () => setRoute(parse());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);

  useEffect(() => {
    if (trouble) return;
    let s: Stage | null = null; let live = true;
    // Lettering on the models is drawn with these fonts, so they have to be there first.
    const fonts = ['650 condensed 40px "Archivo Variable"', '760 condensed 40px "Archivo Variable"', '560 30px "Red Hat Mono Variable"'].map(async (f) => document.fonts?.load(f, 'Docker 0123'));
    Promise.race([Promise.allSettled(fonts), new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (!live || !host.current) return;
      try { s = new Stage(host.current); s.onError = (e) => { console.error(e); setTrouble(words(e)); }; setStage(s); } catch (e) { setTrouble(words(e)); }
    });
    return () => { live = false; s?.dispose(); setStage(null); };
  }, [trouble]);

  useEffect(() => { stage?.theme(theme); }, [stage, theme]);
  useEffect(() => { if (route.page === 'home') scrollTo(0, 0); setMenu(false); }, [route.page, route.id]);

  return (
    <div className={`app ${route.page}`}>
      {route.page === 'lesson' && <Sidebar current={route.id} open={menu} onClose={() => setMenu(false)} />}
      {menu && <button type="button" className="shade" aria-label="Close the lesson list" onClick={() => setMenu(false)} />}
      <div className="stage" ref={host} role="img" aria-label={route.page === 'home' ? 'A container yard with one container for every lesson' : `3D scene for ${byId.get(route.id)?.title}. The steps beside it describe what happens.`}>
        {trouble && <div className="no3d"><p>The 3D scenes can’t be shown right now. The text and commands of every lesson still work.</p><p>Reload the page to try again. If this message comes back, turn on hardware acceleration in the browser’s settings or use another browser.</p><p><small>What went wrong: {trouble}</small></p></div>}
      </div>
      {route.page === 'home' ? <Home stage={stage} /> : <Lesson id={route.id} step={route.step} stage={stage} onMenu={() => setMenu(true)} />}
    </div>
  );
}
