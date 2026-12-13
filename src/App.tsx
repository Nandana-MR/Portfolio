import { useEffect, useState } from 'react';
import { ToastProvider } from './components/Toast';
import { Loader } from './components/Loader';
import { Curtain } from './components/Curtain';
import { Cursor } from './components/Cursor';
import { ScrollProgress } from './components/ScrollProgress';
import { Nav } from './components/Nav';
import { Chapter } from './components/Chapter';
import { Hero } from './components/sections/Hero';
import { About } from './components/sections/About';
import { Skills } from './components/sections/Skills';
import { Interests } from './components/sections/Interests';
import { Experience } from './components/sections/Experience';
import { Leadership } from './components/sections/Leadership';
import { Projects } from './components/sections/Projects';
import { Education } from './components/sections/Education';
import { Certifications } from './components/sections/Certifications';
import { CreativeRoom } from './components/sections/CreativeRoom';
import { Connect } from './components/sections/Connect';
import { Contact } from './components/sections/Contact';
import { Footer } from './components/sections/Footer';
import { Letterbox } from './components/Letterbox';
import { Atmosphere } from './components/Atmosphere';
import { useLenis } from './hooks/useLenis';
import { useReducedMotion } from './hooks/useMedia';
import { ScrollTrigger } from './lib/gsap';

export default function App() {
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  useLenis(reduced);

  // Fonts and images change layout height, so re-measure scroll triggers once everything has loaded.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh);
    return () => window.removeEventListener('load', refresh);
  }, []);

  // The page is a sequence of scenes. Each Chapter has its own light (tone) and opens like an iris as it slides in.
  return (
    <ToastProvider>
      <a className="skip" href="#about">Skip to content</a>
      <Loader onDone={() => setReady(true)} />
      <Letterbox ready={ready} />
      <Atmosphere />
      <Curtain />
      <Cursor />
      <ScrollProgress />
      <Nav ready={ready} />
      <main id="main">
        <Hero ready={ready} />
        <Chapter tone="navy" num="01" title="About"><About /></Chapter>
        <Chapter tone="abyss" num="02" title="Education"><Education /></Chapter>
        <Chapter tone="navy" num="03" title="Interests"><Interests /></Chapter>
        <Chapter tone="abyss" num="04" title="Skills"><Skills /></Chapter>
        <Chapter tone="navy" num="05" title="Projects" clip={false}><Projects /></Chapter>
        <Chapter tone="abyss" num="06" title="Experience"><Experience /></Chapter>
        <Chapter tone="navy" num="07" title="Certificates"><Certifications /></Chapter>
        <Chapter tone="abyss" num="08" title="Leadership"><Leadership /></Chapter>
        <Chapter tone="navy" num="09" title="Curiosity in Other Forms"><CreativeRoom /></Chapter>
        <Chapter tone="abyss"><Connect /></Chapter>
        <Chapter tone="navy" num="10" title="Contact"><Contact /></Chapter>
      </main>
      <Footer />
    </ToastProvider>
  );
}
