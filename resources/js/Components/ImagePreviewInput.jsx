import { useEffect, useState } from 'react';

export default function ImagePreviewInput({
    file = null,
    currentUrl = '',
    onChange,
    accept = 'image/*',
    rounded = 'rounded-xl',
    sizeClass = 'w-12 h-12',
    alt = 'Preview',
    placeholder = 'No img',
    className = '',
}) {
    const [objectUrl, setObjectUrl] = useState(null);

    useEffect(() => {
        if (!file) {
            setObjectUrl(null);
            return undefined;
        }
        const url = URL.createObjectURL(file);
        setObjectUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const previewSrc = objectUrl || currentUrl || '';

    return (
        <div className={`flex items-center gap-3 ${className}`}>
            {previewSrc ? (
                <img
                    src={previewSrc}
                    alt={alt}
                    className={`${sizeClass} ${rounded} object-cover border border-slate-300 bg-white shrink-0`}
                />
            ) : (
                <div
                    className={`${sizeClass} ${rounded} border border-dashed border-slate-300 bg-white flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0 text-center px-1`}
                >
                    {placeholder}
                </div>
            )}
            <input
                type="file"
                accept={accept}
                onChange={(e) => onChange(e.target.files?.[0] || null)}
                className="text-xs text-slate-600 w-full min-w-0"
            />
        </div>
    );
}
