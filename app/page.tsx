'use client';

import { FormEvent, useState } from 'react';

type StatusMessage = {
  id: string;
  text: string;
};

const supportedLanguages = [
  'English',
  'Spanish',
  'French',
  'German',
  'Italian',
  'Portuguese',
  'Japanese',
  'Korean',
  'Mandarin Chinese',
  'Hindi',
  'Arabic'
];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string>('Spanish');
  const [status, setStatus] = useState<StatusMessage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const pushStatus = (message: string) => {
    setStatus((prev) => [...prev, { id: crypto.randomUUID(), text: message }]);
  };

  const pushStatusBatch = (messages: string[]) => {
    if (!messages.length) {
      return;
    }
    setStatus((prev) => [
      ...prev,
      ...messages.map((message) => ({ id: crypto.randomUUID(), text: message }))
    ]);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setDownloadUrl(null);
    setStatus([]);

    if (!file) {
      setError('Please provide a source video file.');
      return;
    }

    setIsProcessing(true);
    pushStatus('Uploading source video...');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('targetLanguage', targetLanguage);

      const response = await fetch('/api/dub', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Failed to create dubbed video.');
      }

      const serverLog = response.headers.get('X-Dubbing-Log');
      if (serverLog) {
        const decoded = decodeURIComponent(serverLog)
          .split('|')
          .map((entry) => entry.trim())
          .filter(Boolean);
        pushStatusBatch(decoded);
      }

      pushStatus('Finalizing dubbed video...');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      pushStatus('Dubbed video ready.');
    } catch (submitError) {
      console.error(submitError);
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unexpected error while dubbing video.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '3rem 1.5rem'
      }}
    >
      <div
        style={{
          maxWidth: 960,
          width: '100%',
          background: 'rgba(15, 23, 42, 0.8)',
          borderRadius: 24,
          border: '1px solid rgba(148, 163, 184, 0.35)',
          boxShadow: '0 32px 80px rgba(15, 23, 42, 0.65)',
          padding: '3rem'
        }}
      >
        <header style={{ marginBottom: '2.5rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0.35rem 0.75rem',
              borderRadius: 999,
              fontSize: '0.875rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              background: 'rgba(30, 64, 175, 0.35)'
            }}
          >
            Studio45
          </span>
          <h1
            style={{
              fontSize: '2.75rem',
              fontWeight: 700,
              margin: '1.5rem 0 1rem',
              lineHeight: 1.1
            }}
          >
            45-Minute AI Video Dubbing
          </h1>
          <p
            style={{
              maxWidth: 520,
              fontSize: '1.1rem',
              color: 'rgba(226, 232, 240, 0.75)',
              lineHeight: 1.7
            }}
          >
            Upload any long-form video and generate a fully dubbed version in
            your target language. We automatically transcribe, translate, and
            synthesize a studio-grade voice track that matches the pacing of the
            original.
          </p>
        </header>

        <form onSubmit={onSubmit} style={{ display: 'grid', gap: '1.75rem' }}>
          <div>
            <label
              htmlFor="video"
              style={{
                display: 'block',
                fontSize: '0.95rem',
                fontWeight: 600,
                marginBottom: '0.75rem'
              }}
            >
              Source video (mp4, mkv, mov) – up to 45 minutes
            </label>
            <div
              style={{
                position: 'relative',
                border: '1px dashed rgba(148, 163, 184, 0.35)',
                borderRadius: 16,
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                background: 'rgba(30, 41, 59, 0.35)'
              }}
            >
              <input
                id="video"
                name="video"
                type="file"
                accept="video/mp4,video/mkv,video/quicktime"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: 0,
                  cursor: 'pointer'
                }}
              />
              <div style={{ pointerEvents: 'none' }}>
                <strong style={{ fontSize: '1.1rem' }}>
                  {file ? file.name : 'Drag & drop or browse'}
                </strong>
                <p style={{ marginTop: '0.75rem', color: 'rgba(148, 163, 184, 0.7)' }}>
                  We recommend high-bitrate exports for optimal lip sync
                  alignment.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="targetLanguage"
              style={{
                display: 'block',
                fontSize: '0.95rem',
                fontWeight: 600,
                marginBottom: '0.75rem'
              }}
            >
              Target language
            </label>
            <select
              id="targetLanguage"
              name="targetLanguage"
              value={targetLanguage}
              onChange={(event) => setTargetLanguage(event.target.value)}
              style={{
                width: '100%',
                padding: '0.85rem 1rem',
                borderRadius: 12,
                border: '1px solid rgba(148, 163, 184, 0.35)',
                background: 'rgba(15, 23, 42, 0.6)',
                color: 'inherit',
                fontSize: '1rem'
              }}
            >
              {supportedLanguages.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              borderRadius: 16,
              background: 'rgba(15, 23, 42, 0.6)',
              border: '1px solid rgba(96, 165, 250, 0.35)',
              padding: '1.5rem'
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: '1.15rem',
                fontWeight: 600,
                marginBottom: '0.75rem'
              }}
            >
              Intelligent pacing engine
            </h2>
            <p style={{ margin: 0, lineHeight: 1.6, color: 'rgba(148, 163, 184, 0.75)' }}>
              Each translation is segmented, translated, and synthesized with
              micro-timing adjustments so the dubbed voice stays aligned with
              on-screen movement throughout the full 45-minute runtime.
            </p>
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.95rem 1.75rem',
              borderRadius: 999,
              border: 'none',
              fontWeight: 600,
              fontSize: '1rem',
              cursor: isProcessing ? 'wait' : 'pointer',
              background: isProcessing
                ? 'rgba(96, 165, 250, 0.45)'
                : 'linear-gradient(120deg, #3b82f6, #8b5cf6)',
              color: '#fff',
              transition: 'transform 120ms ease'
            }}
          >
            {isProcessing ? 'Processing…' : 'Generate dubbed video'}
          </button>
        </form>

        {status.length > 0 && (
          <section style={{ marginTop: '2.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.75rem' }}>
              Live workflow status
            </h3>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.75rem' }}>
              {status.map((message) => (
                <li
                  key={message.id}
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 12,
                    background: 'rgba(30, 41, 59, 0.65)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    fontSize: '0.95rem'
                  }}
                >
                  {message.text}
                </li>
              ))}
            </ul>
          </section>
        )}

        {error && (
          <p
            style={{
              marginTop: '1.5rem',
              padding: '0.85rem 1rem',
              borderRadius: 12,
              background: 'rgba(248, 113, 113, 0.15)',
              border: '1px solid rgba(248, 113, 113, 0.35)',
              color: '#fecaca'
            }}
          >
            {error}
          </p>
        )}

        {downloadUrl && (
          <div
            style={{
              marginTop: '2rem',
              padding: '1.5rem',
              borderRadius: 16,
              background: 'rgba(22, 101, 52, 0.25)',
              border: '1px solid rgba(74, 222, 128, 0.35)'
            }}
          >
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', fontWeight: 600 }}>
              Dub complete
            </h3>
            <a
              href={downloadUrl}
              download="dubbed-video.mp4"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.5rem',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.55)',
                color: '#ecfdf5',
                fontWeight: 600
              }}
            >
              Download dubbed master
            </a>
            <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'rgba(134, 239, 172, 0.75)' }}>
              Keep this master file safe—reruns with the same content incur new
              translation costs.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
