/**
 * PostaFly first-party email HTML compiler.
 * Produces table-based, inline-CSS HTML suitable for email clients.
 */

function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function styleAttr(styles = {}) {
    const map = {
        fontFamily: 'font-family',
        fontSize: (v) => `font-size:${typeof v === 'number' ? `${v}px` : v}`,
        fontWeight: 'font-weight',
        color: 'color',
        textAlign: 'text-align',
        alignment: 'text-align',
        lineHeight: 'line-height',
        letterSpacing: (v) => `letter-spacing:${typeof v === 'number' ? `${v}px` : v}`,
        textDecoration: 'text-decoration',
        backgroundColor: 'background-color',
        padding: 'padding',
        borderRadius: (v) => `border-radius:${typeof v === 'number' ? `${v}px` : v}`,
        width: (v) => `width:${typeof v === 'number' ? `${v}px` : v}`,
        height: (v) => `height:${typeof v === 'number' ? `${v}px` : v}`,
    };

    const parts = [];
    Object.entries(styles).forEach(([key, raw]) => {
        if (raw === '' || raw === null || raw === undefined || raw === 'transparent') return;
        const mapper = map[key];
        if (!mapper) return;
        if (typeof mapper === 'function') parts.push(mapper(raw));
        else parts.push(`${mapper}:${raw}`);
    });
    return parts.join(';');
}

function cellWrap(inner, align = 'left', extra = '') {
    return `<td align="${esc(align)}" valign="top" style="border:0;margin:0;${extra}">${inner}</td>`;
}

function renderSocialIcon(network) {
    const colors = {
        facebook: '#1877f2',
        twitter: '#000000',
        instagram: '#e4405f',
        linkedin: '#0a66c2',
        youtube: '#ff0000',
    };
    const label = network.slice(0, 1).toUpperCase() + network.slice(1);
    const bg = colors[network] || '#666';
    return `<span style="display:inline-block;width:28px;height:28px;line-height:28px;border-radius:14px;background:${bg};color:#fff;font-size:12px;font-family:Arial,sans-serif;text-align:center;">${esc(label[0])}</span>`;
}

