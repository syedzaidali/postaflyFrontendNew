import React from 'react';
import { BLOCK_META, BLOCK_TYPES } from '../schema/defaults';

const CATEGORIES = ['Content', 'Media', 'Layout', 'Commerce', 'Structure', 'Advanced'];

export default function BlockPalette({ onAddBlock }) {
    return (
        <aside className="pf-eb-sidebar">
            <h6>Blocks</h6>
            <p className="px-3 small text-muted mb-2">Drag onto canvas or click to append.</p>
            {CATEGORIES.map((cat) => {
                const types = BLOCK_TYPES.filter((t) => BLOCK_META[t].category === cat);
                if (!types.length) return null;
                return (
                    <div key={cat}>
                        <h6>{cat}</h6>
                        {types.map((type) => (
                            <button
                                key={type}
                                type="button"
                                className="pf-eb-block-btn"
                                draggable
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('application/x-pf-block-type', type);
                                    e.dataTransfer.effectAllowed = 'copy';
                                }}
                                onClick={() => onAddBlock(type)}
                            >
                                {BLOCK_META[type].label}
                            </button>
                        ))}
                    </div>
                );
            })}
        </aside>
    );
}
