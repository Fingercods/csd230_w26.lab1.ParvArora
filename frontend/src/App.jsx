import AdminRoute from './AdminRoute.jsx'
import AuthProvider from './AuthProvider.jsx'
import useAuth from './useAuth.js'
import Login from './Login.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'
import DisplayCart from './DisplayCart.jsx'

import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router'
import './App.css'
import NavBar from './NavBar'
import DiscMagList from './DiscMagList'
import DiscMagForm from './DiscMagForm'
import api from './api.js'

const types = {
    books: {
        label: 'Books',
        singular: 'Book',
        fields: ['title', 'author', 'isbn', 'price', 'copies']
    },
    magazines: {
        label: 'Magazines',
        singular: 'Magazine',
        fields: ['title', 'price', 'copies', 'orderQty', 'currentIssue']
    },
    discmags: {
        label: 'Disc Magazines',
        singular: 'Disc Magazine',
        fields: ['title', 'price', 'copies', 'orderQty', 'currentIssue', 'hasDisc']
    },
    tickets: {
        label: 'Tickets',
        singular: 'Ticket',
        fields: ['description', 'price']
    }
}

const fieldNames = {
    title: 'Title',
    author: 'Author',
    isbn: 'ISBN',
    price: 'Price',
    copies: 'Copies',
    orderQty: 'Order Quantity',
    currentIssue: 'Current Issue',
    hasDisc: 'Includes Disc',
    description: 'Description'
}

function blankForm(type) {
    const result = {}

    types[type].fields.forEach(field => {
        result[field] = field === 'hasDisc' ? false : ''
    })

    return result
}

function displayValue(item, field) {
    if (field === 'price') {
        return `$${Number(item[field] ?? 0).toFixed(2)}`
    }

    if (field === 'hasDisc') {
        return item[field] ? 'Yes' : 'No'
    }

    if (field === 'currentIssue') {
        return item[field]
            ? String(item[field]).replace('T', ' ').slice(0, 16)
            : '-'
    }

    return item[field] ?? '-'
}

async function getProducts(type, token) {
    if (type === 'tickets') {
        const response = await fetch(`/api/rest/${type}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })

        if (!response.ok) {
            throw new Error(`Could not load ${types[type].label} (${response.status})`)
        }

        return response.json()
    }

    const response = await api.get(`/${type}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })

    return response.data
}

