import React, { useRef } from 'react';
import apiRoutes from '../../routes/api/apiRoutes';

function Field({ label, children }) {
    return (
        <div className="pf-eb-field">
            <label>{label}</label>
            {children}
        </div>
    );
}

export default function PropertiesPanel({
    design,
    selectedBlock,
    selectedRow,
    onUpdateBlock,
    onUpdateSettings,
    onUpdateRow,
}) {
    const fileRef = useRef(null);

    const uploadImage = async (file, cb) => {
        const token = localStorage.getItem('auth_token');
        const formData = new FormData();
        formData.append('image', file);
        const res = await fetch(apiRoutes.uploadMarketingTemplateImage, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });
        const result = await res.json();
        if (result?.status && result?.data?.url) cb(result.data.url);
    };

    if (!selectedBlock) {
        return (
            <aside className="pf-eb-props">
                <h6>Global settings</h6>
                <Field label="Content width (px)">
                    <input
                        type="number"
                        value={design.settings.width || 600}
                        onChange={(e) => onUpdateSettings({ width: Number(e.target.value) || 600 })}
                    />
                </Field>
                <Field label="Page background">
                    <input
                        type="color"
                        value={design.settings.backgroundColor || '#f4f4f5'}
                        onChange={(e) => onUpdateSettings({ backgroundColor: e.target.value })}
                    />
                </Field>
                <Field label="Content background">
                    <input
                        type="color"
                        value={design.settings.contentBackgroundColor || '#ffffff'}
                        onChange={(e) => onUpdateSettings({ contentBackgroundColor: e.target.value })}
                    />
                </Field>
                <Field label="Font family">
                    <select
                        value={design.settings.fontFamily || 'Arial, Helvetica, sans-serif'}
                        onChange={(e) => onUpdateSettings({ fontFamily: e.target.value })}
                    >
                        <option value="Arial, Helvetica, sans-serif">Arial</option>
                        <option value="Georgia, serif">Georgia</option>
                        <option value="'Trebuchet MS', sans-serif">Trebuchet</option>
                        <option value="Verdana, sans-serif">Verdana</option>
                        <option value="'Courier New', monospace">Courier New</option>
                    </select>
                </Field>
                <Field label="Default text color">
                    <input
                        type="color"
                        value={design.settings.textColor || '#222222'}
                        onChange={(e) => onUpdateSettings({ textColor: e.target.value })}
                    />
                </Field>
                <Field label="Link color">
                    <input
                        type="color"
                        value={design.settings.linkColor || '#2563eb'}
                        onChange={(e) => onUpdateSettings({ linkColor: e.target.value })}
                    />
                </Field>
                <Field label="Button background">
                    <input
                        type="color"
                        value={design.settings.buttonBackgroundColor || '#2563eb'}
                        onChange={(e) => onUpdateSettings({ buttonBackgroundColor: e.target.value })}
                    />
                </Field>
                <Field label="Button text color">
                    <input
                        type="color"
                        value={design.settings.buttonTextColor || '#ffffff'}
                        onChange={(e) => onUpdateSettings({ buttonTextColor: e.target.value })}
                    />
                </Field>
                {selectedRow && (
                    <>
                        <h6>Selected row</h6>
                        <Field label="Row background">
                            <input
                                type="color"
                                value={selectedRow.backgroundColor === 'transparent' ? '#ffffff' : (selectedRow.backgroundColor || '#ffffff')}
                                onChange={(e) => onUpdateRow(selectedRow.id, { backgroundColor: e.target.value })}
                            />
                        </Field>
                        <Field label="Row padding">
                            <input
                                value={selectedRow.padding || '0'}
                                onChange={(e) => onUpdateRow(selectedRow.id, { padding: e.target.value })}
                            />
                        </Field>
                    </>
                )}
                <p className="px-3 small text-muted">Select a block to edit its properties.</p>
            </aside>
        );
    }

    const patch = (partial) => onUpdateBlock(selectedBlock.id, partial);
    const patchStyle = (partial) => onUpdateBlock(selectedBlock.id, { styles: partial });

    return (
        <aside className="pf-eb-props">
            <h6>{selectedBlock.type} settings</h6>

            {['heading', 'paragraph', 'button', 'header', 'footer', 'unsubscribe', 'richtext', 'html'].includes(selectedBlock.type) && (
                <Field label="Content">
                    <textarea
                        rows={selectedBlock.type === 'html' || selectedBlock.type === 'richtext' ? 6 : 3}
                        value={selectedBlock.content || ''}
                        onChange={(e) => patch({ content: e.target.value })}
                    />
                </Field>
            )}

            {['image', 'logo', 'video', 'product_card', 'header'].includes(selectedBlock.type) && (
                <>
                    <Field label="Image URL">
                        <input value={selectedBlock.src || selectedBlock.thumbnail || ''} onChange={(e) => patch(selectedBlock.type === 'video' ? { thumbnail: e.target.value } : { src: e.target.value })} />
                    </Field>
                    <Field label="Upload">
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    uploadImage(file, (url) => {
                                        patch(selectedBlock.type === 'video' ? { thumbnail: url } : { src: url });
                                    });
                                }
                            }}
                        />
                    </Field>
                    <Field label="Alt text">
                        <input value={selectedBlock.alt || ''} onChange={(e) => patch({ alt: e.target.value })} />
                    </Field>
                </>
            )}

            {['button', 'image', 'logo', 'video', 'unsubscribe', 'product_card'].includes(selectedBlock.type) && (
                <Field label="Link URL">
                    <input value={selectedBlock.href || ''} onChange={(e) => patch({ href: e.target.value })} />
                </Field>
            )}

            {selectedBlock.type === 'product_card' && (
                <>
                    <Field label="Title"><input value={selectedBlock.title || ''} onChange={(e) => patch({ title: e.target.value })} /></Field>
                    <Field label="Description"><textarea rows={2} value={selectedBlock.description || ''} onChange={(e) => patch({ description: e.target.value })} /></Field>
                    <Field label="Price"><input value={selectedBlock.price || ''} onChange={(e) => patch({ price: e.target.value })} /></Field>
                    <Field label="Button text"><input value={selectedBlock.buttonText || ''} onChange={(e) => patch({ buttonText: e.target.value })} /></Field>
                </>
            )}

            {selectedBlock.type === 'image_text' && (
                <>
                    <Field label="Text"><textarea rows={3} value={selectedBlock.content || ''} onChange={(e) => patch({ content: e.target.value })} /></Field>
                    <Field label="Image position">
                        <select value={selectedBlock.imagePosition || 'left'} onChange={(e) => patch({ imagePosition: e.target.value })}>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                        </select>
                    </Field>
                </>
            )}

            {selectedBlock.type === 'spacer' && (
                <Field label="Height (px)">
                    <input type="number" value={selectedBlock.styles?.height || 24} onChange={(e) => patchStyle({ height: Number(e.target.value) || 24 })} />
                </Field>
            )}

            <h6>Typography / style</h6>
            <Field label="Font size">
                <input type="number" value={selectedBlock.styles?.fontSize || 16} onChange={(e) => patchStyle({ fontSize: Number(e.target.value) || 16 })} />
            </Field>
            <Field label="Font weight">
                <select value={selectedBlock.styles?.fontWeight || '400'} onChange={(e) => patchStyle({ fontWeight: e.target.value })}>
                    <option value="400">Regular</option>
                    <option value="600">Semi-bold</option>
                    <option value="700">Bold</option>
                </select>
            </Field>
            <Field label="Text color">
                <input type="color" value={selectedBlock.styles?.color || design.settings.textColor || '#222222'} onChange={(e) => patchStyle({ color: e.target.value })} />
            </Field>
            <Field label="Alignment">
                <select value={selectedBlock.styles?.alignment || 'left'} onChange={(e) => patchStyle({ alignment: e.target.value })}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                </select>
            </Field>
            <Field label="Padding">
                <input value={selectedBlock.styles?.padding || '8px 16px'} onChange={(e) => patchStyle({ padding: e.target.value })} />
            </Field>
            {selectedBlock.type === 'button' && (
                <>
                    <Field label="Button background">
                        <input type="color" value={selectedBlock.styles?.backgroundColor || '#2563eb'} onChange={(e) => patchStyle({ backgroundColor: e.target.value })} />
                    </Field>
                    <Field label="Border radius">
                        <input type="number" value={selectedBlock.styles?.borderRadius ?? 6} onChange={(e) => patchStyle({ borderRadius: Number(e.target.value) || 0 })} />
                    </Field>
                </>
            )}
            {['image', 'logo'].includes(selectedBlock.type) && (
                <>
                    <Field label="Width">
                        <input value={selectedBlock.styles?.width || '100%'} onChange={(e) => patchStyle({ width: e.target.value })} />
                    </Field>
                    <Field label="Border radius">
                        <input type="number" value={selectedBlock.styles?.borderRadius || 0} onChange={(e) => patchStyle({ borderRadius: Number(e.target.value) || 0 })} />
                    </Field>
                </>
            )}
            {(selectedBlock.type === 'columns_2' || selectedBlock.type === 'columns_3') && (
                <>
                    <Field label="Column gap">
                        <input type="number" value={selectedBlock.columnGap || 8} onChange={(e) => patch({ columnGap: Number(e.target.value) || 0 })} />
                    </Field>
                    <Field label="Stack on mobile">
                        <select value={selectedBlock.stackOnMobile ? '1' : '0'} onChange={(e) => patch({ stackOnMobile: e.target.value === '1' })}>
                            <option value="1">Yes</option>
                            <option value="0">No</option>
                        </select>
                    </Field>
                </>
            )}
        </aside>
    );
}
