
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';

import {
  ArrowRight, Search, Play, Menu, X, Code2, Smartphone, Laptop,
  ShieldCheck, Sparkles, Youtube, Mail, Phone, Facebook, Instagram,
  Music2, Twitter, Plus, LogOut, Pencil, Trash2, Eye, EyeOff,
  ExternalLink, ChevronRight, Clock3, FileText, Upload,
  LayoutDashboard, Video, Image as ImageIcon
} from 'lucide-react';

import ArticleEditor from './ArticleEditor.jsx';
import AIStudio from './AIStudio.jsx';
import AIAssistant from './AIAssistant.jsx';
import {
  getArticleHtml,
  getArticleHeadings,
  readingMinutes,
  markdownToHtml
} from './articleContent.js';

import './styles.css';
import './premiumViewer.css';
import './premiumVideo.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const ADMIN_USER_ID = '0b545fa3-70a6-45e5-8bee-66d20c89d3b8';

const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;

const categories = [
  'All tutorials',
  'Web Development',
  'Programming',
  'Computer Tips',
  'Networking',
  'Cybersecurity',
  'Mobile Technology',
  'Software'
];

const demoVideos = [
  {
    id: 'demo-1',
    title: 'Build a modern website from scratch',
    description: 'A practical walkthrough of planning and building a clean, responsive website.',
    category: 'Web Development',
    youtube_id: 'dQw4w9WgXcQ',
    published: true,
    created_at: '2026-10-12T10:00:00Z'
  },
  {
    id: 'demo-2',
    title: 'Essential computer tips everyone should know',
    description: 'Simple productivity tips and useful shortcuts to work smarter on your computer.',
    category: 'Computer Tips',
    youtube_id: 'jfKfPfyJRdk',
    published: true,
    created_at: '2026-10-10T10:00:00Z'
  },
  {
    id: 'demo-3',
    title: 'Understand networking basics',
    description: 'Learn the fundamentals of IP addresses, routers, DNS and how devices connect.',
    category: 'Networking',
    youtube_id: 'qiQR5rTSshw',
    published: true,
    created_at: '2026-10-08T10:00:00Z'
  }
];

function toLocalDateTimeInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function getYoutubeId(value = '') {
  const s = value.trim();
  const m = s.match(
    /youtu\.be\/([\w-]{11})|youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)([\w-]{11})/
  );
  return m
    ? (m[1] || m[2])
    : (/^[\w-]{11}$/.test(s) ? s : null);
}

const blankVideo = {
  title: '',
  description: '',
  youtube_url: '',
  category: 'Web Development',
  published: true
};

const blankArticle = {
  title: '',
  excerpt: '',
  body: '',
  body_format: 'html',
  category: 'Technology',
  cover_url: '',
  article_url: '',
  published: false,
  tags: '',
  seo_title: '',
  seo_description: '',
  author_name: 'ISAANTECH Editorial Team',
  author_bio: '',
  scheduled_at: ''
};

function App() {
  const [path, setPath] = useState(location.pathname);
  const [videos, setVideos] = useState(demoVideos);
  const [articles, setArticles] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All tutorials');
  const [activeVideo, setActiveVideo] = useState(null);
  const [activeArticle, setActiveArticle] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(!!supabase);
  const [notice, setNotice] = useState('');

  const [assistantOpen, setAssistantOpen] = useState(false);

  // Tracks requests to open Gemini Live directly.
  const [voiceRequest, setVoiceRequest] = useState(0);

  // Existing text-chat launcher.
  const scrollToAssistant = () => {
    let opened = false;

    const openChat = () => {
      if (opened) return;
      opened = true;
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('scrollend', openChat);
      setAssistantOpen(true);
    };

    window.addEventListener('scrollend', openChat, { once: true });

    const fallbackTimer = window.setTimeout(openChat, 2000);

    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth'
    });
  };

  // New direct Gemini Live launcher.
  const openLiveChat = () => {
    setAssistantOpen(true);
    setVoiceRequest(current => current + 1);
  };

  const navigate = to => {
    history.pushState({}, '', to);
    setPath(to);
    setMenuOpen(false);
    scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const pop = () => {
      setPath(location.pathname);
      const id = new URLSearchParams(location.search).get('article');
      setActiveArticle(
        id ? articles.find(a => a.id === id) || null : null
      );
    };

    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, [articles]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });

    return () => l.subscription.unsubscribe();
  }, []);

  const reload = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [v, a] = await Promise.all([
      supabase.from('tutorials').select('*').order('created_at', { ascending: false }),
      supabase.from('articles').select('*').order('created_at', { ascending: false })
    ]);

    if (v.error) setNotice(v.error.message);
    else setVideos(v.data || []);

    if (a.error && a.error.code !== '42P01') {
      setNotice(a.error.message);
    } else if (!a.error) {
      setArticles(a.data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    reload();
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('article');

    if (id && articles.length) {
      const found = articles.find(a => a.id === id);
      if (found) setActiveArticle(found);
    }
  }, [articles]);

  const isAdmin = path.startsWith('/admin');
  const authorized = session?.user?.id === ADMIN_USER_ID;

  const openArticle = article => {
    history.pushState({}, '', `/?article=${encodeURIComponent(article.id)}`);
    setActiveArticle(article);
    scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeArticle = () => {
    history.pushState({}, '', '/');
    setActiveArticle(null);
    scrollTo({ top: 0, behavior: 'smooth' });
  };

  const tutorialVideos = videos.filter(
    v => v.published && !!v.youtube_id && !v.video_url
  );

  const uploadedVideos = videos.filter(
    v => v.published && !!v.video_url
  );

  const visibleArticles = articles.filter(a => a.published);

  const filteredTutorials = tutorialVideos.filter(v =>
    (category === 'All tutorials' || v.category === category) &&
    `${v.title} ${v.description} ${v.category}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const filteredUploads = uploadedVideos.filter(v =>
    (category === 'All tutorials' || v.category === category) &&
    `${v.title} ${v.description} ${v.category}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <>
      <div className="app-shell">
        <Header
          navigate={navigate}
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          openAssistant={scrollToAssistant}
          openLiveChat={openLiveChat}
        />

        {isAdmin ? (
          <AdminPage
            session={session}
            authorized={authorized}
            setSession={setSession}
            videos={videos}
            articles={articles}
            reload={reload}
            notice={notice}
            setNotice={setNotice}
          />
        ) : activeArticle ? (
          <ArticlePage
            article={activeArticle}
            back={closeArticle}
            relatedArticles={visibleArticles.filter(
              a =>
                a.id !== activeArticle.id &&
                (
                  a.category === activeArticle.category ||
                  (a.tags || []).some(t =>
                    (activeArticle.tags || []).includes(t)
                  )
                )
            ).slice(0, 3)}
            openArticle={openArticle}
          />
        ) : (
          <HomePage
            tutorials={filteredTutorials}
            allTutorials={tutorialVideos}
            uploadedVideos={filteredUploads}
            allUploadedVideos={uploadedVideos}
            articles={visibleArticles}
            query={query}
            setQuery={setQuery}
            category={category}
            setCategory={setCategory}
            loading={loading}
            openVideo={setActiveVideo}
            openArticle={openArticle}
            navigate={navigate}
            openAssistant={scrollToAssistant}
            openLiveChat={openLiveChat}
          />
        )}

        <Footer navigate={navigate} />

        {activeVideo && (
          <VideoModal
            video={activeVideo}
            close={() => setActiveVideo(null)}
          />
        )}

        {!supabase && (
          <div className="setup-note">
            <span className="setup-dot" />
            Preview mode · Connect Supabase to enable publishing and uploads
          </div>
        )}
      </div>

      {!isAdmin && (
        <AIAssistant
          isOpen={assistantOpen}
          setIsOpen={setAssistantOpen}
          voiceRequest={voiceRequest}
        />
      )}
    </>
  );
}

