
import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { SelectionRect } from './types';
import { extractTextFromImage } from './services/geminiService';
import ImageSelector from './components/ImageSelector';
import { PasteIcon, ScissorsIcon, CopyIcon, ResetIcon } from './components/icons';

const App: React.FC = () => {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePaste = useCallback((event: ClipboardEvent) => {
    const items = event.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            setImageDataUrl(e.target?.result as string);
            setImageMimeType(file.type);
            setSelection(null);
            setExtractedText('');
            setError(null);
          };
          reader.readAsDataURL(file);
        }
        break;
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [handlePaste]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImageDataUrl(e.target?.result as string);
        setImageMimeType(file.type);
        setSelection(null);
        setExtractedText('');
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleExtractText = useCallback(async () => {
    if (!imageDataUrl || !imageRef.current || !imageMimeType) {
      setError('Please provide an image first.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setExtractedText('');

    try {
      let base64Image: string;
      let finalMimeType = imageMimeType;

      if (selection && selection.width > 1 && selection.height > 1) {
        const image = imageRef.current;
        const canvas = document.createElement('canvas');
        const scaleX = image.naturalWidth / image.clientWidth;
        const scaleY = image.naturalHeight / image.clientHeight;

        canvas.width = Math.floor(selection.width * scaleX);
        canvas.height = Math.floor(selection.height * scaleY);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Could not get canvas context');
        }

        ctx.drawImage(
          image,
          selection.x * scaleX,
          selection.y * scaleY,
          selection.width * scaleX,
          selection.height * scaleY,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const croppedDataUrl = canvas.toDataURL(imageMimeType);
        base64Image = croppedDataUrl.split(',')[1];
      } else {
        base64Image = imageDataUrl.split(',')[1];
      }

      const text = await extractTextFromImage(base64Image, finalMimeType);
      setExtractedText(text.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred during text extraction.');
    } finally {
      setIsLoading(false);
    }
  }, [imageDataUrl, imageMimeType, selection]);

  const handleCopyToClipboard = () => {
    if (extractedText) {
      navigator.clipboard.writeText(extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReset = () => {
    setImageDataUrl(null);
    setImageMimeType(null);
    setSelection(null);
    setExtractedText('');
    setIsLoading(false);
    setError(null);
    setCopied(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  return (
    <div className="min-h-screen bg-[#F0F7F6] flex flex-col items-center p-4 sm:p-8 font-sans text-slate-800">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-6">
          <h1 className="text-4xl font-bold text-[#2A5266]">OCR Extractor</h1>
          <p className="text-lg text-[#4A7C85] mt-2">
            Paste, upload, or select a region of an image to extract text using Gemini.
          </p>
        </header>

        <main className="bg-white rounded-lg shadow-xl p-6 border border-teal-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border-2 border-dashed border-teal-300 rounded-lg p-4 flex justify-center items-center min-h-[300px] bg-teal-50">
              {imageDataUrl ? (
                <ImageSelector
                  imageUrl={imageDataUrl}
                  onSelectionChange={setSelection}
                  imageRef={imageRef}
                />
              ) : (
                <div className="text-center text-teal-700">
                  <PasteIcon className="w-16 h-16 mx-auto text-teal-400" />
                  <p className="mt-2 font-semibold">Paste an image here</p>
                  <p className="text-sm">or</p>
                  <button
                    onClick={triggerFileInput}
                    className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Upload File
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*"
                  />
                </div>
              )}
            </div>
            
            <div className="flex flex-col">
              <div className="flex flex-col space-y-3 mb-4">
                  <button
                    onClick={handleReset}
                    disabled={!imageDataUrl}
                    className="w-full inline-flex items-center justify-center px-4 py-2 border border-teal-600 text-sm font-medium rounded-md shadow-sm text-teal-700 bg-white hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-300 disabled:cursor-not-allowed"
                  >
                    <ResetIcon className="w-5 h-5 mr-2" />
                    Clear Image
                  </button>
                  <button
                    onClick={handleExtractText}
                    disabled={isLoading || !imageDataUrl}
                    className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    <ScissorsIcon className="w-5 h-5 mr-2" />
                    {isLoading ? 'Extracting...' : (selection ? 'Extract from Selection' : 'Extract All Text')}
                  </button>
              </div>

              {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
              
              <div className="relative flex-grow">
                <textarea
                  readOnly
                  value={extractedText}
                  placeholder={isLoading ? "Analyzing image..." : "Extracted text will appear here..."}
                  className="w-full h-full min-h-[240px] p-3 text-sm border border-teal-300 rounded-md shadow-sm resize-none focus:ring-teal-500 focus:border-teal-500 bg-gray-50"
                />
                {extractedText && (
                  <button
                    onClick={handleCopyToClipboard}
                    className="absolute top-2 right-2 p-2 rounded-md bg-teal-100 hover:bg-teal-200"
                    title="Copy to clipboard"
                  >
                    {copied ? <span className="text-sm text-teal-700">Copied!</span> : <CopyIcon className="w-5 h-5 text-teal-600" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