function renderBlock(block, settings) {
    const s = {
        fontFamily: settings.fontFamily,
        color: settings.textColor,
        ...(block.styles || {}),
    };
    const align = s.alignment || 'left';

    switch (block.type) {
        case 'heading':
            return cellWrap(
                `<h1 style="margin:0;${styleAttr({ ...s, fontSize: s.fontSize || 28 })}">${esc(block.content)}</h1>`,
                align,
                styleAttr({ padding: s.padding })
            );
        case 'paragraph':
        case 'footer':
            return cellWrap(
                `<p style="margin:0;white-space:pre-line;${styleAttr(s)}">${esc(block.content)}</p>`,
                align,
                styleAttr({ padding: s.padding })
            );
        case 'richtext':
            return cellWrap(`<div style="${styleAttr(s)}">${block.content || ''}</div>`, align, styleAttr({ padding: s.padding }));
        case 'html':
            return cellWrap(block.content || '', 'left', styleAttr({ padding: s.padding || '8px 16px' }));
        case 'image':
        case 'logo': {
            if (!block.src) {
                return cellWrap(
                    `<div style="padding:24px;background:#f3f4f6;color:#9ca3af;text-align:center;font-family:Arial,sans-serif;font-size:13px;">${esc(block.alt || 'Image')}</div>`,
                    align,
                    styleAttr({ padding: s.padding })
                );
            }
            const img = `<img src="${esc(block.src)}" alt="${esc(block.alt || '')}" width="${esc(s.width || '100%')}" style="display:block;max-width:100%;height:auto;border:0;${styleAttr({ borderRadius: s.borderRadius })}" />`;
            const body = block.href ? `<a href="${esc(block.href)}" target="_blank" style="text-decoration:none;">${img}</a>` : img;
            return cellWrap(body, align, styleAttr({ padding: s.padding }));
        }
        case 'button': {
            const btn = `<a href="${esc(block.href || '#')}" target="_blank" style="display:inline-block;text-decoration:none;${styleAttr({
                backgroundColor: s.backgroundColor || settings.buttonBackgroundColor,
                color: s.color || settings.buttonTextColor,
                fontFamily: s.fontFamily || settings.fontFamily,
                fontSize: s.fontSize || 16,
                fontWeight: s.fontWeight || '600',
                borderRadius: s.borderRadius ?? 6,
                padding: s.padding || '12px 24px',
            })}">${esc(block.content || 'Click')}</a>`;
            return cellWrap(btn, align, 'padding:12px 16px;');
        }
        case 'divider':
            return cellWrap(
                `<hr style="border:0;border-top:1px solid ${esc(s.color || '#e5e7eb')};margin:0;" />`,
                'center',
                styleAttr({ padding: s.padding || '12px 16px' })
            );
        case 'spacer':
            return cellWrap(`<div style="height:${esc(s.height || 24)}px;line-height:${esc(s.height || 24)}px;font-size:1px;">&nbsp;</div>`, 'left');
        case 'social': {
            const links = (block.links || [])
                .map(
                    (l) =>
                        `<a href="${esc(l.url)}" target="_blank" style="display:inline-block;margin:0 4px;text-decoration:none;">${renderSocialIcon(l.network)}</a>`
                )
                .join('');
            return cellWrap(links, align, styleAttr({ padding: s.padding || '12px 16px' }));
        }
        case 'image_text': {
            const imgHtml = block.src
                ? `<img src="${esc(block.src)}" alt="${esc(block.alt || '')}" width="100%" style="display:block;border:0;max-width:100%;" />`
                : `<div style="background:#f3f4f6;height:120px;"></div>`;
            const textHtml = `<p style="margin:0;${styleAttr(s)}">${esc(block.content)}</p>`;
            const left = block.imagePosition === 'right' ? textHtml : imgHtml;
            const right = block.imagePosition === 'right' ? imgHtml : textHtml;
            return cellWrap(
                `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                  <td width="48%" valign="top" style="padding-right:8px;">${left}</td>
                  <td width="52%" valign="middle">${right}</td>
                </tr></table>`,
                'left',
                styleAttr({ padding: s.padding || '12px 16px' })
            );
        }
        case 'columns_2':
        case 'columns_3': {
            const cols = block.columns || [];
            const tds = cols
                .map((col) => {
                    const inner = (col.blocks || []).map((b) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${renderBlock(b, settings)}</tr></table>`).join('');
                    return `<td width="${esc(col.width || 100 / cols.length)}%" valign="top" style="padding:0 ${esc((block.columnGap || 8) / 2)}px;" class="stack-column">${inner}</td>`;
                })
                .join('');
            return cellWrap(
                `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="col-table"><tr>${tds}</tr></table>`,
                'left',
                styleAttr({ padding: s.padding || '8px 8px' })
            );
        }
        case 'video': {
            const thumb = block.thumbnail || block.src;
            const img = thumb
                ? `<img src="${esc(thumb)}" alt="${esc(block.alt || 'Video')}" width="100%" style="display:block;border:0;max-width:100%;" />`
                : `<div style="background:#111;color:#fff;text-align:center;padding:48px 16px;font-family:Arial,sans-serif;">▶ Video</div>`;
            const body = `<a href="${esc(block.href || '#')}" target="_blank" style="text-decoration:none;">${img}</a>`;
            return cellWrap(body, align, styleAttr({ padding: s.padding || '12px 16px' }));
        }
        case 'product_card': {
            const img = block.src
                ? `<img src="${esc(block.src)}" alt="${esc(block.title || '')}" width="100%" style="display:block;border:0;max-width:100%;" />`
                : `<div style="background:#f3f4f6;height:160px;"></div>`;
            return cellWrap(
                `${img}
                <h3 style="margin:12px 0 4px;font-family:${esc(settings.fontFamily)};font-size:18px;color:${esc(settings.textColor)};">${esc(block.title)}</h3>
                <p style="margin:0 0 8px;font-family:${esc(settings.fontFamily)};font-size:14px;color:#666;">${esc(block.description)}</p>
                <p style="margin:0 0 12px;font-family:${esc(settings.fontFamily)};font-size:16px;font-weight:700;">${esc(block.price)}</p>
                <a href="${esc(block.href || '#')}" style="display:inline-block;background:${esc(settings.buttonBackgroundColor)};color:${esc(settings.buttonTextColor)};text-decoration:none;padding:10px 18px;border-radius:6px;font-family:${esc(settings.fontFamily)};">${esc(block.buttonText || 'Buy')}</a>`,
                align,
                styleAttr({ padding: s.padding || '12px 16px' })
            );
        }
        case 'product_grid': {
            const products = block.products || [];
            const cols = Math.max(1, Number(block.columns) || 2);
            const width = Math.floor(100 / cols);
            let html = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>';
            products.forEach((p, i) => {
                if (i > 0 && i % cols === 0) html += '</tr><tr>';
                const img = p.src
                    ? `<img src="${esc(p.src)}" alt="${esc(p.title || '')}" width="100%" style="display:block;border:0;" />`
                    : `<div style="background:#f3f4f6;height:100px;"></div>`;
                html += `<td width="${width}%" valign="top" style="padding:6px;" class="stack-column">
                  <a href="${esc(p.href || '#')}" style="text-decoration:none;color:inherit;">
                    ${img}
                    <p style="margin:8px 0 0;font-family:${esc(settings.fontFamily)};font-size:14px;font-weight:600;color:${esc(settings.textColor)};">${esc(p.title)}</p>
                    <p style="margin:4px 0 0;font-family:${esc(settings.fontFamily)};font-size:13px;color:#666;">${esc(p.price)}</p>
                  </a>
                </td>`;
            });
            html += '</tr></table>';
            return cellWrap(html, 'left', styleAttr({ padding: s.padding || '8px' }));
        }
        case 'header': {
            const logo = block.src
                ? `<img src="${esc(block.src)}" alt="${esc(block.content || 'Logo')}" style="max-width:180px;height:auto;border:0;" />`
                : `<div style="${styleAttr(s)}">${esc(block.content || 'Header')}</div>`;
            return cellWrap(logo, align, styleAttr({ padding: s.padding || '20px 16px' }));
        }
        case 'unsubscribe': {
            const link = `<a href="${esc(block.href || '{{unsubscribe_url}}')}" style="${styleAttr({ ...s, color: s.color || '#6b7280', textDecoration: s.textDecoration || 'underline' })}">${esc(block.content || 'Unsubscribe')}</a>`;
            return cellWrap(link, align, styleAttr({ padding: s.padding || '12px 16px' }));
        }
        default:
            return cellWrap(`<!-- unknown block ${esc(block.type)} -->`, 'left');
    }
}

export function compileEmailHtml(design) {
    const settings = design?.settings || {};
    const width = settings.width || 600;
    const rowsHtml = (design?.rows || [])
        .map((row) => {
            const cols = (row.columns || [])
                .map((col) => {
                    const blocks = (col.blocks || [])
                        .map((b) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${renderBlock(b, settings)}</tr></table>`)
                        .join('');
                    return `<td width="${esc(col.width || 100)}%" valign="top">${blocks}</td>`;
                })
                .join('');
            return `<tr>
              <td align="center" style="padding:${esc(row.padding || '0')};background:${esc(row.backgroundColor || 'transparent')};">
                <table role="presentation" width="${width}" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${width}px;background:${esc(settings.contentBackgroundColor || '#ffffff')};">
                  <tr>${cols}</tr>
                </table>
              </td>
            </tr>`;
        })
        .join('\n');

    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Email</title>
<style type="text/css">
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  table, td { border-collapse:collapse; mso-table-lspace:0pt; mso-table-rspace:0pt; }
  img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
  a { color:${esc(settings.linkColor || '#2563eb')}; }
  @media only screen and (max-width: 620px) {
    .email-container { width:100% !important; }
    .stack-column { display:block !important; width:100% !important; max-width:100% !important; }
    .col-table, .col-table tbody, .col-table tr, .col-table td { display:block !important; width:100% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${esc(settings.backgroundColor || '#f4f4f5')};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${esc(settings.backgroundColor || '#f4f4f5')};">
    <tr>
      <td align="center" style="padding:${esc(settings.globalPadding ?? 16)}px 8px;">
        <table role="presentation" class="email-container" width="${width}" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${width}px;">
          ${rowsHtml || `<tr><td align="center" style="padding:40px;font-family:Arial,sans-serif;color:#9ca3af;">Empty email</td></tr>`}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
