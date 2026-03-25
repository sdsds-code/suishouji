const BASE_URL = 'http://127.0.0.1:3000/api'

function request(url, method = 'GET', data = null, auth = true) {
  const token = uni.getStorageSync('token')
  const header = {
    'Content-Type': 'application/json',
  }

  if (auth && token) {
    header.Authorization = `Bearer ${token}`
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${url}`,
      method,
      data,
      header,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(res.data)
        }
      },
      fail: (err) => reject(err),
    })
  })
}

export const api = {
  register: (data) => request('/auth/register', 'POST', data, false),
  login: (data) => request('/auth/login', 'POST', data, false),

  getNotes: (params) => {
    const queryList = []
    if (params?.keyword) {
      queryList.push(`keyword=${encodeURIComponent(params.keyword)}`)
    }
    if (params?.categoryId !== undefined && params?.categoryId !== null && params?.categoryId !== '') {
      queryList.push(`categoryId=${encodeURIComponent(params.categoryId)}`)
    }
    const query = queryList.length > 0 ? `?${queryList.join('&')}` : ''
    return request(`/notes${query}`)
  },
  createNote: (data) => request('/notes', 'POST', data),
  updateNote: (id, data) => request(`/notes/${id}`, 'PUT', data),
  deleteNote: (id) => request(`/notes/${id}`, 'DELETE'),

  convertNoteToTodo: (noteId, data) => request('/todos', 'POST', { ...data, sourceNoteId: noteId }),

  getTodos: () => request('/todos'),
  createTodo: (data) => request('/todos', 'POST', data),
  updateTodo: (id, data) => request(`/todos/${id}`, 'PUT', data),
  deleteTodo: (id) => request(`/todos/${id}`, 'DELETE'),
  convertNoteToTodo: (noteId, data) =>
    request('/todos', 'POST', {
      ...data,
      sourceNoteId: noteId,
    }),
  addReminder: (id, data) => request(`/todos/${id}/reminders`, 'POST', data),

  getCategories: () => request('/categories'),
  createCategory: (data) => request('/categories', 'POST', data),
  updateCategory: (id, data) => request(`/categories/${id}`, 'PUT', data),
  deleteCategory: (id) => request(`/categories/${id}`, 'DELETE'),
}
