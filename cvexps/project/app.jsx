/* ============================================================
   VisionLab — app shell, nav, routing, tweaks
   ============================================================ */

function Mark() {
  return (
    <span style={app.mark} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
        <rect x="1.5" y="1.5" width="21" height="21" rx="5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      </svg>
    </span>
  );
}

function TopNav({ route, onNav }) {
  const links = ['Foundations', 'Architectures', 'Tasks', 'Hardware', 'Experiments'];
  return (
    <header style={app.nav} className="sans">
      <div style={app.navInner}>
        <a style={app.brand} onClick={() => onNav('home')}>
          <Mark />
          <span style={app.brandName}>VisionLab</span>
          <span style={app.brandBeta}>beta</span>
        </a>
        <nav style={app.links}>
          {links.map(l => (
            <a key={l} style={{ ...app.link, ...(l === 'Foundations' && route === 'article' ? app.linkOn : {}) }}
              onClick={() => onNav(l === 'Experiments' ? 'home' : 'article')}>{l}</a>
          ))}
        </nav>
        <div style={app.navRight}>
          <button style={app.search}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" strokeLinecap="round" /></svg>
            <span>Search</span>
            <kbd style={app.kbd}>⌘K</kbd>
          </button>
          <button style={app.contribute}>Contribute</button>
        </div>
      </div>
    </header>
  );
}

const ACCENTS = {
  Iris:   ['#4f46e5', '#3d34d4', '#eeedfc'],
  Teal:   ['#0d9488', '#0b7d72', '#e3f4f1'],
  Amber:  ['#b45309', '#92400e', '#f9eddb'],
  Rose:   ['#be123c', '#9f0f33', '#fbe6ec'],
  Violet: ['#7c3aed', '#6d28d9', '#f1ebfd'],
};

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "homeVariant": "editorial",
  "accent": ["#4f46e5", "#3d34d4", "#eeedfc"],
  "warmPaper": true,
  "grain": true
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [route, setRoute] = React.useState('home');
  const [depth, setDepth] = React.useState('intuition');

  const onNav = (r) => { setRoute(r); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // apply accent
  React.useEffect(() => {
    const a = t.accent || ACCENTS.Iris;
    const r = document.documentElement;
    r.style.setProperty('--accent', a[0]);
    r.style.setProperty('--accent-ink', a[1]);
    r.style.setProperty('--accent-wash', a[2]);
  }, [t.accent]);

  // paper tint
  React.useEffect(() => {
    const r = document.documentElement;
    if (t.warmPaper) { r.style.setProperty('--paper', '#faf9f6'); r.style.setProperty('--paper-2', '#f3f1ea'); r.style.setProperty('--line', '#e7e4db'); r.style.setProperty('--line-soft', '#efece4'); }
    else { r.style.setProperty('--paper', '#f7f8fa'); r.style.setProperty('--paper-2', '#eef0f3'); r.style.setProperty('--line', '#e2e5ea'); r.style.setProperty('--line-soft', '#edeff2'); }
  }, [t.warmPaper]);

  // grain
  React.useEffect(() => {
    document.body.classList.toggle('grain', !!t.grain);
  }, [t.grain]);

  return (
    <div style={{ position: 'relative', zIndex: 1 }}>
      <TopNav route={route} onNav={onNav} />
      <main>
        {route === 'home'
          ? <window.Home variant={t.homeVariant} onNav={onNav} />
          : <window.Article depth={depth} setDepth={setDepth} onNav={onNav} />}
      </main>

      <footer style={app.footer} className="sans">
        <div style={app.footInner}>
          <div style={app.footBrand}><Mark /><span style={app.brandName}>VisionLab</span></div>
          <span style={app.footNote}>An experimentation-first computer vision knowledge base · CC-BY · built with Astro + MDX</span>
        </div>
      </footer>

      <TweaksPanel>
        <TweakSection label="Layout" />
        <TweakRadio label="Home layout" value={t.homeVariant}
          options={['editorial', 'index', 'showcase']}
          onChange={v => { setTweak('homeVariant', v); setRoute('home'); }} />
        <TweakSection label="Theme" />
        <TweakColor label="Accent" value={t.accent}
          options={Object.values(ACCENTS)}
          onChange={v => setTweak('accent', v)} />
        <TweakToggle label="Warm paper" value={t.warmPaper} onChange={v => setTweak('warmPaper', v)} />
        <TweakToggle label="Paper grain" value={t.grain} onChange={v => setTweak('grain', v)} />
      </TweaksPanel>
    </div>
  );
}

const app = {
  nav: { position: 'sticky', top: 0, zIndex: 40, background: 'color-mix(in srgb, var(--paper) 82%, transparent)', backdropFilter: 'saturate(1.4) blur(12px)', WebkitBackdropFilter: 'saturate(1.4) blur(12px)', borderBottom: '1px solid var(--line)' },
  navInner: { maxWidth: 'var(--maxw)', margin: '0 auto', padding: '0 32px', height: 62, display: 'flex', alignItems: 'center', gap: 28 },
  brand: { display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer' },
  mark: { color: 'var(--accent)', display: 'flex' },
  brandName: { fontFamily: 'var(--serif)', fontSize: 21, fontWeight: 600, letterSpacing: '-.02em' },
  brandBeta: { fontFamily: 'var(--mono)', fontSize: 9.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--accent)', background: 'var(--accent-wash)', padding: '2px 6px', borderRadius: 5, alignSelf: 'flex-start', marginTop: 8 },
  links: { display: 'flex', gap: 6, marginLeft: 6 },
  link: { fontSize: 14, fontWeight: 500, color: 'var(--ink-soft)', padding: '7px 12px', borderRadius: 7, cursor: 'pointer', transition: 'background .12s, color .12s' },
  linkOn: { color: 'var(--ink)', background: 'var(--paper-2)' },
  navRight: { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 },
  search: { display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--ink-faint)', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8, padding: '7px 11px', cursor: 'pointer', minWidth: 180 },
  kbd: { marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: 10.5, background: 'var(--paper-2)', borderRadius: 4, padding: '2px 5px', color: 'var(--ink-faint)' },
  contribute: { fontFamily: 'var(--sans)', fontSize: 13.5, fontWeight: 600, color: '#fff', background: 'var(--ink)', border: 'none', borderRadius: 8, padding: '8px 15px', cursor: 'pointer' },

  footer: { borderTop: '1px solid var(--line)', marginTop: 40, background: 'var(--paper)' },
  footInner: { maxWidth: 'var(--maxw)', margin: '0 auto', padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
  footBrand: { display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)' },
  footNote: { fontSize: 12.5, color: 'var(--ink-faint)' },
};

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
