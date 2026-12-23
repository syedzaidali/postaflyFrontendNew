import { createBlock, createEmptyDesign, createRow, uid } from '../schema/defaults';
import { normalizeDesign } from '../schema/validateDesign';

const MAX_HISTORY = 50;

function clone(design) {
    return JSON.parse(JSON.stringify(design));
}

function withHistory(state, nextDesign, pushHistory = true) {
    if (!pushHistory) {
        return { ...state, design: nextDesign };
    }
    const past = [...state.past, clone(state.design)].slice(-MAX_HISTORY);
    return {
        ...state,
        design: nextDesign,
        past,
        future: [],
    };
}

function findBlockPath(design, blockId) {
    for (let ri = 0; ri < design.rows.length; ri++) {
        const row = design.rows[ri];
        for (let ci = 0; ci < row.columns.length; ci++) {
            const col = row.columns[ci];
            for (let bi = 0; bi < col.blocks.length; bi++) {
                if (col.blocks[bi].id === blockId) {
                    return { ri, ci, bi };
                }
            }
        }
    }
    return null;
}

export function createInitialEditorState(designJson = null) {
    const design = normalizeDesign(designJson);
    return {
        design,
        selectedBlockId: null,
        selectedRowId: null,
        viewport: 'desktop', // desktop | mobile
        past: [],
        future: [],
        clipboard: null,
    };
}

export function editorReducer(state, action) {
    switch (action.type) {
        case 'LOAD_DESIGN': {
            return createInitialEditorState(action.design);
        }
        case 'SET_VIEWPORT':
            return { ...state, viewport: action.viewport };
        case 'SELECT_BLOCK':
            return {
                ...state,
                selectedBlockId: action.blockId,
                selectedRowId: action.rowId ?? state.selectedRowId,
            };
        case 'SELECT_ROW':
            return { ...state, selectedRowId: action.rowId, selectedBlockId: null };
        case 'UPDATE_SETTINGS': {
            const next = clone(state.design);
            next.settings = { ...next.settings, ...action.patch };
            return withHistory(state, next);
        }
        case 'ADD_BLOCK': {
            const next = clone(state.design);
            const block = action.block || createBlock(action.blockType);
            if (typeof action.rowIndex === 'number' && next.rows[action.rowIndex]) {
                const colIndex = action.colIndex ?? 0;
                const col = next.rows[action.rowIndex].columns[colIndex];
                const at = typeof action.at === 'number' ? action.at : col.blocks.length;
                col.blocks.splice(at, 0, block);
            } else {
                next.rows.push(createRow(block));
            }
            return {
                ...withHistory(state, next),
                selectedBlockId: block.id,
            };
        }
        case 'MOVE_BLOCK': {
            const next = clone(state.design);
            const from = findBlockPath(next, action.blockId);
            if (!from) return state;
            const [block] = next.rows[from.ri].columns[from.ci].blocks.splice(from.bi, 1);
            // clean empty rows
            if (next.rows[from.ri].columns.every((c) => c.blocks.length === 0)) {
                next.rows.splice(from.ri, 1);
            }
            let targetRi = action.toRowIndex;
            let targetCi = action.toColIndex ?? 0;
            if (targetRi == null || !next.rows[targetRi]) {
                next.rows.push(createRow([]));
                targetRi = next.rows.length - 1;
                targetCi = 0;
            }
            const targetCol = next.rows[targetRi].columns[targetCi];
            const at = typeof action.at === 'number' ? action.at : targetCol.blocks.length;
            targetCol.blocks.splice(at, 0, block);
            return {
                ...withHistory(state, next),
                selectedBlockId: block.id,
            };
        }
        case 'UPDATE_BLOCK': {
            const next = clone(state.design);
            const path = findBlockPath(next, action.blockId);
            if (!path) return state;
            const block = next.rows[path.ri].columns[path.ci].blocks[path.bi];
            next.rows[path.ri].columns[path.ci].blocks[path.bi] = {
                ...block,
                ...action.patch,
                styles: { ...(block.styles || {}), ...(action.patch.styles || {}) },
            };
            return withHistory(state, next);
        }
        case 'DUPLICATE_BLOCK': {
            const next = clone(state.design);
            const path = findBlockPath(next, action.blockId);
            if (!path) return state;
            const original = next.rows[path.ri].columns[path.ci].blocks[path.bi];
            const copy = { ...clone(original), id: uid('blk') };
            next.rows[path.ri].columns[path.ci].blocks.splice(path.bi + 1, 0, copy);
            return {
                ...withHistory(state, next),
                selectedBlockId: copy.id,
            };
        }
        case 'DELETE_BLOCK': {
            const next = clone(state.design);
            const path = findBlockPath(next, action.blockId);
            if (!path) return state;
            next.rows[path.ri].columns[path.ci].blocks.splice(path.bi, 1);
            if (next.rows[path.ri].columns.every((c) => c.blocks.length === 0)) {
                next.rows.splice(path.ri, 1);
            }
            return {
                ...withHistory(state, next),
                selectedBlockId: state.selectedBlockId === action.blockId ? null : state.selectedBlockId,
            };
        }
        case 'UPDATE_ROW': {
            const next = clone(state.design);
            const row = next.rows.find((r) => r.id === action.rowId);
            if (!row) return state;
            Object.assign(row, action.patch);
            return withHistory(state, next);
        }
        case 'COPY_BLOCK': {
            const path = findBlockPath(state.design, action.blockId);
            if (!path) return state;
            const block = state.design.rows[path.ri].columns[path.ci].blocks[path.bi];
            return { ...state, clipboard: clone(block) };
        }
        case 'PASTE_BLOCK': {
            if (!state.clipboard) return state;
            const next = clone(state.design);
            const pasted = { ...clone(state.clipboard), id: uid('blk') };
            if (state.selectedBlockId) {
                const path = findBlockPath(next, state.selectedBlockId);
                if (path) {
                    next.rows[path.ri].columns[path.ci].blocks.splice(path.bi + 1, 0, pasted);
                    return { ...withHistory(state, next), selectedBlockId: pasted.id };
                }
            }
            next.rows.push(createRow(pasted));
            return { ...withHistory(state, next), selectedBlockId: pasted.id };
        }
        case 'UNDO': {
            if (!state.past.length) return state;
            const previous = state.past[state.past.length - 1];
            const past = state.past.slice(0, -1);
            return {
                ...state,
                design: previous,
                past,
                future: [clone(state.design), ...state.future].slice(0, MAX_HISTORY),
            };
        }
        case 'REDO': {
            if (!state.future.length) return state;
            const [nextDesign, ...future] = state.future;
            return {
                ...state,
                design: nextDesign,
                past: [...state.past, clone(state.design)].slice(-MAX_HISTORY),
                future,
            };
        }
        default:
            return state;
    }
}
