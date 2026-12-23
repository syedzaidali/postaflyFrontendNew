import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import '../emailBuilder.css';
import { createBlock } from '../schema/defaults';
import { isUnlayerDesign, normalizeDesign } from '../schema/validateDesign';
import { createInitialEditorState, editorReducer } from '../state/editorReducer';
import { compileEmailHtml } from '../compiler/compileEmailHtml';
import BlockPalette from './BlockPalette';
import CanvasBlock from './CanvasBlock';
import PropertiesPanel from './PropertiesPanel';

export default function EmailBuilderShell({
    designJson = null,
    legacyHtml = '',
    onReady,
}) {
    const [state, dispatch] = useReducer(
        editorReducer,
        designJson,
        (d) => createInitialEditorState(d)
    );
    const [dropTarget, setDropTarget] = useState(null); // { rowIndex, colIndex, at }

    const legacy = isUnlayerDesign(designJson) || state.design?._legacy === 'unlayer';

    useEffect(() => {
        dispatch({ type: 'LOAD_DESIGN', design: designJson });
    }, [designJson]);

    useEffect(() => {
        onReady?.({
            getDesign: () => {
                const design = normalizeDesign(state.design);
                delete design._legacy;
                delete design._raw;
                return design;
            },
            exportHtml: () => {
                if (legacy) {
                    return { design: designJson, html: legacyHtml || '' };
                }
                const design = normalizeDesign(state.design);
                delete design._legacy;
                delete design._raw;
                return { design, html: compileEmailHtml(design) };
            },
            isReady: () => true,
            isLegacy: () => legacy,
        });
    }, [state.design, onReady, legacy, designJson, legacyHtml]);

    useEffect(() => {
        const onKey = (e) => {
            const meta = e.metaKey || e.ctrlKey;
            if (meta && e.key.toLowerCase() === 'z' && !e.shiftKey) {
                e.preventDefault();
                dispatch({ type: 'UNDO' });
            }
            if ((meta && e.key.toLowerCase() === 'y') || (meta && e.shiftKey && e.key.toLowerCase() === 'z')) {
                e.preventDefault();
                dispatch({ type: 'REDO' });
            }
            if (meta && e.key.toLowerCase() === 'c' && state.selectedBlockId) {
                dispatch({ type: 'COPY_BLOCK', blockId: state.selectedBlockId });
            }
            if (meta && e.key.toLowerCase() === 'v') {
                dispatch({ type: 'PASTE_BLOCK' });
            }
            if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedBlockId && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                dispatch({ type: 'DELETE_BLOCK', blockId: state.selectedBlockId });
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [state.selectedBlockId]);

    const selectedBlock = useMemo(() => {
        if (!state.selectedBlockId) return null;
        for (const row of state.design.rows) {
            for (const col of row.columns) {
                const found = col.blocks.find((b) => b.id === state.selectedBlockId);
                if (found) return found;
            }
        }
        return null;
    }, [state.design, state.selectedBlockId]);

    const selectedRow = useMemo(
        () => state.design.rows.find((r) => r.id === state.selectedRowId) || null,
        [state.design, state.selectedRowId]
    );

    const addBlock = useCallback((type) => {
        dispatch({ type: 'ADD_BLOCK', blockType: type });
    }, []);

    const onCanvasDrop = (e, rowIndex = null, colIndex = 0, at = null) => {
        e.preventDefault();
        e.stopPropagation();
        const blockType = e.dataTransfer.getData('application/x-pf-block-type');
        const moveId = e.dataTransfer.getData('application/x-pf-block-id');
        setDropTarget(null);

        if (moveId) {
            dispatch({
                type: 'MOVE_BLOCK',
                blockId: moveId,
                toRowIndex: rowIndex,
                toColIndex: colIndex,
                at,
            });
            return;
        }
        if (blockType) {
            dispatch({
                type: 'ADD_BLOCK',
                block: createBlock(blockType),
                rowIndex,
                colIndex,
                at,
            });
        }
    };

    if (legacy) {
        return (
            <div className="pf-eb-legacy">
                <strong>Legacy Unlayer design detected.</strong>
                <p className="mb-2 mt-2">
                    This template was saved with Unlayer. The original HTML is preserved for campaigns.
                    Start a new PostaFly design below, or keep using the stored HTML until you rebuild.
                </p>
                <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => dispatch({ type: 'LOAD_DESIGN', design: null })}
                >
                    Start fresh PostaFly design
                </button>
                {legacyHtml ? (
                    <iframe
                        title="Legacy HTML"
                        srcDoc={legacyHtml}
                        style={{ width: '100%', minHeight: 360, border: '1px solid #fed7aa', marginTop: 12, background: '#fff' }}
                    />
                ) : null}
            </div>
        );
    }

    const width = state.viewport === 'mobile' ? 375 : state.design.settings.width || 600;

    return (
        <div>
            <div className="pf-eb-toolbar">
                <div className="d-flex gap-2">
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => dispatch({ type: 'UNDO' })} disabled={!state.past.length}>
                        Undo
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => dispatch({ type: 'REDO' })} disabled={!state.future.length}>
                        Redo
                    </button>
                </div>
                <div className="btn-group btn-group-sm">
                    <button
                        type="button"
                        className={`btn btn-outline-primary ${state.viewport === 'desktop' ? 'active' : ''}`}
                        onClick={() => dispatch({ type: 'SET_VIEWPORT', viewport: 'desktop' })}
                    >
                        Desktop
                    </button>
                    <button
                        type="button"
                        className={`btn btn-outline-primary ${state.viewport === 'mobile' ? 'active' : ''}`}
                        onClick={() => dispatch({ type: 'SET_VIEWPORT', viewport: 'mobile' })}
                    >
                        Mobile
                    </button>
                </div>
            </div>

            <div className="pf-eb">
                <BlockPalette onAddBlock={addBlock} />

                <div
                    className="pf-eb-canvas-wrap"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => onCanvasDrop(e, null, 0, null)}
                    onClick={() => dispatch({ type: 'SELECT_BLOCK', blockId: null })}
                >
                    <div
                        className={`pf-eb-canvas ${state.viewport === 'mobile' ? 'is-mobile' : ''}`}
                        style={{ width, background: state.design.settings.contentBackgroundColor || '#fff' }}
                    >
                        {!state.design.rows.length && (
                            <div className="pf-eb-empty">
                                Drag blocks here to start your email.
                            </div>
                        )}
                        {state.design.rows.map((row, rowIndex) => (
                            <div
                                key={row.id}
                                className={`pf-eb-row ${state.selectedRowId === row.id ? 'is-selected' : ''}`}
                                style={{ background: row.backgroundColor || 'transparent', padding: row.padding || 0 }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    dispatch({ type: 'SELECT_ROW', rowId: row.id });
                                }}
                            >
                                {(row.columns || []).map((col, colIndex) => (
                                    <div key={col.id || colIndex}>
                                        {(col.blocks || []).map((block, bi) => (
                                            <CanvasBlock
                                                key={block.id}
                                                block={block}
                                                selected={state.selectedBlockId === block.id}
                                                dropBefore={
                                                    dropTarget?.rowIndex === rowIndex &&
                                                    dropTarget?.colIndex === colIndex &&
                                                    dropTarget?.at === bi
                                                }
                                                onSelect={() =>
                                                    dispatch({
                                                        type: 'SELECT_BLOCK',
                                                        blockId: block.id,
                                                        rowId: row.id,
                                                    })
                                                }
                                                onDelete={() => dispatch({ type: 'DELETE_BLOCK', blockId: block.id })}
                                                onDuplicate={() => dispatch({ type: 'DUPLICATE_BLOCK', blockId: block.id })}
                                                onDragStart={(e) => {
                                                    e.dataTransfer.setData('application/x-pf-block-id', block.id);
                                                    e.dataTransfer.effectAllowed = 'move';
                                                }}
                                                onDragOver={(e) => {
                                                    e.preventDefault();
                                                    setDropTarget({ rowIndex, colIndex, at: bi });
                                                }}
                                                onDrop={(e) => onCanvasDrop(e, rowIndex, colIndex, bi)}
                                            />
                                        ))}
                                        <div
                                            style={{ height: 18 }}
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                setDropTarget({ rowIndex, colIndex, at: col.blocks.length });
                                            }}
                                            onDrop={(e) => onCanvasDrop(e, rowIndex, colIndex, col.blocks.length)}
                                        >
                                            {dropTarget?.rowIndex === rowIndex &&
                                                dropTarget?.colIndex === colIndex &&
                                                dropTarget?.at === col.blocks.length && (
                                                    <div className="pf-eb-drop-line" />
                                                )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>

                <PropertiesPanel
                    design={state.design}
                    selectedBlock={selectedBlock}
                    selectedRow={selectedRow}
                    onUpdateBlock={(blockId, patch) => dispatch({ type: 'UPDATE_BLOCK', blockId, patch })}
                    onUpdateSettings={(patch) => dispatch({ type: 'UPDATE_SETTINGS', patch })}
                    onUpdateRow={(rowId, patch) => dispatch({ type: 'UPDATE_ROW', rowId, patch })}
                />
            </div>
        </div>
    );
}
