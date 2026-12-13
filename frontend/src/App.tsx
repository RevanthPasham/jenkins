import { useEffect, useState } from 'react';

type HealthResponse = {
  status: 'ok';
  message: string;
};

function isHealthResponse(value: unknown): value is HealthResponse {
  return typeof value === 'object'
    && value !== null
    && 'status' in value
    && value.status === 'ok'
    && 'message' in value
    && typeof value.message === 'string';
}

export default function App() {
  const [serverStatus, setServerStatus] = useState('Checking backend...');

  useEffect(() => {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
    if (!apiBaseUrl) {
      console.error('Missing required environment value: VITE_API_BASE_URL');
      setServerStatus('Backend API base URL is not configured');
      return;
    }

    const controller = new AbortController();

    fetch(`${apiBaseUrl}/health`, { signal: controller.signal })
      .then(async (response) => {
        const data: unknown = await response.json();
        if (!response.ok || !isHealthResponse(data)) {
          throw new Error(`Backend returned ${response.status}`);
        }
        setServerStatus(data.message);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }
        setServerStatus('Backend API is unavailable');
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="/">Jenkins Learning</a>
        <span className="environment">LOCAL DEVELOPMENT</span>
      </header>

      <section className="hero">
        <p className="eyebrow">YOUR PIPELINE STARTS HERE</p>
        <h1>Build. Test.<br /><span>Ship with confidence.</span></h1>
        <p className="intro">
          A simple workspace for learning how applications move through a
          Jenkins pipeline.
        </p>
        <div className="status-card">
          <span className="status-dot" aria-hidden="true" />
          <div>
            <p className="status-label">Backend status</p>
            <p className="status-message">{serverStatus}</p>
          </div>
        </div>
      </section>

      <footer>React + TypeScript frontend · TypeScript API backend</footer>
    </main>
  );
}
