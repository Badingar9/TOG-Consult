import { Fragment, type ReactNode } from 'react';

interface ArticleBodyProps {
  content: string;
}

const COLOR_MAP: Record<string, string> = {
  bleu: 'text-[#0B1F3A]',
  navy: 'text-[#0B1F3A]',
  vert: 'text-[#1B6847]',
  ambre: 'text-[#956715]',
  rouge: 'text-[#BA1A1A]',
  gris: 'text-[#4B5563]',
};

/**
 * Safely parses inline formatting into React nodes (no HTML injection).
 * Supported syntax:
 *   **gras**
 *   *italique*
 *   [couleur:bleu|vert|ambre|rouge|gris]texte[/couleur]
 */
function renderInline(text: string, keyPrefix = 'in'): ReactNode[] {
  const tokenRegex =
    /(\[couleur:(bleu|navy|vert|ambre|rouge|gris)\]([\s\S]*?)\[\/couleur\]|\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*)/i;

  const nodes: ReactNode[] = [];
  let remaining = text;
  let partIndex = 0;

  while (remaining.length > 0) {
    const match = tokenRegex.exec(remaining);
    if (!match || match.index === undefined) {
      nodes.push(remaining);
      break;
    }

    if (match.index > 0) {
      nodes.push(remaining.slice(0, match.index));
    }

    const tokenKey = `${keyPrefix}-${partIndex++}`;
    const fullMatch = match[0];
    const colorName = match[2]?.toLowerCase();
    const colorInner = match[3];
    const boldInner = match[4];
    const italicInner = match[5];

    if (colorName && colorInner !== undefined) {
      const colorClass = COLOR_MAP[colorName] ?? '';
      nodes.push(
        <span key={tokenKey} className={colorClass}>
          {renderInline(colorInner, `${tokenKey}-c`)}
        </span>,
      );
    } else if (boldInner !== undefined) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold">
          {renderInline(boldInner, `${tokenKey}-b`)}
        </strong>,
      );
    } else if (italicInner !== undefined) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInline(italicInner, `${tokenKey}-i`)}
        </em>,
      );
    } else {
      nodes.push(fullMatch);
    }

    remaining = remaining.slice(match.index + fullMatch.length);
  }

  return nodes;
}

/**
 * Safe JSX renderer for article content.
 * Supports "## Subheading", "- Bullet item", bold, italic, colors, and paragraphs.
 */
export function ArticleBody({ content }: ArticleBodyProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-5 text-[17px] leading-[29px] text-[#1F2937]">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="font-headline text-[26px] leading-[34px] font-semibold text-[#111827] pt-3 text-balance"
            >
              {renderInline(block.slice(3).trim(), `h-${index}`)}
            </h2>
          );
        }

        const lines = block.split('\n').map((l) => l.trim());
        const isBulletList =
          lines.length > 0 && lines.every((l) => l.startsWith('- '));

        if (isBulletList) {
          return (
            <ul
              key={index}
              className="list-disc pl-6 flex flex-col gap-2 text-[#374151]"
            >
              {lines.map((line, i) => (
                <li key={i} className="text-pretty">
                  {renderInline(line.slice(2).trim(), `li-${index}-${i}`)}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="text-pretty">
            {lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {renderInline(line, `p-${index}-${i}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
