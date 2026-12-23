import { BLOCK_TYPES, DESIGN_VERSION, createEmptyDesign } from './defaults';

/**
 * Detect Unlayer legacy payloads (body.rows / counters) vs PostaFly schema.
 */
export function isUnlayerDesign(design) {
    if (!design || typeof design !== 'object') return false;
    if (design.editor === 'postafly') return false;
    if (design.body && Array.isArray(design.body.rows)) return true;
    if (Array.isArray(design.counters) || design.schemaVersion) return true;
    return false;
}

export function isPostaflyDesign(design) {
    return Boolean(design && design.editor === 'postafly' && Array.isArray(design.rows));
}

/**
 * Normalize unknown / partial designs into a valid PostaFly design.
 * Unlayer designs are NOT auto-converted — caller should keep HTML message.
 */
export function normalizeDesign(input) {
    if (!input || typeof input !== 'object') {
        return createEmptyDesign();
    }

    if (isUnlayerDesign(input)) {
        return {
            ...createEmptyDesign(),
            _legacy: 'unlayer',
            _raw: input,
        };
    }

    const base = createEmptyDesign({
        settings: input.settings || {},
        rows: Array.isArray(input.rows) ? input.rows : [],
    });

    base.version = Number(input.version) || DESIGN_VERSION;
    base.editor = 'postafly';
    return base;
}

export function validateDesign(design) {
    const errors = [];
    if (!design || typeof design !== 'object') {
        return { valid: false, errors: ['Design must be an object'] };
    }
    if (!Array.isArray(design.rows)) {
        errors.push('rows must be an array');
    } else {
        design.rows.forEach((row, ri) => {
            if (!row?.id) errors.push(`rows[${ri}] missing id`);
            if (!Array.isArray(row?.columns)) errors.push(`rows[${ri}] missing columns`);
            (row?.columns || []).forEach((col, ci) => {
                (col?.blocks || []).forEach((block, bi) => {
                    if (!block?.type) errors.push(`rows[${ri}].columns[${ci}].blocks[${bi}] missing type`);
                    else if (!BLOCK_TYPES.includes(block.type)) {
                        errors.push(`Unknown block type: ${block.type}`);
                    }
                });
            });
        });
    }
    return { valid: errors.length === 0, errors };
}
