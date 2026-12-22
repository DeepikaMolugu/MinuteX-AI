const API_BASE = import.meta.env.VITE_API_URL || ''

function getHeaders(extra = {}) {
  const token = localStorage.getItem('meetmind_token')
  const headers = { ...extra }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

async function handleResponse(res) {
  if (!res.ok) {
    let payload = null
    try {
      payload = await res.json()
    } catch {
      payload = { detail: await res.text() }
    }
    const err = new Error(
      typeof payload?.detail === 'string'
        ? payload.detail
        : payload?.detail?.message || `Request failed (${res.status})`
    )
    err.status = res.status
    err.detail = payload?.detail
    throw err
  }
  return res.json()
}

export const api = {
  get: async (path) => {
    const res = await fetch(`${API_BASE}${path}`, { headers: getHeaders() })
    return handleResponse(res)
  },

  post: async (path, body) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    })
    return handleResponse(res)
  },

  patch: async (path, body) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    })
    return handleResponse(res)
  },

  del: async (path) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleResponse(res)
  },

  uploadForm: (path, formData, onProgress) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${API_BASE}${path}`)
      const token = localStorage.getItem('meetmind_token')
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      if (xhr.upload && typeof onProgress === 'function') {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
        }
      }
      xhr.onload = () => {
        let payload = null
        try {
          payload = JSON.parse(xhr.responseText)
        } catch {
          payload = { detail: xhr.responseText }
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(payload)
        } else {
          const err = new Error(
            typeof payload?.detail === 'string'
              ? payload.detail
              : payload?.detail?.message || `Upload failed (${xhr.status})`
          )
          err.status = xhr.status
          err.detail = payload?.detail
          reject(err)
        }
      }
      xhr.onerror = () => reject(new Error('Network error while uploading file.'))
      xhr.send(formData)
    }),

  downloadFile: async (path, filename) => {
    const res = await fetch(`${API_BASE}${path}`, { headers: getHeaders() })
    if (!res.ok) throw new Error(`Export failed (${res.status})`)
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  },
}
