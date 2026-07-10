/**
 * Minimal markdown renderer for AI-generated narrative text. Intentionally
 * dependency-free (no `eval`, no remote parser) — supports the small subset of
 * markdown our agents actually produce: headings, bold, italic, and paragraphs.
 */
function renderInline(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

function markdownToBlocks(markdown: string): { type: 'h1' | 'h2' | 'h3' | 'li' | 'p'; content: string }[] {
  const lines = markdown.split('\n');
  const blocks: { type: 'h1' | 'h2' | 'h3' | 'li' | 'p'; content: string }[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('### ')) blocks.push({ type: 'h3', content: line.slice(4) });
    else if (line.startsWith('## ')) blocks.push({ type: 'h2', content: line.slice(3) });
    else if (line.startsWith('# ')) blocks.push({ type: 'h1', content: line.slice(2) });
    else if (line.startsWith('- ') || line.startsWith('* ')) blocks.push({ type: 'li', content: line.slice(2) });
    else blocks.push({ type: 'p', content: line });
  }
  return blocks;
}

export function AiStreamText({ markdown }: { markdown: string }) {
  const blocks = markdownToBlocks(markdown);

  return (
    <div className="prose prose-sm max-w-none dark:prose-invert">
      {blocks.map((block, idx) => {
        const html = { __html: renderInline(block.content) };
        switch (block.type) {
          case 'h1':
            return <h1 key={idx} dangerouslySetInnerHTML={html} />;
          case 'h2':
            return <h2 key={idx} dangerouslySetInnerHTML={html} />;
          case 'h3':
            return <h3 key={idx} dangerouslySetInnerHTML={html} />;
          case 'li':
            return <li key={idx} dangerouslySetInnerHTML={html} />;
          default:
            return <p key={idx} dangerouslySetInnerHTML={html} />;
        }
      })}
    </div>
  );
}
