import React from 'react';

function Preview({ block }) {
    const align = block.styles?.alignment || 'left';
    const style = {
        textAlign: align,
        padding: block.styles?.padding || '8px 16px',
        color: block.styles?.color || undefined,
        fontSize: block.styles?.fontSize ? `${block.styles.fontSize}px` : undefined,
        fontWeight: block.styles?.fontWeight,
        fontFamily: block.styles?.fontFamily || undefined,
        background: block.styles?.backgroundColor !== 'transparent' ? block.styles?.backgroundColor : undefined,
    };

    switch (block.type) {
        case 'heading':
            return <h3 style={{ ...style, margin: 0 }}>{block.content}</h3>;
        case 'paragraph':
        case 'footer':
            return <p style={{ ...style, margin: 0, whiteSpace: 'pre-line' }}>{block.content}</p>;
        case 'richtext':
        case 'html':
            return <div style={style} dangerouslySetInnerHTML={{ __html: block.content || '' }} />;
        case 'image':
        case 'logo':
            return block.src ? (
                <img src={block.src} alt={block.alt || ''} style={{ maxWidth: '100%', width: block.styles?.width || '100%', borderRadius: block.styles?.borderRadius || 0 }} />
            ) : (
                <div style={{ ...style, background: '#f3f4f6', color: '#9ca3af', padding: 24 }}>Upload image</div>
            );
        case 'button':
            return (
                <div style={style}>
                    <span
                        style={{
                            display: 'inline-block',
                            background: block.styles?.backgroundColor || '#2563eb',
                            color: block.styles?.color || '#fff',
                            padding: block.styles?.padding || '12px 24px',
                            borderRadius: block.styles?.borderRadius || 6,
                            fontWeight: 600,
                        }}
                    >
                        {block.content}
                    </span>
                </div>
            );
        case 'divider':
            return <hr style={{ border: 0, borderTop: `1px solid ${block.styles?.color || '#e5e7eb'}`, margin: '12px 16px' }} />;
        case 'spacer':
            return <div style={{ height: block.styles?.height || 24 }} />;
        case 'social':
            return (
                <div style={style}>
                    {(block.links || []).map((l) => (
                        <span key={l.network} className="badge text-bg-secondary me-1">
                            {l.network}
                        </span>
                    ))}
                </div>
            );
        case 'image_text':
            return (
                <div style={{ ...style, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {block.imagePosition === 'right' ? (
                        <>
                            <p style={{ margin: 0 }}>{block.content}</p>
                            <div style={{ background: '#f3f4f6', minHeight: 80 }}>{block.src ? <img src={block.src} alt="" style={{ width: '100%' }} /> : null}</div>
                        </>
                    ) : (
                        <>
                            <div style={{ background: '#f3f4f6', minHeight: 80 }}>{block.src ? <img src={block.src} alt="" style={{ width: '100%' }} /> : null}</div>
                            <p style={{ margin: 0 }}>{block.content}</p>
                        </>
                    )}
                </div>
            );
        case 'columns_2':
        case 'columns_3':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${block.columns?.length || 2}, 1fr)`, gap: block.columnGap || 8, padding: 8 }}>
                    {(block.columns || []).map((col, i) => (
                        <div key={i} style={{ border: '1px dashed #e5e7eb', padding: 6, minHeight: 40 }}>
                            {(col.blocks || []).map((b) => (
                                <Preview key={b.id} block={b} />
                            ))}
                        </div>
                    ))}
                </div>
            );
        case 'video':
            return (
                <div style={{ ...style, background: '#111', color: '#fff', padding: 32 }}>
                    ▶ {block.alt || 'Video'}
                </div>
            );
        case 'product_card':
            return (
                <div style={style}>
                    <div style={{ background: '#f3f4f6', minHeight: 100 }}>{block.src ? <img src={block.src} alt="" style={{ width: '100%' }} /> : null}</div>
                    <strong>{block.title}</strong>
                    <div>{block.price}</div>
                </div>
            );
        case 'product_grid':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${block.columns || 2}, 1fr)`, gap: 8, padding: 8 }}>
                    {(block.products || []).map((p, i) => (
                        <div key={i} style={{ border: '1px solid #eee', padding: 8 }}>
                            <strong>{p.title}</strong>
                            <div>{p.price}</div>
                        </div>
                    ))}
                </div>
            );
        case 'header':
            return (
                <div style={style}>
                    {block.src ? <img src={block.src} alt="" style={{ maxWidth: 160 }} /> : <strong>{block.content}</strong>}
                </div>
            );
        case 'unsubscribe':
            return (
                <div style={style}>
                    <u>{block.content || 'Unsubscribe'}</u>
                </div>
            );
        default:
            return <div style={style}>{block.type}</div>;
    }
}

export default function CanvasBlock({
    block,
    selected,
    onSelect,
    onDelete,
    onDuplicate,
    onDragStart,
    onDragOver,
    onDrop,
    dropBefore,
}) {
    return (
        <>
            {dropBefore && <div className="pf-eb-drop-line" />}
            <div
                className={`pf-eb-block ${selected ? 'is-selected' : ''}`}
                onClick={(e) => {
                    e.stopPropagation();
                    onSelect();
                }}
                draggable
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDrop={onDrop}
            >
                <div className="pf-eb-block-actions">
                    <button type="button" onClick={(e) => { e.stopPropagation(); onDuplicate(); }}>Dup</button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }}>Del</button>
                </div>
                <Preview block={block} />
            </div>
        </>
    );
}
