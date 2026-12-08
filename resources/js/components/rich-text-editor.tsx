import React, { useRef, useEffect } from 'react';
import { Bold, Italic, Underline, Strikethrough, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, RotateCcw, RotateCw, Palette } from 'lucide-react';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
}

export default function RichTextEditor({ value, onChange }: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const colorInputRef = useRef<HTMLInputElement>(null);

    // Initialize and sync content
    useEffect(() => {
        if (editorRef.current && document.activeElement !== editorRef.current && editorRef.current.innerHTML !== value) {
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
        <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden flex flex-col">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-900 border-b border-slate-800 shrink-0">
                <button
                    type="button"
                    onClick={() => execCommand('bold')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Bold"
                >
                    <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('italic')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Italic"
                >
                    <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('underline')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Underline"
                >
                    <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('strikeThrough')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Strikethrough"
                >
                    <Strikethrough className="h-3.5 w-3.5" />
                </button>

                <div className="w-[1px] h-4 bg-slate-800 mx-1"></div>

                <div className="relative flex items-center">
                    <button
                        type="button"
                        onClick={() => colorInputRef.current?.click()}
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title="Font Color"
                    >
                        <Palette className="h-3.5 w-3.5" />
                    </button>
                    <input
                        type="color"
                        ref={colorInputRef}
                        onChange={(e) => execCommand('foreColor', e.target.value)}
                        className="sr-only absolute pointer-events-none"
                    />
                </div>

                <div className="w-[1px] h-4 bg-slate-800 mx-1"></div>

                <button
                    type="button"
                    onClick={() => execCommand('formatBlock', '<h1>')}
                    className="p-1 px-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors font-extrabold text-[10px]"
                    title="H1"
                >
                    H1
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('formatBlock', '<h2>')}
                    className="p-1 px-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors font-bold text-[10px]"
                    title="H2"
                >
                    H2
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('formatBlock', '<p>')}
                    className="p-1 px-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-[10px]"
                    title="Paragraph"
                >
                    P
                </button>

                <div className="w-[1px] h-4 bg-slate-800 mx-1"></div>

                <button
                    type="button"
                    onClick={() => execCommand('insertUnorderedList')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Bullet List"
                >
                    <List className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('insertOrderedList')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Numbered List"
                >
                    <ListOrdered className="h-3.5 w-3.5" />
                </button>

                <div className="w-[1px] h-4 bg-slate-800 mx-1"></div>

                <button
                    type="button"
                    onClick={() => execCommand('justifyLeft')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Align Left"
                >
                    <AlignLeft className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('justifyCenter')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Align Center"
                >
                    <AlignCenter className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('justifyRight')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Align Right"
                >
                    <AlignRight className="h-3.5 w-3.5" />
                </button>

                <div className="w-[1px] h-4 bg-slate-800 mx-1"></div>

                <button
                    type="button"
                    onClick={() => execCommand('undo')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Undo"
                >
                    <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={() => execCommand('redo')}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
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
                className="p-4 min-h-[140px] max-h-[300px] overflow-y-auto text-xs text-slate-200 focus:outline-none prose prose-invert max-w-none"
                style={{ minHeight: '140px' }}
            />
        </div>
    );
}
