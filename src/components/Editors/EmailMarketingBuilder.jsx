import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import EmailBuilderShell from '../../emailBuilder/components/EmailBuilderShell';

/**
 * First-party PostaFly marketing email builder (no Unlayer).
 * Imperative API kept compatible with MarketingTemplateBuilder.jsx.
 */
const EmailMarketingBuilder = forwardRef(function EmailMarketingBuilder(
    {
        designJson = null,
        legacyHtml = '',
        minHeight = '70vh',
        onReady,
    },
    ref
) {
    const apiRef = useRef(null);

    useImperativeHandle(ref, () => ({
        isReady: () => Boolean(apiRef.current?.isReady?.()),
        isLegacy: () => Boolean(apiRef.current?.isLegacy?.()),
        loadDesign: () => {},
        exportHtml: async () => {
            if (!apiRef.current) {
                throw new Error('Email builder is not ready yet.');
            }
            return apiRef.current.exportHtml();
        },
        saveDesign: async () => apiRef.current?.getDesign?.() ?? null,
        getDesign: () => apiRef.current?.getDesign?.() ?? null,
    }));

    return (
        <div style={{ minHeight }}>
            <EmailBuilderShell
                designJson={designJson}
                legacyHtml={legacyHtml}
                onReady={(api) => {
                    apiRef.current = api;
                    onReady?.(api);
                }}
            />
        </div>
    );
});

export default EmailMarketingBuilder;