function Header({
  navigate,
  menuOpen,
  setMenuOpen,
  openAssistant,
  openLiveChat
}) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <button className="brand" onClick={() => navigate('/')}>
          <span className="brand-mark">
            <Code2 size={22} />
          </span>
          <span>
            ISAAN<span className="brand-blue">TECH</span>
            <small>LEARN. BUILD. INNOVATE.</small>
          </span>
        </button>

        <nav className={menuOpen ? 'main-nav nav-open' : 'main-nav'}>
          <a
            href="#tutorials"
            onClick={e => {
              e.preventDefault();
              navigate('/');
              setTimeout(
                () => document.getElementById('tutorials')?.scrollIntoView({ behavior: 'smooth' }),
                50
              );
            }}
          >
            Tutorials
          </a>

          <a
            href="#videos"
            onClick={e => {
              e.preventDefault();
              navigate('/');
              setTimeout(
                () => document.getElementById('videos')?.scrollIntoView({ behavior: 'smooth' }),
                50
              );
            }}
          >
            Videos
          </a>

          <a
            href="#articles"
            onClick={e => {
              e.preventDefault();
              navigate('/');
              setTimeout(
                () => document.getElementById('articles')?.scrollIntoView({ behavior: 'smooth' }),
                50
              );
            }}
          >
            Articles
          </a>

          <a
            href="#ai"
            onClick={e => {
              e.preventDefault();
              openAssistant();
              setMenuOpen(false);
            }}
          >
            Isaan Tech AI
          </a>

          {/* New direct voice-chat navigation link */}
          <a
            href="#live-chat"
            onClick={e => {
              e.preventDefault();
              openLiveChat();
              setMenuOpen(false);
            }}
          >
            Isaan Tech Live Chat
          </a>

          <a
            href="#about"
            onClick={e => {
              e.preventDefault();
              document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            About
          </a>

          <button className="nav-admin" onClick={() => navigate('/admin')}>
            Admin login <ArrowRight size={15} />
          </button>
        </nav>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function HomePage({
  tutorials,
  allTutorials,
  uploadedVideos,
  allUploadedVideos,
  articles,
  query,
  setQuery,
  category,
  setCategory,
  loading,
  openVideo,
  openArticle,
  navigate,
  openAssistant,
  openLiveChat
}) {
  return (
    <main>
      <section className="hero-section">
        <div className="hero-glow" />

        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" /> YOUR TECH LEARNING SPACE
          </div>

          <h1>
            Technology made<br />
            <span>simple.</span> Skills made<br className="mobile-break" /> powerful.
          </h1>

          <p className="hero-description">
            Practical tech tutorials and useful articles to help you learn new skills,
            solve problems and stay ahead in a digital world.
          </p>

          <div className="hero-actions">
            <a href="#tutorials" className="button-primary">
              Explore tutorials <ArrowRight size={17} />
            </a>

            <button
              type="button"
              className="button-primary"
              onClick={openAssistant}
            >
              <Sparkles size={17} /> Ask Isaan Tech AI
            </button>

            {/* New direct Gemini Live voice-chat button */}
            <button
              type="button"
              className="button-primary"
              onClick={openLiveChat}
            >
              Isaan Tech Live Chat
            </button>

            <div className="hero-trust">
              <span className="trust-icon">
                <Play size={12} fill="currentColor" />
              </span>
              Learn at your own pace
            </div>
          </div>

          <div className="hero-stats">
            <div>
              <strong>{(allTutorials.length + allUploadedVideos.length).toString().padStart(2, '0')}+</strong>
              <span>Video tutorials</span>
            </div>
            <i />
            <div>
              <strong>{articles.length.toString().padStart(2, '0')}+</strong>
              <span>Articles</span>
            </div>
            <i />
            <div>
              <strong>100%</strong>
              <span>Free to learn</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />

          <div className="hero-code-card">
            <div className="code-top">
              <span /><span /><span />
              <label>isaantech.dev</label>
            </div>

            <div className="code-content">
              <div><b className="code-purple">const</b> <b className="code-blue">knowledge</b> = {'{'}</div>
              <div className="code-indent">learn: <b className="code-green">'continuously'</b>,</div>
              <div className="code-indent">build: <b className="code-green">'fearlessly'</b>,</div>
              <div className="code-indent">share: <b className="code-green">'knowledge'</b></div>
              <div>{'}'};</div>
              <div className="code-comment">// Your next skill starts here.</div>
              <div className="code-cursor">▍</div>
            </div>
          </div>

          <div className="float-chip chip-top">
            <span className="chip-icon chip-purple"><Code2 size={17} /></span>
            <span>
              <b>Learn to code</b>
              <small>One step at a time</small>
            </span>
          </div>

          <div className="float-chip chip-bottom">
            <span className="chip-icon chip-green"><Sparkles size={17} /></span>
            <span>
              <b>Level up your skills</b>
              <small>Keep discovering</small>
            </span>
          </div>

          <div className="hero-circle"><Code2 size={30} /></div>
        </div>
      </section>

      <section className="benefit-strip">
        <div>
          <span><Laptop size={20} /></span>
          <p><b>Practical lessons</b><small>Real-world tech skills</small></p>
        </div>
        <div>
          <span><Play size={20} /></span>
          <p><b>Video learning</b><small>Clear, visual tutorials</small></p>
        </div>
        <div>
          <span><ShieldCheck size={20} /></span>
          <p><b>Learn for free</b><small>Knowledge for everyone</small></p>
        </div>
        <div>
          <span><Smartphone size={20} /></span>
          <p><b>Learn anywhere</b><small>Desktop, tablet or mobile</small></p>
        </div>
      </section>

      <section className="tutorial-section section-wrap" id="tutorials">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> THE VIDEO LIBRARY</div>
            <h2>Explore the <span>tutorials.</span></h2>
            <p>Find your next lesson and turn curiosity into practical skills.</p>
          </div>
          <div className="video-count">
            <b>{allTutorials.length}</b>
            <span>tutorials available</span>
          </div>
        </div>

        <div className="library-tools">
          <div className="category-tabs">
            {categories.map(c => (
              <button
                key={c}
                className={category === c ? 'category-tab active' : 'category-tab'}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <label className="search-box">
            <Search size={18} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search tutorials..."
            />
            <kbd>⌕</kbd>
          </label>
        </div>

        {loading ? (
          <div className="loading-state">Loading tutorials…</div>
        ) : tutorials.length ? (
          <div className="video-grid">
            {tutorials.map((v, i) => (
              <VideoCard key={v.id} video={v} index={i} openVideo={openVideo} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon"><Search /></div>
            <h3>No tutorials found</h3>
            <p>Try another search term or choose a different category.</p>
            <button
              className="text-button"
              onClick={() => {
                setQuery('');
                setCategory('All tutorials');
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <section className="tutorial-section section-wrap" id="videos">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> VIDEO COLLECTION</div>
            <h2>Explore the <span>videos.</span></h2>
            <p>Watch videos uploaded directly to ISAANTECH.</p>
          </div>
          <div className="video-count">
            <b>{allUploadedVideos.length}</b>
            <span>videos available</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading videos…</div>
        ) : uploadedVideos.length ? (
          <div className="video-grid">
            {uploadedVideos.map((v, i) => (
              <VideoCard key={v.id} video={v} index={i} openVideo={openVideo} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon"><Play /></div>
            <h3>No uploaded videos yet</h3>
            <p>Videos uploaded directly to ISAANTECH will appear here.</p>
          </div>
        )}
      </section>

      <section className="article-section section-wrap" id="articles">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> READ & DISCOVER</div>
            <h2>Latest <span>articles.</span></h2>
            <p>Explore ideas, guides and practical technology insights.</p>
          </div>
          <div className="video-count">
            <b>{articles.length}</b>
            <span>articles available</span>
          </div>
        </div>

        {articles.length ? (
          <div className="article-grid">
            {articles.slice(0, 6).map(a => (
              <button
                className="article-card"
                key={a.id}
                onClick={() => openArticle(a)}
              >
                {a.cover_url ? (
                  <img src={a.cover_url} alt="" />
                ) : (
                  <div className="article-placeholder"><FileText size={30} /></div>
                )}
                <div className="article-card-copy">
                  <span className="video-category">{a.category || 'Technology'}</span>
                  <h3>{a.title}</h3>
                  <p>{a.excerpt}</p>
                  <span className="article-read">Read article <ArrowRight size={15} /></span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="article-empty">
            <FileText size={26} />
            <b>Articles are coming soon.</b>
            <span>Check back for practical guides and technology insights.</span>
          </div>
        )}
      </section>

      <section className="about-section" id="about">
        <div className="about-inner">
          <div className="about-symbol">
            <div className="symbol-square"><Code2 size={48} /></div>
            <span className="symbol-dot dot-a" />
            <span className="symbol-dot dot-b" />
            <span className="symbol-dot dot-c" />
          </div>

          <div className="about-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> ABOUT ISAANTECH</div>
            <h2>Curiosity is the<br /><span>start of everything.</span></h2>
            <p>
              ISAANTECH is a technology learning platform created to make digital
              knowledge easier to understand, explore and apply. We believe technology
              should not feel complicated or out of reach. With the right guidance,
              anyone with curiosity and a willingness to learn can develop useful
              digital skills.
            </p>
            <p>
              Through practical video tutorials, step-by-step guides and informative
              articles, we help learners build confidence and turn what they learn
              into practical knowledge.
            </p>
            <a href="#tutorials" className="about-link">
              Explore our tutorials <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <section className="bottom-cta">
        <div>
          <span className="cta-icon"><Youtube size={23} /></span>
          <div>
            <h3>Ready to learn something new?</h3>
            <p>Pick a tutorial or article and let's get started.</p>
          </div>
        </div>
        <a href="#tutorials" className="button-primary">
          Browse tutorials <ArrowRight size={16} />
        </a>
      </section>
    </main>
  );
}

function VideoCard({ video, index, openVideo }) {
  const uploaded = !!video.video_url;

  return (
    <article
      className="video-card"
      onClick={() =>
        video.youtube_id && !uploaded
          ? window.open(
              `https://www.youtube.com/watch?v=${video.youtube_id}`,
              '_blank',
              'noopener,noreferrer'
            )
          : openVideo(video)
      }
      tabIndex="0"
      onKeyDown={e => e.key === 'Enter' && openVideo(video)}
    >
      <div className="thumbnail-wrap">
        {uploaded ? (
          <video src={video.video_url} muted preload="metadata" />
        ) : (
          <img
            src={`https://img.youtube.com/vi/${video.youtube_id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
          />
        )}
        <span className="play-overlay"><Play size={23} fill="currentColor" /></span>
        <span className="thumbnail-number">{String(index + 1).padStart(2, '0')}</span>
      </div>

      <div className="video-card-content">
        <span className="video-category">{video.category || 'General'}</span>
        <h3>{video.title}</h3>
        <p>{video.description}</p>
        <div className="card-meta">
          <span><Play size={13} /> Watch tutorial</span>
          <ChevronRight size={16} />
        </div>
      </div>
    </article>
  );
}

function VideoModal({ video, close }) {
  useEffect(() => {
    const f = e => e.key === 'Escape' && close();
    addEventListener('keydown', f);
    document.body.style.overflow = 'hidden';

    return () => {
      removeEventListener('keydown', f);
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => e.target === e.currentTarget && close()}
    >
      <div className="video-modal">
        <button className="modal-close" onClick={close}>
          <X size={21} />
        </button>

        <div className="embed-frame">
          {video.video_url ? (
            <video src={video.video_url} controls autoPlay />
          ) : (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}?autoplay=1&rel=0`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          )}
        </div>

        <div className="modal-info">
          <span className="video-category">{video.category}</span>
          <h2>{video.title}</h2>
          <p>{video.description}</p>
          {video.youtube_id && (
            <a
              href={`https://www.youtube.com/watch?v=${video.youtube_id}`}
              target="_blank"
              rel="noreferrer"
              className="youtube-link"
            >
              Watch on YouTube <ExternalLink size={15} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function ArticlePage({ article, back, relatedArticles = [], openArticle }) {
  const [progress, setProgress] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);

  const html = useMemo(() => getArticleHtml(article), [article]);
  const headings = useMemo(() => getArticleHeadings(html), [html]);
  const minutes = useMemo(() => readingMinutes(html), [html]);

  useEffect(() => {
    const previous = document.title;
    document.title = article.seo_title || article.title || 'ISAANTECH Articles';

    let meta = document.querySelector('meta[name=description]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }

    const oldDescription = meta.content;
    meta.content = article.seo_description || article.excerpt || '';

    return () => {
      document.title = previous;
      meta.content = oldDescription;
    };
  }, [article.id]);

  useEffect(() => {
    if (supabase && article.id && !String(article.id).startsWith('demo-')) {
      (async () => {
        await supabase.from('article_views').insert({ article_id: article.id });
      })().catch(() => {});
    }
  }, [article.id]);

  useEffect(() => {
    const key = 'isaantech-bookmarks';
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      setBookmarked(saved.includes(article.id));
    } catch {}
  }, [article.id]);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(
        max > 0
          ? Math.min(100, Math.max(0, (window.scrollY / max) * 100))
          : 0
      );
    };

    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);

    return () => {
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
    };
  }, [article.id]);

  const toggleBookmark = () => {
    const key = 'isaantech-bookmarks';
    let saved = [];

    try {
      saved = JSON.parse(localStorage.getItem(key) || '[]');
    } catch {}

    const next = bookmarked
      ? saved.filter(x => x !== article.id)
      : [...saved, article.id];

    localStorage.setItem(key, JSON.stringify(next));
    setBookmarked(!bookmarked);
  };

  const share = async () => {
    const url = `${window.location.origin}/?article=${encodeURIComponent(article.id)}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url
        });
      } catch {}
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      window.alert('Article link copied.');
    } else {
      window.prompt('Copy this article link:', url);
    }
  };

  return (
    <main className="article-detail section-wrap">
      <div className="article-reading-progress">
        <span style={{ width: `${progress}%` }} />
      </div>

      <button className="back-link" onClick={back}>← Back to articles</button>

      {article.cover_url && (
        <img className="article-cover" src={article.cover_url} alt={article.title} />
      )}

      <div className="article-heading-wrap">
        <span className="video-category">{article.category || 'Technology'}</span>
        <h1>{article.title}</h1>

        <div className="article-meta">
          <span>{article.author_name || 'ISAANTECH Editorial Team'}</span>
          <span>{minutes} min read</span>
          <span>{article.created_at ? new Date(article.created_at).toLocaleDateString() : ''}</span>
        </div>

        <p className="article-excerpt">{article.excerpt}</p>

        {Array.isArray(article.tags) && article.tags.length > 0 && (
          <div className="article-tag-list">
            {article.tags.map(tag => <span key={tag}>#{tag}</span>)}
          </div>
        )}
      </div>

      <div className="article-reading-layout no-toc">
        <article
          className="article-body"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>

      {article.article_url && (
        <a
          className="youtube-link"
          href={article.article_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Read original article <ExternalLink size={15} />
        </a>
      )}

      <div className="article-reader-actions">
        <button className="outline-button" onClick={toggleBookmark}>
          {bookmarked ? '★ Saved' : '☆ Bookmark'}
        </button>
        <button className="outline-button" onClick={share}>Share article</button>
      </div>

      {article.author_bio && (
        <section className="article-author-card">
          <b>About the author</b>
          <h3>{article.author_name || 'ISAANTECH Editorial Team'}</h3>
          <p>{article.author_bio}</p>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="related-articles">
          <h2>Related articles</h2>
          <div className="related-article-grid">
            {relatedArticles.map(a => (
              <button
                key={a.id}
                className="related-article-card"
                onClick={() => {
                  openArticle(a);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                {a.cover_url && <img src={a.cover_url} alt="" />}
                <span>{a.category || 'Technology'}</span>
                <b>{a.title}</b>
                <small>{a.excerpt}</small>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function AdminPage({session,authorized,setSession,videos,articles,reload,notice,setNotice}){const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[tab,setTab]=useState('overview'),[videoForm,setVideoForm]=useState(blankVideo),[articleForm,setArticleForm]=useState(blankArticle),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[showForm,setShowForm]=useState(false),[uploadFile,setUploadFile]=useState(null),[articleFile,setArticleFile]=useState(null),[previewMode,setPreviewMode]=useState(false),[autosaveStatus,setAutosaveStatus]=useState('');
 const autosaveRef=useRef({timer:null,id:null,signature:''});
 useEffect(()=>{if(tab!=='articles'||!showForm||!supabase)return;const snapshot={...articleForm};if(!snapshot.title.trim()&&!snapshot.body.trim())return;const signature=JSON.stringify(snapshot);if(signature===autosaveRef.current.signature)return;setAutosaveStatus('Unsaved changes');clearTimeout(autosaveRef.current.timer);autosaveRef.current.timer=setTimeout(async()=>{if(editing?.published){try{localStorage.setItem(`isaantech-article-draft-${editing.id}`,JSON.stringify(snapshot));autosaveRef.current.signature=signature;setAutosaveStatus('Draft saved on this device Â· click Save changes to update the live article')}catch{setAutosaveStatus('Unable to save draft locally')}return;}setAutosaveStatus('Saving to Supabaseâ€¦');const payload={title:snapshot.title.trim()||'Untitled draft',excerpt:snapshot.excerpt||'',body:snapshot.body||'',body_format:'html',category:snapshot.category||'Technology',cover_url:editing?.cover_url||null,article_url:snapshot.article_url?.trim()||null,published:false,tags:(snapshot.tags||'').split(',').map(t=>t.trim()).filter(Boolean),seo_title:snapshot.seo_title||snapshot.title,seo_description:snapshot.seo_description||snapshot.excerpt,author_name:snapshot.author_name||'ISAANTECH Editorial Team',author_bio:snapshot.author_bio||'',scheduled_at:snapshot.scheduled_at?new Date(snapshot.scheduled_at).toISOString():null};const id=editing?.id||autosaveRef.current.id;const result=id?await supabase.from('articles').update(payload).eq('id',id):await supabase.from('articles').insert(payload).select('id').single();if(result.error){setAutosaveStatus('Autosave unavailable Â· use Save article');}else{const savedId=id||result.data?.id;autosaveRef.current.id=savedId;autosaveRef.current.signature=signature;if(!editing?.id&&savedId)setEditing({id:savedId,published:false,cover_url:null});setAutosaveStatus('Saved automatically');}},1600);return()=>clearTimeout(autosaveRef.current.timer)},[articleForm,tab,showForm,editing?.id,editing?.published]);
 const signIn=async e=>{e.preventDefault();setBusy(true);setNotice('');const {error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);if(error)setNotice(error.message)};const signOut=async()=>{await supabase?.auth.signOut();setSession(null)};
 const saveVideo=async e=>{e.preventDefault();if(!supabase)return;const youtube_id=videoForm.youtube_url?getYoutubeId(videoForm.youtube_url):null;if(!youtube_id&&!uploadFile&&!editing){setNotice('Add a YouTube URL or select a video file.');return}if(videoForm.youtube_url&&!youtube_id){setNotice('Please enter a valid YouTube video URL.');return}setBusy(true);setNotice('');let video_url=editing?.video_url||null;if(uploadFile){const ext=uploadFile.name.split('.').pop().toLowerCase();const path=`tutorials/${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from('isaantech-media').upload(path,uploadFile,{upsert:false,contentType:uploadFile.type});if(error){setBusy(false);setNotice(error.message);return}video_url=supabase.storage.from('isaantech-media').getPublicUrl(path).data.publicUrl}const payload={title:videoForm.title,description:videoForm.description,category:videoForm.category,published:videoForm.published,youtube_id,youtube_url:videoForm.youtube_url||null,video_url};const result=editing?await supabase.from('tutorials').update(payload).eq('id',editing.id):await supabase.from('tutorials').insert(payload);setBusy(false);if(result.error)setNotice(result.error.message);else{setNotice(editing?'Tutorial updated.':'Tutorial added.');setVideoForm(blankVideo);setUploadFile(null);setEditing(null);setShowForm(false);await reload()}};
 const uploadArticleInlineImage=async file=>{if(!supabase)throw new Error('Supabase is not connected.');const ext=(file.name.split('.').pop()||'jpg').toLowerCase(),path=`article-inline/${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from('isaantech-media').upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;return supabase.storage.from('isaantech-media').getPublicUrl(path).data.publicUrl};
 const saveArticle=async e=>{e.preventDefault();if(!supabase)return;setBusy(true);let cover_url=editing?.cover_url||articleForm.cover_url||null;if(articleFile){const ext=articleFile.name.split('.').pop().toLowerCase(),path=`article-covers/${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from('isaantech-media').upload(path,articleFile,{upsert:false,contentType:articleFile.type});if(error){setBusy(false);setNotice(error.message);return}cover_url=supabase.storage.from('isaantech-media').getPublicUrl(path).data.publicUrl}const payload={title:articleForm.title,excerpt:articleForm.excerpt,body:articleForm.body,body_format:'html',category:articleForm.category,cover_url,article_url:articleForm.article_url?.trim()||null,tags:(articleForm.tags||'').split(',').map(t=>t.trim()).filter(Boolean),seo_title:articleForm.seo_title||articleForm.title,seo_description:articleForm.seo_description||articleForm.excerpt,author_name:articleForm.author_name||'ISAANTECH Editorial Team',author_bio:articleForm.author_bio||'',scheduled_at:articleForm.scheduled_at?new Date(articleForm.scheduled_at).toISOString():null,published:articleForm.scheduled_at?false:articleForm.published};const result=editing?await supabase.from('articles').update(payload).eq('id',editing.id):await supabase.from('articles').insert(payload);setBusy(false);if(result.error)setNotice(result.error.message);else{setNotice(editing?'Article updated.':'Article saved.');setArticleForm(blankArticle);setArticleFile(null);setEditing(null);setShowForm(false);setPreviewMode(false);autosaveRef.current={timer:null,id:null,signature:""};setAutosaveStatus("");await reload()}};
 const del=async(table,id)=>{if(!confirm('Delete this item permanently?'))return;const {error}=await supabase.from(table).delete().eq('id',id);setNotice(error?.message||'Content deleted.');reload()};
 if(!supabase)return <main className="admin-page"><div className="admin-gate"><div className="admin-lock"><ShieldCheck size={30}/></div><div className="eyebrow">ADMINISTRATION</div><h1>Connect your <span>dashboard.</span></h1><p>Add your Supabase URL and anon key to Netlify environment variables, then redeploy.</p></div></main>;
 if(!session)return <main className="admin-page"><form className="login-card" onSubmit={signIn}><div className="login-brand"><span className="brand-mark"><Code2/></span><span>ISAAN<span className="brand-blue">TECH</span></span></div><div className="eyebrow">SECURE ADMIN AREA</div><h1>Welcome <span>back.</span></h1><p>Sign in to manage tutorials, videos and articles.</p>{notice&&<div className="notice error">{notice}</div>}<label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="button-primary login-submit" disabled={busy}>{busy?'Signing inâ€¦':'Sign in to dashboard'} <ArrowRight size={16}/></button></form></main>;
 if(!authorized)return <main className="admin-page"><div className="admin-gate"><div className="admin-lock"><ShieldCheck size={30}/></div><div className="eyebrow">ACCESS RESTRICTED</div><h1>Admin access <span>denied.</span></h1><p>This account is not authorized to manage ISAANTECH.</p><button className="button-primary" onClick={signOut}>Sign out <ArrowRight size={16}/></button></div></main>;
 const editVideo=v=>{setEditing(v);setVideoForm({title:v.title,description:v.description||'',youtube_url:v.youtube_url||'',category:v.category||'Web Development',published:v.published});setUploadFile(null);setShowForm(true);setTab(v.video_url?'uploaded':'videos')};const editArticle=a=>{let next={title:a.title,excerpt:a.excerpt||'',body:(a.body_format==='html'||/<\/?(p|h[1-6]|ul|ol|div|figure|table|blockquote)\b/i.test(a.body||''))?(a.body||''):markdownToHtml(a.body||''),body_format:'html',category:a.category||'Technology',cover_url:a.cover_url||'',article_url:a.article_url||'',published:a.published,tags:Array.isArray(a.tags)?a.tags.join(', '):'',seo_title:a.seo_title||'',seo_description:a.seo_description||'',author_name:a.author_name||'ISAANTECH Editorial Team',author_bio:a.author_bio||'',scheduled_at:toLocalDateTimeInput(a.scheduled_at)};try{const draft=localStorage.getItem(`isaantech-article-draft-${a.id}`);if(draft&&confirm('Restore your locally autosaved changes to this article?'))next={...next,...JSON.parse(draft)}}catch{}setEditing(a);setArticleForm(next);autosaveRef.current={timer:null,id:a.id,signature:''};setArticleFile(null);setPreviewMode(false);setShowForm(true);setTab('articles')};
 return <main className="admin-page admin-dashboard"><div className="admin-topline"><div><div className="eyebrow">CONTENT MANAGEMENT</div><h1>Admin <span>dashboard.</span></h1><p>Manage every part of your ISAANTECH learning platform.</p></div><button className="outline-button" onClick={signOut}><LogOut size={16}/> Sign out</button></div>{notice&&<div className="notice">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
 <div className="admin-stats"><div><span>Total tutorials</span><b>{videos.length}</b></div><div><span>Published tutorials</span><b>{videos.filter(v=>v.published).length}</b></div><div><span>Articles</span><b>{articles.length}</b></div><div><span>Published articles</span><b>{articles.filter(a=>a.published).length}</b></div></div>
 <div className="admin-tabs">{[['overview','Overview',LayoutDashboard],['videos','Video tutorials',Video],['uploaded','Upload video from computer',Upload],['articles','Articles',FileText],['ai-studio','AI Studio',Sparkles]].map(([id,label,Icon])=><button className={tab===id?'active':''} onClick={()=>{setTab(id);setShowForm(false);setEditing(null)}} key={id}><Icon size={17}/>{label}</button>)}</div>
 {tab==='overview'&&<div className="admin-overview"><h2>Welcome to your content studio</h2><p>Publish YouTube tutorials, upload your own video files, and write articles for your visitors.</p><div className="admin-quick-actions"><button className="button-primary" onClick={()=>{setTab('videos');setEditing(null);setVideoForm(blankVideo);setShowForm(true)}}><Plus size={17}/> Add video tutorial</button><button className="outline-button" onClick={()=>{setTab('uploaded');setEditing(null);setVideoForm(blankVideo);setUploadFile(null);setShowForm(false)}}><Plus size={17}/> Upload video from computer</button><button className="outline-button" onClick={()=>{setTab('articles');setEditing(null);setArticleForm(blankArticle);setPreviewMode(false);autosaveRef.current={timer:null,id:null,signature:""};setAutosaveStatus("");setShowForm(true)}}><Plus size={17}/> Write an article</button><button className="button-primary" onClick={()=>setTab('ai-studio')}>
  <Sparkles size={17}/> Open AI Studio
</button><a className="outline-button" href="/" target="_blank">View public website <ExternalLink size={15}/></a></div></div>}
 {tab==='videos'&&<><div className="admin-list-head"><div><h2>Video tutorials</h2><p>Add YouTube embeds or upload MP4, WebM and other supported video files.</p></div><button className="button-primary" onClick={()=>{setEditing(null);setVideoForm(blankVideo);setUploadFile(null);setShowForm(!showForm)}}><Plus size={17}/> Add tutorial</button></div>{showForm&&<form className="tutorial-form" onSubmit={saveVideo}><div className="form-title"><h3>{editing?'Edit tutorial':'Add a video tutorial'}</h3><button type="button" onClick={()=>setShowForm(false)}><X size={18}/></button></div><div className="form-grid"><label className="span-two">Tutorial title<input required maxLength="120" value={videoForm.title} onChange={e=>setVideoForm({...videoForm,title:e.target.value})}/></label><label className="span-two">YouTube URL (optional if uploading a file)<input value={videoForm.youtube_url} onChange={e=>setVideoForm({...videoForm,youtube_url:e.target.value})} placeholder="https://youtube.com/watch?v=..."/></label><label className="span-two upload-field"><Upload size={18}/> Upload video file<input type="file" accept="video/*" onChange={e=>setUploadFile(e.target.files?.[0]||null)}/><small>{uploadFile?uploadFile.name:'Choose a video from your device. Large files may require a storage limit adjustment.'}</small></label><label>Category<select value={videoForm.category} onChange={e=>setVideoForm({...videoForm,category:e.target.value})}>{categories.filter(c=>c!=='All tutorials').map(c=><option key={c}>{c}</option>)}</select></label><label className="publish-check"><input type="checkbox" checked={videoForm.published} onChange={e=>setVideoForm({...videoForm,published:e.target.checked})}/> Publish immediately</label><label className="span-two">Description<textarea rows="3" maxLength="500" value={videoForm.description} onChange={e=>setVideoForm({...videoForm,description:e.target.value})}/></label></div><div className="form-actions"><button type="button" className="outline-button" onClick={()=>setShowForm(false)}>Cancel</button><button className="button-primary" disabled={busy}>{busy?'Savingâ€¦':editing?'Save changes':'Save tutorial'} <ArrowRight size={15}/></button></div></form>}<ContentTable rows={videos.filter(v=>!v.video_url)} type="tutorials" edit={editVideo} del={del} toggle={async v=>{const {error}=await supabase.from('tutorials').update({published:!v.published}).eq('id',v.id);setNotice(error?.message||'Publication status updated.');reload()}}/></>}
  {tab==='uploaded'&&<><div className="admin-list-head"><div><h2>Upload video from computer</h2><p>Upload and manage videos directly from your device.</p></div><button className="button-primary" onClick={()=>{setEditing(null);setVideoForm(blankVideo);setUploadFile(null);setShowForm(!showForm)}}><Plus size={17}/> Upload video</button></div>{showForm&&<form className="tutorial-form" onSubmit={saveVideo}><div className="form-title"><h3>{editing?'Edit uploaded video':'Upload a video'}</h3><button type="button" onClick={()=>setShowForm(false)}><X size={18}/></button></div><div className="form-grid"><label className="span-two">Video title<input required maxLength="120" value={videoForm.title} onChange={e=>setVideoForm({...videoForm,title:e.target.value})}/></label><label className="span-two upload-field"><Upload size={18}/> Choose video file<input type="file" accept="video/*" onChange={e=>setUploadFile(e.target.files?.[0]||null)}/><small>{uploadFile?uploadFile.name:editing?.video_url?'Existing uploaded video will be kept if no new file is selected.':'Choose a video from your computer.'}</small></label><label>Category<select value={videoForm.category} onChange={e=>setVideoForm({...videoForm,category:e.target.value})}>{categories.filter(c=>c!=='All tutorials').map(c=><option key={c}>{c}</option>)}</select></label><label className="publish-check"><input type="checkbox" checked={videoForm.published} onChange={e=>setVideoForm({...videoForm,published:e.target.checked})}/> Publish immediately</label><label className="span-two">Description<textarea rows="3" maxLength="500" value={videoForm.description} onChange={e=>setVideoForm({...videoForm,description:e.target.value})}/></label></div><div className="form-actions"><button type="button" className="outline-button" onClick={()=>setShowForm(false)}>Cancel</button><button className="button-primary" disabled={busy}>{busy?'Saving...':editing?'Save changes':'Save uploaded video'} <ArrowRight size={15}/></button></div></form>}<ContentTable rows={videos.filter(v=>!!v.video_url)} type="tutorials" emptyLabel="uploaded videos" edit={editVideo} del={del} toggle={async v=>{const {error}=await supabase.from('tutorials').update({published:!v.published}).eq('id',v.id);setNotice(error?.message||'Publication status updated.');reload()}}/></>}{tab==='articles'&&<><div className="admin-list-head"><div><h2>Articles</h2><p>Write useful guides and publish them on the public website.</p></div><button className="button-primary" onClick={()=>{setEditing(null);setArticleForm(blankArticle);setArticleFile(null);setPreviewMode(false);autosaveRef.current={timer:null,id:null,signature:""};setAutosaveStatus("");setShowForm(!showForm)}}><Plus size={17}/> Write article</button></div>{showForm&&<form className="tutorial-form" onSubmit={saveArticle}><div className="form-title"><h3>{editing?'Edit article':'Create an article'}</h3><button type="button" onClick={()=>setShowForm(false)}><X size={18}/></button></div><div className="form-grid"><label className="span-two">Article title<input required maxLength="160" value={articleForm.title} onChange={e=>setArticleForm({...articleForm,title:e.target.value})}/></label><label className="span-two">Short introduction<textarea required rows="2" maxLength="300" value={articleForm.excerpt} onChange={e=>setArticleForm({...articleForm,excerpt:e.target.value})}/></label><label className="span-two">External article link (optional)<input type="url" value={articleForm.article_url} onChange={e=>setArticleForm({...articleForm,article_url:e.target.value})} placeholder="https://example.com/article"/></label><div className="span-two"><label>Article content</label><ArticleEditor value={articleForm.body} onChange={body=>setArticleForm({...articleForm,body})} onImageUpload={uploadArticleInlineImage} autosaveStatus={autosaveStatus}/><div className="editor-preview-toggle"><button type="button" className="outline-button" onClick={()=>setPreviewMode(!previewMode)}>{previewMode?"Hide preview":"Preview article"}</button></div>{previewMode&&<div className="article-preview-panel"><span className="video-category">{articleForm.category||"Technology"}</span><h2>{articleForm.title||"Untitled article"}</h2><p>{articleForm.excerpt}</p><div className="article-body" dangerouslySetInnerHTML={{__html:getArticleHtml({...articleForm,body_format:"html"})}}/></div>}</div><label>Category<input value={articleForm.category} onChange={e=>setArticleForm({...articleForm,category:e.target.value})}/></label><label className="span-two">Tags (comma separated)<input value={articleForm.tags} onChange={e=>setArticleForm({...articleForm,tags:e.target.value})} placeholder="AI, productivity, beginner guide"/></label><label>Author name<input value={articleForm.author_name} onChange={e=>setArticleForm({...articleForm,author_name:e.target.value})}/></label><label className="span-two">Author biography<textarea rows="2" value={articleForm.author_bio} onChange={e=>setArticleForm({...articleForm,author_bio:e.target.value})}/></label><label>SEO title<input maxLength="70" value={articleForm.seo_title} onChange={e=>setArticleForm({...articleForm,seo_title:e.target.value})} placeholder="Search result title"/></label><label className="span-two">SEO description<textarea rows="2" maxLength="160" value={articleForm.seo_description} onChange={e=>setArticleForm({...articleForm,seo_description:e.target.value})} placeholder="Short search engine description"/></label><label>Schedule publication (optional)<input type="datetime-local" value={articleForm.scheduled_at} onChange={e=>setArticleForm({...articleForm,scheduled_at:e.target.value,published:false})}/></label><label className="publish-check"><input type="checkbox" checked={articleForm.published} onChange={e=>setArticleForm({...articleForm,published:e.target.checked})}/> Publish immediately</label><label className="span-two upload-field"><ImageIcon size={18}/> Cover image (optional)<input type="file" accept="image/*" onChange={e=>setArticleFile(e.target.files?.[0]||null)}/><small>{articleFile?articleFile.name:'Choose an image from your device.'}</small></label></div><div className="form-actions"><button type="button" className="outline-button" onClick={()=>setShowForm(false)}>Cancel</button><button className="button-primary" disabled={busy}>{busy?'Savingâ€¦':editing?'Save changes':'Save article'} <ArrowRight size={15}/></button></div></form>}<ContentTable rows={articles} type="articles" edit={editArticle} del={del} toggle={async a=>{const {error}=await supabase.from('articles').update({published:!a.published}).eq('id',a.id);setNotice(error?.message||'Publication status updated.');reload()}}/></>}{tab==='ai-studio'&&<AIStudio onUseDraft={draft=>{
  setEditing(null);
  setArticleForm({
    ...blankArticle,
    title:draft.title||'',
    excerpt:draft.excerpt||'',
    body:markdownToHtml(draft.body||''),
    category:draft.category||'Technology',
    tags:Array.isArray(draft.tags)?draft.tags.join(', '):'',
    seo_title:draft.seo_title||'',
    seo_description:draft.seo_description||''
  });
  setArticleFile(null);
  setPreviewMode(false);
  autosaveRef.current={timer:null,id:null,signature:''};
  setAutosaveStatus('');
  setShowForm(true);
  setTab('articles');
}}/>}
 </main>
}
function ContentTable({rows,type,edit,del,toggle,emptyLabel}){return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>TITLE</th><th>CATEGORY</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><div className="table-video">{type==='tutorials'&&r.youtube_id?<img src={`https://img.youtube.com/vi/${r.youtube_id}/default.jpg`} alt=""/>:<FileText size={22}/>}<b>{r.title}</b></div></td><td>{r.category}</td><td><span className={r.scheduled_at&&!r.published?'status scheduled':'status '+(r.published?'published':'draft')}>{r.scheduled_at&&!r.published?'Scheduled':r.published?'Published':'Draft'}</span></td><td><div className="table-actions"><button title="Edit" onClick={()=>edit(r)}><Pencil size={16}/></button><button title={r.published?'Unpublish':'Publish'} onClick={()=>toggle(r)}>{r.published?<EyeOff size={16}/>:<Eye size={16}/>}</button><button title="Delete" className="delete-action" onClick={()=>del(type,r.id)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!rows.length&&<div className="empty-state"><h3>No {emptyLabel||(type==='tutorials'?'tutorials':'articles')} yet</h3><p>Use the button above to create your first item.</p></div>}</div>}

function Footer({navigate}){return <footer className="site-footer"><div className="footer-main"><button className="brand footer-brand" onClick={()=>navigate('/')}><span className="brand-mark"><Code2 size={21}/></span><span>ISAAN<span className="brand-blue">TECH</span><small>LEARN. BUILD. INNOVATE.</small></span></button><p>Making technology easier to understand,<br/>one tutorial at a time.</p><div className="footer-contact"><a href="mailto:kieruisaac5913@gmail.com"><Mail size={17}/> kieruisaac5913@gmail.com</a><a href="https://wa.me/254704981114" target="_blank" rel="noreferrer"><Phone size={17}/> WhatsApp: 0704981114</a></div><div className="footer-social"><a href="https://www.youtube.com/@isaactheteacher8111" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube size={19}/></a><span aria-label="Facebook"><Facebook size={19}/></span><span aria-label="Instagram"><Instagram size={19}/></span><span aria-label="TikTok"><Music2 size={19}/></span><span aria-label="X"><Twitter size={19}/></span></div></div><div className="footer-bottom"><span>Â© {new Date().getFullYear()} ISAANTECH. All rights reserved.</span><span>Built for curious minds <span className="footer-heart">â™¥</span></span></div></footer>}
createRoot(document.getElementById('root')).render(<App/>);
