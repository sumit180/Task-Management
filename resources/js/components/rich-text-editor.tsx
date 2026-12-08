import {
    Bold,
    Italic,
    Underline,
    Strikethrough,
    List,
    ListOrdered,
    AlignLeft,
    AlignCenter,
    AlignRight,
    RotateCcw,
    RotateCw,
    Palette,
} from 'lucide-react';
import React, { useRef, useEffect } from 'react';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
}

export default function RichTextEditor({
    value,
    onChange,
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const colorInputRef = useRef<HTMLInputElement>(null);

    // Initialize and sync content
    useEffect(() => {
        if (
            editorRef.current &&
            document.activeElement !== editorRef.current &&
            editorRef.current.innerHTML !== value
        ) {
            editorRef.current.innerHTML = value || '';
        }
    }, [value]);

    const execCommand = (command: string, arg: string = '') => {
        document.execCommand(command, false, arg);

        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    const handleInput = () => {
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    return (
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
            {/* Toolbar */}
            <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-slate-800 bg-slate-900 p-1.5">
                <button
                    type="button"
                    onClick={() => execCommand('bold')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Bold"
                >
                    <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('italic')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Italic"
                >
                    <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('underline')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Underline"
                >
                    <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('strikeThrough')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Strikethrough"
                >
                    <Strikethrough className="h-3.5 w-3.5" />
                </button>

                <div className="mx-1 h-4 w-[1px] bg-slate-800"></div>

                <div className="relative flex items-center">
                    <button
                        type="button"
                        onClick={() => colorInputRef.current?.click()}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                        title="Font Color"
                    >
                        <Palette className="h-3.5 w-3.5" />
                    </button>
                    <input
                        type="color"
                        ref={colorInputRef}
                        onChange={(e) =>
                            execCommand('foreColor', e.target.value)
                        }
                        className="pointer-events-none sr-only absolute"
                    />
                </div>

                <div className="mx-1 h-4 w-[1px] bg-slate-800"></div>

                <button
                    type="button"
                    onClick={() => execCommand('formatBlock', '<h1>')}
                    className="rounded p-1 px-1.5 text-[10px] font-extrabold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="H1"
                >
                    H1
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('formatBlock', '<h2>')}
                    className="rounded p-1 px-1.5 text-[10px] font-bold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="H2"
                >
                    H2
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('formatBlock', '<p>')}
                    className="rounded p-1 px-1.5 text-[10px] text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Paragraph"
                >
                    P
                </button>

                <div className="mx-1 h-4 w-[1px] bg-slate-800"></div>

                <button
                    type="button"
                    onClick={() => execCommand('insertUnorderedList')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Bullet List"
                >
                    <List className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('insertOrderedList')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Numbered List"
                >
                    <ListOrdered className="h-3.5 w-3.5" />
                </button>

                <div className="mx-1 h-4 w-[1px] bg-slate-800"></div>

                <button
                    type="button"
                    onClick={() => execCommand('justifyLeft')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Align Left"
                >
                    <AlignLeft className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('justifyCenter')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Align Center"
                >
                    <AlignCenter className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('justifyRight')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Align Right"
                >
                    <AlignRight className="h-3.5 w-3.5" />
                </button>

                <div className="mx-1 h-4 w-[1px] bg-slate-800"></div>

                <button
                    type="button"
                    onClick={() => execCommand('undo')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Undo"
                >
                    <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('redo')}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    title="Redo"
                >
                    <RotateCw className="h-3.5 w-3.5" />
                </button>
            </div>

            {/* Editable Area */}
            <div
                ref={editorRef}
                contentEditable
                onInput={handleInput}
                className="prose prose-invert max-h-[300px] min-h-[140px] max-w-none overflow-y-auto p-4 text-xs text-slate-200 focus:outline-none"
                style={{ minHeight: '140px' }}
            />
        </div>
    );
}
