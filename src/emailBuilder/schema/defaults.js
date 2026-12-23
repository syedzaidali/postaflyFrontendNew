/** PostaFly Email Marketing design schema defaults (v1). */

export const DESIGN_VERSION = 1;
export const EDITOR_ID = 'postafly';

export const BLOCK_TYPES = [
    'heading',
    'paragraph',
    'richtext',
    'image',
    'button',
    'divider',
    'spacer',
    'logo',
    'social',
    'image_text',
    'columns_2',
    'columns_3',
    'video',
    'html',
    'product_card',
    'product_grid',
    'header',
    'footer',
    'unsubscribe',
];

export const BLOCK_META = {
    heading: { label: 'Heading', category: 'Content' },
    paragraph: { label: 'Paragraph', category: 'Content' },
    richtext: { label: 'Rich text', category: 'Content' },
    image: { label: 'Image', category: 'Media' },
    button: { label: 'Button', category: 'Content' },
    divider: { label: 'Divider', category: 'Layout' },
    spacer: { label: 'Spacer', category: 'Layout' },
    logo: { label: 'Logo', category: 'Media' },
    social: { label: 'Social icons', category: 'Media' },
    image_text: { label: 'Image + text', category: 'Media' },
    columns_2: { label: 'Two columns', category: 'Layout' },
    columns_3: { label: 'Three columns', category: 'Layout' },
    video: { label: 'Video thumbnail', category: 'Media' },
    html: { label: 'HTML block', category: 'Advanced' },
    product_card: { label: 'Product card', category: 'Commerce' },
    product_grid: { label: 'Product grid', category: 'Commerce' },
    header: { label: 'Header', category: 'Structure' },
    footer: { label: 'Footer', category: 'Structure' },
    unsubscribe: { label: 'Unsubscribe link', category: 'Structure' },
};

export function createEmptyDesign(overrides = {}) {
    return {
        version: DESIGN_VERSION,
        editor: EDITOR_ID,
        settings: {
            width: 600,
            backgroundColor: '#f4f4f5',
            contentBackgroundColor: '#ffffff',
            fontFamily: 'Arial, Helvetica, sans-serif',
            textColor: '#222222',
            linkColor: '#2563eb',
            buttonBackgroundColor: '#2563eb',
            buttonTextColor: '#ffffff',
            globalPadding: 16,
            ...overrides.settings,
        },
        rows: overrides.rows ?? [],
    };
}

export function uid(prefix = 'id') {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export function defaultBlockStyles() {
    return {
        fontFamily: '',
        fontSize: 16,
        fontWeight: '400',
        color: '',
        alignment: 'left',
        lineHeight: 1.5,
        letterSpacing: 0,
        textDecoration: 'none',
        padding: '8px 16px',
        backgroundColor: 'transparent',
        borderRadius: 0,
        width: '100%',
        height: 'auto',
    };
}

export function createBlock(type) {
    const id = uid('blk');
    const styles = defaultBlockStyles();

    const base = { id, type, styles };

    switch (type) {
        case 'heading':
            return { ...base, content: 'Add a heading', styles: { ...styles, fontSize: 28, fontWeight: '700', alignment: 'center' } };
        case 'paragraph':
            return { ...base, content: 'Write your email copy here. Keep paragraphs short for better engagement.' };
        case 'richtext':
            return { ...base, content: '<p>Add <strong>rich</strong> content here.</p>' };
        case 'image':
            return {
                ...base,
                src: '',
                alt: 'Image',
                href: '',
                styles: { ...styles, alignment: 'center', width: '100%', borderRadius: 0 },
            };
        case 'button':
            return {
                ...base,
                content: 'Shop now',
                href: 'https://',
                styles: {
                    ...styles,
                    alignment: 'center',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontWeight: '600',
                    borderRadius: 6,
                    padding: '12px 24px',
                    width: 'auto',
                },
            };
        case 'divider':
            return { ...base, styles: { ...styles, color: '#e5e7eb', padding: '12px 16px' } };
        case 'spacer':
            return { ...base, styles: { ...styles, height: 24, padding: '0' } };
        case 'logo':
            return {
                ...base,
                src: '',
                alt: 'Logo',
                href: '',
                styles: { ...styles, alignment: 'center', width: 160, padding: '16px' },
            };
        case 'social':
            return {
                ...base,
                links: [
                    { network: 'facebook', url: 'https://facebook.com/' },
                    { network: 'twitter', url: 'https://twitter.com/' },
                    { network: 'instagram', url: 'https://instagram.com/' },
                    { network: 'linkedin', url: 'https://linkedin.com/' },
                ],
                styles: { ...styles, alignment: 'center' },
            };
        case 'image_text':
            return {
                ...base,
                src: '',
                alt: 'Image',
                content: 'Describe your offer next to an image.',
                imagePosition: 'left',
                styles: { ...styles },
            };
        case 'columns_2':
            return {
                ...base,
                columns: [
                    { width: 50, blocks: [createBlock('paragraph')] },
                    { width: 50, blocks: [createBlock('paragraph')] },
                ],
                columnGap: 12,
                stackOnMobile: true,
            };
        case 'columns_3':
            return {
                ...base,
                columns: [
                    { width: 33.33, blocks: [createBlock('paragraph')] },
                    { width: 33.33, blocks: [createBlock('paragraph')] },
                    { width: 33.34, blocks: [createBlock('paragraph')] },
                ],
                columnGap: 10,
                stackOnMobile: true,
            };
        case 'video':
            return {
                ...base,
                src: '',
                thumbnail: '',
                href: 'https://',
                alt: 'Video',
                styles: { ...styles, alignment: 'center' },
            };
        case 'html':
            return { ...base, content: '<!-- custom HTML -->\n<p style="margin:0;">Custom HTML block</p>' };
        case 'product_card':
            return {
                ...base,
                title: 'Product name',
                description: 'Short product description',
                price: '$29.00',
                src: '',
                href: 'https://',
                buttonText: 'Buy now',
                styles: { ...styles, alignment: 'center' },
            };
        case 'product_grid':
            return {
                ...base,
                products: [
                    { title: 'Product 1', price: '$19', src: '', href: 'https://' },
                    { title: 'Product 2', price: '$29', src: '', href: 'https://' },
                ],
                columns: 2,
                styles: { ...styles },
            };
        case 'header':
            return {
                ...base,
                content: 'PostaFly',
                src: '',
                styles: { ...styles, fontSize: 22, fontWeight: '700', alignment: 'center', padding: '20px 16px' },
            };
        case 'footer':
            return {
                ...base,
                content: '© PostaFly. All rights reserved.\n{{company_address}}',
                styles: { ...styles, fontSize: 12, color: '#6b7280', alignment: 'center' },
            };
        case 'unsubscribe':
            return {
                ...base,
                content: 'Unsubscribe',
                href: '{{unsubscribe_url}}',
                styles: { ...styles, fontSize: 12, alignment: 'center', color: '#6b7280', textDecoration: 'underline' },
            };
        default:
            return { ...base, content: '' };
    }
}

export function createRow(blockOrBlocks) {
    const blocks = Array.isArray(blockOrBlocks) ? blockOrBlocks : [blockOrBlocks];
    return {
        id: uid('row'),
        backgroundColor: 'transparent',
        padding: '0',
        columns: [
            {
                id: uid('col'),
                width: 100,
                blocks,
            },
        ],
    };
}
