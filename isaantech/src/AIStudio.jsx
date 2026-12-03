import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, FileText, ArrowRight } from 'lucide-react';
import './aiStudio.css';

export default function AIStudio({ onUseDraft }) {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Beginners');
  const [tone, setTone] = useState('Clear and educational');
  const [length, setLength] = useState('Medium');
  const [keywords, setKeywords] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const generateArticle = async (event) => {
    event.preventDefault();

    if (!topic.trim()) {
      setError('Please enter an article topic.');
      return;
    }

    setBusy(true);
    setError('');
    setResult(null);


    const prompt = `
You are the senior educational technology writer, researcher and editorial content creator for ISAANTECH.

ABOUT ISAANTECH:
ISAANTECH is a combination of:
1. An educational technology platform.
2. A technology and digital learning hub.
3. An educational resource website.

ISAANTECH aims to educate, inform and empower readers through educational resources, technology knowledge, digital learning, tutorials, practical guides and informative articles.

EDITORIAL IDENTITY:
Every article should reflect accuracy, clarity, innovation, educational value and practical usefulness.

IMPORTANT BRAND CONTEXT:
ISAANTECH is the publishing platform, not necessarily the subject of every article.
Do not force the ISAANTECH name into articles where it is not relevant.
Do not invent ISAANTECH products, services, tools, features, partnerships, achievements or technical capabilities.
Only describe specific ISAANTECH capabilities when they are explicitly established in the supplied information.

ARTICLE DETAILS:
Topic: ${topic.trim()}
Target audience: ${audience}
Writing tone: ${tone}
Article length: ${length}
SEO keywords: ${keywords.trim() || 'Choose relevant keywords'}

EDITORIAL AND CONTEXTUAL REQUIREMENTS:

1. Understand the topic thoroughly before writing.
2. Maintain the actual context and meaning of the requested topic throughout the article.
3. Begin with a meaningful introduction that establishes the subject and explains why it matters.
4. Provide sufficient background information to help readers understand the topic.
5. Explain important concepts, terminology, processes and ideas clearly.
6. Organize information logically, progressing from foundational knowledge to deeper explanations.
7. Include relevant real-world examples, practical applications and actionable guidance.
8. Explain benefits, limitations, challenges and risks wherever relevant.
9. Adapt the complexity, vocabulary and explanations to the selected audience.
10. Ensure that every heading and paragraph contributes to the subject.
11. Avoid unnecessary repetition, filler content and generic statements.
12. Do not turn educational articles into advertisements.
13. Mention ISAANTECH only when doing so genuinely adds value to the article.
14. Do not invent statistics, research findings, quotations, references, sources, events or facts.
15. Do not present assumptions as established facts.
16. Avoid unsupported claims about current developments or technological capabilities.
17. When discussing technology, explain both its practical value and its limitations.
18. End with a meaningful conclusion that reinforces the article's central message.

WRITING QUALITY:
- Write naturally, professionally and engagingly.
- Use descriptive and relevant headings and subheadings.
- Use properly developed paragraphs.
- Use bullet points and numbered lists when they improve understanding.
- Include examples where they genuinely help readers.
- Avoid exaggerated promotional language.
- Avoid keyword stuffing.
- Ensure the title accurately reflects the article.
- Make the introduction specific to the topic.
- Deliver useful information rather than simply filling space.

ARTICLE STRUCTURE AND HEADING RULES:

1. The article title must appear ONLY in the JSON "title" field.
2. Never repeat the article title as a heading inside the article body.
3. Begin the article body directly with a meaningful introductory paragraph.
4. Never use an H1 (#) heading inside the article body.
5. Use H2 (##) headings for all main article sections.
6. Use H3 (###) headings for subsections.
7. Use H4 (####) only when genuinely necessary.
8. Never skip heading levels.
9. Do not begin the article body with a heading.
10. Make headings descriptive and relevant.
11. Organize the article logically from introduction to conclusion.
12. Use an H2 heading for the conclusion.
13. Avoid unnecessary or repeated headings.


ARTICLE LENGTH:
Short: Concise coverage of the essential information.
Medium: Balanced coverage with meaningful explanations and examples.
Long: Detailed coverage with deeper explanations and practical applications.
Comprehensive: Extensive coverage of the subject, including relevant background, major concepts, examples, implications and practical guidance.

SEO REQUIREMENTS:
- Create a natural, compelling SEO title of no more than 70 characters.
- Write an informative SEO description of no more than 160 characters.
- Integrate relevant keywords naturally.
- Avoid misleading titles and descriptions.
- Select an appropriate article category and relevant tags.

OUTPUT FORMAT:
Return ONLY a valid JSON object. Do not use Markdown code fences.

Use exactly these fields:
{
  "title": "A compelling and accurate article title",
  "excerpt": "A short introduction of no more than 300 characters",
  "body": "The complete article in Markdown, with headings, paragraphs, lists and examples where useful",
  "category": "A suitable category",
  "tags": "Comma-separated relevant tags",
  "seo_title": "An SEO title of no more than 70 characters",
  "seo_description": "An SEO description of no more than 160 characters"
}

The body must contain the complete article, not an outline or summary.

Ensure the JSON is valid, all required fields are present, and quotation marks and special characters are correctly escaped.

Do not include a publication date or claim that the article has been published.
`;


    try {
      const response = await fetch('/.netlify/functions/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gemini could not generate the article.');
      }

      if (!data.text) {
        throw new Error('Gemini returned an empty response. Please try again.');
      }

      let cleaned = data.text.trim();
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');

      const parsed = JSON.parse(cleaned);

      if (!parsed.title || !parsed.body) {
        throw new Error('The generated article is incomplete. Please try again.');
      }

      setResult({
        title: String(parsed.title),
        excerpt: String(parsed.excerpt || ''),
        body: String(parsed.body),
        category: String(parsed.category || 'Technology'),
        tags: String(parsed.tags || ''),
        seo_title: String(parsed.seo_title || parsed.title),
        seo_description: String(parsed.seo_description || parsed.excerpt || '')
      });
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ai-studio">
      <div className="ai-studio-intro">
        <h2><Sparkles size={22} /> ISAANTECH AI Studio</h2>
        <p>Turn your ideas into useful educational articles with Gemini. Review every draft before saving or publishing it.</p>
      </div>

      <form className="ai-studio-panel" onSubmit={generateArticle}>
        <h3><FileText size={19} /> Article generator</h3>

        <div className="ai-studio-fields">
          <label className="ai-full">
            What should the article be about?
            <textarea
              required
              maxLength={1500}
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="Example: A beginner's guide to artificial intelligence..."
            />
          </label>

          <label>
            Target audience
            <select value={audience} onChange={e => setAudience(e.target.value)}>
              <option>Beginners</option>
              <option>Students</option>
              <option>Teachers and educators</option>
              <option>Intermediate learners</option>
              <option>Advanced readers</option>
              <option>General audience</option>
            </select>
          </label>

          <label>
            Writing tone
            <select value={tone} onChange={e => setTone(e.target.value)}>
              <option>Clear and educational</option>
              <option>Friendly and conversational</option>
              <option>Professional</option>
              <option>Simple and beginner-friendly</option>
              <option>Detailed and technical</option>
            </select>
          </label>

          <label>
            Article length
            <select value={length} onChange={e => setLength(e.target.value)}>
              <option>Short</option>
              <option>Medium</option>
              <option>Long</option>
              <option>Comprehensive</option>
            </select>
          </label>

          <label>
            SEO keywords (optional)
            <input
              value={keywords}
              onChange={e => setKeywords(e.target.value)}
              placeholder="AI, technology, beginner guide"
            />
          </label>
        </div>

        <div className="ai-studio-actions">
          <button className="ai-studio-generate" type="submit" disabled={busy || !topic.trim()}>
            <Sparkles size={17} />
            {busy ? 'Generating article...' : 'Generate article'}
          </button>
        </div>

        <p className="ai-studio-hint">Generated content is a draft. Nothing is published automatically.</p>

        {error && <div className="ai-studio-error" role="alert">{error}</div>}

        {busy && <p className="ai-studio-hint">Gemini is preparing your article. This may take a little while.</p>}

        {result && (
          <div className="ai-studio-result">
            <h3>{result.title}</h3>
            <p>{result.excerpt}</p>
            <div className="ai-studio-result-content">
  <ReactMarkdown remarkPlugins={[remarkGfm]}>
    {result.body}
  </ReactMarkdown>
</div>
            <div className="ai-studio-actions">
              <button
                type="button"
                className="ai-studio-generate"
                onClick={() => onUseDraft(result)}
              >
                Use this draft in Article Editor <ArrowRight size={17} />
              </button>
            </div>
            <p className="ai-studio-hint">You can edit the title, introduction, article, tags and SEO details before saving.</p>
          </div>
        )}
      </form>
    </div>
  );
}
