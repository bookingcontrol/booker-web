import { useState, useEffect } from 'react'

function App() {
  const [apiInfo, setApiInfo] = useState<any>(null)

  useEffect(() => {
    fetch('/api')
      .then(res => res.json())
      .then(data => setApiInfo(data))
      .catch(err => console.error('Failed to fetch API info:', err))
  }, [])

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>Booker Admin Panel</h1>
      {apiInfo && (
        <div>
          <h2>API Info</h2>
          <pre>{JSON.stringify(apiInfo, null, 2)}</pre>
        </div>
      )}
      <p>Frontend is being developed...</p>
    </div>
  )
}

export default App