function ProductList({ type, token, setMessage, onAddToCart, cartLoading }) {
    const { isAdmin } = useAuth()
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

    useEffect(() => {
        let active = true

        async function load() {
            setLoading(true)

            try {
                const data = await getProducts(type, token)

                if (active) {
                    setItems(data)
                }
            } catch (error) {
                if (active) {
                    setMessage(error.message)
                }
            } finally {
                if (active) {
                    setLoading(false)
                }
            }
        }

        load()

        return () => {
            active = false
        }
    }, [type, token, setMessage])

    async function refresh() {
        setLoading(true)
        setMessage('')

        try {
            const data = await getProducts(type, token)
            setItems(data)
            setMessage(`${types[type].label} refreshed!`)
        } catch (error) {
            setMessage(error.message)
        } finally {
            setLoading(false)
        }
    }

    async function deleteItem(id) {
        if (!isAdmin || localStorage.getItem('token') !== token) return
        if (!window.confirm(`Are you sure you want to delete this ${types[type].singular}?`)) {
            return
        }

        setLoading(true)
        setMessage('')

        try {
            if (type === 'tickets') {
                const response = await fetch(`/api/rest/${type}/${id}`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                })

                if (!response.ok) {
                    throw new Error(`Could not delete ${types[type].singular} (${response.status})`)
                }
            } else {
                await api.delete(`/${type}/${id}`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                })
            }

            const data = await getProducts(type, token)
            setItems(data)
            setMessage(`${types[type].singular} deleted successfully!`)
        } catch (error) {
            setMessage(error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="card">
            <div className="header">
                <h2>{types[type].label}</h2>
                <div className="actions">
                    <button disabled={loading} onClick={refresh}>
                        Refresh
                    </button>
                    {isAdmin && (
                        <button disabled={loading} onClick={() => navigate(`/${type}/add`)}>
                            Add {types[type].singular}
                        </button>
                    )}
                </div>
            </div>

            {loading ? (
                <p>Loading...</p>
            ) : (
                <>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                            <tr>
                                <th>ID</th>
                                {types[type].fields.map(field => (
                                    <th key={field}>{fieldNames[field]}</th>
                                ))}
                                <th>Actions</th>
                            </tr>
                            </thead>
                            <tbody>
                            {items.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>
                                    {types[type].fields.map(field => (
                                        <td key={field}>{displayValue(item, field)}</td>
                                    ))}
                                    <td>
                                        <div className="actions">
                                            <button
                                                disabled={cartLoading}
                                                onClick={() => onAddToCart(item.id)}
                                            >
                                                Add to Cart
                                            </button>
                                            {isAdmin && (
                                                <>
                                                    <button onClick={() => navigate(`/${type}/edit/${item.id}`)}>
                                                        Edit
                                                    </button>
                                                    <button className="delete" onClick={() => deleteItem(item.id)}>
                                                        Delete
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>

                    {items.length === 0 && (
                        <p>No {types[type].label.toLowerCase()} found.</p>
                    )}
                </>
            )}
        </div>
    )
}

function ProductForm({ type, token, setMessage }) {
    const { id } = useParams()
    const navigate = useNavigate()
    const editing = id !== undefined
    const [form, setForm] = useState(() => blankForm(type))
    const [loading, setLoading] = useState(false)
    const [loadingItem, setLoadingItem] = useState(editing)
    const [loadError, setLoadError] = useState('')

    useEffect(() => {
        let active = true

        if (!editing) {
            return
        }

        async function loadItem() {
            setLoadingItem(true)
            setLoadError('')

            try {
                const items = await getProducts(type, token)
                const item = items.find(value => String(value.id) === String(id))

                if (!item) {
                    throw new Error(`${types[type].singular} #${id} was not found`)
                }

                const updatedForm = {}

                types[type].fields.forEach(field => {
                    if (field === 'hasDisc') {
                        updatedForm[field] = Boolean(item[field])
                    } else if (field === 'currentIssue') {
                        updatedForm[field] = item[field]
                            ? String(item[field]).slice(0, 16)
                            : ''
                    } else {
                        updatedForm[field] = String(item[field] ?? '')
                    }
                })

                if (active) {
                    setForm(updatedForm)
                }
            } catch (error) {
                if (active) {
                    setLoadError(error.message)
                    setMessage(error.message)
                }
            } finally {
                if (active) {
                    setLoadingItem(false)
                }
            }
        }

        loadItem()

        return () => {
            active = false
        }
    }, [editing, id, type, token, setMessage])

    function updateForm(event) {
        const { name, value, type: inputType, checked } = event.target

        setForm(previous => ({
            ...previous,
            [name]: inputType === 'checkbox' ? checked : value
        }))
    }

    async function saveItem(event) {
        event.preventDefault()
        setLoading(true)
        setMessage('')

        const payload = { ...form }

        for (const field of ['price', 'copies', 'orderQty']) {
            if (field in payload) {
                payload[field] = Number(payload[field])
            }
        }

        if ('currentIssue' in payload) {
            payload.currentIssue = payload.currentIssue
                ? `${payload.currentIssue}:00`
                : null
        }

        try {
            if (type === 'tickets') {
                const url = editing
                    ? `/api/rest/${type}/${id}`
                    : `/api/rest/${type}`

                const response = await fetch(url, {
                    method: editing ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                })

                if (!response.ok) {
                    throw new Error(`Could not save ${types[type].singular} (${response.status})`)
                }
            } else {
                const config = {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }

                if (editing) {
                    await api.put(`/${type}/${id}`, payload, config)
                } else {
                    await api.post(`/${type}`, payload, config)
                }
            }

            if (localStorage.getItem('token') !== token) return

            setMessage(`${types[type].singular} saved successfully!`)
            navigate(type === 'books' ? '/inventory' : `/${type}`)
        } catch (error) {
            setMessage(error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="card">
            <h2>
                {editing
                    ? `Edit ${types[type].singular} #${id}`
                    : `Add New ${types[type].singular}`}
            </h2>

            {loadingItem ? (
                <p>Loading product...</p>
            ) : loadError ? (
                <p>{loadError}</p>
            ) : (
                <form onSubmit={saveItem}>
                    {types[type].fields.map(field => (
                        <div className="form-field" key={field}>
                            <label htmlFor={field}>{fieldNames[field]}</label>

                            {field === 'hasDisc' ? (
                                <input
                                    id={field}
                                    name={field}
                                    type="checkbox"
                                    checked={form[field]}
                                    onChange={updateForm}
                                />
                            ) : (
                                <input
                                    id={field}
                                    name={field}
                                    value={form[field]}
                                    onChange={updateForm}
                                    type={
                                        field === 'currentIssue'
                                            ? 'datetime-local'
                                            : ['price', 'copies', 'orderQty'].includes(field)
                                                ? 'number'
                                                : 'text'
                                    }
                                    step={
                                        field === 'price'
                                            ? '0.01'
                                            : ['copies', 'orderQty'].includes(field)
                                                ? '1'
                                                : undefined
                                    }
                                    min={
                                        ['price', 'copies', 'orderQty'].includes(field)
                                            ? '0'
                                            : undefined
                                    }
                                    required={field !== 'currentIssue'}
                                />
                            )}
                        </div>
                    ))}

                    <div className="actions">
                        <button disabled={loading}>
                            {loading
                                ? 'Saving...'
                                : editing
                                    ? `Update ${types[type].singular}`
                                    : `Add ${types[type].singular}`}
                        </button>

                        <button
                            type="button"
                            className="cancel"
                            onClick={() => navigate(`/${type}`)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </div>
    )
}

function App() {
    return (
        <AuthProvider>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<ProtectedRoute />}>
                    <Route path="*" element={<SignedInBookApp />} />
                </Route>
            </Routes>
        </AuthProvider>
    )
}

function SignedInBookApp() {
    const { token } = useAuth()
    return <BookApp key={token} />
}

function BookApp() {
    const { token, logout, isAdmin } = useAuth()
    const isCurrent = () => localStorage.getItem('token') === token
    const [cart, setCart] = useState({ products: [] })
    const [cartLoading, setCartLoading] = useState(true)
    const [message, setMessage] = useState('')
    const [discMags, setDiscMags] = useState([])
    const [discMagsLoading, setDiscMagsLoading] = useState(false)
    const navigate = useNavigate()

    useEffect(() => {
        let active = true

        async function loadDiscMags() {
            if (localStorage.getItem('token') !== token) return
            setDiscMagsLoading(true)

            try {
                const response = await api.get('/discmags')

                if (active && localStorage.getItem('token') === token) {
                    setDiscMags(response.data)
                }
            } catch (error) {
                if (active && localStorage.getItem('token') === token) {
                    setMessage(error.response?.status === 403
                        ? 'Permission denied.'
                        : error.message)
                }
            } finally {
                if (active && localStorage.getItem('token') === token) {
                    setDiscMagsLoading(false)
                }
            }
        }

        loadDiscMags()

        return () => {
            active = false
        }
    }, [token])

    async function refreshDiscMags() {
        if (!isCurrent() || discMagsLoading) return

        setDiscMagsLoading(true)
        setMessage('')

        try {
            const response = await api.get('/discmags')

            if (!isCurrent()) return

            setDiscMags(response.data)
            setMessage('Disc Magazines refreshed!')
        } catch (error) {
            if (isCurrent()) {
                setMessage(error.response?.status === 403
                    ? 'Permission denied.'
                    : error.message)
            }
        } finally {
            if (isCurrent()) setDiscMagsLoading(false)
        }
    }

    async function deleteDiscMag(id) {
        if (!isAdmin || !isCurrent() || discMagsLoading) return

        if (!window.confirm('Are you sure you want to delete this Disc Magazine?')) {
            return
        }

        setDiscMagsLoading(true)
        setMessage('')

        try {
            await api.delete(`/discmags/${id}`)

            if (!isCurrent()) return

            setDiscMags(previous =>
                previous.filter(item => item.id !== id)
            )

            setMessage('Disc Magazine deleted successfully!')
        } catch (error) {
            if (isCurrent()) {
                setMessage(error.response?.status === 403
                    ? 'Permission denied. Administrator access is required.'
                    : error.message)
            }
        } finally {
            if (isCurrent()) setDiscMagsLoading(false)
        }
    }

    function saveDiscMag(savedItem, editing) {
        if (!isCurrent() || !isAdmin) return

        setDiscMags(previous =>
            editing
                ? previous.map(item =>
                    item.id === savedItem.id ? savedItem : item
                )
                : [...previous, savedItem]
        )
    }

    useEffect(() => {
        let active = true

        api.get('/carts/mine')
            .then(response => {
                if (active && localStorage.getItem('token') === token) {
                    setCart(response.data || { products: [] })
                }
            })
            .catch(error => {
                if (active) setMessage(error.message)
            })
            .finally(() => {
                if (active) setCartLoading(false)
            })

        return () => {
            active = false
        }
    }, [token])

    async function updateCart(id, remove = false) {
        if (cartLoading || localStorage.getItem('token') !== token) return

        setCartLoading(true)
        setMessage('')

        try {
            const url = `/carts/mine/products/${id}`
            const response = remove
                ? await api.delete(url)
                : await api.post(url)

            if (localStorage.getItem('token') !== token) return

            setCart(response.data || { products: [] })
            setMessage(remove ? 'Product removed from cart!' : 'Product added to cart!')
        } catch (error) {
            if (localStorage.getItem('token') === token) {
                setMessage(error.message)
            }
        } finally {
            setCartLoading(false)
        }
    }

    function handleLogout() {
        logout()
        navigate('/login', { replace: true })
    }

    return (
        <div className="container">
            <h1>Bookstore - Cloud Deployment</h1>
            <p className="subtitle">CSD230 React + Spring Boot CRUD</p>

            <NavBar
                onLogout={handleLogout}
                cartCount={cart.products?.length || 0}
            />

                    <Routes>
                        <Route path="/" element={<Navigate to="/inventory" replace />} />
                        <Route
                            path="/inventory"
                            element={<ProductList type="books" token={token} setMessage={setMessage} onAddToCart={updateCart} cartLoading={cartLoading} />}
                        />
                        <Route
                            path="/books/add"
                            element={<AdminRoute><ProductForm type="books" token={token} setMessage={setMessage} /></AdminRoute>}
                        />
                        <Route
                            path="/books/edit/:id"
                            element={<AdminRoute><ProductForm type="books" token={token} setMessage={setMessage} /></AdminRoute>}
                        />

                        {['magazines', 'tickets'].map(type => (
                            <Route
                                key={type}
                                path={`/${type}`}
                                element={<ProductList type={type} token={token} setMessage={setMessage} onAddToCart={updateCart} cartLoading={cartLoading} />}
                            />
                        ))}

                        {['magazines', 'tickets'].map(type => (
                            <Route
                                key={`${type}-add`}
                                path={`/${type}/add`}
                                element={<AdminRoute><ProductForm type={type} token={token} setMessage={setMessage} /></AdminRoute>}
                            />
                        ))}

                        {['magazines', 'tickets'].map(type => (
                            <Route
                                key={`${type}-edit`}
                                path={`/${type}/edit/:id`}
                                element={<AdminRoute><ProductForm type={type} token={token} setMessage={setMessage} /></AdminRoute>}
                            />
                        ))}

                        <Route
                            path="/discmags"
                            element={
                                <DiscMagList
                                    discMags={discMags}
                                    loading={discMagsLoading}
                                    onRefresh={refreshDiscMags}
                                    onDelete={deleteDiscMag}
                                    canManage={isAdmin}
                                    onAddToCart={updateCart}
                                    cartPending={cartLoading}
                                />
                            }
                        />

                        <Route
                            path="/discmags/add"
                            element={
                                <AdminRoute>
                                    <DiscMagForm
                                        onSaved={saveDiscMag}
                                        setMessage={setMessage}
                                    />
                                </AdminRoute>
                            }
                        />

                        <Route
                            path="/discmags/edit/:id"
                            element={
                                <AdminRoute>
                                    <DiscMagForm
                                        onSaved={saveDiscMag}
                                        setMessage={setMessage}
                                    />
                                </AdminRoute>
                            }
                        />

                        <Route
                            path="/cart"
                            element={
                                <DisplayCart
                                    cart={cart}
                                    loading={cartLoading}
                                    onRemove={id => updateCart(id, true)}
                                />
                            }
                        />

                        <Route path="*" element={<Navigate to="/inventory" replace />} />
                    </Routes>

            {message && (
                <p className="message" role="status">
                    {message}
                </p>
            )}
        </div>
    )
}

export default App
